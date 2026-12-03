export type HumorTag =
  | '反转'
  | '夸张'
  | '自嘲'
  | '接梗'
  | '角色扮演'
  | '真诚共情'

export const HUMOR_TAGS: HumorTag[] = [
  '反转',
  '夸张',
  '自嘲',
  '接梗',
  '角色扮演',
  '真诚共情',
]

export type SocialDomain =
  | '恋爱升温'
  | 'i人救急'
  | '深度i人'
  | '亲密关系'
  | '职场防身'
  | '面试与离职'
  | '合租与维权'
  | '饭局社交'
  | '亲友边界'
  | '商务客户'

export interface DomainMeta {
  key: SocialDomain
  label: string
  emoji: string
  desc: string
  accentBg: string
  accentText: string
  accentBorder: string
  isNew?: boolean
}

export const SOCIAL_DOMAINS: DomainMeta[] = [
  {
    key: '深度i人',
    label: '深度i人',
    emoji: '🔋',
    desc: '拆伙旅游 · 停60秒语音 · 拒相亲蹭车',
    accentBg: 'bg-[#ECFDF5]',
    accentText: 'text-[#065F46]',
    accentBorder: 'border-[#6EE7B7]',
    isNew: true,
  },
  {
    key: '亲密关系',
    label: '亲密关系',
    emoji: '❤️‍🔥',
    desc: '冷战破冰 · 前任诈尸 · 查手机婆媳',
    accentBg: 'bg-[#FFF1F2]',
    accentText: 'text-[#9F1239]',
    accentBorder: 'border-[#FDA4AF]',
    isNew: true,
  },
  {
    key: '面试与离职',
    label: '面试与离职',
    emoji: '🎯',
    desc: 'HR压薪 · 离职画饼 · 反PUA与N+1',
    accentBg: 'bg-[#EEF2FF]',
    accentText: 'text-[#3730A3]',
    accentBorder: 'border-[#C7D2FE]',
    isNew: true,
  },
  {
    key: '合租与维权',
    label: '合租与维权',
    emoji: '⚖️',
    desc: '房东扣押金 · 拒办卡 · 室友噪音',
    accentBg: 'bg-[#FFF7ED]',
    accentText: 'text-[#9A3412]',
    accentBorder: 'border-[#FDBA74]',
    isNew: true,
  },
  {
    key: 'i人救急',
    label: 'i人救急',
    emoji: '🌿',
    desc: '早退撤离 · 电梯不尬 · 群聊救场',
    accentBg: 'bg-[#ECFDF5]',
    accentText: 'text-[#047857]',
    accentBorder: 'border-[#A7F3D0]',
  },
  {
    key: '恋爱升温',
    label: '恋爱升温',
    emoji: '💬',
    desc: '开场破冰 · 情绪回应 · 邀约推拉',
    accentBg: 'bg-[#FFF1F2]',
    accentText: 'text-[#BE123C]',
    accentBorder: 'border-[#FECDD3]',
  },
  {
    key: '职场防身',
    label: '职场防身',
    emoji: '🛡️',
    desc: '挡锅反击 · 拒加活 · 优雅邀功',
    accentBg: 'bg-[#EFF6FF]',
    accentText: 'text-[#1D4ED8]',
    accentBorder: 'border-[#BFDBFE]',
  },
  {
    key: '饭局社交',
    label: '饭局社交',
    emoji: '🍻',
    desc: '体面挡酒 · 破冰敬酒 · 反杀嘴欠',
    accentBg: 'bg-[#FFFBEB]',
    accentText: 'text-[#B45309]',
    accentBorder: 'border-[#FDE68A]',
  },
  {
    key: '亲友边界',
    label: '亲友边界',
    emoji: '🧱',
    desc: '亲戚催婚 · 婉拒借钱 · 破道德绑架',
    accentBg: 'bg-[#FAF5FF]',
    accentText: 'text-[#7E22CE]',
    accentBorder: 'border-[#E9D5FF]',
  },
  {
    key: '商务客户',
    label: '商务客户',
    emoji: '💼',
    desc: '防砍价 · 催尾款 · 优雅立边界',
    accentBg: 'bg-[#F0F9FF]',
    accentText: 'text-[#0369A1]',
    accentBorder: 'border-[#BAE6FD]',
  },
]

export const STAGES: string[] = [
  '深度i人高阶求生',
  '亲密关系深水区',
  '面试谈薪与离职博弈',
  '合租与消费维权',
  'i人低耗能救急',
  '职场高情商防身',
  '饭局酒局与破冰',
  '亲戚长辈与朋友边界',
  '商务与客户沟通',
  '加微开场',
  '日常接话',
  '朋友圈互动',
  '夸赞',
  '情绪回应',
  '冷场救场',
  '邀约',
  '推进与收尾',
]

export type QuestionPersona = 'introvert' | 'extrovert' | 'both'
export type PersonaPreference = 'all' | 'introvert' | 'extrovert'

export interface QuestionOption {
  text: string
  score: number
  type: string
  comment: string
  herReaction: string
  /** V5 剧场演出特效：red_bang=微信红感叹号拒收, recalled=对方撤回消息, left_group=退出群聊 */
  dramaticEffect?: 'red_bang' | 'recalled' | 'left_group'
}

