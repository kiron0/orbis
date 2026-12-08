"use client"

import { memo, useCallback, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { siteConfig } from "@/config"
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  FileCode2,
  FileImage,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"

import { formatMultiplier } from "@/lib/format"
import type { PatternPreset } from "@/lib/presets"
import { MAX_SHARE_TITLE_LENGTH, shareTitleSchema } from "@/lib/share"
import { getSuggestedShareTitle } from "@/lib/share-title"
import { cn } from "@/lib/utils"
import type { OrbisState } from "@/hooks/use-orbis"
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
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { PresetButton } from "@/components/preset-button"
import { ThemeToggle } from "@/components/theme-toggle"

interface ControlPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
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
  setShowCircle: (show: boolean) => void
  setAnimationSpeed: (speed: number) => void
  toggleAnimation: () => void
  applyPreset: (preset: PatternPreset) => void
  resetCustomization: () => void
  shareUrl: (title: string) => Promise<string>
  presets: PatternPreset[]
  onExport: (format: "png" | "svg") => void
}

function randomHex(): string {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, "0")}`
}

const COLOR_PALETTES = [
  { start: "#4f46e5", end: "#f43f5e", name: "Midnight Neon" },
  { start: "#818cf8", end: "#c084fc", name: "Nebula Purple" },
  { start: "#d946ef", end: "#06b6d4", name: "Cyber Teal" },
  { start: "#b45309", end: "#2dd4bf", name: "Copper Patina" },
  { start: "#f43f5e", end: "#fcd34d", name: "Sunset Silk" },
  { start: "#c2410c", end: "#f472b6", name: "Desert Rose" },
  { start: "#0ea5e9", end: "#22c55e", name: "Boreal Glow" },
  { start: "#2563eb", end: "#93c5fd", name: "Ocean Deep" },
  { start: "#a78bfa", end: "#e0e7ff", name: "Lavender Mist" },
  { start: "#f43f5e", end: "#fda4af", name: "Coral Peach" },
  { start: "#065f46", end: "#34d399", name: "Forest Mint" },
  { start: "#ea580c", end: "#facc15", name: "Solar Flare" },
  { start: "#6b21a8", end: "#db2777", name: "Royal Plum" },
  { start: "#c084fc", end: "#fbcfe8", name: "Aura Quartz" },
  { start: "#94a3b8", end: "#e2e8f0", name: "Platinum" },
]

const SIDEBAR_TAB_PATH =
  "M .5,0 C .5,10.6 2.5,15.6 15.8,15.6 C 22.9,15.6 28,21.1 28,28.1 L 28,53 C 28,60 22.9,65.5 15.8,65.5 C 2.5,65.5 .5,70.4 .5,81"

type MobileSection = "create" | "style" | "more"

interface SidebarTabShapeProps {
  className?: string
  style?: React.CSSProperties
}

function SidebarTabShape({ className, style }: SidebarTabShapeProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "fill-background pointer-events-none absolute inset-0 h-full w-full stroke-black/10 dark:stroke-white/25",
        className
      )}
      style={style}
      viewBox="0 0 29 81"
    >
      <path d={`${SIDEBAR_TAB_PATH} Z`} stroke="none" />
      <path
        d={SIDEBAR_TAB_PATH}
        fill="none"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

interface StepperInputProps {
  label: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  defaultStep: number
  allowDecimal?: boolean
  formatStep?: (v: number) => string
}

function StepperInput({
  label,
  value,
  onChange,
  min,
  max,
  defaultStep,
  allowDecimal = true,
  formatStep,
}: StepperInputProps) {
  const fmt = formatStep ?? ((v: number) => String(v))
  const [stepAmount, setStepAmount] = useState(defaultStep)
  const [rawText, setRawText] = useState(fmt(defaultStep))
  const inputRef = useRef<HTMLInputElement>(null)
  const composingRef = useRef(false)
  const maxLength = String(max).length + (allowDecimal ? 4 : 0)

  const trimmed = rawText.trim()
  const parsedStep =
    trimmed === "" || trimmed === "." || trimmed === "0."
      ? 0
      : parseFloat(trimmed)
  const step = Number.isNaN(parsedStep) || parsedStep < 0 ? 0 : parsedStep
  const canDec = step > 0 && value - step >= min - 1e-9
  const canInc = step > 0 && value + step <= max + 1e-9

  const commitStep = (raw: string) => {
    const t = raw.trim()
    if (t === "" || t === "." || t === "0.") {
      setRawText(fmt(stepAmount))
      return
    }
    const parsed = parseFloat(t)
    if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0) {
      const normalized = allowDecimal ? parsed : Math.round(parsed)
      setStepAmount(normalized)
      setRawText(allowDecimal ? t : String(normalized))
    } else {
      setRawText(fmt(stepAmount))
    }
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={!canDec}
        onClick={() => {
          const next = Math.round((value - step) * 100) / 100
          onChange(Math.max(min, next))
        }}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-black/10 bg-neutral-50 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 disabled:pointer-events-none disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white/90"
      >
        <Minus className="h-3 w-3" />
      </button>
      <input
        ref={inputRef}
        type="text"
        aria-label={`${label} step`}
        inputMode={allowDecimal ? "decimal" : "numeric"}
        value={rawText}
        maxLength={maxLength}
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false
          commitStep(e.currentTarget.value)
        }}
        onChange={(e) => {
          if (composingRef.current) return
          const raw = e.target.value
          const pattern = allowDecimal ? /^[\d.]*$/ : /^\d*$/
          if (!pattern.test(raw)) return
          if (raw.length > maxLength) return
          if (allowDecimal) {
            const dotIdx = raw.indexOf(".")
            if (dotIdx !== -1 && raw.length - dotIdx > 3) return
            if ((raw.match(/\./g) ?? []).length > 1) return
          }
          const parsed = parseFloat(raw)
          if (
            raw !== "" &&
            raw !== "." &&
            !Number.isNaN(parsed) &&
            parsed > max
          ) {
            return
          }
          setRawText(raw)
        }}
        onBlur={(e) => {
          if (!composingRef.current) commitStep(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            ;(e.target as HTMLInputElement).blur()
          }
        }}
        className="h-7 min-w-0 flex-1 rounded-md border border-black/10 bg-neutral-50 px-2 text-center font-mono text-xs text-neutral-800 outline-none focus:border-neutral-300 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:focus:border-white/30"
      />
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={!canInc}
        onClick={() => {
          const next = Math.round((value + step) * 100) / 100
          onChange(Math.min(max, next))
        }}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-black/10 bg-neutral-50 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 disabled:pointer-events-none disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white/90"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  )
}

export const ControlPanel = memo(function ControlPanel({
  open,
  onOpenChange,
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
  presets,
  onExport,
}: ControlPanelProps) {
  const suggestedShareTitle = getSuggestedShareTitle(state.k, state.n)
  const [customShareTitle, setCustomShareTitle] = useState<string | null>(null)
  const shareTitle = customShareTitle ?? suggestedShareTitle
  const shareTitleValid = shareTitleSchema.safeParse(shareTitle).success
  const [showPalette, setShowPalette] = useState(true)
  const [showPresets, setShowPresets] = useState(true)
  const [mobileSection, setMobileSection] = useState<MobileSection>("create")

  const uniquePresets = useMemo(
    () =>
      Array.from(
        new Map(
          presets.map((preset) => [`${preset.k}-${preset.n}`, preset])
        ).values()
      ),
    [presets]
  )

  const updateShareTitle = (title: string) => {
    setCustomShareTitle(title.slice(0, MAX_SHARE_TITLE_LENGTH))
  }

  const openMobileSection = (section: MobileSection) => {
    if (open && mobileSection === section) {
      onOpenChange(false)
      return
    }
    setMobileSection(section)
    onOpenChange(true)
  }

  const handleShare = useCallback(() => {
    toast.promise(shareUrl(shareTitle), {
      loading: "Creating share link…",
      success: "Share link copied",
      error: (error: unknown) =>
        error instanceof Error ? error.message : "Could not share pattern",
    })
  }, [shareTitle, shareUrl])

  const handleReset = useCallback(() => {
    resetCustomization()
    setCustomShareTitle(null)
  }, [resetCustomization])

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetTrigger asChild>
        <button
          id="panel-toggle"
          type="button"
          aria-label="Open controls"
          className={cn(
            "fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-[60] flex h-12 -translate-x-1/2 items-center justify-center gap-2 rounded-full border border-white/20 bg-zinc-900/90 px-5 text-xs font-medium text-white shadow-xl shadow-black/40 backdrop-blur-xl outline-none focus:outline-none sm:top-1/2 sm:bottom-auto sm:left-0 sm:h-[81px] sm:w-[29px] sm:-translate-x-0 sm:-translate-y-1/2 sm:gap-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:text-neutral-800 sm:shadow-none sm:drop-shadow-md sm:backdrop-blur-none dark:sm:text-white",
            open ? "pointer-events-none opacity-0" : "opacity-100"
          )}
        >
          <span className="hidden sm:block">
            <SidebarTabShape
              className="fill-background/90 backdrop-blur-md"
              style={{
                clipPath: `path("${SIDEBAR_TAB_PATH} Z")`,
              }}
            />
          </span>
          <SlidersHorizontal className="h-4 w-4 sm:hidden" />
          <span className="sm:hidden">Controls</span>
          <ChevronRight className="relative z-10 hidden h-4 w-4 sm:block" />
        </button>
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        showOverlay={false}
        onInteractOutside={(event) => event.preventDefault()}
        className="orbis-sidebar bg-background w-[340px] border-black/10 p-0 shadow-2xl shadow-black/70 dark:border-white/25"
      >
        <SheetClose asChild>
          <button
            type="button"
            aria-label="Close controls"
            className="absolute z-[60] hidden h-[81px] w-[29px] items-center justify-center bg-transparent text-neutral-800 outline-none focus:outline-none sm:top-1/2 sm:left-full sm:-ml-px sm:flex sm:-translate-y-1/2 dark:text-white"
          >
            <SidebarTabShape />
            <ChevronRight className="relative z-10 h-4 w-4 rotate-180" />
          </button>
        </SheetClose>

        <div className="flex items-center justify-between border-b border-black/10 bg-neutral-50 px-4 py-3 sm:hidden dark:border-white/10 dark:bg-neutral-900/40">
          <span className="text-xs font-semibold tracking-wider text-neutral-800 dark:text-white">
            {mobileSection === "create" && "Create Pattern"}
            {mobileSection === "style" && "Style Settings"}
            {mobileSection === "more" && "Share & Export"}
          </span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SheetClose asChild>
              <button
                type="button"
                aria-label="Close"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-neutral-50 text-neutral-600 dark:border-white/15 dark:bg-white/[0.06] dark:text-white"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
            </SheetClose>
          </div>
        </div>

        <div className="hidden items-center justify-between border-b border-black/10 px-5 py-4 sm:flex dark:border-white/15">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.svg"
              alt={`${siteConfig.name} Logo`}
              width={32}
              height={32}
              priority
              className="h-8 w-8"
            />
            <div>
              <SheetTitle className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-white">
                {siteConfig.name}
              </SheetTitle>
              <p className="text-[11px] text-neutral-500 dark:text-white/65">
                Modular multiplication art
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto">
          <div className="flex flex-col gap-4 p-4 sm:gap-5 sm:p-5">
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "create" && "max-sm:hidden"
              )}
            >
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="multiplier"
                  className="text-xs font-medium text-neutral-700 dark:text-white/90"
                >
                  Multiplier (k)
                </Label>
                <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-cyan-500 dark:bg-white/[0.06] dark:text-cyan-400">
                  {formatMultiplier(state.k)}
                </span>
              </div>
              <Slider
                id="multiplier"
                aria-label="Multiplier"
                value={[state.k]}
                onValueChange={(val: number | readonly number[]) => {
                  const v = Array.isArray(val) ? val[0] : val
                  setK(v)
                }}
                min={0}
                max={200}
                step={0.01}
              />
              <StepperInput
                label="Multiplier"
                value={state.k}
                onChange={setK}
                min={0}
                max={200}
                defaultStep={0.01}
                formatStep={formatMultiplier}
              />
            </div>
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "create" && "max-sm:hidden"
              )}
            >
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="point-count"
                  className="text-xs font-medium text-neutral-700 dark:text-white/90"
                >
                  Points (n)
                </Label>
                <span className="rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-violet-500 dark:bg-white/[0.06] dark:text-violet-400">
                  {state.n}
                </span>
              </div>
              <Slider
                id="point-count"
                aria-label="Point count"
                value={[state.n]}
                onValueChange={(val: number | readonly number[]) => {
                  const v = Array.isArray(val) ? val[0] : val
                  setN(Math.round(v))
                }}
                min={2}
                max={1000}
                step={1}
              />
              <StepperInput
                label="Points"
                value={state.n}
                onChange={(v) => setN(Math.round(v))}
                min={2}
                max={1000}
                defaultStep={1}
                allowDecimal={false}
              />
            </div>
            <div className={cn(mobileSection !== "create" && "max-sm:hidden")}>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2 text-xs text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white/75 dark:hover:bg-white/[0.06] dark:hover:text-white/90"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset customization
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Reset all customization?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      All pattern settings will return to defaults. Saved
                      customization will be removed.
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
            </div>
            <Separator className="bg-black/10 max-sm:hidden dark:bg-white/[0.06]" />
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "create" && "max-sm:hidden"
              )}
            >
              <h2 className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Animation
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={toggleAnimation}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-2 rounded-lg border py-2 text-xs transition-all",
                    state.isAnimating
                      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-500 dark:text-cyan-400"
                      : "border-black/10 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white/80 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  )}
                >
                  {state.isAnimating ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Animate
                    </>
                  )}
                </button>
              </div>
              {state.isAnimating && (
                <div className="animate-in fade-in slide-in-from-top-1 space-y-1.5 duration-200">
                  <span className="text-[11px] text-neutral-500 dark:text-white/75">
                    Speed
                  </span>
                  <div className="grid grid-cols-7 gap-1 rounded-lg border border-black/10 bg-neutral-100 p-0.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
                    {(
                      [
                        [0.00125, "0.25x"],
                        [0.0025, "0.5x"],
                        [0.005, "1x"],
                        [0.00625, "1.25x"],
                        [0.0075, "1.5x"],
                        [0.00875, "1.75x"],
                        [0.01, "2x"],
                      ] as const
                    ).map(([value, label]) => {
                      const isSelected =
                        Math.abs(state.animationSpeed - value) < 1e-5
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setAnimationSpeed(value)}
                          className={cn(
                            "rounded-md py-1 text-center font-mono text-[10px] font-medium transition-all duration-150",
                            isSelected
                              ? "bg-white text-cyan-600 shadow-sm dark:bg-zinc-800 dark:text-cyan-400"
                              : "text-neutral-500 hover:text-neutral-900 dark:text-white/70 dark:hover:text-white/85"
                          )}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
            <Separator className="bg-black/10 max-sm:hidden dark:bg-white/[0.06]" />
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "style" && "max-sm:hidden"
              )}
            >
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="show-palette"
                  className="flex-1 cursor-pointer text-xs font-medium text-neutral-700 dark:text-white/70"
                >
                  Color Palette
                </Label>
                <Switch
                  id="show-palette"
                  aria-label="Show color palette"
                  size="sm"
                  className="cursor-pointer"
                  checked={showPalette}
                  onCheckedChange={setShowPalette}
                />
              </div>
              {showPalette && (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {COLOR_PALETTES.map((palette) => (
                      <button
                        key={palette.name}
                        type="button"
                        aria-label={palette.name}
                        onClick={() => {
                          setColorStart(palette.start)
                          setColorEnd(palette.end)
                        }}
                        className={cn(
                          "group relative h-8 rounded-lg border transition-all",
                          state.colorStart === palette.start &&
                            state.colorEnd === palette.end
                            ? "scale-105 border-neutral-400 dark:border-white/30"
                            : "border-black/10 hover:border-neutral-400 dark:border-white/[0.06] dark:hover:border-white/20"
                        )}
                        style={{
                          background: `linear-gradient(135deg, ${palette.start}, ${palette.end})`,
                        }}
                        title={palette.name}
                      />
                    ))}
                    <button
                      type="button"
                      aria-label="Random color palette"
                      onClick={() => {
                        setColorStart(randomHex())
                        setColorEnd(randomHex())
                      }}
                      className="group relative flex h-8 items-center justify-center rounded-lg border border-dashed border-black/15 transition-all hover:border-neutral-400 dark:border-white/10 dark:hover:border-white/25"
                      title="Random"
                    >
                      <Shuffle className="h-3.5 w-3.5 text-neutral-400 transition-colors group-hover:text-neutral-600 dark:text-white/40 dark:group-hover:text-white/70" />
                    </button>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex flex-1 items-center gap-2">
                      <Label
                        htmlFor="color-start"
                        className="text-[11px] text-neutral-500 dark:text-white/70"
                      >
                        Start
                      </Label>
                      <input
                        id="color-start"
                        type="color"
                        value={state.colorStart}
                        onChange={(e) => setColorStart(e.target.value)}
                        className="h-6 w-8 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/10"
                      />
                    </div>
                    <div className="flex flex-1 items-center gap-2">
                      <Label
                        htmlFor="color-end"
                        className="text-[11px] text-neutral-500 dark:text-white/70"
                      >
                        End
                      </Label>
                      <input
                        id="color-end"
                        type="color"
                        value={state.colorEnd}
                        onChange={(e) => setColorEnd(e.target.value)}
                        className="h-6 w-8 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/10"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
            <Separator className="bg-black/10 max-sm:hidden dark:bg-white/[0.06]" />
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "style" && "max-sm:hidden"
              )}
            >
              <h2 className="text-xs font-medium text-neutral-700 dark:text-white/70">
                Visual Settings
              </h2>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500 dark:text-white/75">
                    Opacity
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-white/70">
                    {(state.opacity * 100).toFixed(0)}%
                  </span>
                </div>
                <Slider
                  aria-label="Opacity"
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500 dark:text-white/75">
                    Line Width
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400 dark:text-white/70">
                    {state.lineWidth.toFixed(1)}px
                  </span>
                </div>
                <Slider
                  aria-label="Line width"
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

              <div className="flex items-center justify-between">
                <Label
                  htmlFor="glow-enabled"
                  className="flex-1 cursor-pointer text-[11px] text-neutral-500 dark:text-white/75"
                >
                  Glow Effect
                </Label>
                <Switch
                  id="glow-enabled"
                  aria-label="Glow effect"
                  size="sm"
                  className="cursor-pointer"
                  checked={state.glowEnabled}
                  onCheckedChange={setGlowEnabled}
                />
              </div>

              {state.glowEnabled && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-neutral-500 dark:text-white/75">
                      Glow Intensity
                    </span>
                    <span className="font-mono text-[11px] text-neutral-400 dark:text-white/70">
                      {state.glowIntensity.toFixed(0)}
                    </span>
                  </div>
                  <Slider
                    aria-label="Glow intensity"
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

              <div className="flex items-center justify-between">
                <Label
                  htmlFor="show-points"
                  className="flex-1 cursor-pointer text-[11px] text-neutral-500 dark:text-white/75"
                >
                  Show Points
                </Label>
                <Switch
                  id="show-points"
                  aria-label="Show points"
                  size="sm"
                  className="cursor-pointer"
                  checked={state.showPoints}
                  onCheckedChange={setShowPoints}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label
                  htmlFor="show-circle"
                  className="flex-1 cursor-pointer text-[11px] text-neutral-500 dark:text-white/75"
                >
                  Show Circle
                </Label>
                <Switch
                  id="show-circle"
                  aria-label="Show circle"
                  size="sm"
                  className="cursor-pointer"
                  checked={state.showCircle}
                  onCheckedChange={setShowCircle}
                />
              </div>
            </div>
            <Separator className="bg-black/10 max-sm:hidden dark:bg-white/[0.06]" />
            <div
              className={cn(
                "space-y-3",
                mobileSection !== "style" && "max-sm:hidden"
              )}
            >
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="show-presets"
                  className="flex-1 cursor-pointer text-xs font-medium text-neutral-700 dark:text-white/70"
                >
                  Presets
                </Label>
                <Switch
                  id="show-presets"
                  aria-label="Show presets"
                  size="sm"
                  className="cursor-pointer"
                  checked={showPresets}
                  onCheckedChange={setShowPresets}
                />
              </div>
              {showPresets && (
                <div className="grid grid-cols-3 gap-2">
                  {uniquePresets.map((preset) => (
                    <PresetButton
                      key={preset.name}
                      preset={preset}
                      isActive={state.k === preset.k && state.n === preset.n}
                      onSelect={applyPreset}
                    />
                  ))}
                </div>
              )}
            </div>
            <div
              className={cn(
                "space-y-6 sm:hidden",
                mobileSection !== "more" && "hidden"
              )}
            >
              <div>
                <h2 className="text-xs font-medium text-neutral-700 dark:text-white/70">
                  Share Design
                </h2>
                <p className="mt-1 text-[11px] text-neutral-500 dark:text-white/70">
                  Copy a link to share current pattern settings.
                </p>
                <div className="mt-3 space-y-3">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="share-title-mobile"
                      className="text-[11px] text-neutral-500 dark:text-white/70"
                    >
                      Design Title
                    </Label>
                    <input
                      id="share-title-mobile"
                      value={shareTitle}
                      onChange={(event) => updateShareTitle(event.target.value)}
                      placeholder={suggestedShareTitle}
                      maxLength={MAX_SHARE_TITLE_LENGTH}
                      className="h-9 w-full rounded-md border border-black/10 bg-neutral-50 px-3 text-xs text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-neutral-300 dark:border-white/15 dark:bg-white/[0.05] dark:text-white dark:placeholder:text-white/35 dark:focus:border-white/30"
                    />
                    <p className="text-[10px] text-neutral-500 dark:text-white/60">
                      {shareTitle.length}/{MAX_SHARE_TITLE_LENGTH}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleShare}
                    disabled={!shareTitleValid}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 py-2 text-xs font-medium text-cyan-500 hover:bg-cyan-500/20 disabled:pointer-events-none disabled:opacity-50 dark:text-cyan-400"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Copy Share Link
                  </button>
                </div>
              </div>

              <Separator className="bg-black/10 dark:bg-white/[0.06]" />

              <div>
                <h2 className="text-xs font-medium text-neutral-700 dark:text-white/70">
                  Export
                </h2>
                <p className="mt-1 text-[11px] text-neutral-500 dark:text-white/40">
                  Download high-quality image or vector files.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onExport("png")}
                    className="flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2 text-xs text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <FileImage className="h-3.5 w-3.5" />
                    PNG Image
                  </button>
                  <button
                    type="button"
                    onClick={() => onExport("svg")}
                    className="flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2 text-xs text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <FileCode2 className="h-3.5 w-3.5" />
                    SVG Vector
                  </button>
                </div>
              </div>

              <Separator className="bg-black/10 dark:bg-white/[0.06]" />

              <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-white/70">
                <span>Created by</span>
                <a
                  href={siteConfig.author.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-neutral-700 transition-colors hover:text-cyan-400 dark:text-white/80"
                >
                  {siteConfig.author.name}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden gap-2 border-t border-black/10 p-4 sm:flex dark:border-white/[0.06]">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2.5 text-xs text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
              >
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
                type="button"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-black/10 bg-neutral-50 py-2.5 text-xs text-neutral-600 transition-all hover:bg-neutral-100 hover:text-neutral-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Share this design?</AlertDialogTitle>
                <AlertDialogDescription>
                  Current settings will be encoded into a link and copied to
                  your clipboard.
                </AlertDialogDescription>
                <Label htmlFor="share-title" className="mt-3">
                  Design title
                </Label>
                <input
                  id="share-title"
                  value={shareTitle}
                  onChange={(event) => updateShareTitle(event.target.value)}
                  placeholder={suggestedShareTitle}
                  maxLength={MAX_SHARE_TITLE_LENGTH}
                  autoFocus
                  className="h-9 w-full rounded-md border border-black/10 bg-neutral-50 px-3 text-sm text-neutral-800 outline-none placeholder:text-neutral-400 focus:border-neutral-300 dark:border-white/15 dark:bg-white/[0.05] dark:text-white dark:placeholder:text-white/35 dark:focus:border-white/30"
                />
                <p className="mt-1 text-[11px] text-neutral-400 dark:text-white/70">
                  {shareTitle.length}/{MAX_SHARE_TITLE_LENGTH}
                </p>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleShare}
                  disabled={!shareTitleValid}
                >
                  Copy link
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SheetContent>

      <nav
        aria-label="Pattern controls"
        className="fixed bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-1/2 z-[70] grid h-16 w-48 -translate-x-1/2 grid-cols-3 rounded-full border border-black/10 bg-white/90 p-1 shadow-2xl shadow-neutral-200/50 backdrop-blur-xl sm:hidden dark:border-white/15 dark:bg-zinc-900/90 dark:shadow-black/50"
      >
        {(
          [
            ["create", SlidersHorizontal, "Create"],
            ["style", Sparkles, "Style"],
            ["more", Share2, "Share"],
          ] as const
        ).map(([section, Icon, label]) => {
          const active = open && mobileSection === section
          return (
            <button
              key={section}
              type="button"
              aria-label={label}
              aria-pressed={active}
              onClick={() => openMobileSection(section)}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-full py-2.5 text-[9px] text-neutral-500 transition-colors dark:text-white/50",
                active
                  ? "bg-neutral-100 text-cyan-600 dark:bg-white/10 dark:text-cyan-400"
                  : "hover:text-neutral-900 dark:hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          )
        })}
      </nav>
    </Sheet>
  )
})
