"""memory_manager.py — Three-layer persistent memory for the AI Skin Specialist.

Layers:
  1. Recent Buffer   — verbatim recent messages  → memory/recent_buffer.json
  2. Running Summary — incremental compressed history → memory/running_summary.json
  3. Patient Memory  — stable medical facts       → memory/patient_memory.json

All writes are atomic (temp-file + rename) to prevent corruption.
Token counting uses a character-based approximation (4 chars ≈ 1 token).
"""

import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

MEMORY_DIR = Path(__file__).resolve().parent / "memory"

# Configurable via .env
# ponytail: char-based token estimate; accurate enough for budget checking.
#           Upgrade to tiktoken if sub-token precision becomes necessary.
TOKEN_THRESHOLD = int(os.environ.get("MEMORY_TOKEN_THRESHOLD", "2800"))
RECENT_PROTECTED = int(os.environ.get("MEMORY_RECENT_PROTECTED", "4"))

_RECENT_PATH = MEMORY_DIR / "recent_buffer.json"
_SUMMARY_PATH = MEMORY_DIR / "running_summary.json"
_PATIENT_PATH = MEMORY_DIR / "patient_memory.json"

_EMPTY_PATIENT: dict[str, Any] = {
    "age": None,
    "gender": None,
    "weight": None,
    "height": None,
    "known_conditions": [],
    "allergies": [],
    "current_medications": [],
    "past_medications": [],
    "lifestyle": None,
    "food_history": [],
    "past_diagnoses": [],
    "possible_diagnoses": [],
    "previous_dermatology_visits": [],
    "confirmed_findings": [],
    "risk_factors": [],
    "family_history": [],
    "notes": [],
}

_EMPTY_SUMMARY: dict[str, Any] = {
    "initial_complaint": "",
    "timeline": [],
    "symptoms_progression": [],
    "treatments_tried": [],
    "doctor_suggestions": [],
    "patient_feedback": [],
    "open_issues": [],
    "resolved_issues": [],
}


# ── helpers ───────────────────────────────────────────────────────────────────

def _approx_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def _atomic_write(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", dir=path.parent, delete=False, suffix=".tmp", encoding="utf-8"
    ) as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        tmp = f.name
    Path(tmp).replace(path)


def _load(path: Path, default: Any) -> Any:
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return default
    return default


def _strip_fences(text: str) -> str:
    """Remove markdown code fences that LLMs sometimes wrap JSON in."""
    text = text.strip()
    for fence in ("```json", "```"):
        if text.startswith(fence):
            text = text[len(fence):]
        if text.endswith("```"):
            text = text[:-3]
    return text.strip()


# ── MemoryManager ─────────────────────────────────────────────────────────────

