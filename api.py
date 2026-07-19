"""api.py — FastAPI backend for the AI Skin Specialist.

Wraps the existing AI pipeline (brain, memory, TTS, STT) behind HTTP endpoints.
The Gradio frontend (main.py) is preserved as an alternative entrypoint.

Endpoints:
  POST /api/analyze       — main pipeline: audio + optional image/video → response
  GET  /api/memory        — return current memory state
  POST /api/memory/reset  — clear all memory files
  GET  /api/health        — liveness check
"""

import base64
import os
import shutil
import tempfile
import traceback
import uuid
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

load_dotenv()

from doctor_brain import brain_of_the_doctor, call_llm  # noqa: E402 — after load_dotenv
from doctor_voice import convert_text_to_doctor_audio  # noqa: E402
from memory_manager import MemoryManager  # noqa: E402
from patient_voice import transcribe_patient_voice  # noqa: E402

# ── app setup ─────────────────────────────────────────────────────────────────
app = FastAPI(title="AI Skin Specialist API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],           # tighten in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared memory instance — persists across requests via JSON files on disk
_memory = MemoryManager()

# Temp dir for uploaded and generated media files
UPLOAD_DIR = Path(__file__).parent / "tmp_uploads"
UPLOAD_DIR.mkdir(exist_ok=True)


# ── helpers ───────────────────────────────────────────────────────────────────
def _save_upload(upload: UploadFile, suffix: str) -> Path:
    dest = UPLOAD_DIR / f"{uuid.uuid4().hex}{suffix}"
    with dest.open("wb") as f:
        shutil.copyfileobj(upload.file, f)
    return dest


# ── endpoints ─────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(
    audio: UploadFile | None = File(None),
    image: UploadFile | None = File(None),
    video: UploadFile | None = File(None),
    text:  str            | None = Form(None),
):
    """
    Main analysis endpoint.

    Accepts:
      - audio  (optional) — patient voice recording (wav/mp3/webm)
      - image  (optional) — skin image
      - video  (optional) — skin video
      - text   (optional) — typed patient message (used if no audio)

    Returns JSON:
      {
        "transcript":    str | null,
        "response_text": str,
        "audio_b64":     str | null   # base64-encoded mp3
      }
    """
    if not audio and not text:
        raise HTTPException(status_code=422, detail="Provide audio or text input.")

    audio_path = image_path = video_path = None
    audio_out_path = None
    try:
        # ── save uploads ──────────────────────────────────────────────────────
        if audio:
            suffix = Path(audio.filename or "audio.webm").suffix or ".webm"
            audio_path = _save_upload(audio, suffix)
        if image:
            suffix = Path(image.filename or "image.jpg").suffix or ".jpg"
            image_path = _save_upload(image, suffix)
        if video:
            suffix = Path(video.filename or "video.mp4").suffix or ".mp4"
            video_path = _save_upload(video, suffix)

        # ── transcription ─────────────────────────────────────────────────────
        if audio_path:
            patient_text = transcribe_patient_voice(str(audio_path))
        else:
            patient_text = text

        # ── memory pipeline ───────────────────────────────────────────────────
        memory_context = _memory.build_prompt_context()
        _memory.add_message("user", patient_text)
        try:
            _memory.maybe_update_patient_memory(patient_text, call_llm)
        except Exception:
            pass
        try:
            _memory.maybe_compress(call_llm)
        except Exception:
            pass

        # ── AI brain ─────────────────────────────────────────────────────────
        doctor_text = brain_of_the_doctor(
            patient_text=patient_text,
            image_filepath=str(image_path) if image_path else None,
            video_filepath=str(video_path) if video_path else None,
            memory_context=memory_context,
        )
        _memory.add_message("assistant", doctor_text)

        # ── TTS ───────────────────────────────────────────────────────────────
        audio_b64 = None
        try:
            tmp_audio = UPLOAD_DIR / f"{uuid.uuid4().hex}_response.mp3"
            audio_out_path = convert_text_to_doctor_audio(doctor_text, output_filepath=tmp_audio)
            audio_b64 = base64.b64encode(Path(audio_out_path).read_bytes()).decode()
        except Exception:
            pass  # TTS failure is non-fatal; text response still returned

        return JSONResponse({
            "transcript":    patient_text,
            "response_text": doctor_text,
            "audio_b64":     audio_b64,
        })

    except HTTPException:
        raise
    except Exception as exc:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    finally:
        # clean up temp files
        for p in [audio_path, image_path, video_path, audio_out_path]:
            if p and Path(p).exists():
                try:
                    Path(p).unlink()
                except Exception:
                    pass


@app.get("/api/memory")
def get_memory():
    m = MemoryManager()
    return {
        "recent_buffer":   m.recent,
        "running_summary": m.summary,
        "patient_memory":  m.patient,
    }


@app.post("/api/memory/reset")
def reset_memory():
    from memory_manager import _RECENT_PATH, _SUMMARY_PATH, _PATIENT_PATH, _atomic_write, _EMPTY_SUMMARY, _EMPTY_PATIENT
    _atomic_write(_RECENT_PATH, [])
    _atomic_write(_SUMMARY_PATH, dict(_EMPTY_SUMMARY))
    _atomic_write(_PATIENT_PATH, dict(_EMPTY_PATIENT))
    _memory.__init__()
    return {"status": "memory reset"}

@app.on_event("startup")
def startup_event():
    # Clear memory when backend is restarted
    reset_memory()


# ── static frontend (served after build) ─────────────────────────────────────
_frontend_dist = Path(__file__).parent / "frontend" / "dist"
if _frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(_frontend_dist), html=True), name="static")
