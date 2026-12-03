import {
  PersonaPreference,
  Question,
  RadarScores,
  SessionTurnLog,
  SocialDomain,
  SocialPersonaResult,
} from '../types'
import { shuffleArray } from './logic'

export const RADAR_AXES: Array<{ key: keyof RadarScores; label: string; short: string }> = [
  { key: 'empathy', label: '共情力', short: '共情' },
  { key: 'humor', label: '幽默感', short: '幽默' },
  { key: 'boundary', label: '边界感', short: '边界' },
  { key: 'control', label: '控场力', short: '控场' },
  { key: 'lowPower', label: '省电度', short: '省电' },
]

/**
 * 构建「5 题社交人格极速体检」队列：
 * 强制横跨 5 大高压现实维度（深度i人 / 亲密关系 / 面试职场 / 合租维权 / 亲友饭局），
 * 优先抽选自带潜台词与高张力题目，3 分钟测出精准 5 维雷达与毒舌社交人格海报！
 */
export function buildPersonaExamQueue(questions: Question[]): Question[] {
  const buckets: SocialDomain[][] = [
    ['深度i人', 'i人救急'],
    ['亲密关系', '恋爱升温'],
    ['面试与离职', '职场防身'],
    ['合租与维权', '商务客户'],
    ['亲友边界', '饭局社交'],
  ]

  const picked: Question[] = []
  const usedIds = new Set<string>()

  for (const domains of buckets) {
    // V5 反剧透优先：优先从等长陷阱精英题库抽选，杜绝“看最长选项盲猜 10 分”
    const elitePool = questions.filter(
      (q) => domains.includes(q.domain) && q.isElite && !usedIds.has(q.id)
    )
    const primaryPool = questions.filter(
      (q) => q.domain === domains[0] && !usedIds.has(q.id)
    )
    const fallbackPool = questions.filter(
      (q) => domains.includes(q.domain) && !usedIds.has(q.id)
    )
    const source =
      elitePool.length > 0 ? elitePool : primaryPool.length > 0 ? primaryPool : fallbackPool
    if (source.length === 0) continue

    const highTension = source.filter((q) => q.isElite || Boolean(q.innerThought) || q.difficulty >= 2)
    const candidates = highTension.length > 0 ? highTension : source
    const chosen = shuffleArray(candidates)[0]
    if (chosen) {
      picked.push(chosen)
      usedIds.add(chosen.id)
    }
  }

  // 兜底补足至 5 题
  if (picked.length < 5) {
    const rest = shuffleArray(questions.filter((q) => !usedIds.has(q.id)))
    while (picked.length < 5 && rest.length > 0) {
      picked.push(rest.shift()!)
    }
  }

  return picked
}

function clampScore(v: number): number {
  return Math.max(26, Math.min(99, Math.round(v)))
}

