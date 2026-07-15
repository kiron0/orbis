import "server-only"

import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { z } from "zod"

import {
  shareTitleSchema,
  sharedStateSchema,
  type SharedState,
} from "@/lib/share"

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 365
const headerSchema = z
  .object({ alg: z.literal("HS256"), typ: z.literal("JWT"), kid: z.string() })
  .strict()
const payloadSchema = z
  .object({
    v: z.literal(2),
    iat: z.number().int().nonnegative(),
    exp: z.number().int().positive(),
    title: shareTitleSchema,
    state: sharedStateSchema,
  })
  .strict()

export interface SharedPattern {
  title: string
  state: SharedState
}

interface SigningKey {
  id: string
  secret: string
}

function keyId(secret: string): string {
  return createHash("sha256").update(secret).digest("base64url").slice(0, 12)
}

function readKeys(): SigningKey[] {
  const values = [
    process.env.ORBIS_SHARE_SECRET,
    ...(process.env.ORBIS_SHARE_SECRET_PREVIOUS?.split(",") ?? []),
  ]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value))

  if (values.length === 0 || values.some((value) => value.length < 32)) {
    throw new Error("Orbis share secrets must contain at least 32 characters")
  }

  return values.map((secret) => ({ id: keyId(secret), secret }))
}

function ttlSeconds(): number {
  const parsed = Number(process.env.ORBIS_SHARE_TOKEN_TTL_SECONDS)
  return Number.isSafeInteger(parsed) && parsed > 0
    ? parsed
    : DEFAULT_TTL_SECONDS
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

function sign(data: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(data).digest()
}

export function createShareToken(
  state: SharedState,
  title: string,
  now = Math.floor(Date.now() / 1000)
): string {
  const validated = sharedStateSchema.parse(state)
  const validatedTitle = shareTitleSchema.parse(title)
  const key = readKeys()[0]
  const encodedHeader = encode({ alg: "HS256", typ: "JWT", kid: key.id })
  const encodedPayload = encode({
    v: 2,
    iat: now,
    exp: now + ttlSeconds(),
    title: validatedTitle,
    state: validated,
  })
  const data = `${encodedHeader}.${encodedPayload}`
  return `${data}.${sign(data, key.secret).toString("base64url")}`
}

export function verifyShareToken(
  token: string,
  now = Math.floor(Date.now() / 1000)
): SharedPattern | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null

    const [encodedHeader, encodedPayload, encodedSignature] = parts
    const parsedHeader = headerSchema.safeParse(
      JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8"))
    )
    if (!parsedHeader.success) return null

    const key = readKeys().find(({ id }) => id === parsedHeader.data.kid)
    if (!key) return null

    const data = `${encodedHeader}.${encodedPayload}`
    const actual = Buffer.from(encodedSignature, "base64url")
    const expected = sign(data, key.secret)
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return null
    }

    const decoded = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    )
    const payload = payloadSchema.safeParse(decoded)
    if (
      !payload.success ||
      payload.data.iat > now + 60 ||
      payload.data.exp <= now
    ) {
      return null
    }
    return { title: payload.data.title, state: payload.data.state }
  } catch {
    return null
  }
}
