import React from 'react'
import { RadarScores } from '../types'
import { RADAR_AXES } from '../utils/personaExam'

interface RadarChartProps {
  radar: RadarScores
  size?: number
  accentColor?: string
  dark?: boolean
}

/** 轻量零依赖 SVG 五维社交能力雷达图（适配暗色战报卡与浅色卡片） */
export const RadarChart: React.FC<RadarChartProps> = ({
  radar,
  size = 220,
  accentColor = '#07C160',
  dark = true,
}) => {
  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.33
  const rings = [0.25, 0.5, 0.75, 1]

  const getPoint = (axisIdx: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (axisIdx * 2 * Math.PI) / RADAR_AXES.length
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio]
  }

  const dataPoints = RADAR_AXES.map((axis, idx) =>
    getPoint(idx, Math.max(0.15, radar[axis.key] / 100))
  )
  const polygonStr = dataPoints.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  const gridStroke = dark ? 'rgba(255,255,255,0.14)' : 'rgba(24,34,29,0.12)'
  const labelColor = dark ? '#E7E5E4' : '#44403C'
  const scoreColor = dark ? '#34D399' : '#059669'

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto select-none overflow-visible"
      role="img"
      aria-label="五维社交能力雷达图"
    >
      {/* 同心五边形网格 */}
      {rings.map((r) => {
        const pts = RADAR_AXES.map((_, idx) => getPoint(idx, r))
          .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
          .join(' ')
        return (
          <polygon
            key={r}
            points={pts}
            fill="none"
            stroke={gridStroke}
            strokeWidth={r === 1 ? 1.3 : 1}
          />
        )
      })}

      {/* 轴线 */}
      {RADAR_AXES.map((axis, idx) => {
        const [x, y] = getPoint(idx, 1)
        return (
          <line
            key={axis.key}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke={gridStroke}
            strokeWidth={1}
          />
        )
      })}

      {/* 能力多边形填充 */}
      <polygon
        points={polygonStr}
        fill={accentColor}
        fillOpacity={dark ? 0.28 : 0.22}
        stroke={accentColor}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />

      {/* 顶点圆点 */}
      {dataPoints.map(([x, y], idx) => (
        <circle
          key={RADAR_AXES[idx].key}
          cx={x}
          cy={y}
          r={3.5}
          fill={dark ? '#FFFFFF' : accentColor}
          stroke={accentColor}
          strokeWidth={1.8}
        />
      ))}

      {/* 维度名称 + 数值标签 */}
      {RADAR_AXES.map((axis, idx) => {
        const [lx, ly] = getPoint(idx, 1.3)
        const val = radar[axis.key]
        return (
          <g key={axis.key} transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)})`}>
            <text
              textAnchor="middle"
              dominantBaseline="central"
              y={-6}
              fill={labelColor}
              fontSize={11}
              fontWeight={700}
            >
              {axis.label}
            </text>
            <text
              textAnchor="middle"
              dominantBaseline="central"
              y={9}
              fill={scoreColor}
              fontSize={10.5}
              fontWeight={800}
            >
              {val}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
