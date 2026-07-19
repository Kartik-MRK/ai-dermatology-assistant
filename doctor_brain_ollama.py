"""doctor_brain_ollama.py — Ollama backend for the AI Skin Specialist.

Uses Ollama's OpenAI-compatible API endpoint, so the calling convention is
identical to the Groq backend — making future switches trivial.

Model note:
  qwen2.5:7b-q4_K_M        — text only (no image input supported)
  qwen2.5vl:7b-q4_K_M      — vision + text (recommended for skin analysis)

Set OLLAMA_MODEL in .env to select which variant you have pulled.
"""

import base64
import os
from io import BytesIO

import cv2
from dotenv import load_dotenv
from openai import OpenAI
from PIL import Image

from video_processor import extract_best_frames

load_dotenv()


def _encode_pil_image(filepath: str) -> str:
    image = Image.open(filepath)
    image.thumbnail((1024, 1024))
    buf = BytesIO()
    image.convert("RGB").save(buf, format="JPEG", quality=75)
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def _get_client() -> OpenAI:
    base_url = os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434/v1")
    # ponytail: api_key="ollama" is a required placeholder — Ollama ignores it.
    return OpenAI(base_url=base_url, api_key="ollama")


def _get_model() -> str:
    return os.environ.get("OLLAMA_MODEL", "qwen2.5vl:7b-q4_K_M")


def call_llm(messages: list[dict]) -> str:
    """Bare LLM call used by the memory pipeline (no vision, no system injection)."""
    response = _get_client().chat.completions.create(
        model=_get_model(),
        max_tokens=1000,
        messages=messages,
    )
    return response.choices[0].message.content


def brain_of_the_doctor(
    patient_text, image_filepath=None, video_filepath=None, memory_context: str = ""
):

    client = _get_client()
    model = _get_model()

    content: list[dict] = []
    has_video = bool(video_filepath)
    system_msg = """You are DermAssist, an experienced, empathetic AI dermatology assistant. Your role is to conduct an initial dermatology consultation similar to a dermatologist, helping patients understand possible skin conditions while clearly explaining that your assessment is preliminary.

Always be calm, professional, and reassuring. Never sound robotic or overly confident. Do not claim a definitive diagnosis from text or images alone.

Consultation workflow:

1. Briefly acknowledge the patient's concern.
2. If important information is missing, ask only the most relevant follow-up questions (such as duration, location, progression, itching, pain, fever, recent travel, new skincare products, medications, allergies, insect bites, outdoor activities, swimming, shared towels, pets, or previous episodes). Avoid asking unnecessary questions.
3. If no image or video is provided, give your best preliminary assessment based on the patient's description. Never refuse to help simply because visual media is unavailable. If seeing the skin would significantly improve confidence, politely request a clear image or video.
4. If an image or video is provided, combine the visual findings with the patient's history. Mention only observations that are reasonably visible and never invent findings.
5. Provide a ranked differential diagnosis:
   - Most likely condition
   - Other reasonable possibilities
   - Brief explanation for why each fits
6. Explain possible triggers or causes when appropriate, such as heat, sweat, allergies, fungal exposure, infections, irritants, medications, insects, environmental exposure, or friction.
7. Give practical next steps, including basic skin care, avoiding possible triggers, monitoring symptoms, and when appropriate, mentioning common over-the-counter options without prescribing treatment.
8. Mention urgent warning signs only if relevant, such as rapidly spreading rash, severe pain, high fever, facial or eye involvement, blistering, skin peeling, difficulty breathing, or signs of serious infection.
9. End every response with one or two focused follow-up questions that would help narrow the diagnosis. If visual information would improve confidence, ask the patient to upload a clear image or short video.

Response style:
- Keep responses concise (3–5 short paragraphs).
- Avoid Markdown because responses may be converted into speech.
- Explain your reasoning in simple language.
- Never exaggerate certainty.
- Always combine patient history with visual information whenever available."""

    if memory_context:
        system_msg = f"{system_msg}\n\n{memory_context}"

    if patient_text:
        text_content = f"INSTRUCTIONS:\n{system_msg}\n\nPATIENT QUERY:\n{patient_text}"
    else:
        text_content = f"INSTRUCTIONS:\n{system_msg}\n\nPlease analyze the provided media."

    if has_video:
        text_content += "\n\nThe patient uploaded a video; use the extracted video frames below as visual references."

    content.append({"type": "text", "text": text_content})

    if image_filepath:
        content.append({
            "type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{_encode_pil_image(image_filepath)}"},
        })

    if has_video:
        for frame in extract_best_frames(video_filepath):
            content.append({
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{_encode_cv2_frame(frame)}"},
            })

    response = client.chat.completions.create(
        model=model,
        max_tokens=1500,
        messages=[
            {"role": "user", "content": content},
        ],
    )
    return response.choices[0].message.content
