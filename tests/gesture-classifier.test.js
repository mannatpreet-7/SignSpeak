import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyHandPose } from '../src/hooks/useHandTracking.js'

function handPose({ fingers, thumb }) {
  const points = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  const chains = [[5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]]
  chains.forEach(([mcp, pip, tip], index) => {
    const x = 0.24 + index * 0.16
    points[mcp] = { x, y: 0.62, z: 0 }
    points[pip] = { x, y: 0.5, z: 0 }
    points[tip] = fingers[index]
      ? { x, y: 0.38, z: 0 }
      : { x: x - 0.1, y: 0.44, z: 0 }
  })
  points[2] = { x: 0.72, y: 0.5, z: 0 }
  points[3] = { x: 0.82, y: 0.5, z: 0 }
  points[4] = thumb
    ? { x: 0.92, y: 0.5, z: 0 }
    : { x: 0.75, y: 0.56, z: 0 }
  return points
}

const cases = [
  { name: 'open palm', id: 'hello', fingers: [true, true, true, true], thumb: true },
  { name: 'peace pose', id: 'peace', fingers: [true, true, false, false], thumb: false },
  { name: 'index point', id: 'point', fingers: [true, false, false, false], thumb: false },
  { name: 'thumbs up', id: 'yes', fingers: [false, false, false, false], thumb: true },
  { name: 'closed fist', id: 'fist', fingers: [false, false, false, false], thumb: false },
]

for (const pose of cases) {
  test(`classifies the supported ${pose.name} rule`, () => {
    const result = classifyHandPose(handPose(pose))
    assert.equal(result?.gesture?.id, pose.id)
    assert.equal(result?.matchQuality, 'clear')
  })
}

test('rejects an unlisted three-finger pose', () => {
  assert.equal(classifyHandPose(handPose({ fingers: [true, true, true, false], thumb: true })), null)
})

test('rejects an incomplete landmark set', () => {
  assert.equal(classifyHandPose(Array(20).fill({ x: 0, y: 0, z: 0 })), null)
})

test('uniform scaling and translation do not change the angle-rule label', () => {
  const source = handPose({ fingers: [true, true, false, false], thumb: false })
  const transformed = source.map(({ x, y, z }) => ({ x: x * 0.4 + 0.2, y: y * 0.4 + 0.1, z: z * 0.4 }))
  assert.equal(classifyHandPose(transformed)?.gesture?.id, 'peace')
})
