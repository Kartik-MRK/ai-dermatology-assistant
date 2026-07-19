// utils/audio.js — play audio from a base64 string
let currentAudio = null

export function playBase64Audio(b64) {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio = null
  }
  const src = `data:audio/mp3;base64,${b64}`
  const audio = new Audio(src)
  currentAudio = audio
  return audio.play().catch(() => {})   // ignore autoplay policy errors
}

export function stopAudio() {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
}
