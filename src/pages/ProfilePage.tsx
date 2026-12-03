import React, { useRef, useState } from 'react'
import {
  Award,
  BarChart3,
  BookOpen,
  Coins,
  Download,
  Eye,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Scissors,
  Settings2,
  Shield,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
} from 'lucide-react'
import { AppState, EndingDef, Question, UserSettings } from '../types'
import { exportStateAsJson, sanitizeState } from '../store/storage'
import { getLast7DaysTrend, getTagStats } from '../utils/logic'
import { BADGE_DEFS, getLevelInfo, ITEM_PRICES } from '../utils/gamification'
import { BOSS_QUESTS } from '../data/bossQuests'
import { ENDING_DEFS } from '../data/endings'
import { PosterModal } from '../components/PosterModal'
import { generateEndingPosterDataUrl } from '../utils/posterGenerator'

interface ProfilePageProps {
  questions: Question[]
  state: AppState
  onStartWrongBook: () => void
  onBuyItem: (item: 'eliminate' | 'mindRead' | 'shield') => void
  onUpdateNickname: (nickname: string) => void
  onUpdateSettings: (next: Partial<UserSettings>) => void
  onImportState: (next: AppState) => void
  onResetAll: () => void
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  questions,
  state,
  onStartWrongBook,
  onBuyItem,
  onUpdateNickname,
  onUpdateSettings,
  onImportState,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [importNotice, setImportNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [endingPoster, setEndingPoster] = useState<{
    ending: EndingDef
    url: string
  } | null>(null)

  const wrongItems = Object.values(state.wrongBook)
  const questionMap = new Map(questions.map((q) => [q.id, q]))
  const tagStats = getTagStats(state.records)
  const trend = getLast7DaysTrend(state.records)
  const maxDayCount = Math.max(5, ...trend.map((d) => d.count))
  const levelInfo = getLevelInfo(state.game.xp)
  const unlockedSet = new Set(state.game.unlockedBadges)
  const unlockedEndingsSet = new Set(state.game.unlockedEndings)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const clean = sanitizeState(parsed)
        onImportState(clean)
        setImportNotice({
          type: 'success',
          text: `导入成功：已恢复 ${clean.records.length} 条记录、${clean.game.xp} XP 与 ${clean.memes.length} 条梗库`,
        })
      } catch {
        setImportNotice({
          type: 'error',
          text: '导入失败：文件不是有效的 JSON 备份文件',
        })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-6">
      {/* 顶部玩家档案总览 */}
      <section className="rounded-3xl bg-[#18221D] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 text-3xl flex items-center justify-center shrink-0">
            {levelInfo.emoji}
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[#A7F3D0] font-semibold">社交段位档案</p>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Lv.{levelInfo.level} {levelInfo.title}
            </h2>
            <p className="text-xs text-white/65 tabular-nums">
              总经验 {state.game.xp} XP · 最高连击 {state.game.bestCombo} 连 · 已通 Boss {state.game.clearedBossIds.length}/{BOSS_QUESTS.length}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-sm font-bold text-[#FBBF24] tabular-nums self-start sm:self-center">
          <Coins className="w-4 h-4" />
          余额 {state.game.coins} 社交金币
        </div>
      </section>

      {/* 道具补给商店 */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#059669]" />
              实战道具补给站
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              用答题和打 Boss 赚来的社交金币囤道具，关键修罗场绝不翻车
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              key: 'eliminate' as const,
              name: '排雷卡',
              desc: '直接划掉 1 个社死错项',
              price: ITEM_PRICES.eliminate,
              owned: state.game.items.eliminate,
              icon: Scissors,
              color: 'text-[#EA580C] bg-[#FFF7ED]',
            },
            {
              key: 'mindRead' as const,
              name: '读心术',
              desc: '透视对方此刻的真实潜台词',
              price: ITEM_PRICES.mindRead,
              owned: state.game.items.mindRead,
              icon: Eye,
              color: 'text-[#6366F1] bg-[#EEF2FF]',
            },
            {
              key: 'shield' as const,
              name: '免死金牌',
              desc: '本回合踩雷不扣电量不断连',
              price: ITEM_PRICES.shield,
              owned: state.game.items.shield,
              icon: Shield,
              color: 'text-[#2563EB] bg-[#EFF6FF]',
            },
          ].map((item) => {
            const Icon = item.icon
            const canBuy = state.game.coins >= item.price
            return (
              <div
                key={item.key}
                className="rounded-2xl bg-[#F6F3EC] border border-[#E7E1D6] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#18221D]">{item.name}</h4>
                      <p className="text-[11px] text-[#78716C]">背包现有 ×{item.owned}</p>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#57534E]">{item.desc}</p>
                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuyItem(item.key)}
                  className="w-full py-2 rounded-xl bg-[#18221D] hover:bg-[#26352E] disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {item.price} 金币兑换 +1
                </button>
              </div>
            )
          })}
        </div>
      </section>

