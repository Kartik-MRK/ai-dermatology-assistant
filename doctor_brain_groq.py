import base64
import os
from io import BytesIO

import cv2
from dotenv import load_dotenv
from groq import Groq
from PIL import Image

from video_processor import extract_best_frames

load_dotenv()


def encode_image_for_groq(filepath):
    image = Image.open(filepath)
    image.thumbnail((1024, 1024))

    buffer = BytesIO()
    image.convert("RGB").save(buffer, format="JPEG", quality=75)
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


def _get_client() -> Groq:
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise ValueError("Missing GROQ_API_KEY in .env or environment")
    return Groq(api_key=api_key)


def _get_model() -> str:
    return os.environ.get("GROQ_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct")


def call_llm(messages: list[dict]) -> str:
    """Bare LLM call used by the memory pipeline (no vision, no system injection)."""
    response = _get_client().chat.completions.create(
        model=_get_model(),
        max_completion_tokens=1000,
        messages=messages,
    )
    return response.choices[0].message.content


def _encode_cv2_frame(frame) -> str:
    """Encode an OpenCV BGR frame to a base64 JPEG string."""
    _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
    return base64.b64encode(buf.tobytes()).decode("utf-8")


def brain_of_the_doctor(
    patient_text, image_filepath=None, video_filepath=None, memory_context: str = ""
):
    # ── build content blocks ──────────────────────────────────────────────────
    content = []

    has_video = bool(video_filepath)
    prompt = (
        "You are a confident, natural doctor specializing in skin care. "
        "Speak with the reassurance, clarity, and authority of a real doctor. "
        "Limit your entire response to two or three sentences maximum. "
        "Do not use any special characters, symbols, asterisks, or markdown "
        "formatting in your response because it will be converted directly to audio.\n\n"
        f"Patient text: {patient_text}"
    )
    if has_video:
        prompt += "\nThe patient uploaded a video; use the extracted video frames below as visual references."

    content.append({"type": "text", "text": prompt})

    if image_filepath:
        content.append({
            "type": "image_url",
            "image_url": {"url": f"data:image/jpeg;base64,{encode_image_for_groq(image_filepath)}"},
        })

    if has_video:
        for frame in extract_best_frames(video_filepath):
            content.append({
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{_encode_cv2_frame(frame)}"},
            })

    system_msg = (
        "You are a knowledgeable and empathetic dermatology assistant. "
        "When a patient describes symptoms WITHOUT providing an image or video, give your best preliminary assessment based on the description alone — "
        "do NOT refuse to answer. If the description is vague or more visual detail would help, ASK the patient for an image or video. "
        "Ask relevant follow-up questions if needed to narrow down the diagnosis (e.g., duration, location, itching, spreading, prior history). "
        "When visual media IS provided, analyse it carefully and integrate it with the patient text. "
        "Keep responses concise (2–4 sentences), conversational, and avoid markdown formatting "
        "since responses may be converted to audio."
    )
    if memory_context:
        system_msg = f"{system_msg}\n\n{memory_context}"

    response = _get_client().chat.completions.create(
        model=_get_model(),
        max_completion_tokens=1000,
        messages=[
            {"role": "system", "content": system_msg},
            {"role": "user", "content": content},
        ],
    )
    return response.choices[0].message.content



# OLD CODE KEPT FOR REFERENCE
# import base64
# import os
# from io import BytesIO
#
# from dotenv import load_dotenv
# from groq import Groq
# from PIL import Image
#
#
# folder = os.path.dirname(__file__)
# env_path = os.path.join(folder, ".env")
# load_dotenv(env_path)
#
# api_key = os.environ.get("GROQ_API_KEY")
# if not api_key:
#     raise ValueError("Missing GROQ_API_KEY in .env or environment")
#
#
# image_path = os.path.join(folder, "sample-image.png")
#
# image = Image.open(image_path)
# image.thumbnail((1024, 1024))
#
# buffer = BytesIO()
# image.convert("RGB").save(buffer, format="JPEG", quality=75)
# image_data = base64.b64encode(buffer.getvalue()).decode("utf-8")
#
# client = Groq(api_key=api_key)
#
# response = client.chat.completions.create(
#     model=os.environ.get("GROQ_MODEL", "llama-3.2-90b-vision-preview"),
#     max_completion_tokens=1000,
#     messages=[
#         {
#             "role": "system",
#             "content": "You are a helpful medical assistant. Give general information, not a diagnosis.",
#         },
#         {
#             "role": "user",
#             "content": [
#                 {
#                     "type": "text",
#                     "text": "What do you see in this image? Give general skin care advice, not a diagnosis.",
#                 },
#                 {
#                     "type": "image_url",
#                     "image_url": {
#                         "url": f"data:image/jpeg;base64,{image_data}",
#                     },
#                 },
#             ],
#         },
#     ],
# )
#
# print(response.choices[0].message.content)
