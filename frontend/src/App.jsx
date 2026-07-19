// App.jsx — root shell with splash + layout
import { useEffect, useState } from 'react'
import SplashScreen from './components/SplashScreen.jsx'
import Sidebar from './components/Sidebar.jsx'
import ChatPage from './pages/ChatPage.jsx'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [appVisible, setAppVisible] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setAppVisible(true), 200)
    const t2 = setTimeout(() => setShowSplash(false), 3000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  return (
    <>
      <SplashScreen visible={showSplash} />

      <div 
        className={`flex h-screen w-full transition-all duration-800 delay-400 ease-[cubic-bezier(0.4,0,0.2,1)] ${
          appVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
        style={{ background: 'var(--bg-gradient)' }}
      >
        <Sidebar />
        <main className="flex-1 ml-[280px] flex flex-col h-screen relative overflow-hidden bg-transparent transition-colors duration-300">
          <ChatPage />
        </main>
      </div>
    </>
  )
}

