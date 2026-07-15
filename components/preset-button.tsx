"use client"

import { memo, useEffect, useRef } from "react"

import type { PatternPreset } from "@/lib/presets"
import { cn } from "@/lib/utils"

interface PresetButtonProps {
  preset: PatternPreset
  isActive: boolean
  onSelect: (preset: PatternPreset) => void
}

function drawPatternPreview(canvas: HTMLCanvasElement, k: number, n: number) {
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

  const xs = new Float32Array(n)
  const ys = new Float32Array(n)
  const step = (2 * Math.PI) / n
  const cosStep = Math.cos(step)
  const sinStep = Math.sin(step)
  let x = 0
  let y = -1

  for (let i = 0; i < n; i++) {
    xs[i] = cx + x * radius
    ys[i] = cy + y * radius
    const nextX = x * cosStep - y * sinStep
    y = x * sinStep + y * cosStep
    x = nextX
  }

  ctx.lineWidth = 0.5
  ctx.globalAlpha = 0.5
  const gradient = ctx.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, "rgb(6, 182, 212)")
  gradient.addColorStop(1, "rgb(168, 85, 247)")
  ctx.strokeStyle = gradient
  ctx.beginPath()

  for (let i = 0; i < n; i++) {
    const target = ((i * k) % n) | 0
    ctx.moveTo(xs[i], ys[i])
    ctx.lineTo(xs[target], ys[target])
  }
  ctx.stroke()
}

export const PresetButton = memo(function PresetButton({
  preset,
  isActive,
  onSelect,
}: PresetButtonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (canvasRef.current) {
      const previewN = Math.min(preset.n, 80)
      drawPatternPreview(canvasRef.current, preset.k, previewN)
    }
  }, [preset.k, preset.n])

  return (
    <button
      onClick={() => onSelect(preset)}
      className={cn(
        "group relative flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all duration-200",
        isActive
          ? "border-cyan-500/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          : "border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05]"
      )}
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
