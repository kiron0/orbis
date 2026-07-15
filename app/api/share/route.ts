import { NextResponse } from "next/server"

import { createShareToken, verifyShareToken } from "@/lib/share-jwt"
import { checkShareRateLimit } from "@/lib/rate-limit"
import { shareRequestSchema } from "@/lib/share"

const MAX_BODY_BYTES = 2_048

function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  )
}

export async function POST(request: Request) {
  const limit = checkShareRateLimit(clientIp(request))
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many share requests" },
      { status: 429, headers: { "retry-after": limit.retryAfter.toString() } }
    )
  }

  try {
    const declaredLength = Number(request.headers.get("content-length") ?? 0)
    if (declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request too large" }, { status: 413 })
    }

    const body = await request.text()
    if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request too large" }, { status: 413 })
    }

    let json: unknown
    try {
      json = JSON.parse(body)
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    }

    const shared = shareRequestSchema.safeParse(json)
    if (!shared.success) {
      return NextResponse.json({ error: "Invalid pattern" }, { status: 400 })
    }
    return NextResponse.json({
      token: createShareToken(shared.data.state, shared.data.title),
    })
  } catch {
    return NextResponse.json(
      { error: "Share service unavailable" },
      { status: 503 }
    )
  }
}

export function GET(request: Request) {
  try {
    const token = new URL(request.url).searchParams.get("token")
    const shared = token ? verifyShareToken(token) : null
    return shared
      ? NextResponse.json(shared)
      : NextResponse.json({ error: "Invalid share token" }, { status: 400 })
  } catch {
    return NextResponse.json(
      { error: "Share service unavailable" },
      { status: 503 }
    )
  }
}
