import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import SpatialBackground from './components/SpatialBackground.jsx'
import Home from './pages/Home.jsx'
import Recognition from './pages/Recognition.jsx'
import Speech from './pages/Speech.jsx'
import Communication from './pages/Communication.jsx'
import About from './pages/About.jsx'
import Vocabulary from './pages/Vocabulary.jsx'
import DynamicGestureStudio from './pages/DynamicGestureStudio.jsx'
import Practice from './pages/Practice.jsx'
import Emergency from './pages/Emergency.jsx'
import NotFound from './pages/NotFound.jsx'
import { ConversationProvider } from './context/ConversationContext.jsx'

const TITLES = {
  '/': 'SignSpeak — Speak with your hands',
  '/recognition': 'Live Sign Recognition — SignSpeak',
  '/speech': 'Text-to-Speech — SignSpeak',
  '/conversation': 'Two-way Communication — SignSpeak',
  '/about': 'About SignSpeak — Assistive communication, built openly',
  '/vocabulary': 'ISL Vocabulary — SignSpeak',
  '/dynamic-studio': 'Dynamic Gesture Studio — SignSpeak',
  '/practice': 'Practice — SignSpeak',
  '/emergency': 'Emergency Messages — SignSpeak',
}

const pageTransition = {
  initial: { opacity: 0, y: 26, filter: 'blur(10px)' },
  enter: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    y: -18,
    filter: 'blur(8px)',
    transition: { duration: 0.34, ease: [0.4, 0, 1, 1] },
  },
}

export default function App() {
  const location = useLocation()

  useEffect(() => {
    document.title = TITLES[location.pathname] || 'SignSpeak — Speak with your hands'
  }, [location.pathname])

  return (
    <MotionConfig reducedMotion="user">
      <SpatialBackground />
      <div className="app-bg" aria-hidden="true" />
      <div className="app-grid" aria-hidden="true" />
      <div className="app-noise" aria-hidden="true" />

      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <ScrollToTop />
      <Navbar />

      <main id="main-content" tabIndex={-1}>
        <ConversationProvider>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              className="route-layer"
              initial="initial"
              animate="enter"
              exit="exit"
              variants={pageTransition}
            >
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/recognition" element={<Recognition />} />
                <Route path="/speech" element={<Speech />} />
                <Route path="/conversation" element={<Communication />} />
                <Route path="/about" element={<About />} />
                <Route path="/vocabulary" element={<Vocabulary />} />
                <Route path="/dynamic-studio" element={<DynamicGestureStudio />} />
                <Route path="/practice" element={<Practice />} />
                <Route path="/emergency" element={<Emergency />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </ConversationProvider>
      </main>

      <Footer />
    </MotionConfig>
  )
}