import type { SharedState } from "@/lib/share"
import { createShareToken, verifyShareToken } from "@/lib/share-token"

const state: SharedState = {
  k: 2,
  n: 200,
  colorStart: "#06b6d4",
  colorEnd: "#a855f7",
  opacity: 0.6,
  lineWidth: 1,
  glowEnabled: true,
  glowIntensity: 8,
  showPoints: false,
  showCircle: false,
}

const secret = "test-secret-0123456789-abcdefghijkl"

describe("share token", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_ORBIS_SHARE_SECRET = secret
  })

  test("creates and verifies token", async () => {
    const token = await createShareToken(state, "My design")
    const result = await verifyShareToken(token)
    expect(result).not.toBeNull()
    expect(result!.title).toBe("My design")
    expect(result!.state.k).toBe(state.k)
    expect(result!.state.n).toBe(state.n)
    expect(result!.state.colorStart).toBe(state.colorStart)
    expect(result!.state.colorEnd).toBe(state.colorEnd)
    expect(result!.state.glowEnabled).toBe(state.glowEnabled)
    expect(result!.state.glowIntensity).toBe(state.glowIntensity)
    expect(result!.state.showPoints).toBe(state.showPoints)
    expect(result!.state.showCircle).toBe(state.showCircle)
    expect(result!.state.opacity).toBeCloseTo(state.opacity, 1)
    expect(result!.state.lineWidth).toBeCloseTo(state.lineWidth, 1)
  })

  test("token is encrypted (not readable as JSON)", async () => {
    const token = await createShareToken(state, "My design")
    let decoded: string
    try {
      const padded = token.replace(/-/g, "+").replace(/_/g, "/")
      decoded = atob(padded)
    } catch {
      decoded = ""
    }
    expect(() => JSON.parse(decoded)).toThrow()
    expect(token).not.toContain(".")
  })

  test("token is shorter than old JSON format", async () => {
    const token = await createShareToken(state, "My design")
    expect(token.length).toBeLessThan(120)
  })

  test("rejects tampered token", async () => {
    const token = await createShareToken(state, "My design")
    const tampered = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A")
    expect(await verifyShareToken(tampered)).toBeNull()
  })

  test("rejects malformed token", async () => {
    expect(await verifyShareToken("not-a-token")).toBeNull()
    expect(await verifyShareToken("")).toBeNull()
  })

  test("rejects oversized token", async () => {
    expect(await verifyShareToken("a".repeat(4_097))).toBeNull()
  })

  test("rejects token encrypted with different secret", async () => {
    const token = await createShareToken(state, "My design")
    process.env.NEXT_PUBLIC_ORBIS_SHARE_SECRET =
      "different-secret-0123456789-abcdefg"
    expect(await verifyShareToken(token)).toBeNull()
  })

  test("requires strong secret", async () => {
    process.env.NEXT_PUBLIC_ORBIS_SHARE_SECRET = "short"
    await expect(createShareToken(state, "My design")).rejects.toThrow(
      /32 characters/
    )
  })

  test("rejects token with missing secret", async () => {
    delete process.env.NEXT_PUBLIC_ORBIS_SHARE_SECRET
    await expect(createShareToken(state, "My design")).rejects.toThrow(
      /at least 32 characters/
    )
  })

  test("rejects invalid title lengths at creation", async () => {
    await expect(createShareToken(state, "")).rejects.toThrow()
    await expect(createShareToken(state, "a".repeat(81))).rejects.toThrow()
  })

  test("different tokens for same data (random IV)", async () => {
    const token1 = await createShareToken(state, "My design")
    const token2 = await createShareToken(state, "My design")
    expect(token1).not.toBe(token2)
    expect(await verifyShareToken(token1)).not.toBeNull()
    expect(await verifyShareToken(token2)).not.toBeNull()
  })

  test("preserves all boolean flags", async () => {
    const flagState: SharedState = {
      ...state,
      glowEnabled: false,
      showPoints: true,
      showCircle: true,
    }
    const token = await createShareToken(flagState, "Flags test")
    const result = await verifyShareToken(token)
    expect(result!.state.glowEnabled).toBe(false)
    expect(result!.state.showPoints).toBe(true)
    expect(result!.state.showCircle).toBe(true)
  })

  test("rejects legacy unsigned JSON token", async () => {
    const payload = JSON.stringify({ title: "Old design", state })
    let binary = ""
    const bytes = new TextEncoder().encode(payload)
    for (const byte of bytes) binary += String.fromCharCode(byte)
    const legacyToken = btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "")

    expect(await verifyShareToken(legacyToken)).toBeNull()
  })

  test("preserves 3-decimal multiplier precision", async () => {
    for (const k of [1.618, 2.618]) {
      const token = await createShareToken({ ...state, k }, `Preset ${k}`)
      const result = await verifyShareToken(token)
      expect(result).not.toBeNull()
      expect(result!.state.k).toBe(k)
    }
  })

  test("rejects non-canonical base64 tokens", async () => {
    const token = await createShareToken(state, "My design")
    expect(await verifyShareToken(`${token} `)).toBeNull()
    expect(await verifyShareToken(` ${token}`)).toBeNull()
    expect(await verifyShareToken(token.replace(/-/g, "+") + "+")).toBeNull()
    expect(await verifyShareToken(`${token}/`)).toBeNull()
  })
})
