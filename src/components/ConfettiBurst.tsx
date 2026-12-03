import React, { useEffect, useState } from 'react'

interface ConfettiBurstProps {
  trigger: number
  count?: number
}

interface Piece {
  id: number
  left: number
  color: string
  delay: number
  size: number
  rot: number
}

const COLORS = ['#07C160', '#F59E0B', '#FB7185', '#38BDF8', '#A78BFA', '#FDE047']

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ trigger, count = 26 }) => {
  const [pieces, setPieces] = useState<Piece[]>([])

  useEffect(() => {
    if (trigger <= 0) return
    const next: Piece[] = Array.from({ length: count }, (_, i) => ({
      id: trigger * 100 + i,
      left: 8 + Math.random() * 84,
      color: COLORS[i % COLORS.length],
      delay: Math.random() * 0.25,
      size: 6 + Math.random() * 6,
      rot: Math.random() * 360,
    }))
    setPieces(next)
    const timer = window.setTimeout(() => setPieces([]), 1600)
    return () => window.clearTimeout(timer)
  }, [trigger, count])

  if (pieces.length === 0) return null

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-0 rounded-xs"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  )
}
