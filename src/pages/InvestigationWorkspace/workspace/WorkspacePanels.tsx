import { formatDistanceToNow } from 'date-fns'
import { Pin, Plus, Mail, Camera, FileText, Globe, ScrollText, Flame } from 'lucide-react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/shadcn'
import { RiskBadge, StatusBadge } from '@/components/enterprise'
import { getSourceModuleLabel } from '@/store/investigation'
import { cn } from '@/lib/utils'
import { EVIDENCE_TYPE_CONFIG, type EvidenceItem, type EvidenceType } from '@/data/investigationWorkspaceData'

const TYPE_ICONS: Record<EvidenceType, React.ElementType> = {
  email: Mail, screenshot: Camera, document: FileText,
  url: Globe, log: ScrollText, firewall: Flame,
}

interface EvidenceRailProps {
  evidence: EvidenceItem[]
  selectedId: string
  showAdd: boolean
  onSelect: (id: string) => void
  onToggleAdd: () => void
}

export function EvidenceRail({
  evidence, selectedId, showAdd, onSelect, onToggleAdd,
}: EvidenceRailProps) {
  return (
    <aside className="flex-shrink-0 bg-[var(--cs-bg)]" aria-label="Evidence rail">
      <div className="sticky top-0 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--cs-text)]">Evidence</span>
          <Badge variant="secondary">{evidence.length}</Badge>
        </div>
        <Button variant="secondary" size="sm" className="w-full" onClick={onToggleAdd}>
          <Plus size={14} /> Add
        </Button>
        {showAdd && (
          <Card>
            <CardContent className="p-3 pt-3 text-center text-[11px] text-[var(--cs-text-muted)]">
              Drop files to upload
            </CardContent>
          </Card>
        )}
      </div>

      <div className="px-3 pb-8 space-y-2">
        {evidence.length === 0 ? (
          <div className="px-2 py-6 text-center text-[11px] text-[var(--cs-text-muted)]">
            No evidence yet. Analyze artifacts and add them to this investigation.
          </div>
        ) : evidence.map((item) => {
          const cfg = EVIDENCE_TYPE_CONFIG[item.type]
          const Icon = TYPE_ICONS[item.type] ?? FileText
          const selected = item.id === selectedId
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              className={cn(
                'w-full text-left rounded-lg p-3 transition-all',
                selected
                  ? 'bg-[var(--cs-card)] shadow-md ring-1 ring-[var(--cs-accent)]/20'
                  : 'bg-[var(--cs-surface)] shadow-sm hover:shadow-md',
              )}
            >
              <div className="flex gap-2.5">
                <div className="w-8 h-8 rounded-md bg-[var(--cs-accent-muted)] flex items-center justify-center flex-shrink-0">
                  <Icon size={14} className={cfg.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-xs font-semibold text-[var(--cs-text)] truncate">{item.title}</span>
                    {item.pinned && <Pin size={10} className="text-amber-500 flex-shrink-0" />}
                  </div>
                  <div className="text-[10px] text-[var(--cs-text-muted)] mt-0.5 truncate">
                    {item.sourceModule ? getSourceModuleLabel(item.sourceModule) : cfg.label}
                  </div>
                  <div className="text-[10px] text-[var(--cs-text-muted)] mt-1 flex items-center gap-1.5 flex-wrap">
                    <StatusBadge status={item.status} />
                    <RiskBadge level={item.threatLevel} />
                    <span className="tabular-nums">{item.riskScore}</span>
                  </div>
                  <div className="text-[10px] text-[var(--cs-text-muted)] mt-0.5">
                    {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </aside>
  )
}

interface AnalystInspectorProps {
  selected: EvidenceItem
  notes: string[]
  newNote: string
  onNewNoteChange: (v: string) => void
  onAddNote: () => void
  onExport: () => void
}

export function AnalystInspector({
  selected, notes, newNote, onNewNoteChange, onAddNote, onExport,
}: AnalystInspectorProps) {
  return (
    <aside className="flex-shrink-0 bg-[var(--cs-bg)]" aria-label="Analyst inspector">
      <div className="sticky top-0 p-4">
        <span className="text-xs font-semibold text-[var(--cs-text)]">Inspector</span>
        <p className="text-[11px] text-[var(--cs-text-muted)] mt-0.5 truncate">{selected.title}</p>
      </div>

      <div className="px-4 pb-8 space-y-4">
        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle>Risk</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 text-xs text-[var(--cs-text-secondary)] leading-relaxed">
            {selected.riskExplanation}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle>IOCs ({selected.iocs.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-2">
            {selected.iocs.slice(0, 5).map((ioc) => (
              <div key={ioc.value} className="text-[10px] font-mono text-[var(--cs-text-secondary)] truncate">
                {ioc.value}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-2">
            {selected.recommendedActions.map((action, i) => (
              <div key={i} className="text-xs text-[var(--cs-text-secondary)] flex gap-2">
                <span className="text-[var(--cs-accent)] font-semibold">{i + 1}.</span>{action}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4 pb-2">
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-2">
            {notes.map((note, i) => (
              <div key={i} className="text-[11px] text-[var(--cs-text-secondary)] bg-[var(--cs-surface)] rounded-md p-2">{note}</div>
            ))}
            <div className="flex gap-2">
              <input
                value={newNote}
                onChange={(e) => onNewNoteChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onAddNote()}
                placeholder="Add note…"
                className="flex-1 h-8 rounded-md bg-[var(--cs-surface)] px-2 text-xs text-[var(--cs-text)] shadow-sm"
              />
              <Button size="sm" onClick={onAddNote}>Add</Button>
            </div>
          </CardContent>
        </Card>

        <Button variant="secondary" className="w-full" onClick={onExport}>Export Report</Button>
      </div>
    </aside>
  )
}
