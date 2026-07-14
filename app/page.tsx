"use client"

import { useRef, Suspense } from "react"
import { useChord } from "@/hooks/use-chord"
import ChordCanvas from "@/components/chord-canvas"
import type { ChordCanvasHandle } from "@/components/chord-canvas"
import { ControlPanel } from "@/components/control-panel"

function ChordApp() {
  const canvasRef = useRef<ChordCanvasHandle>(null)
  const chord = useChord()

  return (
    <div className="relative h-svh w-full overflow-hidden bg-[#09090b]">
      <ChordCanvas ref={canvasRef} state={chord.state} />
      <ControlPanel
        {...chord}
        onExport={(format) =>
          format === "png"
            ? canvasRef.current?.exportPNG()
            : canvasRef.current?.exportSVG()
        }
      />
    </div>
  )
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex h-svh items-center justify-center bg-[#09090b]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
        </div>
      }
    >
      <ChordApp />
    </Suspense>
  )
}
