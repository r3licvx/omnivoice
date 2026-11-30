# ==============================================================================
# 🚀 OMNIVOICE STUDIO PRO v4.2 (Ultra-Fast Setup + Non-Blocking Tunnel)
# Credits: k2-fsa/OmniVoice & VoiceStudio | UI: github.com/UmangSattawan
# ==============================================================================

import os, subprocess, sys, time, secrets, re, threading, requests

def log(msg):
    print(msg, flush=True)

log("⚡ [1/3] Fast-installing only missing packages (~35s)...")
# NO --upgrade so Colab's pre-installed torch/numpy aren't re-downloaded!
subprocess.run([
    sys.executable, "-m", "pip", "install", "-q", "--no-cache-dir",
    "omnivoice", "fastapi", "uvicorn", "python-multipart",
    "soundfile", "deep-translator", "faster-whisper"
], check=True)

WORK_DIR = "/kaggle/working" if os.path.exists("/kaggle/working") else "/content"
CF_BIN = os.path.join(WORK_DIR, "cloudflared")

if not os.path.exists(CF_BIN):
    log("🌐 Downloading Cloudflared...")
    subprocess.run(["wget", "-q", "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64", "-O", CF_BIN], check=True)
    os.chmod(CF_BIN, 0o755)

API_KEY = "omni_sk_" + secrets.token_hex(16)
SERVER_FILE = os.path.join(WORK_DIR, "omni_server.py")

