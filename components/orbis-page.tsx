"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"

import { siteName } from "@/lib/site"
import { useOrbis } from "@/hooks/use-orbis"
import { Skeleton } from "@/components/ui/skeleton"
import { ControlPanel } from "@/components/control-panel"
import OrbisCanvas from "@/components/orbis-canvas"
import type { OrbisCanvasHandle } from "@/components/orbis-canvas"

function OrbisSkeleton() {
  return (
    <div
      className="bg-background relative flex h-svh w-full items-center justify-center overflow-hidden"
      role="status"
      aria-label="Loading pattern"
    >
      <Skeleton className="aspect-square w-[min(70vw,70vh)] rounded-full bg-neutral-200/50 dark:bg-white/[0.06]" />
      <div className="absolute top-4 right-4 flex gap-px overflow-hidden rounded-lg border border-black/5 bg-neutral-100/50 p-px dark:border-white/10 dark:bg-white/[0.03]">
        <Skeleton className="h-7 w-7 bg-neutral-200/80 dark:bg-white/[0.08]" />
        <Skeleton className="h-7 w-7 bg-neutral-200/80 dark:bg-white/[0.08]" />
      </div>
      <div className="absolute bottom-4 left-4 space-y-2">
        <Skeleton className="h-3 w-28 bg-neutral-200/60 dark:bg-white/[0.07]" />
        <Skeleton className="h-3 w-36 bg-neutral-200/40 dark:bg-white/[0.05]" />
      </div>
      <span className="sr-only">Loading pattern</span>
    </div>
  )
}

function InvalidShare() {
  return (
    <main className="bg-background flex h-svh items-center justify-center px-6 text-center text-neutral-800 dark:text-white">
      <div className="max-w-md">
        <p className="font-mono text-xs tracking-[0.25em] text-rose-500 uppercase dark:text-rose-400">
          Invalid share URL
        </p>
        <h1 className="mt-3 text-2xl font-semibold">
          Pattern cannot be loaded
        </h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-white/55">
          Link is incomplete, malformed, or contains unsupported values.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg border border-black/10 bg-neutral-50 px-4 py-2 text-sm transition-colors hover:bg-neutral-100 dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/15"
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
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== "light"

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
    <div className="bg-background relative h-svh w-full overflow-hidden">
      <OrbisCanvas
        ref={canvasRef}
        state={orbis.state}
        sidebarOpen={!isPreview && sidebarOpen}
        onKChange={orbis.onKChange}
        isPreview={isPreview}
        isDark={isDark}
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
