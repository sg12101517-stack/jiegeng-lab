import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Coffee,
  Coins,
  Eye,
  Flame,
  Image as ImageIcon,
  Leaf,
  Lightbulb,
  Scissors,
  Shield,
  Sparkles,
  Swords,
  Thermometer,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react'
import {
  GameProfile,
  PersonaPreference,
  PracticeSession,
  Question,
  QuestionOption,
  SessionTurnLog,
  SocialDomain,
} from '../types'
import { shuffleOptions } from '../utils/logic'
import {
  calcTurnReward,
  getLevelInfo,
  getMindReadHint,
  ITEM_PRICES,
} from '../utils/gamification'
import { gameSfx } from '../utils/sound'
import { ConfettiBurst } from '../components/ConfettiBurst'
import { SessionSummaryCard } from '../components/SessionSummaryCard'
import { PosterModal } from '../components/PosterModal'
import { generateMemeCardDataUrl } from '../utils/posterGenerator'
import { evaluateSessionEndings } from '../data/endings'
import { EndingDef } from '../types'

interface PracticePageProps {
  session: PracticeSession
  game: GameProfile
  personaPreference: PersonaPreference
  timedMode: boolean
  soundEnabled: boolean
  wrongBookIds: Set<string>
  savedMemeTexts: Set<string>
  onToggleTimedMode: () => void
  onToggleSound: () => void
  onUseItem: (item: 'eliminate' | 'mindRead' | 'shield') => boolean
  onSpendCoinsForRevive: () => boolean
  onAnswer: (
    question: Question,
    option: QuestionOption,
    meta: { xpEarned: number; coinsEarned: number; nextCombo: number }
  ) => void
  onCompleteSession: (summary: {
    maxCombo: number
    perfectRun: boolean
    bossQuestId?: string
    bossBadgeId?: string
    completedPersonaExam?: boolean
    dailyChallengeDate?: string
    logs: SessionTurnLog[]
    endingIds: string[]
    bonusXp?: number
    bonusCoins?: number
  }) => { newBadges: string[]; newEndings: string[] }
  nickname: string
  onToggleMeme: (question: Question, option: QuestionOption) => void
  onAddToWrongBook: (questionId: string) => void
  onRetrySessionWrong: (wrongQuestions: Question[]) => void
  onNext: () => void
  onExit: () => void
  onRestart: () => void
}

const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
  1: '基础',
  2: '进阶',
  3: '高阶',
}

const DOMAIN_AVATAR_STYLE: Record<SocialDomain, { bg: string; char: string }> = {
  恋爱升温: { bg: 'from-[#FDBA74] to-[#FB7185]', char: '她' },
  亲密关系: { bg: 'from-[#FB7185] to-[#BE123C]', char: '爱' },
  i人救急: { bg: 'from-[#34D399] to-[#059669]', char: '友' },
  深度i人: { bg: 'from-[#10B981] to-[#047857]', char: 'i' },
  职场防身: { bg: 'from-[#60A5FA] to-[#2563EB]', char: '职' },
  面试与离职: { bg: 'from-[#818CF8] to-[#4338CA]', char: '面' },
  合租与维权: { bg: 'from-[#FB923C] to-[#C2410C]', char: '维' },
  饭局社交: { bg: 'from-[#FBBF24] to-[#EA580C]', char: '局' },
  亲友边界: { bg: 'from-[#C084FC] to-[#7E22CE]', char: '亲' },
  商务客户: { bg: 'from-[#38BDF8] to-[#0369A1]', char: '客' },
}

function getTempMeta(temp: number): { label: string; color: string; barColor: string } {
  if (temp >= 85) return { label: '🔥 全场拿捏', color: 'text-[#EA580C]', barColor: 'bg-gradient-to-r from-[#F59E0B] to-[#EF4444]' }
  if (temp >= 68) return { label: '✨ 氛围升温', color: 'text-[#059669]', barColor: 'bg-[#07C160]' }
  if (temp >= 45) return { label: '🙂 舒适区', color: 'text-[#57534E]', barColor: 'bg-[#10B981]' }
  if (temp >= 28) return { label: '😬 略微降温', color: 'text-[#D97706]', barColor: 'bg-[#F59E0B]' }
  return { label: '🥶 空气结霜', color: 'text-[#2563EB]', barColor: 'bg-[#3B82F6]' }
}

const MAX_HP = 3
const QUESTION_TIME_LIMIT = 15

