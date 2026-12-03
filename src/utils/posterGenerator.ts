import { MemeItem, SessionTurnLog, SocialPersonaResult } from '../types'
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
        // 最后一行截断加省略号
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
}

/**
 * 生成 2x Retina 750×1260 高清社交人格诊断战报海报 PNG DataURL
 * 100% 纯前端 Canvas 离线绘制，无任何跨域污染，支持桌面一键下载 & 手机长按直存
 */
export function generateReportPosterDataUrl(params: ReportPosterParams): string {
  const W = 750
  const H = 1260
  const SCALE = 2

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'top'

  // 1. 整体温润暖米纸底色
  ctx.fillStyle = '#F6F3EC'
  ctx.fillRect(0, 0, W, H)

  // 顶部装饰深森绿主视觉画布
  const headerGrad = ctx.createLinearGradient(0, 0, W, 450)
  headerGrad.addColorStop(0, '#131D18')
  headerGrad.addColorStop(0.6, '#18221D')
  headerGrad.addColorStop(1, '#1E2E26')
  roundRectPath(ctx, 28, 28, W - 56, 404, 34)
  ctx.fillStyle = headerGrad
  ctx.fill()

  // 氛围微光圆
  const glow1 = ctx.createRadialGradient(W - 110, 90, 10, W - 110, 90, 210)
  glow1.addColorStop(0, hexToRgba(params.persona.accentHex, 0.34))
  glow1.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  roundRectPath(ctx, 28, 28, W - 56, 404, 34)
  ctx.clip()
  ctx.fillStyle = glow1
  ctx.fillRect(28, 28, W - 56, 404)

  const glow2 = ctx.createRadialGradient(110, 380, 10, 110, 380, 180)
  glow2.addColorStop(0, 'rgba(245, 158, 11, 0.18)')
  glow2.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow2
  ctx.fillRect(28, 28, W - 56, 404)
  ctx.restore()

  // 顶栏标签
  roundRectPath(ctx, 56, 56, 266, 36, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 17px ${FONT_STACK}`
  ctx.fillText('✦ 接梗练习室 · 社交人格体检', 74, 65)

  // 右上角 MBTI 风格社交代码牌
  roundRectPath(ctx, W - 182, 56, 126, 36, 18)
  ctx.fillStyle = hexToRgba(params.persona.accentHex, 0.25)
  ctx.fill()
  ctx.strokeStyle = hexToRgba(params.persona.accentHex, 0.7)
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 17px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.code, W - 119, 65)
  ctx.textAlign = 'left'

  // 大图标 + 主人格标题
  roundRectPath(ctx, 56, 114, 102, 102, 26)
  ctx.fillStyle = 'rgba(255,255,255,0.09)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.font = `56px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.emoji, 107, 134)
  ctx.textAlign = 'left'

  ctx.fillStyle = 'rgba(255,255,255,0.62)'
  ctx.font = `600 16px ${FONT_STACK}`
  const subLabel = params.isBossVictory && params.bossTitle
    ? `🏆 已击破 Boss《${params.bossTitle}》`
    : `测验项目 · ${params.sessionTitle}`
  ctx.fillText(subLabel.slice(0, 26), 178, 120)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 38px ${FONT_STACK}`
  ctx.fillText(params.persona.title, 178, 148)

  ctx.fillStyle = '#A7F3D0'
  ctx.font = `600 18px ${FONT_STACK}`
  ctx.fillText(params.persona.subtitle, 178, 198)

  // 金句签名条
  roundRectPath(ctx, 56, 240, W - 112, 68, 18)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.fillStyle = '#FDE68A'
  ctx.font = `700 20px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText(params.persona.quote, W / 2, 262)
  ctx.textAlign = 'left'

  // 底部击败全网百分比 + 3 项硬核战绩条
  roundRectPath(ctx, 56, 330, 290, 72, 18)
  ctx.fillStyle = '#07C160'
  ctx.fill()
  ctx.fillStyle = '#0B1A11'
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillText('全网社交段位超越', 76, 342)
  ctx.font = `900 28px ${FONT_STACK}`
  ctx.fillText(`击败 ${params.persona.beatPercent}% 选手`, 76, 365)

  const miniStats = [
    { label: '高情商率', value: `${params.accuracy}%`, color: '#34D399' },
    { label: '综合均分', value: `${params.avgScore}`, color: '#FBBF24' },
    { label: '最高连击', value: `${params.maxCombo}连`, color: '#FB923C' },
  ]
  miniStats.forEach((st, idx) => {
    const bx = 362 + idx * 114
    roundRectPath(ctx, bx, 330, 104, 72, 18)
    ctx.fillStyle = 'rgba(255,255,255,0.09)'
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.58)'
    ctx.font = `600 14px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.fillText(st.label, bx + 52, 342)
    ctx.fillStyle = st.color
    ctx.font = `800 23px ${FONT_STACK}`
    ctx.fillText(st.value, bx + 52, 368)
    ctx.textAlign = 'left'
  })

  // 2. 中部白色卡片：左 5 维雷达图 + 右毒舌诊断/天敌/搭档
  roundRectPath(ctx, 28, 452, W - 56, 382, 30)
  ctx.fillStyle = '#FFFDF9'
  ctx.fill()
  ctx.strokeStyle = '#E7E1D6'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#18221D'
  ctx.font = `800 20px ${FONT_STACK}`
  ctx.fillText('五维社交能力雷达', 56, 478)

  // 绘制五维雷达
  const rcx = 200
  const rcy = 668
  const rMax = 104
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

  // 填充能力多边形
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

  // 分隔竖线
  ctx.beginPath()
  ctx.moveTo(372, 484)
  ctx.lineTo(372, 804)
  ctx.strokeStyle = '#F1ECE2'
  ctx.lineWidth = 2
  ctx.stroke()

  // 右侧：一针见血诊断 + 天敌 + 最佳搭档
  ctx.fillStyle = '#78716C'
  ctx.font = `700 15px ${FONT_STACK}`
  ctx.fillText('🩺 深度人格解剖', 398, 480)

  ctx.fillStyle = '#18221D'
  ctx.font = `600 18px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.verdict, 398, 512, 294, 29, 5)

  // 天敌框
  roundRectPath(ctx, 398, 672, 296, 62, 16)
  ctx.fillStyle = '#FEF2F2'
  ctx.fill()
  ctx.fillStyle = '#B91C1C'
  ctx.font = `700 14px ${FONT_STACK}`
  ctx.fillText('⚠️ 社交天敌', 414, 682)
  ctx.fillStyle = '#7F1D1D'
  ctx.font = `600 15px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.nemesis, 414, 704, 266, 20, 1)

  // 最佳搭档框
  roundRectPath(ctx, 398, 746, 296, 62, 16)
  ctx.fillStyle = '#ECFDF5'
  ctx.fill()
  ctx.fillStyle = '#047857'
  ctx.font = `700 14px ${FONT_STACK}`
  ctx.fillText('💚 最佳拍档', 414, 756)
  ctx.fillStyle = '#065F46'
  ctx.font = `600 15px ${FONT_STACK}`
  drawWrappedText(ctx, params.persona.bestMatch, 414, 778, 266, 20, 1)

  // 3. 底部微信高光剧场回放块（极易引发转发晒图！）
  roundRectPath(ctx, 28, 854, W - 56, 268, 30)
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
  ctx.fillText(momentTitle.slice(0, 34), 56, 878)

  if (params.bestMoment) {
    // 对方白气泡
    roundRectPath(ctx, 56, 914, 520, 74, 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.fillStyle = '#78716C'
    ctx.font = `600 13px ${FONT_STACK}`
    ctx.fillText(params.bestMoment.question.speakerName, 74, 924)
    ctx.fillStyle = '#181818'
    ctx.font = `500 17px ${FONT_STACK}`
    drawWrappedText(ctx, params.bestMoment.question.herMessage, 74, 944, 484, 22, 2)

    // 我的微信绿气泡
    roundRectPath(ctx, 134, 1002, 560, 98, 18)
    ctx.fillStyle = '#95EC69'
    ctx.fill()
    ctx.fillStyle = '#111111'
    ctx.font = `600 17px ${FONT_STACK}`
    drawWrappedText(ctx, params.bestMoment.selectedOption.text, 154, 1018, 520, 24, 3)
  } else {
    roundRectPath(ctx, 56, 926, W - 112, 160, 20)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.fillStyle = '#18221D'
    ctx.font = `700 22px ${FONT_STACK}`
    drawWrappedText(ctx, params.persona.quote, 80, 976, W - 160, 32, 2)
  }

  // 4. 底部挑战号召页脚
  roundRectPath(ctx, 28, 1144, W - 56, 88, 24)
  ctx.fillStyle = '#18221D'
  ctx.fill()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 21px ${FONT_STACK}`
  ctx.fillText('不服来测！3 分钟出你的 5 维社交人格海报', 56, 1164)
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `600 15px ${FONT_STACK}`
  ctx.fillText(`在线免费畅玩 · ${getSiteUrlLabel()}`, 56, 1196)

  roundRectPath(ctx, W - 166, 1164, 114, 48, 14)
  ctx.fillStyle = '#07C160'
  ctx.fill()
  ctx.fillStyle = '#0B1A11'
  ctx.font = `800 17px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.fillText('立即挑战', W - 109, 1179)
  ctx.textAlign = 'left'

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
 * 生成 2x Retina 750×900 小红书/朋友圈 3:4 风格「高情商神回复金句卡」PNG DataURL
 */
export function generateMemeCardDataUrl(params: MemeCardPosterParams): string {
  const W = 750
  const H = 900
  const SCALE = 2

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.scale(SCALE, SCALE)
  ctx.textBaseline = 'top'

  // 外框温暖杂志米色背景
  ctx.fillStyle = '#F6F3EC'
  ctx.fillRect(0, 0, W, H)

  // 主卡片深森绿
  roundRectPath(ctx, 32, 32, W - 64, H - 64, 36)
  ctx.fillStyle = '#18221D'
  ctx.fill()

  // 微光点缀
  ctx.save()
  roundRectPath(ctx, 32, 32, W - 64, H - 64, 36)
  ctx.clip()
  const g = ctx.createRadialGradient(W - 90, 100, 10, W - 90, 100, 240)
  g.addColorStop(0, 'rgba(7, 193, 96, 0.25)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(32, 32, W - 64, H - 64)
  ctx.restore()

  // 顶部标签
  roundRectPath(ctx, 64, 68, 226, 38, 19)
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fill()
  ctx.fillStyle = '#A7F3D0'
  ctx.font = `700 17px ${FONT_STACK}`
  ctx.fillText('💬 接梗练习室 · 神回复卡', 80, 77)

  // 场景标签
  ctx.fillStyle = '#FDE68A'
  ctx.font = `700 22px ${FONT_STACK}`
  drawWrappedText(ctx, `适用修罗场：${params.scene}`, 64, 132, W - 128, 30, 2)

  // 对方原话气泡（可选）
  let cursorY = 204
  if (params.herMessage) {
    roundRectPath(ctx, 64, cursorY, W - 128, 114, 22)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.62)'
    ctx.font = `600 15px ${FONT_STACK}`
    ctx.fillText(`对方发来（${params.speakerName || '对话方'}）：`, 86, cursorY + 18)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `500 20px ${FONT_STACK}`
    drawWrappedText(ctx, `“${params.herMessage}”`, 86, cursorY + 46, W - 172, 28, 2)
    cursorY += 138
  }

  // 主神回复微信绿高亮卡
  const quoteCardH = params.herMessage ? 316 : 420
  roundRectPath(ctx, 64, cursorY, W - 128, quoteCardH, 28)
  ctx.fillStyle = '#95EC69'
  ctx.fill()

  ctx.fillStyle = '#065F46'
  ctx.font = `800 16px ${FONT_STACK}`
  ctx.fillText('✦ 满分神回复（可直接抄作业）', 90, cursorY + 26)

  ctx.fillStyle = '#0D1A12'
  ctx.font = `700 ${params.text.length > 75 ? 25 : 29}px ${FONT_STACK}`
  drawWrappedText(
    ctx,
    `“${params.text}”`,
    90,
    cursorY + 68,
    W - 180,
    params.text.length > 75 ? 38 : 44,
    params.herMessage ? 6 : 7
  )

  cursorY += quoteCardH + 24

  // 拆解点评 + 标签
  if (params.note) {
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = `500 17px ${FONT_STACK}`
    drawWrappedText(ctx, `💡 ${params.note}`, 68, cursorY, W - 136, 26, 2)
  }

  // 底部标签 + 品牌水印
  const tagLine = params.tags.map((t) => `#${t}`).join('   ')
  ctx.fillStyle = '#34D399'
  ctx.font = `700 16px ${FONT_STACK}`
  ctx.fillText(tagLine, 68, H - 122)

  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(64, H - 90)
  ctx.lineTo(W - 64, H - 90)
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.58)'
  ctx.font = `600 15px ${FONT_STACK}`
  ctx.fillText(`接梗练习室 · 高情商聊天模拟器  ·  ${getSiteUrlLabel()}`, 68, H - 72)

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
