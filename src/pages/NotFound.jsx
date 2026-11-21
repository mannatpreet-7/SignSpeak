import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import './NotFound.css'

export default function NotFound() {
  return (
    <div className="page nf">
      <div className="wrap nf__inner">
        <span className="nf__code">404</span>
        <h1 className="nf__title">This sign does not exist</h1>
        <p className="lead nf__lead">
          The page you were looking for is not part of the SignSpeak gesture library.
        </p>
        <div className="nf__actions">
          <Link to="/" className="btn btn-primary">
            <Icon name="arrow" size={16} style={{ transform: 'rotate(180deg)' }} />
            Back to dashboard
          </Link>
          <Link to="/recognition" className="btn btn-ghost">
            Open live recognition
          </Link>
        </div>
      </div>
    </div>
  )
}
