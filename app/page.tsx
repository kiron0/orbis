"use client"

import { Suspense, useRef, useState } from "react"
import Link from "next/link"

import { useOrbis } from "@/hooks/use-orbis"
import { ControlPanel } from "@/components/control-panel"
import OrbisCanvas from "@/components/orbis-canvas"
import type { OrbisCanvasHandle } from "@/components/orbis-canvas"

function InvalidShare() {
  return (
    <main className="flex h-svh items-center justify-center bg-[#09090b] px-6 text-center text-white">
      <div className="max-w-md">
        <p className="font-mono text-xs tracking-[0.25em] text-rose-400 uppercase">
          Invalid share URL
        </p>
        <h1 className="mt-3 text-2xl font-semibold">
          Pattern cannot be loaded
        </h1>
        <p className="mt-2 text-sm text-white/55">
          Link is incomplete, malformed, or contains unsupported values.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-sm transition-colors hover:bg-white/15"
        >
          Open Orbis
        </Link>
      </div>
    </main>
  )
}

function OrbisApp() {
  const canvasRef = useRef<OrbisCanvasHandle>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const orbis = useOrbis()
  const isPreview = orbis.mode === "preview"

  if (orbis.mode === "invalid") return <InvalidShare />

  return (
    <div className="relative h-svh w-full overflow-hidden bg-[#09090b]">
      <OrbisCanvas
        ref={canvasRef}
        state={orbis.state}
        sidebarOpen={!isPreview && sidebarOpen}
      />
      {!isPreview && (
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
      )}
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
