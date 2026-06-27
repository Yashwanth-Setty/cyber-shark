import { useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp } from 'lucide-react'
import clsx from 'clsx'

interface CollapsibleWidgetProps {
  title: string
  icon?: ReactNode
  defaultOpen?: boolean
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function CollapsibleWidget({
  title, icon, defaultOpen = true, actions, children, className,
}: CollapsibleWidgetProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className={clsx('glass-card rounded-enterprise overflow-hidden', className)}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-5 py-4 hover:bg-[var(--cs-accent-muted)] transition-colors focus-visible:ring-2 focus-visible:ring-[var(--cs-focus)]"
        aria-expanded={open}
      >
        {icon}
        <span className="text-sm font-semibold text-[var(--cs-text)] flex-1 text-left">{title}</span>
        {actions}
        {open ? <ChevronUp size={14} className="text-[var(--cs-text-muted)]" /> : <ChevronDown size={14} className="text-[var(--cs-text-muted)]" />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center mb-4">
        <Icon size={24} className="text-slate-500" />
      </div>
      <h3 className="text-sm font-semibold text-slate-300 mb-1">{title}</h3>
      <p className="text-xs text-slate-500 max-w-xs leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('shimmer rounded-lg', className)} aria-hidden="true" />
}

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="relative group/tooltip inline-flex">
      {children}
      <span
        role="tooltip"
        className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-slate-200 bg-cyber-card border border-white/10 rounded-lg opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-lg"
      >
        {label}
      </span>
    </span>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg' }) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white border-white/10 shadow-lg shadow-blue-500/20',
    secondary: 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10',
    ghost: 'bg-transparent hover:bg-white/5 text-slate-400 border-transparent',
    danger: 'bg-red-600/80 hover:bg-red-500 text-white border-red-500/30',
  }
  const sizes = { sm: 'px-2.5 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-5 py-2.5 text-base' }

  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium border transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cyber-bg',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
