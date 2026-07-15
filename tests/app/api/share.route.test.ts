vi.mock("server-only", () => ({}))

import { GET, POST } from "@/app/api/share/route"

const state = {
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

describe("share API", () => {
  beforeEach(() => {
    process.env.ORBIS_SHARE_SECRET = "test-secret-0123456789-abcdefghijkl"
    delete process.env.ORBIS_SHARE_SECRET_PREVIOUS
  })

  test("creates then resolves a token", async () => {
    const created = await POST(
      new Request("http://localhost/api/share", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": crypto.randomUUID(),
        },
        body: JSON.stringify({ title: "My design", state }),
      })
    )
    expect(created.status).toBe(200)
    const { token } = (await created.json()) as { token: string }

    const resolved = GET(
      new Request(`http://localhost/api/share?token=${token}`)
    )
    expect(resolved.status).toBe(200)
    await expect(resolved.json()).resolves.toEqual({
      title: "My design",
      state,
    })
  })

  test("rejects malformed and oversized bodies", async () => {
    const invalid = await POST(
      new Request("http://localhost/api/share", {
        method: "POST",
        headers: { "x-forwarded-for": crypto.randomUUID() },
        body: "not-json",
      })
    )
    expect(invalid.status).toBe(400)

    const oversized = await POST(
      new Request("http://localhost/api/share", {
        method: "POST",
        headers: {
          "content-length": "2049",
          "x-forwarded-for": crypto.randomUUID(),
        },
        body: "{}",
      })
    )
    expect(oversized.status).toBe(413)
  })

  test("rate limits repeated creation requests", async () => {
    const ip = crypto.randomUUID()
    let response: Response | undefined
    for (let index = 0; index < 11; index++) {
      response = await POST(
        new Request("http://localhost/api/share", {
          method: "POST",
          headers: { "x-forwarded-for": ip },
          body: JSON.stringify(state),
        })
      )
    }
    expect(response?.status).toBe(429)
    expect(response?.headers.get("retry-after")).toBeTruthy()
  })
})
