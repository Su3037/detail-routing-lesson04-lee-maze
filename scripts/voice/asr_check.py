"""Automatic intelligibility check of the narration takes: transcribe every take with an offline recogniser and
compare with the spoken text. Not a substitute for a native listener; it catches mispronounced or dropped words.

  ~/tts/venv/bin/python scripts/voice/asr_check.py   -> media-source/voice/asr.json (+ worst takes on stdout)

Recogniser: openai/whisper-small (Hugging Face transformers, run locally on CPU). Metric: character error rate
(zh: Chinese characters and letters, digits written as Chinese numerals; en: letters and digits, spaces ignored).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
V = ROOT / "media-source/voice"
DIG = "零一二三四五六七八九"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype="<f4")


def edit(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[len(b)]


def norm_zh(s):
    s = re.sub(r"\d", lambda m: DIG[int(m.group())], s).replace("≥", "大于等于")
    return [c for c in s.lower() if "一" <= c <= "鿿" or c.isalpha()]


NUM = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10", "eleven": "11", "twelve": "12", "twenty-two": "22"}


def norm_en(s):
    w = re.findall(r"[a-z0-9']+", s.lower().replace("-", " "))
    return list("".join(NUM.get(x, x) for x in w))


def main():
    import torch
    from transformers import WhisperForConditionalGeneration, WhisperProcessor
    torch.set_num_threads(8)
    proc = WhisperProcessor.from_pretrained("openai/whisper-small")
    model = WhisperForConditionalGeneration.from_pretrained("openai/whisper-small").eval()
    rows, tot = [], {"zh": [0, 0], "en": [0, 0]}
    for lang in ("zh", "en"):
        f = V / f"spoken.{lang}.json"
        if not f.exists():
            continue
        for take, meta in json.loads(f.read_text(encoding="utf-8")).items():
            audio = load(V / f"{take}.m4a")
            feats = proc(audio, sampling_rate=16000, return_tensors="pt").input_features
            with torch.no_grad():
                ids = model.generate(feats, language="zh" if lang == "zh" else "en", task="transcribe")
            hyp = proc.batch_decode(ids, skip_special_tokens=True)[0].strip()
            text = meta["text"]
            r, h = (norm_zh(text), norm_zh(hyp)) if lang == "zh" else (norm_en(text), norm_en(hyp))
            e = edit(r, h)
            tot[lang][0] += e
            tot[lang][1] += len(r)
            rows.append({"take": take, "ref": text, "hyp": hyp, "errors": e, "len": len(r), "rate": round(e / max(1, len(r)), 3)})
    summary = {lang: round(v[0] / max(1, v[1]), 4) for lang, v in tot.items() if v[1]}
    (V / "asr.json").write_text(json.dumps({"recogniser": "openai/whisper-small", "summary": summary, "rows": rows}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(summary))
    for r in sorted(rows, key=lambda r: -r["rate"])[: int(sys.argv[1]) if len(sys.argv) > 1 else 12]:
        print(r["rate"], r["take"], "|", r["ref"], "|", r["hyp"])


if __name__ == "__main__":
    main()