export const PracticePage: React.FC<PracticePageProps> = ({
  session,
  game,
  personaPreference,
  timedMode,
  soundEnabled,
  wrongBookIds,
  savedMemeTexts,
  onToggleTimedMode,
  onToggleSound,
  onUseItem,
  onSpendCoinsForRevive,
  onAnswer,
  onCompleteSession,
  nickname,
  onToggleMeme,
  onAddToWrongBook,
  onRetrySessionWrong,
  onNext,
  onExit,
  onRestart,
}) => {
  const isBossMode = Boolean(session.bossQuest)
  const isPersonaExam = session.mode === 'persona_exam'
  const isDailyGlobal = session.mode === 'daily_global'
  const isPkMode = session.mode === 'pk_challenge'
  const noEarlyKickout = isPersonaExam || isDailyGlobal || isPkMode
  const [forcedEnd, setForcedEnd] = useState(false)
  const [quotePoster, setQuotePoster] = useState<{ url: string; copy: string } | null>(null)
  const [newlyUnlockedEndings, setNewlyUnlockedEndings] = useState<string[]>([])
  const [primaryEnding, setPrimaryEnding] = useState<EndingDef | null>(null)
  const isFinished = forcedEnd || session.currentIndex >= session.queue.length
  const currentQuestion = !isFinished ? session.queue[session.currentIndex] : null

  // 游戏战斗状态
  const [hp, setHp] = useState(MAX_HP)
  const [bossHp, setBossHp] = useState(session.queue.length)
  const [combo, setCombo] = useState(0)
  const [maxCombo, setMaxCombo] = useState(0)
  const [atmosphereTemp, setAtmosphereTemp] = useState(55)
  const [turnLogs, setTurnLogs] = useState<SessionTurnLog[]>([])

  // 单回合交互与道具状态
  const [selectedText, setSelectedText] = useState<string | null>(null)
  const [typingReaction, setTypingReaction] = useState(false)
  const [showReaction, setShowReaction] = useState(false)
  const [eliminatedTexts, setEliminatedTexts] = useState<string[]>([])
  const [mindReadActive, setMindReadActive] = useState(false)
  const [shieldActive, setShieldActive] = useState(false)
  const [shieldBlockedHit, setShieldBlockedHit] = useState(false)

  // 动效与飘字反馈
  const [shakeCount, setShakeCount] = useState(0)
  const [confettiTrigger, setConfettiTrigger] = useState(0)
  const [floatBadge, setFloatBadge] = useState<{ id: number; text: string; tone: 'good' | 'bad' | 'shield' } | null>(null)
  const [showReviveModal, setShowReviveModal] = useState(false)

  // 15 秒倒计时
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIME_LIMIT)
  const [timedOutHint, setTimedOutHint] = useState(false)

  // 结算升级与新勋章记录
  const startLevelRef = useRef<number>(getLevelInfo(game.xp).level)
  const finalizedRef = useRef(false)
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<string[]>([])
  const [bossBonusXp, setBossBonusXp] = useState(0)
  const [bossBonusCoins, setBossBonusCoins] = useState(0)

  const chatEndRef = useRef<HTMLDivElement | null>(null)

  // 每次全新一局重置全部战斗与战报状态
  useEffect(() => {
    if (session.currentIndex === 0) {
      setForcedEnd(false)
      setHp(MAX_HP)
      setBossHp(session.queue.length)
      setCombo(0)
      setMaxCombo(0)
      setAtmosphereTemp(55)
      setTurnLogs([])
      setShowReviveModal(false)
      setNewlyUnlockedBadges([])
      setNewlyUnlockedEndings([])
      setPrimaryEnding(null)
      setBossBonusXp(0)
      setBossBonusCoins(0)
      startLevelRef.current = getLevelInfo(game.xp).level
      finalizedRef.current = false
    }
  }, [session.queue])

  // 每题随机打乱选项
  const shuffledOptions = useMemo(() => {
    if (!currentQuestion) return []
    return shuffleOptions(currentQuestion.options)
  }, [currentQuestion?.id, session.currentIndex])

  // 切题重置单回合状态
  useEffect(() => {
    setSelectedText(null)
    setTypingReaction(false)
    setShowReaction(false)
    setEliminatedTexts([])
    setMindReadActive(false)
    setShieldActive(false)
    setShieldBlockedHit(false)
    setSecondsLeft(QUESTION_TIME_LIMIT)
    setTimedOutHint(false)
  }, [currentQuestion?.id, session.currentIndex])

  // 15 秒倒计时
  useEffect(() => {
    if (!timedMode || selectedText !== null || isFinished || showReviveModal) return
    if (secondsLeft <= 0) {
      setTimedOutHint(true)
      return
    }
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [timedMode, secondsLeft, selectedText, isFinished, showReviveModal])

  // 聊天气泡平滑滚底
  useEffect(() => {
    if (showReaction || typingReaction || mindReadActive) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [showReaction, typingReaction, mindReadActive])

  // 触发结算勋章与 Boss 通关大奖（仅执行一次）
  useEffect(() => {
    if (!isFinished || finalizedRef.current || turnLogs.length === 0) return
    finalizedRef.current = true
    const perfectRun = turnLogs.length >= 3 && turnLogs.every((l) => l.isCorrect)
    const bossCleared =
      Boolean(session.bossQuest) &&
      hp > 0 &&
      turnLogs.length >= session.queue.length &&
      turnLogs.filter((l) => l.isCorrect).length >= 2

    const bXp = bossCleared && session.bossQuest ? session.bossQuest.rewardXp : 0
    const bCoins = bossCleared && session.bossQuest ? session.bossQuest.rewardCoins : 0
    setBossBonusXp(bXp)
    setBossBonusCoins(bCoins)

    const avgScore =
      turnLogs.reduce((s, l) => s + l.selectedOption.score, 0) / Math.max(1, turnLogs.length)
    const pkWon = Boolean(
      isPkMode && session.pkChallenge && avgScore > session.pkChallenge.challengerScore
    )
    const clearedAfter =
      bossCleared && session.bossQuest && !game.clearedBossIds.includes(session.bossQuest.id)
        ? game.clearedBossIds.length + 1
        : game.clearedBossIds.length

    const { primaryEnding: ending, triggeredIds } = evaluateSessionEndings({
      logs: turnLogs,
      bossQuest: session.bossQuest,
      bossVictory: bossCleared,
      hpRemaining: hp,
      isDailyGlobal,
      pkWon,
      clearedBossCountAfter: clearedAfter,
    })
    setPrimaryEnding(ending)

    const extraBonusXp = isPersonaExam || isDailyGlobal || isPkMode ? 40 : 0
    const extraBonusCoins = isPersonaExam || isDailyGlobal || isPkMode ? 20 : 0

    const { newBadges, newEndings } = onCompleteSession({
      maxCombo,
      perfectRun,
      bossQuestId: bossCleared ? session.bossQuest?.id : undefined,
      bossBadgeId: bossCleared ? session.bossQuest?.badgeId : undefined,
      completedPersonaExam: isPersonaExam || isDailyGlobal,
      dailyChallengeDate: session.dailyChallengeDate,
      logs: turnLogs,
      endingIds: triggeredIds,
      bonusXp: bXp + extraBonusXp,
      bonusCoins: bCoins + extraBonusCoins,
    })
    setNewlyUnlockedBadges(newBadges)
    setNewlyUnlockedEndings(newEndings)
  }, [
    isFinished,
    turnLogs,
    hp,
    maxCombo,
    session.bossQuest,
    session.queue.length,
    session.dailyChallengeDate,
    session.pkChallenge,
    game.clearedBossIds,
    isPersonaExam,
    isDailyGlobal,
    isPkMode,
    onCompleteSession,
  ])

  // 结算战报页
  if (isFinished || !currentQuestion) {
    const modeBonusXp = isPersonaExam || isDailyGlobal || isPkMode ? 40 : 0
    const modeBonusCoins = isPersonaExam || isDailyGlobal || isPkMode ? 20 : 0
    const totalXp = turnLogs.reduce((s, l) => s + l.xpEarned, 0) + bossBonusXp + modeBonusXp
    const totalCoins = turnLogs.reduce((s, l) => s + l.coinsEarned, 0) + bossBonusCoins + modeBonusCoins
    const bossVictory =
      Boolean(session.bossQuest) &&
      hp > 0 &&
      turnLogs.length >= session.queue.length &&
      turnLogs.filter((l) => l.isCorrect).length >= 2

    return (
      <SessionSummaryCard
        sessionTitle={session.title}
        nickname={nickname}
        isPersonaExam={isPersonaExam}
        dailyChallengeDate={session.dailyChallengeDate}
        pkChallenge={session.pkChallenge}
        primaryEnding={primaryEnding}
        newlyUnlockedEndings={newlyUnlockedEndings}
        logs={turnLogs}
        bossQuest={session.bossQuest}
        bossVictory={bossVictory}
        hpRemaining={hp}
        game={game}
        sessionXpTotal={totalXp}
        sessionCoinsTotal={totalCoins}
        newlyUnlockedBadges={newlyUnlockedBadges}
        leveledUpFrom={
          getLevelInfo(game.xp).level > startLevelRef.current
            ? startLevelRef.current
            : null
        }
        soundEnabled={soundEnabled}
        personaPreference={personaPreference}
        savedMemeTexts={savedMemeTexts}
        onToggleMeme={onToggleMeme}
        onRetrySessionWrong={onRetrySessionWrong}
        onRestart={onRestart}
        onExit={onExit}
      />
    )
  }

  const selectedOption = shuffledOptions.find((o) => o.text === selectedText) ?? null
  const bestOption = shuffledOptions.reduce(
    (best, cur) => (cur.score > best.score ? cur : best),
    shuffledOptions[0]
  )
  const isAnswered = selectedOption !== null
  const isCorrect = selectedOption ? selectedOption.score >= 8 : false
  const isInWrongBook = wrongBookIds.has(currentQuestion.id)
  const avatarMeta = DOMAIN_AVATAR_STYLE[currentQuestion.domain] ?? DOMAIN_AVATAR_STYLE['恋爱升温']
  const tempMeta = getTempMeta(atmosphereTemp)

  const triggerFloat = (text: string, tone: 'good' | 'bad' | 'shield') => {
    setFloatBadge({ id: Date.now(), text, tone })
  }

  // 使用三大实战道具
  const handleEliminate = () => {
    if (isAnswered) return
    const removable = shuffledOptions.filter(
      (o) => o.score < 5 && !eliminatedTexts.includes(o.text)
    )
    if (removable.length === 0) return
    if (!onUseItem('eliminate')) return
    const victim = removable[Math.floor(Math.random() * removable.length)]
    setEliminatedTexts((prev) => [...prev, victim.text])
    gameSfx.powerup(soundEnabled)
    triggerFloat('✂️ 已排除 1 个社死雷区！', 'shield')
  }

  const handleMindRead = () => {
    if (isAnswered || mindReadActive) return
    if (!onUseItem('mindRead')) return
    setMindReadActive(true)
    gameSfx.powerup(soundEnabled)
    triggerFloat('🔍 读心术发动！潜台词已显形', 'shield')
  }

  const handleShield = () => {
    if (isAnswered || shieldActive) return
    if (!onUseItem('shield')) return
    setShieldActive(true)
    gameSfx.powerup(soundEnabled)
    triggerFloat('🛡️ 免死金牌已激活（本回合不掉血）', 'shield')
  }

  const handleSelect = (option: QuestionOption) => {
    if (isAnswered || eliminatedTexts.includes(option.text)) return
    setSelectedText(option.text)
    gameSfx.send(soundEnabled)

    const correct = option.score >= 8
    const severeFail = option.score < 5
    const fastBonus = timedMode && secondsLeft >= 7 && !timedOutHint

    let nextCombo = combo
    if (correct) {
      nextCombo = combo + 1
      setCombo(nextCombo)
      setMaxCombo((m) => Math.max(m, nextCombo))
      setConfettiTrigger((c) => c + 1)
      if (isBossMode) setBossHp((b) => Math.max(0, b - 1))
      // 3 连绝杀自动恢复 1 格电量！
      if (nextCombo > 0 && nextCombo % 3 === 0 && hp < MAX_HP) {
        setHp((h) => Math.min(MAX_HP, h + 1))
      }
    } else if (shieldActive) {
      setShieldBlockedHit(true)
    } else {
      nextCombo = 0
      setCombo(0)
    }

    const { xp: xpEarned, coins: coinsEarned } = calcTurnReward(
      option,
      nextCombo,
      fastBonus
    )

    // 电量扣血逻辑（只有 <5 分踩雷才掉血，免死金牌抵挡）
    let nextHp = hp
    if (severeFail) {
      if (shieldActive) {
        setShieldBlockedHit(true)
        triggerFloat('🛡️ 免死金牌挡住了社死暴击！', 'shield')
      } else {
        nextHp = Math.max(0, hp - 1)
        setHp(nextHp)
        setShakeCount((s) => s + 1)
        triggerFloat('💔 社死暴击！社交电量 -1', 'bad')
      }
    } else if (correct) {
      const bonusStr = fastBonus ? ' · ⚡极速' : nextCombo >= 3 ? ` · 🔥${nextCombo}连` : ''
      triggerFloat(`+${xpEarned} XP · +${coinsEarned} 金币${bonusStr}`, 'good')
    } else {
      triggerFloat(`+${xpEarned} XP · 险过及格线`, 'good')
    }

    setAtmosphereTemp((prev) => {
      const delta = option.score >= 8 ? 14 : option.score >= 5 ? 2 : -20
      return Math.max(10, Math.min(100, prev + delta))
    })

    setTurnLogs((prev) => [
      ...prev,
      {
        question: currentQuestion,
        selectedOption: option,
        bestOption,
        isCorrect: correct,
        xpEarned,
        coinsEarned,
        timedOut: timedOutHint,
      },
    ])

    onAnswer(currentQuestion, option, { xpEarned, coinsEarned, nextCombo })

    // 模拟真实微信「对方正在输入...」0.42 秒后弹出反应气泡 + 对应音效
    setTypingReaction(true)
    setShowReaction(false)
    window.setTimeout(() => {
      setTypingReaction(false)
      setShowReaction(true)
      if (correct) gameSfx.correct(soundEnabled, nextCombo)
      else if (severeFail) gameSfx.wrong(soundEnabled)
      else gameSfx.okay(soundEnabled)
    }, 420)
  }

  const handleNextOrCheckHp = () => {
    if (hp <= 0 && !noEarlyKickout) {
      setShowReviveModal(true)
      return
    }
    onNext()
  }

  const handleRevive = () => {
    if (onSpendCoinsForRevive()) {
      setHp(MAX_HP)
      setShowReviveModal(false)
      gameSfx.powerup(soundEnabled)
      triggerFloat('☕ 冰美式续命成功！电量满血复活', 'good')
      onNext()
    }
  }

  const progressPct = Math.round(
    ((session.currentIndex + (isAnswered ? 1 : 0)) / Math.max(1, session.queue.length)) * 100
  )

  const reactionText = selectedOption?.herReaction ?? ''
  const isSystemStyleReaction =
    reactionText.startsWith('（') && reactionText.endsWith('）')

  // Boss 模式下取之前回合历史，并判定是否触发上一回合失误引发的「情绪升级真分支」
  const previousBossTurns = isBossMode ? turnLogs.slice(0, session.currentIndex) : []
  const lastBossTurn = previousBossTurns[previousBossTurns.length - 1]
  const bossMoodEscalated = Boolean(
    isBossMode &&
      lastBossTurn &&
      lastBossTurn.selectedOption.score < 5 &&
      currentQuestion.moodBranch
  )
  const activeContext = bossMoodEscalated
    ? currentQuestion.moodBranch!.onFailContext
    : currentQuestion.context
  const activeHerMessage = bossMoodEscalated
    ? currentQuestion.moodBranch!.onFailMessage
    : currentQuestion.herMessage

  // 检测微信 60 秒语音条演出
  const voiceMatches = activeHerMessage.match(/【语音\s*\d+["”']?】/g) ?? []
  const voiceTrailingText = activeHerMessage.replace(/【语音\s*\d+["”']?】/g, '').trim()

  // 检测红感叹号拒收 / 对方撤回消息剧场演出
  const activeEffect =
    selectedOption?.dramaticEffect ??
    (selectedOption && selectedOption.score === 0 ? 'red_bang' : undefined)

  return (
    <div key={shakeCount > 0 ? `arena-${shakeCount}` : 'arena'} className={`min-h-screen bg-[#F6F3EC] flex flex-col ${shakeCount > 0 && !isCorrect && isAnswered ? 'animate-shake' : ''}`}>
      <ConfettiBurst trigger={confettiTrigger} count={18} />

      {/* 顶部游戏对战 HUD 栏 */}
      <header className="sticky top-0 z-20 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#E7E1D6]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 text-sm font-medium text-[#57534E] hover:text-[#18221D] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">大厅</span>
          </button>

          {/* 中间：社交电量（3格血条） + 关卡标题 */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              title={`剩余社交电量：${hp}/${MAX_HP}（踩雷 <5 分扣 1 格，3 连绝杀自动回 1 格）`}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6F3EC] border border-[#E7E1D6] shrink-0"
            >
              {Array.from({ length: MAX_HP }).map((_, idx) => (
                <BatteryCharging
                  key={idx}
                  className={`w-4 h-4 transition-all ${
                    idx < hp ? 'text-[#07C160] scale-100' : 'text-[#D6CFC2] scale-90 opacity-45'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs sm:text-sm font-bold text-[#18221D] truncate">
              {isBossMode ? `⚔️ ${session.bossQuest?.title}` : currentQuestion.scene}
            </p>
          </div>

          {/* 右侧：金币 + 音效 + 限时 + 题号 */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#B45309] bg-[#FEF3C7] px-2.5 py-1 rounded-full tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#D97706]" />
              {game.coins}
            </span>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? '关闭音效' : '开启音效'}
              className="p-1.5 rounded-full bg-[#F6F3EC] border border-[#E7E1D6] text-[#57534E] hover:text-[#18221D] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleTimedMode}
              className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                timedMode
                  ? secondsLeft <= 5 && !isAnswered
                    ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#DC2626]'
                    : 'bg-[#18221D] border-[#18221D] text-[#A7F3D0]'
                  : 'bg-[#FFFDF9] border-[#E7E1D6] text-[#78716C] hover:bg-[#F1ECE2]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {timedMode ? (isAnswered ? '15s' : `${secondsLeft}s`) : '限时'}
            </button>

            <span className="text-xs font-semibold tabular-nums text-[#57534E] bg-[#F1ECE2] px-2.5 py-1 rounded-full">
              {session.currentIndex + 1}/{session.queue.length}
            </span>
          </div>
        </div>

        {/* 进度条 */}
        <div className="h-1 bg-[#EDE7DB]">
          <div
            className="h-full bg-[#07C160] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* 飘字加分/暴击反馈浮层 */}
      {floatBadge && (
        <div
          key={floatBadge.id}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
        >
          <div
            className={`animate-float-up px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold shadow-lg border ${
              floatBadge.tone === 'good'
                ? 'bg-[#18221D] text-[#34D399] border-[#07C160]/50'
                : floatBadge.tone === 'shield'
                  ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]'
                  : 'bg-[#FEF2F2] text-[#DC2626] border-[#FCA5A5]'
            }`}
          >
            {floatBadge.text}
          </div>
        </div>
      )}

      {/* 主体竞技场 */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 lg:py-6">
        {/* Boss 血条（仅副本模式显示）或 气氛温度计 */}
        <div className="mb-4 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {isBossMode && session.bossQuest ? (
            <div className="flex items-center gap-3 flex-1 min-w-[220px]">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#991B1B] shrink-0">
                <Swords className="w-4 h-4 text-[#DC2626]" />
                {session.bossQuest.bossName} 气势
              </span>
              <div className="flex-1 max-w-xs flex gap-1.5">
                {Array.from({ length: session.queue.length }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-2.5 flex-1 rounded-full transition-all duration-500 ${
                      i < bossHp ? 'bg-gradient-to-r from-[#EF4444] to-[#F97316]' : 'bg-[#EDE7DB]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-[#DC2626] tabular-nums shrink-0">
                {bossHp}/{session.queue.length}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#57534E] shrink-0">
                <Thermometer className="w-4 h-4 text-[#EA580C]" />
                聊天气氛
              </span>
              <div className="flex-1 max-w-xs h-2 rounded-full bg-[#EDE7DB] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${tempMeta.barColor}`}
                  style={{ width: `${atmosphereTemp}%` }}
                />
              </div>
              <span className={`text-xs font-bold shrink-0 ${tempMeta.color}`}>
                {tempMeta.label} ({atmosphereTemp}°)
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {shieldActive && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#93C5FD]">
                <Shield className="w-3 h-3" />
                免死护盾中
              </span>
            )}
            {currentQuestion.persona === 'introvert' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                <Leaf className="w-3 h-3" />
                i人舒适区
              </span>
            )}
            {combo >= 2 && (
              <span
                key={combo}
                className="animate-combo inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]"
              >
                <Zap className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706]" />
                {combo} 连暴击
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
          {/* 左栏：高度仿真微信实战聊天窗（Boss 模式连贯保留前序回合） */}
          <section className="lg:col-span-5 lg:sticky lg:top-20 rounded-3xl overflow-hidden border border-[#DED8CC] shadow-sm bg-[#EDEDED]">
            <div className="bg-[#EDEDED] border-b border-[#DCDCDC] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarMeta.bg} text-white text-sm font-bold flex items-center justify-center shadow-xs shrink-0`}
                >
                  {avatarMeta.char}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#181818] leading-tight truncate">
                    {currentQuestion.speakerName}
                  </p>
                  <p className="text-[11px] text-[#78716C] truncate">
                    {typingReaction
                      ? '对方正在输入...'
                      : showReaction
                        ? isCorrect
                          ? '刚刚回复了你 · 气场拿捏'
                          : '刚刚回复了你'
                        : currentQuestion.stage}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/85 text-[#57534E] border border-[#E5E5E5] shrink-0">
                难度 {currentQuestion.difficulty} · {DIFFICULTY_LABEL[currentQuestion.difficulty]}
              </span>
            </div>

            <div className="wechat-canvas px-4 py-5 space-y-4 min-h-[250px] lg:min-h-[430px] max-h-[540px] overflow-y-auto flex flex-col justify-between">
              <div className="space-y-4">
                {/* Boss 模式保留前序回合对话回顾（折叠变淡，制造真实连续剧感） */}
                {previousBossTurns.map((prev) => (
                  <div key={prev.question.id} className="space-y-2 opacity-65">
                    <div className="text-[10px] text-center text-[#78716C]">
                      ── {prev.question.stage} 已完成 ──
                    </div>
                    <div className="flex justify-end">
                      <div className="bg-[#95EC69]/80 text-[#111] text-xs px-3 py-1.5 rounded-xl rounded-tr-xs max-w-[82%]">
                        {prev.selectedOption.text}
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div className="bg-white/85 text-[#404040] text-xs px-3 py-1.5 rounded-xl rounded-tl-xs max-w-[82%]">
                        {prev.selectedOption.herReaction}
                      </div>
                    </div>
                  </div>
                ))}

                {/* 本回合场景背景条（含 Boss 情绪分支警报） */}
                <div className="flex flex-col items-center gap-1.5">
                  {bossMoodEscalated && (
                    <span className="animate-combo inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#DC2626] text-white shadow-xs">
                      🔥 蝴蝶效应分支：上回合翻车引发 Boss 怒气升级
                    </span>
                  )}
                  <div
                    className={`text-xs px-3 py-1.5 rounded-lg text-center max-w-[94%] leading-relaxed ${
                      bossMoodEscalated
                        ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] font-medium'
                        : 'bg-[#DADADA]/85 text-[#525252]'
                    }`}
                  >
                    {activeContext}
                  </div>
                </div>

                {/* 对方消息气泡（支持真实微信 60" 语音条连击渲染） */}
                <div className="flex items-start gap-2.5 animate-bubble">
                  <div
                    className={`w-9 h-9 rounded-lg bg-gradient-to-br ${avatarMeta.bg} text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-xs`}
                  >
                    {avatarMeta.char}
                  </div>
                  {voiceMatches.length > 0 ? (
                    <div className="space-y-1.5 max-w-[82%] w-full">
                      <div className="space-y-1">
                        {voiceMatches.slice(0, 4).map((_, idx) => (
                          <div
                            key={idx}
                            className="bg-white text-[#191919] px-3 py-2 rounded-2xl rounded-tl-xs shadow-xs flex items-center justify-between gap-3 w-52 max-w-full"
                          >
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#18221D]">
                              <span className="text-[#07C160]">🔊</span>
                              <span className="inline-flex items-end gap-0.5 h-3">
                                <span className="w-0.5 h-1.5 bg-[#07C160] rounded-full" />
                                <span className="w-0.5 h-3 bg-[#07C160] rounded-full" />
                                <span className="w-0.5 h-2 bg-[#07C160] rounded-full" />
                                <span className="w-0.5 h-2.5 bg-[#07C160] rounded-full" />
                              </span>
                              60&quot;
                            </span>
                            <span className="w-2 h-2 rounded-full bg-[#EF4444]" title="未听语音红点" />
                          </div>
                        ))}
                        {voiceMatches.length > 4 && (
                          <span className="text-[10px] text-[#78716C] pl-1 block">
                            …还有 {voiceMatches.length - 4} 条 60&quot; 未听语音条
                          </span>
                        )}
                      </div>
                      {voiceTrailingText && (
                        <div className="bg-white text-[#191919] text-[15px] leading-relaxed px-3.5 py-2.5 rounded-2xl rounded-tl-xs shadow-xs">
                          {voiceTrailingText}
                        </div>
                      )}
                      <div className="bg-white/75 text-[#78716C] text-[11px] px-2.5 py-1 rounded-lg border border-[#E5E5E5] italic">
                        转文字失败：呃那个啥@#%实在太离谱了咱就说…（乱码）
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white text-[#191919] text-[15px] leading-relaxed px-3.5 py-2.5 rounded-2xl rounded-tl-xs shadow-xs max-w-[82%]">
                      {activeHerMessage}
                    </div>
                  )}
                </div>

                {/* 🔍 读心术道具发动：透视对方潜台词 */}
                {mindReadActive && (
                  <div className="animate-bubble rounded-2xl bg-[#1E1B4B] text-[#E0E7FF] border border-[#6366F1]/50 px-3.5 py-3 text-xs leading-relaxed shadow-sm flex items-start gap-2">
                    <Eye className="w-4 h-4 text-[#A5B4FC] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#C7D2FE] block mb-0.5">
                        🔍 读心术 · 对方内心潜台词：
                      </span>
                      {getMindReadHint(currentQuestion)}
                    </div>
                  </div>
                )}

                {timedOutHint && !isAnswered && (
                  <div className="flex justify-center animate-bubble">
                    <div className="bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-[11px] font-medium px-3 py-1 rounded-full">
                      ⏱️ 超 15 秒啦！对方以为你在写小作文，快出手吧
                    </div>
                  </div>
                )}

                {/* 你的回复气泡（踩中 0 分红雷触发微信真实红色感叹号！） */}
                {selectedOption && (
                  <div className="space-y-1.5 animate-bubble">
                    <div className="flex items-center justify-end gap-2">
                      {showReaction && activeEffect === 'red_bang' && (
                        <span
                          title="消息已发出，但被对方拒收了"
                          className="animate-combo w-5 h-5 rounded-full bg-[#EF4444] text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs"
                        >
                          !
                        </span>
                      )}
                      <div
                        className={`text-[15px] leading-relaxed px-3.5 py-2.5 rounded-2xl rounded-tr-xs shadow-xs max-w-[78%] ${
                          isCorrect
                            ? 'bg-[#95EC69] text-[#111]'
                            : selectedOption.score >= 5
                              ? 'bg-[#FEF3C7] text-[#78350F]'
                              : 'bg-[#FECACA] text-[#7F1D1D]'
                        }`}
                      >
                        {selectedOption.text}
                      </div>
                      <div className="w-9 h-9 rounded-lg bg-[#18221D] text-[#07C160] text-sm font-bold flex items-center justify-center shrink-0 self-start">
                        我
                      </div>
                    </div>

                    {showReaction && activeEffect === 'red_bang' && (
                      <div className="flex justify-center">
                        <span className="bg-[#D4D4D4]/90 text-[#404040] text-[11px] px-3 py-1 rounded-md">
                          消息已发出，但被对方拒收了。
                        </span>
                      </div>
                    )}
                    {showReaction && activeEffect === 'recalled' && (
                      <div className="flex justify-center">
                        <span className="bg-[#D4D4D4]/90 text-[#525252] text-[11px] px-3 py-1 rounded-md">
                          “{currentQuestion.speakerName}”撤回了一条消息
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* 对方正在输入动画 */}
                {typingReaction && (
                  <div className="flex items-start gap-2.5 animate-bubble">
                    <div
                      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${avatarMeta.bg} text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      {avatarMeta.char}
                    </div>
                    <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-xs shadow-xs flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A8A29E] typing-dot-1" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A8A29E] typing-dot-2" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A8A29E] typing-dot-3" />
                    </div>
                  </div>
                )}

                {/* 对方真实反应气泡 */}
                {showReaction && selectedOption && (
                  isSystemStyleReaction ? (
                    <div className="flex justify-center animate-bubble">
                      <div className="bg-[#D4D4D4] text-[#404040] text-xs px-3 py-1.5 rounded-lg text-center max-w-[92%]">
                        {reactionText}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 animate-bubble">
                      <div
                        className={`w-9 h-9 rounded-lg bg-gradient-to-br ${avatarMeta.bg} text-white text-sm font-bold flex items-center justify-center shrink-0 shadow-xs`}
                      >
                        {avatarMeta.char}
                      </div>
                      <div className="space-y-1 max-w-[82%]">
                        <div
                          className={`text-[15px] leading-relaxed px-3.5 py-2.5 rounded-2xl rounded-tl-xs shadow-xs ${
                            isCorrect
                              ? 'bg-white text-[#191919] ring-1 ring-[#07C160]/40'
                              : 'bg-white text-[#525252]'
                          }`}
                        >
                          {reactionText}
                        </div>
                        <span
                          className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isCorrect
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : selectedOption.score >= 5
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {isCorrect
                            ? isBossMode
                              ? '⚔️ 高情商暴击！Boss 气势 -1'
                              : '🔥 气氛 +14° · 稳稳拿捏'
                            : selectedOption.score >= 5
                              ? '🙂 气氛 +2° · 险过及格线'
                              : shieldBlockedHit
                                ? '🛡️ 免死金牌生效 · 未扣电量'
                                : '💥 气氛 -20° · 社交电量 -1'}
                        </span>
                      </div>
                    </div>
                  )
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="hidden lg:flex items-center justify-between pt-3 border-t border-[#DCDCDC]/80 text-[11px] text-[#78716C]">
                <span>
                  {isAnswered ? '👆 查看对方真实反应，右侧复盘拆解' : '👉 可先用右侧道具排雷/读心，再出手'}
                </span>
                <span>{currentQuestion.id}</span>
              </div>
            </div>
          </section>

          {/* 右栏：战术道具栏 + 4 选 1 卡片 + 深度拆解 */}
          <section className="lg:col-span-7 space-y-4">
            {/* 选前：三大实战游戏道具栏 */}
            {!isAnswered ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <h3 className="text-sm font-bold text-[#18221D] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#059669]" />
                    选择你的回复（或发动急救道具）
                  </h3>
                  <span className="text-[11px] text-[#78716C]">
                    连对 3 题自动回 1 格电量 · 踩雷 &lt;5 分扣血
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleEliminate}
                    disabled={
                      eliminatedTexts.length >= 2 ||
                      (game.items.eliminate <= 0 && game.coins < ITEM_PRICES.eliminate)
                    }
                    className="rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#07C160] disabled:opacity-45 px-2.5 py-2 text-left transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#18221D]">
                      <span className="inline-flex items-center gap-1">
                        <Scissors className="w-3.5 h-3.5 text-[#EA580C]" />
                        排雷卡
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#F6F3EC] text-[#57534E] tabular-nums">
                        {game.items.eliminate > 0
                          ? `×${game.items.eliminate}`
                          : `${ITEM_PRICES.eliminate}币`}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#78716C] mt-0.5 truncate">划掉 1 个社死错项</p>
                  </button>

                  <button
                    type="button"
                    onClick={handleMindRead}
                    disabled={
                      mindReadActive ||
                      (game.items.mindRead <= 0 && game.coins < ITEM_PRICES.mindRead)
                    }
                    className="rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#6366F1] disabled:opacity-45 px-2.5 py-2 text-left transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#18221D]">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-[#6366F1]" />
                        读心术
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#F6F3EC] text-[#57534E] tabular-nums">
                        {mindReadActive
                          ? '已透视'
                          : game.items.mindRead > 0
                            ? `×${game.items.mindRead}`
                            : `${ITEM_PRICES.mindRead}币`}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#78716C] mt-0.5 truncate">偷看对方潜台词</p>
                  </button>

                  <button
                    type="button"
                    onClick={handleShield}
                    disabled={
                      shieldActive ||
                      (game.items.shield <= 0 && game.coins < ITEM_PRICES.shield)
                    }
                    className="rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#2563EB] disabled:opacity-45 px-2.5 py-2 text-left transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#18221D]">
                      <span className="inline-flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5 text-[#2563EB]" />
                        免死牌
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#F6F3EC] text-[#57534E] tabular-nums">
                        {shieldActive
                          ? '生效中'
                          : game.items.shield > 0
                            ? `×${game.items.shield}`
                            : `${ITEM_PRICES.shield}币`}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#78716C] mt-0.5 truncate">答错不掉血不断连</p>
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl p-4 border flex items-center justify-between gap-3 animate-bubble ${
                  isCorrect
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                    : selectedOption.score >= 5
                      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-[#059669] shrink-0" />
                  ) : selectedOption.score >= 5 ? (
                    <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0" />
                  ) : (
                    <XCircle className="w-6 h-6 text-[#DC2626] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-base">
                      {isCorrect
                        ? combo >= 3
                          ? `🔥 ${combo} 连暴击！全场气氛直接拿下`
                          : '漂亮！高情商精准反杀'
                        : selectedOption.score >= 5
                          ? '安全过关，但离惊艳还差半步'
                          : `🚨 社死警报：触发【${selectedOption.type}】`}
                    </p>
                    <p className="text-xs opacity-85 mt-0.5">
                      标签：{selectedOption.type} · 得分 {selectedOption.score}/10
                      {!isCorrect ? '（已自动收录错题复仇本）' : ''}
                    </p>
                  </div>
                </div>
                <div className="text-2xl font-extrabold tabular-nums shrink-0">
                  {selectedOption.score}
                  <span className="text-xs font-medium opacity-70 ml-0.5">分</span>
                </div>
              </div>
            )}

            {/* 4 个回复选项卡片 */}
            <div className="space-y-2.5">
              {shuffledOptions.map((option, idx) => {
                const isSelected = selectedText === option.text
                const isBest = option.text === bestOption.text
                const isEliminated = eliminatedTexts.includes(option.text) && !isAnswered
                const isSaved = savedMemeTexts.has(option.text)
                const optionLetter = ['A', 'B', 'C', 'D'][idx]

                let cardStyle =
                  'bg-[#FFFDF9] border-[#E7E1D6] hover:border-[#07C160] hover:bg-[#FAFBF9]'
                if (isEliminated) {
                  cardStyle = 'bg-[#F5F0E6]/60 border-dashed border-[#D6CFC2] opacity-45'
                } else if (isAnswered) {
                  if (isBest) {
                    cardStyle = 'bg-[#ECFDF5] border-[#07C160] ring-1 ring-[#07C160]/30'
                  } else if (isSelected && !isBest) {
                    cardStyle =
                      option.score >= 5
                        ? 'bg-[#FFFBEB] border-[#F59E0B] ring-1 ring-[#F59E0B]/25'
                        : 'bg-[#FEF2F2] border-[#EF4444] ring-1 ring-[#EF4444]/25'
                  } else {
                    cardStyle = 'bg-[#FFFDF9]/80 border-[#E7E1D6] opacity-90'
                  }
                }

                return (
                  <div
                    key={option.text}
                    onClick={() => handleSelect(option)}
                    role="button"
                    tabIndex={isAnswered || isEliminated ? -1 : 0}
                    onKeyDown={(e) => {
                      if (!isAnswered && !isEliminated && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        handleSelect(option)
                      }
                    }}
                    className={`rounded-2xl border p-4 transition-all ${cardStyle} ${
                      isAnswered || isEliminated
                        ? 'cursor-default'
                        : 'cursor-pointer active:scale-[0.99]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isAnswered && isBest
                            ? 'bg-[#07C160] text-white'
                            : isAnswered && isSelected && !isBest
                              ? option.score >= 5
                                ? 'bg-[#F59E0B] text-white'
                                : 'bg-[#EF4444] text-white'
                              : 'bg-[#F1ECE2] text-[#57534E]'
                        }`}
                      >
                        {optionLetter}
                      </span>

                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-[15px] leading-relaxed font-medium ${
                            isEliminated ? 'line-through text-[#A8A29E]' : 'text-[#18221D]'
                          }`}
                        >
                          {option.text}
                        </p>
                        {isEliminated && (
                          <span className="inline-block text-[10px] font-bold text-[#EA580C] mt-1">
                            ✂️ 排雷卡已标记：社死雷区，请跳过
                          </span>
                        )}

                        {isAnswered && (
                          <div className="mt-3 pt-2.5 border-t border-black/6 space-y-2 animate-bubble">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                    option.score >= 8
                                      ? 'bg-[#07C160] text-white'
                                      : option.score >= 5
                                        ? 'bg-[#FEF3C7] text-[#B45309]'
                                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                                  }`}
                                >
                                  {option.score} 分
                                </span>
                                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-black/5 text-[#44403C]">
                                  {option.type}
                                </span>
                                {isBest && (
                                  <span className="text-xs font-semibold text-[#059669]">
                                    ★ 最佳解法
                                  </span>
                                )}
                                {isSelected && (
                                  <span className="text-xs font-medium text-[#57534E]">
                                    · 你的选择
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                {isBest && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      const url = generateMemeCardDataUrl({
                                        text: option.text,
                                        scene: `${currentQuestion.domain} · ${currentQuestion.scene}`,
                                        tags: currentQuestion.tags,
                                        note: option.comment,
                                        speakerName: currentQuestion.speakerName,
                                        herMessage: currentQuestion.herMessage,
                                      })
                                      setQuotePoster({
                                        url,
                                        copy: `【高情商抄作业 · ${currentQuestion.scene}】\n对方说：“${currentQuestion.herMessage}”\n神回复：“${option.text}”\n—— 来自「接梗练习室」`,
                                      })
                                    }}
                                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] hover:bg-[#D1FAE5] transition-colors cursor-pointer"
                                  >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    生成金句图
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    onToggleMeme(currentQuestion, option)
                                  }}
                                  className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                    isSaved
                                      ? 'bg-[#18221D] text-[#A7F3D0]'
                                      : 'bg-white border border-[#E2DACB] text-[#57534E] hover:bg-[#F6F3EC]'
                                  }`}
                                >
                                  {isSaved ? (
                                    <>
                                      <BookmarkCheck className="w-3.5 h-3.5" />
                                      已存梗库
                                    </>
                                  ) : (
                                    <>
                                      <Bookmark className="w-3.5 h-3.5" />
                                      收藏到梗库
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                            <p className="text-xs sm:text-[13px] text-[#57534E] leading-relaxed">
                              {option.comment}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* 底层拆解 + i人心法 + 下一回合 */}
            {isAnswered && (
              <div className="space-y-3.5 animate-bubble pt-1">
                <div className="rounded-2xl bg-[#18221D] text-white p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FBBF24]">
                      <Lightbulb className="w-4 h-4" />
                      底层套路拆解
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {currentQuestion.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/12 text-[#A7F3D0]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-white/90 leading-relaxed">
                    {currentQuestion.bestReason}
                  </p>

                  {currentQuestion.introvertTip && (
                    <div className="rounded-xl bg-[#07C160]/12 border border-[#07C160]/25 px-3.5 py-2.5 flex items-start gap-2">
                      <Leaf className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
                      <p className="text-xs text-[#D1FAE5] leading-relaxed">
                        <strong className="text-white">i人心法：</strong>
                        {currentQuestion.introvertTip}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pb-6">
                  <button
                    type="button"
                    onClick={() => onAddToWrongBook(currentQuestion.id)}
                    disabled={isInWrongBook}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl text-sm font-medium border transition-colors ${
                      isInWrongBook
                        ? 'bg-[#FFF7ED] border-[#FED7AA] text-[#C2410C] cursor-default'
                        : 'bg-[#FFFDF9] border-[#E7E1D6] text-[#57534E] hover:bg-[#F1ECE2] cursor-pointer'
                    }`}
                  >
                    <Flame className="w-4 h-4" />
                    {isInWrongBook ? '已在错题本' : '加入错题本'}
                  </button>

                  <button
                    type="button"
                    onClick={handleNextOrCheckHp}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] text-[#0D1A12] font-bold text-sm shadow-sm transition-colors cursor-pointer"
                  >
                    {hp <= 0 && !noEarlyKickout
                      ? '电量耗尽 · 进入急救选择'
                      : session.currentIndex + 1 >= session.queue.length
                        ? isPkMode
                          ? '⚔️ 揭晓同题 PK 胜负裁决 →'
                          : isDailyGlobal
                            ? '📅 生成今日考卷接龙 & 战报海报 →'
                            : isPersonaExam
                              ? '🧪 生成我的 5 维社交人格海报 →'
                              : '领取奖励 & 查看结局战报 →'
                        : isBossMode
                          ? `进入第 ${session.currentIndex + 2} 回合`
                          : '下一题'}
                    {(hp > 0 || noEarlyKickout) && session.currentIndex + 1 < session.queue.length && (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* 电量归零急救复活弹窗 */}
      {showReviveModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-6 text-center space-y-5 shadow-xl animate-combo">
            <div className="w-16 h-16 rounded-2xl bg-[#FEF2F2] text-4xl flex items-center justify-center mx-auto">
              🫠
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-[#18221D]">
                社交电量彻底耗尽！
              </h3>
              <p className="text-xs sm:text-sm text-[#78716C] mt-1.5 leading-relaxed">
                刚才连吃几次社死暴击，脚趾已经抠出三室一厅……要喝杯冰美式满血续命继续打完吗？
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleRevive}
                disabled={game.coins < ITEM_PRICES.revive}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] disabled:opacity-45 text-[#0D1A12] font-bold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Coffee className="w-4 h-4" />
                喝杯冰美式满血复活（{ITEM_PRICES.revive} 金币 · 余额 {game.coins}）
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReviveModal(false)
                  setForcedEnd(true)
                }}
                className="w-full py-3 rounded-2xl bg-[#F1ECE2] hover:bg-[#E7E1D6] text-[#57534E] font-semibold text-xs transition-colors cursor-pointer"
              >
                先体面撤退，查看本轮诊断战报
              </button>
            </div>
          </div>
        </div>
      )}
      <PosterModal
        open={quotePoster !== null}
        title="高情商神回复金句卡"
        imageDataUrl={quotePoster?.url ?? null}
        fileName={`接梗练习室-神回复-${currentQuestion.id}.png`}
        shareCopyText={quotePoster?.copy}
        onClose={() => setQuotePoster(null)}
      />
    </div>
  )
}
