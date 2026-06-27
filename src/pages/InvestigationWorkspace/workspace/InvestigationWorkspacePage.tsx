import { AnimatePresence, motion } from 'framer-motion'
import { Upload, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { InvestigationWorkspaceLoader } from '@/components/ui/CyberSharkLoader'
import { ResizeHandle, usePersistedWidth } from '@/components/ui/ResizeHandle'
import { Button } from '@/components/ui/shadcn'
import { IncidentHeader, TabStrip } from './CommandBar'
import { EvidenceRail } from './WorkspacePanels'
import { WorkspaceViews } from './WorkspaceViews'
import { useInvestigationState, type WorkspaceTab } from './useInvestigationState'
import { useState } from 'react'
import { useStore } from '@/store'

const TAB_ORDER: WorkspaceTab[] = ['overview', 'evidence', 'timeline', 'iocs', 'mitre', 'report']

export function InvestigationWorkspacePage() {
  const state = useInvestigationState()
  const setNewInvestigationModalOpen = useStore((s) => s.setNewInvestigationModalOpen)
  const [railOpen, setRailOpen] = useState(true)
  const [leftWidth, resizeLeft] = usePersistedWidth('cs-ws-left', 280, 220, 400)

  if (state.isBooting) {
    return <InvestigationWorkspaceLoader />
  }

  const tabIndex = TAB_ORDER.indexOf(state.activeTab)
  const tabDir = tabIndex >= 0 ? 1 : -1

  return (
    <div {...state.getRootProps()} className="relative min-h-full bg-[var(--cs-bg)]">
      <input {...state.getInputProps()} />

      <AnimatePresence>
        {state.isDragActive && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[var(--cs-accent)]/5 flex items-center justify-center pointer-events-none"
          >
            <Upload size={36} className="text-[var(--cs-accent)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky investigation chrome */}
      <div className="sticky top-0 z-10">
        <IncidentHeader
          caseData={state.caseData}
          owner={state.caseData.owner ?? state.context.owner}
          evidenceCount={state.evidence.length}
          lastUpdated={state.lastUpdated}
          reviewed={state.reviewed}
          workspaceStatus={state.workspaceStatus}
          workspaceSeverity={state.workspaceSeverity}
          onStatusChange={state.setWorkspaceStatus}
          onSeverityChange={state.setWorkspaceSeverity}
          onExport={state.exportReport}
          onToggleReviewed={() => state.setReviewed(!state.reviewed)}
          onNewInvestigation={() => setNewInvestigationModalOpen(true)}
        />
        <TabStrip active={state.activeTab} onChange={(t) => state.setActiveTab(t as WorkspaceTab)} />
      </div>

      {/* Two-zone layout — flows with app scroll */}
      <div className="flex items-start max-w-[1800px] mx-auto">
        {railOpen && (
          <>
            <div
              style={{ width: leftWidth }}
              className="flex-shrink-0 sticky top-[var(--ws-sticky-offset,180px)] self-start max-h-[calc(100vh-12rem)] overflow-y-auto"
            >
              <EvidenceRail
                evidence={state.evidence}
                selectedId={state.selectedId}
                showAdd={state.showAddEvidence}
                onSelect={(id) => { state.setSelectedId(id); state.setActiveTab('overview') }}
                onToggleAdd={() => state.setShowAddEvidence(!state.showAddEvidence)}
              />
            </div>
            <ResizeHandle onResize={resizeLeft} />
          </>
        )}

        <main className="flex-1 min-w-0 px-6 py-8">
          <div className="flex items-center gap-2 mb-4">
            <Button variant="ghost" size="icon" onClick={() => setRailOpen(!railOpen)} aria-label="Toggle evidence rail">
              {railOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </Button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={state.activeTab}
              initial={{ opacity: 0, x: tabDir * 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: tabDir * -16 }}
              transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
              className="grid grid-cols-12 gap-6"
            >
              <WorkspaceViews
                activeTab={state.activeTab}
                caseData={state.caseData}
                evidence={state.evidence}
                selected={state.selected}
                selectedId={state.selectedId}
                setSelectedId={state.setSelectedId}
                setActiveTab={state.setActiveTab}
                allIocs={state.allIocs}
                allMitre={state.allMitre}
                allTimeline={state.allTimeline}
                confidence={state.context.confidence}
                exportReport={state.exportReport}
                setActivePage={state.setActivePage}
                notes={state.notes}
                onOpenCopilot={() => state.setCopilotOpen(true)}
                onNewInvestigation={() => setNewInvestigationModalOpen(true)}
              />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
