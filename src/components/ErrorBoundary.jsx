import { Component } from 'react'
import './ErrorBoundary.css'

export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    // Keep diagnostics local to the browser console; do not upload application data.
    console.error('SignSpeak UI error boundary caught an error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error" role="alert">
          <section className="app-error__panel">
            <span className="label">SignSpeak recovery</span>
            <h1>Something interrupted this page.</h1>
            <p>Reload SignSpeak to try again, or return to the home page. Reloading may clear the in-memory conversation in this tab.</p>
            <div className="app-error__actions">
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload SignSpeak</button>
              <a className="btn btn-ghost" href="#/">Return home</a>
            </div>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}
