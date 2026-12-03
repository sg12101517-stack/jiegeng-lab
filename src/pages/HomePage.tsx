import React from 'react'
import {
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Coins,
  Eye,
  FlaskConical,
  Play,
  RotateCcw,
  Scissors,
  Share2,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react'
import {
  AppState,
  BossQuest,
  PersonaPreference,
  Question,
  SOCIAL_DOMAINS,
  SocialDomain,
} from '../types'
import { BOSS_QUESTS } from '../data/bossQuests'
import { getSceneMastery, getTodayStats } from '../utils/logic'
import { BADGE_DEFS, getLevelInfo } from '../utils/gamification'

interface HomePageProps {
  questions: Question[]
  state: AppState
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
  { key: 'introvert', label: '🌿 i人低耗能', sub: '不尬演、重边界、温和反杀' },
  { key: 'all', label: '✨ 全风格混合', sub: '覆盖 10 大深度现实社交场景' },
  { key: 'extrovert', label: '⚡ e人玩梗王', sub: '幽默反转、高能控场' },
]

const NEW_BOSS_IDS = new Set([
  'boss_ex_partner',
  'boss_rent_tony',
  'boss_hr_offer',
  'boss_deep_i',
])

export const HomePage: React.FC<HomePageProps> = ({
  questions,
  state,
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
  const today = getTodayStats(state)
  const levelInfo = getLevelInfo(state.game.xp)
  const wrongCount = Object.keys(state.wrongBook).length
  const progressPct = Math.min(100, Math.round((today.answeredCount / Math.max(1, today.goal)) * 100))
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

  return (
    <div className="space-y-6">
      {/* 玩家冒险风格切换条 */}
      <section className="rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] p-2 grid grid-cols-3 gap-2">
        {PERSONA_OPTIONS.map((opt) => {
          const active = pref === opt.key
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChangePersona(opt.key)}
              className={`rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#18221D] text-white shadow-xs'
                  : 'hover:bg-[#F6F3EC] text-[#57534E]'
              }`}
            >
              <p className="text-xs sm:text-sm font-bold leading-tight">{opt.label}</p>
              <p
                className={`text-[10px] sm:text-[11px] mt-0.5 truncate ${
                  active ? 'text-[#A7F3D0]' : 'text-[#A8A29E]'
                }`}
              >
                {opt.sub}
              </p>
            </button>
          )
        })}
      </section>

      {/* 🧪 爆款分享核心入口：3 分钟 5 题社交人格极速体检 */}
      <section className="rounded-3xl bg-gradient-to-r from-[#132A20] via-[#18221D] to-[#241F14] text-white p-5 sm:p-6 relative overflow-hidden shadow-md border border-[#07C160]/35">
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-[#07C160]/25 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-14 w-48 h-48 rounded-full bg-[#F59E0B]/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#07C160] text-[#0B1A11]">
                <FlaskConical className="w-3.5 h-3.5" />
                HOT · 5题极速出图
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-[#FDE68A]">
                前任诈尸 × HR压薪 × 房东扣押金 × 60秒语音
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              3 分钟社交人格极速体检：测出你的 5 维雷达 + 毒舌海报
            </h3>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
              横跨 5 大高压现实修罗场，测完立出「低耗能太极宗师 / 人形话题制冷机 / 表面微笑内心拉黑师」等 8 大社交人格高清 PNG，直接发群聊/朋友圈比段位！
            </p>
          </div>

          <button
            type="button"
            onClick={onStartPersonaExam}
            className="shrink-0 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] active:scale-[0.99] text-[#0D1A12] font-extrabold text-sm sm:text-base shadow-md transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            立即开始 5 题体检
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 主战台双栏：左今日主线闯关 + 右玩家装备与段位面板 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-[#18221D] text-white p-6 sm:p-7 relative overflow-hidden shadow-md">
          <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-[#07C160]/18 blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-16 w-44 h-44 rounded-full bg-[#F59E0B]/12 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 text-[#A7F3D0]">
                  {today.isCompleted ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#07C160]" />
                      今日主线已通关
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
                      每日高情商排位 · 3 格电量
                    </>
                  )}
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FEF3C7]/15 text-[#FDE68A]">
                  ⚡ 3连绝杀回血 + 1.8x 暴击经验
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold mt-3 tracking-tight">
                {today.isCompleted
                  ? '状态封神！继续冲更高段位'
                  : `还差 ${Math.max(0, today.goal - today.answeredCount)} 题拿满今日打卡经验`}
              </h3>
              <p className="text-sm text-white/70 mt-1.5">
                自带音效 + 对方实时回复气泡 + 排雷/读心/免死三大急救道具，练完出诊断战报
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white/70">今日主线进度</span>
                <span className="font-semibold tabular-nums">
                  {today.answeredCount} / {today.goal} 题（{progressPct}%）
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#07C160] to-[#34D399] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onStartDaily}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#07C160] hover:bg-[#06AD56] active:scale-[0.99] text-[#0D1A12] font-bold text-base shadow-sm transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {today.answeredCount > 0 ? '继续排位闯关' : '开始今日排位'}
              </button>
              <button
                type="button"
                onClick={onStartRandomOne}
                className="sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4 text-[#A7F3D0]" />
                单题热身
              </button>
            </div>
          </div>
        </section>

        {/* 右侧：玩家段位 + 背包道具卡 */}
        <section className="lg:col-span-5 rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F6F3EC] border border-[#E7E1D6] text-2xl flex items-center justify-center">
                {levelInfo.emoji}
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#78716C]">当前社交段位</p>
                <h4 className="text-lg font-extrabold text-[#18221D]">
                  Lv.{levelInfo.level} {levelInfo.title}
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoProfile}
              className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
            >
              勋章与商店 →
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#57534E] font-medium tabular-nums">{state.game.xp} XP</span>
              <span className="text-[#78716C] tabular-nums">
                {levelInfo.nextXp
                  ? `距升级还差 ${Math.max(0, levelInfo.nextXp - state.game.xp)} XP`
                  : '已满级'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#EDE7DB] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#07C160] to-[#F59E0B] transition-all duration-500"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>

          {/* 装备与金币速览 */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-[#F6F3EC] p-2.5 text-center">
              <Scissors className="w-4 h-4 text-[#EA580C] mx-auto" />
              <p className="text-[11px] text-[#78716C] mt-1">排雷卡</p>
              <p className="text-sm font-extrabold text-[#18221D] tabular-nums">
                ×{state.game.items.eliminate}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F3EC] p-2.5 text-center">
              <Eye className="w-4 h-4 text-[#6366F1] mx-auto" />
              <p className="text-[11px] text-[#78716C] mt-1">读心术</p>
              <p className="text-sm font-extrabold text-[#18221D] tabular-nums">
                ×{state.game.items.mindRead}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F3EC] p-2.5 text-center">
              <Shield className="w-4 h-4 text-[#2563EB] mx-auto" />
              <p className="text-[11px] text-[#78716C] mt-1">免死牌</p>
              <p className="text-sm font-extrabold text-[#18221D] tabular-nums">
                ×{state.game.items.shield}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#F1ECE2] text-xs text-[#57534E]">
            <span className="inline-flex items-center gap-1 font-bold text-[#B45309]">
              <Coins className="w-3.5 h-3.5 text-[#D97706]" />
              {state.game.coins} 社交金币
            </span>
            <span className="inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#059669]" />
              已解锁 {state.game.unlockedBadges.length}/{BADGE_DEFS.length} 勋章
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#EA580C]" />
              最高 {state.game.bestCombo} 连
            </span>
          </div>
        </section>
      </div>

      {/* 🔥 6 大「3 回合连续剧情 Boss 副本」专区 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-[#18221D] flex items-center gap-2">
              <Swords className="w-5 h-5 text-[#DC2626]" />
              剧情 Boss 连续副本（3 回合一镜到底）
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              沉浸式 3 回合连环压力测试，打通直爆海量 XP、金币与专属通关勋章！
            </p>
          </div>
          <span className="text-xs font-bold text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-full shrink-0 tabular-nums">
            已通关 {state.game.clearedBossIds.length}/{BOSS_QUESTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {BOSS_QUESTS.map((quest) => {
            const cleared = state.game.clearedBossIds.includes(quest.id)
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
                      {NEW_BOSS_IDS.has(quest.id) && (
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                          NEW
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

                <div className="flex items-center justify-between pt-2.5 border-t border-[#F1ECE2] text-xs">
                  <span className="text-[#57534E] font-medium">
                    Boss：{quest.bossName}
                  </span>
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
              覆盖亲密深水区、房东维权、面试谈薪与深度i人求生，随时开练 8 题专项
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

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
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
                {d.isNew ? (
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#07C160]/15 text-[#047857]">
                    NEW
                  </span>
                ) : (
                  <span className="text-[11px] text-[#A8A29E] tabular-nums">
                    {domainCounts.get(d.key) ?? 0}题
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-[#57534E] leading-relaxed">{d.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 错题复仇 + 梗库 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onStartWrongBook}
          className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#D97706]/50 p-5 transition-all group cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#FFF7ED] text-[#EA580C] flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-base text-[#18221D]">错题复仇本</h4>
              <p className="text-xs text-[#78716C] mt-0.5">
                {wrongCount > 0
                  ? `当前 ${wrongCount} 道社死题待雪耻，连对 2 次移出`
                  : '暂无错题，答错（< 8 分）会自动收录'}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5 group-hover:text-[#18221D] transition-all shrink-0" />
        </button>

        <button
          type="button"
          onClick={onGoMemes}
          className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#18221D]/40 p-5 transition-all group cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#F5F0E6] text-[#18221D] flex items-center justify-center shrink-0">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-base text-[#18221D]">我的实战梗库</h4>
              <p className="text-xs text-[#78716C] mt-0.5">
                已私藏 {state.memes.length} 条高分金句，实战一键复制
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5 group-hover:text-[#18221D] transition-all shrink-0" />
        </button>
      </div>

      {/* 待加强场景 */}
      {weakScenes.length > 0 && (
        <section className="rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] p-5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-bold text-sm text-[#18221D]">待加强场景（近期均分 &lt; 6）</h4>
            <span className="text-xs text-[#EA580C]">日常排位将优先出题</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakScenes.map((item) => (
              <button
                key={item.scene}
                type="button"
                onClick={() => onStartScene(item.scene)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] text-xs font-medium text-[#9A3412] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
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