/** 根据一局作答记录实时推算 5 维社交能力雷达（0–100） */
export function computeRadarScores(logs: SessionTurnLog[]): RadarScores {
  if (logs.length === 0) {
    return { empathy: 55, humor: 55, boundary: 55, control: 55, lowPower: 55 }
  }

  const avgNorm =
    logs.reduce((acc, l) => acc + l.selectedOption.score, 0) / (logs.length * 10) // 0..1

  let empathyAcc = 0
  let empathyW = 0
  let humorAcc = 0
  let humorW = 0
  let boundaryAcc = 0
  let boundaryW = 0
  let controlAcc = 0
  let controlW = 0
  let lowPowerAcc = 0
  let lowPowerW = 0

  let maxCombo = 0
  let curCombo = 0

  for (const log of logs) {
    const s = log.selectedOption.score / 10 // 0..1
    const q = log.question
    const typeText = log.selectedOption.type
    const tags = q.tags

    if (log.isCorrect) {
      curCombo++
      if (curCombo > maxCombo) maxCombo = curCombo
    } else {
      curCombo = 0
    }

    // 共情力
    const isEmpathyQ =
      q.domain === '亲密关系' ||
      q.domain === '恋爱升温' ||
      tags.includes('真诚共情')
    const ew = isEmpathyQ ? 2.2 : 0.8
    let eVal = s
    if (/说教|冷血|敷衍|挑刺|指责|玻璃心/.test(typeText)) eVal *= 0.55
    empathyAcc += eVal * ew
    empathyW += ew

    // 幽默感
    const isHumorQ =
      tags.includes('接梗') ||
      tags.includes('自嘲') ||
      tags.includes('夸张') ||
      tags.includes('角色扮演') ||
      q.domain === '饭局社交'
    const hw = isHumorQ ? 2.2 : 0.7
    let hVal = s
    if (/接梗|自嘲|反转|俏皮|幽默|顺梗/.test(typeText)) hVal = Math.min(1, hVal + 0.12)
    if (/终结|冷场|干巴|说教|尬/.test(typeText)) hVal *= 0.55
    humorAcc += hVal * hw
    humorW += hw

    // 边界感
    const isBoundaryQ =
      q.domain === '合租与维权' ||
      q.domain === '亲友边界' ||
      q.domain === '面试与离职' ||
      q.domain === '职场防身' ||
      q.domain === '商务客户'
    const bw = isBoundaryQ ? 2.4 : 0.7
    let bVal = s
    if (/妥协|讨好|卑微|白嫖|哑巴亏|老好人|被吸血|自降/.test(typeText)) bVal *= 0.45
    boundaryAcc += bVal * bw
    boundaryW += bw

    // 控场力
    const cw = q.difficulty >= 2 ? 1.8 : 1.0
    let cVal = s
    if (/失控|骂街|掀桌|炸场|慌乱/.test(typeText)) cVal *= 0.5
    controlAcc += cVal * cw
    controlW += cw

    // 省电度（松弛低耗能，不硬撑不撕破脸）
    const isLowPowerQ =
      q.domain === '深度i人' || q.domain === 'i人救急' || q.persona === 'introvert'
    const lw = isLowPowerQ ? 2.4 : 0.8
    let lVal = s
    if (/硬撑|内耗|耗光|撕破脸|通宵|吵/.test(typeText)) lVal *= 0.45
    lowPowerAcc += lVal * lw
    lowPowerW += lw
  }

  const comboBoost = Math.min(0.12, maxCombo * 0.025)
  const scale = (ratio: number, bonus = 0) =>
    clampScore(28 + (ratio * 0.82 + avgNorm * 0.18 + bonus) * 69)

  return {
    empathy: scale(empathyW > 0 ? empathyAcc / empathyW : avgNorm),
    humor: scale(humorW > 0 ? humorAcc / humorW : avgNorm),
    boundary: scale(boundaryW > 0 ? boundaryAcc / boundaryW : avgNorm),
    control: scale(controlW > 0 ? controlAcc / controlW : avgNorm, comboBoost),
    lowPower: scale(lowPowerW > 0 ? lowPowerAcc / lowPowerW : avgNorm),
  }
}

interface PersonaArchetype {
  id: string
  code: string
  emoji: string
  title: string
  subtitle: string
  verdict: string
  quote: string
  nemesis: string
  bestMatch: string
  accentHex: string
}

