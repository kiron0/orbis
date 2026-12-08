"use client"

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useSearchParams } from "next/navigation"
import { siteConfig } from "@/config"

import { PRESETS, type PatternPreset } from "@/lib/presets"
import {
  parseShareLocation,
  sharedStateSchema,
  toSharedState,
} from "@/lib/share"
import { createShareToken, verifyShareToken } from "@/lib/share-token"

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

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
  colorStart: "#4f46e5",
  colorEnd: "#f43f5e",
  opacity: 0.6,
  lineWidth: 1,
  glowEnabled: true,
  glowIntensity: 8,
  isAnimating: false,
  animationSpeed: 0.0025,
  showPoints: false,
  showCircle: false,
}

export const ORBIS_STORAGE_KEY = `${siteConfig.name.toLowerCase()}:customization`
const DEFAULT_SHARED_STATE = JSON.stringify(toSharedState(DEFAULT_STATE))

function removeStoredCustomization() {
  try {
    localStorage.removeItem(ORBIS_STORAGE_KEY)
  } catch {}
}

export function useOrbis() {
  const searchParams = useSearchParams()
  const share = useMemo(() => parseShareLocation(searchParams), [searchParams])
  const shareToken = share.mode === "loading" ? share.token : null
  const [mode, setMode] = useState<"edit" | "loading" | "preview" | "invalid">(
    share.mode === "edit" ? "loading" : share.mode
  )

  const [state, setState] = useState<OrbisState>(DEFAULT_STATE)
  const stateRef = useRef(state)
  const [storageReady, setStorageReady] = useState(false)
  const lastSavedRef = useRef<string | null>(null)

  useIsomorphicLayoutEffect(() => {
    stateRef.current = state
  }, [state])

  useIsomorphicLayoutEffect(() => {
    if (share.mode !== "edit") return

    try {
      const saved = localStorage.getItem(ORBIS_STORAGE_KEY)
      if (saved) {
        const parsed = sharedStateSchema.safeParse(JSON.parse(saved))
        if (parsed.success) {
          const normalized = JSON.stringify(
            toSharedState({ ...DEFAULT_STATE, ...parsed.data })
          )
          lastSavedRef.current =
            normalized === DEFAULT_SHARED_STATE ? null : normalized
          setState((current) => ({ ...current, ...parsed.data }))
        } else {
          lastSavedRef.current = DEFAULT_SHARED_STATE
          removeStoredCustomization()
        }
      } else {
        lastSavedRef.current = DEFAULT_SHARED_STATE
      }
    } catch {
      lastSavedRef.current = DEFAULT_SHARED_STATE
      removeStoredCustomization()
    } finally {
      setStorageReady(true)
      setMode("edit")
    }
  }, [share.mode])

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
    showCircle,
  } = state

  useEffect(() => {
    if (mode !== "edit" || !storageReady) return

    const saved = JSON.stringify({
      k,
      n,
      colorStart,
      colorEnd,
      opacity,
      lineWidth,
      glowEnabled,
      glowIntensity,
      showPoints,
      showCircle,
    })
    if (saved === lastSavedRef.current) return

    try {
      if (saved === DEFAULT_SHARED_STATE) {
        removeStoredCustomization()
      } else {
        localStorage.setItem(ORBIS_STORAGE_KEY, saved)
      }
      lastSavedRef.current = saved
    } catch {
      // Keep editor usable when browser storage is unavailable.
    }
  }, [
    mode,
    storageReady,
    k,
    n,
    colorStart,
    colorEnd,
    opacity,
    lineWidth,
    glowEnabled,
    glowIntensity,
    showPoints,
    showCircle,
  ])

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

  const resetCustomization = useCallback(() => {
    lastSavedRef.current = DEFAULT_SHARED_STATE
    setState(DEFAULT_STATE)
    removeStoredCustomization()
  }, [])

  const shareUrl = useCallback(async (title: string) => {
    if (!navigator.clipboard?.writeText) {
      throw new Error("Clipboard access is unavailable")
    }
    const token = await createShareToken(toSharedState(stateRef.current), title)
    const url = `${window.location.origin}${window.location.pathname}?share=${token}`
    await navigator.clipboard.writeText(url)
    return url
  }, [])

  const onKChange = useCallback((k: number) => {
    setState((prev) => (prev.isAnimating ? { ...prev, k } : prev))
  }, [])

  useEffect(() => {
    if (!shareToken) return

    let cancelled = false

    verifyShareToken(shareToken)
      .then((result) => {
        if (cancelled) return
        if (!result) {
          setMode("invalid")
          return
        }
        setState((current) => ({ ...current, ...result.state }))
        setMode("preview")
      })
      .catch(() => {
        if (!cancelled) setMode("invalid")
      })

    return () => {
      cancelled = true
    }
  }, [shareToken])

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
    resetCustomization,
    shareUrl,
    onKChange,
    presets: PRESETS,
  }
}
