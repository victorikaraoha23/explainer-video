#!/usr/bin/env python3
"""Generate/reuse pilot artwork through the existing authenticated Cloudflare Worker."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request

MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
MIN_IMAGE_BYTES = 50_000


def request_bytes(url, token, method="GET", payload=None, timeout=360):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        url, data=data, method=method,
        headers={
            "Authorization": "Bearer " + token,
            **({"Content-Type": "application/json"} if data is not None else {}),
            "Accept": "application/json, image/jpeg, image/png",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()


def validate_image(image, filename):
    if len(image) < MIN_IMAGE_BYTES:
        raise RuntimeError(f"Worker returned an unexpectedly small image for {filename} ({len(image)} bytes)")
    if image.startswith(bytes.fromhex("ffd8ff")):
        return "jpg", "image/jpeg"
    if image.startswith(bytes.fromhex("89504e470d0a1a0a")):
        return "png", "image/png"
    raise RuntimeError(f"Worker returned an unsupported image format for {filename}")


def prepare(args):
    token = os.environ.get("IMAGE_API_TOKEN", "")
    if not token:
        raise RuntimeError("IMAGE_API_TOKEN is required (the existing Worker AUTH_TOKEN secret)")
    endpoint = args.endpoint.rstrip("/")
    prompts = json.loads(Path(args.prompts).read_text(encoding="utf-8"))
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    manifest = []

    for item in prompts:
        key = item["key"]
        asset_path = "/assets/" + "/".join(urllib.parse.quote(part, safe="") for part in key.split("/"))
        asset_url = endpoint + asset_path
        payload = {field: item[field] for field in ("prompt", "width", "height", "seed")}
        payload["key"] = key

        # The Worker owns the AI binding, provider fallback and R2 idempotency.
        # Calling /generate first avoids the old external cache-probe path.
        status, body = request_bytes(endpoint + "/generate", token, method="POST", payload=payload)
        if status not in (200, 201):
            raise RuntimeError(
                f"Worker generation failed for {item['file']}: HTTP {status}: "
                + body[:500].decode("utf-8", errors="replace")
            )
        result = json.loads(body)
        status, image = request_bytes(asset_url, token, method="GET")
        if status != 200:
            raise RuntimeError(
                f"Worker generated/reused {item['file']} but asset download failed: HTTP {status}: "
                + image[:300].decode("utf-8", errors="replace")
            )

        extension, content_type = validate_image(image, item["file"])
        destination = output / item["file"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(image)
        manifest.append({
            "file": item["file"],
            "key": key,
            "prompt_sha256": hashlib.sha256(item["prompt"].encode("utf-8")).hexdigest(),
            "model": result.get("model", MODEL),
            "width": int(item["width"]),
            "height": int(item["height"]),
            "seed": item.get("seed"),
            "provider": result.get("provider", "existing-cloudflare-worker"),
            "fallback_used": result.get("fallbackUsed", False),
            "content_type": content_type,
            "bytes": len(image),
        })
        print(f"Prepared {item['file']} ({len(image)} bytes; provider={manifest[-1]['provider']}; cached={result.get('cached', False)})")

    manifest_path = Path(args.manifest)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps({"model": MODEL, "assets": manifest}, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompts", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--endpoint", default="https://animation-image-generator.victorikaraoha23.workers.dev")
    prepare(parser.parse_args())
