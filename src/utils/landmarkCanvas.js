export const HAND_SKELETON_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
]

export function clearLandmarkCanvas(canvas) {
  if (!canvas) return
  const context = canvas.getContext('2d')
  const rect = canvas.getBoundingClientRect()
  if (context && rect.width && rect.height) context.clearRect(0, 0, rect.width, rect.height)
}

export function drawHandSkeleton(canvas, landmarks, { mirrored = true } = {}) {
  if (!canvas || !landmarks || landmarks.length !== 21) return
  const rect = canvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.round(rect.width * dpr)
  const height = Math.round(rect.height * dpr)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  const context = canvas.getContext('2d')
  if (!context) return
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, rect.width, rect.height)

  const point = (landmark) => [
    (mirrored ? 1 - landmark.x : landmark.x) * rect.width,
    landmark.y * rect.height,
  ]

  context.lineWidth = 2.5
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.strokeStyle = 'rgba(144, 224, 255, .94)'
  context.shadowColor = 'rgba(105, 123, 255, .4)'
  context.shadowBlur = 8
  HAND_SKELETON_EDGES.forEach(([from, to]) => {
    const [x1, y1] = point(landmarks[from])
    const [x2, y2] = point(landmarks[to])
    context.beginPath()
    context.moveTo(x1, y1)
    context.lineTo(x2, y2)
    context.stroke()
  })

  const tips = new Set([4, 8, 12, 16, 20])
  landmarks.forEach((landmark, index) => {
    const [x, y] = point(landmark)
    context.beginPath()
    context.arc(x, y, tips.has(index) ? 4.4 : 3.1, 0, Math.PI * 2)
    context.fillStyle = tips.has(index) ? '#d9d4ff' : '#75ddff'
    context.fill()
    context.strokeStyle = 'rgba(255,255,255,.9)'
    context.lineWidth = 1
    context.stroke()
  })
}
