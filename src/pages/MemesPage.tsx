import React, { useMemo, useState } from 'react'
import {
  BookMarked,
  Check,
  Copy,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { HUMOR_TAGS, HumorTag, MemeItem } from '../types'
import { PosterModal } from '../components/PosterModal'
import { generateMemeCardFromItem } from '../utils/posterGenerator'

interface MemesPageProps {
  memes: MemeItem[]
  onAddManualMeme: (payload: { text: string; scene: string; tags: HumorTag[] }) => void
  onDeleteMeme: (id: string) => void
}

export const MemesPage: React.FC<MemesPageProps> = ({
  memes,
  onAddManualMeme,
  onDeleteMeme,
}) => {
  const [activeTag, setActiveTag] = useState<'全部' | HumorTag>('全部')
  const [query, setQuery] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [posterInfo, setPosterInfo] = useState<{ url: string; scene: string; copy: string } | null>(
    null
  )

  // 手动添加表单
  const [newText, setNewText] = useState('')
  const [newScene, setNewScene] = useState('')
  const [newTags, setNewTags] = useState<HumorTag[]>(['接梗'])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return memes
      .filter((m) => {
        if (activeTag !== '全部' && !m.tags.includes(activeTag)) return false
        if (!q) return true
        return (
          m.text.toLowerCase().includes(q) ||
          m.scene.toLowerCase().includes(q) ||
          (m.note?.toLowerCase().includes(q) ?? false)
        )
      })
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [memes, activeTag, query])

  const handleCopy = async (item: MemeItem) => {
    try {
      await navigator.clipboard.writeText(item.text)
    } catch {
      // 兼容非 HTTPS 环境 fallback
      const textarea = document.createElement('textarea')
      textarea.value = item.text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    setCopiedId(item.id)
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800)
  }

  const toggleNewTag = (tag: HumorTag) => {
    setNewTags((prev) =>
      prev.includes(tag)
        ? prev.length > 1
          ? prev.filter((t) => t !== tag)
          : prev
        : [...prev, tag]
    )
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newText.trim()) return
    onAddManualMeme({
      text: newText.trim(),
      scene: newScene.trim() || '日常通用',
      tags: newTags,
    })
    setNewText('')
    setNewScene('')
    setNewTags(['接梗'])
    setShowAddModal(false)
  }

  return (
    <div className="space-y-5">
      {/* 头部 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#18221D]">我的梗库</h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            收藏高分回复或随时记录自己的灵感金句，实战聊天一键复制
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#18221D] hover:bg-[#26352E] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#07C160]" />
          手动添加好句子
        </button>
      </div>

      {/* 搜索与类型筛选 */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索句子、适用场景或点评..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFDF9] border border-[#E7E1D6] text-sm text-[#18221D] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#07C160]"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['全部', ...HUMOR_TAGS] as const).map((tag) => {
            const active = activeTag === tag
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#07C160] text-[#0D1A12] font-semibold'
                    : 'bg-[#FFFDF9] border border-[#E7E1D6] text-[#57534E] hover:bg-[#F1ECE2]'
                }`}
              >
                {tag}
              </button>
            )
          })}
        </div>
      </div>

      {/* 列表 */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFDF9] border border-dashed border-[#D6CFC2] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F6F3EC] text-[#A8A29E] flex items-center justify-center mx-auto">
            <BookMarked className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-[#18221D]">
            {memes.length === 0 ? '梗库还是空的' : '没有找到匹配的句子'}
          </p>
          <p className="text-xs text-[#78716C] max-w-xs mx-auto">
            {memes.length === 0
              ? '答题后点击任意选项的「收藏到梗库」，或点右上角手动记录你的私藏好回复'
              : '试试切换幽默类型标签或清空搜索关键词'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const copied = copiedId === item.id
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-[#FFFDF9] border border-[#E7E1D6] p-5 flex flex-col justify-between gap-4 hover:shadow-sm transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#F5F0E6] text-[#57534E]">
                      {item.scene}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-[15px] font-medium text-[#18221D] leading-relaxed">
                    “{item.text}”
                  </p>

                  {item.note && (
                    <p className="text-xs text-[#78716C] bg-[#F6F3EC] rounded-xl px-3 py-2 leading-relaxed">
                      {item.note}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#F1ECE2]">
                  <span className="text-[11px] text-[#A8A29E]">
                    {item.isManual ? '手动收录' : '题库收藏'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const url = generateMemeCardFromItem(item)
                        setPosterInfo({
                          url,
                          scene: item.scene,
                          copy: `【高情商抄作业 · ${item.scene}】\n“${item.text}”\n—— 收藏自「接梗练习室」`,
                        })
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] border border-[#A7F3D0] transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      金句图
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                        copied
                          ? 'bg-[#07C160] text-white'
                          : 'bg-[#F1ECE2] hover:bg-[#E7E1D6] text-[#18221D]'
                      }`}
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          已复制
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          一键复制
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMeme(item.id)}
                      aria-label="删除"
                      className="p-1.5 rounded-lg text-[#A8A29E] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* 手动添加弹窗 */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleCreate}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#18221D]">手动收录好句子</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[#78716C] hover:bg-[#F1ECE2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#57534E]">回复句子 *</label>
              <textarea
                rows={3}
                required
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="例如：需要我远程给你老板写份差评吗？我文笔还行"
                className="w-full rounded-xl bg-[#F6F3EC] border border-[#E7E1D6] px-3.5 py-2.5 text-sm text-[#18221D] focus:outline-none focus:border-[#07C160]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#57534E]">适用场景 *</label>
              <input
                type="text"
                required
                value={newScene}
                onChange={(e) => setNewScene(e.target.value)}
                placeholder="例如：她说累/加班、被拒后回应"
                className="w-full rounded-xl bg-[#F6F3EC] border border-[#E7E1D6] px-3.5 py-2.5 text-sm text-[#18221D] focus:outline-none focus:border-[#07C160]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#57534E]">幽默/表达类型（可多选）</label>
              <div className="flex flex-wrap gap-2">
                {HUMOR_TAGS.map((tag) => {
                  const active = newTags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleNewTag(tag)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#18221D] text-[#A7F3D0]'
                          : 'bg-[#F6F3EC] text-[#57534E] hover:bg-[#EDE7DB]'
                      }`}
                    >
                      #{tag}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 rounded-xl bg-[#F1ECE2] text-[#57534E] text-sm font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-[#07C160] hover:bg-[#06AD56] text-[#0D1A12] text-sm font-bold cursor-pointer"
              >
                保存到梗库
              </button>
            </div>
          </form>
        </div>
      )}
      <PosterModal
        open={posterInfo !== null}
        title="高情商神回复金句卡"
        imageDataUrl={posterInfo?.url ?? null}
        fileName={`接梗练习室-金句卡.png`}
        shareCopyText={posterInfo?.copy}
        onClose={() => setPosterInfo(null)}
      />
    </div>
  )
}
