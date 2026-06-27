import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

const MAX_WIDTH: Record<string, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export interface EnterpriseModalProps {
  open: boolean
  onClose: () => void
  title: string
  titleId?: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  maxWidth?: keyof typeof MAX_WIDTH
  /** Element to receive focus when the modal opens (defaults to first focusable). */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** When true, only the X in the header closes — footer supplies actions */
  showHeaderClose?: boolean
}

export function EnterpriseModal({
  open,
  onClose,
  title,
  titleId,
  description,
  children,
  footer,
  maxWidth = 'lg',
  initialFocusRef,
  showHeaderClose = true,
}: EnterpriseModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Body scroll lock + initial focus — runs only when `open` changes.
  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => {
      const preferred = initialFocusRef?.current
      if (preferred) {
        const disabled = 'disabled' in preferred && Boolean((preferred as HTMLInputElement).disabled)
        if (!disabled) preferred.focus()
        return
      }
      const first = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus()
    }, 0)

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = ''
      previouslyFocused?.focus?.()
    }
  }, [open, initialFocusRef])

  // Keyboard handling — stable listener; `open` is the only dependency.
  useEffect(() => {
    if (!open) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return

      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }

      if (e.key !== 'Tab' || !dialogRef.current) return

      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.offsetParent !== null)

      if (!nodes.length) return

      const first = nodes[0]
      const last = nodes[nodes.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  const headingId = titleId ?? 'enterprise-modal-title'

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-6"
          role="presentation"
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm cursor-default"
            aria-label="Close dialog"
            onClick={() => onCloseRef.current()}
          />

          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            aria-describedby={description ? `${headingId}-desc` : undefined}
            className={cn(
              'relative z-[101] flex w-full flex-col overflow-hidden rounded-lg bg-[var(--cs-card)] shadow-lg',
              'max-h-[calc(100vh-48px)]',
              MAX_WIDTH[maxWidth],
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed header */}
            <div className="flex flex-shrink-0 items-start justify-between gap-3 border-b border-[var(--cs-border)] px-5 py-4">
              <div className="min-w-0">
                <h2 id={headingId} className="text-sm font-semibold text-[var(--cs-text)]">
                  {title}
                </h2>
                {description && (
                  <p id={`${headingId}-desc`} className="text-xs text-[var(--cs-text-muted)] mt-0.5">
                    {description}
                  </p>
                )}
              </div>
              {showHeaderClose && (
                <button
                  type="button"
                  onClick={() => onCloseRef.current()}
                  className="flex-shrink-0 p-1 rounded-md text-[var(--cs-text-muted)] hover:text-[var(--cs-text)] hover:bg-[var(--cs-accent-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)]"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 enterprise-scroll">
              {children}
            </div>

            {/* Fixed footer */}
            {footer && (
              <div className="flex flex-shrink-0 items-center justify-end gap-2 border-t border-[var(--cs-border)] px-5 py-4 bg-[var(--cs-card)]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
