import React, { useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  FlaskConical,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Swords,
  X,
} from 'lucide-react'
import {
  AppState,
  BossQuest,
  PersonaPreference,
  PkChallengePayload,
  Question,
  SOCIAL_DOMAINS,
  SocialDomain,
} from '../types'
import { BOSS_QUESTS } from '../data/bossQuests'
import { ENDING_DEFS } from '../data/endings'
import { getSceneMastery, getTodayStats } from '../utils/logic'
import { getLevelInfo } from '../utils/gamification'
import { getTodayString } from '../store/storage'

interface HomePageProps {
  questions: Question[]
  state: AppState
  incomingPk: PkChallengePayload | null
  onAcceptPk: (pk: PkChallengePayload) => void
  onDismissPk: () => void
  onStartDailyGlobal: () => void
  onStartDaily: () => void
  onStartPersonaExam: () => void
  onStartRandomOne: () => void
  onStartWrongBook: () => void
  onStartDomain: (domain: SocialDomain) => void
  onStartBoss: (quest: BossQuest) => void
  onStartScene: (scene: string) => void
  onChangePersona: (pref: PersonaPreference) => void
  onGoScenes: () => void
  onGoMemes: () => void
  onGoProfile: () => void
}

const PERSONA_OPTIONS: Array<{
  key: PersonaPreference
  label: string
  sub: string
}> = [
  { key: 'introvert', label: '🌿 i人低耗能', sub: '省电反杀·不尬演' },
  { key: 'all', label: '✨ 全风格混合', sub: '10大深水区全覆盖' },
  { key: 'extrovert', label: '⚡ e人玩梗王', sub: '高能控场·反转拉扯' },
]

const FLAGSHIP_BOSS_IDS = new Set([
  'boss_ex_partner',
  'boss_rent_tony',
  'boss_hr_offer',
  'boss_deep_i',
])

