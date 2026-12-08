import { fireEvent, render, screen } from "@testing-library/react"
import { vi } from "vitest"

import type { OrbisState } from "@/hooks/use-orbis"
import { ControlPanel } from "@/components/control-panel"

const mockState: OrbisState = {
  k: 2,
  n: 200,
  colorStart: "#4f46e5",
  colorEnd: "#f43f5e",
  opacity: 0.6,
  lineWidth: 1,
  glowEnabled: true,
  glowIntensity: 8,
  isAnimating: true,
  animationSpeed: 0.0025,
  showPoints: false,
  showCircle: false,
}

const defaultProps = {
  open: true,
  onOpenChange: vi.fn(),
  state: mockState,
  setK: vi.fn(),
  setN: vi.fn(),
  setColorStart: vi.fn(),
  setColorEnd: vi.fn(),
  setOpacity: vi.fn(),
  setLineWidth: vi.fn(),
  setGlowEnabled: vi.fn(),
  setGlowIntensity: vi.fn(),
  setShowPoints: vi.fn(),
  setShowCircle: vi.fn(),
  setAnimationSpeed: vi.fn(),
  toggleAnimation: vi.fn(),
  applyPreset: vi.fn(),
  resetCustomization: vi.fn(),
  shareUrl: vi.fn().mockResolvedValue(""),
  presets: [],
  onExport: vi.fn(),
}

describe("ControlPanel Speed Options", () => {
  test("does not render speed options when not animating", () => {
    const props = {
      ...defaultProps,
      state: { ...mockState, isAnimating: false },
    }
    render(<ControlPanel {...props} />)
    expect(screen.queryByText("0.5x")).not.toBeInTheDocument()
  })

  test("renders all speed options when animating", () => {
    render(<ControlPanel {...defaultProps} />)
    expect(screen.getByText("0.25x")).toBeInTheDocument()
    expect(screen.getByText("0.5x")).toBeInTheDocument()
    expect(screen.getByText("1x")).toBeInTheDocument()
    expect(screen.getByText("1.25x")).toBeInTheDocument()
    expect(screen.getByText("1.5x")).toBeInTheDocument()
    expect(screen.getByText("1.75x")).toBeInTheDocument()
    expect(screen.getByText("2x")).toBeInTheDocument()
  })

  test("calls setAnimationSpeed with correct value when speed option clicked", () => {
    const setAnimationSpeed = vi.fn()
    const props = { ...defaultProps, setAnimationSpeed }
    render(<ControlPanel {...props} />)

    const option15 = screen.getByText("1.5x")
    fireEvent.click(option15)
    expect(setAnimationSpeed).toHaveBeenCalledWith(0.0075)

    const option2 = screen.getByText("2x")
    fireEvent.click(option2)
    expect(setAnimationSpeed).toHaveBeenCalledWith(0.01)

    const option05 = screen.getByText("0.5x")
    fireEvent.click(option05)
    expect(setAnimationSpeed).toHaveBeenCalledWith(0.0025)

    const option025 = screen.getByText("0.25x")
    fireEvent.click(option025)
    expect(setAnimationSpeed).toHaveBeenCalledWith(0.00125)
  })
})

describe("ControlPanel StepperInput", () => {
  test("allows stepping to min/max even when remaining delta is smaller than step", () => {
    const setK = vi.fn()
    render(
      <ControlPanel
        {...defaultProps}
        setK={setK}
        state={{ ...mockState, k: 199.95 }}
      />
    )

    const stepInput = screen.getByLabelText("Multiplier step")
    fireEvent.change(stepInput, { target: { value: "0.1" } })
    fireEvent.blur(stepInput)

    const increaseBtn = screen.getByLabelText("Increase Multiplier")
    expect(increaseBtn).not.toBeDisabled()
    fireEvent.click(increaseBtn)
    expect(setK).toHaveBeenCalledWith(200)
  })

  test("restores previous step when blurring 0", () => {
    const setN = vi.fn()
    render(<ControlPanel {...defaultProps} setN={setN} />)

    const stepInput = screen.getByLabelText("Points step") as HTMLInputElement
    expect(stepInput.value).toBe("1")

    fireEvent.change(stepInput, { target: { value: "0" } })
    fireEvent.blur(stepInput)

    expect(stepInput.value).toBe("1")
    expect(screen.getByLabelText("Increase Points")).not.toBeDisabled()
    expect(screen.getByLabelText("Decrease Points")).not.toBeDisabled()
  })
})
