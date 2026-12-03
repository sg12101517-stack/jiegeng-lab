import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Award,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  Coins,
  Copy,
  Crown,
  Flame,
  Home,
  Image as ImageIcon,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react'
import {
  BossQuest,
  EndingDef,
  GameProfile,
  PersonaPreference,
  PkChallengePayload,
  Question,
  QuestionOption,
  SessionTurnLog,
} from '../types'
import { buildSessionDiagnosis } from '../utils/logic'
import { BADGE_DEFS, getLevelInfo } from '../utils/gamification'
import { diagnoseSocialPersona } from '../utils/personaExam'
import {
  buildDailyRelayText,
  buildPkChallengeUrl,
  buildWordleSquares,
} from '../utils/challenge'
import {
  generateEndingPosterDataUrl,
  generateMemeCardDataUrl,
  generateReportPosterDataUrl,
} from '../utils/posterGenerator'
import { ConfettiBurst } from './ConfettiBurst'
import { RadarChart } from './RadarChart'
import { PosterModal } from './PosterModal'
import { gameSfx } from '../utils/sound'

interface SessionSummaryCardProps {
  sessionTitle: string
  nickname: string
  isPersonaExam?: boolean
  dailyChallengeDate?: string
  pkChallenge?: PkChallengePayload
  primaryEnding?: EndingDef | null
  newlyUnlockedEndings?: string[]
  logs: SessionTurnLog[]
  bossQuest?: BossQuest
  bossVictory?: boolean
  hpRemaining: number
  game: GameProfile
  sessionXpTotal: number
  sessionCoinsTotal: number
  newlyUnlockedBadges: string[]
  leveledUpFrom: number | null
  soundEnabled: boolean
  personaPreference: PersonaPreference
  savedMemeTexts: Set<string>
  onToggleMeme: (question: Question, option: QuestionOption) => void
  onRetrySessionWrong: (wrongQuestions: Question[]) => void
  onRestart: () => void
  onExit: () => void
}

async function copyTextSafe(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}

