import { siteConfig } from "@/config"

import { formatMultiplier } from "@/lib/format"
import { PRESETS } from "@/lib/presets"

const PRESET_MATCH_EPSILON = 0.000001

function almostEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= PRESET_MATCH_EPSILON
}

export function getSuggestedShareTitle(k: number, n: number): string {
  const preset = PRESETS.find((item) => item.n === n && almostEqual(item.k, k))

  return preset?.name ?? `${siteConfig.name} K${formatMultiplier(k)}`
}
