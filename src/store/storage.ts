import { AppState, GameProfile, PersonaPreference, UserSettings } from '../types'
import { createDefaultGameProfile } from '../utils/gamification'

const STORAGE_KEY = 'jiegeng_lab_state_v1'

export const DEFAULT_SETTINGS: UserSettings = {
  dailyGoal: 10,
  difficultyFilter: 0,
  personaPreference: 'all',
  timedMode: false,
  soundEnabled: true,
}

export function createDefaultState(): AppState {
  return {
    version: 5,
    nickname: '匿名接梗王',
    records: [],
    wrongBook: {},
    memes: [],
    checkedInDates: [],
    dailyChallengeHistory: {},
    settings: { ...DEFAULT_SETTINGS },
    game: createDefaultGameProfile(),
  }
}

/**
 * 清洗并兜底修复持久化状态，无缝兼容 V1/V2 数据，防止 localStorage 损坏导致白屏
 */
export function sanitizeState(raw: unknown): AppState {
  const fallback = createDefaultState()
  if (!raw || typeof raw !== 'object') return fallback
  const obj = raw as Partial<AppState>

  const records = Array.isArray(obj.records)
    ? obj.records.filter(
        (r) =>
          r &&
          typeof r.questionId === 'string' &&
          typeof r.score === 'number' &&
          typeof r.date === 'string'
      )
    : []

  const wrongBook: AppState['wrongBook'] = {}
  if (obj.wrongBook && typeof obj.wrongBook === 'object') {
    for (const [k, v] of Object.entries(obj.wrongBook)) {
      if (v && typeof v.questionId === 'string') {
        wrongBook[k] = {
          questionId: v.questionId,
          addedAt: typeof v.addedAt === 'number' ? v.addedAt : Date.now(),
          correctStreak: typeof v.correctStreak === 'number' ? v.correctStreak : 0,
        }
      }
    }
  }

  const memes = Array.isArray(obj.memes)
    ? obj.memes.filter((m) => m && typeof m.id === 'string' && typeof m.text === 'string')
    : []

  const checkedInDates = Array.isArray(obj.checkedInDates)
    ? Array.from(new Set(obj.checkedInDates.filter((d) => typeof d === 'string'))).sort()
    : []

  const rawPref = obj.settings?.personaPreference
  const personaPreference: PersonaPreference =
    rawPref === 'introvert' || rawPref === 'extrovert' || rawPref === 'all'
      ? rawPref
      : 'all'

  const settings: UserSettings = {
    dailyGoal:
      typeof obj.settings?.dailyGoal === 'number' &&
      obj.settings.dailyGoal >= 5 &&
      obj.settings.dailyGoal <= 50
        ? obj.settings.dailyGoal
        : DEFAULT_SETTINGS.dailyGoal,
    difficultyFilter:
      obj.settings?.difficultyFilter === 1 ||
      obj.settings?.difficultyFilter === 2 ||
      obj.settings?.difficultyFilter === 3
        ? obj.settings.difficultyFilter
        : 0,
    personaPreference,
    timedMode: Boolean(obj.settings?.timedMode),
    soundEnabled:
      typeof obj.settings?.soundEnabled === 'boolean'
        ? obj.settings.soundEnabled
        : true,
  }

  // 兼容老版本无 game 字段：按已有记录自动补发初始 XP，避免老玩家归零
  const defGame = createDefaultGameProfile()
  const rawGame = obj.game as Partial<GameProfile> | undefined
  const inheritedXp =
    typeof rawGame?.xp === 'number'
      ? Math.max(0, rawGame.xp)
      : records.reduce((s, r) => s + (r.isCorrect ? 20 : 5), 0)

  const game: GameProfile = {
    xp: inheritedXp,
    coins: typeof rawGame?.coins === 'number' ? Math.max(0, rawGame.coins) : defGame.coins,
    bestCombo: typeof rawGame?.bestCombo === 'number' ? Math.max(0, rawGame.bestCombo) : 0,
    unlockedBadges: Array.isArray(rawGame?.unlockedBadges)
      ? Array.from(new Set(rawGame.unlockedBadges.filter((b) => typeof b === 'string')))
      : [],
    clearedBossIds: Array.isArray(rawGame?.clearedBossIds)
      ? Array.from(new Set(rawGame.clearedBossIds.filter((b) => typeof b === 'string')))
      : [],
    unlockedEndings: Array.isArray(rawGame?.unlockedEndings)
      ? Array.from(new Set(rawGame.unlockedEndings.filter((e) => typeof e === 'string')))
      : [],
    items: {
      eliminate:
        typeof rawGame?.items?.eliminate === 'number'
          ? Math.max(0, rawGame.items.eliminate)
          : defGame.items.eliminate,
      mindRead:
        typeof rawGame?.items?.mindRead === 'number'
          ? Math.max(0, rawGame.items.mindRead)
          : defGame.items.mindRead,
      shield:
        typeof rawGame?.items?.shield === 'number'
          ? Math.max(0, rawGame.items.shield)
          : defGame.items.shield,
    },
  }

  const dailyChallengeHistory: AppState['dailyChallengeHistory'] = {}
  if (obj.dailyChallengeHistory && typeof obj.dailyChallengeHistory === 'object') {
    for (const [dateKey, rec] of Object.entries(obj.dailyChallengeHistory)) {
      if (rec && typeof rec.avgScore === 'number' && typeof rec.squares === 'string') {
        dailyChallengeHistory[dateKey] = rec
      }
    }
  }

  const nickname =
    typeof obj.nickname === 'string' && obj.nickname.trim().length > 0
      ? obj.nickname.trim().slice(0, 12)
      : '匿名接梗王'

  return {
    version: 5,
    nickname,
    records,
    wrongBook,
    memes,
    checkedInDates,
    dailyChallengeHistory,
    settings,
    game,
  }
}

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultState()
    const parsed = JSON.parse(raw)
    return sanitizeState(parsed)
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    return createDefaultState()
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // 隐私模式或存储配额满时静默降级
  }
}

export function exportStateAsJson(state: AppState): void {
  const payload = JSON.stringify(state, null, 2)
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const today = getTodayString()
  a.href = url
  a.download = `接梗练习室-备份-${today}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function getTodayString(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
