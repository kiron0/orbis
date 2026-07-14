"use client"

import { memo, useRef, useEffect } from "react"
import type { ChordPreset } from "@/lib/presets"

interface PresetButtonProps {
  preset: ChordPreset
  isActive: boolean
  onSelect: (preset: ChordPreset) => void
}

function drawMiniChord(canvas: HTMLCanvasElement, k: number, n: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1
  const size = canvas.offsetWidth
  canvas.width = size * dpr
  canvas.height = size * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  ctx.fillStyle = "rgba(0, 0, 0, 0)"
  ctx.clearRect(0, 0, size, size)

  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.4

  const points: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius])
  }

  ctx.lineWidth = 0.5
  ctx.globalAlpha = 0.5

  for (let i = 0; i < n; i++) {
    const raw = Math.round((i * k) % n)
    const target = ((raw % n) + n) % n
    if (!points[i] || !points[target]) continue
    const t = i / n
    const r = Math.round(6 + (168 - 6) * t)
    const g = Math.round(182 + (85 - 182) * t)
    const b = Math.round(212 + (247 - 212) * t)
    ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`

    ctx.beginPath()
    ctx.moveTo(points[i][0], points[i][1])
    ctx.lineTo(points[target][0], points[target][1])
    ctx.stroke()
  }
}

export const PresetButton = memo(function PresetButton({
  preset,
  isActive,
  onSelect,
}: PresetButtonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      // Use fewer points for preview
      const previewN = Math.min(preset.n, 80)
      drawMiniChord(canvasRef.current, preset.k, previewN)
    }
  }, [preset.k, preset.n])

  return (
    <button
      onClick={() => onSelect(preset)}
      className={`group relative flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all duration-200 ${
        isActive
          ? "border-cyan-500/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          : "border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05]"
      }`}
    >
      <canvas
        ref={canvasRef}
        className="h-12 w-12 rounded-lg"
        style={{ width: 48, height: 48 }}
      />
      <span className="text-[10px] font-medium text-white/60 group-hover:text-white/80">
        {preset.name}
      </span>
    </button>
  )
})
