"use client"

import {
  useRef,
  useEffect,
  useCallback,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react"
import type { ChordState } from "@/hooks/use-chord"

export interface ChordCanvasHandle {
  exportPNG: () => void
  exportSVG: () => void
}

interface ChordCanvasProps {
  state: ChordState
}

interface Transform {
  x: number
  y: number
  scale: number
}

/** Parse hex color once, return [r, g, b] 0-255 */
function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

const ChordCanvas = forwardRef<ChordCanvasHandle, ChordCanvasProps>(
  function ChordCanvas({ state }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const ctxRef = useRef<CanvasRenderingContext2D | null>(null)

    // Store transform in a ref — no React re-render on pan/zoom, direct RAF draw
    const transformRef = useRef<Transform>({ x: 0, y: 0, scale: 1 })
    // Mirror to state only for UI display (reset button)
    const [showReset, setShowReset] = useState(false)

    // Store state in ref so draw() always gets latest without useCallback deps
    const stateRef = useRef(state)
    stateRef.current = state

    // Canvas physical size (set on resize, not every draw)
    const sizeRef = useRef({ width: 0, height: 0, dpr: 1 })
    const pointsRef = useRef({
      n: 0,
      radius: 0,
      xs: new Float32Array(0),
      ys: new Float32Array(0),
    })
    const colorsRef = useRef({
      start: "",
      end: "",
      bands: 0,
      colors: [] as string[],
    })

    // RAF handle
    const rafRef = useRef<number | null>(null)
    // Track if a redraw is already scheduled
    const dirtyRef = useRef(true)

    // ── Resize: only reconfigure canvas when container changes size ──────────
    const handleResize = useCallback((width: number, height: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctxRef.current = canvas.getContext("2d", { alpha: false }) ?? null
      sizeRef.current = { width, height, dpr }
      dirtyRef.current = true
    }, [])

    // ── Core draw — runs inside RAF, uses refs (no closure deps) ─────────────
    const drawFrame = useCallback(() => {
      const ctx = ctxRef.current
      const { width, height, dpr } = sizeRef.current
      if (!ctx || width === 0 || height === 0) return

      const s = stateRef.current
      const tf = transformRef.current

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Background — plain fill (skip radial gradient: ~2ms saved per frame)
      ctx.fillStyle = "#09090b"
      ctx.fillRect(0, 0, width, height)

      ctx.save()

      const centerX = width / 2 + tf.x
      const centerY = height / 2 + tf.y
      ctx.translate(centerX, centerY)
      ctx.scale(tf.scale, tf.scale)

      const radius = Math.min(width, height) * 0.4
      const {
        k,
        n,
        colorStart,
        colorEnd,
        opacity,
        lineWidth,
        glowEnabled,
        glowIntensity,
        showPoints,
      } = s

      // Coordinates only change with n or viewport radius. Reuse during animation.
      const TWO_PI = Math.PI * 2
      if (pointsRef.current.n !== n || pointsRef.current.radius !== radius) {
        const xs = new Float32Array(n)
        const ys = new Float32Array(n)
        const step = TWO_PI / n
        const cosStep = Math.cos(step)
        const sinStep = Math.sin(step)
        let x = 0
        let y = -1

        for (let i = 0; i < n; i++) {
          xs[i] = x * radius
          ys[i] = y * radius
          const nextX = x * cosStep - y * sinStep
          y = x * sinStep + y * cosStep
          x = nextX
        }
        pointsRef.current = { n, radius, xs, ys }
      }
      const { xs, ys } = pointsRef.current

      // Circle outline
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, TWO_PI)
      ctx.strokeStyle = "rgba(255,255,255,0.04)"
      ctx.lineWidth = 1
      ctx.shadowBlur = 0
      ctx.stroke()

      ctx.lineWidth = lineWidth
      ctx.globalAlpha = opacity

      if (glowEnabled) {
        ctx.shadowBlur = glowIntensity
      }

      // Batch lines by color band (NUM_BANDS paths instead of n paths)
      // Reduces draw calls from n → NUM_BANDS
      const NUM_BANDS = Math.min(n, 64)
      const bandSize = n / NUM_BANDS
      const colorCache = colorsRef.current

      if (
        colorCache.start !== colorStart ||
        colorCache.end !== colorEnd ||
        colorCache.bands !== NUM_BANDS
      ) {
        const [r1, g1, b1] = parseHex(colorStart)
        const [r2, g2, b2] = parseHex(colorEnd)
        const dr = r2 - r1
        const dg = g2 - g1
        const db = b2 - b1
        const colors = Array.from({ length: NUM_BANDS }, (_, band) => {
          const t = band / NUM_BANDS
          return `rgb(${(r1 + dr * t) | 0},${(g1 + dg * t) | 0},${(b1 + db * t) | 0})`
        })
        colorsRef.current = {
          start: colorStart,
          end: colorEnd,
          bands: NUM_BANDS,
          colors,
        }
      }

      const colors = colorsRef.current.colors

      for (let band = 0; band < NUM_BANDS; band++) {
        const color = colors[band]

        ctx.strokeStyle = color
        if (glowEnabled) ctx.shadowColor = color

        const iStart = (band * bandSize) | 0
        const iEnd = ((band + 1) * bandSize) | 0

        ctx.beginPath()
        for (let i = iStart; i < iEnd; i++) {
          const raw = (i * k) % n
          // safe positive modulo without Math.round to avoid out-of-bounds
          let target = raw | 0
          if (target < 0) target = (target + n) | 0
          if (target >= n) target = n - 1

          ctx.moveTo(xs[i], ys[i])
          ctx.lineTo(xs[target], ys[target])
        }
        ctx.stroke()
      }

      ctx.globalAlpha = 1
      ctx.shadowBlur = 0

      if (showPoints) {
        const ptR = Math.max(1.5, 3 / tf.scale)
        ctx.fillStyle = "rgba(255,255,255,0.7)"
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const x = xs[i]
          const y = ys[i]
          ctx.moveTo(x + ptR, y)
          ctx.arc(x, y, ptR, 0, TWO_PI)
        }
        ctx.fill()
      }

      ctx.restore()
    }, [])

    // ── RAF loop — only draws when dirty ─────────────────────────────────────
    const scheduleFrame = useCallback(() => {
      if (rafRef.current !== null) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        if (dirtyRef.current) {
          dirtyRef.current = false
          drawFrame()
        }
      })
    }, [drawFrame])

    const markDirty = useCallback(() => {
      dirtyRef.current = true
      scheduleFrame()
    }, [scheduleFrame])

    // Redraw when state changes
    useEffect(() => {
      markDirty()
    }, [state, markDirty])

    // Resize observer
    useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (!entry) return
        const { width, height } = entry.contentRect
        handleResize(width, height)
        markDirty()
      })
      observer.observe(container)

      // Initial size
      const rect = container.getBoundingClientRect()
      handleResize(rect.width, rect.height)
      markDirty()

      return () => observer.disconnect()
    }, [handleResize, markDirty])

    // Cleanup RAF on unmount
    useEffect(() => {
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      }
    }, [])

    useImperativeHandle(ref, () => ({
      exportPNG() {
        const canvas = canvasRef.current
        if (!canvas) return
        const link = document.createElement("a")
        link.download = `orbis-k${stateRef.current.k.toFixed(2)}-n${stateRef.current.n}.png`
        link.href = canvas.toDataURL("image/png")
        link.click()
      },
      exportSVG() {
        const { width, height } = sizeRef.current
        if (width === 0 || height === 0) return

        const s = stateRef.current
        const tf = transformRef.current
        const radius = Math.min(width, height) * 0.4
        const points = Array.from({ length: s.n }, (_, i) => {
          const angle = (Math.PI * 2 * i) / s.n - Math.PI / 2
          return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const
        })
        const [r1, g1, b1] = parseHex(s.colorStart)
        const [r2, g2, b2] = parseHex(s.colorEnd)
        const bands = Math.min(s.n, 64)
        const bandSize = s.n / bands
        const lines: string[] = []

        for (let band = 0; band < bands; band++) {
          const t = band / bands
          const color = `rgb(${(r1 + (r2 - r1) * t) | 0},${(g1 + (g2 - g1) * t) | 0},${(b1 + (b2 - b1) * t) | 0})`
          const start = (band * bandSize) | 0
          const end = ((band + 1) * bandSize) | 0

          for (let i = start; i < end; i++) {
            let target = ((i * s.k) % s.n) | 0
            if (target < 0) target = (target + s.n) | 0
            if (target >= s.n) target = s.n - 1
            lines.push(
              `<line x1="${points[i][0]}" y1="${points[i][1]}" x2="${points[target][0]}" y2="${points[target][1]}" stroke="${color}" />`
            )
          }
        }

        const pointRadius = Math.max(1.5, 3 / tf.scale)
        const pointElements = s.showPoints
          ? points
              .map(
                ([x, y]) =>
                  `<circle cx="${x}" cy="${y}" r="${pointRadius}" fill="rgba(255,255,255,0.7)" />`
              )
              .join("")
          : ""
        const filter = s.glowEnabled
          ? `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s.glowIntensity / 2}" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
          : ""
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#09090b"/>${filter}<g transform="translate(${width / 2 + tf.x} ${height / 2 + tf.y}) scale(${tf.scale})"><circle r="${radius}" fill="none" stroke="rgba(255,255,255,0.04)"/><g fill="none" stroke-width="${s.lineWidth}" opacity="${s.opacity}"${s.glowEnabled ? ' filter="url(#glow)"' : ""}>${lines.join("")}</g>${pointElements}</g></svg>`
        const url = URL.createObjectURL(
          new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
        )
        const link = document.createElement("a")
        link.download = `orbis-k${s.k.toFixed(2)}-n${s.n}.svg`
        link.href = url
        link.click()
        URL.revokeObjectURL(url)
      },
    }))

    // ── Input handlers — mutate ref directly, no setState ────────────────────
    const isPanning = useRef(false)
    const panStart = useRef({ x: 0, y: 0 })
    const lastPinchDist = useRef<number | null>(null)

    const handleWheel = useCallback(
      (e: React.WheelEvent) => {
        e.preventDefault()
        const factor = e.deltaY > 0 ? 0.93 : 1.07
        const tf = transformRef.current
        const next = Math.max(0.1, Math.min(20, tf.scale * factor))
        transformRef.current = { ...tf, scale: next }
        setShowReset(true)
        markDirty()
      },
      [markDirty]
    )

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
      if (e.button !== 0) return
      isPanning.current = true
      panStart.current = { x: e.clientX, y: e.clientY }
      ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    }, [])

    const handlePointerMove = useCallback(
      (e: React.PointerEvent) => {
        if (!isPanning.current) return
        const dx = e.clientX - panStart.current.x
        const dy = e.clientY - panStart.current.y
        panStart.current = { x: e.clientX, y: e.clientY }
        const tf = transformRef.current
        transformRef.current = { ...tf, x: tf.x + dx, y: tf.y + dy }
        setShowReset(true)
        markDirty()
      },
      [markDirty]
    )

    const handlePointerUp = useCallback(() => {
      isPanning.current = false
    }, [])

    const handleTouchMove = useCallback(
      (e: React.TouchEvent) => {
        if (e.touches.length !== 2) return
        e.preventDefault()
        const dx = e.touches[0].clientX - e.touches[1].clientX
        const dy = e.touches[0].clientY - e.touches[1].clientY
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (lastPinchDist.current !== null) {
          const tf = transformRef.current
          const next = Math.max(
            0.1,
            Math.min(20, tf.scale * (dist / lastPinchDist.current))
          )
          transformRef.current = { ...tf, scale: next }
          setShowReset(true)
          markDirty()
        }
        lastPinchDist.current = dist
      },
      [markDirty]
    )

    const handleTouchEnd = useCallback(() => {
      lastPinchDist.current = null
    }, [])

    const resetView = useCallback(() => {
      transformRef.current = { x: 0, y: 0, scale: 1 }
      setShowReset(false)
      markDirty()
    }, [markDirty])

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden"
        style={{ touchAction: "none" }}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />

        <div className="pointer-events-none absolute bottom-4 left-4 font-mono text-xs text-white/30 select-none">
          k = {state.k.toFixed(3)} &nbsp;·&nbsp; n = {state.n}
        </div>

        {showReset && (
          <button
            onClick={resetView}
            className="absolute right-4 bottom-4 rounded-lg border border-white/25 bg-zinc-800/90 px-3 py-1.5 font-mono text-xs text-white/90 backdrop-blur-md transition-colors hover:bg-zinc-700 hover:text-white"
          >
            Reset View
          </button>
        )}
      </div>
    )
  }
)

export default ChordCanvas
