// components/SplashScreen.jsx — animated intro matching the Stitch design
import { useEffect, useRef } from 'react'

function ShaderCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!gl) return

    function syncSize() {
      const w = canvas.clientWidth || 1280
      const h = canvas.clientHeight || 720
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h
      }
    }
    const ro = new ResizeObserver(syncSize)
    ro.observe(canvas)
    syncSize()

    const vs = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`
    const fs = `precision highp float;varying vec2 v;uniform float u_time;uniform vec2 u_res;
void main(){
  vec2 c=(v-.5)*vec2(u_res.x/u_res.y,1.);
  vec3 col=vec3(.043);
  float g=.5+.5*sin(u_time*.5+length(c)*4.);
  col+=vec3(.176,.831,.749)*.05*g*exp(-length(c)*2.);
  float p=fract(sin(dot(c+u_time*.01,vec2(12.9898,78.233)))*43758.5453);
  if(p>.99)col+=vec3(.4,.6,1.)*.2;
  gl_FragColor=vec4(col,1.);
}`
    function mk(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs))
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(prog); gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
    const uTime = gl.getUniformLocation(prog, 'u_time')
    const uRes  = gl.getUniformLocation(prog, 'u_res')

    let raf
    function render(t) {
      syncSize()
      gl.viewport(0, 0, canvas.width, canvas.height)
      if (uTime) gl.uniform1f(uTime, t * 0.001)
      if (uRes)  gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [])

  return <canvas ref={canvasRef} className="block w-full h-full" />
}

export default function SplashScreen({ visible }) {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-clinical-bg transition-all duration-1000 ease-[cubic-bezier(0.4,0,0.2,1)] ${
        visible ? 'opacity-100 scale-100 pointer-events-auto' : 'opacity-0 scale-105 pointer-events-none'
      }`}
    >
      <div className="absolute inset-0 opacity-60">
        <ShaderCanvas />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-8">
        <div className="w-24 h-24 rounded-2xl flex items-center justify-center bg-clinical-card/50 backdrop-blur-xl border border-clinical-border shadow-[0_0_60px_rgba(20,184,166,0.15)] animate-pulse">
          <span className="material-symbols-outlined text-5xl text-clinical-accent" style={{ fontVariationSettings:"'FILL' 1" }}>biotech</span>
        </div>
        <div className="text-center">
          <h1 className="text-5xl font-semibold tracking-[-0.02em] text-clinical-text drop-shadow-[0_0_40px_rgba(20,184,166,0.3)]">
            AI Dermatology Assistant
          </h1>
          <p className="text-clinical-accent text-sm tracking-[0.15em] font-mono opacity-80 mt-2">
            INITIALIZING DIAGNOSTIC PROTOCOL...
          </p>
        </div>
      </div>
    </div>
  )
}
