import { createContext, useCallback, useContext, useState } from 'react'

const ConversationContext = createContext(null)

function messageId() {
  return globalThis.crypto?.randomUUID?.() || `message-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function ConversationProvider({ children }) {
  const [messages, setMessages] = useState([])

  const addMessage = useCallback(({ text, sender = 'you', source = 'typed' }) => {
    const cleanText = String(text || '').trim()
    if (!cleanText) return null
    const message = { id: messageId(), sender, source, text: cleanText, at: Date.now() }
    setMessages((current) => [...current, message].slice(-200))
    return message
  }, [])

  const clearMessages = useCallback(() => setMessages([]), [])

  return (
    <ConversationContext.Provider value={{ messages, addMessage, clearMessages }}>
      {children}
    </ConversationContext.Provider>
  )
}

export function useConversation() {
  const context = useContext(ConversationContext)
  if (!context) throw new Error('useConversation must be used inside ConversationProvider.')
  return context
}
