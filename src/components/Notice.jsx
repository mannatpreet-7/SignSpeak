import Icon from './Icon.jsx'
import './Notice.css'

export default function Notice({ children, tone = 'info', icon = 'spark' }) {
  return (
    <div className={`notice notice--${tone}`}>
      <Icon name={icon} size={16} />
      <div className="notice__body">{children}</div>
    </div>
  )
}
