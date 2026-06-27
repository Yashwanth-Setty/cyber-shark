import { Button } from '@/components/ui/shadcn/button'
import { EnterpriseModal } from '@/components/enterprise/EnterpriseModal'
import { useStore } from '../../store'

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Open command palette' },
  { keys: ['?'], desc: 'Show keyboard shortcuts' },
  { keys: ['Esc'], desc: 'Close overlay / palette' },
  { keys: ['G', 'D'], desc: 'Go to Dashboard' },
  { keys: ['G', 'I'], desc: 'Go to Investigation Workspace' },
  { keys: ['G', 'A'], desc: 'Go to Security Assistant' },
  { keys: ['G', 'R'], desc: 'Go to Report Preview' },
]

export default function KeyboardShortcutsOverlay() {
  const open = useStore((s) => s.shortcutsOpen)
  const setOpen = useStore((s) => s.setShortcutsOpen)

  return (
    <EnterpriseModal
      open={open}
      onClose={() => setOpen(false)}
      title="Keyboard Shortcuts"
      titleId="keyboard-shortcuts-title"
      description="Navigate Cyber Shark without leaving the keyboard"
      maxWidth="md"
      footer={
        <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
      }
    >
      <div className="space-y-1">
        {SHORTCUTS.map((s) => (
          <div
            key={s.desc}
            className="flex items-center justify-between gap-4 py-2.5 border-b border-[var(--cs-border)] last:border-0"
          >
            <span className="text-sm text-[var(--cs-text-secondary)]">{s.desc}</span>
            <div className="flex gap-1 flex-shrink-0">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="px-2 py-0.5 text-xs font-mono rounded-md bg-[var(--cs-accent-muted)] border border-[var(--cs-border)] text-[var(--cs-text)]"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </EnterpriseModal>
  )
}
