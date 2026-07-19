// services/api.js — all backend communication
const BASE = '/api'

/**
 * Send patient input (audio/image/video/text) to the AI pipeline.
 * @param {Object} params
 * @param {Blob|null}   params.audio
 * @param {File|null}   params.image
 * @param {File|null}   params.video
 * @param {string|null} params.text
 * @returns {Promise<{transcript: string, response_text: string, audio_b64: string|null}>}
 */
export async function analyze({ audio = null, image = null, video = null, text = null }) {
  const form = new FormData()
  if (audio) form.append('audio', audio, 'recording.webm')
  if (image) form.append('image', image)
  if (video) form.append('video', video)
  if (text)  form.append('text', text)

  const res = await fetch(`${BASE}/analyze`, { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Unknown error' }))
    throw new Error(err.detail || `HTTP ${res.status}`)
  }
  return res.json()
}

export async function getMemory() {
  const res = await fetch(`${BASE}/memory`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function resetMemory() {
  const res = await fetch(`${BASE}/memory/reset`, { method: 'POST' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
