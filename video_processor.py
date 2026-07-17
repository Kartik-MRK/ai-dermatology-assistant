"""video_processor.py — 720p compression and ORB-based frame extraction.

Pipeline:
1. Compress video to 720p if needed (uses OpenCV resize, no ffmpeg needed).
2. Sample 2 frames/sec.
3. Reject dark/overexposed frames.
4. Score remaining frames by ORB keypoint count.
5. Remove near-duplicates via ORB descriptor matching.
6. Return top-6 frames ranked by keypoint count.
"""

import tempfile
from pathlib import Path

import cv2
import numpy as np


# ─── constants ───────────────────────────────────────────────────────────────
MAX_HEIGHT = 720
MAX_WIDTH = 1280
FRAMES_PER_SECOND = 2
MAX_FRAMES = 6

# brightness thresholds (mean pixel value on grayscale frame)
MIN_BRIGHTNESS = 30   # too dark
MAX_BRIGHTNESS = 220  # overexposed

# ORB duplicate threshold: fraction of matched keypoints relative to the
# smaller frame's count that triggers "same scene" classification
DUPLICATE_MATCH_RATIO = 0.75
# ponytail: BFMatcher with crossCheck is O(n*m); fine for ≤20 frames of ≤500 kps each.
#           Upgrade to FLANN if frame count or descriptor count grows significantly.


def _compress_to_720p(video_path: str) -> str:
    """Return path to a 720p-compressed copy, or the original if already ≤720p."""
    cap = cv2.VideoCapture(video_path)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    cap.release()

    if height <= MAX_HEIGHT and width <= MAX_WIDTH:
        return video_path

    # compute scale to fit within 1280x720 while preserving aspect ratio
    scale = min(MAX_WIDTH / width, MAX_HEIGHT / height)
    new_w = int(width * scale) & ~1   # ensure even dimensions for codec
    new_h = int(height * scale) & ~1

    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")

    tmp = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    out = cv2.VideoWriter(tmp.name, fourcc, fps, (new_w, new_h))

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        out.write(cv2.resize(frame, (new_w, new_h), interpolation=cv2.INTER_AREA))

    cap.release()
    out.release()
    return tmp.name


def _is_valid_brightness(gray_frame: np.ndarray) -> bool:
    mean = gray_frame.mean()
    return MIN_BRIGHTNESS <= mean <= MAX_BRIGHTNESS


def _orb_score(frame: np.ndarray, orb: cv2.ORB) -> tuple[int, np.ndarray | None]:
    """Return (keypoint_count, descriptors) for a BGR frame."""
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    kps, desc = orb.detectAndCompute(gray, None)
    return len(kps), desc


def _is_duplicate(desc_a: np.ndarray, desc_b: np.ndarray, matcher: cv2.BFMatcher) -> bool:
    """True if desc_a and desc_b are too similar (near-duplicate frames)."""
    if desc_a is None or desc_b is None:
        return False
    matches = matcher.match(desc_a, desc_b)
    threshold = DUPLICATE_MATCH_RATIO * min(len(desc_a), len(desc_b))
    return len(matches) >= threshold


def extract_best_frames(video_path: str) -> list[np.ndarray]:
    """
    Full pipeline: compress → sample → filter → score → deduplicate → top-6.

    Returns a list of BGR numpy arrays (at most MAX_FRAMES).
    """
    compressed = _compress_to_720p(video_path)

    cap = cv2.VideoCapture(compressed)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_interval = max(1, int(fps / FRAMES_PER_SECOND))

    orb = cv2.ORB_create(nfeatures=500)
    matcher = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)

    # ── sample and score ──────────────────────────────────────────────────────
    candidates: list[tuple[int, np.ndarray, np.ndarray]] = []  # (score, frame, desc)
    frame_idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame_idx % frame_interval == 0:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            if _is_valid_brightness(gray):
                kp_count, desc = _orb_score(frame, orb)
                if kp_count > 0 and desc is not None:
                    candidates.append((kp_count, frame, desc))
        frame_idx += 1
    cap.release()

    # sort by score descending so highest-quality frames go first
    candidates.sort(key=lambda x: x[0], reverse=True)

    # ── deduplicate ───────────────────────────────────────────────────────────
    kept: list[tuple[int, np.ndarray, np.ndarray]] = []
    for score, frame, desc in candidates:
        if any(_is_duplicate(desc, k[2], matcher) for k in kept):
            continue
        kept.append((score, frame, desc))
        if len(kept) >= MAX_FRAMES:
            break

    return [frame for _, frame, _ in kept]
