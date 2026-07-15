import { parseShareLocation, sharedStateSchema } from "@/lib/share"

describe("share validation", () => {
  test("accepts editor and JWT preview URLs", () => {
    expect(parseShareLocation(new URLSearchParams())).toEqual({ mode: "edit" })
    const token = `${"a".repeat(10)}.${"b".repeat(10)}.${"c".repeat(43)}`
    expect(parseShareLocation(new URLSearchParams({ share: token }))).toEqual({
      mode: "loading",
      token,
    })
  })

  test("rejects unknown, duplicate, and malformed URL params", () => {
    expect(parseShareLocation(new URLSearchParams("other=1")).mode).toBe(
      "invalid"
    )
    expect(
      parseShareLocation(new URLSearchParams("share=a&share=b")).mode
    ).toBe("invalid")
    expect(parseShareLocation(new URLSearchParams("share=bad")).mode).toBe(
      "invalid"
    )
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
