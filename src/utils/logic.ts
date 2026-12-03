import {
  AnswerRecord,
  AppState,
  HUMOR_TAGS,
  HumorTag,
  PersonaPreference,
  Question,
  QuestionOption,
  SessionTurnLog,
} from '../types'
import { getTodayString } from '../store/storage'

/** Fisher-Yates 洗牌 */
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** 随机打乱单题选项顺序 */
export function shuffleOptions(options: QuestionOption[]): QuestionOption[] {
  return shuffleArray(options)
}

/** 按人设偏好筛选或加权题库 */
export function filterByPersona(
  questions: Question[],
  pref: PersonaPreference
): Question[] {
  if (pref === 'all') return questions
  if (pref === 'introvert') {
    return questions.filter((q) => q.persona === 'introvert' || q.persona === 'both')
  }
  return questions.filter((q) => q.persona === 'extrovert' || q.persona === 'both')
}

/** 计算某个场景的掌握度（最近 10 题平均分，null 表示未练过） */
export function getSceneMastery(
  records: AnswerRecord[],
  scene: string
): { avgScore: number | null; count: number; needsPractice: boolean } {
  const sceneRecords = records
    .filter((r) => r.scene === scene)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 10)

  if (sceneRecords.length === 0) {
    return { avgScore: null, count: 0, needsPractice: false }
  }
  const sum = sceneRecords.reduce((acc, r) => acc + r.score, 0)
  const avgScore = Math.round((sum / sceneRecords.length) * 10) / 10
  return {
    avgScore,
    count: sceneRecords.length,
    needsPractice: avgScore < 6,
  }
}

/** 计算今日答题统计 */
export function getTodayStats(state: AppState): {
  answeredCount: number
  correctCount: number
  accuracy: number
  avgScore: number
  goal: number
  isCompleted: boolean
} {
  const today = getTodayString()
  const todayRecords = state.records.filter((r) => r.date === today)
  const answeredCount = todayRecords.length
  const correctCount = todayRecords.filter((r) => r.isCorrect).length
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0
  const avgScore =
    answeredCount > 0
      ? Math.round((todayRecords.reduce((s, r) => s + r.score, 0) / answeredCount) * 10) / 10
      : 0
  const goal = state.settings.dailyGoal
  return {
    answeredCount,
    correctCount,
    accuracy,
    avgScore,
    goal,
    isCompleted: answeredCount >= goal,
  }
}

