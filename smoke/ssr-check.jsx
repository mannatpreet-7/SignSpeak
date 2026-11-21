import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server.js'
import App from '../src/App.jsx'

const routes = ['/', '/recognition', '/vocabulary', '/practice', '/dynamic-studio', '/emergency', '/speech', '/conversation', '/about', '/nope']

let failures = 0
for (const r of routes) {
  try {
    const html = renderToString(
      <StaticRouter location={r}>
        <App />
      </StaticRouter>
    )
    const ok = html.length > 800 && html.includes('SignSpeak')
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.padEnd(14)} ${html.length} bytes`)
    if (!ok) failures++
  } catch (err) {
    failures++
    console.log(`ERROR ${r}: ${err.message}\n${err.stack?.split('\n').slice(0, 4).join('\n')}`)
  }
}
console.log(failures === 0 ? '\nAll routes rendered successfully.' : `\n${failures} route(s) failed.`)
process.exit(failures === 0 ? 0 : 1)
