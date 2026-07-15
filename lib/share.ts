import { z } from "zod"

import type { OrbisState } from "@/hooks/use-orbis"

export const sharedStateSchema = z
  .object({
    k: z.number().finite().min(0).max(200),
    n: z.number().int().min(2).max(1000),
    colorStart: z.string().regex(/^#[\da-f]{6}$/i),
    colorEnd: z.string().regex(/^#[\da-f]{6}$/i),
    opacity: z.number().finite().min(0.05).max(1),
    lineWidth: z.number().finite().min(0.2).max(5),
    glowEnabled: z.boolean(),
    glowIntensity: z.number().finite().min(1).max(30),
    showPoints: z.boolean(),
    showCircle: z.boolean(),
  })
  .strict()

export type SharedState = z.infer<typeof sharedStateSchema>

export const shareTitleSchema = z.string().trim().min(1).max(80)

export const shareRequestSchema = z
  .object({
    title: shareTitleSchema,
    state: sharedStateSchema,
  })
  .strict()

const tokenParamsSchema = z
  .object({
    share: z
      .string()
      .regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/),
  })
  .strict()

export type ShareLocation =
  | { mode: "edit" }
  | { mode: "loading"; token: string }
  | { mode: "invalid" }

export function parseShareLocation(params: URLSearchParams): ShareLocation {
  if (params.size === 0) return { mode: "edit" }

  const values: Record<string, string> = {}
  for (const [key, value] of params) {
    if (Object.hasOwn(values, key)) return { mode: "invalid" }
    values[key] = value
  }

  const parsed = tokenParamsSchema.safeParse(values)
  return parsed.success
    ? { mode: "loading", token: parsed.data.share }
    : { mode: "invalid" }
}

export function toSharedState(state: OrbisState): SharedState {
  return {
    k: state.k,
    n: state.n,
    colorStart: state.colorStart,
    colorEnd: state.colorEnd,
    opacity: state.opacity,
    lineWidth: state.lineWidth,
    glowEnabled: state.glowEnabled,
    glowIntensity: state.glowIntensity,
    showPoints: state.showPoints,
    showCircle: state.showCircle,
  }
}
