import { PkChallengePayload, Question, SessionTurnLog, SocialDomain } from '../types'
import { getPublicShareUrl } from './posterGenerator'

/** 确定性字符串哈希 -> Mulberry32 伪随机数生成器（保证同一日期全网所有人抽到完全相同的 5 道题！） */
function hashString(str: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function createSeededRandom(seedStr: string): () => number {
  let a = hashString(seedStr)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seededPick<T>(arr: T[], rand: () => number): T | null {
  if (arr.length === 0) return null
  const idx = Math.floor(rand() * arr.length)
  return arr[idx] ?? null
}

/**
 * 构建「📅 每日全网统一考卷」（Wordle 机制）：
 * 给定日期 YYYY-MM-DD，全球所有玩家拿到完全一致的 5 道高压跨领域考题（优先抽反剧透精英题）！
 */
export function buildDailyGlobalExamQueue(questions: Question[], dateStr: string): Question[] {
  const rand = createSeededRandom(`jiegeng_daily_v5_${dateStr}`)
  const buckets: SocialDomain[][] = [
    ['深度i人', 'i人救急'],
    ['亲密关系', '恋爱升温'],
    ['面试与离职', '职场防身'],
    ['合租与维权', '商务客户'],
    ['亲友边界', '饭局社交'],
  ]

  const picked: Question[] = []
  const used = new Set<string>()

  for (const domains of buckets) {
    // 优先使用反剧透等长精英题，确保每日考卷毫无“最长项剧透”且极具博弈爽感！
    const elitePool = questions
      .filter((q) => domains.includes(q.domain) && q.isElite && !used.has(q.id))
      .sort((a, b) => a.id.localeCompare(b.id))
    const fallbackPool = questions
      .filter((q) => domains.includes(q.domain) && !used.has(q.id))
      .sort((a, b) => a.id.localeCompare(b.id))
    const pool = elitePool.length > 0 ? elitePool : fallbackPool
    const chosen = seededPick(pool, rand)
    if (chosen) {
      picked.push(chosen)
      used.add(chosen.id)
    }
  }

  return picked
}

/** 生成 Wordle 风格 5 格情绪方块战绩（如 🟩🟩🟨🟩🟥） */
export function buildWordleSquares(logs: SessionTurnLog[]): string {
  return logs
    .map((l) => {
      if (l.selectedOption.score >= 8) return '🟩'
      if (l.selectedOption.score >= 5) return '🟨'
      return '🟥'
    })
    .join('')
}

/** 生成每日统一考卷微信群接龙纯文本 */
export function buildDailyRelayText(params: {
  dateStr: string
  logs: SessionTurnLog[]
  avgScore: number
  personaEmoji: string
  personaTitle: string
  beatPercent: number
  pkUrl: string
}): string {
  const squares = buildWordleSquares(params.logs)
  const correct = params.logs.filter((l) => l.isCorrect).length
  const shortDate = params.dateStr.slice(5).replace('-', '/')
  return [
    `📅 接梗练习室 · ${shortDate} 今日全网统一考卷`,
    `战绩：${squares}（${correct}/${params.logs.length} · 均分 ${params.avgScore}/10）`,
    `人格：${params.personaEmoji} ${params.personaTitle}（击败 ${params.beatPercent}% 选手）`,
    `不服来打同一套 5 题 PK 我 👉 ${params.pkUrl}`,
  ].join('\n')
}

/** UTF-8 安全 Base64URL 编解码（支持中文昵称与人格称号，纯前端零后端透传 PK 战书！） */
function encodeUtf8Base64Url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeUtf8Base64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

/** 构造紧凑型零后端「好友同题 PK 战书」URL（二维码扫完超简洁高容错！） */
export function buildPkChallengeUrl(payload: PkChallengePayload): string {
  // 极简 JSON 字段压缩 URL 长度，保证海报二维码像素颗粒清晰易扫！
  const compact = {
    n: payload.challengerName.slice(0, 10),
    s: Math.round(payload.challengerScore * 10), // 8.4 -> 84
    a: Math.round(payload.challengerAccuracy),
    p: payload.challengerPersona.slice(0, 12),
    e: payload.challengerEmoji,
    q: payload.questionIds.slice(0, 5),
    t: payload.sourceTitle.slice(0, 14),
  }
  const token = encodeUtf8Base64Url(JSON.stringify(compact))
  const baseUrl = getPublicShareUrl().replace(/\?.*$/, '')
  return `${baseUrl}?pk=${token}`
}

/** 从当前浏览器地址栏解析好友发来的 PK 战书（若非法或无参数返回 null） */
export function parsePkChallengeFromUrl(): PkChallengePayload | null {
  if (typeof window === 'undefined') return null
  try {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('pk')
    if (!raw) return null
    const parsed = JSON.parse(decodeUtf8Base64Url(raw)) as {
      n?: string
      s?: number
      a?: number
      p?: string
      e?: string
      q?: string[]
      t?: string
    }
    if (!Array.isArray(parsed.q) || parsed.q.length === 0) return null
    return {
      challengerName: typeof parsed.n === 'string' && parsed.n ? parsed.n : '神秘好友',
      challengerScore: typeof parsed.s === 'number' ? Math.round(parsed.s) / 10 : 8.0,
      challengerAccuracy: typeof parsed.a === 'number' ? parsed.a : 80,
      challengerPersona: typeof parsed.p === 'string' && parsed.p ? parsed.p : '社交高手',
      challengerEmoji: typeof parsed.e === 'string' && parsed.e ? parsed.e : '🔥',
      questionIds: parsed.q.filter((id) => typeof id === 'string').slice(0, 5),
      sourceTitle: typeof parsed.t === 'string' && parsed.t ? parsed.t : '好友 PK 战书',
    }
  } catch {
    return null
  }
}

/** 清除地址栏上的 ?pk= 参数，避免刷新反复弹窗 */
export function clearPkQueryFromUrl(): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('pk') || url.searchParams.has('daily')) {
      url.searchParams.delete('pk')
      url.searchParams.delete('daily')
      window.history.replaceState({}, '', url.pathname + url.search + url.hash)
    }
  } catch {
    // ignore
  }
}
