import QRCode from 'qrcode'
import { EndingDef, MemeItem, SessionTurnLog, SocialPersonaResult } from '../types'
import { RADAR_AXES } from './personaExam'

const FONT_STACK =
  '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'

const DEFAULT_PUBLIC_URL = 'https://sg12101517-stack.github.io/jiegeng-lab/'

export function getPublicShareUrl(): string {
  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location
    if (
      hostname &&
      hostname !== 'localhost' &&
      hostname !== '127.0.0.1' &&
      !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)
    ) {
      return `${origin}${import.meta.env.BASE_URL}`
    }
  }
  return DEFAULT_PUBLIC_URL
}

function getSiteUrlLabel(): string {
  return getPublicShareUrl().replace(/^https?:\/\//, '').replace(/\/$/, '')
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/** 纯前端同步矢量绘制真实可扫码二维码（无任何跨域或异步加载延迟，微信长按识别极稳！） */
function drawQrCodeBox(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number
) {
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' })
    const count = qr.modules.size
    const pad = 7
    roundRectPath(ctx, x, y, boxSize, boxSize, 12)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()

    const cell = (boxSize - pad * 2) / count
    ctx.fillStyle = '#111827'
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          ctx.fillRect(
            x + pad + col * cell,
            y + pad + row * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          )
        }
      }
    }
  } catch {
    // 兜底占位
    roundRectPath(ctx, x, y, boxSize, boxSize, 12)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
  }
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text.replace(/\s+/g, ' ').trim())
  const lines: string[] = []
  let line = ''

  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i]
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line)
      line = chars[i]
      if (lines.length === maxLines - 1) {
        let rest = line + chars.slice(i + 1).join('')
        if (ctx.measureText(rest).width > maxWidth) {
          while (rest.length > 1 && ctx.measureText(rest + '…').width > maxWidth) {
            rest = rest.slice(0, -1)
          }
          rest += '…'
        }
        lines.push(rest)
        return lines
      }
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines)
  lines.forEach((l, idx) => {
    ctx.fillText(l, x, y + idx * lineHeight)
  })
  return y + lines.length * lineHeight
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) || 7
  const g = parseInt(clean.slice(2, 4), 16) || 193
  const b = parseInt(clean.slice(4, 6), 16) || 96
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export interface ReportPosterParams {
  sessionTitle: string
  persona: SocialPersonaResult
  accuracy: number
  avgScore: number
  maxCombo: number
  levelLabel: string
  bestMoment: SessionTurnLog | null
  isBossVictory?: boolean
  bossTitle?: string
  pkUrl?: string
  wordleSquares?: string
  pkBannerText?: string
  ending?: EndingDef | null
}

/**
 * V5 2x Retina 750×1320 高清社交人格诊断 + 真实可扫 PK 二维码战报海报 PNG DataURL
 */
