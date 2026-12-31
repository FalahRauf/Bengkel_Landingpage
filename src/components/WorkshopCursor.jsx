import { useEffect } from 'react'
import { initCursorInteractions } from '../utils/cursorInteractions.js'
import './workshop-cursor.css'

// The wrench is a native CSS cursor so it stays responsive above dialogs.
export default function WorkshopCursor() {
  useEffect(() => initCursorInteractions(), [])
  return null
}
