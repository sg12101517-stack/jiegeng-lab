import { AppState, GameProfile, Question, QuestionOption } from '../types'

export interface LevelInfo {
  level: number
  title: string
  emoji: string
  minXp: number
  nextXp: number | null
  progressPct: number
  xpIntoLevel: number
  xpForNextLevel: number
}

export const LEVEL_TABLE: Array<{
  level: number
  title: string
  emoji: string
  minXp: number
}> = [
  { level: 1, title: '社恐萌新', emoji: '🌱', minXp: 0 },
  { level: 2, title: '礼貌路人', emoji: '🙂', minXp: 120 },
  { level: 3, title: '破冰学徒', emoji: '🧊', minXp: 300 },
  { level: 4, title: '顺毛接话师', emoji: '🌿', minXp: 550 },
  { level: 5, title: '职场太极手', emoji: '🛡️', minXp: 900 },
  { level: 6, title: '氛围魔术师', emoji: '✨', minXp: 1350 },
  { level: 7, title: '高情商控场王', emoji: '🔥', minXp: 1900 },
  { level: 8, title: '社交天花板', emoji: '👑', minXp: 2600 },
]

export function getLevelInfo(xp: number): LevelInfo {
  let current = LEVEL_TABLE[0]
  let next: (typeof LEVEL_TABLE)[number] | null = LEVEL_TABLE[1]

  for (let i = 0; i < LEVEL_TABLE.length; i++) {
    if (xp >= LEVEL_TABLE[i].minXp) {
      current = LEVEL_TABLE[i]
      next = LEVEL_TABLE[i + 1] ?? null
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      emoji: current.emoji,
      minXp: current.minXp,
      nextXp: null,
      progressPct: 100,
      xpIntoLevel: xp - current.minXp,
      xpForNextLevel: 0,
    }
  }

  const span = next.minXp - current.minXp
  const into = xp - current.minXp
  return {
    level: current.level,
    title: current.title,
    emoji: current.emoji,
    minXp: current.minXp,
    nextXp: next.minXp,
    progressPct: Math.min(100, Math.round((into / span) * 100)),
    xpIntoLevel: into,
    xpForNextLevel: span,
  }
}

export interface BadgeDef {
  id: string
  name: string
  emoji: string
  desc: string
}

export const BADGE_DEFS: BadgeDef[] = [
  { id: 'first_blood', name: '破冰首胜', emoji: '🎯', desc: '首次拿下一道高分回复（≥8分）' },
  { id: 'combo_3', name: '三连绝杀', emoji: '⚡', desc: '单局达成 3 连答对' },
  { id: 'combo_5', name: '五连控场王', emoji: '🔥', desc: '单局达成 5 连答对' },
  { id: 'perfect_run', name: '零伤完美通关', emoji: '💎', desc: '单局（≥3题）全程 0 失误' },
  { id: 'meme_hunter', name: '梗库收藏家', emoji: '📚', desc: '梗库累计收藏 ≥ 5 条金句' },
  { id: 'persona_tested', name: '社交体检持证人', emoji: '🧪', desc: '完成一次「5题社交人格极速体检」' },
  { id: 'boss_introvert', name: 'i人逃生专家', emoji: '🌿', desc: '通关《周六 20 人局逃生记》副本' },
  { id: 'boss_deep_i', name: '低耗能反杀宗师', emoji: '🔋', desc: '通关《特种兵旅伴拆伙×60秒语音》副本' },
  { id: 'boss_work', name: '职场保周末大师', emoji: '🛡️', desc: '通关《周五 17:45 极限保周末》副本' },
  { id: 'boss_hr_offer', name: '谈薪防画饼战神', emoji: '🎯', desc: '通关《HR压薪20%×老东家画饼》副本' },
  { id: 'boss_romance', name: '深夜破冰赢家', emoji: '💬', desc: '通关《深夜约饭破冰三连》副本' },
  { id: 'boss_ex_partner', name: '前任现任端水大师', emoji: '❤️‍🔥', desc: '通关《前任深夜诈尸×现任在旁边》副本' },
  { id: 'boss_rent_tony', name: '都市维权不吃亏王', emoji: '⚖️', desc: '通关《理发店办卡×房东扣押金》副本' },
  { id: 'boss_dinner', name: '滴酒不沾酒神', emoji: '🍻', desc: '通关《鸿门宴滴酒不沾通关》副本' },
  { id: 'boss_family', name: '春节圆桌战神', emoji: '🧱', desc: '通关《春节七大姑圆桌审讯》副本' },
  { id: 'boss_client', name: '甲方谈判宗师', emoji: '💼', desc: '通关《甲方砍价与加需求连环局》副本' },
  { id: 'boss_banter', name: '高能接梗天花板', emoji: '✨', desc: '通关《高能接梗脱口秀连环考验》副本' },
]

export const ITEM_PRICES = {
  eliminate: 20, // 排雷卡 20 金币
  mindRead: 15, // 读心术 15 金币
  shield: 25, // 免死金牌 25 金币
  revive: 30, // 冰美式满血复活 30 金币
} as const

