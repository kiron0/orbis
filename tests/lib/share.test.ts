import { parseShareLocation, sharedStateSchema } from "@/lib/share"

describe("share validation", () => {
  test("accepts editor and token preview URLs", () => {
    expect(parseShareLocation(new URLSearchParams())).toEqual({ mode: "edit" })
    const token = "somebase64payload.somesignature"
    expect(parseShareLocation(new URLSearchParams({ share: token }))).toEqual({
      mode: "loading",
      token,
    })
  })

  test("ignores every non-share param", () => {
    expect(
      parseShareLocation(new URLSearchParams("fbclid=facebook-id"))
    ).toEqual({ mode: "edit" })
    expect(
      parseShareLocation(
        new URLSearchParams(
          "share=token.signature&utm_source=facebook&fbclid=id"
        )
      )
    ).toEqual({ mode: "loading", token: "token.signature" })
    expect(
      parseShareLocation(
        new URLSearchParams("share=token.signature&anything=ignored")
      )
    ).toEqual({ mode: "loading", token: "token.signature" })
  })

  test("rejects duplicate share params", () => {
    expect(
      parseShareLocation(new URLSearchParams("share=a&share=b")).mode
    ).toBe("invalid")
  })

  test("rejects oversized token", () => {
    expect(
      parseShareLocation(new URLSearchParams({ share: "a".repeat(4_097) })).mode
    ).toBe("invalid")
  })

  test("rejects state outside rendering limits", () => {
    expect(
      sharedStateSchema.safeParse({
        k: 201,
        n: 1,
        colorStart: "red",
      }).success
    ).toBe(false)
  })

  describe("sharedStateSchema detailed validations", () => {
    const validState = {
      k: 2,
      n: 200,
      colorStart: "#000000",
      colorEnd: "#ffffff",
      opacity: 0.6,
      lineWidth: 1,
      glowEnabled: true,
      glowIntensity: 8,
      showPoints: false,
      showCircle: false,
    }

    test("accepts valid state at boundaries", () => {
      expect(sharedStateSchema.safeParse(validState).success).toBe(true)
      expect(sharedStateSchema.safeParse({ ...validState, k: 0 }).success).toBe(
        true
      )
      expect(
        sharedStateSchema.safeParse({ ...validState, k: 200 }).success
      ).toBe(true)
      expect(sharedStateSchema.safeParse({ ...validState, n: 2 }).success).toBe(
        true
      )
      expect(
        sharedStateSchema.safeParse({ ...validState, n: 1000 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, opacity: 0.05 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, opacity: 1 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, lineWidth: 0.2 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, lineWidth: 5 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, glowIntensity: 1 }).success
      ).toBe(true)
      expect(
        sharedStateSchema.safeParse({ ...validState, glowIntensity: 30 })
          .success
      ).toBe(true)
    })

    test("rejects invalid k values", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, k: -0.1 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, k: 200.1 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, k: Number.NaN }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({
          ...validState,
          k: Number.POSITIVE_INFINITY,
        }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({
          ...validState,
          k: Number.NEGATIVE_INFINITY,
        }).success
      ).toBe(false)
    })

    test("rejects invalid n values", () => {
      expect(sharedStateSchema.safeParse({ ...validState, n: 1 }).success).toBe(
        false
      )
      expect(
        sharedStateSchema.safeParse({ ...validState, n: 1001 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, n: 200.5 }).success
      ).toBe(false)
    })

    test("rejects invalid color formats", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, colorStart: "#fff" })
          .success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, colorStart: "#ff00ff00" })
          .success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, colorStart: "ff00ff" })
          .success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, colorStart: "#gg0000" })
          .success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, colorEnd: "invalid" })
          .success
      ).toBe(false)
    })

    test("rejects invalid opacity bounds", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, opacity: 0.04 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, opacity: 1.01 }).success
      ).toBe(false)
    })

    test("rejects invalid lineWidth bounds", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, lineWidth: 0.19 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, lineWidth: 5.1 }).success
      ).toBe(false)
    })

    test("rejects invalid glowIntensity bounds", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, glowIntensity: 0 }).success
      ).toBe(false)
      expect(
        sharedStateSchema.safeParse({ ...validState, glowIntensity: 31 })
          .success
      ).toBe(false)
    })

    test("rejects missing fields", () => {
      for (const key of Object.keys(validState)) {
        const copy = { ...validState }
        delete copy[key as keyof typeof validState]
        expect(sharedStateSchema.safeParse(copy).success).toBe(false)
      }
    })

    test("rejects extra fields", () => {
      expect(
        sharedStateSchema.safeParse({ ...validState, extra: 123 }).success
      ).toBe(false)
    })
  })
})
