"use client"

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react"
import { siteConfig } from "@/config"
import { RotateCcw } from "lucide-react"

import { formatMultiplier } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { OrbisState } from "@/hooks/use-orbis"

export interface OrbisCanvasHandle {
  exportPNG: () => void
  exportSVG: () => void
}

interface OrbisCanvasProps {
  state: OrbisState
  sidebarOpen: boolean
  onKChange?: (k: number) => void
  isPreview?: boolean
  isDark?: boolean
}

const SIDEBAR_WIDTH = 340
const K_MAX = 200

function getDrawingArea(
  width: number,
  height: number,
  sidebarOpen: boolean,
  isPreview: boolean
) {
  const isMobile = width < 640
  const left = sidebarOpen && !isMobile ? Math.min(SIDEBAR_WIDTH, width) : 0
  const availableWidth = width - left
  const bottom =
    isMobile && !isPreview ? (sidebarOpen ? height * 0.3 + 88 : 72) : 0
  const availableHeight = height - bottom

  return {
    centerX: left + availableWidth / 2,
    centerY: availableHeight / 2,
    radius: Math.max(0, Math.min(availableWidth, availableHeight) * 0.4),
  }
}

interface Transform {
  x: number
  y: number
  scale: number
}

interface CirclePoints {
  n: number
  radius: number
  xs: Float32Array
  ys: Float32Array
}

interface TargetPoints {
  n: number
  k: number
  radius: number
  xs: Float32Array
  ys: Float32Array
}

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  if (h.length === 3) {
    return [
      parseInt(h[0] + h[0], 16) || 0,
      parseInt(h[1] + h[1], 16) || 0,
      parseInt(h[2] + h[2], 16) || 0,
    ]
  }
  return [
    parseInt(h.slice(0, 2), 16) || 0,
    parseInt(h.slice(2, 4), 16) || 0,
    parseInt(h.slice(4, 6), 16) || 0,
  ]
}

