import { useCallback, useEffect, useRef, useState } from 'react'

const CONFIG = {
  groom: 'YASEEN',
  bride: 'NIHA MARIYAM',
  date: new Date('2027-01-08T16:30:00'),
  venue: 'Hilltop Auditorium',
  when: 'Friday, 8 January 2027 · 4:30 PM',
  maps: 'https://maps.google.com/maps/search/Hilltop%20Auditorium/@11.348703384399414,75.7607421875,17z?hl=en',
  // Put your song at public/music.mp3 (or change this to any mp3 link)
  musicUrl: '/music.mp3',
}
function popConfetti(originEl: HTMLElement | null) {
  const r = originEl?.getBoundingClientRect()
  const ox = r ? r.left + r.width / 2 : window.innerWidth / 2
  const oy = r ? r.top + r.height / 2 : window.innerHeight / 2
  const colors = ['#c4264b', '#d8b26a', '#7c1430', '#e8a7b8', '#fff3d6', '#f0c24b']
  for (let i = 0; i < 90; i++) {
    const el = document.createElement('span')
    const w = 6 + Math.random() * 7
    el.style.cssText = `position:fixed;left:${ox}px;top:${oy}px;width:${w}px;height:${w * (Math.random() > 0.5 ? 1 : 0.45)}px;background:${colors[i % colors.length]};border-radius:${Math.random() > 0.6 ? '50%' : '2px'};z-index:250;pointer-events:none`
    document.body.appendChild(el)
    const ang = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260
    const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v - 120
    el.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx * 1.2}px,${dy + 420}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
    ], { duration: 1800 + Math.random() * 1200, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => el.remove()
  }
  if (navigator.vibrate) navigator.vibrate(40)
}
const pad = (n: number) => String(n).padStart(2, '0')

/* ---------- scroll reveal ---------- */
function Rv({ children, k = 'up', d = 0, className = '' }: { children: React.ReactNode; k?: string; d?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`rv ${k} ${className}`} style={{ ['--d' as string]: `${d}s` }}>{children}</div>
}

/* ---------- touch hearts ---------- */
function useTouchHearts() {
  useEffect(() => {
    let last = 0
    const spawn = (x: number, y: number, n = 1) => {
      for (let i = 0; i < n; i++) {
        const h = document.createElement('span')
        h.className = 'touch-heart'
        h.textContent = ['❤', '♥', '💖', '❤'][Math.floor(Math.random() * 4)]
        h.style.left = x + (Math.random() - 0.5) * 24 + 'px'
        h.style.top = y + 'px'
        h.style.fontSize = 14 + Math.random() * 18 + 'px'
        h.style.setProperty('--dx', (Math.random() - 0.5) * 90 + 'px')
        h.style.setProperty('--r', (Math.random() - 0.5) * 40 + 'deg')
        document.body.appendChild(h)
        setTimeout(() => h.remove(), 1600)
      }
    }
    const down = (e: PointerEvent) => spawn(e.clientX, e.clientY, 3)
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.buttons === 0) return
      const t = performance.now()
      if (t - last > 90) { last = t; spawn(e.clientX, e.clientY) }
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    return () => { window.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move) }
  }, [])
}

/* ---------- music (mp3 if provided, otherwise a soft synthesized melody) ---------- */
function useMusic() {
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const mode = useRef<'mp3' | 'synth' | null>(null)

  const startSynth = () => {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    ctx.current = ctx.current || new AC()
    const c = ctx.current!
    c.resume()
    const master = c.createGain(); master.gain.value = 0.16; master.connect(c.destination)
    const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
    const mel = [76, 79, 83, 81, 79, 76, 74, 76, 79, 77, 74, 72, 74, 76, 72, 71]
    const bass = [45, 45, 41, 41, 43, 43, 40, 40]
    let i = 0
    const note = (m: number, t: number, dur: number, g: number) => {
      const o = c.createOscillator(), e = c.createGain()
      o.type = 'sine'; o.frequency.value = hz(m)
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(e); e.connect(master); o.start(t); o.stop(t + dur + 0.05)
    }
    const step = () => {
      const t = c.currentTime + 0.05
      note(mel[i % mel.length], t, 1.6, 0.5)
      if (i % 2 === 0) note(bass[(i / 2) % bass.length] + 12, t, 2.6, 0.45)
      i++
    }
    step()
    timer.current = window.setInterval(step, 700)
    mode.current = 'synth'
  }

  const start = useCallback(async () => {
    if (mode.current === 'synth') { ctx.current?.resume(); if (!timer.current) startSynth(); setPlaying(true); return }
    try {
      if (!audio.current) {
        const r = await fetch(CONFIG.musicUrl, { method: 'HEAD' })
        if (!r.ok || !(r.headers.get('content-type') || '').startsWith('audio')) throw new Error('no file')
        audio.current = new Audio(CONFIG.musicUrl); audio.current.loop = true
      }
      await audio.current.play(); mode.current = 'mp3'; setPlaying(true)
    } catch {
      try { startSynth(); setPlaying(true) } catch { /* ignore */ }
    }
  }, [])
  const stop = useCallback(() => {
    audio.current?.pause()
    if (timer.current) { clearInterval(timer.current); timer.current = undefined }
    ctx.current?.suspend()
    setPlaying(false)
  }, [])
  return { playing, start, stop }
}

