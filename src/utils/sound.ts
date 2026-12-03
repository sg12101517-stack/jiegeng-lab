/**
 * 零外部依赖 Web Audio 轻量游戏音效合成引擎
 * 离线 100% 可用，支持一键静音开关
 */

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    return audioCtx
  } catch {
    return null
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
): void {
  const ctx = getCtx()
  if (!ctx) return
  try {
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  } catch {
    // 浏览器音频限制时静默降级
  }
}

export const gameSfx = {
  /** 发送微信气泡轻清脆音 */
  send(enabled: boolean): void {
    if (!enabled) return
    playTone(540, 0.07, 'sine', 0.06, 0)
    playTone(720, 0.06, 'sine', 0.04, 0.04)
  },

  /** 收到对方微信回复叮咚 */
  receive(enabled: boolean): void {
    if (!enabled) return
    playTone(880, 0.09, 'triangle', 0.05, 0)
  },

  /** 高分答对：清脆上扬和弦（随连击音高抬升） */
  correct(enabled: boolean, combo = 1): void {
    if (!enabled) return
    const boost = Math.min(combo - 1, 5) * 45
    playTone(523 + boost, 0.12, 'triangle', 0.09, 0)
    playTone(659 + boost, 0.14, 'triangle', 0.09, 0.07)
    playTone(784 + boost, 0.2, 'sine', 0.1, 0.14)
  },

  /** 及格平淡音 */
  okay(enabled: boolean): void {
    if (!enabled) return
    playTone(440, 0.12, 'sine', 0.07, 0)
    playTone(494, 0.14, 'sine', 0.06, 0.08)
  },

  /** 社死踩雷低沉碎裂音 */
  wrong(enabled: boolean): void {
    if (!enabled) return
    playTone(230, 0.16, 'sawtooth', 0.07, 0)
    playTone(165, 0.24, 'sawtooth', 0.07, 0.1)
  },

  /** 使用道具魔法音 */
  powerup(enabled: boolean): void {
    if (!enabled) return
    playTone(587, 0.08, 'sine', 0.07, 0)
    playTone(880, 0.1, 'sine', 0.08, 0.06)
    playTone(1174, 0.16, 'triangle', 0.08, 0.12)
  },

  /** 升级 / 击败 Boss 凯旋音 */
  victory(enabled: boolean): void {
    if (!enabled) return
    playTone(523, 0.12, 'triangle', 0.09, 0)
    playTone(659, 0.12, 'triangle', 0.09, 0.1)
    playTone(784, 0.12, 'triangle', 0.09, 0.2)
    playTone(1046, 0.34, 'triangle', 0.11, 0.3)
  },
}
