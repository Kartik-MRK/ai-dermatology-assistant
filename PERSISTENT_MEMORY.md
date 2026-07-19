# Persistent Memory System

Architecture reference for the AI Skin Specialist's three-layer memory system.

---

## Overview

The chatbot is stateless per-call (Gradio fires a new function call each time), but simulates persistent memory through three JSON files written atomically to the `memory/` directory.

```
memory/
├── recent_buffer.json     — verbatim recent messages (working memory)
├── running_summary.json   — incremental compressed history
└── patient_memory.json    — stable patient facts (source of truth)
```

> **Privacy note**: The `memory/` directory is `.gitignore`d and should never be committed.

---

## Layer 1 — Recent Buffer

**File:** `memory/recent_buffer.json`

**Purpose:** Preserve the most recent conversation turns verbatim.

- Messages are appended as-is — no summarization.
- Ordering is preserved (FIFO).
- Each entry stores `role`, `content`, and a UTC timestamp.
- This is the working memory — what the model reads most closely.

**Eviction rule:** When the total token budget of the buffer exceeds `MEMORY_TOKEN_THRESHOLD`, the oldest messages (everything except the most recent `MEMORY_RECENT_PROTECTED` turns) become eligible for summarization. They are compressed into the Running Summary and removed from the buffer.

---

## Layer 2 — Running Summary

**File:** `memory/running_summary.json`

**Purpose:** Compress old conversations into a structured medical summary.

The summary is **never rewritten from scratch**. Every update is incremental:

```
existing_summary  +  old_messages  →  updated_summary
```

**Structure:**
```json
{
  "initial_complaint": "string",
  "timeline": ["..."],
  "symptoms_progression": ["..."],
  "treatments_tried": ["..."],
  "doctor_suggestions": ["..."],
  "patient_feedback": ["..."],
  "open_issues": ["..."],
  "resolved_issues": ["..."]
}
```

**Always discarded from summaries:**
- Greetings and closings
- Small talk
- Repeated information
- Thank-you messages
- General acknowledgements

---

## Layer 3 — Patient Memory

**File:** `memory/patient_memory.json`

**Purpose:** Store stable, long-lived facts about the patient. This is the **source of truth** — not a summary.

**Structure:**
```json
{
  "age": null,
  "gender": null,
  "weight": null,
  "height": null,
  "known_conditions": [],
  "allergies": [],
  "current_medications": [],
  "past_medications": [],
  "lifestyle": null,
  "food_history": [],
  "past_diagnoses": [],
  "possible_diagnoses": [],
  "previous_dermatology_visits": [],
  "confirmed_findings": [],
  "risk_factors": [],
  "family_history": [],
  "notes": []
}
```

**Update rules:**
- Fields are updated **only** when the user explicitly states a stable fact.
- Existing values are never overwritten unless the user explicitly corrects them.
- List fields are append-only (no duplicates).
- `possible_diagnoses` **never** automatically become `confirmed_findings`.
- Every diagnosis entry should include confidence, timestamp, and source.

**Examples:**

| User says | Action |
|-----------|--------|
| "I am 28 years old" | Update `age = 28` |
| "I am allergic to penicillin" | Append `"penicillin"` to `allergies` |
| "The rash is worse today" | **No update** — goes to Recent Buffer only |
| "Hello" | **No update** |

---

## Memory Update Pipeline

For every incoming user message:

```
Step 1  →  Append message to Recent Buffer (always)

Step 2  →  Ask LLM: does this message contain stable patient facts?
             If yes  →  update only affected fields in Patient Memory
             If no   →  skip

Step 3  →  Count tokens in Recent Buffer
             If total > MEMORY_TOKEN_THRESHOLD:
               Summarize oldest portion only
               Merge into Running Summary
               Delete only the summarized messages
               Recent messages remain untouched
```

After getting the doctor's response:
```
Step 1b →  Append assistant response to Recent Buffer
```

---

## Prompt Assembly

Every LLM call is assembled as:

```
SYSTEM PROMPT
     +
PATIENT MEMORY       ← stable facts
     +
RUNNING SUMMARY      ← compressed history
     +
RECENT BUFFER        ← verbatim recent turns (history before current)
     ↓
[LLM SYSTEM MESSAGE]

CURRENT USER MESSAGE ← passed as the user content block (with images/video)
```

The full history is **never** sent to the model. Only the assembled context is sent.

---

## Configuration

All thresholds are configurable via `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `MEMORY_TOKEN_THRESHOLD` | `2800` | Recent buffer token budget (~70% of 4096-token window) |
| `MEMORY_RECENT_PROTECTED` | `4` | Minimum recent messages never summarized |

Token counting uses a character-based approximation (`len(text) // 4`), which is accurate enough for budget management without adding dependencies.

---

## File Safety

All writes are **atomic**: data is written to a temporary file first, then renamed to replace the target. This prevents corruption if the process is killed mid-write.

If a JSON file is corrupted on disk, the system falls back to empty defaults and continues operating.

---

## Module Map

```
memory_manager.py       — MemoryManager class (all three layers)
doctor_brain.py         — LLM router (also exposes call_llm for memory pipeline)
doctor_brain_ollama.py  — Ollama backend
doctor_brain_groq.py    — Groq backend
main.py                 — Wires memory pipeline into process_inputs()
```
