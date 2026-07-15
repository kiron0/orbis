"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { PRESETS, type PatternPreset } from "@/lib/presets"

export interface OrbisState {
  k: number
  n: number
  colorStart: string
  colorEnd: string
  opacity: number
  lineWidth: number
  glowEnabled: boolean
  glowIntensity: number
  isAnimating: boolean
  animationSpeed: number
  showPoints: boolean
  showCircle: boolean
}

const DEFAULT_STATE: OrbisState = {
  k: 2,
  n: 200,
  colorStart: "#06b6d4",
  colorEnd: "#a855f7",
  opacity: 0.6,
  lineWidth: 1,
  glowEnabled: true,
  glowIntensity: 8,
  isAnimating: false,
  animationSpeed: 0.005,
  showPoints: false,
  showCircle: false,
}

const LIMITS = {
  k: [0, 200],
  n: [2, 1000],
  opacity: [0.05, 1],
  lineWidth: [0.2, 5],
  glowIntensity: [1, 30],
} as const

function readNumber(
  params: URLSearchParams,
  key: string,
  [min, max]: readonly [number, number],
  integer = false
): number | undefined {
  const raw = params.get(key)
  if (raw === null) return

  const value = Number(raw)
  if (!Number.isFinite(value)) return

  const bounded = Math.min(max, Math.max(min, value))
  return integer ? Math.round(bounded) : bounded
}

function readColor(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key)
  return value && /^[\da-f]{6}$/i.test(value) ? `#${value}` : undefined
}

function parseSearchParams(params: URLSearchParams): Partial<OrbisState> {
  const result: Partial<OrbisState> = {}
  const k = readNumber(params, "k", LIMITS.k)
  const n = readNumber(params, "n", LIMITS.n, true)
  const cs = readColor(params, "cs")
  const ce = readColor(params, "ce")
  const op = readNumber(params, "op", LIMITS.opacity)
  const lw = readNumber(params, "lw", LIMITS.lineWidth)
  const glow = params.get("glow")
  const gi = readNumber(params, "gi", LIMITS.glowIntensity)
  const points = params.get("points")
  const circle = params.get("circle")

  if (k !== undefined) result.k = k
  if (n !== undefined) result.n = n
  if (cs !== undefined) result.colorStart = cs
  if (ce !== undefined) result.colorEnd = ce
  if (op !== undefined) result.opacity = op
  if (lw !== undefined) result.lineWidth = lw
  if (glow === "0" || glow === "1") result.glowEnabled = glow === "1"
  if (gi !== undefined) result.glowIntensity = gi
  if (points === "0" || points === "1") result.showPoints = points === "1"
  if (circle === "0" || circle === "1") result.showCircle = circle === "1"

  return result
}

function stateToParams(state: OrbisState): string {
  const params = new URLSearchParams()
  params.set("k", state.k.toString())
  params.set("n", state.n.toString())
  params.set("cs", state.colorStart.replace("#", ""))
  params.set("ce", state.colorEnd.replace("#", ""))
  params.set("op", state.opacity.toString())
  params.set("lw", state.lineWidth.toString())
  params.set("glow", state.glowEnabled ? "1" : "0")
  params.set("gi", state.glowIntensity.toString())
  params.set("points", state.showPoints ? "1" : "0")
  params.set("circle", state.showCircle ? "1" : "0")
  return params.toString()
}

export function useOrbis() {
  const searchParams = useSearchParams()
  const animationRef = useRef<number | null>(null)

  const [state, setState] = useState<OrbisState>(() => {
    const fromUrl = parseSearchParams(searchParams)
    return { ...DEFAULT_STATE, ...fromUrl }
  })

  const setK = useCallback((k: number) => {
    setState((prev) => ({ ...prev, k }))
  }, [])

  const setN = useCallback((n: number) => {
    setState((prev) => ({ ...prev, n }))
  }, [])

  const setColorStart = useCallback((colorStart: string) => {
    setState((prev) => ({ ...prev, colorStart }))
  }, [])

  const setColorEnd = useCallback((colorEnd: string) => {
    setState((prev) => ({ ...prev, colorEnd }))
  }, [])

  const setOpacity = useCallback((opacity: number) => {
    setState((prev) => ({ ...prev, opacity }))
  }, [])

  const setLineWidth = useCallback((lineWidth: number) => {
    setState((prev) => ({ ...prev, lineWidth }))
  }, [])

  const setGlowEnabled = useCallback((glowEnabled: boolean) => {
    setState((prev) => ({ ...prev, glowEnabled }))
  }, [])

  const setGlowIntensity = useCallback((glowIntensity: number) => {
    setState((prev) => ({ ...prev, glowIntensity }))
  }, [])

  const setShowPoints = useCallback((showPoints: boolean) => {
    setState((prev) => ({ ...prev, showPoints }))
  }, [])

  const setShowCircle = useCallback((showCircle: boolean) => {
    setState((prev) => ({ ...prev, showCircle }))
  }, [])

  const setAnimationSpeed = useCallback((animationSpeed: number) => {
    setState((prev) => ({ ...prev, animationSpeed }))
  }, [])

  const toggleAnimation = useCallback(() => {
    setState((prev) => ({ ...prev, isAnimating: !prev.isAnimating }))
  }, [])

  const applyPreset = useCallback((preset: PatternPreset) => {
    setState((prev) => ({
      ...prev,
      k: preset.k,
      n: preset.n,
      isAnimating: false,
    }))
  }, [])

  const shareUrl = useCallback(() => {
    const url = `${window.location.origin}${window.location.pathname}?${stateToParams(state)}`
    navigator.clipboard.writeText(url)
    return url
  }, [state])

  // Animation loop
  useEffect(() => {
    if (!state.isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
        animationRef.current = null
      }
      return
    }

    let lastTime = performance.now()

    function tick(now: number) {
      const delta = now - lastTime
      lastTime = now

      setState((prev) => {
        const newK =
          (prev.k + prev.animationSpeed * (Math.min(delta, 100) / 16.667)) %
          LIMITS.k[1]
        return { ...prev, k: newK }
      })

      animationRef.current = requestAnimationFrame(tick)
    }

    animationRef.current = requestAnimationFrame(tick)

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [state.isAnimating, state.animationSpeed])

  return {
    state,
    setK,
    setN,
    setColorStart,
    setColorEnd,
    setOpacity,
    setLineWidth,
    setGlowEnabled,
    setGlowIntensity,
    setShowPoints,
    setShowCircle,
    setAnimationSpeed,
    toggleAnimation,
    applyPreset,
    shareUrl,
    presets: PRESETS,
  }
}
