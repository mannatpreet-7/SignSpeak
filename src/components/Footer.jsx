import { Link } from 'react-router-dom'
import BrandMark from './BrandMark.jsx'
import './Footer.css'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Live Recognition', to: '/recognition' },
      { label: 'Practice', to: '/practice' },
      { label: 'Conversation', to: '/conversation' },
      { label: 'Text-to-Speech', to: '/speech' },
      { label: 'Dynamic Gesture Studio', to: '/dynamic-studio' },
      { label: 'Emergency messages', to: '/emergency' },
    ],
  },
  {
    title: 'Explore',
    links: [
      { label: 'About SignSpeak', to: '/about' },
      { label: 'Vocabulary references', to: '/vocabulary' },
      { label: 'Official ISLRTC dictionary', href: 'https://divyangjan.depwd.gov.in/islrtc/' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__glow" aria-hidden="true" />
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="footer__logo" aria-label="SignSpeak home">
              <span className="footer__mark">
                <BrandMark size={30} />
              </span>
              <span className="footer__wordmark">
                Sign<span>Speak</span>
              </span>
            </Link>
            <p className="footer__blurb">
              A local-first communication prototype connecting a small pose vocabulary, text, and
              browser voice. Camera frames and landmarks remain in the browser.
            </p>
            <div className="footer__badges">
              <span className="pill">Camera processed locally</span>
              <span className="pill">Browser-native APIs</span>
              <span className="pill">No paid API dependency</span>
            </div>
          </div>

          <div className="footer__cols">
            {COLUMNS.map((col) => (
              <div key={col.title} className="footer__col">
                <h4 className="footer__coltitle">{col.title}</h4>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.href
                        ? <a href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
                        : <Link to={l.to}>{l.label}</Link>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__copy">
            © {new Date().getFullYear()} SignSpeak. Built with open-source browser technologies;
            project license and accessibility status are not yet independently certified.
          </p>
          <p className="footer__made">
            Designed &amp; engineered for <span>everyone</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
