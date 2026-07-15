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
    expect(result).toEqual({ title: "My design", state })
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

  test("rejects token signed with different secret", async () => {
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
    const token = "somebase64payload.somesignature"
    expect(await verifyShareToken(token)).toBeNull()
  })

  test("rejects invalid title lengths at creation", async () => {
    await expect(createShareToken(state, "")).rejects.toThrow()
    await expect(createShareToken(state, "a".repeat(81))).rejects.toThrow()
  })

  test("rejects token with signed but invalid payload state", async () => {
    const badPayload = {
      title: "Bad Design",
      state: { ...state, k: 999 },
    }
    const base64urlEncode = (data: Uint8Array): string => {
      let binary = ""
      for (const byte of data) binary += String.fromCharCode(byte)
      return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "")
    }
    const textBytes = new TextEncoder().encode(JSON.stringify(badPayload))
    const encodedPayload = base64urlEncode(textBytes)
    const keyData = new TextEncoder().encode(secret)
    const key = await crypto.subtle.importKey(
      "raw",
      keyData.buffer as ArrayBuffer,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    )
    const encodedPayloadBytes = new TextEncoder().encode(encodedPayload)
    const signatureBytes = await crypto.subtle.sign(
      "HMAC",
      key,
      encodedPayloadBytes.buffer as ArrayBuffer
    )
    const signatureStr = base64urlEncode(new Uint8Array(signatureBytes))
    const token = `${encodedPayload}.${signatureStr}`

    expect(await verifyShareToken(token)).toBeNull()
  })
})
