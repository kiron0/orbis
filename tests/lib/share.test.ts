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

  test("rejects unknown and duplicate URL params", () => {
    expect(parseShareLocation(new URLSearchParams("other=1")).mode).toBe(
      "invalid"
    )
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
})
