#!/usr/bin/env python3
"""
explainer-video · core/audio/tts_align.py
Free Neural TTS & Word/Sentence Timestamp Alignment:
1. Primary: edge-tts (zero API key, neural English & Chinese voices + exact boundary cues -> captions.json + .srt).
2. Offline Fallback: macOS `say` + FFmpeg (guarantees local offline tests & previews always succeed).
"""

import argparse
import asyncio
import json
import os
import platform
import shutil
import subprocess
import tempfile
import base64
import re
import wave
import sys
import urllib.error
import urllib.request


DEFAULT_VOICES = {
    "en": "en-US-ChristopherNeural",
    "en-female": "en-US-AriaNeural",
    "zh": "zh-CN-YunxiNeural",
    "zh-female": "zh-CN-XiaoxiaoNeural",
}


def format_srt_time(sec: float) -> str:
    ms_total = max(0, int(round(sec * 1000)))
    hrs = ms_total // 3600000
    rem = ms_total % 3600000
    mins = rem // 60000
    rem %= 60000
    secs = rem // 1000
    ms = rem % 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def write_srt(cues: list, srt_path: str):
    lines = []
    for idx, c in enumerate(cues, 1):
        lines.append(str(idx))
        lines.append(f"{format_srt_time(c['start'])} --> {format_srt_time(c['end'])}")
        lines.append(c["text"])
        lines.append("")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


async def synthesize_edge_tts(text: str, voice: str, rate: str, out_mp3: str):
    import edge_tts

    communicate = edge_tts.Communicate(text, voice=voice, rate=rate, boundary="WordBoundary")
    words = []
    sentences = []
    with open(out_mp3, "wb") as audio_f:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_f.write(chunk["data"])
            elif ctype == "WordBoundary":
                offset_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                words.append({"text": chunk["text"], "start": round(offset_s, 3), "end": round(offset_s + dur_s, 3)})
            elif ctype == "SentenceBoundary":
                offset_s = chunk["offset"] / 10_000_000.0
                dur_s = chunk["duration"] / 10_000_000.0
                sentences.append({"text": chunk["text"], "start": round(offset_s, 3), "end": round(offset_s + dur_s, 3)})
    return words, sentences


def group_words_to_cues(words: list, max_words: int = 5) -> list:
    if not words:
        return []
    cues = []
    buf = []
    for w in words:
        buf.append(w)
        punct = w["text"].endswith((".", "!", "?", ",", ";", ":", "。", "！", "？"))
        if len(buf) >= max_words or (punct and len(buf) >= 3):
            cues.append({
                "start": buf[0]["start"],
                "end": max(buf[-1]["end"], round(buf[0]["start"] + 0.45, 3)),
                "text": " ".join(x["text"] for x in buf),
                "words": buf[:],
            })
            buf.clear()
    if buf:
        cues.append({
            "start": buf[0]["start"],
            "end": max(buf[-1]["end"], round(buf[0]["start"] + 0.45, 3)),
            "text": " ".join(x["text"] for x in buf),
            "words": buf[:],
        })
    return cues


def probe_duration(media_path: str) -> float:
    out = subprocess.check_output([
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        media_path,
    ], text=True).strip()
    return float(out)