export const SessionSummaryCard: React.FC<SessionSummaryCardProps> = ({
  sessionTitle,
  nickname,
  isPersonaExam = false,
  dailyChallengeDate,
  pkChallenge,
  primaryEnding = null,
  newlyUnlockedEndings = [],
  logs,
  bossQuest,
  bossVictory,
  hpRemaining,
  game,
  sessionXpTotal,
  sessionCoinsTotal,
  newlyUnlockedBadges,
  leveledUpFrom,
  soundEnabled,
  personaPreference,
  savedMemeTexts,
  onToggleMeme,
  onRetrySessionWrong,
  onRestart,
  onExit,
}) => {
  const [copiedMode, setCopiedMode] = useState<'pk' | 'daily' | 'report' | null>(null)
  const [confettiSeed, setConfettiSeed] = useState(0)
  const [posterState, setPosterState] = useState<{
    title: string
    url: string
    fileName: string
    copyText: string
  } | null>(null)

  const diag = useMemo(
    () => buildSessionDiagnosis(logs, sessionTitle, personaPreference),
    [logs, sessionTitle, personaPreference]
  )
  const persona = useMemo(
    () => diagnoseSocialPersona(logs, personaPreference),
    [logs, personaPreference]
  )

  const wordleSquares = useMemo(() => buildWordleSquares(logs), [logs])

  // 仅取普通题库题目（q_ 开头）构造可同题挑战的 URL PK 战书链接
  const shareableQuestionIds = useMemo(
    () => logs.map((l) => l.question.id).filter((id) => id.startsWith('q_')).slice(0, 5),
    [logs]
  )

  const pkChallengeUrl = useMemo(() => {
    if (shareableQuestionIds.length === 0) return ''
    return buildPkChallengeUrl({
      challengerName: nickname || '匿名接梗王',
      challengerScore: diag.avgScore,
      challengerAccuracy: diag.accuracy,
      challengerPersona: persona.title,
      challengerEmoji: persona.emoji,
      questionIds: shareableQuestionIds,
      sourceTitle: dailyChallengeDate ? `${dailyChallengeDate.slice(5)} 统一考卷` : sessionTitle,
    })
  }, [shareableQuestionIds, nickname, diag.avgScore, diag.accuracy, persona.title, persona.emoji, dailyChallengeDate, sessionTitle])

  const pkOutcome = useMemo(() => {
    if (!pkChallenge) return null
    const diff = Math.round((diag.avgScore - pkChallenge.challengerScore) * 10) / 10
    if (diff > 0) {
      return {
        status: 'win' as const,
        headline: `🏆 你以 ${diag.avgScore} 分正面暴打了「${pkChallenge.challengerName}」的 ${pkChallenge.challengerScore} 分！`,
        sub: `净胜 +${diff} 分！快把战书反手拍回对方脸上！`,
        shortBanner: `⚔️ 正面击败 ${pkChallenge.challengerName}（${diag.avgScore} vs ${pkChallenge.challengerScore}）`,
      }
    }
    if (diff === 0) {
      return {
        status: 'draw' as const,
        headline: `🤝 旗鼓相当！你与「${pkChallenge.challengerName}」同获 ${diag.avgScore} 分！`,
        sub: `两位高情商棋逢对手，换套新题再决胜负！`,
        shortBanner: `⚔️ 与 ${pkChallenge.challengerName} 战平（${diag.avgScore} 分）`,
      }
    }
    return {
      status: 'lose' as const,
      headline: `💀 惜败「${pkChallenge.challengerName}」！你的 ${diag.avgScore} 分 vs TA 的 ${pkChallenge.challengerScore} 分`,
      sub: `只差 ${Math.abs(diff)} 分！马上复仇错题，再把新战书甩回去！`,
      shortBanner: `⚔️ 惜败 ${pkChallenge.challengerName}（${diag.avgScore} vs ${pkChallenge.challengerScore}）`,
    }
  }, [pkChallenge, diag.avgScore])

  const wrongQuestions = logs.filter((l) => !l.isCorrect).map((l) => l.question)
  const levelInfo = getLevelInfo(game.xp)
  const isGreatRun =
    bossVictory ||
    pkOutcome?.status === 'win' ||
    diag.accuracy >= 70 ||
    leveledUpFrom !== null ||
    isPersonaExam

  useEffect(() => {
    if (isGreatRun) {
      setConfettiSeed((n) => n + 1)
      gameSfx.victory(soundEnabled)
    }
  }, [isGreatRun, soundEnabled])

  const pkInviteCopy = [
    `⚔️ 【接梗练习室 · 同题 PK 战书】`,
    pkOutcome
      ? pkOutcome.headline
      : `我刚做完「${sessionTitle}」拿下均分 ${diag.avgScore}/10，解锁人格：${persona.emoji} ${persona.title}！`,
    primaryEnding ? `触发结局：${primaryEnding.emoji}《${primaryEnding.title}》` : null,
    `敢不敢点开打同一套 ${shareableQuestionIds.length} 道题，看看你能不能打赢我？`,
    `👉 ${pkChallengeUrl || 'https://sg12101517-stack.github.io/jiegeng-lab/'}`,
  ]
    .filter(Boolean)
    .join('\n')

  const dailyRelayCopy = dailyChallengeDate
    ? buildDailyRelayText({
        dateStr: dailyChallengeDate,
        logs,
        avgScore: diag.avgScore,
        personaEmoji: persona.emoji,
        personaTitle: persona.title,
        beatPercent: persona.beatPercent,
        pkUrl: pkChallengeUrl || 'https://sg12101517-stack.github.io/jiegeng-lab/',
      })
    : ''

  const triggerCopy = async (mode: 'pk' | 'daily' | 'report', text: string) => {
    await copyTextSafe(text)
    setCopiedMode(mode)
    setTimeout(() => setCopiedMode((prev) => (prev === mode ? null : prev)), 2200)
  }

  const handleOpenReportPoster = () => {
    const url = generateReportPosterDataUrl({
      sessionTitle,
      persona,
      accuracy: diag.accuracy,
      avgScore: diag.avgScore,
      maxCombo: diag.maxCombo,
      levelLabel: `Lv.${levelInfo.level} ${levelInfo.title}`,
      bestMoment: diag.bestMoment,
      isBossVictory: bossVictory,
      bossTitle: bossQuest?.title,
      pkUrl: pkChallengeUrl || undefined,
      wordleSquares: dailyChallengeDate ? wordleSquares : undefined,
      pkBannerText: pkOutcome?.shortBanner,
      ending: primaryEnding,
    })
    setPosterState({
      title: `高清二维码 PK 战报海报 · ${persona.code}`,
      url,
      fileName: `接梗练习室-${persona.code}-PK海报.png`,
      copyText: dailyChallengeDate ? dailyRelayCopy : pkInviteCopy,
    })
  }

  const handleOpenEndingPoster = () => {
    if (!primaryEnding) return
    const url = generateEndingPosterDataUrl(primaryEnding, pkChallengeUrl || undefined)
    setPosterState({
      title: `${primaryEnding.kind === 'bad' ? '社死结局单卡' : '封神结局单卡'} · ${primaryEnding.code}`,
      url,
      fileName: `接梗练习室-结局-${primaryEnding.code}.png`,
      copyText: `${primaryEnding.shareRoast}\n不服来测你会解锁什么结局 👉 ${pkChallengeUrl || 'https://sg12101517-stack.github.io/jiegeng-lab/'}`,
    })
  }

  const handleOpenBestQuotePoster = () => {
    if (!diag.bestMoment) return
    const q = diag.bestMoment.question
    const opt = diag.bestMoment.selectedOption
    const url = generateMemeCardDataUrl({
      text: opt.text,
      scene: `${q.domain} · ${q.scene}`,
      tags: q.tags,
      note: opt.comment,
      speakerName: q.speakerName,
      herMessage: q.herMessage,
    })
    setPosterState({
      title: '高光神回复金句卡（带二维码）',
      url,
      fileName: `接梗练习室-高光神回复.png`,
      copyText: `【高情商名场面 · ${q.scene}】\n${q.speakerName}：“${q.herMessage}”\n我反手一句：“${opt.text}”\n👉 ${pkChallengeUrl || 'https://sg12101517-stack.github.io/jiegeng-lab/'}`,
    })
  }

  return (
    <div className="min-h-screen bg-[#F6F3EC] py-6 px-4 sm:px-6 lg:py-10">
      <ConfettiBurst trigger={confettiSeed} count={36} />

      <div className="max-w-3xl mx-auto space-y-5">
        {/* ⚔️ 同题 PK 胜负裁决横幅 */}
        {pkOutcome && pkChallenge && (
          <section
            className={`animate-combo rounded-3xl p-5 sm:p-6 shadow-md border ${
              pkOutcome.status === 'win'
                ? 'bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#059669] text-white border-[#34D399]'
                : pkOutcome.status === 'draw'
                  ? 'bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] text-white border-[#93C5FD]'
                  : 'bg-gradient-to-r from-[#7F1D1D] to-[#B91C1C] text-white border-[#FCA5A5]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/15">
                  <Swords className="w-3.5 h-3.5" />
                  同题 5 题 PK 终局裁决
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold">{pkOutcome.headline}</h2>
                <p className="text-xs sm:text-sm text-white/85">{pkOutcome.sub}</p>
              </div>
              <div className="shrink-0 flex items-center gap-3 bg-black/20 rounded-2xl px-4 py-3 text-center">
                <div>
                  <p className="text-[10px] text-white/70">你</p>
                  <p className="text-2xl font-black tabular-nums">{diag.avgScore}</p>
                </div>
                <span className="text-xs font-extrabold text-[#FDE68A]">VS</span>
                <div>
                  <p className="text-[10px] text-white/70 truncate max-w-[68px]">
                    {pkChallenge.challengerName}
                  </p>
                  <p className="text-2xl font-black tabular-nums text-white/80">
                    {pkChallenge.challengerScore}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 🎭 爆笑社死 / 封神结局解锁大卡（最容易引发截屏发群！） */}
        {primaryEnding && (
          <section
            className={`animate-combo rounded-3xl p-5 sm:p-6 border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              primaryEnding.kind === 'bad'
                ? 'bg-[#231216] text-white border-[#EF4444]/50'
                : 'bg-[#13261E] text-white border-[#07C160]/55'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-14 h-14 rounded-2xl text-3xl flex items-center justify-center shrink-0 border ${
                  primaryEnding.kind === 'bad'
                    ? 'bg-[#EF4444]/20 border-[#FCA5A5]/35'
                    : 'bg-[#07C160]/20 border-[#6EE7B7]/35'
                }`}
              >
                {primaryEnding.emoji}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      primaryEnding.kind === 'bad'
                        ? 'bg-[#EF4444] text-white'
                        : 'bg-[#07C160] text-[#0B1A11]'
                    }`}
                  >
                    {primaryEnding.kind === 'bad' ? '💀 社死结局达成' : '👑 封神结局解锁'} ·{' '}
                    {primaryEnding.code}
                  </span>
                  {newlyUnlockedEndings.includes(primaryEnding.id) && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F59E0B] text-[#111]">
                      NEW 已收录图鉴
                    </span>
                  )}
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold">《{primaryEnding.title}》</h3>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {primaryEnding.story}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenEndingPoster}
              className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl font-extrabold text-xs sm:text-sm transition-colors cursor-pointer ${
                primaryEnding.kind === 'bad'
                  ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
                  : 'bg-[#07C160] hover:bg-[#06AD56] text-[#0B1A11]'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              保存结局单卡 PNG
            </button>
          </section>
        )}

        {/* 📅 每日全网统一考卷 Wordle 接龙战绩条 */}
        {dailyChallengeDate && (
          <section className="rounded-3xl bg-[#FFFDF9] border border-[#A7F3D0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#059669] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {dailyChallengeDate} 今日全网统一考卷 · 群接龙战绩
              </p>
              <div className="flex items-center gap-3">
                <span className="text-2xl tracking-widest select-all">{wordleSquares}</span>
                <span className="text-sm font-extrabold text-[#18221D] tabular-nums">
                  均分 {diag.avgScore}/10
                </span>
              </div>
              <p className="text-[11px] text-[#78716C]">
                今日全网玩家答的都是这 5 道反剧透题，甩进微信群看看谁最社死！
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerCopy('daily', dailyRelayCopy)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#18221D] hover:bg-[#26352E] text-[#A7F3D0] font-bold text-xs sm:text-sm cursor-pointer transition-colors"
            >
              {copiedMode === 'daily' ? (
                <>
                  <Check className="w-4 h-4 text-[#07C160]" />
                  已复制群接龙！去粘贴
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  复制 🟩🟨🟥 群接龙
                </>
              )}
            </button>
          </section>
        )}

        {/* 升级横幅 */}
        {leveledUpFrom !== null && levelInfo.level > leveledUpFrom && (
          <div className="animate-combo rounded-2xl bg-gradient-to-r from-[#F59E0B] via-[#EA580C] to-[#F59E0B] text-white px-5 py-3.5 shadow-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Crown className="w-6 h-6 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/85">
                  LEVEL UP! 社交段位晋升
                </p>
                <p className="text-base sm:text-lg font-extrabold">
                  Lv.{leveledUpFrom} → Lv.{levelInfo.level} {levelInfo.emoji} {levelInfo.title}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/20">
              新称号已解锁
            </span>
          </div>
        )}

        {/* 主社交人格 + 五维雷达战报大卡 */}
        <section className="rounded-3xl bg-[#18221D] text-white p-6 sm:p-8 relative overflow-hidden shadow-md">
          <div className="absolute -right-14 -top-14 w-60 h-60 rounded-full bg-[#07C160]/22 blur-3xl pointer-events-none" />
          <div className="absolute -left-14 -bottom-16 w-52 h-52 rounded-full bg-[#F59E0B]/16 blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-[#A7F3D0]">
                  <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
                  {bossQuest
                    ? bossVictory
                      ? `🏆 Boss 击破 · ${bossQuest.title}`
                      : `💀 Boss 受挫 · ${bossQuest.title}`
                    : isPersonaExam
                      ? '🧪 社交人格极速体检'
                      : sessionTitle}
                </span>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#07C160]/20 border border-[#07C160]/45 text-[#6EE7B7] tracking-wider">
                  {persona.code}
                </span>
              </div>

              {shareableQuestionIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => triggerCopy('pk', pkInviteCopy)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111] transition-colors cursor-pointer"
                >
                  {copiedMode === 'pk' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      PK 战书链接已复制！
                    </>
                  ) : (
                    <>
                      <Swords className="w-3.5 h-3.5" />
                      复制同题 PK 战书链接
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 人格 + 五维雷达双栏 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 space-y-3.5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-4xl sm:text-5xl shrink-0">
                    {persona.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#07C160] text-[#0B1A11] mb-1">
                      击败全网 {persona.beatPercent}% 社交选手
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                      {persona.title}
                    </h2>
                    <p className="text-xs text-[#A7F3D0] mt-0.5">{persona.subtitle}</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/8 border border-white/12 px-4 py-3 text-sm font-bold text-[#FDE68A]">
                  {persona.quote}
                </div>

                <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                  {persona.verdict}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  <div className="rounded-xl bg-[#EF4444]/15 border border-[#FCA5A5]/25 px-3 py-2">
                    <p className="text-[10px] font-bold text-[#FCA5A5]">⚠️ 你的社交天敌</p>
                    <p className="text-xs text-white/90 mt-0.5">{persona.nemesis}</p>
                  </div>
                  <div className="rounded-xl bg-[#10B981]/15 border border-[#6EE7B7]/25 px-3 py-2">
                    <p className="text-[10px] font-bold text-[#6EE7B7]">💚 最佳聊天拍档</p>
                    <p className="text-xs text-white/90 mt-0.5">{persona.bestMatch}</p>
                  </div>
                </div>
              </div>

              <div className="md:col-span-5 rounded-2xl bg-white/6 border border-white/12 p-4 flex flex-col items-center justify-center">
                <p className="text-[11px] font-bold text-white/70 tracking-wider mb-1">
                  五维社交能力雷达
                </p>
                <RadarChart radar={persona.radar} size={215} accentColor="#07C160" dark />
              </div>
            </div>

            {/* 核心传播 CTA：二维码战报海报 + 甩给好友 PK */}
            <div className="rounded-2xl bg-gradient-to-r from-[#07C160]/22 via-[#07C160]/12 to-[#F59E0B]/18 border border-[#07C160]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-[#34D399]" />
                  生成带「真实可扫 PK 二维码」的高清海报
                </p>
                <p className="text-xs text-white/75 mt-0.5">
                  好友微信长按识别海报右下角二维码，直接挑战你刚打完的同套题一决胜负！
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenReportPoster}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#07C160] hover:bg-[#06AD56] active:scale-[0.99] text-[#0D1A12] font-extrabold text-sm shadow-sm transition-all cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                生成扫码 PK 海报
              </button>
            </div>

            {/* 经验与战绩 */}
            <div className="rounded-2xl bg-white/8 border border-white/12 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold flex items-center gap-1.5">
                  <span>{levelInfo.emoji}</span>
                  Lv.{levelInfo.level} {levelInfo.title}
                </span>
                <div className="flex items-center gap-3 font-bold tabular-nums">
                  <span className="text-[#34D399]">+{sessionXpTotal} XP</span>
                  <span className="text-[#FBBF24] inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />+{sessionCoinsTotal} 金币
                  </span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#07C160] via-[#34D399] to-[#FBBF24] transition-all duration-700"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3">
                <p className="text-[11px] text-white/60">回合数</p>
                <p className="text-xl font-bold tabular-nums mt-0.5">{logs.length} 题</p>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3">
                <p className="text-[11px] text-white/60">高情商率</p>
                <p className="text-xl font-bold text-[#34D399] tabular-nums mt-0.5">
                  {diag.accuracy}%
                </p>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3">
                <p className="text-[11px] text-white/60">平均分</p>
                <p className="text-xl font-bold text-[#FBBF24] tabular-nums mt-0.5">
                  {diag.avgScore}
                  <span className="text-xs font-normal text-white/50"> /10</span>
                </p>
              </div>
              <div className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3">
                <p className="text-[11px] text-white/60">最高连击</p>
                <p className="text-xl font-bold text-[#FB923C] tabular-nums mt-0.5 flex items-center gap-1">
                  <Zap className="w-4 h-4 fill-current" />
                  {diag.maxCombo} 连
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 本轮新解锁成就勋章 */}
        {newlyUnlockedBadges.length > 0 && (
          <section className="animate-combo rounded-3xl bg-[#FFFBEB] border border-[#FDE68A] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#92400E] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#D97706]" />
              本轮新解锁成就勋章（+{newlyUnlockedBadges.length}）
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {newlyUnlockedBadges.map((id) => {
                const def = BADGE_DEFS.find((b) => b.id === id)
                if (!def) return null
                return (
                  <div
                    key={id}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#FDE68A] shadow-2xs"
                  >
                    <span className="text-xl">{def.emoji}</span>
                    <div>
                      <p className="text-xs font-bold text-[#78350F]">{def.name}</p>
                      <p className="text-[10px] text-[#B45309]">{def.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* 踩雷病灶处方卡 */}
        {diag.topPitfall ? (
          <section className="rounded-3xl bg-[#FFF7ED] border border-[#FED7AA] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#C2410C]">
                  本轮高频踩雷诊断（触发 {diag.topPitfall.count} 次）
                </p>
                <h3 className="text-base font-bold text-[#7C2D12] mt-0.5">
                  🩺 {diag.topPitfall.label}
                </h3>
                <p className="text-xs sm:text-sm text-[#9A3412] mt-1 leading-relaxed">
                  {diag.topPitfall.tip}
                </p>
              </div>
            </div>
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onRetrySessionWrong(wrongQuestions)}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                马上复仇这 {wrongQuestions.length} 题
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-3xl bg-[#ECFDF5] border border-[#A7F3D0] p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D1FAE5] text-[#059669] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#065F46]">
                本轮零失误完美通关！{hpRemaining > 0 ? '护盾满血保留' : ''}
              </h3>
              <p className="text-xs text-[#047857] mt-0.5">
                快生成带二维码的战报海报甩进群里，看谁能破你的满分纪录！
              </p>
            </div>
          </section>
        )}

        {/* 高光 vs 社死微缩剧场回放 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {diag.bestMoment && (
            <article className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669]">
                    🏆 本轮最高光 · {diag.bestMoment.selectedOption.score}分
                  </span>
                  <span className="text-[11px] text-[#78716C] truncate max-w-[140px]">
                    {diag.bestMoment.question.scene}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#EDEDED] p-3.5 space-y-2.5 text-xs">
                  <div className="bg-white rounded-xl rounded-tl-xs px-3 py-2 text-[#181818] max-w-[90%] shadow-2xs">
                    <span className="text-[10px] text-[#78716C] block mb-0.5">
                      {diag.bestMoment.question.speakerName}
                    </span>
                    {diag.bestMoment.question.herMessage}
                  </div>
                  <div className="bg-[#95EC69] rounded-xl rounded-tr-xs px-3 py-2 text-[#111] max-w-[90%] ml-auto shadow-2xs">
                    {diag.bestMoment.selectedOption.text}
                  </div>
                  <div className="bg-white rounded-xl rounded-tl-xs px-3 py-2 text-[#065F46] max-w-[90%] border border-[#A7F3D0]">
                    <span className="text-[10px] text-[#059669] block mb-0.5">对方反应</span>
                    {diag.bestMoment.selectedOption.herReaction}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleOpenBestQuotePoster}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] border border-[#A7F3D0] transition-colors cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  生成金句图
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleMeme(diag.bestMoment!.question, diag.bestMoment!.selectedOption)
                  }
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    savedMemeTexts.has(diag.bestMoment.selectedOption.text)
                      ? 'bg-[#18221D] text-[#A7F3D0]'
                      : 'bg-[#F6F3EC] hover:bg-[#EDE7DB] text-[#18221D]'
                  }`}
                >
                  {savedMemeTexts.has(diag.bestMoment.selectedOption.text) ? (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      已存梗库
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3.5 h-3.5" />
                      存入梗库
                    </>
                  )}
                </button>
              </div>
            </article>
          )}

          {diag.worstMoment && (
            <article className="rounded-3xl bg-[#FFFDF9] border border-[#FECACA] p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FEF2F2] text-[#DC2626]">
                    💀 最社死翻车 · {diag.worstMoment.selectedOption.score}分
                  </span>
                  <span className="text-[11px] text-[#78716C] truncate max-w-[140px]">
                    {diag.worstMoment.question.scene}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#EDEDED] p-3.5 space-y-2.5 text-xs">
                  <div className="bg-[#FECACA] rounded-xl rounded-tr-xs px-3 py-2 text-[#7F1D1D] max-w-[92%] ml-auto">
                    <span className="text-[10px] text-[#991B1B] block mb-0.5">
                      你刚才发了（{diag.worstMoment.selectedOption.type}）
                    </span>
                    {diag.worstMoment.selectedOption.text}
                  </div>
                  <div className="bg-white rounded-xl rounded-tl-xs px-3 py-2 text-[#57534E] max-w-[92%] border border-[#FECACA]">
                    <span className="text-[10px] text-[#DC2626] block mb-0.5">对方真实反应</span>
                    {diag.worstMoment.selectedOption.herReaction}
                  </div>
                </div>

                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-xs space-y-1">
                  <p className="font-bold text-[#065F46]">
                    ✨ 换成这句当场反杀（{diag.worstMoment.bestOption.score}分）：
                  </p>
                  <p className="text-[#18221D] leading-relaxed">
                    “{diag.worstMoment.bestOption.text}”
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onToggleMeme(diag.worstMoment!.question, diag.worstMoment!.bestOption)
                }
                className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  savedMemeTexts.has(diag.worstMoment.bestOption.text)
                    ? 'bg-[#18221D] text-[#A7F3D0]'
                    : 'bg-[#F6F3EC] hover:bg-[#EDE7DB] text-[#18221D]'
                }`}
              >
                {savedMemeTexts.has(diag.worstMoment.bestOption.text) ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    高分解法已存梗库
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    收藏高分解法防下次踩坑
                  </>
                )}
              </button>
            </article>
          )}
        </div>

        {/* 底部行动栏 */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1 pb-6">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] text-[#0D1A12] font-bold text-sm shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {bossQuest
              ? '再战一次解锁不同结局'
              : dailyChallengeDate
                ? '换 5 题开一局社交人格体检'
                : '手感正热，再来一局'}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="sm:w-44 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:bg-[#F1ECE2] text-[#18221D] font-semibold text-sm transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            返回大厅
          </button>
        </div>
      </div>

      <PosterModal
        open={posterState !== null}
        title={posterState?.title ?? '高清分享海报'}
        imageDataUrl={posterState?.url ?? null}
        fileName={posterState?.fileName ?? '接梗练习室-战报海报.png'}
        shareCopyText={posterState?.copyText}
        onClose={() => setPosterState(null)}
      />
    </div>
  )
}
