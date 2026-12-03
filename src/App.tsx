import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { ScenesPage } from './pages/ScenesPage'
import { PracticePage } from './pages/PracticePage'
import { MemesPage } from './pages/MemesPage'
import { ProfilePage } from './pages/ProfilePage'
import {
  AppState,
  BossQuest,
  HumorTag,
  PersonaPreference,
  PkChallengePayload,
  PracticeSession,
  Question,
  QuestionOption,
  SessionTurnLog,
  SocialDomain,
  TabKey,
  UserSettings,
} from './types'
import {
  createDefaultState,
  getTodayString,
  loadAppState,
  saveAppState,
} from './store/storage'
import {
  buildDailyQueue,
  filterByPersona,
  getStreakDays,
  getTodayStats,
  shuffleArray,
} from './utils/logic'
import { evaluateNewBadges, ITEM_PRICES } from './utils/gamification'
import { buildPersonaExamQueue, diagnoseSocialPersona } from './utils/personaExam'
import {
  buildDailyGlobalExamQueue,
  buildWordleSquares,
  clearPkQueryFromUrl,
  parsePkChallengeFromUrl,
} from './utils/challenge'

export const App: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [state, setState] = useState<AppState>(() => loadAppState())
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [session, setSession] = useState<PracticeSession | null>(null)
  const [incomingPk, setIncomingPk] = useState<PkChallengePayload | null>(() =>
    parsePkChallengeFromUrl()
  )

  useEffect(() => {
    let active = true
    fetch(`${import.meta.env.BASE_URL}data/questions.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<Question[]>
      })
      .then((data) => {
        if (!active) return
        const loaded = Array.isArray(data) ? data : []
        setQuestions(loaded)
        setLoading(false)
        // 支持直接通过 ?daily=YYYY-MM-DD 链接进入今日统一考卷
        const dailyParam = new URLSearchParams(window.location.search).get('daily')
        if (dailyParam && !parsePkChallengeFromUrl() && loaded.length > 0) {
          const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(dailyParam)
            ? dailyParam
            : getTodayString()
          const qQueue = buildDailyGlobalExamQueue(loaded, targetDate)
          if (qQueue.length > 0) {
            setSession({
              mode: 'daily_global',
              title: `${targetDate.slice(5)} 今日全网统一考卷`,
              subtitle: '全网同套 5 道反剧透题 · 答完出 🟩🟨🟥 群接龙',
              queue: qQueue,
              currentIndex: 0,
              dailyChallengeDate: targetDate,
            })
            clearPkQueryFromUrl()
          }
        }
      })
      .catch((err) => {
        if (!active) return
        setLoadError(err instanceof Error ? err.message : '题库加载失败')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    saveAppState(state)
  }, [state])

  const todayStats = useMemo(() => getTodayStats(state), [state])
  const streakDays = useMemo(() => getStreakDays(state.checkedInDates), [state.checkedInDates])
  const wrongBookIds = useMemo(() => new Set(Object.keys(state.wrongBook)), [state.wrongBook])
  const savedMemeTexts = useMemo(() => new Set(state.memes.map((m) => m.text)), [state.memes])

  // 启动各类练习与副本模式
  const startDailyPractice = () => {
    if (questions.length === 0) return
    const queue = buildDailyQueue(questions, state)
    const prefLabel =
      state.settings.personaPreference === 'introvert'
        ? '今日排位 · i人低耗能'
        : state.settings.personaPreference === 'extrovert'
          ? '今日排位 · e人玩梗王'
          : '今日高情商排位'
    setSession({
      mode: 'daily',
      title: prefLabel,
      subtitle: '智能匹配薄弱场景与个人风格',
      queue,
      currentIndex: 0,
    })
  }

  const startDailyGlobalExam = () => {
    if (questions.length === 0) return
    const today = getTodayString()
    const queue = buildDailyGlobalExamQueue(questions, today)
    setSession({
      mode: 'daily_global',
      title: `${today.slice(5)} 今日全网统一考卷`,
      subtitle: '全网同套 5 道反剧透等长题 · 答完出 🟩🟨🟥 群接龙',
      queue,
      currentIndex: 0,
      dailyChallengeDate: today,
    })
  }

  const startPkChallenge = (pk: PkChallengePayload) => {
    if (questions.length === 0) return
    const qMap = new Map(questions.map((q) => [q.id, q]))
    const matched = pk.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is Question => Boolean(q))
    const queue = matched.length > 0 ? matched : buildPersonaExamQueue(questions)
    setIncomingPk(null)
    clearPkQueryFromUrl()
    setSession({
      mode: 'pk_challenge',
      title: `⚔️ 迎战「${pk.challengerName}」同题 PK`,
      subtitle: `对手战绩 ${pk.challengerScore}/10 · ${pk.challengerEmoji} ${pk.challengerPersona}`,
      queue,
      currentIndex: 0,
      pkChallenge: pk,
    })
  }

  const startPersonaExam = () => {
    if (questions.length === 0) return
    const queue = buildPersonaExamQueue(questions)
    setSession({
      mode: 'persona_exam',
      title: '5 题社交人格极速体检',
      subtitle: '横跨 5 大高压现实场景，测完立出 5 维雷达与高清海报',
      queue,
      currentIndex: 0,
    })
  }

  const startRandomOne = () => {
    if (questions.length === 0) return
    const pool = filterByPersona(questions, state.settings.personaPreference)
    const source = pool.length > 0 ? pool : questions
    const picked = source[Math.floor(Math.random() * source.length)]
    setSession({
      mode: 'random',
      title: '单题随机热身',
      subtitle: `${picked.domain} · ${picked.scene}`,
      queue: [picked],
      currentIndex: 0,
    })
  }

  const startAllRandom = () => {
    if (questions.length === 0) return
    const pool = filterByPersona(questions, state.settings.personaPreference)
    const source = pool.length >= state.settings.dailyGoal ? pool : questions
    const queue = shuffleArray(source).slice(0, state.settings.dailyGoal)
    setSession({
      mode: 'random',
      title: '全场景随机实战',
      subtitle: `${queue.length} 题混合挑战`,
      queue,
      currentIndex: 0,
    })
  }

  const startDomainPractice = (domain: SocialDomain) => {
    const matched = shuffleArray(questions.filter((q) => q.domain === domain))
    if (matched.length === 0) return
    const count = Math.min(8, matched.length)
    setSession({
      mode: 'domain',
      title: `${domain}专场`,
      subtitle: `精选 ${count} 道实战对话`,
      queue: matched.slice(0, count),
      currentIndex: 0,
    })
  }

  const startBossQuest = (quest: BossQuest) => {
    setSession({
      mode: 'boss',
      title: quest.title,
      subtitle: quest.bossName,
      queue: [...quest.rounds],
      currentIndex: 0,
      bossQuest: quest,
    })
  }

  const startScenePractice = (scene: string) => {
    const matched = shuffleArray(questions.filter((q) => q.scene === scene))
    if (matched.length === 0) return
    setSession({
      mode: 'scene',
      title: `专项 · ${scene}`,
      subtitle: `${matched[0].domain} · ${matched[0].stage}`,
      queue: matched,
      currentIndex: 0,
    })
  }

  const startWrongBookPractice = () => {
    const ids = Object.keys(state.wrongBook)
    const matched = shuffleArray(questions.filter((q) => ids.includes(q.id)))
    if (matched.length === 0) return
    setSession({
      mode: 'wrong',
      title: '错题复仇模式',
      subtitle: '连续答对 2 次自动移出错题本',
      queue: matched,
      currentIndex: 0,
    })
  }

  const startSessionWrongRevenge = (wrongQuestions: Question[]) => {
    if (wrongQuestions.length === 0) return
    setSession({
      mode: 'wrong',
      title: '本轮社死题复仇',
      subtitle: '当场雪耻，连续答对 2 次移出错题本',
      queue: shuffleArray(wrongQuestions),
      currentIndex: 0,
    })
  }

  // 消耗道具（优先扣背包库存，库存为 0 时支持直接扣金币即时购买使用）
  const handleUseItem = (item: 'eliminate' | 'mindRead' | 'shield'): boolean => {
    const owned = state.game.items[item]
    const price = ITEM_PRICES[item]
    if (owned <= 0 && state.game.coins < price) return false

    setState((prev) => {
      if (prev.game.items[item] > 0) {
        return {
          ...prev,
          game: {
            ...prev.game,
            items: { ...prev.game.items, [item]: prev.game.items[item] - 1 },
          },
        }
      }
      if (prev.game.coins >= price) {
        return {
          ...prev,
          game: {
            ...prev.game,
            coins: prev.game.coins - price,
          },
        }
      }
      return prev
    })
    return true
  }

  const handleBuyItem = (item: 'eliminate' | 'mindRead' | 'shield') => {
    const price = ITEM_PRICES[item]
    setState((prev) => {
      if (prev.game.coins < price) return prev
      return {
        ...prev,
        game: {
          ...prev.game,
          coins: prev.game.coins - price,
          items: { ...prev.game.items, [item]: prev.game.items[item] + 1 },
        },
      }
    })
  }

  const handleSpendCoinsForRevive = (): boolean => {
    if (state.game.coins < ITEM_PRICES.revive) return false
    setState((prev) => {
      if (prev.game.coins < ITEM_PRICES.revive) return prev
      return {
        ...prev,
        game: { ...prev.game, coins: prev.game.coins - ITEM_PRICES.revive },
      }
    })
    return true
  }

  // 提交单题作答：更新记录、XP、金币、连击、打卡与错题本
  const handleAnswer = (
    question: Question,
    option: QuestionOption,
    meta: { xpEarned: number; coinsEarned: number; nextCombo: number }
  ) => {
    const isCorrect = option.score >= 8
    const today = getTodayString()
    const isWrongMode = session?.mode === 'wrong'

    setState((prev) => {
      const nextRecords = [
        ...prev.records,
        {
          id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          questionId: question.id,
          domain: question.domain,
          stage: question.stage,
          scene: question.scene,
          tags: question.tags,
          selectedText: option.text,
          selectedType: option.type,
          score: option.score,
          isCorrect,
          date: today,
          timestamp: Date.now(),
        },
      ]

      const nextWrongBook = { ...prev.wrongBook }
      if (!isCorrect) {
        nextWrongBook[question.id] = {
          questionId: question.id,
          addedAt: nextWrongBook[question.id]?.addedAt ?? Date.now(),
          correctStreak: 0,
        }
      } else if (isWrongMode && nextWrongBook[question.id]) {
        const nextStreak = nextWrongBook[question.id].correctStreak + 1
        if (nextStreak >= 2) {
          delete nextWrongBook[question.id]
        } else {
          nextWrongBook[question.id] = {
            ...nextWrongBook[question.id],
            correctStreak: nextStreak,
          }
        }
      }

      const todayCount = nextRecords.filter((r) => r.date === today).length
      const nextCheckedIn =
        todayCount >= prev.settings.dailyGoal && !prev.checkedInDates.includes(today)
          ? [...prev.checkedInDates, today].sort()
          : prev.checkedInDates

      return {
        ...prev,
        records: nextRecords,
        wrongBook: nextWrongBook,
        checkedInDates: nextCheckedIn,
        game: {
          ...prev.game,
          xp: prev.game.xp + meta.xpEarned,
          coins: prev.game.coins + meta.coinsEarned,
          bestCombo: Math.max(prev.game.bestCombo, meta.nextCombo),
        },
      }
    })
  }

  // 一局结束：发放 Boss/模式通关大奖、计算新勋章、新结局图鉴与每日统一卷战绩
  const handleCompleteSession = useCallback(
    (summary: {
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
    }): { newBadges: string[]; newEndings: string[] } => {
      const newBadges = evaluateNewBadges(state, {
        sessionCombo: summary.maxCombo,
        sessionPerfect: summary.perfectRun,
        clearedBossBadgeId: summary.bossBadgeId,
        completedPersonaExam: summary.completedPersonaExam,
      })

      const ownedEndings = new Set(state.game.unlockedEndings)
      const newEndings = summary.endingIds.filter((id) => !ownedEndings.has(id))

      setState((prev) => {
        const nextBadges = Array.from(new Set([...prev.game.unlockedBadges, ...newBadges]))
        const nextCleared = summary.bossQuestId
          ? Array.from(new Set([...prev.game.clearedBossIds, summary.bossQuestId]))
          : prev.game.clearedBossIds
        const nextEndings = Array.from(
          new Set([...prev.game.unlockedEndings, ...summary.endingIds])
        )

        let nextDailyHistory = prev.dailyChallengeHistory
        if (summary.dailyChallengeDate && summary.logs.length > 0) {
          const avgScore =
            Math.round(
              (summary.logs.reduce((s, l) => s + l.selectedOption.score, 0) / summary.logs.length) *
                10
            ) / 10
          const persona = diagnoseSocialPersona(summary.logs, prev.settings.personaPreference)
          nextDailyHistory = {
            ...prev.dailyChallengeHistory,
            [summary.dailyChallengeDate]: {
              date: summary.dailyChallengeDate,
              avgScore,
              correctCount: summary.logs.filter((l) => l.isCorrect).length,
              totalCount: summary.logs.length,
              squares: buildWordleSquares(summary.logs),
              personaTitle: persona.title,
              personaEmoji: persona.emoji,
              completedAt: Date.now(),
            },
          }
        }

        return {
          ...prev,
          dailyChallengeHistory: nextDailyHistory,
          game: {
            ...prev.game,
            xp: prev.game.xp + (summary.bonusXp ?? 0),
            coins: prev.game.coins + (summary.bonusCoins ?? 0),
            bestCombo: Math.max(prev.game.bestCombo, summary.maxCombo),
            unlockedBadges: nextBadges,
            clearedBossIds: nextCleared,
            unlockedEndings: nextEndings,
          },
        }
      })

      return { newBadges, newEndings }
    },
    [state]
  )

  const handleToggleMeme = (question: Question, option: QuestionOption) => {
    setState((prev) => {
      const exists = prev.memes.find((m) => m.text === option.text)
      if (exists) {
        return {
          ...prev,
          memes: prev.memes.filter((m) => m.text !== option.text),
        }
      }
      const nextMemes = [
        {
          id: `meme_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: option.text,
          scene: `${question.domain} · ${question.scene}`,
          stage: question.stage,
          tags: question.tags,
          note: `${option.type}（${option.score}分）：${option.comment}`,
          sourceQuestionId: question.id,
          createdAt: Date.now(),
          isManual: false,
        },
        ...prev.memes,
      ]
      const unlockMemeHunter =
        nextMemes.length >= 5 && !prev.game.unlockedBadges.includes('meme_hunter')
      return {
        ...prev,
        memes: nextMemes,
        game: unlockMemeHunter
          ? { ...prev.game, unlockedBadges: [...prev.game.unlockedBadges, 'meme_hunter'] }
          : prev.game,
      }
    })
  }

  const handleAddToWrongBook = (questionId: string) => {
    setState((prev) => {
      if (prev.wrongBook[questionId]) return prev
      return {
        ...prev,
        wrongBook: {
          ...prev.wrongBook,
          [questionId]: {
            questionId,
            addedAt: Date.now(),
            correctStreak: 0,
          },
        },
      }
    })
  }

  const handleAddManualMeme = (payload: { text: string; scene: string; tags: HumorTag[] }) => {
    setState((prev) => {
      const nextMemes = [
        {
          id: `meme_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          text: payload.text,
          scene: payload.scene,
          tags: payload.tags,
          createdAt: Date.now(),
          isManual: true,
        },
        ...prev.memes,
      ]
      const unlockMemeHunter =
        nextMemes.length >= 5 && !prev.game.unlockedBadges.includes('meme_hunter')
      return {
        ...prev,
        memes: nextMemes,
        game: unlockMemeHunter
          ? { ...prev.game, unlockedBadges: [...prev.game.unlockedBadges, 'meme_hunter'] }
          : prev.game,
      }
    })
  }

  const handleDeleteMeme = (id: string) => {
    setState((prev) => ({
      ...prev,
      memes: prev.memes.filter((m) => m.id !== id),
    }))
  }

  const handleUpdateSettings = (next: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next },
    }))
  }

  const handleChangePersona = (pref: PersonaPreference) => {
    handleUpdateSettings({ personaPreference: pref })
  }

  const handleUpdateNickname = (nickname: string) => {
    setState((prev) => ({ ...prev, nickname: nickname.slice(0, 12) }))
  }

  const handleRestartSession = () => {
    if (!session) return
    if (session.mode === 'boss' && session.bossQuest) startBossQuest(session.bossQuest)
    else if (session.mode === 'daily_global') startPersonaExam()
    else if (session.mode === 'pk_challenge') startPersonaExam()
    else if (session.mode === 'persona_exam') startPersonaExam()
    else if (session.mode === 'daily') startDailyPractice()
    else if (session.mode === 'domain') {
      const domain = session.queue[0]?.domain
      if (domain) startDomainPractice(domain)
    } else if (session.mode === 'scene') {
      const sceneName = session.queue[0]?.scene
      if (sceneName) startScenePractice(sceneName)
    } else if (session.mode === 'wrong') startWrongBookPractice()
    else startAllRandom()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center text-sm text-[#78716C]">
        正在加载接梗练习室闯关题库...
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F6F3EC] flex items-center justify-center p-4">
        <div className="rounded-2xl bg-[#FFFDF9] border border-[#FECACA] p-6 max-w-sm text-center space-y-2">
          <p className="font-bold text-[#991B1B]">题库加载失败</p>
          <p className="text-xs text-[#78716C]">{loadError}</p>
        </div>
      </div>
    )
  }

  if (session) {
    return (
      <PracticePage
        session={session}
        game={state.game}
        personaPreference={state.settings.personaPreference}
        timedMode={state.settings.timedMode}
        soundEnabled={state.settings.soundEnabled}
        wrongBookIds={wrongBookIds}
        savedMemeTexts={savedMemeTexts}
        onToggleTimedMode={() =>
          handleUpdateSettings({ timedMode: !state.settings.timedMode })
        }
        onToggleSound={() =>
          handleUpdateSettings({ soundEnabled: !state.settings.soundEnabled })
        }
        onUseItem={handleUseItem}
        onSpendCoinsForRevive={handleSpendCoinsForRevive}
        onAnswer={handleAnswer}
        onCompleteSession={handleCompleteSession}
        nickname={state.nickname}
        onToggleMeme={handleToggleMeme}
        onAddToWrongBook={handleAddToWrongBook}
        onRetrySessionWrong={startSessionWrongRevenge}
        onNext={() =>
          setSession((prev) =>
            prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : null
          )
        }
        onExit={() => setSession(null)}
        onRestart={handleRestartSession}
      />
    )
  }

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      streakDays={streakDays}
      todayCount={todayStats.answeredCount}
      dailyGoal={todayStats.goal}
      wrongCount={Object.keys(state.wrongBook).length}
      memeCount={state.memes.length}
      totalQuestions={questions.length}
      game={state.game}
    >
      {activeTab === 'home' && (
        <HomePage
          questions={questions}
          state={state}
          incomingPk={incomingPk}
          onAcceptPk={startPkChallenge}
          onDismissPk={() => {
            setIncomingPk(null)
            clearPkQueryFromUrl()
          }}
          onStartDailyGlobal={startDailyGlobalExam}
          onStartDaily={startDailyPractice}
          onStartPersonaExam={startPersonaExam}
          onStartRandomOne={startRandomOne}
          onStartWrongBook={startWrongBookPractice}
          onStartDomain={startDomainPractice}
          onStartBoss={startBossQuest}
          onStartScene={startScenePractice}
          onChangePersona={handleChangePersona}
          onGoScenes={() => setActiveTab('scenes')}
          onGoMemes={() => setActiveTab('memes')}
          onGoProfile={() => setActiveTab('profile')}
        />
      )}

      {activeTab === 'scenes' && (
        <ScenesPage
          questions={questions}
          state={state}
          onStartScene={startScenePractice}
          onStartDomain={startDomainPractice}
          onStartBoss={startBossQuest}
          onStartAllRandom={startAllRandom}
        />
      )}

      {activeTab === 'memes' && (
        <MemesPage
          memes={state.memes}
          onAddManualMeme={handleAddManualMeme}
          onDeleteMeme={handleDeleteMeme}
        />
      )}

      {activeTab === 'profile' && (
        <ProfilePage
          questions={questions}
          state={state}
          onStartWrongBook={startWrongBookPractice}
          onBuyItem={handleBuyItem}
          onUpdateNickname={handleUpdateNickname}
          onUpdateSettings={handleUpdateSettings}
          onImportState={(next) => setState(next)}
          onResetAll={() => setState(createDefaultState())}
        />
      )}
    </Layout>
  )
}
export default App
