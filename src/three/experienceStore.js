/**
 * Mutable, render-loop-friendly experience state.
 * Kept free of Three.js imports so the background chunk stays lazy.
 */
export const experience = {
  progress: 0,
  pointer: { x: 0, y: 0 },
  route: '/',
  hidden: false,
}

/** Per-route accent pairs (hex) for the 3D atmosphere. */
export const ROUTE_PALETTE = {
  '/': ['#6f8cff', '#cbbdff'],
  '/recognition': ['#6fe3ff', '#6f8cff'],
  '/conversation': ['#b9a6ff', '#ff8aa6'],
  '/speech': ['#6fe3ff', '#b9a6ff'],
  '/vocabulary': ['#9ab0ff', '#5fe0bd'],
  '/practice': ['#6f8cff', '#f2c879'],
  '/dynamic-studio': ['#b9a6ff', '#6fe3ff'],
  '/emergency': ['#ff8aa6', '#cbbdff'],
  '/about': ['#cbbdff', '#6f8cff'],
  default: ['#6f8cff', '#b9a6ff'],
}

export function paletteFor(path) {
  return ROUTE_PALETTE[path] || ROUTE_PALETTE.default
}

/** Camera offsets per route — subtle, so the space shifts as you travel. */
export const ROUTE_CAMERA = {
  '/': { x: 0, y: 0, z: 0 },
  '/recognition': { x: -0.4, y: 0.15, z: 0.5 },
  '/conversation': { x: 0.5, y: -0.1, z: -0.3 },
  '/speech': { x: -0.3, y: 0.2, z: 0.2 },
  '/vocabulary': { x: 0.3, y: 0.1, z: 0.4 },
  '/practice': { x: -0.2, y: -0.15, z: 0.3 },
  '/dynamic-studio': { x: 0.45, y: 0.2, z: 0 },
  '/emergency': { x: -0.5, y: 0.1, z: -0.2 },
  '/about': { x: 0.2, y: -0.2, z: 0.6 },
  default: { x: 0, y: 0, z: 0 },
}