const ARCHETYPES: Record<string, PersonaArchetype> = {
  zen_master: {
    id: 'zen_master',
    code: 'ZEN-S',
    emoji: '🌿',
    title: '低耗能太极宗师',
    subtitle: '社恐界顶级高情商 · 省电反杀天花板',
    verdict:
      '嘴上客客气气，边界焊得比防盗门还死。你不爱凑热闹，但每次出手只用 10% 电量就能让全场服气，回家照样准点躺平。',
    quote: '「不是我社恐，是我只把电量留给值得的人。」',
    nemesis: '深夜连发 8 条 60 秒语音的失恋好友',
    bestMatch: '懂分寸的 1v1 咖啡搭子',
    accentHex: '#059669',
  },
  rizz_magician: {
    id: 'rizz_magician',
    code: 'RIZZ-X',
    emoji: '✨',
    title: '全场氛围魔术师',
    subtitle: '天选接梗圣体 · 冷场终结克星',
    verdict:
      '你这嘴怕不是开过光？别人接不住的尴尬球，到你手里转两圈就变成笑点。连最难搞的甲方和慢热对象，都能被你聊成自己人。',
    quote: '「没有我接不住的梗，只有我不想哄的人。」',
    nemesis: '一板一眼只讲大道理的严肃裁判',
    bestMatch: '眼神发亮的慢热倾听型 i 人',
    accentHex: '#D97706',
  },
  boundary_ace: {
    id: 'boundary_ace',
    code: 'ACE-B',
    emoji: '🥊',
    title: '体面反杀谈判天花板',
    subtitle: '柔中带钢 · 专治画饼与道德绑架',
    verdict:
      '不带一个脏字，却能让压薪 HR、黑心房东和嘴欠亲戚三秒静音。你最可怕的是情绪稳如泰山、手里还永远攥着证据和退路。',
    quote: '「我可以笑着给足你面子，但别试图碰我的底线。」',
    nemesis: '靠情绪撒泼不讲基本法的滚刀肉',
    bestMatch: '爽快直接、有事说事的实力派',
    accentHex: '#2563EB',
  },
  warm_anchor: {
    id: 'warm_anchor',
    code: 'WARM-E',
    emoji: '🫧',
    title: '人间松弛情绪接球手',
    subtitle: '自带安全感滤镜 · 聊天极度舒适区',
    verdict:
      '别人聊天靠套路，你靠稳稳接住所有情绪。跟你待在一起完全不用端着演戏，哪怕沉默三分钟都很舒服——朋友圈隐形团宠就是你！',
    quote: '「先接住你的情绪，再陪你一起把世界聊顺。」',
    nemesis: '只顾着自我输出从不听人说话的显眼包',
    bestMatch: '真诚直率、偶尔需要夸夸的小太阳',
    accentHex: '#E11D48',
  },
  polite_mask: {
    id: 'polite_mask',
    code: 'POLI-M',
    emoji: '🎭',
    title: '表面微笑内心拉黑师',
    subtitle: '礼貌满分 · 惊艳反杀只差半步',
    verdict:
      '基本不踩大雷，但偶尔太“老实礼貌”了！你是不是经常嘴上回“哈哈好的没事”，转身躺在床上反复复盘“刚才要是那样怼回去就好了”？',
    quote: '「礼貌是我的保护色，拉黑是我最后的温柔。」',
    nemesis: '得寸进尺、把客气当福气的白嫖怪',
    bestMatch: '帮你在关键时刻撑腰的毒舌闺蜜/兄弟',
    accentHex: '#7C3AED',
  },
  soft_cushion: {
    id: 'soft_cushion',
    code: 'SOFT-C',
    emoji: '🧸',
    title: '委屈系老好人预备役',
    subtitle: '善良易内耗 · 急需加装防吸血装甲',
    verdict:
      '心软是真的，吃哑巴亏也是真的！遇到周末加活、蹭车、办卡和扣押金，请立刻把“不好意思/算了吧”从你的微信常用语里永久删除！',
    quote: '「今天起我要练习：拒绝别人，绝不内疚。」',
    nemesis: '画大饼老板 + 理发店总监 Tony 组合技',
    bestMatch: '教你稳稳立边界的低耗能太极宗师',
    accentHex: '#EA580C',
  },
  straight_cannon: {
    id: 'straight_cannon',
    code: 'FIRE-D',
    emoji: '🔥',
    title: '野生直球暴躁炮仗',
    subtitle: '占理 100 分 · 人情缓冲垫严重缺货',
    verdict:
      '道理全在你这边，场子全让你聊炸！你不是不会说话，而是太爱一针见血拆台——加一句“先顺毛肯定 + 再温和亮底线”，杀伤力直接翻十倍！',
    quote: '「我说的明明都是大实话，怎么空气突然安静了？」',
    nemesis: '爱听委婉暗示、绝不直说的玻璃心对象',
    bestMatch: '心大爱笑、听得懂你刀子嘴豆腐心的铁瓷',
    accentHex: '#DC2626',
  },
  ice_breaker_zero: {
    id: 'ice_breaker_zero',
    code: 'ICE-0',
    emoji: '🧊',
    title: '人形话题终结制冷机',
    subtitle: '微信聊天框自带零下十度结霜特效',
    verdict:
      '刚才那几句发出去，手机屏幕都快结出冰碴子了……但好消息是：所有社死雷区全在练习室提前炸完了，把错题刷两遍，明天直接脱胎换骨！',
    quote: '「只要我把天聊得够死，尴尬就追不上我。」',
    nemesis: '所有需要“听懂潜台词”的中文微信对话',
    bestMatch: '《接梗练习室》错题复仇本 × 每日 5 题',
    accentHex: '#0284C7',
  },
}

