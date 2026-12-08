import { ImageResponse } from "next/og"
import { siteConfig } from "@/config"

import { formatMultiplier } from "@/lib/format"
import { verifyShareToken } from "@/lib/share-token"

export const runtime = "nodejs"

const WIDTH = 1200
const HEIGHT = 630
const CENTER_X = 600
const CENTER_Y = 292
const RADIUS = 252

function hexToRgb(hex: string) {
  const value = hex.slice(1)
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

function mixColor(start: string, end: string, amount: number) {
  const from = hexToRgb(start)
  const to = hexToRgb(end)
  return `rgb(${from.map((value, index) => Math.round(value + (to[index] - value) * amount)).join(",")})`
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const tokens = url.searchParams.getAll("share")
  const pattern = tokens.length === 1 ? await verifyShareToken(tokens[0]) : null

  if (!pattern) {
    return new Response("Invalid share token", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  }

  const { title, state } = pattern
  const points = Array.from({ length: state.n }, (_, index) => {
    const angle = (index / state.n) * Math.PI * 2 - Math.PI / 2
    return {
      x: CENTER_X + Math.cos(angle) * RADIUS,
      y: CENTER_Y + Math.sin(angle) * RADIUS,
    }
  })
  const lines = points.map((point, index) => {
    const target = (index * state.k) % state.n
    const targetIndex = Math.floor(target)
    const nextIndex = (targetIndex + 1) % state.n
    const amount = target - targetIndex
    const end = {
      x:
        points[targetIndex].x +
        (points[nextIndex].x - points[targetIndex].x) * amount,
      y:
        points[targetIndex].y +
        (points[nextIndex].y - points[targetIndex].y) * amount,
    }

    return (
      <line
        key={index}
        x1={point.x}
        y1={point.y}
        x2={end.x}
        y2={end.y}
        stroke={mixColor(state.colorStart, state.colorEnd, index / state.n)}
        strokeWidth={Math.max(1, state.lineWidth * 1.5)}
        strokeOpacity={state.opacity}
      />
    )
  })

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#09090b",
        color: "white",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          background: `radial-gradient(circle at center, ${state.colorStart}24 0%, transparent 58%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: -230,
          left: -190,
          width: 560,
          height: 560,
          display: "flex",
          borderRadius: "50%",
          background: `radial-gradient(circle at center, ${state.colorStart}70 0%, ${state.colorStart}24 44%, transparent 72%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: -210,
          bottom: -250,
          width: 600,
          height: 600,
          display: "flex",
          borderRadius: "50%",
          background: `radial-gradient(circle at center, ${state.colorEnd}70 0%, ${state.colorEnd}24 44%, transparent 72%)`,
        }}
      />
      <svg
        width={WIDTH}
        height={HEIGHT}
        style={{ position: "absolute", inset: 0 }}
      >
        {lines}
        {state.showCircle && (
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={RADIUS}
            fill="none"
            stroke="white"
            strokeOpacity="0.35"
          />
        )}
        {state.showPoints &&
          points.map((point, index) => (
            <circle
              key={index}
              cx={point.x}
              cy={point.y}
              r="2.5"
              fill="white"
              fillOpacity="0.75"
            />
          ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 42,
          right: 42,
          bottom: 26,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              fontSize: 27,
              fontWeight: 600,
              maxWidth: 940,
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 16,
              color: "rgba(255,255,255,0.55)",
            }}
          >
            Multiplier {formatMultiplier(state.k)} · {state.n} points
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 20,
            color: "rgba(255,255,255,0.75)",
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3.75 17.83 17.83M19.14 7.88 9.86 19.97M19.14 16.13 4.03 14.14M12 20.25 6.17 6.17M4.86 16.13 14.14 4.03M4.86 7.88 19.97 9.86"
              stroke="#f4f4f5"
              strokeWidth="1.15"
              strokeLinecap="round"
              opacity="0.55"
            />
            <circle
              cx="12"
              cy="12"
              r="8.25"
              stroke="#f4f4f5"
              strokeWidth="1.55"
            />
            <circle
              cx="12"
              cy="20.25"
              r="1.75"
              fill="#09090b"
              stroke="#f4f4f5"
              strokeWidth="1.5"
            />
            <circle
              cx="4.86"
              cy="7.88"
              r="1.75"
              fill="#09090b"
              stroke="#f4f4f5"
              strokeWidth="1.5"
            />
            <circle
              cx="19.14"
              cy="7.88"
              r="2.1"
              fill="#5ec5d4"
              stroke="#5ec5d4"
              strokeWidth="1.5"
            />
          </svg>
          <span>{siteConfig.name}</span>
        </div>
      </div>
    </div>,
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    }
  )
}
