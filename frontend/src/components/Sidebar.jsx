import { useState } from 'react'
import ThemeSettings from './ThemeSettings'
import { resetMemory } from '../services/api.js'

export default function Sidebar() {
  const [showSettings, setShowSettings] = useState(false)

  const handleNewAnalysis = async () => {
    try {
      await resetMemory()
    } catch (e) {
      console.error("Failed to reset memory", e)
    } finally {
      window.location.reload()
    }
  }

  return (
    <>
      <aside className="w-[280px] shrink-0 h-screen fixed left-0 top-0 bg-clinical-sidebar border-r border-clinical-border flex flex-col p-4 gap-6 z-30 transition-colors duration-300">
        
        {/* Header */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-lg bg-clinical-bg border border-clinical-border flex items-center justify-center overflow-hidden shrink-0 transition-colors duration-300">
            <span className="material-symbols-outlined text-clinical-accent" style={{ fontVariationSettings: "'FILL' 1" }}>biotech</span>
          </div>
          <div>
            <div className="font-bold text-clinical-accent text-lg tracking-tight">DermAI Pro</div>
            <div className="text-xs text-clinical-textMuted font-mono tracking-wider">Clinical Instance v2.4</div>
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handleNewAnalysis}
          className="w-full bg-clinical-accent text-white hover:bg-clinical-accentHover transition-colors border-none rounded-lg py-3 font-bold text-sm tracking-wide cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(20,184,166,0.15)] font-mono"
        >
          <span className="material-symbols-outlined text-xl">add</span>
          New Analysis
        </button>

        {/* Nav */}
        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto">
          <NavItem icon="add_circle" label="New Diagnostic" active />
          <NavItem icon="history" label="History" />
          <NavItem icon="description" label="Clinical Documents" />

          <div className="mt-6 mb-2 px-4">
            <span className="text-xs text-clinical-textMuted/70 font-mono tracking-[0.1em] uppercase">Recent Sessions</span>
          </div>

          <SessionItem label="Basal Cell Analysis" time="Today, 09:41 AM" />
          <SessionItem label="Skin Rash Check" time="Today, 08:15 AM" />
          <SessionItem label="Mole Documentation" time="Yesterday" />
        </nav>

        {/* Footer */}
        <div className="border-t border-clinical-border pt-4 flex flex-col gap-1 transition-colors duration-300">
          <NavItem icon="menu_book" label="Medical Database" />
          <button 
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-clinical-textMuted hover:bg-clinical-accent/10 hover:text-clinical-text transition-all text-sm font-mono tracking-wide w-full text-left"
          >
            <span className="material-symbols-outlined text-xl">settings</span>
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {showSettings && <ThemeSettings onClose={() => setShowSettings(false)} />}
    </>
  )
}

function NavItem({ icon, label, active }) {
  return (
    <a 
      href="#" 
      className={`flex items-center gap-3 px-4 py-3 rounded-lg no-underline transition-all text-sm font-mono tracking-wide ${
        active 
          ? 'bg-clinical-accent/10 text-clinical-accent' 
          : 'bg-transparent text-clinical-textMuted hover:bg-clinical-accent/5 hover:text-clinical-text'
      }`}
    >
      <span className="material-symbols-outlined text-xl">{icon}</span>
      <span>{label}</span>
    </a>
  )
}

function SessionItem({ label, time }) {
  return (
    <div className="px-4 py-2 rounded-lg cursor-pointer transition-colors hover:bg-clinical-accent/5 group">
      <div className="text-sm text-clinical-text whitespace-nowrap overflow-hidden text-ellipsis group-hover:text-clinical-accent transition-colors">{label}</div>
      <div className="text-[10px] text-clinical-textMuted mt-1 font-mono">{time}</div>
    </div>
  )
}
