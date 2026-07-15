"use client"

import { Suspense, useRef, useState } from "react"

import { useOrbis } from "@/hooks/use-orbis"
import { ControlPanel } from "@/components/control-panel"
import OrbisCanvas from "@/components/orbis-canvas"
import type { OrbisCanvasHandle } from "@/components/orbis-canvas"

function OrbisApp() {
  const canvasRef = useRef<OrbisCanvasHandle>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const orbis = useOrbis()

  return (
    <div className="relative h-svh w-full overflow-hidden bg-[#09090b]">
      <OrbisCanvas
        ref={canvasRef}
        state={orbis.state}
        sidebarOpen={sidebarOpen}
      />
      <ControlPanel
        {...orbis}
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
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
      <OrbisApp />
    </Suspense>
  )
}
