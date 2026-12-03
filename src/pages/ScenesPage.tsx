import React, { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, ChevronRight, Leaf, Shuffle, Swords } from 'lucide-react'
import { AppState, BossQuest, Question, SOCIAL_DOMAINS, SocialDomain, STAGES } from '../types'
import { BOSS_QUESTS } from '../data/bossQuests'
import { getSceneMastery } from '../utils/logic'

interface ScenesPageProps {
  questions: Question[]
  state: AppState
  onStartScene: (scene: string) => void
  onStartDomain: (domain: SocialDomain) => void
  onStartBoss: (quest: BossQuest) => void
  onStartAllRandom: () => void
}

export const ScenesPage: React.FC<ScenesPageProps> = ({
  questions,
  state,
  onStartScene,
  onStartDomain,
  onStartBoss,
  onStartAllRandom,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<'全部' | SocialDomain>('全部')
  const [onlyIntrovert, setOnlyIntrovert] = useState(false)

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedDomain !== '全部' && q.domain !== selectedDomain) return false
      if (onlyIntrovert && q.persona === 'extrovert') return false
      return true
    })
  }, [questions, selectedDomain, onlyIntrovert])

  const stageGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        domain: SocialDomain
        scenes: Map<string, { count: number; introvertFriendly: boolean }>
      }
    >()

    for (const q of filteredQuestions) {
      if (!map.has(q.stage)) {
        map.set(q.stage, { domain: q.domain, scenes: new Map() })
      }
      const group = map.get(q.stage)!
      const prev = group.scenes.get(q.scene)
      group.scenes.set(q.scene, {
        count: (prev?.count ?? 0) + 1,
        introvertFriendly:
          (prev?.introvertFriendly ?? false) || q.persona === 'introvert',
      })
    }

    return Array.from(map.entries())
      .sort((a, b) => {
        const ia = STAGES.indexOf(a[0])
        const ib = STAGES.indexOf(b[0])
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
      })
      .map(([stage, info]) => ({
        stage,
        domain: info.domain,
        scenes: Array.from(info.scenes.entries()).map(([scene, meta]) => ({
          scene,
          count: meta.count,
          introvertFriendly: meta.introvertFriendly,
          mastery: getSceneMastery(state.records, scene),
        })),
      }))
  }, [filteredQuestions, state.records])

  const totalSceneCount = stageGroups.reduce((s, g) => s + g.scenes.length, 0)

  return (
    <div className="space-y-5">
      {/* 头部 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#18221D]">全场景专项训练库</h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            {SOCIAL_DOMAINS.length} 大深度现实社交域 · 当前展示 {totalSceneCount} 个场景 · 共 {filteredQuestions.length} 题
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyIntrovert((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              onlyIntrovert
                ? 'bg-[#ECFDF5] border-[#07C160] text-[#047857]'
                : 'bg-[#FFFDF9] border-[#E7E1D6] text-[#57534E] hover:bg-[#F1ECE2]'
            }`}
          >
            <Leaf className="w-4 h-4" />
            只看 i人友好
          </button>

          <button
            type="button"
            onClick={
              selectedDomain === '全部'
                ? onStartAllRandom
                : () => onStartDomain(selectedDomain)
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#18221D] hover:bg-[#26352E] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-[#07C160]" />
            {selectedDomain === '全部' ? '全场景随机 10 题' : `随机练「${selectedDomain}」`}
          </button>
        </div>
      </div>

      {/* 6 大社交域筛选栏 */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => setSelectedDomain('全部')}
          className={`shrink-0 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
            selectedDomain === '全部'
              ? 'bg-[#07C160] text-[#0D1A12] font-bold shadow-xs'
              : 'bg-[#FFFDF9] border border-[#E7E1D6] text-[#57534E] hover:bg-[#F1ECE2]'
          }`}
        >
          全部 {SOCIAL_DOMAINS.length} 大域
        </button>
        {SOCIAL_DOMAINS.map((d) => {
          const active = selectedDomain === d.key
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelectedDomain(d.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-[#07C160] text-[#0D1A12] font-bold shadow-xs'
                  : 'bg-[#FFFDF9] border border-[#E7E1D6] text-[#57534E] hover:bg-[#F1ECE2]'
              }`}
            >
              <span>{d.emoji}</span>
              {d.label}
            </button>
          )
        })}
      </div>

      {/* 剧情 Boss 副本横向滑条 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#18221D] flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-[#DC2626]" />
            3 回合剧情 Boss 副本
          </h3>
          <span className="text-xs text-[#78716C]">
            已通关 {state.game.clearedBossIds.length}/{BOSS_QUESTS.length}
          </span>
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {BOSS_QUESTS.filter(
            (q) => selectedDomain === '全部' || q.domain === selectedDomain
          ).map((q) => {
            const cleared = state.game.clearedBossIds.includes(q.id)
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onStartBoss(q)}
                className={`shrink-0 w-64 text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                  cleared
                    ? 'bg-[#FAFDFB] border-[#A7F3D0]'
                    : 'bg-[#FFFDF9] border-[#E7E1D6] hover:border-[#EA580C]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#18221D]">
                    {q.bossEmoji} 《{q.title}》
                  </span>
                  {cleared ? (
                    <span className="text-[10px] font-bold text-[#059669]">已通</span>
                  ) : (
                    <span className="text-[10px] font-bold text-[#EA580C]">+{q.rewardXp}XP</span>
                  )}
                </div>
                <p className="text-[11px] text-[#78716C] mt-1 truncate">
                  Boss：{q.bossName}
                </p>
              </button>
            )
          })}
        </div>
      </section>

      {/* 阶段 × 场景网格 */}
      <div className="space-y-7">
        {stageGroups.map((group) => {
          const domainMeta = SOCIAL_DOMAINS.find((d) => d.key === group.domain)
          return (
            <section key={group.stage} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {domainMeta && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${domainMeta.accentBg} ${domainMeta.accentText} ${domainMeta.accentBorder}`}
                    >
                      {domainMeta.emoji} {domainMeta.label}
                    </span>
                  )}
                  <h3 className="font-bold text-base text-[#18221D]">{group.stage}</h3>
                </div>
                <span className="text-xs text-[#78716C]">{group.scenes.length} 个场景</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {group.scenes.map(({ scene, count, introvertFriendly, mastery }) => {
                  const isMastered = mastery.avgScore !== null && mastery.avgScore >= 8
                  return (
                    <button
                      key={scene}
                      type="button"
                      onClick={() => onStartScene(scene)}
                      className="text-left rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] hover:border-[#07C160]/70 hover:shadow-sm p-4 transition-all group cursor-pointer flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="font-semibold text-[15px] text-[#18221D] group-hover:text-[#059669] transition-colors">
                              {scene}
                            </h4>
                            {introvertFriendly && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#ECFDF5] text-[#047857]">
                                <Leaf className="w-2.5 h-2.5" />
                                i人
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#78716C] mt-1">{count} 道实战对话题</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#A8A29E] group-hover:translate-x-0.5 group-hover:text-[#059669] transition-all shrink-0 mt-0.5" />
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#F1ECE2]">
                        {mastery.avgScore === null ? (
                          <span className="text-xs text-[#A8A29E]">未演练</span>
                        ) : mastery.needsPractice ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] bg-[#FFF7ED] px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3.5 h-3.5" />
                            待加强 · {mastery.avgScore}分
                          </span>
                        ) : isMastered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] bg-[#ECFDF5] px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            掌握度 {mastery.avgScore}分
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-[#57534E] bg-[#F5F0E6] px-2 py-0.5 rounded-full">
                            掌握度 {mastery.avgScore}分
                          </span>
                        )}

                        <span className="text-[11px] text-[#A8A29E] tabular-nums">
                          {mastery.count > 0 ? `已练 ${mastery.count} 次` : '点击开练'}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
