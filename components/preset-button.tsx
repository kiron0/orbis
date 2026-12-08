"use client"

import { memo, useEffect, useRef, useState } from "react"

import type { PatternPreset } from "@/lib/presets"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

interface PresetButtonProps {
  preset: PatternPreset
  isActive: boolean
  onSelect: (preset: PatternPreset) => void
}

const PREVIEW_SIZE = 48

function drawPatternPreview(canvas: HTMLCanvasElement, k: number, n: number) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const size = PREVIEW_SIZE
  canvas.width = size * dpr
  canvas.height = size * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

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
  const [isPainted, setIsPainted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const previewN = Math.min(preset.n, 80)
    drawPatternPreview(canvas, preset.k, previewN)
    setIsPainted(true)
  }, [preset.k, preset.n])

  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      className={cn(
        "group relative flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all duration-200",
        isActive
          ? "border-cyan-500/50 bg-cyan-500/10 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          : "border-black/10 bg-neutral-50 hover:border-black/20 hover:bg-neutral-100 dark:border-white/5 dark:bg-white/[0.02] dark:hover:border-white/15 dark:hover:bg-white/[0.05]"
      )}
    >
      <div className="relative h-12 w-12 shrink-0">
        {!isPainted && (
          <Skeleton className="absolute inset-0 rounded-lg bg-neutral-200/50 dark:bg-white/[0.06]" />
        )}
        <canvas
          ref={canvasRef}
          className={cn(
            "h-12 w-12 rounded-lg transition-opacity duration-200",
            isPainted ? "opacity-100" : "opacity-0"
          )}
          style={{ width: 48, height: 48 }}
        />
      </div>
      <span className="text-[10px] font-medium text-neutral-500 group-hover:text-neutral-700 dark:text-white/80 dark:group-hover:text-white/95">
        {preset.name}
      </span>
    </button>
  )
})
