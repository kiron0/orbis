import { act, renderHook, waitFor } from "@testing-library/react"
import { vi } from "vitest"

import { ORBIS_STORAGE_KEY, useOrbis } from "@/hooks/use-orbis"

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}))

const savedCustomization = {
  k: 3.5,
  n: 360,
  colorStart: "#112233",
  colorEnd: "#abcdef",
  opacity: 0.8,
  lineWidth: 2,
  glowEnabled: false,
  glowIntensity: 12,
  showPoints: true,
  showCircle: true,
}

const storage = new Map<string, string>()
const localStorageMock = {
  clear: () => storage.clear(),
  getItem: (key: string) => storage.get(key) ?? null,
  removeItem: (key: string) => storage.delete(key),
  setItem: (key: string, value: string) => storage.set(key, value),
}

describe("useOrbis local customization", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", localStorageMock)
    localStorage.clear()
  })

  test("loads and saves the same fields used by sharing", async () => {
    localStorage.setItem(ORBIS_STORAGE_KEY, JSON.stringify(savedCustomization))

    const { result } = renderHook(() => useOrbis())

    await waitFor(() => expect(result.current.state.k).toBe(3.5))

    act(() => {
      result.current.setOpacity(0.9)
      result.current.toggleAnimation()
      result.current.setAnimationSpeed(0.01)
    })

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem(ORBIS_STORAGE_KEY) ?? "")).toEqual(
        {
          ...savedCustomization,
          opacity: 0.9,
        }
      )
    })
  })

  test("reset restores defaults and removes saved customization", async () => {
    localStorage.setItem(ORBIS_STORAGE_KEY, JSON.stringify(savedCustomization))

    const { result } = renderHook(() => useOrbis())
    await waitFor(() => expect(result.current.state.k).toBe(3.5))

    act(() => result.current.resetCustomization())

    await waitFor(() => {
      expect(result.current.state.k).toBe(2)
      expect(result.current.state.n).toBe(200)
      expect(localStorage.getItem(ORBIS_STORAGE_KEY)).toBeNull()
    })
  })

  test("does not expose default state when rendered in edit mode with saved customization", () => {
    localStorage.setItem(ORBIS_STORAGE_KEY, JSON.stringify(savedCustomization))

    const editModeKValues: number[] = []
    renderHook(() => {
      const hook = useOrbis()
      if (hook.mode === "edit") {
        editModeKValues.push(hook.state.k)
      }
      return hook
    })

    expect(editModeKValues).toContain(3.5)
    expect(editModeKValues).not.toContain(2)
  })

  test("does not rewrite localStorage when only animation state changes", async () => {
    localStorage.setItem(ORBIS_STORAGE_KEY, JSON.stringify(savedCustomization))
    const setItemSpy = vi.spyOn(localStorageMock, "setItem")
    const removeItemSpy = vi.spyOn(localStorageMock, "removeItem")

    const { result } = renderHook(() => useOrbis())
    await waitFor(() => expect(result.current.state.k).toBe(3.5))

    setItemSpy.mockClear()
    removeItemSpy.mockClear()

    act(() => {
      result.current.toggleAnimation()
      result.current.setAnimationSpeed(0.01)
    })

    expect(setItemSpy).not.toHaveBeenCalled()
    expect(removeItemSpy).not.toHaveBeenCalled()

    setItemSpy.mockRestore()
    removeItemSpy.mockRestore()
  })
})