/** 综合本轮作答、五维雷达与踩雷倾向，评定高传播社交人格 */
export function diagnoseSocialPersona(
  logs: SessionTurnLog[],
  pref: PersonaPreference
): SocialPersonaResult {
  const radar = computeRadarScores(logs)
  const total = Math.max(1, logs.length)
  const avgScore = logs.reduce((s, l) => s + l.selectedOption.score, 0) / total
  const wrongTypes = logs
    .filter((l) => !l.isCorrect)
    .map((l) => l.selectedOption.type)
    .join(' ')

  // 计算「击败全网 XX% 玩家」传播钩子（带轻微平滑曲线，体感真实爽快）
  let beatPercent = 18
  if (avgScore >= 9.6) beatPercent = 98
  else if (avgScore >= 9.0) beatPercent = 94
  else if (avgScore >= 8.2) beatPercent = 87
  else if (avgScore >= 7.2) beatPercent = 76
  else if (avgScore >= 6.0) beatPercent = 61
  else if (avgScore >= 4.8) beatPercent = 43
  else if (avgScore >= 3.5) beatPercent = 29
  else beatPercent = 16

  let chosen: PersonaArchetype

  if (avgScore < 4.4) {
    // 严重翻车：按具体病灶分流 3 种爆笑低分人格
    if (/妥协|讨好|卑微|白嫖|硬撑|哑巴亏|老好人|被吸血|自降|愧疚/.test(wrongTypes)) {
      chosen = ARCHETYPES.soft_cushion
    } else if (/怒|骂|撕破脸|顶撞|拆台|傲慢|说教|炮|怼|急眼|逼/.test(wrongTypes)) {
      chosen = ARCHETYPES.straight_cannon
    } else {
      chosen = ARCHETYPES.ice_breaker_zero
    }
  } else if (avgScore < 6.4) {
    if (/妥协|讨好|卑微|硬撑|哑巴亏|老好人|自降|愧疚/.test(wrongTypes)) {
      chosen = ARCHETYPES.soft_cushion
    } else if (/骂|撕破脸|顶撞|拆台|傲慢|说教|怼/.test(wrongTypes)) {
      chosen = ARCHETYPES.straight_cannon
    } else {
      chosen = ARCHETYPES.polite_mask
    }
  } else if (avgScore < 8.0) {
    chosen =
      radar.empathy >= Math.max(radar.boundary, radar.humor) + 4
        ? ARCHETYPES.warm_anchor
        : ARCHETYPES.polite_mask
  } else {
    // 高分段（>= 8.0）：按 5 维雷达最高尖峰与用户偏好精准落位 4 大封神人格
    const { empathy, humor, boundary, lowPower } = radar
    if (pref === 'introvert' && lowPower >= 78) {
      chosen = ARCHETYPES.zen_master
    } else if (lowPower >= boundary && lowPower >= humor && lowPower >= empathy) {
      chosen = ARCHETYPES.zen_master
    } else if (boundary >= humor && boundary >= empathy) {
      chosen = ARCHETYPES.boundary_ace
    } else if (humor >= empathy) {
      chosen = ARCHETYPES.rizz_magician
    } else {
      chosen = ARCHETYPES.warm_anchor
    }
  }

  return {
    ...chosen,
    beatPercent,
    radar,
  }
}
