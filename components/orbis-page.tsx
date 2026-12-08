"use client"

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { siteConfig } from "@/config"
import { useTheme } from "next-themes"

import { cn } from "@/lib/utils"
import { useOrbis } from "@/hooks/use-orbis"
import { Skeleton } from "@/components/ui/skeleton"
import { ControlPanel } from "@/components/control-panel"
import type { OrbisCanvasHandle } from "@/components/orbis-canvas"
import OrbisCanvas from "@/components/orbis-canvas"

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

function OrbisSkeleton({ isPreview = false }: { isPreview?: boolean }) {
  return (
    <div
      className="bg-background relative flex h-svh w-full overflow-hidden"
      role="status"
      aria-label="Loading pattern"
    >
      {!isPreview && (
        <aside
          aria-hidden="true"
          className="hidden w-[340px] shrink-0 flex-col justify-between border-r border-black/10 p-5 sm:flex dark:border-white/15"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-black/10 pb-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg bg-neutral-200/60 dark:bg-white/[0.07]" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-16 bg-neutral-200/60 dark:bg-white/[0.07]" />
                  <Skeleton className="h-2.5 w-28 bg-neutral-200/40 dark:bg-white/[0.05]" />
                </div>
              </div>
              <Skeleton className="h-8 w-8 rounded-lg bg-neutral-200/50 dark:bg-white/[0.06]" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-3 w-24 bg-neutral-200/50 dark:bg-white/[0.06]" />
              <Skeleton className="h-2 w-full bg-neutral-200/50 dark:bg-white/[0.06]" />
              <Skeleton className="h-7 w-full bg-neutral-200/40 dark:bg-white/[0.05]" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-3 w-20 bg-neutral-200/50 dark:bg-white/[0.06]" />
              <Skeleton className="h-2 w-full bg-neutral-200/50 dark:bg-white/[0.06]" />
              <Skeleton className="h-7 w-full bg-neutral-200/40 dark:bg-white/[0.05]" />
            </div>
            <Skeleton className="h-8 w-full rounded-lg bg-neutral-200/40 dark:bg-white/[0.05]" />
            <div className="grid grid-cols-4 gap-2 pt-2">
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton
                  key={index}
                  className="h-8 rounded-lg bg-neutral-200/40 dark:bg-white/[0.05]"
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-black/10 pt-4 dark:border-white/[0.06]">
            <Skeleton className="h-9 rounded-lg bg-neutral-200/50 dark:bg-white/[0.06]" />
            <Skeleton className="h-9 rounded-lg bg-neutral-200/50 dark:bg-white/[0.06]" />
          </div>
        </aside>
      )}

      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <Skeleton className="aspect-square max-h-[75%] w-[min(70vw,70vh)] max-w-[75%] rounded-full bg-neutral-200/50 dark:bg-white/[0.06]" />

        <div
          className={cn(
            "absolute bottom-4 left-4 space-y-2",
            !isPreview && "hidden sm:block"
          )}
        >
          <Skeleton className="h-3 w-28 bg-neutral-200/60 dark:bg-white/[0.07]" />
          <Skeleton className="h-3 w-36 bg-neutral-200/40 dark:bg-white/[0.05]" />
        </div>
      </div>
      <span className="sr-only">Loading pattern</span>
    </div>
  )
}

function InvalidShare() {
  return (
    <div className="bg-background flex h-svh items-center justify-center px-6 text-center text-neutral-800 dark:text-white">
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
          Open {siteConfig.name}
        </Link>
      </div>
    </div>
  )
}

function OrbisApp({ hasShareParam }: { hasShareParam: boolean }) {
  const canvasRef = useRef<OrbisCanvasHandle>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const orbis = useOrbis()
  const isPreview = orbis.mode === "preview"
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== "light"

  useIsomorphicLayoutEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) {
      setSidebarOpen(false)
    }
  }, [])

  const handleExport = useCallback((format: "png" | "svg") => {
    if (format === "png") {
      canvasRef.current?.exportPNG()
    } else {
      canvasRef.current?.exportSVG()
    }
  }, [])

  if (orbis.mode === "invalid") return <InvalidShare />
  if (orbis.mode === "loading") {
    return <OrbisSkeleton isPreview={hasShareParam} />
  }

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
          onExport={handleExport}
        />
      )}
    </div>
  )
}

function OrbisRoute() {
  const searchParams = useSearchParams()
  const hasShareParam = searchParams.has("share")
  const shareKey = hasShareParam
    ? `share:${searchParams.getAll("share").join("&")}`
    : "edit"

  return <OrbisApp key={shareKey} hasShareParam={hasShareParam} />
}

export default function OrbisPage() {
  return (
    <Suspense fallback={<OrbisSkeleton />}>
      <OrbisRoute />
    </Suspense>
  )
}