export const HomePage: React.FC<HomePageProps> = ({
  questions,
  state,
  incomingPk,
  onAcceptPk,
  onDismissPk,
  onStartDailyGlobal,
  onStartDaily,
  onStartPersonaExam,
  onStartRandomOne,
  onStartWrongBook,
  onStartDomain,
  onStartBoss,
  onStartScene,
  onChangePersona,
  onGoScenes,
  onGoMemes,
  onGoProfile,
}) => {
  const [showAllBosses, setShowAllBosses] = useState(false)

  const todayStr = getTodayString()
  const todayGlobalRecord = state.dailyChallengeHistory[todayStr]
  const today = getTodayStats(state)
  const levelInfo = getLevelInfo(state.game.xp)
  const wrongCount = Object.keys(state.wrongBook).length
  const pref = state.settings.personaPreference

  const allScenes = Array.from(new Set(questions.map((q) => q.scene)))
  const weakScenes = allScenes
    .map((scene) => ({ scene, ...getSceneMastery(state.records, scene) }))
    .filter((m) => m.needsPractice)
    .sort((a, b) => (a.avgScore ?? 10) - (b.avgScore ?? 10))
    .slice(0, 4)

  const domainCounts = new Map<SocialDomain, number>()
  for (const q of questions) {
    domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1)
  }

  const displayedBosses = showAllBosses ? BOSS_QUESTS : BOSS_QUESTS.slice(0, 4)

  return (
    <div className="space-y-5">
      {/* ⚔️ 收到好友 PK 战书时的首屏迎战横幅 */}
      {incomingPk && (
        <section className="animate-combo rounded-3xl bg-gradient-to-r from-[#7C2D12] via-[#B91C1C] to-[#991B1B] text-white p-5 sm:p-6 shadow-lg border border-[#FCA5A5]/45 relative">
          <button
            type="button"
            onClick={onDismissPk}
            aria-label="关闭战书"
            className="absolute right-4 top-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pr-6">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FBBF24] text-[#111]">
                <Swords className="w-3.5 h-3.5" />
                收到好友同题 PK 战书！
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold">
                「{incomingPk.challengerName}」刚拿了 {incomingPk.challengerScore}/10 分（
                {incomingPk.challengerEmoji} {incomingPk.challengerPersona}）
              </h3>
              <p className="text-xs sm:text-sm text-white/85">
                敢不敢用 TA 刚做过的同一套 {incomingPk.questionIds.length} 道反剧透题一决高下？赢了直接解锁隐藏结局！
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAcceptPk(incomingPk)}
              className="shrink-0 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] text-[#0B1A11] font-extrabold text-sm sm:text-base shadow-md cursor-pointer transition-all"
            >
              <Swords className="w-4 h-4" />
              立即应战同套 {incomingPk.questionIds.length} 题
            </button>
          </div>
        </section>
      )}

      {/* 极简聚焦双核主入口：左「📅 今日全网统一考卷」+ 右「🧪 社交人格极速体检」 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 主推 1：Wordle 风格「每日全网统一考卷」 */}
        <section className="lg:col-span-7 rounded-3xl bg-[#18221D] text-white p-6 relative overflow-hidden shadow-md border border-[#07C160]/35 flex flex-col justify-between gap-5">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-[#07C160]/22 blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#07C160] text-[#0B1A11]">
                <Calendar className="w-3.5 h-3.5" />
                每日全网同卷 · {todayStr.slice(5)}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-[#FDE68A]">
                🔥 反剧透等长陷阱题 · 拒盲猜最长项
              </span>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-snug">
              {todayGlobalRecord
                ? `今日统一卷已完成：${todayGlobalRecord.squares}`
                : '今日全网统一 5 题修罗场：测测你能拿几颗绿？'}
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              {todayGlobalRecord
                ? `均分 ${todayGlobalRecord.avgScore}/10（${todayGlobalRecord.personaEmoji} ${todayGlobalRecord.personaTitle}）· 可重刷或直接晒二维码 PK 战书`
                : '今天全网所有人打同一套 5 题，答完生成 🟩🟩🟨🟥🟩 群接龙 + 真实可扫 PK 二维码海报！'}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onStartDailyGlobal}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] active:scale-[0.99] text-[#0D1A12] font-extrabold text-sm sm:text-base shadow-sm transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {todayGlobalRecord ? '再刷一遍今日统一卷' : '开打今日全网考卷'}
            </button>
            <button
              type="button"
              onClick={onStartPersonaExam}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 py-3.5 px-5 rounded-2xl bg-white/12 hover:bg-white/18 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <FlaskConical className="w-4 h-4 text-[#FBBF24]" />
              5 题社交人格体检
            </button>
          </div>
        </section>

        {/* 右侧紧凑档案 & 快捷日常入口（瘦身信息密度，一屏尽览核心养成） */}
        <section className="lg:col-span-5 rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#F6F3EC] border border-[#E7E1D6] text-2xl flex items-center justify-center shrink-0">
                {levelInfo.emoji}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#78716C] truncate">
                  {state.nickname} · Lv.{levelInfo.level}
                </p>
                <h4 className="text-base font-extrabold text-[#18221D] truncate">
                  {levelInfo.title}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoProfile}
              className="shrink-0 inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              结局 {state.game.unlockedEndings.length}/{ENDING_DEFS.length}
            </button>
          </div>

          {/* 玩家风格快速切换 */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#F6F3EC] p-1 rounded-xl">
            {PERSONA_OPTIONS.map((opt) => {
              const active = pref === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangePersona(opt.key)}
                  className={`rounded-lg px-2 py-1.5 text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[#18221D] text-white font-bold shadow-2xs'
                      : 'text-[#57534E] hover:text-[#18221D]'
                  }`}
                >
                  <p className="text-[11px] leading-tight truncate">{opt.label}</p>
                </button>
              )
            })}
          </div>

          {/* 日常排位 + 单题热身 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onStartDaily}
              className="rounded-xl bg-[#18221D] hover:bg-[#26352E] text-white px-3 py-2.5 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold flex items-center gap-1 text-[#A7F3D0]">
                <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
                日常排位（{today.answeredCount}/{today.goal}）
              </p>
              <p className="text-[10px] text-white/65 mt-0.5">3格电量 + 道具刷经验</p>
            </button>
            <button
              type="button"
              onClick={onStartRandomOne}
              className="rounded-xl bg-[#F6F3EC] hover:bg-[#EDE7DB] border border-[#E7E1D6] text-[#18221D] px-3 py-2.5 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-bold flex items-center gap-1">
                <Shuffle className="w-3.5 h-3.5 text-[#059669]" />
                15 秒单题盲盒
              </p>
              <p className="text-[10px] text-[#78716C] mt-0.5">随时随地速练 1 题</p>
            </button>
          </div>

          <div className="flex items-center justify-between pt-1.5 border-t border-[#F1ECE2] text-[11px] text-[#57534E]">
            <span className="inline-flex items-center gap-1 font-bold text-[#B45309] tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#D97706]" />
              {state.game.coins} 金币
            </span>
            <span className="tabular-nums">
              Boss {state.game.clearedBossIds.length}/{BOSS_QUESTS.length}
            </span>
            <button
              type="button"
              onClick={onGoProfile}
              className="font-semibold text-[#059669] hover:underline cursor-pointer"
            >
              道具商店 & 图鉴 →
            </button>
          </div>
        </section>
      </div>

      {/* ⚔️ 真分支多结局 Boss 连续剧场（首屏精选 4 大王牌深水区，支持一键展开全部 11 场） */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-[#18221D] flex items-center gap-2">
              <Swords className="w-5 h-5 text-[#DC2626]" />
              互动短剧 Boss 副本（真分支 · 解锁社死/封神结局）
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              上回合选错直接激怒 Boss 改写剧情！通关拿封神卡，翻车照样解锁爆笑《社死结局图鉴》
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllBosses((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-[#059669] bg-[#ECFDF5] hover:bg-[#D1FAE5] px-3 py-1.5 rounded-full cursor-pointer transition-colors"
          >
            {showAllBosses ? (
              <>
                收起经典副本
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                全部 {BOSS_QUESTS.length} 场副本
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayedBosses.map((quest) => {
            const cleared = state.game.clearedBossIds.includes(quest.id)
            const isFlagship = FLAGSHIP_BOSS_IDS.has(quest.id)
            return (
              <button
                key={quest.id}
                type="button"
                onClick={() => onStartBoss(quest)}
                className={`text-left rounded-2xl border p-4 transition-all group cursor-pointer flex flex-col justify-between gap-3 ${
                  cleared
                    ? 'bg-[#FAFDFB] border-[#A7F3D0] hover:border-[#07C160]'
                    : 'bg-[#FFFDF9] border-[#E7E1D6] hover:border-[#EA580C]/70 hover:shadow-sm'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-lg bg-[#18221D] text-white">
                        <span>{quest.bossEmoji}</span>
                        {quest.difficultyLabel}
                      </span>
                      {isFlagship && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                          真分支多结局
                        </span>
                      )}
                    </div>
                    {cleared ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#059669]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已击破
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-[#EA580C]">
                        +{quest.rewardXp} XP
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-[15px] text-[#18221D] group-hover:text-[#059669] transition-colors">
                      《{quest.title}》
                    </h4>
                    <p className="text-xs text-[#78716C] mt-1 leading-relaxed line-clamp-2">
                      {quest.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F1ECE2] text-xs">
                  <span className="text-[#57534E] font-medium">Boss：{quest.bossName}</span>
                  <span className="font-bold text-[#B45309] inline-flex items-center gap-0.5">
                    +{quest.rewardCoins}币
                    <ArrowRight className="w-3.5 h-3.5 ml-1 text-[#A8A29E] group-hover:translate-x-0.5 group-hover:text-[#18221D] transition-all" />
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* 10 大深度现实社交专场 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-[#18221D]">
              {SOCIAL_DOMAINS.length} 大深度现实社交专场
            </h3>
            <p className="text-xs text-[#78716C]">
              共 {questions.length} 题 · 自由挑域来一局 8 题专项实战
            </p>
          </div>
          <button
            type="button"
            onClick={onGoScenes}
            className="text-xs font-semibold text-[#059669] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            全部 {allScenes.length} 个场景
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          {SOCIAL_DOMAINS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => onStartDomain(d.key)}
              className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#07C160]/70 hover:shadow-sm p-3.5 transition-all group cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-lg border ${d.accentBg} ${d.accentText} ${d.accentBorder}`}
                >
                  <span>{d.emoji}</span>
                  {d.label}
                </span>
                <span className="text-[11px] text-[#A8A29E] tabular-nums">
                  {domainCounts.get(d.key) ?? 0}题
                </span>
              </div>
              <p className="text-[11px] text-[#57534E] leading-relaxed">{d.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 底部快捷工具行：错题复仇 + 梗库 + 结局图鉴 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onStartWrongBook}
          className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#D97706]/50 p-4 transition-all group cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#18221D]">错题复仇本</h4>
              <p className="text-[11px] text-[#78716C]">
                {wrongCount > 0 ? `${wrongCount} 题待雪耻` : '暂无社死错题'}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={onGoMemes}
          className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#18221D]/40 p-4 transition-all group cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5F0E6] text-[#18221D] flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#18221D]">实战梗库 & 金句图</h4>
              <p className="text-[11px] text-[#78716C]">已私藏 {state.memes.length} 条神回复</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5" />
        </button>

        <button
          type="button"
          onClick={onGoProfile}
          className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#07C160]/60 p-4 transition-all group cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#18221D]">社死/封神结局图鉴</h4>
              <p className="text-[11px] text-[#78716C]">
                已收集 {state.game.unlockedEndings.length}/{ENDING_DEFS.length} 张可晒单卡
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* 待加强场景 */}
      {weakScenes.length > 0 && (
        <section className="rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h4 className="font-bold text-xs sm:text-sm text-[#18221D]">
              待加强场景（近期均分 &lt; 6）
            </h4>
            <span className="text-[11px] text-[#EA580C]">点击专项雪耻</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakScenes.map((item) => (
              <button
                key={item.scene}
                type="button"
                onClick={() => onStartScene(item.scene)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] text-xs font-medium text-[#9A3412] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
              >
                <span>{item.scene}</span>
                <span className="font-bold tabular-nums">{item.avgScore}分</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
