"use client"

import { useState, useCallback } from "react"
import Image from "next/image"
import {
  Play,
  Pause,
  Download,
  Share2,
  ChevronRight,
  RotateCcw,
  Check,
  ChevronDown,
  FileCode2,
  FileImage,
} from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { PresetButton } from "@/components/preset-button"
import type { OrbisState } from "@/hooks/use-orbis"
import type { PatternPreset } from "@/lib/presets"

interface ControlPanelProps {
  state: OrbisState
  setK: (k: number) => void
  setN: (n: number) => void
  setColorStart: (color: string) => void
  setColorEnd: (color: string) => void
  setOpacity: (opacity: number) => void
  setLineWidth: (width: number) => void
  setGlowEnabled: (enabled: boolean) => void
  setGlowIntensity: (intensity: number) => void
  setShowPoints: (show: boolean) => void
  setAnimationSpeed: (speed: number) => void
  toggleAnimation: () => void
  applyPreset: (preset: PatternPreset) => void
  shareUrl: () => string
  presets: PatternPreset[]
  onExport: (format: "png" | "svg") => void
}

const COLOR_PALETTES = [
  { start: "#06b6d4", end: "#a855f7", name: "Cyan Violet" },
  { start: "#f43f5e", end: "#f97316", name: "Rose Orange" },
  { start: "#10b981", end: "#06b6d4", name: "Emerald Cyan" },
  { start: "#8b5cf6", end: "#ec4899", name: "Violet Pink" },
  { start: "#3b82f6", end: "#06b6d4", name: "Blue Cyan" },
  { start: "#f59e0b", end: "#ef4444", name: "Amber Red" },
  { start: "#22d3ee", end: "#22d3ee", name: "Mono Cyan" },
  { start: "#ffffff", end: "#ffffff", name: "White" },
]

