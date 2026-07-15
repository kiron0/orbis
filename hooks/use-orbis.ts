"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { toast } from "sonner"

import { PRESETS, type PatternPreset } from "@/lib/presets"
import {
  parseShareLocation,
  sharedStateSchema,
  toSharedState,
} from "@/lib/share"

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

export function useOrbis() {
  const searchParams = useSearchParams()
  const animationRef = useRef<number | null>(null)
  const share = parseShareLocation(searchParams)
  const shareToken = share.mode === "loading" ? share.token : null
  const [mode, setMode] = useState<"edit" | "loading" | "preview" | "invalid">(
    share.mode
  )

  const [state, setState] = useState<OrbisState>(DEFAULT_STATE)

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

  const shareUrl = useCallback(async () => {
    const response = await fetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(toSharedState(state)),
    })
    const result = (await response.json()) as {
      token?: string
      error?: string
    }
    if (!response.ok || !result.token) {
      throw new Error(result.error ?? "Could not create share link")
    }
    const url = `${window.location.origin}${window.location.pathname}?share=${result.token}`
    await navigator.clipboard.writeText(url)
    return url
  }, [state])

  useEffect(() => {
    if (!shareToken) return

    const controller = new AbortController()
    fetch(`/api/share?token=${encodeURIComponent(shareToken)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Invalid share token")
        const result = (await response.json()) as { state: unknown }
        const parsed = sharedStateSchema.safeParse(result.state)
        if (!parsed.success) throw new Error("Invalid shared pattern")
        setState((current) => ({ ...current, ...parsed.data }))
        setMode("preview")
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        setMode("invalid")
      })

    return () => controller.abort()
  }, [shareToken])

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
    mode,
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
