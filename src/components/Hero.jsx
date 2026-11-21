import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import PixelCommunicationArt from './PixelCommunicationArt.jsx'
import './Hero.css'

export default function Hero() {
  return (
    <section className="hero pixel-hero">
      <div className="wrap wrap-wide hero__inner">
        <div className="hero__copy">
          <span className="pill hero__badge"><span className="pixel-status-mark" /> A more human way to connect</span>
          <h1>SignSpeak</h1>
          <p className="pixel-hero__tagline">Communicate. Connect. Belong.</p>
          <p className="lead pixel-hero__lead">Turn sign language into words, and bridge the gap.</p>
          <p className="pixel-hero__detail">Explore a small browser-based communication prototype with local hand tracking, text, and optional speech. It is a starting point—not complete sign-language translation.</p>
          <div className="hero__cta">
            <Link to="/recognition" className="btn btn-primary"><Icon name="hand" size={17} />Start Communicating</Link>
            <Link to="/conversation" className="btn btn-ghost">Open Conversation<Icon name="arrow" size={16} /></Link>
          </div>
          <div className="pixel-hero__ready"><span className="pixel-status-mark" /><span><strong>Camera-ready</strong><small>Starts only when you choose</small></span></div>
        </div>
        <div className="pixel-hero__art-wrap">
          <div className="pixel-hero__speech-chip pixel-hero__speech-chip--one">Hello!</div>
          <div className="pixel-hero__speech-chip pixel-hero__speech-chip--two">You’re heard.</div>
          <PixelCommunicationArt />
          <div className="pixel-hero__caption"><span className="pixel-mini-mark">✦</span><span>Small gestures. More connection.</span></div>
          <span className="pixel-decoration pixel-decoration--a" aria-hidden="true">+</span>
          <span className="pixel-decoration pixel-decoration--b" aria-hidden="true">♡</span>
        </div>
      </div>
      <div className="wrap pixel-home-shortcuts">
        <Link to="/conversation" className="pixel-shortcut"><span className="pixel-shortcut__icon"><Icon name="message" size={19} /></span><span><strong>Conversation</strong><small>Chat naturally</small></span><Icon name="arrow" size={17} /></Link>
        <Link to="/vocabulary" className="pixel-shortcut"><span className="pixel-shortcut__icon"><Icon name="grid" size={19} /></span><span><strong>Vocabulary</strong><small>Explore references</small></span><Icon name="arrow" size={17} /></Link>
        <Link to="/practice" className="pixel-shortcut"><span className="pixel-shortcut__icon"><Icon name="hand" size={19} /></span><span><strong>Practice</strong><small>Explore the demo poses</small></span><Icon name="arrow" size={17} /></Link>
        <Link to="/emergency" className="pixel-shortcut pixel-shortcut--urgent"><span className="pixel-shortcut__icon"><Icon name="shield" size={19} /></span><span><strong>Emergency Mode</strong><small>Quick messages</small></span><Icon name="arrow" size={17} /></Link>
      </div>
    </section>
  )
}