/** 计算连续打卡天数 */
export function getStreakDays(checkedInDates: string[]): number {
  if (checkedInDates.length === 0) return 0
  const set = new Set(checkedInDates)
  const today = new Date()
  const todayStr = getTodayString(today)

  const cursor = new Date(today)
  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1)
    if (!set.has(getTodayString(cursor))) return 0
  }

  let streak = 0
  while (set.has(getTodayString(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** 构建日常练习队列：结合人设偏好（i人/e人）、薄弱场景权重与多社交域均衡抽样 */
export function buildDailyQueue(questions: Question[], state: AppState): Question[] {
  const { dailyGoal, difficultyFilter, personaPreference } = state.settings
  let pool = filterByPersona(questions, personaPreference)
  if (difficultyFilter !== 0) {
    const diffPool = pool.filter((q) => q.difficulty === difficultyFilter)
    if (diffPool.length >= dailyGoal) pool = diffPool
  }
  const effectivePool = pool.length >= dailyGoal ? pool : questions
  const today = getTodayString()
  const todayAnsweredIds = new Set(
    state.records.filter((r) => r.date === today).map((r) => r.questionId)
  )

  const sceneWeightCache = new Map<string, number>()
  const getWeight = (q: Question): number => {
    let w = sceneWeightCache.get(q.scene)
    if (w === undefined) {
      const m = getSceneMastery(state.records, q.scene)
      if (m.needsPractice) w = 4
      else if (m.avgScore === null) w = 2.5
      else if (m.avgScore < 8) w = 1.8
      else w = 1
      sceneWeightCache.set(q.scene, w)
    }
    // 人设精准匹配加权：i人模式优先出 深度i人 + i人救急 + introvert 专属题
    if (personaPreference === 'introvert') {
      if (q.domain === '深度i人' || q.domain === 'i人救急') w *= 2.4
      else if (q.persona === 'introvert') w *= 1.8
    } else if (personaPreference === 'extrovert') {
      if (q.persona === 'extrovert') w *= 2.0
    } else {
      // 全风格模式下，平衡提升非恋爱现实社交场景曝光，避免每次全抽恋爱题
      if (q.domain !== '恋爱升温') w *= 1.9
    }
    return todayAnsweredIds.has(q.id) ? w * 0.2 : w
  }

  const candidates = [...effectivePool]
  const picked: Question[] = []
  const count = Math.min(dailyGoal, candidates.length)

  for (let i = 0; i < count; i++) {
    const totalWeight = candidates.reduce((s, q) => s + getWeight(q), 0)
    let r = Math.random() * totalWeight
    let chosenIdx = 0
    for (let j = 0; j < candidates.length; j++) {
      r -= getWeight(candidates[j])
      if (r <= 0) {
        chosenIdx = j
        break
      }
    }
    picked.push(candidates[chosenIdx])
    candidates.splice(chosenIdx, 1)
  }

  return picked
}

/** 计算各幽默类型正确率 */
export function getTagStats(
  records: AnswerRecord[]
): Array<{ tag: HumorTag; total: number; accuracy: number }> {
  return HUMOR_TAGS.map((tag) => {
    const matched = records.filter((r) => r.tags.includes(tag))
    const total = matched.length
    const correct = matched.filter((r) => r.isCorrect).length
    return {
      tag,
      total,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    }
  })
}

/** 计算近 7 天答题趋势 */
export function getLast7DaysTrend(
  records: AnswerRecord[]
): Array<{ date: string; label: string; count: number; accuracy: number }> {
  const result: Array<{ date: string; label: string; count: number; accuracy: number }> = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const dateStr = getTodayString(d)
    const dayRecords = records.filter((r) => r.date === dateStr)
    const count = dayRecords.length
    const correct = dayRecords.filter((r) => r.isCorrect).length
    result.push({
      date: dateStr,
      label: i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`,
      count,
      accuracy: count > 0 ? Math.round((correct / count) * 100) : 0,
    })
  }
  return result
}

export interface SessionDiagnosis {
  rankTitle: string
  rankEmoji: string
  badgeStyle: string
  roastLine: string
  avgScore: number
  accuracy: number
  maxCombo: number
  bestMoment: SessionTurnLog | null
  worstMoment: SessionTurnLog | null
  topPitfall: { label: string; count: number; tip: string } | null
  shareText: string
}

/** 将五花八门的错误类型归类为清晰易懂的社交病灶 + 处方 */
function classifyPitfall(typeStr: string): { label: string; tip: string } {
  if (/说教|爹味|指导|科普|复盘|挑刺|裁判/.test(typeStr)) {
    return {
      label: '爹味说教倾向',
      tip: '对方分享情绪或吐槽时，90% 要的是站队共鸣，不是效率复盘和人生指导。',
    }
  }
  if (/油腻|土味|越界|轻浮|表白|撩|急/.test(typeStr)) {
    return {
      label: '节奏过猛 / 略显油腻',
      tip: '关系未到火候时克制一点、留点呼吸感，反而更有高级吸引力。',
    }
  }
  if (/敷衍|冷场|终结|简短|干巴|装死|逃避/.test(typeStr)) {
    return {
      label: '话题终结 / 低响应',
      tip: '回完情绪后顺手抛一个低门槛细节或温和收尾，避免一字句号冷场。',
    }
  }
  if (/讨好|卑微|硬撑|委屈|妥协|老好人|白嫖/.test(typeStr)) {
    return {
      label: '老好人过度妥协',
      tip: '边界感越清晰，对方越尊重你——试着用客观规则/替代方案温和立边界。',
    }
  }
  if (/查户口|追问|盘问|施压|质问|玻璃心|怨/.test(typeStr)) {
    return {
      label: '追问施压 / 易内耗',
      tip: '把“审问对方”换成“轻松猜测或留白”，压迫感归零，好感度立刻翻倍。',
    }
  }
  return {
    label: '直球硬怼 / 缺缓冲垫',
    tip: '真话不一定要硬着说——先给对方一句顺毛肯定，再温柔亮底线，杀伤力更强。',
  }
}

/** 根据本轮作答详情生成趣味社交诊断战报 */
export function buildSessionDiagnosis(
  logs: SessionTurnLog[],
  sessionTitle: string,
  pref: PersonaPreference
): SessionDiagnosis {
  const total = logs.length
  const correct = logs.filter((l) => l.isCorrect).length
  const avgScore =
    total > 0 ? Math.round((logs.reduce((s, l) => s + l.selectedOption.score, 0) / total) * 10) / 10 : 0
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0

  // 计算最大连击
  let maxCombo = 0
  let curCombo = 0
  for (const log of logs) {
    if (log.isCorrect) {
      curCombo++
      if (curCombo > maxCombo) maxCombo = curCombo
    } else {
      curCombo = 0
    }
  }

  // 选出最高光与最社死翻车
  const sorted = [...logs].sort((a, b) => b.selectedOption.score - a.selectedOption.score)
  const bestMoment = sorted.find((l) => l.selectedOption.score >= 8) ?? sorted[0] ?? null
  const worstCandidate = [...logs]
    .filter((l) => !l.isCorrect)
    .sort((a, b) => a.selectedOption.score - b.selectedOption.score)[0] ?? null

  // 统计最高频踩雷病灶
  const pitfallMap = new Map<string, { label: string; count: number; tip: string }>()
  for (const log of logs) {
    if (!log.isCorrect) {
      const p = classifyPitfall(log.selectedOption.type)
      const prev = pitfallMap.get(p.label)
      pitfallMap.set(p.label, {
        label: p.label,
        count: (prev?.count ?? 0) + 1,
        tip: p.tip,
      })
    }
  }
  const topPitfall =
    Array.from(pitfallMap.values()).sort((a, b) => b.count - a.count)[0] ?? null

  // 动态段位称号与趣味评语
  let rankTitle = '社交稳健派'
  let rankEmoji = '🎯'
  let badgeStyle = 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
  let roastLine = '分寸拿捏得挺舒服，再多练两轮就是全场控场王！'

  if (avgScore >= 8.8 && accuracy === 100) {
    rankTitle = pref === 'introvert' ? '低耗能社交宗师' : '接梗天花板 · 全场拿捏'
    rankEmoji = '👑'
    badgeStyle = 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
    roastLine =
      pref === 'introvert'
        ? '不装熟、不内耗、句句体面带锋芒——你就是传说中“社恐界的顶级高情商”！'
        : '全对通关！你这嘴是开过光吧？聊天框里就没有你接不住的球。'
  } else if (avgScore >= 8.0) {
    rankTitle = pref === 'introvert' ? '松弛感反杀大师' : '高情商接梗老司机'
    rankEmoji = '🔥'
    badgeStyle = 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
    roastLine = '稳中带皮、进退有度，现实里跟你聊天一定特别舒服不费劲。'
  } else if (avgScore >= 6.5) {
    rankTitle = '礼貌安全派 · 差半步惊艳'
    rankEmoji = '🛟'
    badgeStyle = 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
    roastLine = '基本不踩大雷，但偶尔太“老实礼貌”了——加一点点幽默或边界反转直接起飞！'
  } else if (avgScore >= 4.5) {
    rankTitle = '野生直球选手 · 偶发冷场'
    rankEmoji = '🫣'
    badgeStyle = 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
    roastLine = '诚意是真的，把天聊死也是真的！把这轮错题刷两遍，明天直接脱胎换骨。'
  } else {
    rankTitle = '顶级话题终结者 · 人形制冷机'
    rankEmoji = '🧊'
    badgeStyle = 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
    roastLine = '刚才那几句发出去，手机屏幕都快结霜了……还好这是练习室，咱当场排雷不丢人！'
  }

  const shareText = [
    `【接梗练习室 · 社交诊断战报】`,
    `项目：${sessionTitle}`,
    `段位：${rankEmoji} ${rankTitle}`,
    `战绩：${total}题 | 正确率 ${accuracy}% | 均分 ${avgScore}/10 | 最高连击 ${maxCombo}`,
    topPitfall ? `诊断雷区：${topPitfall.label}` : `诊断结果：零翻车全员拿捏！`,
    `评语：${roastLine}`,
  ].join('\n')

  return {
    rankTitle,
    rankEmoji,
    badgeStyle,
    roastLine,
    avgScore,
    accuracy,
    maxCombo,
    bestMoment,
    worstMoment: worstCandidate,
    topPitfall,
    shareText,
  }
}