export function ControlPanel({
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
  setAnimationSpeed,
  toggleAnimation,
  applyPreset,
  shareUrl,
  presets,
  onExport,
}: ControlPanelProps) {
  const [open, setOpen] = useState(true)
  const [shared, setShared] = useState(false)

  const handleShare = useCallback(() => {
    shareUrl()
    setShared(true)
    setTimeout(() => setShared(false), 2000)
  }, [shareUrl])

  const handleReset = useCallback(() => {
    setK(2)
    setN(200)
  }, [setK, setN])

  return (
    <Sheet open={open} onOpenChange={setOpen} modal={false}>
      <SheetTrigger asChild>
        <button
          id="panel-toggle"
          aria-label="Open controls"
          className={`fixed top-1/2 left-0 z-[60] -translate-y-1/2 rounded-r-lg border border-l-0 border-white/30 bg-zinc-800 p-2.5 text-white shadow-lg shadow-black/50 transition-opacity hover:bg-zinc-700 ${open ? "pointer-events-none opacity-0" : "opacity-100"}`}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        showOverlay={false}
        className="orbis-sidebar w-[340px] border-white/25 bg-background p-0 shadow-2xl shadow-black/70 sm:max-w-[340px]"
      >
        <SheetClose asChild>
          <button
            aria-label="Close controls"
            className="absolute top-1/2 left-full z-[60] -ml-px -translate-y-1/2 rounded-r-lg border border-l-0 border-white/30 bg-zinc-800 p-2.5 text-white shadow-lg shadow-black/50 transition-colors hover:bg-zinc-700"
          >
            <ChevronRight className="h-4 w-4 rotate-180" />
          </button>
        </SheetClose>

        {/* Header */}
        <div className="flex items-center border-b border-white/15 px-5 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Orbis Logo"
              width={32}
              height={32}
              priority
              className="h-8 w-8 rounded-lg border border-border object-cover"
            />
            <div>
              <SheetTitle className="text-sm font-semibold tracking-tight text-white">
                Orbis
              </SheetTitle>
              <p className="text-[11px] text-white/65">
                Modular multiplication art
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 scrollbar-thin overflow-x-hidden overflow-y-auto">
          <div className="flex flex-col gap-5 p-5">
            {/* Multiplier (k) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                  Multiplier (k)
                </label>
                <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-cyan-500 dark:bg-white/[0.06] dark:text-cyan-400">
                  {state.k.toFixed(3)}
                </span>
              </div>
              <Slider
                value={[state.k]}
                onValueChange={(val: number | readonly number[]) => {
                  const v = Array.isArray(val) ? val[0] : val
                  setK(v)
                }}
                min={0}
                max={200}
                step={0.01}
              />
            </div>

            {/* Points (n) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                  Points (n)
                </label>
                <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-violet-500 dark:bg-white/[0.06] dark:text-violet-400">
                  {state.n}
                </span>
              </div>
              <Slider
                value={[state.n]}
                onValueChange={(val: number | readonly number[]) => {
                  const v = Array.isArray(val) ? val[0] : val
                  setN(Math.round(v))
                }}
                min={2}
                max={1000}
                step={1}
              />
            </div>

            {/* Reset */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2 text-xs text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white/50 dark:hover:bg-white/[0.06] dark:hover:text-white/80">
                  <RotateCcw className="h-3 w-3" />
                  Reset to cardioid
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset to cardioid?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Multiplier and point count will return to k = 2 and n = 200.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset}>
                    Reset
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Separator className="bg-black/10 dark:bg-white/[0.06]" />

            {/* Animation */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Animation
              </label>
              <div className="flex gap-2">
                {state.isAnimating ? (
                  <button
                    onClick={toggleAnimation}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 py-2 text-xs text-cyan-500 transition-all dark:text-cyan-400"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </button>
                ) : (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2 text-xs text-neutral-600 transition-all hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white/60 dark:hover:bg-white/[0.06] dark:hover:text-white">
                        <Play className="h-3.5 w-3.5" />
                        Animate
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Start animation?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Multiplier will advance continuously at the selected
                          speed.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={toggleAnimation}>
                          Start
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
              {state.isAnimating && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-neutral-500 dark:text-white/50">
                      Speed
                    </span>
                    <span className="font-mono text-[11px] text-neutral-400 dark:text-white/40">
                      {state.animationSpeed.toFixed(3)}
                    </span>
                  </div>
                  <Slider
                    value={[state.animationSpeed]}
                    onValueChange={(val: number | readonly number[]) => {
                      const v = Array.isArray(val) ? val[0] : val
                      setAnimationSpeed(v)
                    }}
                    min={0.001}
                    max={0.1}
                    step={0.001}
                  />
                </div>
              )}
            </div>

            <Separator className="bg-black/10 dark:bg-white/[0.06]" />

            {/* Colors */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Color Palette
              </label>
              <div className="grid grid-cols-4 gap-2">
                {COLOR_PALETTES.map((palette) => (
                  <button
                    key={palette.name}
                    onClick={() => {
                      setColorStart(palette.start)
                      setColorEnd(palette.end)
                    }}
                    className={`group relative h-8 rounded-lg border transition-all ${
                      state.colorStart === palette.start &&
                      state.colorEnd === palette.end
                        ? "scale-105 border-neutral-400 dark:border-white/30"
                        : "border-black/10 hover:border-neutral-400 dark:border-white/[0.06] dark:hover:border-white/20"
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${palette.start}, ${palette.end})`,
                    }}
                    title={palette.name}
                  />
                ))}
              </div>
              <div className="flex gap-3">
                <div className="flex flex-1 items-center gap-2">
                  <label className="text-[11px] text-neutral-500 dark:text-white/40">
                    Start
                  </label>
                  <input
                    type="color"
                    value={state.colorStart}
                    onChange={(e) => setColorStart(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/10"
                  />
                </div>
                <div className="flex flex-1 items-center gap-2">
                  <label className="text-[11px] text-neutral-500 dark:text-white/40">
                    End
                  </label>
                  <input
                    type="color"
                    value={state.colorEnd}
                    onChange={(e) => setColorEnd(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/10"
                  />
                </div>
              </div>
            </div>

            <Separator className="bg-black/10 dark:bg-white/[0.06]" />

            {/* Visual Settings */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Visual Settings
              </label>

              {/* Opacity */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500 dark:text-white/50">
                    Opacity
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-white/40">
                    {(state.opacity * 100).toFixed(0)}%
                  </span>
                </div>
                <Slider
                  value={[state.opacity]}
                  onValueChange={(val: number | readonly number[]) => {
                    const v = Array.isArray(val) ? val[0] : val
                    setOpacity(v)
                  }}
                  min={0.05}
                  max={1}
                  step={0.05}
                />
              </div>

              {/* Line Width */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500 dark:text-white/50">
                    Line Width
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-white/40">
                    {state.lineWidth.toFixed(1)}px
                  </span>
                </div>
                <Slider
                  value={[state.lineWidth]}
                  onValueChange={(val: number | readonly number[]) => {
                    const v = Array.isArray(val) ? val[0] : val
                    setLineWidth(v)
                  }}
                  min={0.2}
                  max={5}
                  step={0.1}
                />
              </div>

              {/* Glow */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-neutral-500 dark:text-white/50">
                  Glow Effect
                </span>
                <Switch
                  size="sm"
                  checked={state.glowEnabled}
                  onCheckedChange={setGlowEnabled}
                />
              </div>

              {state.glowEnabled && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-neutral-500 dark:text-white/50">
                      Glow Intensity
                    </span>
                    <span className="font-mono text-[11px] text-neutral-400 dark:text-white/40">
                      {state.glowIntensity.toFixed(0)}
                    </span>
                  </div>
                  <Slider
                    value={[state.glowIntensity]}
                    onValueChange={(val: number | readonly number[]) => {
                      const v = Array.isArray(val) ? val[0] : val
                      setGlowIntensity(v)
                    }}
                    min={1}
                    max={30}
                    step={1}
                  />
                </div>
              )}

              {/* Show Points */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-neutral-500 dark:text-white/50">
                  Show Points
                </span>
                <Switch
                  size="sm"
                  checked={state.showPoints}
                  onCheckedChange={setShowPoints}
                />
              </div>
            </div>

            <Separator className="bg-black/10 dark:bg-white/[0.06]" />

            {/* Presets */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Presets
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {presets.map((preset) => (
                  <PresetButton
                    key={preset.name}
                    preset={preset}
                    isActive={state.k === preset.k && state.n === preset.n}
                    onSelect={applyPreset}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div className="flex gap-2 border-t border-black/10 p-4 dark:border-white/[0.06]">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.05] py-2.5 text-xs text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                <Download className="h-3.5 w-3.5" />
                Export
                <ChevronDown className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="min-w-36">
              <DropdownMenuItem onClick={() => onExport("png")}>
                <FileImage />
                PNG image
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport("svg")}>
                <FileCode2 />
                SVG vector
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-xs transition-all ${
                  shared
                    ? "border-green-500/30 bg-green-500/10 text-green-400"
                    : "border-white/15 bg-white/[0.05] text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {shared ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                {shared ? "Copied!" : "Share"}
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Share this design?</AlertDialogTitle>
                <AlertDialogDescription>
                  Current settings will be encoded into a link and copied to
                  your clipboard.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleShare}>
                  Copy link
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SheetContent>
    </Sheet>
  )
}
