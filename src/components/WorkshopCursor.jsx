import { useEffect } from 'react'
import { initCursorInteractions } from '../utils/cursorInteractions.js'
import './workshop-cursor.css'

/**
 * Keeps the native pointer cursor unobstructed while preserving elastic
 * letter-squish headings and magnetic button pulls on fine-pointer desktops.
 */
export default function WorkshopCursor() {
  useEffect(() => initCursorInteractions(), [])
  return null
}
