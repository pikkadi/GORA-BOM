let audioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(ctx, freq, startOffset, duration, type = 'sine', peakGain = 0.16) {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(freq, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.02)
}

export function playRoundStartSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    playTone(ctx, 523.25, 0.0, 0.16, 'triangle', 0.16) // C5
    playTone(ctx, 659.25, 0.11, 0.16, 'triangle', 0.16) // E5
    playTone(ctx, 783.99, 0.22, 0.18, 'triangle', 0.18) // G5
    playTone(ctx, 1046.5, 0.34, 0.34, 'sine', 0.2) // C6
  } catch {
    // Ses calinamadiysa sessizce devam et
  }
}

export function playTickSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    playTone(ctx, 880, 0, 0.09, 'sine', 0.09)
  } catch {
    // Ses calinamadiysa sessizce devam et
  }
}

export function playBomSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    playTone(ctx, 587.33, 0.0, 0.2, 'triangle', 0.18) // D5
    playTone(ctx, 739.99, 0.08, 0.22, 'triangle', 0.18) // F#5
    playTone(ctx, 880.0, 0.16, 0.35, 'sine', 0.22) // A5
  } catch {
    // Ses calinamadiysa sessizce devam et
  }
}

export function playTurnAlertSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    playTone(ctx, 783.99, 0.0, 0.14, 'sine', 0.2) // G5
    playTone(ctx, 987.77, 0.12, 0.16, 'sine', 0.22) // B5
    playTone(ctx, 1174.66, 0.24, 0.28, 'triangle', 0.22) // D6
  } catch {
    // Ses calinamadiysa sessizce devam et
  }
}
