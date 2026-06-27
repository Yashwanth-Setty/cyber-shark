import { useState, useEffect, useCallback } from 'react'
import clsx from 'clsx'

export function ResizeHandle({ onResize }: { onResize: (delta: number) => void }) {
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    let lastX = e.clientX
    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - lastX
      lastX = ev.clientX
      onResize(delta)
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [onResize])

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panel"
      onMouseDown={onMouseDown}
      className={clsx(
        'w-1 flex-shrink-0 cursor-col-resize transition-colors',
        'hover:bg-[var(--cs-accent-muted)] active:bg-[var(--cs-accent)]/30',
      )}
    />
  )
}

export function usePersistedWidth(key: string, initial: number, min: number, max: number) {
  const [width, setWidth] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      const n = stored ? parseInt(stored, 10) : initial
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try { localStorage.setItem(key, String(width)) } catch { /* noop */ }
  }, [key, width])

  const resizeBy = useCallback((delta: number) => {
    setWidth((w) => Math.min(max, Math.max(min, w + delta)))
  }, [min, max])

  return [width, resizeBy] as const
}
