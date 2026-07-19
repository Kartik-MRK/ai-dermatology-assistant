"""doctor_brain.py — Backend router for the AI Skin Specialist.

Controls which LLM backend is used via the LLM_BACKEND env var:
  LLM_BACKEND=ollama   →  doctor_brain_ollama  (local Ollama, default)
  LLM_BACKEND=groq     →  doctor_brain_groq    (Groq cloud API)

To switch to Groq for deployment: set LLM_BACKEND=groq in .env.
Zero code changes needed.
"""

import os

from dotenv import load_dotenv

load_dotenv()

_BACKENDS = {
    "ollama": "doctor_brain_ollama",
    "groq": "doctor_brain_groq",
}


def _get_module():
    backend = os.environ.get("LLM_BACKEND", "ollama").lower()
    module_name = _BACKENDS.get(backend)
    if not module_name:
        raise ValueError(
            f"Unknown LLM_BACKEND '{backend}'. Choose from: {list(_BACKENDS)}"
        )
    import importlib
    return importlib.import_module(module_name)


def brain_of_the_doctor(
    patient_text, image_filepath=None, video_filepath=None, memory_context: str = ""
):
    return _get_module().brain_of_the_doctor(
        patient_text, image_filepath, video_filepath, memory_context
    )


def call_llm(messages: list[dict]) -> str:
    """Route a bare LLM call to the active backend (used by memory pipeline)."""
    return _get_module().call_llm(messages)
