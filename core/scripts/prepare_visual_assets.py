#!/usr/bin/env python3
"""Generate pilot artwork directly through the Cloudflare Workers AI API.

This intentionally avoids the Worker/R2 read path while the public Worker
endpoint is returning Cloudflare edge 403 responses.
"""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import urllib.error
import urllib.request

ACCOUNT_ID = "961ec373e241220f7130dbd3abed2c34"
MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
MIN_IMAGE_BYTES = 50_000


def decode_image(payload):
    result = payload.get("result", payload)
    encoded = result.get("image") if isinstance(result, dict) else None
    if not isinstance(encoded, str) or not encoded:
        raise RuntimeError("Workers AI response did not contain result.image")
    if encoded.startswith("data:"):
        encoded = encoded.split(",", 1)[1]
    try:
        image = base64.b64decode(encoded, validate=True)
    except Exception as error:
        raise RuntimeError("Workers AI returned invalid base64 image data") from error
    if len(image) < MIN_IMAGE_BYTES:
        raise RuntimeError(f"Workers AI returned an unexpectedly small image ({len(image)} bytes)")
    if image.startswith(b"\xff\xd8\xff"):
        extension, content_type = "jpg", "image/jpeg"
    elif image.startswith(b"\x89PNG\r\n\x1a\n"):
        extension, content_type = "png", "image/png"
    else:
        raise RuntimeError("Workers AI returned an unsupported image format")
    return image, extension, content_type


def generate(token, item):
    url = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/run/{MODEL}"
    payload = {key: item[key] for key in ("prompt", "width", "height", "seed") if key in item}
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=360) as response:
            body = json.loads(response.read())
    except urllib.error.HTTPError as error:
        detail = error.read()[:600].decode("utf-8", errors="replace")
        raise RuntimeError(f"Cloudflare Workers AI failed for {item['file']}: HTTP {error.code}: {detail}") from error
    if body.get("success") is False:
        raise RuntimeError(f"Cloudflare Workers AI failed for {item['file']}: {body.get('errors')}")
    return decode_image(body)


def prepare(args):
    token = os.environ.get("CLOUDFLARE_API_TOKEN", "")
    if not token:
        raise RuntimeError("CLOUDFLARE_API_TOKEN is required")
    prompts = json.loads(Path(args.prompts).read_text(encoding="utf-8"))
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    manifest = []

    for item in prompts:
        image, extension, content_type = generate(token, item)
        destination = output / item["file"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(image)
        manifest.append({
            "file": item["file"],
            "prompt_sha256": hashlib.sha256(item["prompt"].encode("utf-8")).hexdigest(),
            "model": MODEL,
            "width": int(item["width"]),
            "height": int(item["height"]),
            "seed": item.get("seed"),
            "provider": "cloudflare-workers-ai-direct",
            "content_type": content_type,
            "bytes": len(image),
        })
        print(f"Generated {item['file']} ({len(image)} bytes; {MODEL})")

    manifest_path = Path(args.manifest)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps({"model": MODEL, "assets": manifest}, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompts", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--manifest", required=True)
    prepare(parser.parse_args())
