#!/usr/bin/env python3
"""Prepare pilot artwork from a content-addressed Cloudflare R2 cache."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request

MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
CACHE_SCHEMA = 1
MIN_IMAGE_BYTES = 50_000


def cache_identity(item, regeneration_nonce=None):
    inputs = {
        "cache_schema": CACHE_SCHEMA,
        "asset_identity": item["key"],
        "prompt": item["prompt"],
        "model": MODEL,
        "width": int(item["width"]),
        "height": int(item["height"]),
        "seed": item.get("seed"),
        "generation_settings": {"provider_policy": "workers-ai-then-authenticated-pollinations"},
        "regeneration_nonce": regeneration_nonce,
    }
    canonical = json.dumps(inputs, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    return digest, inputs


def request_bytes(url, token, method="GET", payload=None, timeout=180):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        url, data=data, method=method,
        headers={"Authorization": "Bearer " + token,
                 **({"Content-Type": "application/json"} if data is not None else {})},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()


def prepare(args):
    token = os.environ.get("IMAGE_API_TOKEN", "")
    if not token:
        raise RuntimeError("IMAGE_API_TOKEN is required")
    endpoint = args.endpoint.rstrip("/")
    prompts = json.loads(Path(args.prompts).read_text(encoding="utf-8"))
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    manifest = []

    regeneration_nonce = os.environ.get("GITHUB_RUN_ID") if args.force_regenerate else None
    for item in prompts:
        digest, identity = cache_identity(item, regeneration_nonce)
        cache_key = f"pilots/hidden-economics/cache/v{CACHE_SCHEMA}/{digest}.jpg"
        asset_url = endpoint + "/assets/" + "/".join(
            urllib.parse.quote(part, safe="") for part in cache_key.split("/")
        )
        status, image = request_bytes(asset_url, token)

        if status == 404:
            payload = {field: item[field] for field in ("prompt", "width", "height", "seed")}
            payload["key"] = cache_key
            gen_status, body = request_bytes(
                endpoint + "/generate", token, method="POST", payload=payload, timeout=360
            )
            if gen_status not in (200, 201):
                raise RuntimeError(
                    f"Generation failed for {item['file']}: HTTP {gen_status}: "
                    + body[:400].decode("utf-8", errors="replace")
                )
            result = json.loads(body)
            status, image = request_bytes(asset_url, token)
            if status != 200:
                raise RuntimeError(
                    f"Generated asset could not be retrieved for {item['file']}: HTTP {status}"
                )
            provider = result.get("provider", "unknown")
            reused = False
        elif status == 200:
            provider = "r2-cache"
            reused = True
        else:
            raise RuntimeError(
                f"R2 cache lookup failed for {item['file']}: HTTP {status}: "
                + image[:240].decode("utf-8", errors="replace")
            )

        is_jpeg = image.startswith(b"\\xff\\xd8\\xff")
        is_png = image.startswith(b"\\x89PNG\\r\\n\\x1a\\n")
        if len(image) < MIN_IMAGE_BYTES or not (is_jpeg or is_png):
            raise RuntimeError(f"Invalid or incomplete JPEG/PNG for {item['file']} ({len(image)} bytes)")

        destination = output / item["file"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(image)
        manifest.append({
            "file": item["file"], "cache_key": cache_key, "cache_sha256": digest,
            "prompt_sha256": hashlib.sha256(item["prompt"].encode("utf-8")).hexdigest(),
            "model": MODEL, "width": identity["width"], "height": identity["height"],
            "seed": identity["seed"], "provider": provider, "reused": reused,
            "bytes": len(image),
        })
        print(f"{'Reused' if reused else 'Generated'} {item['file']} ({len(image)} bytes; {cache_key})")

    manifest_path = Path(args.manifest)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps({
        "cache_schema": CACHE_SCHEMA, "assets": manifest
    }, indent=2) + "\\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--prompts", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--endpoint", required=True)
    parser.add_argument("--force-regenerate", action="store_true", help="Create a fresh immutable cache version for this workflow run")
    prepare(parser.parse_args())
