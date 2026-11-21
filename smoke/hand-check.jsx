import { renderToStaticMarkup } from 'react-dom/server'
import HandCanvas from '../src/components/HandCanvas.jsx'
import { GESTURES } from '../src/data/gestures.js'

const parse = (html) => {
  const pts = []
  const re = /points="([^"]+)"/g
  let m
  while ((m = re.exec(html))) {
    const chain = m[1]
      .split(' ')
      .map((p) => p.split(',').map(Number))
      .filter((p) => p.length === 2 && p.every((n) => !Number.isNaN(n)))
    pts.push(chain)
  }
  return pts
}

let fail = 0
for (const g of GESTURES) {
  const html = renderToStaticMarkup(<HandCanvas gesture={g} size={200} animated={false} />)
  const chains = parse(html)
  // chains[0] = palm polygon, chains[1] = thumb->wrist, chains[2..6] = fingers
  if (chains.length !== 7) {
    console.log(`FAIL ${g.name}: expected 7 polylines, got ${chains.length}`)
    fail++
    continue
  }
  const all = chains.flat()
  const ys = all.map((p) => p[1])
  const xs = all.map((p) => p[0])
  const tips = [chains[1][chains[1].length - 1], ...chains.slice(2).map((c) => c[c.length - 1])]
  const ymin = Math.min(...ys).toFixed(1)
  const ymax = Math.max(...ys).toFixed(1)
  const xmin = Math.min(...xs).toFixed(1)
  const xmax = Math.max(...xs).toFixed(1)
  const inside =
    Number(ymin) > 44 && Number(ymax) < 222 && Number(xmin) > 18 && Number(xmax) < 186
  console.log(
    `${inside ? 'PASS' : 'FAIL'} ${g.name.padEnd(14)} bbox x[${xmin}..${xmax}] y[${ymin}..${ymax}] ` +
      `tips=${tips.map((t) => `${t[0].toFixed(0)},${t[1].toFixed(0)}`).join(' | ')}`
  )
  if (!inside) fail++
}
console.log(fail === 0 ? '\nAll gesture poses render inside the viewBox.' : `\n${fail} failed.`)
process.exit(fail === 0 ? 0 : 1)