      {/* 🎭 16 大社死与封神结局图鉴墙（点击任意已解锁结局直接生成可晒单卡 PNG！） */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#DC2626]" />
              社死与封神结局图鉴（收集可晒单卡）
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              故意选错踩雷也能解锁爆笑社死 Bad Ending！点击已解锁结局立即生成高清带二维码单卡发群
            </p>
          </div>
          <span className="text-xs font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 rounded-full tabular-nums">
            已收集 {state.game.unlockedEndings.length} / {ENDING_DEFS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ENDING_DEFS.map((ending) => {
            const owned = unlockedEndingsSet.has(ending.id)
            const isBad = ending.kind === 'bad'
            return (
              <button
                key={ending.id}
                type="button"
                disabled={!owned}
                onClick={() => {
                  if (!owned) return
                  const url = generateEndingPosterDataUrl(ending)
                  setEndingPoster({ ending, url })
                }}
                className={`text-left rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2 ${
                  owned
                    ? isBad
                      ? 'bg-[#FEF2F2] border-[#FCA5A5] hover:border-[#DC2626] cursor-pointer shadow-2xs'
                      : 'bg-[#ECFDF5] border-[#6EE7B7] hover:border-[#059669] cursor-pointer shadow-2xs'
                    : 'bg-[#F6F3EC]/70 border-[#EDE7DB] opacity-65 cursor-default'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-2xl ${owned ? '' : 'grayscale'}`}>
                      {owned ? ending.emoji : '❓'}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                        !owned
                          ? 'bg-[#E7E1D6] text-[#78716C]'
                          : isBad
                            ? 'bg-[#DC2626] text-white'
                            : ending.kind === 'secret'
                              ? 'bg-[#F59E0B] text-[#111]'
                              : 'bg-[#059669] text-white'
                      }`}
                    >
                      {ending.code}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-[#18221D] mt-2 leading-snug">
                    {owned ? `《${ending.title}》` : '未解锁结局'}
                  </p>
                  <p className="text-[10px] text-[#57534E] mt-1 leading-relaxed">
                    {owned ? ending.subtitle : `解锁条件：${ending.triggerHint}`}
                  </p>
                </div>

                {owned && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#18221D] pt-1 border-t border-black/6">
                    <ImageIcon className="w-3 h-3" />
                    点击生成单卡 PNG
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* 成就勋章墙 */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#D97706]" />
            成就勋章墙
          </h3>
          <span className="text-xs font-bold text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full tabular-nums">
            已点亮 {state.game.unlockedBadges.length} / {BADGE_DEFS.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {BADGE_DEFS.map((b) => {
            const owned = unlockedSet.has(b.id)
            return (
              <div
                key={b.id}
                className={`rounded-2xl p-3 border transition-all ${
                  owned
                    ? 'bg-[#FFFBEB] border-[#FDE68A]'
                    : 'bg-[#F6F3EC]/70 border-[#EDE7DB] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-2xl ${owned ? '' : 'grayscale'}`}>{b.emoji}</span>
                  {!owned && <Lock className="w-3.5 h-3.5 text-[#A8A29E]" />}
                </div>
                <p className="text-xs font-bold text-[#18221D] mt-2">{b.name}</p>
                <p className="text-[10px] text-[#78716C] mt-0.5 leading-snug">{b.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* 错题本卡片 */}
      <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
              错题复仇本
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FFF7ED] text-[#EA580C] tabular-nums">
                {wrongItems.length} 题
              </span>
            </h3>
            <p className="text-xs text-[#78716C] mt-1">
              得分 &lt; 8 分自动入库，在错题重练中连续 2 次答对后自动移出
            </p>
          </div>
          <button
            type="button"
            onClick={onStartWrongBook}
            disabled={wrongItems.length === 0}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              wrongItems.length > 0
                ? 'bg-[#EA580C] hover:bg-[#C2410C] text-white cursor-pointer'
                : 'bg-[#F1ECE2] text-[#A8A29E] cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            开始错题复仇
          </button>
        </div>

        {wrongItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#F1ECE2]">
            {wrongItems.slice(0, 6).map((item) => {
              const q = questionMap.get(item.questionId)
              if (!q) return null
              return (
                <div
                  key={item.questionId}
                  className="rounded-xl bg-[#F6F3EC] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#18221D] truncate">
                      {q.scene}：{q.herMessage}
                    </p>
                    <p className="text-[11px] text-[#78716C]">{q.domain} · {q.stage}</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#EA580C] tabular-nums">
                    连对 {item.correctStreak}/2
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* 数据统计双栏 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#059669]" />
            各类型回复正确率
          </h3>
          <div className="space-y-3">
            {tagStats.map((item) => (
              <div key={item.tag} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#18221D]">{item.tag}</span>
                  <span className="text-[#78716C] tabular-nums">
                    {item.total > 0 ? `${item.accuracy}%（${item.total}题）` : '暂无记录'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#F1ECE2] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#07C160] transition-all duration-500"
                    style={{ width: `${item.total > 0 ? item.accuracy : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#D97706]" />
              近 7 天练习趋势
            </h3>
            <span className="text-xs text-[#78716C]">柱高 = 答题数</span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {trend.map((day) => {
              const heightPct = day.count > 0 ? Math.max(12, Math.round((day.count / maxDayCount) * 100)) : 4
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-semibold text-[#57534E] tabular-nums">
                    {day.count > 0 ? `${day.count}` : ''}
                  </span>
                  <div className="w-full max-w-[32px] flex-1 flex items-end">
                    <div
                      title={`${day.date}：${day.count} 题，正确率 ${day.accuracy}%`}
                      className={`w-full rounded-t-lg transition-all duration-500 ${
                        day.count > 0 ? 'bg-[#18221D]' : 'bg-[#EDE7DB]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#78716C]">{day.label}</span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* 练习设置 + 数据导入导出 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 space-y-5">
          <h3 className="text-base font-bold text-[#18221D] flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#57534E]" />
            游戏与练习设置
          </h3>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#57534E] block">
              同题 PK 战书显示昵称（发战书链接给好友时展示）
            </label>
            <input
              type="text"
              maxLength={12}
              value={state.nickname}
              onChange={(e) => onUpdateNickname(e.target.value)}
              placeholder="输入你的名字或微信昵称（最多 12 字）"
              className="w-full rounded-xl bg-[#F6F3EC] border border-[#E7E1D6] px-3.5 py-2.5 text-sm font-semibold text-[#18221D] focus:outline-none focus:border-[#07C160]"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#57534E]">每日打卡目标题量</p>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onUpdateSettings({ dailyGoal: num })}
                  className={`py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    state.settings.dailyGoal === num
                      ? 'bg-[#18221D] text-[#A7F3D0]'
                      : 'bg-[#F6F3EC] text-[#57534E] hover:bg-[#EDE7DB]'
                  }`}
                >
                  {num} 题
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#57534E]">聊天风格偏好</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: 'introvert' as const, label: '🌿 i人低耗能' },
                { val: 'all' as const, label: '✨ 全风格' },
                { val: 'extrovert' as const, label: '⚡ e人玩梗' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onUpdateSettings({ personaPreference: opt.val })}
                  className={`py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    state.settings.personaPreference === opt.val
                      ? 'bg-[#18221D] text-[#A7F3D0]'
                      : 'bg-[#F6F3EC] text-[#57534E] hover:bg-[#EDE7DB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#57534E]">日常出题难度筛选</p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: 0 as const, label: '混合' },
                { val: 1 as const, label: '难度 1' },
                { val: 2 as const, label: '难度 2' },
                { val: 3 as const, label: '难度 3' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onUpdateSettings({ difficultyFilter: opt.val })}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    state.settings.difficultyFilter === opt.val
                      ? 'bg-[#07C160] text-[#0D1A12]'
                      : 'bg-[#F6F3EC] text-[#57534E] hover:bg-[#EDE7DB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#F1ECE2]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#18221D]">15 秒实战反应计时</p>
                <p className="text-[11px] text-[#78716C]">快速秒回触发额外 +8 XP 极速奖励</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ timedMode: !state.settings.timedMode })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  state.settings.timedMode
                    ? 'bg-[#07C160] text-[#0D1A12]'
                    : 'bg-[#EDE7DB] text-[#57534E]'
                }`}
              >
                {state.settings.timedMode ? '已开启' : '已关闭'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#18221D]">互动游戏音效</p>
                <p className="text-[11px] text-[#78716C]">微信收发提示音、连击和弦与社死警报音</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !state.settings.soundEnabled })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  state.settings.soundEnabled
                    ? 'bg-[#07C160] text-[#0D1A12]'
                    : 'bg-[#EDE7DB] text-[#57534E]'
                }`}
              >
                {state.settings.soundEnabled ? '已开启' : '已静音'}
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[#18221D]">本地存档备份与迁移</h3>
            <p className="text-xs text-[#78716C] leading-relaxed">
              你的段位 XP、社交金币、勋章墙、错题本与梗库全部保存在本机浏览器。换手机前可一键导出 JSON 存档，随时无缝恢复。
            </p>
          </div>

          {importNotice && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                importNotice.type === 'success'
                  ? 'bg-[#ECFDF5] text-[#065F46]'
                  : 'bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              {importNotice.text}
            </div>
          )}

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => exportStateAsJson(state)}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#18221D] hover:bg-[#26352E] text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4 text-[#07C160]" />
                导出存档
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F6F3EC] hover:bg-[#EDE7DB] border border-[#E7E1D6] text-[#18221D] text-sm font-semibold cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-[#57534E]" />
                导入恢复
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('确定清空本地所有段位、金币、勋章、记录与梗库吗？此操作不可撤销。')) {
                  onResetAll()
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium text-[#A8A29E] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              重置本地全部存档
            </button>
          </div>
        </section>
      </div>
      <PosterModal
        open={endingPoster !== null}
        title={
          endingPoster
            ? `${endingPoster.ending.kind === 'bad' ? '社死结局单卡' : '封神结局单卡'} · ${endingPoster.ending.code}`
            : '结局收藏单卡'
        }
        imageDataUrl={endingPoster?.url ?? null}
        fileName={
          endingPoster ? `接梗练习室-结局-${endingPoster.ending.code}.png` : '接梗练习室-结局.png'
        }
        shareCopyText={endingPoster?.ending.shareRoast}
        onClose={() => setEndingPoster(null)}
      />
    </div>
  )
}