export function generateReportPosterDataUrl(params: ReportPosterParams): string {
  const W = 750
  const H = 1320
  const SCALE = 2

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'top'

  // 1. 整体暖米纸底色
  ctx.fillStyle = '#F6F3EC'
  ctx.fillRect(0, 0, W, H)

  // 顶部深森绿主视觉卡
  const headerGrad = ctx.createLinearGradient(0, 0, W, 450)
  headerGrad.addColorStop(0, '#131D18')
  headerGrad.addColorStop(0.6, '#18221D')
  headerGrad.addColorStop(1, '#1E2E26')
  roundRectPath(ctx, 28, 28, W - 56, 412, 34)
  ctx.fillStyle = headerGrad
  ctx.fill()

  // 氛围微光
  ctx.save()
  roundRectPath(ctx, 28, 28, W - 56, 412, 34)
  ctx.clip()
  const glow1 = ctx.createRadialGradient(W - 110, 90, 10, W - 110, 90, 210)
  glow1.addColorStop(0, hexToRgba(params.persona.accentHex, 0.34))
  glow1.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow1
  ctx.fillRect(28, 28, W - 56, 412)
  ctx.restore()

  // 顶栏标签
  roundRectPath(ctx, 56, 54, 290, 36, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 17px ${FONT_STACK}`
  ctx.fillText(
    params.pkBannerText ? '⚔️ 接梗练习室 · 同题 PK 战报' : '✦ 接梗练习室 · 社交人格体检',
    74,
    63
  )

  // 右上角社交代码牌
  roundRectPath(ctx, W - 182, 54, 126, 36, 18)
  ctx.fillStyle = hexToRgba(params.persona.accentHex, 0.25)
  ctx.fill()
  ctx.strokeStyle = hexToRgba(params.persona.accentHex, 0.7)
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 17px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.code, W - 119, 63)
  ctx.textAlign = 'left'

  // 大图标 + 主人格标题
  roundRectPath(ctx, 56, 110, 102, 102, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.09)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.font = `56px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.emoji, 107, 130)
  ctx.textAlign = 'left'

  ctx.fillStyle = 'rgba(255,255,255,0.68)'
  ctx.font = `600 16px ${FONT_STACK}`
  const subLabel = params.pkBannerText
    ? params.pkBannerText
    : params.ending
      ? `${params.ending.emoji} 达成结局《${params.ending.title}》`
      : params.isBossVictory && params.bossTitle
        ? `🏆 已击破 Boss《${params.bossTitle}》`
        : `测验项目 · ${params.sessionTitle}`
  ctx.fillText(subLabel.slice(0, 28), 178, 116)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 38px ${FONT_STACK}`
  ctx.fillText(params.persona.title, 178, 144)

  ctx.fillStyle = '#A7F3D0'
  ctx.font = `600 18px ${FONT_STACK}`
  ctx.fillText(
    params.wordleSquares ? `今日战绩方块：${params.wordleSquares}` : params.persona.subtitle,
    178,
    194
  )

  // 金句签名条
  roundRectPath(ctx, 56, 236, W - 112, 68, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.fillStyle = '#FDE68A'
  ctx.font = `700 20px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.quote, W / 2, 258)
  ctx.textAlign = 'left'

  // 底部击败全网 + 3 项硬核战绩
  roundRectPath(ctx, 56, 326, 290, 74, 18)
  ctx.fillStyle = '#07C160'
  ctx.fill()
  ctx.fillStyle = '#0B1A11'
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillText('全网社交段位超越', 76, 338)
  ctx.font = `900 28px ${FONT_STACK}`
  ctx.fillText(`击败 ${params.persona.beatPercent}% 选手`, 76, 362)

  const miniStats = [
    { label: '高情商率', value: `${params.accuracy}%`, color: '#34D399' },
    { label: '综合均分', value: `${params.avgScore}`, color: '#FBBF24' },
    { label: '最高连击', value: `${params.maxCombo}连`, color: '#FB923C' },
  ]
  miniStats.forEach((st, idx) => {
    const bx = 362 + idx * 114
    roundRectPath(ctx, bx, 326, 104, 74, 18)
    ctx.fillStyle = 'rgba(255,255,255,0.09)'
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.58)'
    ctx.font = `600 14px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.fillText(st.label, bx + 52, 338)
    ctx.fillStyle = st.color
    ctx.font = `800 23px ${FONT_STACK}`
    ctx.fillText(st.value, bx + 52, 364)
    ctx.textAlign = 'left'
  })

  // 2. 中部白色卡片：5维雷达 + 毒舌诊断/天敌/搭档
  roundRectPath(ctx, 28, 458, W - 56, 378, 30)
  ctx.fillStyle = '#FFFDF9'
  ctx.fill()
  ctx.strokeStyle = '#E7E1D6'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#18221D'
  ctx.font = `800 20px ${FONT_STACK}`
  ctx.fillText('五维社交能力雷达', 56, 484)

  const rcx = 200
  const rcy = 670
  const rMax = 102
  const getPt = (idx: number, ratio: number): [number, number] => {
    const a = -Math.PI / 2 + (idx * 2 * Math.PI) / RADAR_AXES.length
    return [rcx + Math.cos(a) * rMax * ratio, rcy + Math.sin(a) * rMax * ratio]
  }

  ;[0.25, 0.5, 0.75, 1].forEach((ring) => {
    ctx.beginPath()
    RADAR_AXES.forEach((_, idx) => {
      const [px, py] = getPt(idx, ring)
      if (idx === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    })
    ctx.closePath()
    ctx.strokeStyle = ring === 1 ? '#D6CFC2' : '#EDE7DB'
    ctx.lineWidth = ring === 1 ? 1.8 : 1.2
    ctx.stroke()
  })

  RADAR_AXES.forEach((_, idx) => {
    const [px, py] = getPt(idx, 1)
    ctx.beginPath()
    ctx.moveTo(rcx, rcy)
    ctx.lineTo(px, py)
    ctx.strokeStyle = '#E7E1D6'
    ctx.lineWidth = 1.2
    ctx.stroke()
  })

  ctx.beginPath()
  RADAR_AXES.forEach((axis, idx) => {
    const ratio = Math.max(0.2, params.persona.radar[axis.key] / 100)
    const [px, py] = getPt(idx, ratio)
    if (idx === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.closePath()
  ctx.fillStyle = hexToRgba(params.persona.accentHex, 0.24)
  ctx.fill()
  ctx.strokeStyle = params.persona.accentHex
  ctx.lineWidth = 3
  ctx.stroke()

  RADAR_AXES.forEach((axis, idx) => {
    const val = params.persona.radar[axis.key]
    const [px, py] = getPt(idx, Math.max(0.2, val / 100))
    ctx.beginPath()
    ctx.arc(px, py, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.strokeStyle = params.persona.accentHex
    ctx.lineWidth = 2.5
    ctx.stroke()

    const [lx, ly] = getPt(idx, 1.32)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#44403C'
    ctx.font = `700 16px ${FONT_STACK}`
    ctx.fillText(axis.label, lx, ly - 18)
    ctx.fillStyle = params.persona.accentHex
    ctx.font = `800 16px ${FONT_STACK}`
    ctx.fillText(String(val), lx, ly + 2)
  })
  ctx.textAlign = 'left'

  ctx.beginPath()
  ctx.moveTo(372, 488)
  ctx.lineTo(372, 808)
  ctx.strokeStyle = '#F1ECE2'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#78716C'
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillText('🩺 深度人格解剖', 398, 484)

  ctx.fillStyle = '#18221D'
  ctx.font = `600 18px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.verdict, 398, 514, 294, 28, 5)

  roundRectPath(ctx, 398, 674, 296, 62, 16)
  ctx.fillStyle = '#FEF2F2'
  ctx.fill()
  ctx.fillStyle = '#B91C1C'
  ctx.font = `700 14px ${FONT_STACK}`
  ctx.fillText('⚠️ 社交天敌', 414, 684)
  ctx.fillStyle = '#7F1D1D'
  ctx.font = `600 15px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.nemesis, 414, 706, 266, 20, 1)

  roundRectPath(ctx, 398, 748, 296, 62, 16)
  ctx.fillStyle = '#ECFDF5'
  ctx.fill()
  ctx.fillStyle = '#047857'
  ctx.font = `700 14px ${FONT_STACK}`
  ctx.fillText('💚 最佳拍档', 414, 758)
  ctx.fillStyle = '#065F46'
  ctx.font = `600 15px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.bestMatch, 414, 780, 266, 20, 1)

  // 3. 微信高光剧场回放
  roundRectPath(ctx, 28, 854, W - 56, 262, 30)
  ctx.fillStyle = '#EDEDED'
  ctx.fill()
  ctx.strokeStyle = '#DED8CC'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#57534E'
  ctx.font = `700 16px ${FONT_STACK}`
  const momentTitle = params.bestMoment
    ? `🏆 本场高光名场面 · ${params.bestMoment.question.scene}（${params.bestMoment.selectedOption.score}分）`
    : `🏅 当前段位 · ${params.levelLabel}`
  ctx.fillText(momentTitle.slice(0, 34), 56, 876)

  if (params.bestMoment) {
    roundRectPath(ctx, 56, 910, 520, 74, 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.fillStyle = '#78716C'
    ctx.font = `600 13px ${FONT_STACK}`
    ctx.fillText(params.bestMoment.question.speakerName, 74, 920)
    ctx.fillStyle = '#181818'
    ctx.font = `500 17px ${FONT_STACK}`
    drawWrappedText(ctx, params.bestMoment.question.herMessage, 74, 940, 484, 22, 2)

    roundRectPath(ctx, 134, 996, 560, 98, 18)
    ctx.fillStyle = '#95EC69'
    ctx.fill()
    ctx.fillStyle = '#111111'
    ctx.font = `600 17px ${FONT_STACK}`
    drawWrappedText(ctx, params.bestMoment.selectedOption.text, 154, 1012, 520, 24, 3)
  } else {
    roundRectPath(ctx, 56, 920, W - 112, 160, 20)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.fillStyle = '#18221D'
    ctx.font = `700 22px ${FONT_STACK}`
    drawWrappedText(ctx, params.persona.quote, 80, 970, W - 160, 32, 2)
  }

  // 4. 底部真二维码同题 PK 挑战脚栏（微信长按即可直接扫码挑战同一套 5 题！）
  roundRectPath(ctx, 28, 1136, W - 56, 156, 26)
  ctx.fillStyle = '#18221D'
  ctx.fill()

  const qrTarget = params.pkUrl || getPublicShareUrl()
  drawQrCodeBox(ctx, qrTarget, W - 180, 1152, 124)

  ctx.fillStyle = '#07C160'
  ctx.font = `800 16px ${FONT_STACK}`
  ctx.fillText(
    params.pkUrl ? '⚔️ 长按识别右侧二维码 · 直接打我同套 5 题 PK！' : '📱 微信长按识别二维码 · 3 分钟测你的社交人格',
    56,
    1158
  )

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 24px ${FONT_STACK}`
  ctx.fillText('不服来战！测测你能不能打赢我', 56, 1190)

  ctx.fillStyle = 'rgba(255,255,255,0.68)'
  ctx.font = `600 15px ${FONT_STACK}`
  ctx.fillText(`接梗练习室 V5 · ${getSiteUrlLabel()}`, 56, 1236)

  ctx.fillStyle = '#FDE68A'
  ctx.font = `600 13px ${FONT_STACK}`
  ctx.fillText(`当前段位：${params.levelLabel}`, 56, 1262)

  return canvas.toDataURL('image/png')
}

/**
 * 生成 2x Retina 750×960 《社死/封神结局收藏单卡》PNG（自带真实可扫二维码，发群笑疯！）
 */
export function generateEndingPosterDataUrl(ending: EndingDef, qrUrl?: string): string {
  const W = 750
  const H = 960
  const SCALE = 2

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'top'

  const isBad = ending.kind === 'bad'
  ctx.fillStyle = isBad ? '#1C1113' : '#131D18'
  ctx.fillRect(0, 0, W, H)

  // 外层画框
  roundRectPath(ctx, 28, 28, W - 56, H - 56, 36)
  ctx.fillStyle = isBad ? '#261418' : '#18221D'
  ctx.fill()
  ctx.strokeStyle = hexToRgba(ending.accentHex, 0.55)
  ctx.lineWidth = 3
  ctx.stroke()

  // 顶部印章条
  roundRectPath(ctx, 60, 62, 270, 40, 20)
  ctx.fillStyle = hexToRgba(ending.accentHex, 0.25)
  ctx.fill()
  ctx.fillStyle = isBad ? '#FCA5A5' : '#A7F3D0'
  ctx.font = `800 18px ${FONT_STACK}`
  ctx.fillText(
    isBad ? `💀 社死结局图鉴 · ${ending.code}` : `👑 封神结局图鉴 · ${ending.code}`,
    80,
    72
  )

  // 居中巨大视觉徽章
  roundRectPath(ctx, W / 2 - 74, 134, 148, 148, 38)
  ctx.fillStyle = hexToRgba(ending.accentHex, 0.22)
  ctx.fill()
  ctx.strokeStyle = hexToRgba(ending.accentHex, 0.65)
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.textAlign = 'center'
  ctx.font = `76px ${FONT_STACK}`
  ctx.fillText(ending.emoji, W / 2, 166)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `900 38px ${FONT_STACK}`
  ctx.fillText(`《${ending.title}》`, W / 2, 312)

  ctx.fillStyle = isBad ? '#FCA5A5' : '#FDE68A'
  ctx.font = `700 20px ${FONT_STACK}`
  ctx.fillText(ending.subtitle, W / 2, 368)
  ctx.textAlign = 'left'

  // 剧情回放卡片（Bad Ending 特别配微信红感叹号名场面框）
  roundRectPath(ctx, 60, 424, W - 120, 232, 26)
  ctx.fillStyle = '#FFFDF9'
  ctx.fill()

  ctx.fillStyle = isBad ? '#DC2626' : '#059669'
  ctx.font = `800 17px ${FONT_STACK}`
  ctx.fillText(isBad ? '❗ 翻车现场实录' : '✨ 高光封神时刻', 88, 452)

  ctx.fillStyle = '#18221D'
  ctx.font = `600 22px ${FONT_STACK}`
  drawWrappedText(ctx, ending.story, 88, 492, W - 176, 36, 4)

  // 底部真二维码挑战条
  roundRectPath(ctx, 60, 694, W - 120, 194, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.07)'
  ctx.fill()

  drawQrCodeBox(ctx, qrUrl || getPublicShareUrl(), W - 216, 722, 136)

  ctx.fillStyle = '#FDE68A'
  ctx.font = `700 17px ${FONT_STACK}`
  drawWrappedText(ctx, ending.shareRoast, 88, 722, 420, 28, 3)

  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 16px ${FONT_STACK}`
  ctx.fillText('📱 微信长按扫码 · 来测你会解锁哪个结局', 88, 822)

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `600 14px ${FONT_STACK}`
  ctx.fillText(`接梗练习室 · ${getSiteUrlLabel()}`, 88, 854)

  return canvas.toDataURL('image/png')
}