def fallback_offline_tts(text: str, out_wav: str, lang: str) -> tuple:
    """Offline fallback using macOS `say` if available, else clean silence paced at natural WPM."""
    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    clauses = [s.strip() for s in text.replace("。", ".").replace("！", "!").split(".") if s.strip()]
    if not clauses:
        clauses = [text.strip() or "Explainer video"]

    if platform.system() == "darwin" and shutil.which("say"):
        with tempfile.NamedTemporaryFile(suffix=".aiff", delete=False) as tf:
            tmp_aiff = tf.name
        try:
            voice_arg = ["-v", "Tingting"] if lang.startswith("zh") else ["-v", "Samantha"]
            subprocess.run(["say", *voice_arg, "-o", tmp_aiff, text], check=True)
            subprocess.run([
                "ffmpeg", "-y", "-i", tmp_aiff, "-ar", "48000", "-ac", "2", out_wav
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            dur = probe_duration(out_wav)
        finally:
            if os.path.exists(tmp_aiff):
                os.unlink(tmp_aiff)
    else:
        # Pure deterministic silent timing track (155 WPM)
        word_count = max(4, len(text.split()))
        dur = max(2.5, word_count / 2.6)
        subprocess.run([
            "ffmpeg", "-y", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={dur:.2f}", out_wav
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    total_chars = sum(len(c) for c in clauses) or 1
    cursor = 0.08
    cues = []
    usable = max(1.0, dur - 0.2)
    for cl in clauses:
        seg_d = usable * (len(cl) / total_chars)
        cues.append({
            "start": round(cursor, 3),
            "end": round(cursor + seg_d - 0.04, 3),
            "text": cl,
        })
        cursor += seg_d
    return dur, cues


def estimate_word_timings(text: str, duration: float) -> list:
    """Estimate readable word cue timings from final audio duration.
    Gemini TTS does not return forced word alignment in generateContent responses.
    Weight by token length and reserve small pauses at punctuation.
    """
    import re
    tokens = re.findall(r"\S+", text.strip())
    if not tokens:
        return []
    weights = [max(1, len(re.sub(r"[^\w']", "", token))) for token in tokens]
    pauses = [0.10 if token.endswith((".", "!", "?", ";", ":")) else 0.035 if token.endswith(",") else 0.0 for token in tokens]
    total = sum(weights) + sum(pauses) * 12
    cursor = 0.0
    words = []
    for token, weight, pause in zip(tokens, weights, pauses):
        span = max(0.06, duration * (weight / total))
        words.append({"text": token, "start": round(cursor, 3), "end": round(min(duration, cursor + span), 3)})
        cursor += span + duration * (pause / total)
    if words:
        words[-1]["end"] = round(duration, 3)
    return words


def synthesize_gemini_tts(text: str, out_wav: str, api_key: str, model_id: str, voice_name: str, style: str) -> list:
    """Generate expressive narration with Gemini TTS. Returns approximate word timings."""
    payload = {
        "contents": [{
            "role": "user",
            "parts": [{
                "text": text,
                "speechMetadata": {"style": style}
            }]
        }],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            }
        }
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent"
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers={
        "x-goog-api-key": api_key,
        "Content-Type": "application/json",
    }, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=240) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:1600]
        raise RuntimeError(f"Gemini TTS API error {exc.code}: {detail}") from exc
    parts = result.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    audio_part = next((p.get("inlineData") or p.get("inline_data") for p in parts if p.get("inlineData") or p.get("inline_data")), None)
    if not audio_part or not audio_part.get("data"):
        raise RuntimeError("Gemini TTS returned no audio data")
    audio_bytes = base64.b64decode(audio_part["data"])
    mime_type = audio_part.get("mimeType") or audio_part.get("mime_type") or ""
    # Gemini commonly returns raw 16-bit little-endian PCM (for example,
    # audio/L16;codec=pcm;rate=24000), not a RIFF/WAV container.
    # Preserve an existing WAV response; otherwise wrap PCM in a valid WAV.
    if audio_bytes[:4] == b"RIFF":
        with open(out_wav, "wb") as f:
            f.write(audio_bytes)
    else:
        rate_match = re.search(r"(?:^|;)\s*rate=(\d+)", mime_type, re.IGNORECASE)
        sample_rate = int(rate_match.group(1)) if rate_match else 24000
        if len(audio_bytes) % 2:
            raise RuntimeError(f"Gemini returned odd-length PCM data ({len(audio_bytes)} bytes; mimeType={mime_type!r})")
        with wave.open(out_wav, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(sample_rate)
            wav_file.writeframes(audio_bytes)
    duration = probe_duration(out_wav)
    return estimate_word_timings(text, duration)



def generate_voiceover(text: str, out_wav: str, out_json: str = None, out_srt: str = None, lang: str = "en", voice: str = None, rate: str = "+0%", force_offline: bool = False) -> dict:
    chosen_voice = voice or DEFAULT_VOICES.get(lang, DEFAULT_VOICES["en"])
    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)

    provider = os.environ.get("TTS_PROVIDER", "edge").strip().lower()
    engine_used = provider
    cues = []
    words = []

    if provider == "gemini":
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("TTS_PROVIDER=gemini requires GEMINI_API_KEY")
        model_id = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
        voice_name = os.environ.get("GEMINI_TTS_VOICE", "Kore")
        style = os.environ.get(
            "GEMINI_TTS_STYLE",
            "Cinematic human storyteller. Natural conversational voice, emotionally expressive but restrained. "
            "Build quiet curiosity at the opening, add tension and urgency as the mystery unfolds, use intimate "
            "near-whisper delivery for suspenseful lines, then finish with a thoughtful, resonant, slightly awed tone. "
            "Vary pace naturally, use believable breaths and pauses, avoid a flat announcer or robotic delivery."
        )
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
            tmp_wav = tf.name
        try:
            try:
                words = synthesize_gemini_tts(text, tmp_wav, api_key, model_id, voice_name, style)
                subprocess.run([
                    "ffmpeg", "-y", "-i", tmp_wav, "-ar", "48000", "-ac", "2", out_wav
                ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                dur = probe_duration(out_wav)
                words = estimate_word_timings(text, dur)
                cues = group_words_to_cues(words)
            except RuntimeError as exc:
                # Free-tier Gemini quotas are easy to exhaust during repeated CI renders.
                # Fall back only for quota/rate-limit responses; auth and model errors stay fatal.
                message = str(exc)
                if "429" not in message and "RESOURCE_EXHAUSTED" not in message:
                    raise
                print(f"WARNING: Gemini TTS quota/rate limit reached; falling back to edge-tts: {message[:500]}", file=sys.stderr)
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as edge_file:
                    edge_mp3 = edge_file.name
                try:
                    words, sentences = asyncio.run(synthesize_edge_tts(text, chosen_voice, rate, edge_mp3))
                    if os.path.getsize(edge_mp3) <= 512:
                        raise RuntimeError("edge-tts fallback returned an empty audio stream")
                    subprocess.run([
                        "ffmpeg", "-y", "-i", edge_mp3, "-ar", "48000", "-ac", "2", out_wav
                    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    dur = probe_duration(out_wav)
                    cues = group_words_to_cues(words) if words else sentences
                    engine_used = "edge-tts-fallback"
                finally:
                    if os.path.exists(edge_mp3):
                        os.unlink(edge_mp3)
        finally:
            if os.path.exists(tmp_wav):
                os.unlink(tmp_wav)
    elif not force_offline:
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
            tmp_mp3 = tf.name
        try:
            words, sentences = asyncio.run(synthesize_edge_tts(text, chosen_voice, rate, tmp_mp3))
            if os.path.getsize(tmp_mp3) > 512:
                subprocess.run([
                    "ffmpeg", "-y", "-i", tmp_mp3, "-ar", "48000", "-ac", "2", out_wav
                ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                dur = probe_duration(out_wav)
                cues = group_words_to_cues(words) if words else sentences
            else:
                raise RuntimeError("Empty edge-tts stream")
        except Exception:
            engine_used = "offline-fallback"
            dur, cues = fallback_offline_tts(text, out_wav, lang)
        finally:
            if os.path.exists(tmp_mp3):
                os.unlink(tmp_mp3)
    else:
        engine_used = "offline-fallback"
        dur, cues = fallback_offline_tts(text, out_wav, lang)

    payload = {
        "engine": engine_used,
        "voice": os.environ.get("GEMINI_TTS_VOICE", chosen_voice) if engine_used == "gemini" else chosen_voice,
        "duration": round(dur, 3),
        "cues": cues,
        "words": words,
    }
    if out_json:
        with open(out_json, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)
    if out_srt and cues:
        write_srt(cues, out_srt)
    return payload


def main():
    p = argparse.ArgumentParser(description="Generate neural TTS voiceover + word-aligned captions")
    p.add_argument("--text", help="Narration script text")
    p.add_argument("--script-file", help="Path to text file containing narration")
    p.add_argument("--lang", default="en", help="Language preset: en, en-female, zh, zh-female")
    p.add_argument("--voice", default=None, help="Explicit edge-tts voice name")
    p.add_argument("--rate", default="+0%", help="Speech rate adjustment, e.g. +5%%")
    p.add_argument("--offline", action="store_true", help="Force local offline TTS fallback")
    p.add_argument("--out-wav", required=True, help="Output 48kHz stereo WAV path")
    p.add_argument("--out-json", default=None, help="Output aligned captions JSON path")
    p.add_argument("--out-srt", default=None, help="Output SRT subtitle path")
    args = p.parse_args()

    text = args.text
    if args.script_file:
        with open(args.script_file, "r", encoding="utf-8") as f:
            text = f.read().strip()
    if not text:
        raise SystemExit("Provide --text or --script-file")

    res = generate_voiceover(
        text=text,
        out_wav=args.out_wav,
        out_json=args.out_json,
        out_srt=args.out_srt,
        lang=args.lang,
        voice=args.voice,
        rate=args.rate,
        force_offline=args.offline,
    )
    print(json.dumps({"ok": True, "engine": res["engine"], "duration": res["duration"], "cues": len(res["cues"])}))


if __name__ == "__main__":
    main()
