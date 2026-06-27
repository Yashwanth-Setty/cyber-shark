import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[var(--cs-accent-muted)] text-[var(--cs-accent)]',
        secondary: 'bg-[var(--cs-surface)] text-[var(--cs-text-secondary)]',
        critical: 'bg-red-500/10 text-red-600 dark:text-red-400',
        high: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
        medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        outline: 'bg-transparent text-[var(--cs-text-muted)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
