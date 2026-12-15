"""Render the narration takes for the voiced films (concise, lab), offline, one complete sentence per take.

  python scripts/voice/render-voice.py --lang zh      # Qwen3-TTS-12Hz-1.7B-CustomVoice, speaker "serena"
  python scripts/voice/render-voice.py --lang en      # VoxCPM2, a designed female lecturer voice, then cloned
  python scripts/voice/render-voice.py --lang zh --only concise --force

These are the two voices the author picked in the December 2026 audition (zh "B · Serena", en "H · designed
female"). The spoken text is the line's `speak_<lang>` if present, else the caption. Output:
media-source/voice/<film>-<cue>-<n>-<lang>.m4a (AAC 48 kHz mono, silence-trimmed, loudness -18 LUFS), plus
media-source/voice/spoken.<lang>.json (text, SHA-256 of the text, seed, engine) and voices.json.
A take is re-rendered only if its spoken text changed (or with --force), so rebuilding films needs no TTS.

Models are downloaded from Hugging Face on first use (Apache-2.0): Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice and
openbmb/VoxCPM2. Needs Python 3.12 with torch, qwen-tts, voxcpm, soundfile. CPU is enough (about 30-60 s per take).
"""
import argparse
import hashlib
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "media-source" / "voice"
SEED = 7
INS_ZH = "像一位温和、清晰的大学老师在讲课，语速适中，自然地停顿。"
DESC_EN = "(A warm, clear female university lecturer, calm natural pace)"
REF_EN_TEXT = "Welcome back. In this lesson we read a small example carefully, one step at a time."
ENGINES = {"zh": "Qwen3-TTS-12Hz-1.7B-CustomVoice · speaker serena · instruct: " + INS_ZH,
           "en": "VoxCPM2 · designed voice " + DESC_EN + ", cloned from media-source/voice/ref-en.wav · cfg 2.0 · 10 steps"}


def spoken(line, lang):
    return (line.get(f"speak_{lang}") or line[lang]).strip()


def encode(audio, sr, dest):
    import soundfile as sf
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "t.wav"
        sf.write(wav, audio, sr)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af",
                        "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,loudnorm=I=-18:TP=-2:LRA=7",
                        "-ar", "48000", "-ac", "1", "-c:a", "aac", "-b:a", "128k", "-map_metadata", "-1", "-fflags", "+bitexact", str(dest)], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["zh", "en"], required=True)
    ap.add_argument("--only", default=None)
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    import torch
    torch.set_num_threads(4)
    OUT.mkdir(parents=True, exist_ok=True)
    logf = OUT / f"spoken.{a.lang}.json"
    log = json.loads(logf.read_text(encoding="utf-8")) if logf.exists() else {}
    jobs = []
    for film in ("concise", "lab"):
        if a.only and a.only != film:
            continue
        script = json.loads((ROOT / "content" / "films" / f"{film}.json").read_text(encoding="utf-8"))
        for cue in script["cues"]:
            for n, line in enumerate(cue["lines"], 1):
                name = f"{film}-{cue['id']}-{n}-{a.lang}"
                text = spoken(line, a.lang)
                h = hashlib.sha256(text.encode()).hexdigest()
                if not a.force and (OUT / f"{name}.m4a").exists() and log.get(name, {}).get("sha256") == h:
                    continue
                jobs.append((name, text, h))
    print(f"{len(jobs)} takes to render", flush=True)
    if not jobs:
        return
    if a.lang == "zh":
        from qwen_tts import Qwen3TTSModel
        m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice", device_map="cpu", dtype=torch.float32)

        def say(text):
            torch.manual_seed(SEED)
            w, sr = m.generate_custom_voice(text=text, speaker="serena", language="Chinese", instruct=INS_ZH)
            return w[0], sr
    else:
        import soundfile as sf
        from voxcpm import VoxCPM
        m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False, device="cpu")
        sr0 = m.tts_model.sample_rate
        ref = OUT / "ref-en.wav"
        if not ref.exists():
            torch.manual_seed(SEED)
            sf.write(ref, m.generate(text=DESC_EN + REF_EN_TEXT, cfg_value=2.0, inference_timesteps=10), sr0)

        def say(text):
            torch.manual_seed(SEED)
            return m.generate(text=text, reference_wav_path=str(ref), cfg_value=2.0, inference_timesteps=10), sr0
    for name, text, h in jobs:
        audio, sr = say(text)
        encode(audio, sr, OUT / f"{name}.m4a")
        log[name] = {"text": text, "sha256": h, "seed": SEED, "engine": ENGINES[a.lang]}
        logf.write_text(json.dumps(log, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(name, text, flush=True)
    vj = OUT / "voices.json"
    v = json.loads(vj.read_text(encoding="utf-8")) if vj.exists() else {}
    v.update({"engine": "offline neural TTS (synthetic narration)", a.lang: ENGINES[a.lang]})
    vj.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
