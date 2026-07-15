import { z } from "zod"

import type { OrbisState } from "@/hooks/use-orbis"

const numberText = z
  .string()
  .regex(/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i)
  .transform(Number)
  .pipe(z.number().finite())

const shareSchema = z
  .object({
    view: z.literal("1"),
    k: numberText.pipe(z.number().min(0).max(200)),
    n: numberText.pipe(z.number().int().min(2).max(1000)),
    cs: z.string().regex(/^[\da-f]{6}$/i),
    ce: z.string().regex(/^[\da-f]{6}$/i),
    op: numberText.pipe(z.number().min(0.05).max(1)),
    lw: numberText.pipe(z.number().min(0.2).max(5)),
    glow: z.enum(["0", "1"]),
    gi: numberText.pipe(z.number().min(1).max(30)),
    points: z.enum(["0", "1"]),
    circle: z.enum(["0", "1"]),
  })
  .strict()

export type ShareParseResult =
  | { mode: "edit" }
  | { mode: "preview"; state: Partial<OrbisState> }
  | { mode: "invalid" }

export function parseShareParams(params: URLSearchParams): ShareParseResult {
  if (params.size === 0) return { mode: "edit" }

  const values: Record<string, string> = {}
  for (const [key, value] of params) {
    if (Object.hasOwn(values, key)) return { mode: "invalid" }
    values[key] = value
  }

  const parsed = shareSchema.safeParse(values)
  if (!parsed.success) return { mode: "invalid" }

  const value = parsed.data
  return {
    mode: "preview",
    state: {
      k: value.k,
      n: value.n,
      colorStart: `#${value.cs}`,
      colorEnd: `#${value.ce}`,
      opacity: value.op,
      lineWidth: value.lw,
      glowEnabled: value.glow === "1",
      glowIntensity: value.gi,
      showPoints: value.points === "1",
      showCircle: value.circle === "1",
    },
  }
}

export function stateToShareParams(state: OrbisState): string {
  const params = new URLSearchParams()
  params.set("view", "1")
  params.set("k", state.k.toString())
  params.set("n", state.n.toString())
  params.set("cs", state.colorStart.replace("#", ""))
  params.set("ce", state.colorEnd.replace("#", ""))
  params.set("op", state.opacity.toString())
  params.set("lw", state.lineWidth.toString())
  params.set("glow", state.glowEnabled ? "1" : "0")
  params.set("gi", state.glowIntensity.toString())
  params.set("points", state.showPoints ? "1" : "0")
  params.set("circle", state.showCircle ? "1" : "0")
  return params.toString()
}