export interface MemeCardPosterParams {
  text: string
  scene: string
  tags: string[]
  note?: string
  speakerName?: string
  herMessage?: string
}

/**
 * 生成 2x Retina 750×900 小红书/朋友圈 3:4 风格「高情商神回复金句卡」PNG（含真实二维码）
 */
export function generateMemeCardDataUrl(params: MemeCardPosterParams): string {
  const W = 750
  const H = 920
  const SCALE = 2

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'top'

  ctx.fillStyle = '#F6F3EC'
  ctx.fillRect(0, 0, W, H)

  roundRectPath(ctx, 32, 32, W - 64, H - 64, 36)
  ctx.fillStyle = '#18221D'
  ctx.fill()

  ctx.save()
  roundRectPath(ctx, 32, 32, W - 64, H - 64, 36)
  ctx.clip()
  const g = ctx.createRadialGradient(W - 90, 100, 10, W - 90, 100, 240)
  g.addColorStop(0, 'rgba(7, 193, 96, 0.25)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(32, 32, W - 64, H - 64)
  ctx.restore()

  roundRectPath(ctx, 64, 66, 226, 38, 19)
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 17px ${FONT_STACK}`
  ctx.fillText('💬 接梗练习室 · 神回复卡', 80, 75)

  ctx.fillStyle = '#FDE68A'
  ctx.font = `700 22px ${FONT_STACK}`
  drawWrappedText(ctx, `适用修罗场：${params.scene}`, 64, 128, W - 128, 30, 2)

  let cursorY = 198
  if (params.herMessage) {
    roundRectPath(ctx, 64, cursorY, W - 128, 110, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.font = `600 15px ${FONT_STACK}`
    ctx.fillText(`对方发来（${params.speakerName || '对话方'}）：`, 86, cursorY + 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `500 20px ${FONT_STACK}`
    drawWrappedText(ctx, `“${params.herMessage}”`, 86, cursorY + 44, W - 172, 28, 2)
    cursorY += 132
  }

  const quoteCardH = params.herMessage ? 290 : 390
  roundRectPath(ctx, 64, cursorY, W - 128, quoteCardH, 28)
  ctx.fillStyle = '#95EC69'
  ctx.fill()

  ctx.fillStyle = '#065F46'
  ctx.font = `800 16px ${FONT_STACK}`
  ctx.fillText('✦ 满分神回复（可直接抄作业）', 90, cursorY + 24)

  ctx.fillStyle = '#0D1A12'
  ctx.font = `700 ${params.text.length > 75 ? 24 : 28}px ${FONT_STACK}`
  drawWrappedText(
    ctx,
    `“${params.text}”`,
    90,
    cursorY + 62,
    W - 180,
    params.text.length > 75 ? 36 : 42,
    params.herMessage ? 5 : 7
  )

  cursorY += quoteCardH + 20

  if (params.note) {
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = `500 17px ${FONT_STACK}`
    drawWrappedText(ctx, `💡 ${params.note}`, 68, cursorY, W - 136, 26, 2)
  }

  // 底部真二维码 + 品牌栏
  drawQrCodeBox(ctx, getPublicShareUrl(), W - 170, H - 166, 102)

  const tagLine = params.tags.map((t) => `#${t}`).join('   ')
  ctx.fillStyle = '#34D399'
  ctx.font = `700 16px ${FONT_STACK}`
  ctx.fillText(tagLine, 68, H - 148)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 17px ${FONT_STACK}`
  ctx.fillText('扫码练高情商回复 · 455 道实战题免费玩', 68, H - 114)

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = `600 14px ${FONT_STACK}`
  ctx.fillText(`接梗练习室 · ${getSiteUrlLabel()}`, 68, H - 84)

  return canvas.toDataURL('image/png')
}

export function generateMemeCardFromItem(item: MemeItem): string {
  return generateMemeCardDataUrl({
    text: item.text,
    scene: item.scene,
    tags: item.tags,
    note: item.note,
  })
}
