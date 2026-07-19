import React from 'react'
import { useTheme } from '../context/ThemeContext'

export default function ThemeSettings({ onClose }) {
  const { theme, setTheme, toggleLightDarkMode } = useTheme()
  
  const isLight = theme.includes('light')
  
  // Available base themes
  const baseThemes = [
    { id: 'clinical', label: 'Clinical' },
    { id: 'apple', label: 'Midnight' },
    { id: 'sunset', label: 'Sunset' },
    { id: 'graphite', label: 'Graphite' },
    { id: 'navy', label: 'Navy' },
    { id: 'aurora', label: 'Aurora' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-clinical-card border border-clinical-border w-96 rounded-xl p-6 shadow-2xl flex flex-col gap-6 relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-clinical-textMuted hover:text-clinical-text transition-colors"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
        
        <h2 className="text-xl font-bold text-clinical-text">Appearance Settings</h2>
        
        {/* Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-clinical-bg rounded-lg border border-clinical-border">
          <div className="flex items-center gap-3 text-clinical-text">
            <span className="material-symbols-outlined">
              {isLight ? 'light_mode' : 'dark_mode'}
            </span>
            <span className="font-medium">{isLight ? 'Light Mode' : 'Dark Mode'}</span>
          </div>
          <button 
            onClick={toggleLightDarkMode}
            className={`w-12 h-6 rounded-full relative transition-colors ${isLight ? 'bg-clinical-accent' : 'bg-clinical-sidebar border border-clinical-border'}`}
          >
            <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-transform ${isLight ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Theme Selector */}
        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold text-clinical-textMuted tracking-wider uppercase">Active Theme</label>
          <div className="flex flex-col gap-2">
            {baseThemes.map(t => {
              const isActiveBase = theme.startsWith(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(`${t.id}-${isLight ? 'light' : 'dark'}`)}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                    isActiveBase 
                      ? 'border-clinical-accent bg-clinical-accent/10 text-clinical-accent' 
                      : 'border-clinical-border bg-clinical-bg text-clinical-text hover:border-clinical-accent/50'
                  }`}
                >
                  <span className="font-medium">{t.label}</span>
                  {isActiveBase && <span className="material-symbols-outlined text-xl">check_circle</span>}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
