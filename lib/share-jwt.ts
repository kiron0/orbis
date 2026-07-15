import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"
import { z } from "zod"

import { sharedStateSchema, type SharedState } from "@/lib/share"

const header = { alg: "HS256", typ: "JWT" } as const
const payloadSchema = z
  .object({ v: z.literal(1), state: sharedStateSchema })
  .strict()

function secret(): string {
  const value = process.env.ORBIS_SHARE_SECRET
  if (!value || value.length < 32) {
    throw new Error("ORBIS_SHARE_SECRET must contain at least 32 characters")
  }
  return value
}

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

function sign(data: string): Buffer {
  return createHmac("sha256", secret()).update(data).digest()
}

export function createShareToken(state: SharedState): string {
  const validated = sharedStateSchema.parse(state)
  const data = `${encode(header)}.${encode({ v: 1, state: validated })}`
  return `${data}.${sign(data).toString("base64url")}`
}

export function verifyShareToken(token: string): SharedState | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null

    const [encodedHeader, encodedPayload, encodedSignature] = parts
    const parsedHeader = JSON.parse(
      Buffer.from(encodedHeader, "base64url").toString("utf8")
    ) as unknown
    if (
      !parsedHeader ||
      typeof parsedHeader !== "object" ||
      (parsedHeader as Record<string, unknown>).alg !== header.alg ||
      (parsedHeader as Record<string, unknown>).typ !== header.typ
    ) {
      return null
    }

    const data = `${encodedHeader}.${encodedPayload}`
    const actual = Buffer.from(encodedSignature, "base64url")
    const expected = sign(data)
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      return null
    }

    const payload = payloadSchema.safeParse(
      JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"))
    )
    return payload.success ? payload.data.state : null
  } catch {
    return null
  }
}
