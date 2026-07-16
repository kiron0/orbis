"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { siteName } from "@/lib/site"
import { useOrbis } from "@/hooks/use-orbis"
import { Skeleton } from "@/components/ui/skeleton"
import { ControlPanel } from "@/components/control-panel"
import OrbisCanvas from "@/components/orbis-canvas"
import type { OrbisCanvasHandle } from "@/components/orbis-canvas"

function OrbisSkeleton() {
  return (
    <div
      className="relative flex h-svh w-full items-center justify-center overflow-hidden bg-[#09090b]"
      role="status"
      aria-label="Loading pattern"
    >
      <Skeleton className="aspect-square w-[min(70vw,70vh)] rounded-full bg-white/[0.06]" />
      <div className="absolute top-4 right-4 flex gap-px overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] p-px">
        <Skeleton className="h-7 w-7 bg-white/[0.08]" />
        <Skeleton className="h-7 w-7 bg-white/[0.08]" />
      </div>
      <div className="absolute bottom-4 left-4 space-y-2">
        <Skeleton className="h-3 w-28 bg-white/[0.07]" />
        <Skeleton className="h-3 w-36 bg-white/[0.05]" />
      </div>
      <span className="sr-only">Loading pattern</span>
    </div>
  )
}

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
          Open {siteName}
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

  useEffect(() => {
    const isMobile = window.matchMedia("(max-width: 639px)").matches
    if (isMobile) {
      requestAnimationFrame(() => {
        setSidebarOpen(false)
      })
    }
  }, [])

  if (orbis.mode === "invalid") return <InvalidShare />
  if (orbis.mode === "loading") return <OrbisSkeleton />

  return (
    <div className="relative h-svh w-full overflow-hidden bg-[#09090b]">
      <OrbisCanvas
        ref={canvasRef}
        state={orbis.state}
        sidebarOpen={!isPreview && sidebarOpen}
        onKChange={orbis.onKChange}
        isPreview={isPreview}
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

function OrbisRoute() {
  const searchParams = useSearchParams()

  return <OrbisApp key={searchParams.toString()} />
}

export default function OrbisPage() {
  return (
    <Suspense fallback={<OrbisSkeleton />}>
      <OrbisRoute />
    </Suspense>
  )
}
