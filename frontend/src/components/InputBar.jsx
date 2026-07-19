// components/InputBar.jsx — floating input area matching Stitch design
import { useRef, useState } from 'react'
import { useVoiceRecorder } from '../hooks/useVoiceRecorder.js'

export default function InputBar({ onSubmit, loading }) {
  const [text, setText] = useState('')
  const [image, setImage] = useState(null)
  const [video, setVideo] = useState(null)
  const imageRef = useRef()
  const videoRef = useRef()
  const textRef = useRef()
  const { recording, audioBlob, start, stop, clear: clearAudio } = useVoiceRecorder()

  const hasMedia = image || video

  function handleImagePick(e) {
    const file = e.target.files[0]
    if (!file) return
    setImage(file)
    setVideo(null)
  }

  function handleVideoPick(e) {
    const file = e.target.files[0]
    if (!file) return
    setVideo(file)
    setImage(null)
  }

  function removeMedia() { setImage(null); setVideo(null) }

  async function handleSend() {
    if (loading) return
    const hasInput = text.trim() || audioBlob
    if (!hasInput) return

    const payload = {
      text: text.trim() || null,
      audio: audioBlob || null,
      image: image || null,
      video: video || null,
    }
    setText('')
    clearAudio()
    if (textRef.current) textRef.current.style.height = 'auto'
    await onSubmit(payload)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const canSend = !loading && !!(text.trim() || audioBlob || image || video)

  return (
    <div 
      className="absolute bottom-0 left-0 w-full px-6 pb-8 flex justify-center z-20 pointer-events-none"
    >
      {/* Background gradient fade */}
      <div 
        className="absolute bottom-0 left-0 w-full h-32 pointer-events-none z-[-1]"
        style={{ background: 'linear-gradient(to top, var(--color-bg) 10%, transparent)' }}
      />
      
      <div className="w-full max-w-3xl flex flex-col pointer-events-auto">
        
        <div className="space-y-3 drop-shadow-2xl">
          {/* Attachments / Status Strip */}
          <div className="flex flex-wrap gap-2">
            {hasMedia && (
              <div className="relative group bg-clinical-sidebar border border-transparent rounded-xl p-2 flex items-center gap-2.5 max-w-[200px] shadow-sm animate-fade-in">
                {image
                  ? <img src={URL.createObjectURL(image)} alt="attachment" className="w-10 h-10 object-cover rounded-lg" />
                  : <video src={URL.createObjectURL(video)} className="w-10 h-10 object-cover rounded-lg" muted />
                }
                <div className="overflow-hidden">
                  <p className="text-[11px] text-clinical-text truncate font-medium">{image ? image.name : video.name}</p>
                  <p className="text-[10px] text-clinical-textMuted">Media attached</p>
                </div>
                <button
                  onClick={removeMedia}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-clinical-warning text-white rounded-full flex items-center justify-center text-[10px] hover:bg-red-600 transition-all cursor-pointer shadow-md"
                >
                  <span className="material-symbols-outlined text-[12px]">close</span>
                </button>
              </div>
            )}

            {/* Voice recording indicator */}
            {recording && (
              <div className="px-4 py-2 bg-clinical-warning/10 border border-transparent rounded-full inline-flex items-center gap-2.5 text-clinical-warning text-xs font-mono shadow-sm animate-fade-in">
                <div className="w-2 h-2 rounded-full bg-clinical-warning animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                Recording...
              </div>
            )}
            {audioBlob && !recording && (
              <div className="px-4 py-2 bg-clinical-accent/10 border border-transparent rounded-full inline-flex items-center gap-2.5 text-clinical-accent text-xs font-mono shadow-sm animate-fade-in">
                <span className="material-symbols-outlined text-sm">mic</span>
                Voice ready
                <button onClick={clearAudio} className="bg-transparent border-none text-clinical-textMuted hover:text-clinical-warning cursor-pointer ml-1 transition-colors hover:scale-110">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            )}
          </div>

          {/* Main Input Container - The Capsule Pill */}
          <div className="relative bg-clinical-sidebar border border-transparent rounded-[28px] p-2 transition-all duration-300 focus-within:ring-2 focus-within:ring-clinical-accentSoft focus-within:border-transparent shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
            <div className="flex flex-col px-3 pt-2">
              <textarea
                ref={textRef}
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={handleKey}
                rows="1" 
                className="bg-transparent text-clinical-text text-[15px] focus:outline-none resize-none placeholder-clinical-textMuted w-full py-1 max-h-32 leading-relaxed" 
                placeholder="Describe your skin concern or upload an image..."
                onInput={e => {
                  e.target.style.height = 'auto'
                  e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
                }}
              />
            </div>
            
            <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-2 px-1">
              {/* Hidden inputs */}
              <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
              <input ref={videoRef} type="file" accept="video/*" className="hidden" onChange={handleVideoPick} />

              {/* Media Buttons Group */}
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => imageRef.current?.click()}
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-clinical-card text-clinical-textMuted hover:text-clinical-accent transition-all duration-200 cursor-pointer" 
                  title="Attach Image"
                >
                  <span className="material-symbols-outlined text-[20px]">image</span>
                </button>
                <button 
                  onClick={() => videoRef.current?.click()}
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-clinical-card text-clinical-textMuted hover:text-clinical-accent transition-all duration-200 cursor-pointer" 
                  title="Attach Video"
                >
                  <span className="material-symbols-outlined text-[20px]">movie</span>
                </button>
                <button 
                  onClick={recording ? stop : start}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
                    recording ? 'bg-clinical-warning/20 text-clinical-warning' : 'hover:bg-clinical-card text-clinical-textMuted hover:text-clinical-accent'
                  }`}
                  title={recording ? 'Stop recording' : 'Voice Input'}
                >
                  <span className="material-symbols-outlined text-[20px]">mic</span>
                </button>
              </div>

              {/* Send Button */}
              <button 
                onClick={handleSend}
                disabled={!canSend}
                className={`w-10 h-10 rounded-full transition-all duration-300 flex items-center justify-center ${
                  canSend
                    ? 'bg-clinical-accent text-clinical-bg shadow-sm hover:opacity-90 hover:scale-105 active:scale-95 cursor-pointer'
                    : 'bg-clinical-card text-clinical-textMuted cursor-not-allowed border border-transparent'
                }`}
                title="Send query"
              >
                {loading
                  ? <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                  : <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>arrow_upward</span>
                }
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