/* ---------- scratch coin ---------- */
function Coin({ text, onDone, reveal }: { text: React.ReactNode; onDone: () => void; reveal: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [found, setFound] = useState(false)
  const doneRef = useRef(false)
  const finish = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true; setFound(true)
    if (cv.current) cv.current.style.opacity = '0'
    onDone()
  }, [onDone])
  useEffect(() => { if (reveal) finish() }, [reveal, finish])
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d', { willReadFrequently: true })!
    const S = 188
    c.width = c.height = S
    const g = x.createRadialGradient(66, 58, 10, 94, 94, 98)
    g.addColorStop(0, '#f4dcc0'); g.addColorStop(0.4, '#d4b074'); g.addColorStop(0.8, '#a98a52'); g.addColorStop(1, '#8a6d3f')
    x.beginPath(); x.arc(94, 94, 92, 0, 7); x.fillStyle = g; x.fill()
    x.strokeStyle = 'rgba(255,244,214,.75)'; x.lineWidth = 2; x.beginPath(); x.arc(94, 94, 84, 0, 7); x.stroke()
    x.fillStyle = 'rgba(90,64,28,.7)'; x.textAlign = 'center'; x.font = '500 13px Jost, sans-serif'
    x.fillText('SCRATCH', 94, 92); x.font = 'italic 17px Cormorant Garamond, serif'; x.fillText('here', 94, 114)
    let drawing = false, last: { x: number; y: number } | null = null, n = 0
    const pos = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * S, y: ((e.clientY - r.top) / r.height) * S } }
    const erase = (p: { x: number; y: number }) => {
      x.globalCompositeOperation = 'destination-out'; x.lineWidth = 34; x.lineCap = 'round'
      x.beginPath(); if (last) x.moveTo(last.x, last.y); else x.moveTo(p.x, p.y)
      x.lineTo(p.x + 0.1, p.y + 0.1); x.stroke(); last = p
      if (++n % 6 === 0) check()
    }
    const check = () => {
      const d = x.getImageData(24, 24, S - 48, S - 48).data; let clear = 0, tot = 0
      for (let i = 3; i < d.length; i += 24) { tot++; if (d[i] < 128) clear++ }
      if (clear / tot > 0.4) finish()
    }
    const down = (e: PointerEvent) => { drawing = true; last = null; c.setPointerCapture(e.pointerId); erase(pos(e)) }
    const move = (e: PointerEvent) => { if (drawing) erase(pos(e)) }
    const up = () => { drawing = false; last = null; check() }
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    return () => { c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up) }
  }, [finish])
  return (
    <div className={`coin ${found ? 'found' : ''}`}>
      <div className="coin-under">{text}</div>
      <canvas ref={cv} />
    </div>
  )
}

/* ---------- decorative svg ---------- */
const Orn = () => (
  <svg width="120" height="30" viewBox="0 0 180 40" fill="none" stroke="#b08d4f" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <path className="draw" d="M10 20 H70 M110 20 H170" />
    <path className="draw" d="M90 8 C80 8 74 14 78 20 C74 26 80 32 90 32 C100 32 106 26 102 20 C106 14 100 8 90 8Z" />
  </svg>
)

