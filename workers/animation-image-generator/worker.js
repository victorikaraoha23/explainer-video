const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const DEFAULT_WIDTH = 1008;
const DEFAULT_HEIGHT = 1792;
const POLLINATIONS_FALLBACK = "https://gen.pollinations.ai/image/";
const POLLINATIONS_MODEL = "black-forest-labs/flux.2-klein-4b";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function decodeImage(result) {
  const encoded = result && typeof result.image === "string" ? result.image : null;
  if (!encoded) throw new Error("Workers AI returned no base64 image field");
  const clean = encoded.startsWith("data:") ? encoded.slice(encoded.indexOf(",") + 1) : encoded;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function detectImage(bytes) {
  if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 &&
      bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) {
    return { extension: "png", contentType: "image/png" };
  }
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }
  throw new Error("Image provider returned an unsupported image format");
}

async function generateWithPollinations(prompt, width, height, seed, apiKey) {
  if (!apiKey) throw new Error("POLLINATIONS_API_KEY is not configured on the Worker");

  const url = new URL(POLLINATIONS_FALLBACK + encodeURIComponent(prompt));
  url.searchParams.set("model", POLLINATIONS_MODEL);
  url.searchParams.set("width", String(width));
  url.searchParams.set("height", String(height));
  url.searchParams.set("nologo", "true");
  if (Number.isInteger(seed) && seed >= 0 && seed <= 4294967295) {
    url.searchParams.set("seed", String(seed));
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "accept": "image/jpeg, image/png",
      "authorization": "Bearer " + apiKey
    },
    redirect: "follow"
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error("Pollinations API returned HTTP " + response.status + ": " + detail);
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength < 50000) throw new Error("Pollinations returned an unexpectedly small image");
  return { bytes, format: detectImage(bytes), provider: "pollinations-api" };
}

async function generateWithPrimary(env, prompt, width, height, seed) {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(width));
  form.append("height", String(height));
  if (Number.isInteger(seed) && seed >= 0 && seed <= 4294967295) {
    form.append("seed", String(seed));
  }
  const serialized = new Response(form);
  const generated = await env.AI.run(MODEL, {
    multipart: { body: serialized.body, contentType: serialized.headers.get("content-type") }
  });
  const bytes = decodeImage(generated);
  if (bytes.byteLength < 1024) throw new Error("Workers AI returned an unexpectedly small image");
  return { bytes, format: detectImage(bytes), provider: "cloudflare-workers-ai" };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({
        ok: true,
        service: "animation-image-generator",
        primary: MODEL,
        fallback: "Pollinations classic image API",
        storage: "youtube-animation-assets",
        formats: ["image/jpeg", "image/png"]
      });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "authorization, content-type"
        }
      });
    }

    if (!env.CLOUDFLARE_IMAGE_API_TOKEN || request.headers.get("authorization") !== "Bearer " + env.CLOUDFLARE_IMAGE_API_TOKEN) {
      return json({ error: "Unauthorized" }, 401);
    }

    if (request.method === "GET" && url.pathname === "/test-auth") {
      return json({ ok: true, service: "animation-image-generator", authenticated: true });
    }

    if (request.method === "GET" && url.pathname.startsWith("/assets/")) {
      const key = decodeURIComponent(url.pathname.slice(8));
      if (!key || key.includes("..") || key.startsWith("/")) return json({ error: "Invalid asset key" }, 400);
      const object = await env.ASSETS.get(key);
      if (!object) return json({ error: "Asset not found" }, 404);
      return new Response(object.body, {
        headers: {
          "content-type": object.httpMetadata?.contentType || "application/octet-stream",
          "cache-control": "private, no-store",
          "etag": object.httpEtag
        }
      });
    }

    if (request.method !== "POST" || url.pathname !== "/generate") return json({ error: "Not found" }, 404);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be JSON" }, 400);
    }

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 20 || prompt.length > 5000) {
      return json({ error: "prompt must be 20–5000 characters" }, 400);
    }

    const width = Number(body.width ?? DEFAULT_WIDTH);
    const height = Number(body.height ?? DEFAULT_HEIGHT);
    if (width !== DEFAULT_WIDTH || height !== DEFAULT_HEIGHT) {
      return json({ error: "Benchmark dimensions fixed at 1008x1792 (9:16)" }, 400);
    }

    const key = typeof body.key === "string" ? body.key : "benchmarks/" + crypto.randomUUID() + ".jpg";
    if (!/^[a-z0-9][a-z0-9/_-]{0,180}\.(?:png|jpe?g)$/.test(key) || key.includes("..")) {
      return json({ error: "Invalid lowercase PNG/JPEG object key" }, 400);
    }

    // Idempotency: a previously generated object is reused rather than billed again.
    const cached = await env.ASSETS.get(key);
    if (cached && cached.customMetadata?.provider === "pollinations-classic") {
      // Remove legacy free-endpoint rate-limit placeholders; they are not valid artwork.
      await env.ASSETS.delete(key);
    } else if (cached) {
      return json({
        ok: true,
        cached: true,
        key,
        provider: cached.customMetadata?.provider || "existing-r2-object",
        bytes: cached.size
      });
    }

    let generated;
    let primaryError = null;
    try {
      generated = await generateWithPrimary(env, prompt, width, height, body.seed);
    } catch (error) {
      primaryError = String(error?.message || error);
      console.warn("Primary Workers AI generation failed; trying Pollinations fallback", primaryError);
      try {
        generated = await generateWithPollinations(prompt, width, height, body.seed, env.POLLINATIONS_API_KEY);
      } catch (fallbackError) {
        console.error("Both image providers failed", {
          primary: primaryError,
          fallback: String(fallbackError?.message || fallbackError)
        });
        return json({
          error: "Image generation failed on both providers",
          primary: primaryError,
          fallback: String(fallbackError?.message || fallbackError)
        }, 502);
      }
    }

    const ext = key.toLowerCase().endsWith(".jpeg") ? "jpeg" : key.split(".").pop().toLowerCase();
    if (ext !== generated.format.extension && !(ext === "jpeg" && generated.format.extension === "jpg") && !(ext === "jpg" && generated.format.extension === "png")) {
      return json({
        error: "Image extension does not match generated image",
        generatedFormat: generated.format.extension,
        requestedKey: key,
        provider: generated.provider
      }, 422);
    }

    await env.ASSETS.put(key, generated.bytes, {
      httpMetadata: {
        contentType: generated.format.contentType,
        cacheControl: "private, no-store"
      },
      customMetadata: {
        model: generated.provider === "cloudflare-workers-ai" ? MODEL : POLLINATIONS_MODEL,
        provider: generated.provider,
        width: String(width),
        height: String(height),
        format: generated.format.extension,
        createdAt: new Date().toISOString(),
        prompt
      }
    });

    return json({
      ok: true,
      key,
      provider: generated.provider,
      model: generated.provider === "cloudflare-workers-ai" ? MODEL : POLLINATIONS_MODEL,
      fallbackUsed: generated.provider !== "cloudflare-workers-ai",
      primaryError: primaryError || undefined,
      width,
      height,
      format: generated.format.extension,
      contentType: generated.format.contentType,
      bytes: generated.bytes.byteLength,
      asset_url: url.origin + "/assets/" + key.split("/").map(encodeURIComponent).join("/")
    }, 201);
  }
};