/** 计算单题获得的 XP 与金币（含连击暴击与限时极速奖励） */
export function calcTurnReward(
  option: QuestionOption,
  nextCombo: number,
  fastBonus: boolean
): { xp: number; coins: number } {
  if (option.score >= 8) {
    const comboMult = nextCombo >= 5 ? 1.8 : nextCombo >= 3 ? 1.4 : nextCombo >= 2 ? 1.2 : 1
    const baseXp = 20 + (fastBonus ? 8 : 0)
    const xp = Math.round(baseXp * comboMult)
    const coins = 8 + (nextCombo >= 3 ? 4 : 0) + (fastBonus ? 2 : 0)
    return { xp, coins }
  }
  if (option.score >= 5) {
    return { xp: 8, coins: 3 }
  }
  return { xp: 3, coins: 1 } // 踩雷也有复盘经验安慰奖
}

/** 为任意普通题库题目即时生成「读心术」对方内心潜台词（若题目自带 innerThought 则直出） */
export function getMindReadHint(q: Question): string {
  if (q.innerThought) return q.innerThought
  if (q.domain === '深度i人') {
    return `对方真实想法：把“我不想”换成客观限制或互利替代方案（比如白天分头晚上合体/文字方便存档），你零内耗对方也零尴尬。`
  }
  if (q.domain === '亲密关系') {
    return `对方真实想法：深水区争执 90% 不是在争谁对谁错，而是在确认“你心里到底把我和我们的关系排在第几位”。`
  }
  if (q.domain === '面试与离职') {
    return `对方真实想法：职场博弈本质是价值与筹码交换——绝不情绪化对抗，用量化成绩、市场区间与劳动法底线温柔稳赢。`
  }
  if (q.domain === '合租与维权') {
    return `对方真实想法：专挑老实人试探底线！你越平静、越懂合同条款与留痕取证，对方撤退得越快。`
  }
  if (q.domain === 'i人救急') {
    return `对方真实想法：并没有真的要逼你社死，只要你给个礼貌具体的台阶或轻松自嘲，就能立刻体面脱身。`
  }
  if (q.domain === '职场防身') {
    return `对方真实想法：职场沟通看的是结果与优先级——不带情绪、用客观时间线或方案选择题回应，对方最无法反驳。`
  }
  if (q.domain === '饭局社交') {
    return `对方真实想法：饭局上最看重「给足面子」与「不扫兴」——笑着顺毛接住情绪，再轻巧立边界或转移焦点。`
  }
  if (q.domain === '亲友边界') {
    return `对方真实想法：不要陷入自证或正面辩论！顺手捧一下对方关心的事，同时用客观硬理由稳稳守住边界。`
  }
  if (q.domain === '商务客户') {
    return `对方真实想法：客户要的是“占到价值”与“稳妥省心”——绝不白降价或白干活，把需求变成菜单与二期选项。`
  }
  // 恋爱升温
  if (q.stage === '情绪回应' || q.scene.includes('累') || q.scene.includes('emo')) {
    return `她此刻的内心 OS：我不是来听大道理或解决方案的，只想确认你站在我这边、能稳稳接住我的情绪。`
  }
  if (q.stage === '邀约') {
    return `她此刻的内心 OS：别给我太大压迫感，最好是白天安全时段、有具体有趣理由，进退都轻松。`
  }
  if (q.stage === '夸赞' || q.scene.includes('自拍') || q.scene.includes('胖')) {
    return `她此刻的内心 OS：快发现我的小细节并真诚夸我！千万别直男挑刺，也别敷衍背模板。`
  }
  return `她此刻的内心 OS：聊天气氛轻松最重要——先接住我这句话里的画面或情绪，再顺手留个好接的话题钩子。`
}

/** 根据最新状态检查可新解锁的成就勋章 */
export function evaluateNewBadges(
  state: AppState,
  opts?: {
    sessionCombo?: number
    sessionPerfect?: boolean
    clearedBossBadgeId?: string
    completedPersonaExam?: boolean
  }
): string[] {
  const owned = new Set(state.game.unlockedBadges)
  const newlyUnlocked: string[] = []
  const grant = (id: string) => {
    if (!owned.has(id)) {
      owned.add(id)
      newlyUnlocked.push(id)
    }
  }

  if (state.records.some((r) => r.isCorrect)) grant('first_blood')
  if ((opts?.sessionCombo ?? 0) >= 3 || state.game.bestCombo >= 3) grant('combo_3')
  if ((opts?.sessionCombo ?? 0) >= 5 || state.game.bestCombo >= 5) grant('combo_5')
  if (opts?.sessionPerfect) grant('perfect_run')
  if (state.memes.length >= 5) grant('meme_hunter')
  if (opts?.completedPersonaExam) grant('persona_tested')
  if (opts?.clearedBossBadgeId) grant(opts.clearedBossBadgeId)

  return newlyUnlocked
}

export function createDefaultGameProfile(): GameProfile {
  return {
    xp: 0,
    coins: 60, // 新手赠送 60 社交金币体验道具
    bestCombo: 0,
    unlockedBadges: [],
    clearedBossIds: [],
    unlockedEndings: [],
    items: {
      eliminate: 3, // 新手送 3 张排雷卡
      mindRead: 3, // 新手送 3 次读心术
      shield: 2, // 新手送 2 张免死金牌
    },
  }
}
