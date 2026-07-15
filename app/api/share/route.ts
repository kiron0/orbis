import { NextResponse } from "next/server"

import { createShareToken, verifyShareToken } from "@/lib/share-jwt"
import { sharedStateSchema } from "@/lib/share"

export async function POST(request: Request) {
  try {
    const state = sharedStateSchema.safeParse(await request.json())
    if (!state.success) {
      return NextResponse.json({ error: "Invalid pattern" }, { status: 400 })
    }
    return NextResponse.json({ token: createShareToken(state.data) })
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
    const state = token ? verifyShareToken(token) : null
    return state
      ? NextResponse.json({ state })
      : NextResponse.json({ error: "Invalid share token" }, { status: 400 })
  } catch {
    return NextResponse.json(
      { error: "Share service unavailable" },
      { status: 503 }
    )
  }
}
