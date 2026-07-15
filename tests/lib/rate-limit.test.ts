import { checkShareRateLimit } from "@/lib/rate-limit"

describe("share rate limiter", () => {
  test("allows ten requests per minute then returns retry delay", () => {
    const key = `client-${crypto.randomUUID()}`
    for (let index = 0; index < 10; index++) {
      expect(checkShareRateLimit(key, 1_000).allowed).toBe(true)
    }

    expect(checkShareRateLimit(key, 1_000)).toEqual({
      allowed: false,
      retryAfter: 60,
    })
    expect(checkShareRateLimit(key, 61_000).allowed).toBe(true)
  })
})
