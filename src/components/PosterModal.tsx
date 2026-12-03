import React, { useState } from 'react'
import { Check, Copy, Download, Share2, X } from 'lucide-react'

interface PosterModalProps {
  open: boolean
  title: string
  subtitle?: string
  imageDataUrl: string | null
  fileName: string
  shareCopyText?: string
  onClose: () => void
}

/** 高清战报/金句海报预览弹窗（桌面一键下载 + 手机端长按图片直存发朋友圈/小红书） */
export const PosterModal: React.FC<PosterModalProps> = ({
  open,
  title,
  subtitle,
  imageDataUrl,
  fileName,
  shareCopyText,
  onClose,
}) => {
  const [copied, setCopied] = useState(false)

  if (!open || !imageDataUrl) return null

  const handleDownload = () => {
    const link = document.createElement('a')
    link.href = imageDataUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleCopyText = async () => {
    if (!shareCopyText) return
    try {
      await navigator.clipboard.writeText(shareCopyText)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = shareCopyText
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#FFFDF9] border border-[#E7E1D6] p-4 sm:p-5 shadow-2xl space-y-3.5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#18221D] flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-[#07C160]" />
              {title}
            </h3>
            <p className="text-[11px] text-[#78716C] mt-0.5">
              {subtitle ?? '电脑点下方保存高清 PNG · 手机可直接长按图片存相册发朋友圈 / 小红书'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="p-1.5 rounded-xl text-[#78716C] hover:bg-[#F1ECE2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#E7E1D6] bg-[#18221D] max-h-[62vh] flex items-center justify-center">
          <img
            src={imageDataUrl}
            alt={title}
            className="w-full h-auto max-h-[62vh] object-contain select-all"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#07C160] hover:bg-[#06AD56] text-[#0D1A12] font-bold text-sm shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            保存高清 PNG 海报
          </button>
          {shareCopyText && (
            <button
              type="button"
              onClick={handleCopyText}
              className="sm:w-auto inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-[#18221D] hover:bg-[#26352E] text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#07C160]" />
                  配文已复制
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#A7F3D0]" />
                  复制发圈配文
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
