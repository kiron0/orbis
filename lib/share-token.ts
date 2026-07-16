import { z } from "zod"

import { sharedStateSchema, shareTitleSchema, type SharedState } from "./share"

const MAX_TOKEN_LENGTH = 4_096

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

function textToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function bytesToText(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes)
}

async function hmacSign(data: string, secret: string): Promise<string> {
  const keyData = textToBytes(secret)
  const key = await crypto.subtle.importKey(
    "raw",
    keyData.buffer as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const dataBytes = textToBytes(data)
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    dataBytes.buffer as ArrayBuffer
  )
  return base64urlEncode(new Uint8Array(signature))
}

async function hmacVerify(
  data: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const keyData = textToBytes(secret)
  const key = await crypto.subtle.importKey(
    "raw",
    keyData.buffer as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  )
  const sigBytes = base64urlDecode(signature)
  const dataBytes = textToBytes(data)
  return crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes.buffer as ArrayBuffer,
    dataBytes.buffer as ArrayBuffer
  )
}

export async function createShareToken(
  state: SharedState,
  title: string
): Promise<string> {
  const validated = sharedStateSchema.parse(state)
  const validatedTitle = shareTitleSchema.parse(title)
  const secret = getSecret()

  const payload = JSON.stringify({ title: validatedTitle, state: validated })
  const encodedPayload = base64urlEncode(textToBytes(payload))
  const signature = await hmacSign(encodedPayload, secret)

  return `${encodedPayload}.${signature}`
}

function decodeUnsignedToken(token: string): SharedPattern | null {
  try {
    const decoded = JSON.parse(bytesToText(base64urlDecode(token)))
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
    if (token.length > MAX_TOKEN_LENGTH) return null

    const dotIndex = token.lastIndexOf(".")
    if (dotIndex < 1) {
      return decodeUnsignedToken(token)
    }

    const encodedPayload = token.slice(0, dotIndex)
    const signature = token.slice(dotIndex + 1)

    const secret = getSecret()
    const valid = await hmacVerify(encodedPayload, signature, secret)
    if (!valid) {
      return decodeUnsignedToken(token)
    }

    const decoded = JSON.parse(bytesToText(base64urlDecode(encodedPayload)))
    const parsed = payloadSchema.safeParse(decoded)
    if (!parsed.success) return null

    return { title: parsed.data.title, state: parsed.data.state }
  } catch {
    return null
  }
}