function cssColorToHex(color: string, fallback: string): string {
  if (/^#[\da-f]{6}$/i.test(color)) return color.toLowerCase()
  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const ctx = canvas.getContext("2d")
  if (!ctx) return fallback
  ctx.fillStyle = fallback
  ctx.fillRect(0, 0, 1, 1)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`
}

function createCirclePoints(n: number, radius: number): CirclePoints {
  const xs = new Float32Array(n)
  const ys = new Float32Array(n)
  const step = (Math.PI * 2) / n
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

  return { n, radius, xs, ys }
}

function createTargetPoints(
  n: number,
  k: number,
  points: CirclePoints,
  previous?: TargetPoints
): TargetPoints {
  const xs = previous?.n === n ? previous.xs : new Float32Array(n)
  const ys = previous?.n === n ? previous.ys : new Float32Array(n)

  for (let i = 0; i < n; i++) {
    const target = (i * k) % n
    const index = Math.floor(target)
    const next = index + 1 === n ? 0 : index + 1
    const mix = target - index
    xs[i] = points.xs[index] + (points.xs[next] - points.xs[index]) * mix
    ys[i] = points.ys[index] + (points.ys[next] - points.ys[index]) * mix
  }

  return { n, k, radius: points.radius, xs, ys }
}

const OrbisCanvas = forwardRef<OrbisCanvasHandle, OrbisCanvasProps>(
  function OrbisCanvas(
    { state, sidebarOpen, onKChange, isPreview = false, isDark = true },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const ctxRef = useRef<CanvasRenderingContext2D | null>(null)

    const transformRef = useRef<Transform>({ x: 0, y: 0, scale: 1 })
    const [showReset, setShowReset] = useState(false)
    const showResetRef = useRef(false)

    const updateShowReset = useCallback((next: boolean) => {
      if (showResetRef.current !== next) {
        showResetRef.current = next
        setShowReset(next)
      }
    }, [])

    const stateRef = useRef(state)
    stateRef.current = state
    const sidebarOpenRef = useRef(sidebarOpen)
    sidebarOpenRef.current = sidebarOpen
    const onKChangeRef = useRef(onKChange)
    onKChangeRef.current = onKChange
    const isDarkRef = useRef(isDark)
    isDarkRef.current = isDark
    const isPreviewRef = useRef(isPreview)
    isPreviewRef.current = isPreview
    const themeColorsRef = useRef({
      bg: isDark ? "#09090b" : "#ffffff",
      fg: isDark ? "#ffffff" : "#000000",
    })

    const resolveThemeColors = useCallback(() => {
      const dark = isDarkRef.current
      const target = canvasRef.current || document.documentElement
      const computed = getComputedStyle(target)
      themeColorsRef.current = {
        bg:
          computed.getPropertyValue("--background").trim() ||
          (dark ? "#09090b" : "#ffffff"),
        fg:
          computed.getPropertyValue("--foreground").trim() ||
          (dark ? "#ffffff" : "#000000"),
      }
    }, [])

    const animKRef = useRef(state.k)
    const lastSyncedKRef = useRef(state.k)

    const sizeRef = useRef({ width: 0, height: 0, dpr: 1 })
    const pointsRef = useRef<CirclePoints>({
      n: 0,
      radius: 0,
      xs: new Float32Array(0),
      ys: new Float32Array(0),
    })
    const targetsRef = useRef<TargetPoints>({
      n: 0,
      k: Number.NaN,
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

    const rafRef = useRef<number | null>(null)
    const resetRafRef = useRef<number | null>(null)

    const cancelResetAnimation = useCallback(() => {
      if (resetRafRef.current !== null) {
        cancelAnimationFrame(resetRafRef.current)
        resetRafRef.current = null
      }
    }, [])

    const handleResize = useCallback((width: number, height: number) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const prev = sizeRef.current
      if (prev.width === width && prev.height === height && prev.dpr === dpr) {
        return
      }
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctxRef.current = canvas.getContext("2d", { alpha: false }) ?? null
      sizeRef.current = { width, height, dpr }
    }, [])

    const drawFrame = useCallback(() => {
      const ctx = ctxRef.current
      if (!ctx) return
      const { width, height, dpr } = sizeRef.current
      if (width === 0 || height === 0) return

      const s = stateRef.current
      const tf = transformRef.current
      const k = s.isAnimating ? animKRef.current : s.k

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const { bg, fg } = themeColorsRef.current

      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      ctx.save()

      const drawingArea = getDrawingArea(
        width,
        height,
        sidebarOpenRef.current,
        isPreviewRef.current
      )
      const centerX = drawingArea.centerX + tf.x
      const centerY = drawingArea.centerY + tf.y
      ctx.translate(centerX, centerY)
      ctx.scale(tf.scale, tf.scale)

      const radius = drawingArea.radius
      const {
        n,
        colorStart,
        colorEnd,
        opacity,
        lineWidth,
        glowEnabled,
        glowIntensity,
        showPoints,
        showCircle,
      } = s

      const TWO_PI = Math.PI * 2
      if (pointsRef.current.n !== n || pointsRef.current.radius !== radius) {
        pointsRef.current = createCirclePoints(n, radius)
      }
      const { xs, ys } = pointsRef.current
      if (
        targetsRef.current.n !== n ||
        targetsRef.current.k !== k ||
        targetsRef.current.radius !== radius
      ) {
        targetsRef.current = createTargetPoints(
          n,
          k,
          pointsRef.current,
          targetsRef.current
        )
      }
      const targetXs = targetsRef.current.xs
      const targetYs = targetsRef.current.ys

      if (showCircle) {
        ctx.beginPath()
        ctx.arc(0, 0, radius, 0, TWO_PI)
        ctx.strokeStyle = fg
        ctx.globalAlpha = 0.35
        ctx.lineWidth = 1 / tf.scale
        ctx.shadowBlur = 0
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      ctx.lineWidth = lineWidth

      if (glowEnabled) {
        const glowColors = [colorStart, colorEnd]
        const half = Math.ceil(n / 2)

        ctx.globalAlpha = opacity * 0.55
        ctx.shadowBlur = glowIntensity

        for (let glowBand = 0; glowBand < 2; glowBand++) {
          const start = glowBand * half
          const end = Math.min(n, start + half)
          const color = glowColors[glowBand]

          ctx.beginPath()
          for (let i = start; i < end; i++) {
            ctx.moveTo(xs[i], ys[i])
            ctx.lineTo(targetXs[i], targetYs[i])
          }
          ctx.strokeStyle = color
          ctx.shadowColor = color
          ctx.stroke()
        }

        ctx.shadowBlur = 0
      }

      ctx.globalAlpha = opacity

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
        const iStart = (band * bandSize) | 0
        const iEnd = band === NUM_BANDS - 1 ? n : ((band + 1) * bandSize) | 0

        ctx.beginPath()
        for (let i = iStart; i < iEnd; i++) {
          ctx.moveTo(xs[i], ys[i])
          ctx.lineTo(targetXs[i], targetYs[i])
        }
        ctx.stroke()
      }

      ctx.globalAlpha = 1
      ctx.shadowBlur = 0

      if (showPoints) {
        const ptR = Math.max(1.5, 3 / tf.scale)
        ctx.fillStyle = fg
        ctx.globalAlpha = 0.7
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

    const scheduleFrame = useCallback(() => {
      if (stateRef.current.isAnimating) return
      if (rafRef.current !== null) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        drawFrame()
      })
    }, [drawFrame])

    useEffect(() => {
      if (!state.isAnimating || state.k !== lastSyncedKRef.current) {
        animKRef.current = state.k
        lastSyncedKRef.current = state.k
      }
      scheduleFrame()
    }, [state, sidebarOpen, scheduleFrame])

    useEffect(() => {
      isDarkRef.current = isDark
      resolveThemeColors()
      scheduleFrame()
    }, [isDark, resolveThemeColors, scheduleFrame])

    useEffect(() => {
      if (!state.isAnimating) return

      let lastTime = performance.now()
      let lastSync = lastTime
      let animId: number

      function tick(now: number) {
        const delta = now - lastTime
        lastTime = now

        const speed = stateRef.current.animationSpeed
        animKRef.current =
          (animKRef.current + speed * (Math.min(delta, 100) / 16.667)) % K_MAX

        animId = requestAnimationFrame(tick)

        if (now - lastSync > 250) {
          lastSync = now
          lastSyncedKRef.current = animKRef.current
          onKChangeRef.current?.(animKRef.current)
        }

        drawFrame()
      }

      animId = requestAnimationFrame(tick)

      return () => cancelAnimationFrame(animId)
    }, [state.isAnimating, drawFrame])

    useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const observer = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (!entry) return
        const { width, height } = entry.contentRect
        handleResize(width, height)
        drawFrame()
      })
      observer.observe(container)

      const rect = container.getBoundingClientRect()
      handleResize(rect.width, rect.height)
      resolveThemeColors()
      drawFrame()

      return () => observer.disconnect()
    }, [handleResize, resolveThemeColors, drawFrame])

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current)
          rafRef.current = null
        }
        cancelResetAnimation()
      }
    }, [cancelResetAnimation])

    useImperativeHandle(
      ref,
      () => ({
        exportPNG() {
          const canvas = canvasRef.current
          if (!canvas) return
          const s = stateRef.current
          const currentK = s.isAnimating ? animKRef.current : s.k
          canvas.toBlob((blob) => {
            if (!blob) return
            const url = URL.createObjectURL(blob)
            const link = document.createElement("a")
            link.download = `${siteConfig.name.toLowerCase()}-k${formatMultiplier(currentK)}-n${s.n}.png`
            link.href = url
            link.click()
            setTimeout(() => URL.revokeObjectURL(url), 10_000)
          }, "image/png")
        },
        exportSVG() {
          const { width, height } = sizeRef.current
          if (width === 0 || height === 0) return

          const s = stateRef.current
          const currentK = s.isAnimating ? animKRef.current : s.k
          const tf = transformRef.current
          const drawingArea = getDrawingArea(
            width,
            height,
            sidebarOpenRef.current,
            isPreviewRef.current
          )
          const radius = drawingArea.radius
          const points =
            pointsRef.current.n === s.n && pointsRef.current.radius === radius
              ? pointsRef.current
              : createCirclePoints(s.n, radius)
          const { xs, ys } = points
          const targets = createTargetPoints(s.n, currentK, points)
          const [r1, g1, b1] = parseHex(s.colorStart)
          const [r2, g2, b2] = parseHex(s.colorEnd)
          const bands = Math.min(s.n, 64)
          const bandSize = s.n / bands
          const lines: string[] = []

          for (let band = 0; band < bands; band++) {
            const t = band / bands
            const color = `rgb(${(r1 + (r2 - r1) * t) | 0},${(g1 + (g2 - g1) * t) | 0},${(b1 + (b2 - b1) * t) | 0})`
            const start = (band * bandSize) | 0
            const end = band === bands - 1 ? s.n : ((band + 1) * bandSize) | 0

            for (let i = start; i < end; i++) {
              lines.push(
                `<line x1="${xs[i]}" y1="${ys[i]}" x2="${targets.xs[i]}" y2="${targets.ys[i]}" stroke="${color}" />`
              )
            }
          }

          const dark = isDarkRef.current
          const bgFallback = dark ? "#09090b" : "#ffffff"
          const fgFallback = dark ? "#ffffff" : "#000000"
          const computed = getComputedStyle(
            canvasRef.current || document.documentElement
          )
          const rawBg =
            computed.getPropertyValue("--background").trim() || bgFallback
          const rawFg =
            computed.getPropertyValue("--foreground").trim() || fgFallback
          const bg = cssColorToHex(rawBg, bgFallback)
          const fg = cssColorToHex(rawFg, fgFallback)

          const pointRadius = Math.max(1.5, 3 / tf.scale)
          let pointElements = ""
          if (s.showPoints) {
            for (let i = 0; i < s.n; i++) {
              pointElements += `<circle cx="${xs[i]}" cy="${ys[i]}" r="${pointRadius}" fill="${fg}" opacity="0.7" />`
            }
          }
          const filter = s.glowEnabled
            ? `<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s.glowIntensity / 2}" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
            : ""
          const circleElement = s.showCircle
            ? `<circle r="${radius}" fill="none" stroke="${fg}" stroke-opacity="0.35" stroke-width="${1 / tf.scale}"/>`
            : ""
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${bg}"/>${filter}<g transform="translate(${drawingArea.centerX + tf.x} ${drawingArea.centerY + tf.y}) scale(${tf.scale})">${circleElement}<g fill="none" stroke-width="${s.lineWidth}" opacity="${s.opacity}"${s.glowEnabled ? ' filter="url(#glow)"' : ""}>${lines.join("")}</g>${pointElements}</g></svg>`
          const url = URL.createObjectURL(
            new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
          )
          const link = document.createElement("a")
          link.download = `${siteConfig.name.toLowerCase()}-k${formatMultiplier(currentK)}-n${s.n}.svg`
          link.href = url
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 10_000)
        },
      }),
      []
    )

    const isPanning = useRef(false)
    const panStart = useRef({ x: 0, y: 0 })
    const activePointers = useRef<{ id: number; x: number; y: number }[]>([])
    const initialDistance = useRef<number>(0)
    const initialScale = useRef<number>(1)
    const initialPinchCanvasPoint = useRef({ x: 0, y: 0 })

    useEffect(() => {
      const canvas = canvasRef.current
      if (!canvas) return

      const handleWheel = (e: WheelEvent) => {
        e.preventDefault()
        cancelResetAnimation()
        const tf = transformRef.current
        const zoomFactor = e.ctrlKey ? 0.01 : 0.001
        const delta = -e.deltaY * zoomFactor
        const newScale = Math.max(0.1, Math.min(20, tf.scale * (1 + delta)))

        const rect = canvas.getBoundingClientRect()
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top
        const { width, height } = sizeRef.current
        const drawingArea = getDrawingArea(
          width,
          height,
          sidebarOpenRef.current,
          isPreviewRef.current
        )
        const cx = drawingArea.centerX
        const cy = drawingArea.centerY

        const localX = mouseX - cx
        const localY = mouseY - cy
        const canvasX = (localX - tf.x) / tf.scale
        const canvasY = (localY - tf.y) / tf.scale

        const nextX = localX - canvasX * newScale
        const nextY = localY - canvasY * newScale

        transformRef.current = { x: nextX, y: nextY, scale: newScale }
        updateShowReset(newScale !== 1 || nextX !== 0 || nextY !== 0)
        scheduleFrame()
      }

      const handleGestureStart = (e: Event) => {
        e.preventDefault()
        cancelResetAnimation()
        initialScale.current = transformRef.current.scale
      }

      const handleGestureChange = (e: Event) => {
        e.preventDefault()
        const ge = e as unknown as { scale: number }
        const newScale = Math.max(
          0.1,
          Math.min(20, initialScale.current * ge.scale)
        )
        const tf = transformRef.current
        transformRef.current = { ...tf, scale: newScale }
        updateShowReset(newScale !== 1 || tf.x !== 0 || tf.y !== 0)
        scheduleFrame()
      }

      canvas.addEventListener("wheel", handleWheel, { passive: false })
      canvas.addEventListener(
        "gesturestart",
        handleGestureStart as EventListener,
        { passive: false }
      )
      canvas.addEventListener(
        "gesturechange",
        handleGestureChange as EventListener,
        { passive: false }
      )
      return () => {
        canvas.removeEventListener("wheel", handleWheel)
        canvas.removeEventListener(
          "gesturestart",
          handleGestureStart as EventListener
        )
        canvas.removeEventListener(
          "gesturechange",
          handleGestureChange as EventListener
        )
      }
    }, [cancelResetAnimation, scheduleFrame, updateShowReset])

    const handlePointerDown = useCallback(
      (e: React.PointerEvent) => {
        if (activePointers.current.some((p) => p.id === e.pointerId)) return
        if (activePointers.current.length === 0 && e.button !== 0) return

        cancelResetAnimation()
        activePointers.current.push({
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
        })
        ;(e.target as HTMLElement).setPointerCapture(e.pointerId)

        if (activePointers.current.length === 1) {
          isPanning.current = true
          panStart.current = { x: e.clientX, y: e.clientY }
        } else if (activePointers.current.length === 2) {
          isPanning.current = false
          const p1 = activePointers.current[0]
          const p2 = activePointers.current[1]
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
          initialDistance.current = dist
          initialScale.current = transformRef.current.scale

          const rect = canvasRef.current?.getBoundingClientRect()
          const mx = (p1.x + p2.x) / 2 - (rect?.left ?? 0)
          const my = (p1.y + p2.y) / 2 - (rect?.top ?? 0)
          const { width, height } = sizeRef.current
          const drawingArea = getDrawingArea(
            width,
            height,
            sidebarOpenRef.current,
            isPreviewRef.current
          )
          const centerX = drawingArea.centerX
          const centerY = drawingArea.centerY

          const mxLocal = mx - centerX
          const myLocal = my - centerY

          initialPinchCanvasPoint.current = {
            x: (mxLocal - transformRef.current.x) / transformRef.current.scale,
            y: (myLocal - transformRef.current.y) / transformRef.current.scale,
          }
        }
      },
      [cancelResetAnimation]
    )

    const handlePointerMove = useCallback(
      (e: React.PointerEvent) => {
        const pointers = activePointers.current
        for (let i = 0; i < pointers.length; i++) {
          if (pointers[i].id === e.pointerId) {
            pointers[i].x = e.clientX
            pointers[i].y = e.clientY
            break
          }
        }

        if (pointers.length === 2) {
          const p1 = pointers[0]
          const p2 = pointers[1]
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
          if (initialDistance.current > 0) {
            const factor = dist / initialDistance.current
            const scale = Math.max(
              0.1,
              Math.min(20, initialScale.current * factor)
            )

            const rect = canvasRef.current?.getBoundingClientRect()
            const mx = (p1.x + p2.x) / 2 - (rect?.left ?? 0)
            const my = (p1.y + p2.y) / 2 - (rect?.top ?? 0)
            const { width, height } = sizeRef.current
            const drawingArea = getDrawingArea(
              width,
              height,
              sidebarOpenRef.current,
              isPreviewRef.current
            )
            const centerX = drawingArea.centerX
            const centerY = drawingArea.centerY

            const mxLocal = mx - centerX
            const myLocal = my - centerY

            const cp = initialPinchCanvasPoint.current
            const nextX = mxLocal - cp.x * scale
            const nextY = myLocal - cp.y * scale

            transformRef.current = { x: nextX, y: nextY, scale }
            updateShowReset(scale !== 1 || nextX !== 0 || nextY !== 0)
            scheduleFrame()
          }
        } else if (isPanning.current && pointers.length === 1) {
          const dx = e.clientX - panStart.current.x
          const dy = e.clientY - panStart.current.y
          panStart.current = { x: e.clientX, y: e.clientY }
          const tf = transformRef.current
          transformRef.current = { ...tf, x: tf.x + dx, y: tf.y + dy }
          updateShowReset(true)
          scheduleFrame()
        }
      },
      [scheduleFrame, updateShowReset]
    )

    const handlePointerUp = useCallback((e: React.PointerEvent) => {
      const pointers = activePointers.current
      let writeIdx = 0
      for (let i = 0; i < pointers.length; i++) {
        if (pointers[i].id !== e.pointerId) {
          pointers[writeIdx++] = pointers[i]
        }
      }
      pointers.length = writeIdx
      if (pointers.length < 2) {
        initialDistance.current = 0
      }
      if (pointers.length === 0) {
        isPanning.current = false
      } else if (pointers.length === 1) {
        const remaining = pointers[0]
        panStart.current = { x: remaining.x, y: remaining.y }
        isPanning.current = true
      }
    }, [])

    const resetView = useCallback(() => {
      cancelResetAnimation()
      const tf = transformRef.current
      const startX = tf.x
      const startY = tf.y
      const startScale = tf.scale
      const duration = 300
      const startTime = performance.now()

      function animateReset(now: number) {
        const elapsed = now - startTime
        const t = Math.min(1, elapsed / duration)
        const ease = 1 - Math.pow(1 - t, 3)

        transformRef.current = {
          x: startX * (1 - ease),
          y: startY * (1 - ease),
          scale: startScale + (1 - startScale) * ease,
        }

        if (t < 1) {
          resetRafRef.current = requestAnimationFrame(animateReset)
        } else {
          resetRafRef.current = null
          transformRef.current = { x: 0, y: 0, scale: 1 }
          updateShowReset(false)
        }

        if (!stateRef.current.isAnimating) {
          drawFrame()
        }
      }

      resetRafRef.current = requestAnimationFrame(animateReset)
    }, [cancelResetAnimation, drawFrame, updateShowReset])

    return (
      <div
        ref={containerRef}
        className="relative h-full w-full overflow-hidden"
        style={{ touchAction: "none" }}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        <div
          className={cn(
            "absolute bottom-4 left-4 flex-col items-start gap-2 rounded-lg border border-black/10 bg-white/80 p-2.5 text-xs text-neutral-800 shadow-md backdrop-blur-md dark:border-white/20 dark:bg-zinc-900/80 dark:text-white/90",
            isPreview ? "flex" : "hidden sm:flex"
          )}
        >
          <span className="pointer-events-none font-mono select-none">
            k = {formatMultiplier(state.k)} &nbsp;·&nbsp; n = {state.n}
          </span>
          <div className="flex items-center gap-1">
            by
            <a
              href={siteConfig.author.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              {siteConfig.author.name}
            </a>
          </div>
        </div>

        {showReset && (
          <div
            className={cn(
              "absolute right-4",
              isPreview ? "bottom-4" : "top-4 sm:top-auto sm:bottom-4"
            )}
          >
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset view"
              className="rounded-lg border border-black/10 bg-white/90 p-2 text-neutral-800 shadow-md backdrop-blur-md transition-colors hover:bg-neutral-100 dark:border-white/25 dark:bg-zinc-800/90 dark:text-white/90 dark:hover:bg-zinc-700"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    )
  }
)

export default OrbisCanvas
