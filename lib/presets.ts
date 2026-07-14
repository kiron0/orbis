export interface ChordPreset {
  name: string
  k: number
  n: number
  description: string
}

export const PRESETS: ChordPreset[] = [
  { name: "Cardioid", k: 2, n: 200, description: "Heart-shaped curve" },
  { name: "Nephroid", k: 3, n: 200, description: "Kidney shape" },
  { name: "Star", k: 5, n: 100, description: "Five-pointed star" },
  { name: "Rose", k: 7, n: 300, description: "Flower pattern" },
  { name: "Spiral", k: 1.618, n: 500, description: "Golden ratio spiral" },
  { name: "Mandala", k: 51, n: 400, description: "Intricate mandala" },
  { name: "Web", k: 97, n: 200, description: "Dense web pattern" },
  { name: "Trefoil", k: 4, n: 300, description: "Three-lobed curve" },
]
