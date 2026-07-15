"use client"

import { useEffect } from "react"

export function ZoomGuard() {
  useEffect(() => {
    const preventTrackpadZoom = (event: WheelEvent) => {
      if (event.ctrlKey) event.preventDefault()
    }

    const preventGestureZoom = (event: Event) => event.preventDefault()

    document.addEventListener("wheel", preventTrackpadZoom, { passive: false })
    document.addEventListener("gesturestart", preventGestureZoom, {
      passive: false,
    })
    document.addEventListener("gesturechange", preventGestureZoom, {
      passive: false,
    })

    return () => {
      document.removeEventListener("wheel", preventTrackpadZoom)
      document.removeEventListener("gesturestart", preventGestureZoom)
      document.removeEventListener("gesturechange", preventGestureZoom)
    }
  }, [])

  return null
}
