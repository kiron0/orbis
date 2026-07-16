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

export const MAX_SHARE_TITLE_LENGTH = 35

export const shareTitleSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_SHARE_TITLE_LENGTH)

export const MAX_SHARE_TOKEN_LENGTH = 4_096

const shareTokenSchema = z.string().min(1).max(MAX_SHARE_TOKEN_LENGTH)

export type ShareLocation =
  { mode: "edit" } | { mode: "loading"; token: string } | { mode: "invalid" }

export function parseShareLocation(params: URLSearchParams): ShareLocation {
  let share: string | undefined
  for (const [key, value] of params) {
    if (key !== "share") continue
    if (share !== undefined) return { mode: "invalid" }
    share = value
  }

  if (share === undefined) return { mode: "edit" }

  const parsed = shareTokenSchema.safeParse(share)
  return parsed.success
    ? { mode: "loading", token: parsed.data }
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
