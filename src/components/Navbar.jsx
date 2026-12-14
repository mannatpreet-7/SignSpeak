import { useEffect, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import BrandMark from './BrandMark.jsx'
import Icon from './Icon.jsx'
import Magnetic from './Magnetic.jsx'
import { useScrolled, useScrollProgress } from '../hooks/useScroll.js'
import './Navbar.css'

const PRIMARY_LINKS = [
  { to: '/recognition', label: 'Recognise' },
  { to: '/conversation', label: 'Conversation' },
  { to: '/vocabulary', label: 'Vocabulary' },
  { to: '/dynamic-studio', label: 'Studio' },
  { to: '/practice', label: 'Practice' },
]

const SHEET_LINKS = [
  { to: '/', label: 'Home', icon: 'spark', end: true },
  { to: '/recognition', label: 'Live Recognition', icon: 'camera' },
  { to: '/conversation', label: 'Conversation', icon: 'message' },
  { to: '/speech', label: 'Text to Speech', icon: 'wave' },
  { to: '/vocabulary', label: 'Vocabulary', icon: 'grid' },
  { to: '/dynamic-studio', label: 'Gesture Studio', icon: 'layers' },
  { to: '/practice', label: 'Practice', icon: 'hand' },
  { to: '/about', label: 'About SignSpeak', icon: 'heart' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const scrolled = useScrolled(24)
  const progress = useScrollProgress()

  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <div className="fnav-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>

      <header className={`fnav ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
        <div className="fnav__bar">
          <Link to="/" className="fnav__brand" aria-label="SignSpeak home">
            <span className="fnav__mark">
              <BrandMark size={26} />
            </span>
            <span className="fnav__word">
              Sign<em>Speak</em>
            </span>
          </Link>

          <nav className="fnav__links" aria-label="Primary navigation">
            {PRIMARY_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} className="fnav__link">
                {({ isActive }) => (
                  <>
                    <span>{link.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="fnav-underline"
                        className="fnav__underline"
                        transition={{ type: 'spring', stiffness: 520, damping: 42 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="fnav__actions">
            <Magnetic className="fnav__magnetic">
              <Link to="/recognition" className="fnav__launch">
                <span>Launch</span>
                <Icon name="arrow" size={15} />
              </Link>
            </Magnetic>
            <button
              type="button"
              className="fnav__burger"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={open}
              aria-controls="primary-navigation"
            >
              {open ? (
                <Icon name="close" size={20} />
              ) : (
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <nav id="primary-navigation" className="fnav__sheet" aria-label="All destinations">
          <span className="fnav__sheet-label">Everywhere</span>
          <div className="fnav__sheet-links">
            {SHEET_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `fnav__sheet-link ${isActive ? 'is-active' : ''}`}
              >
                <span className="fnav__sheet-icon">
                  <Icon name={link.icon} size={17} />
                </span>
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/emergency"
              className={({ isActive }) => `fnav__sheet-link fnav__sheet-link--urgent ${isActive ? 'is-active' : ''}`}
            >
              <span className="fnav__sheet-icon">
                <Icon name="shield" size={17} />
              </span>
              Emergency Mode
            </NavLink>
          </div>
          <p className="fnav__sheet-note">
            <Icon name="lock" size={14} />
            Camera frames stay on your device
          </p>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.button
            type="button"
            className="fnav__scrim"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        )}
      </AnimatePresence>
    </>
  )
}