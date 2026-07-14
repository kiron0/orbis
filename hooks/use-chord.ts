"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { PRESETS, type ChordPreset } from "@/lib/presets"

export interface ChordState {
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
}

const DEFAULT_STATE: ChordState = {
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
}

function parseSearchParams(params: URLSearchParams): Partial<ChordState> {
  const result: Partial<ChordState> = {}
  const k = params.get("k")
  const n = params.get("n")
  const cs = params.get("cs")
  const ce = params.get("ce")
  const op = params.get("op")
  const lw = params.get("lw")
  const glow = params.get("glow")
  const gi = params.get("gi")

  if (k) result.k = parseFloat(k)
  if (n) result.n = parseInt(n, 10)
  if (cs) result.colorStart = `#${cs}`
  if (ce) result.colorEnd = `#${ce}`
  if (op) result.opacity = parseFloat(op)
  if (lw) result.lineWidth = parseFloat(lw)
  if (glow) result.glowEnabled = glow === "1"
  if (gi) result.glowIntensity = parseFloat(gi)

  return result
}

function stateToParams(state: ChordState): string {
  const params = new URLSearchParams()
  params.set("k", state.k.toString())
  params.set("n", state.n.toString())
  params.set("cs", state.colorStart.replace("#", ""))
  params.set("ce", state.colorEnd.replace("#", ""))
  params.set("op", state.opacity.toString())
  params.set("lw", state.lineWidth.toString())
  params.set("glow", state.glowEnabled ? "1" : "0")
  params.set("gi", state.glowIntensity.toString())
  return params.toString()
}

export function useChord() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const animationRef = useRef<number | null>(null)

  const [state, setState] = useState<ChordState>(() => {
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

  const setAnimationSpeed = useCallback((animationSpeed: number) => {
    setState((prev) => ({ ...prev, animationSpeed }))
  }, [])

  const toggleAnimation = useCallback(() => {
    setState((prev) => ({ ...prev, isAnimating: !prev.isAnimating }))
  }, [])

  const applyPreset = useCallback((preset: ChordPreset) => {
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
        const newK = prev.k + prev.animationSpeed * (delta / 16.667)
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
    setAnimationSpeed,
    toggleAnimation,
    applyPreset,
    shareUrl,
    presets: PRESETS,
  }
}
