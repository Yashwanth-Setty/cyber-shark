import { Plus, Globe, Mail, FileText, ScrollText, FolderSearch } from 'lucide-react'
import { Button } from '@/components/ui/shadcn/button'
import { useStore } from '@/store'

interface StartPanelProps {
  onNewInvestigation: () => void
  compact?: boolean
}

export function StartPanel({ onNewInvestigation, compact }: StartPanelProps) {
  const { setActivePage } = useStore()

  const actions = [
    { label: 'Create New Investigation', icon: Plus, onClick: onNewInvestigation, primary: true },
    { label: 'Analyze URL', icon: Globe, onClick: () => setActivePage('url') },
    { label: 'Analyze Email', icon: Mail, onClick: () => setActivePage('email') },
    { label: 'Upload Document', icon: FileText, onClick: () => setActivePage('document') },
    { label: 'Investigate Logs', icon: ScrollText, onClick: () => setActivePage('logs') },
  ]

  return (
    <div className={`rounded-lg bg-[var(--cs-surface)] ${compact ? 'p-4' : 'p-5'} space-y-3`}>
      <div className="flex items-center gap-2">
        <FolderSearch size={16} className="text-[var(--cs-accent)]" />
        <h3 className="text-sm font-semibold text-[var(--cs-text)]">Get Started</h3>
      </div>
      <p className="text-xs text-[var(--cs-text-muted)]">
        Create an investigation case, then add URL, email, or document evidence from analysis modules.
      </p>
      <div className={`grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {actions.map(({ label, icon: Icon, onClick, primary }) => (
          <Button
            key={label}
            variant={primary ? 'default' : 'secondary'}
            size="sm"
            className="justify-start gap-2 h-9"
            onClick={onClick}
          >
            <Icon size={14} />
            {label}
          </Button>
        ))}
      </div>
    </div>
  )
}
