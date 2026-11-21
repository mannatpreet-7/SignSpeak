import { useEffect } from 'react'

/**
 * Adds the `in` class to `.reveal` elements as they scroll into view.
 * Falls back to showing everything if IntersectionObserver is unavailable.
 */
export default function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('.reveal:not(.in)'))
    if (!nodes.length) return undefined

    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('in'))
      return undefined
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    )

    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  })
}
