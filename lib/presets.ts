export interface PatternPreset {
  name: string
  k: number
  n: number
  description: string
}

export const PRESETS: PatternPreset[] = [
  { name: "Cardioid", k: 2, n: 200, description: "Heart-shaped curve" },
  { name: "Nephroid", k: 3, n: 200, description: "Kidney shape" },
  { name: "Star", k: 5, n: 100, description: "Five-pointed star" },
  { name: "Rose", k: 7, n: 300, description: "Flower pattern" },
  { name: "Spiral", k: 1.618, n: 500, description: "Golden ratio spiral" },
  { name: "Mandala", k: 51, n: 400, description: "Intricate mandala" },
  { name: "Web", k: 97, n: 200, description: "Dense web pattern" },
  { name: "Trefoil", k: 4, n: 300, description: "Three-lobed curve" },
  { name: "Butterfly", k: 2.5, n: 240, description: "Layered butterfly wings" },
  { name: "Crown", k: 11, n: 220, description: "Sharp radial crown" },
  { name: "Eclipse", k: 12, n: 360, description: "Nested orbital arcs" },
  { name: "Galaxy", k: 89, n: 500, description: "Dense galactic spiral" },
  { name: "Lace", k: 73, n: 360, description: "Fine geometric lace" },
  { name: "Shell", k: 2.618, n: 420, description: "Silver-ratio shell" },
  { name: "Aurora", k: 37, n: 600, description: "Flowing light bands" },
  { name: "Clover", k: 4.5, n: 320, description: "Four-leaf structure" },
  { name: "Nova", k: 64, n: 512, description: "Exploding radial star" },
  { name: "Infinity", k: 2.01, n: 400, description: "Twisted cardioid loop" },
  {
    name: "Orchid",
    k: 29,
    n: 480,
    description: "Flowering Orchid-like geometry",
  },
  {
    name: "Hyperbola",
    k: 99,
    n: 300,
    description: "Hyperbolic nested envelopes",
  },
  { name: "Pentagram", k: 21, n: 105, description: "Star polygon structure" },
  {
    name: "Pinwheel",
    k: 1.5,
    n: 600,
    description: "Smooth sweeping pinwheel arms",
  },
  { name: "Cascade", k: 134, n: 200, description: "Cascading radial fan" },
  { name: "Mesh", k: 41, n: 1000, description: "Dense woven mesh grid" },
]
