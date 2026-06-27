import { useCallback, useRef, useState } from 'react'
import { Button } from '@/components/ui/shadcn/button'
import { Input } from '@/components/ui/shadcn/input'
import { EnterpriseModal } from '@/components/enterprise/EnterpriseModal'
import { INVESTIGATION_STATUS_CONFIG, type InvestigationStatus } from '@/design/tokens'
import { CASE_CONTEXT } from '@/data/investigationWorkspaceData'
import { useInvestigationStore, type CreateInvestigationInput } from '@/store/investigation'
import { useStore, type ThreatLevel } from '@/store'
import { useToastStore } from '@/components/ui/ToastProvider'

interface NewInvestigationModalProps {
  open: boolean
  onClose: () => void
}

const SEVERITIES: ThreatLevel[] = ['critical', 'high', 'medium', 'low', 'info', 'clean']
const STATUSES = Object.keys(INVESTIGATION_STATUS_CONFIG) as InvestigationStatus[]

const EMPTY_FORM = {
  title: '',
  severity: 'medium' as ThreatLevel,
  status: 'open' as InvestigationStatus,
  owner: CASE_CONTEXT.owner,
  tagsText: '',
  description: '',
}

export function NewInvestigationModal({ open, onClose }: NewInvestigationModalProps) {
  const titleInputRef = useRef<HTMLInputElement>(null)
  const createInvestigation = useInvestigationStore((s) => s.createInvestigation)
  const setActivePage = useStore((s) => s.setActivePage)
  const setActiveInvestigationId = useStore((s) => s.setActiveInvestigationId)
  const setWorkspaceStatus = useStore((s) => s.setWorkspaceStatus)
  const setWorkspaceSeverity = useStore((s) => s.setWorkspaceSeverity)

  const [form, setForm] = useState(EMPTY_FORM)

  const patchForm = useCallback((patch: Partial<typeof EMPTY_FORM>) => {
    setForm((prev) => ({ ...prev, ...patch }))
  }, [])

  const reset = useCallback(() => {
    setForm(EMPTY_FORM)
  }, [])

  const handleClose = useCallback(() => {
    reset()
    onClose()
  }, [onClose, reset])

  const handleCreate = useCallback(() => {
    const trimmedTitle = form.title.trim()
    if (!trimmedTitle) return

    const input: CreateInvestigationInput = {
      title: trimmedTitle,
      severity: form.severity,
      status: form.status,
      owner: form.owner.trim() || CASE_CONTEXT.owner,
      tags: form.tagsText.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
      description: form.description.trim() || undefined,
    }

    const caseId = createInvestigation(input)
    setActiveInvestigationId(caseId)
    setWorkspaceStatus(form.status)
    setWorkspaceSeverity(form.severity)
    setActivePage('investigation')

    useToastStore.getState().addToast({
      type: 'success',
      title: 'Investigation created',
      message: `${caseId} — ${input.title}`,
    })

    reset()
    onClose()
  }, [
    form,
    createInvestigation,
    setActiveInvestigationId,
    setWorkspaceStatus,
    setWorkspaceSeverity,
    setActivePage,
    reset,
    onClose,
  ])

  return (
    <EnterpriseModal
      open={open}
      onClose={handleClose}
      title="New Investigation"
      titleId="new-investigation-title"
      maxWidth="lg"
      initialFocusRef={titleInputRef}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!form.title.trim()}>Create Investigation</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="inv-title" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
            Investigation name
          </label>
          <Input
            ref={titleInputRef}
            id="inv-title"
            value={form.title}
            onChange={(e) => patchForm({ title: e.target.value })}
            placeholder="e.g. Suspicious invoice campaign"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="inv-severity" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
              Severity
            </label>
            <select
              id="inv-severity"
              value={form.severity}
              onChange={(e) => patchForm({ severity: e.target.value as ThreatLevel })}
              className="cs-input h-9 w-full capitalize"
            >
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="inv-status" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
              Status
            </label>
            <select
              id="inv-status"
              value={form.status}
              onChange={(e) => patchForm({ status: e.target.value as InvestigationStatus })}
              className="cs-input h-9 w-full"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{INVESTIGATION_STATUS_CONFIG[s].label}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="inv-owner" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
            Owner
          </label>
          <Input
            id="inv-owner"
            value={form.owner}
            onChange={(e) => patchForm({ owner: e.target.value })}
            placeholder="Assigned analyst"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="inv-tags" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
            Tags
          </label>
          <Input
            id="inv-tags"
            value={form.tagsText}
            onChange={(e) => patchForm({ tagsText: e.target.value })}
            placeholder="phishing, finance-target (comma separated)"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="inv-desc" className="text-[11px] font-medium text-[var(--cs-text-muted)] uppercase tracking-wider">
            Description (optional)
          </label>
          <textarea
            id="inv-desc"
            value={form.description}
            onChange={(e) => patchForm({ description: e.target.value })}
            placeholder="Brief context for this investigation..."
            rows={3}
            className="cs-input resize-none w-full"
          />
        </div>
      </div>
    </EnterpriseModal>
  )
}