server_code = f'''
import os, json, uuid, threading, shutil, subprocess, traceback
from typing import List
import torch
import numpy as np
import soundfile as sf
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException, Header, UploadFile, File, Form
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from deep_translator import GoogleTranslator
from faster_whisper import WhisperModel

app = FastAPI(title="OmniVoice Studio Pro API", version="4.2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = "{API_KEY}"
BASE_DIR = "{WORK_DIR}"
FFMPEG_EXE = shutil.which("ffmpeg") or "ffmpeg"
OUTPUT_DIR = os.path.join(BASE_DIR, "generated_audio")
VOICES_DIR = os.path.join(BASE_DIR, "saved_voices")
TEMP_DIR = os.path.join(BASE_DIR, "temp_media")
META_FILE = os.path.join(VOICES_DIR, "voices_meta.json")

for d in [OUTPUT_DIR, VOICES_DIR, TEMP_DIR]:
    os.makedirs(d, exist_ok=True)

if not os.path.exists(META_FILE):
    with open(META_FILE, "w") as f:
        json.dump({{}}, f)

state = {{
    "status": "downloading",
    "progress": 20,
    "message": "Loading k2-fsa/OmniVoice onto GPU...",
    "model_name": "k2-fsa/OmniVoice (0.6B)",
    "device": "cuda:0" if torch.cuda.is_available() else "cpu",
    "error": None
}}

jobs = {{}}
omni_model = None
asr_model = None

def verify_token(authorization: str = Header(None)):
    if not authorization or authorization != f"Bearer {{SECRET_KEY}}":
        raise HTTPException(status_code=401, detail="Invalid API Key")

def load_voices_meta():
    if not os.path.exists(META_FILE):
        return {{}}
    with open(META_FILE, "r") as f:
        return json.load(f)

def save_voices_meta(data):
    with open(META_FILE, "w") as f:
        json.dump(data, f, indent=2)

def make_hindi_natural(text: str) -> str:
    replacements = {{
        "कृपया": "प्लीज़", "धन्यवाद": "शुक्रिया", "परंतु": "लेकिन",
        "किंतु": "मगर", "अत्यधिक": "बहुत ज़्यादा", "शीघ्र": "जल्दी",
        "आवश्यकता": "ज़रूरत", "प्रारंभ": "शुरू", "अवश्य": "ज़रूर", "मित्रों": "दोस्तों"
    }}
    for k, v in replacements.items():
        text = text.replace(k, v)
    return text

def background_model_setup():
    global omni_model, asr_model
    try:
        from omnivoice import OmniVoice
        dtype = torch.float16 if torch.cuda.is_available() else torch.float32
        state["progress"] = 45
        omni_model = OmniVoice.from_pretrained(
            "k2-fsa/OmniVoice",
            device_map=state["device"],
            dtype=dtype,
            load_asr=True
        )
        state["progress"] = 85
        state["status"] = "loading"
        state["message"] = "Loading Whisper for Video Dubbing..."
        compute_type = "float16" if torch.cuda.is_available() else "int8"
        asr_model = WhisperModel("base", device="cuda" if torch.cuda.is_available() else "cpu", compute_type=compute_type)
        state["progress"] = 100
        state["status"] = "ready"
        state["message"] = "READY! OmniVoice + Video Dubbing LIVE."
    except Exception as e:
        state["status"] = "error"
        state["error"] = traceback.format_exc()
        state["message"] = f"ERROR: {{str(e)}}"

threading.Thread(target=background_model_setup, daemon=True).start()

@app.get("/")
def root():
    return {{"online": True, "engine": "OmniVoice Pro v4.2", "status": state["status"]}}

@app.get("/api/v1/health")
def health_check(authorization: str = Header(None)):
    verify_token(authorization)
    vram = "N/A"
    if torch.cuda.is_available():
        vram = f"{{round(torch.cuda.memory_allocated() / (1024**3), 2)}} GB / {{round(torch.cuda.get_device_properties(0).total_memory / (1024**3), 1)}} GB"
    return {{"status": state["status"], "model": state["model_name"], "device": state["device"], "vram_used": vram, "message": state["message"]}}

@app.get("/api/v1/models/progress")
def get_progress(authorization: str = Header(None)):
    verify_token(authorization)
    return {{"status": state["status"], "progress": state["progress"], "message": state["message"], "done": state["status"] == "ready"}}

@app.get("/api/v1/jobs/{{job_id}}")
def get_job_status(job_id: str, authorization: str = Header(None)):
    verify_token(authorization)
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]

@app.get("/api/v1/jobs/{{job_id}}/download")
def download_job_file(job_id: str, authorization: str = Header(None)):
    verify_token(authorization)
    if job_id not in jobs or jobs[job_id]["status"] != "completed":
        raise HTTPException(status_code=404, detail="File not ready")
    return FileResponse(jobs[job_id]["file_path"], media_type=jobs[job_id]["media_type"], filename=jobs[job_id]["filename"])

@app.get("/api/v1/voices")
def list_voices(authorization: str = Header(None)):
    verify_token(authorization)
    return {{"voices": list(load_voices_meta().values())}}

@app.post("/api/v1/voices/upload")
async def upload_character_voice(name: str = Form(...), tag: str = Form("Character"), ref_text: str = Form(""), audio_file: UploadFile = File(...), authorization: str = Header(None)):
    verify_token(authorization)
    voice_id = "char_" + str(uuid.uuid4())[:6]
    ext = os.path.splitext(audio_file.filename)[1] or ".wav"
    saved_path = os.path.join(VOICES_DIR, f"{{voice_id}}{{ext}}")
    with open(saved_path, "wb") as f:
        shutil.copyfileobj(audio_file.file, f)
    meta = load_voices_meta()
    meta[voice_id] = {{"id": voice_id, "name": name.strip(), "tag": tag.strip(), "ref_text": ref_text.strip(), "file_path": saved_path}}
    save_voices_meta(meta)
    return {{"status": "saved", "voice": meta[voice_id]}}

@app.get("/api/v1/voices/{{voice_id}}/preview")
def preview_voice(voice_id: str, authorization: str = Header(None)):
    verify_token(authorization)
    meta = load_voices_meta()
    if voice_id not in meta:
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(meta[voice_id]["file_path"])

@app.delete("/api/v1/voices/{{voice_id}}")
def delete_voice(voice_id: str, authorization: str = Header(None)):
    verify_token(authorization)
    meta = load_voices_meta()
    if voice_id in meta:
        if os.path.exists(meta[voice_id]["file_path"]):
            os.remove(meta[voice_id]["file_path"])
        del meta[voice_id]
        save_voices_meta(meta)
    return {{"status": "deleted"}}

@app.post("/api/v1/tts/generate")
async def start_tts_job(text: str = Form(...), voice_id: str = Form(""), ref_text: str = Form(""), instruct: str = Form(""), speed: float = Form(1.0), ref_audio: UploadFile = File(None), authorization: str = Header(None)):
    verify_token(authorization)
    if state["status"] != "ready":
        raise HTTPException(status_code=503, detail=state["message"])
    safe_speed = max(0.8, min(1.25, float(speed)))
    job_id = "tts_" + str(uuid.uuid4())[:8]
    ref_path = None
    if ref_audio is not None:
        ref_path = os.path.join(TEMP_DIR, f"ref_{{job_id}}.wav")
        with open(ref_path, "wb") as f:
            shutil.copyfileobj(ref_audio.file, f)
    jobs[job_id] = {{"job_id": job_id, "type": "tts", "status": "processing", "step": "Generating studio voice...", "progress": 35}}

    def worker():
        try:
            meta = load_voices_meta()
            if ref_path:
                kwargs = {{"text": text, "ref_audio": ref_path, "speed": safe_speed}}
                if ref_text.strip(): kwargs["ref_text"] = ref_text.strip()
                audio = omni_model.generate(**kwargs)
            elif voice_id and voice_id in meta:
                char = meta[voice_id]
                kwargs = {{"text": text, "ref_audio": char["file_path"], "speed": safe_speed}}
                if char.get("ref_text"): kwargs["ref_text"] = char["ref_text"]
                audio = omni_model.generate(**kwargs)
            elif instruct.strip():
                audio = omni_model.generate(text=text, instruct=instruct.strip(), speed=safe_speed)
            else:
                audio = omni_model.generate(text=text, speed=safe_speed)
            out_wav = os.path.join(OUTPUT_DIR, f"{{job_id}}.wav")
            sf.write(out_wav, audio[0], 24000)
            jobs[job_id].update({{"status": "completed", "progress": 100, "step": "Completed", "file_path": out_wav, "media_type": "audio/wav", "filename": f"OmniVoice_{{job_id}}.wav"}})
        except Exception as e:
            jobs[job_id].update({{"status": "failed", "error": str(e)}})

    threading.Thread(target=worker, daemon=True).start()
    return {{"job_id": job_id, "status": "processing"}}

@app.post("/api/v1/video/dub")
async def start_video_dub_job(video_file: UploadFile = File(...), target_lang: str = Form("hi"), voice_id: str = Form("same"), output_mode: str = Form("video"), authorization: str = Header(None)):
    verify_token(authorization)
    if state["status"] != "ready":
        raise HTTPException(status_code=503, detail=state["message"])
    job_id = "vdub_" + str(uuid.uuid4())[:8]
    in_video = os.path.join(TEMP_DIR, f"in_{{job_id}}.mp4")
    with open(in_video, "wb") as f:
        shutil.copyfileobj(video_file.file, f)
    jobs[job_id] = {{"job_id": job_id, "type": "video_dub", "status": "processing", "step": "Extracting audio...", "progress": 15}}

    def video_worker():
        try:
            extracted_wav = os.path.join(TEMP_DIR, f"ext_{{job_id}}.wav")
            subprocess.run([FFMPEG_EXE, "-y", "-i", in_video, "-vn", "-acodec", "pcm_s16le", "-ar", "24000", "-ac", "1", extracted_wav], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
            jobs[job_id].update({{"step": "Transcribing speech...", "progress": 35}})
            segments, _ = asr_model.transcribe(extracted_wav)
            orig_text = " ".join([seg.text.strip() for seg in segments]).strip()
            if not orig_text: raise Exception("No speech detected.")
            jobs[job_id].update({{"step": "Translating to natural Hindi...", "progress": 55, "original_text": orig_text}})
            translated = GoogleTranslator(source="auto", target=target_lang).translate(orig_text)
            if target_lang == "hi": translated = make_hindi_natural(translated)
            jobs[job_id].update({{"step": "Cloning speaker voice & dubbing...", "progress": 75, "translated_text": translated}})
            meta = load_voices_meta()
            if voice_id != "same" and voice_id in meta:
                ref_audio_path, ref_transcript = meta[voice_id]["file_path"], meta[voice_id].get("ref_text", "")
            else:
                ref_audio_path, ref_transcript = extracted_wav, orig_text
            kwargs = {{"text": translated, "ref_audio": ref_audio_path, "speed": 1.0}}
            if ref_transcript: kwargs["ref_text"] = ref_transcript
            dub_audio = omni_model.generate(**kwargs)[0]
            dub_wav = os.path.join(OUTPUT_DIR, f"{{job_id}}_dub.wav")
            sf.write(dub_wav, dub_audio, 24000)
            if output_mode == "video":
                jobs[job_id].update({{"step": "Merging dubbed audio into video...", "progress": 90}})
                out_mp4 = os.path.join(OUTPUT_DIR, f"{{job_id}}_dubbed.mp4")
                subprocess.run([FFMPEG_EXE, "-y", "-i", in_video, "-i", dub_wav, "-c:v", "copy", "-map", "0:v:0", "-map", "1:a:0", "-shortest", out_mp4], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
                jobs[job_id].update({{"status": "completed", "progress": 100, "step": "Video Ready!", "file_path": out_mp4, "media_type": "video/mp4", "filename": f"OmniDub_{{job_id}}.mp4"}})
            else:
                jobs[job_id].update({{"status": "completed", "progress": 100, "step": "Audio Ready!", "file_path": dub_wav, "media_type": "audio/wav", "filename": f"OmniDub_{{job_id}}.wav"}})
        except Exception as e:
            jobs[job_id].update({{"status": "failed", "error": str(e)}})

    threading.Thread(target=video_worker, daemon=True).start()
    return {{"job_id": job_id, "status": "processing"}}

class DialogueLine(BaseModel):
    voice_id: str = ""
    instruct: str = ""
    text: str
    speed: float = 1.0
    pause_after: float = 0.35

class DubbingRequest(BaseModel):
    lines: List[DialogueLine]

@app.post("/api/v1/dubbing/generate")
def start_multi_dub_job(req: DubbingRequest, authorization: str = Header(None)):
    verify_token(authorization)
    if state["status"] != "ready":
        raise HTTPException(status_code=503, detail=state["message"])
    job_id = "mdub_" + str(uuid.uuid4())[:8]
    jobs[job_id] = {{"job_id": job_id, "type": "multi_dub", "status": "processing", "step": "Rendering scene...", "progress": 25}}

    def multi_worker():
        try:
            meta = load_voices_meta()
            chunks, sr, total = [], 24000, max(1, len(req.lines))
            for idx, line in enumerate(req.lines):
                if not line.text.strip(): continue
                safe_spd = max(0.8, min(1.25, float(line.speed)))
                jobs[job_id].update({{"step": f"Line {{idx+1}}/{{total}}...", "progress": int(20 + (idx/total)*70)}})
                if line.voice_id and line.voice_id in meta:
                    char = meta[line.voice_id]
                    kwargs = {{"text": line.text.strip(), "ref_audio": char["file_path"], "speed": safe_spd}}
                    if char.get("ref_text"): kwargs["ref_text"] = char["ref_text"]
                    wav = omni_model.generate(**kwargs)[0]
                elif line.instruct.strip():
                    wav = omni_model.generate(text=line.text.strip(), instruct=line.instruct.strip(), speed=safe_spd)[0]
                else:
                    wav = omni_model.generate(text=line.text.strip(), speed=safe_spd)[0]
                chunks.append(wav)
                if line.pause_after > 0:
                    chunks.append(np.zeros(int(sr * line.pause_after), dtype=wav.dtype))
            out_wav = os.path.join(OUTPUT_DIR, f"{{job_id}}.wav")
            sf.write(out_wav, np.concatenate(chunks), sr)
            jobs[job_id].update({{"status": "completed", "progress": 100, "step": "Scene Ready!", "file_path": out_wav, "media_type": "audio/wav", "filename": f"OmniScene_{{job_id}}.wav"}})
        except Exception as e:
            jobs[job_id].update({{"status": "failed", "error": str(e)}})

    threading.Thread(target=multi_worker, daemon=True).start()
    return {{"job_id": job_id, "status": "processing"}}
'''

