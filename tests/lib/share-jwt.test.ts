vi.mock("server-only", () => ({}))

import { createShareToken, verifyShareToken } from "@/lib/share-jwt"
import type { SharedState } from "@/lib/share"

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

const firstSecret = "first-secret-0123456789-abcdefghijk"
const secondSecret = "second-secret-0123456789-abcdefghij"

describe("share JWT", () => {
  beforeEach(() => {
    process.env.ORBIS_SHARE_SECRET = firstSecret
    delete process.env.ORBIS_SHARE_SECRET_PREVIOUS
    process.env.ORBIS_SHARE_TOKEN_TTL_SECONDS = "3600"
  })

  test("creates and verifies a signed pattern", () => {
    const token = createShareToken(state, "My design", 1_800_000_000)
    expect(verifyShareToken(token, 1_800_000_001)).toEqual({
      title: "My design",
      state,
    })
  })

  test("rejects malformed and tampered tokens", () => {
    expect(verifyShareToken("not-a-jwt", 1_800_000_001)).toBeNull()

    const token = createShareToken(state, "My design", 1_800_000_000)
    const [header, payload, signature] = token.split(".")
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    )
    decoded.state.k = 99
    const tampered = `${header}.${Buffer.from(JSON.stringify(decoded)).toString("base64url")}.${signature}`
    expect(verifyShareToken(tampered, 1_800_000_001)).toBeNull()
  })

  test("rejects expired and future-issued tokens", () => {
    const token = createShareToken(state, "My design", 1_800_000_000)
    expect(verifyShareToken(token, 1_800_003_600)).toBeNull()
    expect(verifyShareToken(token, 1_799_999_900)).toBeNull()
  })

  test("verifies old links during secret rotation", () => {
    const oldToken = createShareToken(state, "My design", 1_800_000_000)
    process.env.ORBIS_SHARE_SECRET = secondSecret
    process.env.ORBIS_SHARE_SECRET_PREVIOUS = firstSecret

    expect(verifyShareToken(oldToken, 1_800_000_001)).toEqual({
      title: "My design",
      state,
    })
    expect(createShareToken(state, "My design", 1_800_000_000)).not.toBe(
      oldToken
    )
  })

  test("requires strong signing secrets", () => {
    process.env.ORBIS_SHARE_SECRET = "short"
    expect(() => createShareToken(state, "My design")).toThrow(/32 characters/)
  })
})
