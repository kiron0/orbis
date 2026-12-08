"use client"

import { useEffect } from "react"

export function PageGuard() {
  useEffect(() => {
    const preventTrackpadZoom = (event: WheelEvent) => {
      if (event.ctrlKey) event.preventDefault()
    }

    const preventGestureZoom = (event: Event) => event.preventDefault()

    const preventContextMenu = (event: MouseEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, a")
      ) {
        return
      }
      event.preventDefault()
    }

    document.addEventListener("wheel", preventTrackpadZoom, { passive: false })
    document.addEventListener("gesturestart", preventGestureZoom, {
      passive: false,
    })
    document.addEventListener("gesturechange", preventGestureZoom, {
      passive: false,
    })
    document.addEventListener("contextmenu", preventContextMenu)

    return () => {
      document.removeEventListener("wheel", preventTrackpadZoom)
      document.removeEventListener("gesturestart", preventGestureZoom)
      document.removeEventListener("gesturechange", preventGestureZoom)
      document.removeEventListener("contextmenu", preventContextMenu)
    }
  }, [])

  return null
}