with open(SERVER_FILE, "w") as f:
    f.write(server_code)

os.system("pkill -f uvicorn")
os.system("pkill -f cloudflared")
os.system("pkill -f ssh")
time.sleep(1)

log("⚙️ [2/3] Starting FastAPI Server...")
uvicorn_proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "omni_server:app", "--host", "127.0.0.1", "--port", "8000"], cwd=WORK_DIR, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
time.sleep(3)

log("🌐 [3/3] Opening Public HTTPS Tunnel (max 15s)...")
found_url = {"url": None}

def read_tunnel(proc, pattern):
    for line in proc.stdout:
        m = re.search(pattern, line)
        if m and not found_url["url"]:
            found_url["url"] = m.group(0)
            break

# Try Cloudflare first (non-blocking thread, max 15s)
tunnel_proc = subprocess.Popen([CF_BIN, "tunnel", "--url", "http://127.0.0.1:8000", "--protocol", "http2"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
t = threading.Thread(target=read_tunnel, args=(tunnel_proc, r"https://[a-zA-Z0-9-]+\.trycloudflare\.com"), daemon=True)
t.start()

for _ in range(30):
    if found_url["url"]:
        break
    time.sleep(0.5)

# Instant Pinggy fallback if Cloudflare didn't respond in 15s
if not found_url["url"]:
    log("⚠️ Cloudflare slow — switching to Pinggy Tunnel...")
    tunnel_proc.terminate()
    tunnel_proc = subprocess.Popen(
        ["ssh", "-p", "443", "-T", "-o", "StrictHostKeyChecking=no", "-o", "UserKnownHostsFile=/dev/null", "-R0:127.0.0.1:8000", "a.pinggy.io"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
    )
    t2 = threading.Thread(target=read_tunnel, args=(tunnel_proc, r"https://[a-zA-Z0-9.-]+\.pinggy\.(link|io|online)"), daemon=True)
    t2.start()
    for _ in range(30):
        if found_url["url"]:
            break
        time.sleep(0.5)

log("\n" + "="*62)
log("🎉 OMNIVOICE PRO v4.2 LIVE! COPY THESE:")
log("="*62)
log(f"🔗 Endpoint URL : {found_url['url']}")
log(f"🔑 API Key      : {API_KEY}")
log("="*62 + "\n")

last_msg = ""
try:
    while True:
        try:
            r = requests.get("http://127.0.0.1:8000/api/v1/health", headers={"Authorization": f"Bearer {API_KEY}"}, timeout=2).json()
            msg = f"[{r['status'].upper()}] VRAM: {r['vram_used']} | {r['message']}"
            if msg != last_msg:
                log(msg)
                last_msg = msg
        except Exception:
            pass
        time.sleep(3)
except KeyboardInterrupt:
    uvicorn_proc.terminate()
    tunnel_proc.terminate()