class MemoryManager:
    """Manages the three-layer memory for one patient session."""

    def __init__(self) -> None:
        MEMORY_DIR.mkdir(parents=True, exist_ok=True)
        self.recent: list[dict] = _load(_RECENT_PATH, [])
        self.summary: dict = _load(_SUMMARY_PATH, dict(_EMPTY_SUMMARY))
        self.patient: dict = _load(_PATIENT_PATH, dict(_EMPTY_PATIENT))

    # ── Step 1 ────────────────────────────────────────────────────────────────
    def add_message(self, role: str, content: str) -> None:
        """Append a message to the recent buffer."""
        self.recent.append({
            "role": role,
            "content": content,
            "ts": datetime.now(timezone.utc).isoformat(),
        })
        _atomic_write(_RECENT_PATH, self.recent)

    # ── Step 2 ────────────────────────────────────────────────────────────────
    def maybe_update_patient_memory(self, message: str, call_llm_fn) -> bool:
        """
        Ask the LLM whether the message contains stable patient facts.
        Updates only the affected fields. Returns True if anything changed.
        """
        prompt = (
            "You are a precise medical data extractor.\n"
            "Determine whether the patient message below contains STABLE PERSONAL FACTS "
            "(age, gender, weight, height, allergies, medications, known conditions, "
            "lifestyle, food history, risk factors, family history).\n\n"
            "If YES — return a JSON object containing ONLY the fields to update from:\n"
            "age, gender, weight, height, known_conditions, allergies, "
            "current_medications, past_medications, lifestyle, food_history, "
            "risk_factors, family_history, notes\n\n"
            "List-type fields should be arrays.\n"
            "If NO stable facts — return exactly: {\"update_required\": false}\n\n"
            "Return ONLY valid JSON. No explanation.\n\n"
            f"Patient message: {message}"
        )
        try:
            raw = call_llm_fn([
                {"role": "system", "content": "You are a precise medical data extractor. Output only valid JSON."},
                {"role": "user", "content": prompt},
            ])
            updates = json.loads(_strip_fences(raw))
        except Exception:
            return False

        if updates.get("update_required") is False or not updates:
            return False

        updates.pop("update_required", None)
        changed = False
        for field, value in updates.items():
            if field not in self.patient:
                continue
            current = self.patient[field]
            if isinstance(current, list):
                new_items = [v for v in (value if isinstance(value, list) else [value])
                             if v not in current]
                if new_items:
                    self.patient[field].extend(new_items)
                    changed = True
            elif current != value and value is not None:
                self.patient[field] = value
                changed = True

        if changed:
            _atomic_write(_PATIENT_PATH, self.patient)
        return changed

    # ── Step 3 ────────────────────────────────────────────────────────────────
    def maybe_compress(self, call_llm_fn) -> bool:
        """
        If the recent buffer exceeds the token budget, summarize the oldest
        portion and merge it into the running summary. Recent messages are
        never summarized.
        """
        total = sum(_approx_tokens(m["content"]) for m in self.recent)
        if total <= TOKEN_THRESHOLD or len(self.recent) <= RECENT_PROTECTED:
            return False

        to_summarize = self.recent[:-RECENT_PROTECTED]
        self.recent = self.recent[-RECENT_PROTECTED:]

        convo_text = "\n".join(
            f"{m['role'].upper()}: {m['content']}" for m in to_summarize
        )
        prompt = (
            f"Existing summary (JSON):\n{json.dumps(self.summary, indent=2)}\n\n"
            f"New conversation to merge:\n{convo_text}\n\n"
            "Produce an UPDATED summary by merging the new conversation into the existing one.\n"
            "Preserve all existing medical information. Add new relevant facts.\n"
            "DISCARD: greetings, small talk, repeated info, thank-you messages.\n"
            "Return ONLY a valid JSON object with these exact keys:\n"
            "initial_complaint, timeline, symptoms_progression, treatments_tried, "
            "doctor_suggestions, patient_feedback, open_issues, resolved_issues"
        )
        try:
            raw = call_llm_fn([
                {
                    "role": "system",
                    "content": (
                        "You are a medical conversation summarizer. "
                        "Output only a valid JSON object with the exact keys requested."
                    ),
                },
                {"role": "user", "content": prompt},
            ])
            merged = json.loads(_strip_fences(raw))
            if all(k in merged for k in _EMPTY_SUMMARY):
                self.summary = merged
        except Exception:
            pass  # keep existing summary; buffer still trimmed

        _atomic_write(_RECENT_PATH, self.recent)
        _atomic_write(_SUMMARY_PATH, self.summary)
        return True

    # ── Prompt assembly ───────────────────────────────────────────────────────
    def build_prompt_context(self) -> str:
        """
        Build the memory context block to inject into the LLM system prompt.
        Call this BEFORE add_message() for the current turn so the current
        user message is sent explicitly — not duplicated in the context.
        """
        parts: list[str] = []

        # Patient Memory — only non-empty fields
        pm_lines = []
        for key, val in self.patient.items():
            if val:
                label = key.replace("_", " ").title()
                pm_lines.append(f"  {label}: {val}")
        if pm_lines:
            parts.append("=== PATIENT MEMORY ===")
            parts.extend(pm_lines)

        # Running Summary — only if non-empty
        if any(v for v in self.summary.values() if v):
            parts.append("\n=== PATIENT JOURNEY SUMMARY ===")
            for key, val in self.summary.items():
                if not val:
                    continue
                label = key.replace("_", " ").title()
                if isinstance(val, list):
                    parts.append(f"  {label}:")
                    parts.extend(f"    - {item}" for item in val)
                else:
                    parts.append(f"  {label}: {val}")

        # Recent Buffer
        if self.recent:
            parts.append("\n=== RECENT CONVERSATION ===")
            for m in self.recent:
                parts.append(f"  {m['role'].upper()}: {m['content']}")

        return "\n".join(parts) if parts else ""