export default function App() {
  const [opened, setOpened] = useState(false)
  const [gone, setGone] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [found, setFound] = useState(0)
  const [skip, setSkip] = useState(false)
  const [rsvp, setRsvp] = useState('')
  const [name, setName] = useState('')
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 })
  const heroBg = useRef<HTMLDivElement>(null)
  const zone = useRef<HTMLDivElement>(null)
  const music = useMusic()
  useTouchHearts()

  useEffect(() => {
    document.body.classList.toggle('locked', !gone)
  }, [gone])

  useEffect(() => {
    const t = () => {
      const s = Math.max(0, Math.floor((+CONFIG.date - Date.now()) / 1000))
      setLeft({ d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 })
    }
    t(); const i = setInterval(t, 1000); return () => clearInterval(i)
  }, [])

  // hero parallax
  useEffect(() => {
    const f = () => { if (heroBg.current) heroBg.current.style.transform = `translateY(${Math.min(window.scrollY, 900) * 0.25}px)` }
    window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f)
  }, [])

  // falling petals
  useEffect(() => {
    if (!gone) return
    const i = setInterval(() => {
      const p = document.createElement('span'); p.className = 'petal'
      const s = 8 + Math.random() * 9
      p.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s * 1.25}px;background:${Math.random() > 0.5 ? '#c4264b' : '#e8a7b8'};animation-duration:${8 + Math.random() * 6}s`
      document.body.appendChild(p); setTimeout(() => p.remove(), 14500)
    }, 1500)
    return () => clearInterval(i)
  }, [gone])

  const open = () => {
    if (opened) return
    setOpened(true); music.start()
    setTimeout(() => { setGone(true); window.scrollTo(0, 0) }, 1500)
  }

  const onCoin = useCallback(() => setFound(f => f + 1), [])
  useEffect(() => {
    if (found >= 3 && !revealed) {
      setTimeout(() => {
        setRevealed(true)
        setTimeout(() => popConfetti(zone.current), 450)
        setTimeout(() => popConfetti(zone.current), 900)
        setTimeout(() => zone.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400)
      }, 500)
    }
  }, [found, revealed])

  const answer = (yes: boolean) => {
    setRsvp(yes ? `Thank you${name ? ', ' + name : ''}! We can't wait to celebrate with you — In Sha Allah.` : `Thank you${name ? ', ' + name : ''}. You'll be missed — please keep us in your duas.`)
  }

  const calUrl = (() => {
    const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('Yaseen & Niha Mariyam — Wedding')}&dates=${f(CONFIG.date)}/${f(new Date(+CONFIG.date + 3600e3))}&location=${encodeURIComponent(CONFIG.venue)}`
  })()

  return (
    <>

      {/* COVER */}
      <div className={`cover ${opened ? 'open' : ''} ${gone ? 'done' : ''}`} onClick={open} role="button" aria-label="Open invitation">
        <div className="cover-bg" />
        <div className="cover-shade" />
        {[[18, 22], [78, 16], [30, 70], [70, 78], [50, 12], [12, 50], [88, 55]].map(([l, t], i) => (
          <span key={i} className="sparkle" style={{ left: l + '%', top: t + '%', animationDelay: i * 0.45 + 's' }} />
        ))}
        <div className="ring" />
        <div className="seal-wrap">
          <svg viewBox="0 0 200 200" aria-hidden>
            <path d="M100 12 C118 8 136 16 146 30 C166 28 180 44 178 62 C192 72 196 92 186 106 C196 122 190 142 176 150 C178 170 162 186 144 182 C134 196 114 200 100 190 C86 200 66 196 56 182 C38 186 22 170 24 150 C10 142 4 122 14 106 C4 92 8 72 22 62 C20 44 34 28 54 30 C64 16 82 8 100 12Z" fill="#5e0f27" />
            <circle cx="100" cy="100" r="62" fill="#6d1429" stroke="#d8b26a" strokeWidth="2" />
            <circle cx="100" cy="100" r="53" fill="none" stroke="rgba(216,178,106,.5)" />
            <path d="M100 132 C76 114 62 100 62 86 C62 73 71 65 82 65 C90 65 97 70 100 77 C103 70 110 65 118 65 C129 65 138 73 138 86 C138 100 124 114 100 132Z" fill="none" stroke="#d8b26a" strokeWidth="2.6" strokeLinejoin="round" />
          </svg>
        </div>
        <span className="open-label">Open Invitation</span>
      </div>

      <div className="phone">
        {/* HERO */}
        <section className={`hero ${gone ? 'go' : ''}`}>
          <div className="hero-bg" ref={heroBg} />
          <div className="chandelier" aria-hidden>
            <div className="chand-glow" />
            <svg viewBox="0 0 120 150" width="110">
              <defs>
                <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6e2a8" /><stop offset=".5" stopColor="#c19a4d" /><stop offset="1" stopColor="#8a6a2c" /></linearGradient>
                <radialGradient id="flame" cx=".5" cy=".7" r=".6"><stop offset="0" stopColor="#fffbe6" /><stop offset=".5" stopColor="#ffd77a" /><stop offset="1" stopColor="#ff9f3a" stopOpacity="0" /></radialGradient>
              </defs>
              <path d="M60 0V34" stroke="url(#gold)" strokeWidth="2" />
              <circle cx="60" cy="36" r="5" fill="url(#gold)" />
              <path d="M60 41C60 56 60 60 60 66" stroke="url(#gold)" strokeWidth="3" />
              <path d="M14 70C14 96 40 96 60 80C80 96 106 96 106 70" fill="none" stroke="url(#gold)" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M30 62C34 86 52 90 60 78C68 90 86 86 90 62" fill="none" stroke="url(#gold)" strokeWidth="2" strokeLinecap="round" />
              <ellipse cx="60" cy="72" rx="9" ry="6" fill="url(#gold)" />
              {[14, 30, 60, 90, 106].map((x, i) => (
                <g key={x}>
                  <rect x={x - 3} y={i === 2 ? 52 : 58} width="6" height="12" rx="1.5" fill="url(#gold)" />
                  <ellipse className="flame" style={{ animationDelay: i * 0.37 + 's' }} cx={x} cy={i === 2 ? 46 : 52} rx="4.5" ry="8" fill="url(#flame)" />
                </g>
              ))}
              {[22, 40, 60, 80, 98].map((x, i) => (
                <g key={x}>
                  <path d={`M${x} ${i % 2 ? 92 : 86}V${i % 2 ? 112 : 104}`} stroke="#d8b26a" strokeWidth=".8" />
                  <path className="crystal" style={{ animationDelay: i * 0.5 + 's' }} d={`M${x} ${i % 2 ? 112 : 104}l-3.5 6 3.5 8 3.5-8z`} fill="#fff6dd" stroke="#d8b26a" strokeWidth=".7" />
                </g>
              ))}
            </svg>
          </div>
          <div className="light-rays" aria-hidden />
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i} className="dust" style={{ left: (i * 37) % 100 + '%', animationDelay: -(i * 0.9) + 's', animationDuration: 7 + (i % 5) * 1.6 + 's' }} />
          ))}
          <div className="hero-content">
            <div className={`rv zoom ${gone ? 'in' : ''}`} style={{ ['--d' as string]: '.5s' }}>
              <p className="eyebrow">Together with their families</p>
            </div>
            <div className={`rv up ${gone ? 'in' : ''}`} style={{ ['--d' as string]: '.8s' }}>
              <h1 className="hero-names shimmer" style={{ marginTop: 14 }}>{CONFIG.groom}</h1>
            </div>
            <div className={`rv zoom ${gone ? 'in' : ''}`} style={{ ['--d' as string]: '1.1s' }}><div className="amp">&amp;</div></div>
            <div className={`rv up ${gone ? 'in' : ''}`} style={{ ['--d' as string]: '1.3s' }}>
              <h1 className="hero-names shimmer">{CONFIG.bride}</h1>
            </div>
            <div className={`rv up ${gone ? 'in' : ''}`} style={{ ['--d' as string]: '1.7s' }}>
              <p className="hero-msg">We would like to invite you to celebrate with us the most special day of our lives</p>
            </div>
          </div>
          <div className="scroll-cue"><div className="mouse"><i /></div>Scroll</div>
        </section>

        {/* BISMILLAH */}
        <section className="sec">
          <Rv k="zoom"><p className="arabic" dir="rtl" style={{ fontSize: 34, color: '#7c1430', lineHeight: 1.9 }}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p></Rv>
          <Rv d={0.2}><p className="cormorant" style={{ fontStyle: 'italic', fontSize: 19, color: '#6d4a51', marginTop: 4 }}>In the name of Allah, the Most Gracious,<br />the Most Merciful</p></Rv>
          <Rv d={0.4}><p className="body">Together with their families, we joyfully invite you to celebrate the most special day of our lives.</p></Rv>
          <Rv k="zoom" d={0.5}><div className="divider"><Orn /></div></Rv>
        </section>

        {/* REVEAL */}
        <section className="sec" style={{ paddingTop: 30 }}>
          <Rv k="zoom"><h2 className="sec-title">Reveal</h2></Rv>
          <Rv d={0.15}><p className="sub">Scratch to<br />discover the date</p></Rv>
          <Rv d={0.3}>
            <div className="coins">
              <Coin text={<>08<br />JANUARY</>} onDone={onCoin} reveal={skip} />
              <Coin text={<>2027<br />FRIDAY</>} onDone={onCoin} reveal={skip} />
              <Coin text={<>4:30<br />PM</>} onDone={onCoin} reveal={skip} />
            </div>
          </Rv>
          {!revealed && (
            <>
              <p className="sub" style={{ marginTop: 22 }}>{found ? `${found} of 3 revealed` : 'Scratch the coins with your finger'}</p>
              <button className="cormorant" onClick={() => setSkip(true)} style={{ marginTop: 8, fontStyle: 'italic', fontSize: 17, color: '#7c1430', textDecoration: 'underline', textUnderlineOffset: 4 }}>Reveal without scratching</button>
            </>
          )}
          <div ref={zone} className={`pop-zone ${revealed ? 'open' : ''}`}>
            <div className={`pop-card ${revealed ? 'on' : ''}`}>
              <div className="pop-oval">
                <span className="pop-heart">♥</span>
                <div className="pop-save">Save the<br />date</div>
                <div className="pop-line" />
                <div className="pop-date">08 · 01 · 2027</div>
                <div className="pop-day">Friday</div>
                <div className="pop-time">4:30 PM</div>
              </div>
            </div>
          </div>

          <Rv>
            <p className="cormorant" style={{ fontStyle: 'italic', fontSize: 28, marginTop: 26 }}>Days to Go</p>
            <div className="cd">
              {([['d', 'Days'], ['h', 'Hours'], ['m', 'Minutes'], ['s', 'Seconds']] as const).map(([k, l]) => (
                <div key={k}><b>{pad(left[k])}</b><small>{l}</small></div>
              ))}
            </div>
            <a className="btn btn-g" style={{ marginTop: 24 }} href={calUrl} target="_blank" rel="noopener noreferrer">Add to Calendar</a>
          </Rv>
        </section>

        {/* NIKAH */}
        <section className="sec">
          <Rv className="card-glass" k="zoom">
            <h2 className="sec-title">Nikah</h2>
            <p className="cinzel" style={{ fontSize: 15, letterSpacing: '.12em', color: '#7c1430', marginTop: 12, lineHeight: 1.7 }}>{CONFIG.when}</p>
            <p className="body">With the blessings of Allah, we solemnly invite you to witness our Nikah ceremony.</p>
            <div className="divider"><Orn /></div>
          </Rv>
        </section>

        {/* VENUE */}
        <section className="sec" style={{ paddingTop: 20 }}>
          <Rv k="zoom"><h2 className="sec-title">Venue</h2></Rv>
          <Rv d={0.2}>
            <svg style={{ margin: '14px auto 0', color: '#7c1430', animation: 'dot 0s' }} width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.6" /></svg>
            <p className="sub">Location</p>
          </Rv>
          <Rv d={0.3}>
            <p className="cinzel" style={{ fontSize: 22, letterSpacing: '.1em', textTransform: 'uppercase', marginTop: 16, color: '#3d262b' }}>{CONFIG.venue}</p>
            <p style={{ fontSize: 13, color: '#8a7468', marginTop: 8 }}>{CONFIG.when}</p>
            <a className="btn btn-p" style={{ marginTop: 20 }} href={CONFIG.maps} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
          </Rv>
        </section>

        {/* RSVP */}
        <section className="sec">
          <Rv k="zoom"><h2 className="sec-title">RSVP</h2></Rv>
          <Rv d={0.15}>
            <p className="body">Will you be attending?</p>
            <input className="rsvp-in" placeholder="Your name (optional)" value={name} onChange={e => setName(e.target.value)} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 16, alignItems: 'center' }}>
              <button className="btn btn-p" style={{ width: '100%', maxWidth: 320 }} onClick={() => answer(true)}>Yes, I'll be there</button>
              <button className="btn btn-g" style={{ width: '100%', maxWidth: 320 }} onClick={() => answer(false)}>Sorry, I can't make it</button>
            </div>
            {rsvp && <p className="cormorant" style={{ marginTop: 20, fontStyle: 'italic', fontSize: 20, color: '#7c1430' }}>{rsvp}</p>}
          </Rv>
          <Rv k="zoom" d={0.2}><p className="arabic" dir="rtl" style={{ fontSize: 34, color: '#5e0f27', marginTop: 40 }}>إِنْ شَاءَ اللَّهُ</p></Rv>
        </section>

        <footer style={{ padding: '10px 20px 60px', textAlign: 'center' }}>
          <p className="cinzel" style={{ letterSpacing: '.22em', fontSize: 11, textTransform: 'uppercase', color: '#8a7468' }}>Yaseen ♥ Niha Mariyam · 08.01.2027</p>
          <p style={{ fontSize: 11, color: '#8a7468', marginTop: 8 }}>We can't wait to celebrate with you</p>
        </footer>
      </div>
    </>
  )
}
