
// pages/ChatPage.jsx — main chat canvas
import { useEffect, useRef, useState } from 'react'
import ChatMessage from '../components/ChatMessage.jsx'
import InputBar from '../components/InputBar.jsx'
import { analyze } from '../services/api.js'
import { playBase64Audio } from '../utils/audio.js'

const GREETING = {
  role: 'assistant',
  id: 'greeting',
  text: "Hello! I'm your AI Dermatology Assistant. You can describe your skin symptoms in text and I'll give you a preliminary assessment — no image required. If I need a closer look, I'll ask you to upload a photo or video. How can I help you today?",
}

export default function ChatPage() {
  const [messages, setMessages] = useState([GREETING])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSubmit({ text, audio, image, video }) {
    setError(null)
    const mediaUrl  = image ? URL.createObjectURL(image) : video ? URL.createObjectURL(video) : null
    const mediaType = video ? 'video' : 'image'

    // optimistic user message
    const userMsg = { role:'user', id: Date.now(), text: text || '🎤 Voice input', mediaUrl, mediaType }
    const loadingMsg = { role:'assistant', id: Date.now() + 1, loading: true }
    setMessages(prev => [...prev, userMsg, loadingMsg])
    setLoading(true)

    try {
      const data = await analyze({ audio, image, video, text })
      const assistantMsg = {
        role: 'assistant',
        id: Date.now() + 2,
        text: data.response_text,
        audiob64: data.audio_b64 || null,
        transcript: data.transcript,
      }
      setMessages(prev => prev.filter(m => !m.loading).concat(assistantMsg))

      if (data.audio_b64) {
        await playBase64Audio(data.audio_b64)
      }
    } catch (err) {
      setMessages(prev => prev.filter(m => !m.loading).concat({
        role:'assistant', id: Date.now() + 2,
        text:`⚠️ Error: ${err.message}`,
      }))
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Top bar */}
      <header className="h-16 flex justify-between items-center px-6 border-b border-clinical-border bg-clinical-bg/80 backdrop-blur-xl sticky top-0 z-40 transition-colors duration-300">
        <h1 className="font-extrabold text-clinical-accent text-2xl tracking-tight">DermAI Clinical</h1>
        <div className="flex items-center gap-4">
          <button className="text-clinical-warning border border-clinical-warning/30 bg-clinical-warning/5 hover:bg-clinical-warning/10 px-4 py-1.5 rounded-full text-xs cursor-pointer flex items-center gap-1.5 tracking-widest font-mono transition-colors">
            <span className="material-symbols-outlined text-base">warning</span>
            Emergency Protocol
          </button>
          <div className="w-[1px] h-6 bg-clinical-border transition-colors duration-300" />
          <IconBtn icon="notifications" />
          <IconBtn icon="account_circle" />
        </div>
      </header>

      {/* Chat canvas */}
      <div className="flex-1 overflow-y-auto px-6 pt-8 pb-56 flex flex-col items-center">
        <div className="w-full max-w-3xl flex flex-col gap-8">
          {messages.map(msg => (
            <ChatMessage key={msg.id} msg={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <InputBar onSubmit={handleSubmit} loading={loading} />

      {error && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 bg-red-950/90 text-red-200 px-5 py-2.5 rounded-lg text-sm z-[100] backdrop-blur-md border border-red-500/30">
          {error}
        </div>
      )}
    </>
  )
}

function IconBtn({ icon }) {
  return (
    <button className="w-10 h-10 rounded-full border-none bg-transparent text-clinical-textMuted hover:text-clinical-accent hover:bg-clinical-accent/10 cursor-pointer flex items-center justify-center transition-colors">
      <span className="material-symbols-outlined">{icon}</span>
    </button>
  )
}
