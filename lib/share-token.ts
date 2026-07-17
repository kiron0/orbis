import { z } from "zod"

import { sharedStateSchema, shareTitleSchema, type SharedState } from "./share"

const MAX_TOKEN_LENGTH = 4_096

// Binary layout (16 bytes fixed):
// [0..3]   k          float32 LE
// [4..5]   n          uint16  LE
// [6..8]   colorStart RGB (3 bytes)
// [9..11]  colorEnd   RGB (3 bytes)
// [12]     opacity    uint8 (value * 255)
// [13]     lineWidth  uint8 (value * 50)
// [14]     glowIntensity uint8
// [15]     flags      uint8 bitfield: bit0=glowEnabled, bit1=showPoints, bit2=showCircle
// [16..]   title      UTF-8

const FIXED_SIZE = 16
const TOKEN_VERSION = 1

export interface SharedPattern {
  title: string
  state: SharedState
}

const payloadSchema = z
  .object({
    title: shareTitleSchema,
    state: sharedStateSchema,
  })
  .strict()

function getSecret(): string {
  const secret = process.env.NEXT_PUBLIC_ORBIS_SHARE_SECRET?.trim()
  if (!secret || secret.length < 32) {
    throw new Error(
      "NEXT_PUBLIC_ORBIS_SHARE_SECRET must be at least 32 characters"
    )
  }
  return secret
}

function base64urlEncode(data: Uint8Array): string {
  let binary = ""
  for (const byte of data) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function base64urlDecode(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/")
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

function parseHexColor(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function toHexColor(r: number, g: number, b: number): string {
  return (
    "#" +
    r.toString(16).padStart(2, "0") +
    g.toString(16).padStart(2, "0") +
    b.toString(16).padStart(2, "0")
  )
}

function encodeState(state: SharedState, title: string): Uint8Array {
  const titleBytes = new TextEncoder().encode(title)
  const buffer = new ArrayBuffer(FIXED_SIZE + titleBytes.length)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  view.setFloat32(0, state.k, true)
  view.setUint16(4, state.n, true)

  const [sr, sg, sb] = parseHexColor(state.colorStart)
  bytes[6] = sr
  bytes[7] = sg
  bytes[8] = sb

  const [er, eg, eb] = parseHexColor(state.colorEnd)
  bytes[9] = er
  bytes[10] = eg
  bytes[11] = eb

  bytes[12] = Math.round(state.opacity * 255)
  bytes[13] = Math.round(state.lineWidth * 50)
  bytes[14] = state.glowIntensity

  let flags = 0
  if (state.glowEnabled) flags |= 1
  if (state.showPoints) flags |= 2
  if (state.showCircle) flags |= 4
  bytes[15] = flags

  bytes.set(titleBytes, FIXED_SIZE)

  return bytes
}

function decodeState(bytes: Uint8Array): SharedPattern | null {
  if (bytes.length < FIXED_SIZE) return null

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  const k = view.getFloat32(0, true)
  const n = view.getUint16(4, true)
  const colorStart = toHexColor(bytes[6], bytes[7], bytes[8])
  const colorEnd = toHexColor(bytes[9], bytes[10], bytes[11])
  const opacity = Math.round((bytes[12] / 255) * 100) / 100
  const lineWidth = Math.round((bytes[13] / 50) * 10) / 10
  const glowIntensity = bytes[14]
  const flags = bytes[15]

  const state: SharedState = {
    k: Math.round(k * 100) / 100,
    n,
    colorStart,
    colorEnd,
    opacity: Math.max(0.05, opacity),
    lineWidth: Math.max(0.2, lineWidth),
    glowEnabled: (flags & 1) !== 0,
    glowIntensity,
    showPoints: (flags & 2) !== 0,
    showCircle: (flags & 4) !== 0,
  }

  const title = new TextDecoder().decode(bytes.slice(FIXED_SIZE)).trim()
  if (!title) return null

  const stateResult = sharedStateSchema.safeParse(state)
  const titleResult = shareTitleSchema.safeParse(title)
  if (!stateResult.success || !titleResult.success) return null

  return { title: titleResult.data, state: stateResult.data }
}

async function deriveKey(secret: string): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "HKDF",
    false,
    ["deriveKey"]
  )
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode("orbis-share-v1"),
      info: new TextEncoder().encode("aes-gcm-key"),
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  )
}

export async function createShareToken(
  state: SharedState,
  title: string
): Promise<string> {
  const validated = sharedStateSchema.parse(state)
  const validatedTitle = shareTitleSchema.parse(title)
  const secret = getSecret()

  const plaintext = encodeState(validated, validatedTitle)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(secret)

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintext as Uint8Array<ArrayBuffer>
  )

  // Format: version(1) + iv(12) + ciphertext(includes 16-byte auth tag)
  const output = new Uint8Array(1 + iv.length + ciphertext.byteLength)
  output[0] = TOKEN_VERSION
  output.set(iv, 1)
  output.set(new Uint8Array(ciphertext), 1 + iv.length)

  return base64urlEncode(output)
}

// Legacy fallback: decode old base64-only tokens (unsigned, pre-encryption)
function decodeLegacyToken(token: string): SharedPattern | null {
  try {
    const decoded = JSON.parse(new TextDecoder().decode(base64urlDecode(token)))
    const parsed = payloadSchema.safeParse(decoded)
    if (!parsed.success) return null
    return { title: parsed.data.title, state: parsed.data.state }
  } catch {
    return null
  }
}

export async function verifyShareToken(
  token: string
): Promise<SharedPattern | null> {
  try {
    if (!token || token.length > MAX_TOKEN_LENGTH) return null

    const raw = base64urlDecode(token)

    // Version check: encrypted tokens start with version byte
    if (raw.length > 0 && raw[0] === TOKEN_VERSION) {
      if (raw.length < 1 + 12 + 16) return null // version + iv + min auth tag

      const secret = getSecret()
      const iv = raw.slice(1, 13)
      const ciphertext = raw.slice(13)

      const key = await deriveKey(secret)
      const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv as Uint8Array<ArrayBuffer> },
        key,
        ciphertext as Uint8Array<ArrayBuffer>
      )

      return decodeState(new Uint8Array(plaintext))
    }

    // Legacy: try old format (base64 JSON with optional HMAC signature)
    const dotIndex = token.lastIndexOf(".")
    if (dotIndex >= 1) {
      const encodedPayload = token.slice(0, dotIndex)
      return decodeLegacyToken(encodedPayload)
    }

    return decodeLegacyToken(token)
  } catch {
    return null
  }
}
