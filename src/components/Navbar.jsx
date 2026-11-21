import { useEffect, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import PixelIcon from './PixelIcon.jsx'
import './Navbar.css'

const PRIMARY_LINKS = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/recognition', label: 'Communicate', icon: 'communicate' },
  { to: '/conversation', label: 'Conversation', icon: 'conversation' },
  { to: '/vocabulary', label: 'Vocabulary', icon: 'vocabulary' },
  { to: '/practice', label: 'Practice', icon: 'practice' },
  { to: '/dynamic-studio', label: 'Gesture Studio', icon: 'studio' },
]

const EXTRA_LINKS = [
  { to: '/speech', label: 'Text to Speech', icon: 'speech' },
  { to: '/about', label: 'About SignSpeak', icon: 'about' },
]

function initialTheme() {
  if (typeof window === 'undefined') return 'light'
  try { return window.localStorage.getItem('signspeak.theme') === 'dark' ? 'dark' : 'light' } catch { return 'light' }
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(initialTheme)
  const location = useLocation()

  useEffect(() => { setOpen(false) }, [location.pathname])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { window.localStorage.setItem('signspeak.theme', theme) } catch { /* storage is optional */ }
  }, [theme])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const renderLink = (link) => (
    <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `pixel-nav__link ${isActive ? 'is-active' : ''} ${link.to === '/emergency' ? 'is-emergency' : ''}`}>
      <PixelIcon name={link.icon} size={19} />
      <span>{link.label}</span>
    </NavLink>
  )

  return (
    <>
      <header className={`pixel-nav ${open ? 'menu-open' : ''}`}>
        <div className="pixel-nav__topbar">
          <Link to="/" className="pixel-nav__brand" aria-label="SignSpeak home">
            <span className="pixel-nav__mark"><Logo /></span>
            <span><strong>SignSpeak</strong><small>Communicate together</small></span>
          </Link>
          <button type="button" className="pixel-nav__menu-toggle" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} aria-controls="primary-navigation">
            <PixelIcon name={open ? 'close' : 'menu'} size={22} />
          </button>
        </div>

        <nav id="primary-navigation" className="pixel-nav__body" aria-label="Primary navigation">
          <span className="pixel-nav__section-label">YOUR SPACE</span>
          <div className="pixel-nav__links">{PRIMARY_LINKS.map(renderLink)}</div>
          <span className="pixel-nav__section-label pixel-nav__section-label--tools">MORE TOOLS</span>
          <div className="pixel-nav__links">{EXTRA_LINKS.map(renderLink)}</div>
          <NavLink to="/emergency" className={({ isActive }) => `pixel-nav__link pixel-nav__emergency ${isActive ? 'is-active' : ''}`}>
            <PixelIcon name="emergency" size={19} /><span>Emergency Mode</span>
          </NavLink>
        </nav>

        <div className="pixel-nav__bottom">
          <div className="pixel-nav__local-note"><span className="pixel-status-mark" /><span><strong>Camera stays here</strong><small>Local browser processing</small></span></div>
          <button type="button" className="pixel-theme-toggle" onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} aria-pressed={theme === 'dark'}>
            <PixelIcon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
            <span>{theme === 'light' ? 'Dark theme' : 'Light theme'}</span>
            <span className={`pixel-theme-toggle__switch ${theme === 'dark' ? 'is-dark' : ''}`} aria-hidden="true"><i /></span>
          </button>
          <Link to="/recognition" className="pixel-nav__launch"><PixelIcon name="communicate" size={18} /> Start communicating</Link>
        </div>
      </header>
      {open && <button type="button" className="pixel-nav__scrim" onClick={() => setOpen(false)} aria-label="Close navigation" />}
    </>
  )
}
