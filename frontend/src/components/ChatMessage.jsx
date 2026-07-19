import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { stopAudio } from '../utils/audio.js'

export default function ChatMessage({ msg }) {
  const isUser = msg.role === 'user'

  if (isUser) {
    return (
      <div className="flex gap-4 max-w-[90%] self-end flex-row-reverse">
        <div className="w-10 h-10 rounded-[10px] bg-clinical-sidebar border border-clinical-border flex items-center justify-center shrink-0 overflow-hidden">
          <span className="material-symbols-outlined text-clinical-textMuted">person</span>
        </div>
        <div className="flex flex-col gap-2 items-end">
          {msg.text && (
            <div className="bg-clinical-accent text-white px-5 py-3.5 rounded-[18px_4px_18px_18px] text-base leading-[1.6] shadow-[0_4px_24px_rgba(20,184,166,0.12)]">
              {msg.text}
            </div>
          )}
          {msg.mediaUrl && (
            <MediaPreview url={msg.mediaUrl} type={msg.mediaType} />
          )}
        </div>
      </div>
    )
  }

  // AI message
  return (
    <div className="flex gap-4 max-w-[90%] w-full">
      <div className="w-10 h-10 rounded-[10px] bg-clinical-card border border-clinical-border flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-clinical-accent">biotech</span>
      </div>
      <div className="flex flex-col gap-3 w-full">
        {msg.loading ? (
          <TypingIndicator />
        ) : (
          <>
            <div className="relative bg-clinical-card border border-clinical-border px-5 py-3.5 pr-12 rounded-[4px_18px_18px_18px] text-base leading-[1.7] text-clinical-text group">
              <ReactMarkdown>{msg.text}</ReactMarkdown>
              {msg.audiob64 && <AudioPlayer b64={msg.audiob64} />}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function MediaPreview({ url, type }) {
  return (
    <div className="relative w-64 h-48 rounded-[10px] overflow-hidden border border-clinical-border self-end">
      {type === 'video'
        ? <video src={url} className="w-full h-full object-cover" muted />
        : <img src={url} alt="upload" className="w-full h-full object-cover" />
      }
      <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md rounded px-2 py-1 text-[10px] text-clinical-accent flex items-center gap-1 font-mono">
        <span className="material-symbols-outlined text-xs">done_all</span> Uploaded
      </div>
    </div>
  )
}

function AudioPlayer({ b64 }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = new Audio(`data:audio/mp3;base64,${b64}`)
    audio.onplay = () => setIsPlaying(true)
    audio.onpause = () => setIsPlaying(false)
    audio.onended = () => setIsPlaying(false)
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.src = ''
    }
  }, [b64])

  function togglePlay() {
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      stopAudio() // Stop any globally playing auto-play audio
      audioRef.current.play().catch(console.error)
    }
  }

  return (
    <button
      onClick={togglePlay}
      title={isPlaying ? "Pause response" : "Play response"}
      className="absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-accent)_20%,transparent)] backdrop-blur-md border border-transparent text-clinical-accent shadow-sm hover:bg-[color-mix(in_srgb,var(--color-accent)_35%,transparent)] cursor-pointer transition-all duration-300 opacity-90 hover:opacity-100 group-hover:opacity-100"
    >
      <span className="material-symbols-outlined text-[18px] drop-shadow-sm">
        {isPlaying ? 'pause' : 'play_arrow'}
      </span>
    </button>
  )
}

function TypingIndicator() {
  return (
    <div className="bg-clinical-card border border-clinical-border px-5 py-3.5 rounded-[4px_18px_18px_18px] flex gap-1.5 items-center w-fit">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-2 h-2 rounded-full bg-clinical-accent opacity-70 animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  )
}