export interface BossMoodBranch {
  /** 上一回合惨败（<5分）时 Boss 情绪升级的动态替换场景与台词 */
  onFailContext: string
  onFailMessage: string
  /** 上一回合满分暴击（>=8分）时 Boss 的动态回应铺垫 */
  onWinContext?: string
}

export interface Question {
  id: string
  domain: SocialDomain
  stage: string
  scene: string
  difficulty: 1 | 2 | 3
  persona: QuestionPersona
  speakerName: string
  context: string
  herMessage: string
  options: QuestionOption[]
  bestReason: string
  introvertTip?: string
  innerThought?: string // 读心术道具可透视的对方潜台词
  tags: HumorTag[]
  /** 是否为反剧透等长精英题（优先用于每日统一考卷 & 人格体检） */
  isElite?: boolean
  /** Boss 连续剧动态情绪分支（基于上一回合表现改变本回合剧情） */
  moodBranch?: BossMoodBranch
}

/** 3 回合连续剧情 Boss 副本 */
export interface BossQuest {
  id: string
  title: string
  bossName: string
  bossEmoji: string
  domain: SocialDomain
  difficultyLabel: string
  tagline: string
  rewardXp: number
  rewardCoins: number
  badgeId: string
  rounds: Question[]
}

export interface AnswerRecord {
  id: string
  questionId: string
  domain?: SocialDomain
  stage: string
  scene: string
  tags: HumorTag[]
  selectedText: string
  selectedType?: string
  score: number
  isCorrect: boolean
  date: string // YYYY-MM-DD
  timestamp: number
}

export interface WrongItem {
  questionId: string
  addedAt: number
  correctStreak: number
}

export interface MemeItem {
  id: string
  text: string
  scene: string
  stage?: string
  tags: HumorTag[]
  note?: string
  sourceQuestionId?: string
  createdAt: number
  isManual?: boolean
}

export interface UserSettings {
  dailyGoal: number
  difficultyFilter: 0 | 1 | 2 | 3
  personaPreference: PersonaPreference
  timedMode: boolean
  soundEnabled: boolean
}

/** 每日全网统一考卷记录（Wordle 接龙战绩） */
export interface DailyChallengeRecord {
  date: string
  avgScore: number
  correctCount: number
  totalCount: number
  squares: string
  personaTitle: string
  personaEmoji: string
  completedAt: number
}

/** 好友同题 PK 战书（零后端 URL 透传） */
export interface PkChallengePayload {
  challengerName: string
  challengerScore: number
  challengerAccuracy: number
  challengerPersona: string
  challengerEmoji: string
  questionIds: string[]
  sourceTitle: string
}

/** 可收集结局图鉴（封神结局 + 爆笑社死 Bad Ending） */
export interface EndingDef {
  id: string
  kind: 'true' | 'bad' | 'secret'
  emoji: string
  code: string
  title: string
  subtitle: string
  story: string
  shareRoast: string
  triggerHint: string
  accentHex: string
}

/** 游戏化进度与资产 */
export interface GameProfile {
  xp: number
  coins: number
  bestCombo: number
  unlockedBadges: string[]
  clearedBossIds: string[]
  unlockedEndings: string[]
  items: {
    eliminate: number // ✂️ 排雷卡（删去1个错误选项）
    mindRead: number // 🔍 读心术（偷看对方潜台词）
    shield: number // 🛡️ 免死金牌（本回合答错不扣血不断连击）
  }
}

export interface AppState {
  version: number
  nickname: string
  records: AnswerRecord[]
  wrongBook: Record<string, WrongItem>
  memes: MemeItem[]
  checkedInDates: string[]
  dailyChallengeHistory: Record<string, DailyChallengeRecord>
  settings: UserSettings
  game: GameProfile
}

export type TabKey = 'home' | 'scenes' | 'memes' | 'profile'

export type PracticeMode =
  | 'daily'
  | 'daily_global'
  | 'pk_challenge'
  | 'scene'
  | 'domain'
  | 'wrong'
  | 'random'
  | 'boss'
  | 'persona_exam'

/** 五维社交能力雷达 */
export interface RadarScores {
  empathy: number // 共情力
  humor: number // 幽默感
  boundary: number // 边界感
  control: number // 控场力
  lowPower: number // 省电度（松弛低耗能）
}

/** 高传播社交人格体检结果 */
export interface SocialPersonaResult {
  id: string
  code: string // 类似 MBTI 风格的 4 字母/社交代码，如「ZEN-S」
  emoji: string
  title: string
  subtitle: string
  verdict: string // 毒舌又扎心的一针见血评语
  quote: string // 金句签名，适合发朋友圈/小红书
  nemesis: string // 天敌类型
  bestMatch: string // 最佳搭档
  beatPercent: number // 击败全网 XX% 玩家
  radar: RadarScores
  accentHex: string
}

export interface PracticeSession {
  mode: PracticeMode
  title: string
  subtitle: string
  queue: Question[]
  currentIndex: number
  bossQuest?: BossQuest
  dailyChallengeDate?: string
  pkChallenge?: PkChallengePayload
}

export interface SessionTurnLog {
  question: Question
  selectedOption: QuestionOption
  bestOption: QuestionOption
  isCorrect: boolean
  xpEarned: number
  coinsEarned: number
  timedOut?: boolean
}
