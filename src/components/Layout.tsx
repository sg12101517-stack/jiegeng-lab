import React from 'react'
import {
  BookMarked,
  Coins,
  Flame,
  Home,
  LayoutGrid,
  MessageCircleHeart,
  UserRound,
} from 'lucide-react'
import { GameProfile, TabKey } from '../types'
import { getLevelInfo } from '../utils/gamification'
import { BOSS_QUESTS } from '../data/bossQuests'

interface LayoutProps {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  streakDays: number
  todayCount: number
  dailyGoal: number
  wrongCount: number
  memeCount: number
  totalQuestions: number
  game: GameProfile
  children: React.ReactNode
}

const NAV_ITEMS: Array<{
  key: TabKey
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { key: 'home', label: '大厅', icon: Home },
  { key: 'scenes', label: '副本/场景', icon: LayoutGrid },
  { key: 'memes', label: '梗库', icon: BookMarked },
  { key: 'profile', label: '档案', icon: UserRound },
]

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  streakDays,
  todayCount,
  dailyGoal,
  wrongCount,
  memeCount,
  totalQuestions,
  game,
  children,
}) => {
  const progressPct = Math.min(100, Math.round((todayCount / Math.max(1, dailyGoal)) * 100))
  const levelInfo = getLevelInfo(game.xp)

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1F1D1A] flex flex-col lg:flex-row">
      {/* 桌面端左侧固定侧边栏 */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFDF9] border-r border-[#E7E1D6] px-5 py-6 justify-between z-20">
        <div className="space-y-5">
          {/* 品牌区 */}
          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-2xl bg-[#18221D] flex items-center justify-center shadow-sm">
              <MessageCircleHeart className="w-5 h-5 text-[#07C160]" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#18221D]">接梗练习室</h1>
              <p className="text-xs text-[#78716C]">高情商社交闯关剧场</p>
            </div>
          </div>

          {/* 玩家等级与经验 HUD 卡 */}
          <div className="rounded-2xl bg-[#18221D] text-white p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <span className="text-base">{levelInfo.emoji}</span>
                Lv.{levelInfo.level} {levelInfo.title}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FBBF24] tabular-nums">
                <Coins className="w-3.5 h-3.5" />
                {game.coins}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#07C160] to-[#FBBF24] transition-all duration-500"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/65 tabular-nums">
              <span>{game.xp} XP</span>
              <span className="inline-flex items-center gap-1 text-[#FDE68A]">
                <Flame className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                打卡 {streakDays} 天 · 今日 {todayCount}/{dailyGoal}
              </span>
            </div>
          </div>

          {/* 导航菜单 */}
          <nav className="space-y-1.5" aria-label="主导航">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key
              const badge =
                key === 'memes' && memeCount > 0
                  ? memeCount
                  : key === 'profile' && wrongCount > 0
                    ? wrongCount
                    : null
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onTabChange(key)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-[#18221D] text-white shadow-sm'
                      : 'text-[#57534E] hover:bg-[#F1ECE2] hover:text-[#18221D]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#07C160]' : ''}`} />
                    {label}
                  </span>
                  {badge !== null && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
                        active ? 'bg-white/15 text-white' : 'bg-[#EDE7DB] text-[#57534E]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* 底部信息 */}
        <div className="space-y-2 pt-4 border-t border-[#EDE7DB]">
          <div className="flex items-center justify-between text-[11px] text-[#78716C] px-1">
            <span>今日打卡进度</span>
            <span className="font-semibold text-[#059669] tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-[#EDE7DB] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#07C160] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="px-1 pt-1 text-xs text-[#78716C] flex items-center justify-between">
            <span>离线全场景题库</span>
            <span className="font-medium text-[#57534E] tabular-nums">
              {totalQuestions} 题 + {BOSS_QUESTS.length} Boss
            </span>
          </div>
        </div>
      </aside>

      {/* 移动端顶部游戏 HUD 栏 */}
      <header className="lg:hidden sticky top-0 z-20 bg-[#F6F3EC]/92 backdrop-blur-md border-b border-[#E7E1D6]/80 px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#18221D] flex items-center justify-center shrink-0">
            <MessageCircleHeart className="w-4 h-4 text-[#07C160]" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-sm tracking-tight text-[#18221D] block leading-tight">
              接梗练习室
            </span>
            <span className="text-[10px] font-semibold text-[#059669] block leading-tight">
              {levelInfo.emoji} Lv.{levelInfo.level} {levelInfo.title}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 rounded-full tabular-nums">
            <Coins className="w-3 h-3 text-[#D97706]" />
            {game.coins}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] bg-[#FFF7ED] border border-[#FED7AA] px-2 py-0.5 rounded-full tabular-nums">
            <Flame className="w-3 h-3 fill-[#F59E0B] text-[#D97706]" />
            {streakDays}天
          </span>
        </div>
      </header>

      {/* 主内容区域 */}
      <main className="flex-1 lg:pl-64 xl:pl-72 pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8">
          {children}
        </div>
      </main>

      {/* 移动端底部 Tab 导航 */}
      <nav
        aria-label="底部导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-[#E7E1D6] px-2 pt-1.5 pb-safe"
      >
        <div className="grid grid-cols-4 max-w-md mx-auto">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onTabChange(key)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors ${
                  active ? 'text-[#059669]' : 'text-[#78716C]'
                }`}
              >
                <div
                  className={`p-1 rounded-lg transition-colors ${
                    active ? 'bg-[#07C160]/12' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[11px] mt-0.5 ${active ? 'font-semibold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
