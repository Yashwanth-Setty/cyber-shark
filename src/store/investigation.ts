import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ThreatLevel } from '@/store'
import type { EvidenceItem, WorkspaceCase } from '@/data/investigationWorkspaceData'
import type { InvestigationStatus } from '@/design/tokens'
import { EVIDENCE_ITEMS, WORKSPACE_CASE } from '@/data/investigationWorkspaceData'

const STORAGE_KEY = 'cs-investigation-store'

function threatLevelFromScore(score: number): ThreatLevel {
  if (score >= 85) return 'critical'
  if (score >= 70) return 'high'
  if (score >= 45) return 'medium'
  if (score >= 20) return 'low'
  return 'clean'
}

function computeCaseRisk(evidence: EvidenceItem[], fallback?: WorkspaceCase): { overallRiskScore: number; threatLevel: ThreatLevel } {
  if (!evidence.length) {
    if (fallback) return { overallRiskScore: fallback.overallRiskScore, threatLevel: fallback.threatLevel }
    return { overallRiskScore: 0, threatLevel: 'clean' }
  }
  const overallRiskScore = Math.max(...evidence.map((e) => e.riskScore))
  return { overallRiskScore, threatLevel: threatLevelFromScore(overallRiskScore) }
}

function generateCaseId() {
  const d = new Date()
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  const seq = String(Math.floor(Math.random() * 9000) + 1000)
  return `INV-${date}-${seq}`
}

function severityToInitialScore(severity: ThreatLevel): number {
  if (severity === 'critical') return 85
  if (severity === 'high') return 70
  if (severity === 'medium') return 45
  if (severity === 'low') return 20
  return 0
}

export interface CreateInvestigationInput {
  title: string
  severity: ThreatLevel
  status: InvestigationStatus
  owner: string
  tags: string[]
  description?: string
}

function reviveEvidence(raw: EvidenceItem): EvidenceItem {
  return {
    ...raw,
    timestamp: raw.timestamp instanceof Date ? raw.timestamp : new Date(raw.timestamp as unknown as string),
    timeline: raw.timeline.map((t) => ({ ...t })),
  }
}

function reviveCase(raw: WorkspaceCase): WorkspaceCase {
  return {
    ...raw,
    createdAt: raw.createdAt instanceof Date ? raw.createdAt : new Date(raw.createdAt as unknown as string),
  }
}

export type AddEvidenceResult = 'added' | 'duplicate'

interface InvestigationStoreState {
  cases: WorkspaceCase[]
  evidenceByCase: Record<string, EvidenceItem[]>
  selectedCaseId: string
  selectedEvidenceId: string | null
  notesByCase: Record<string, string[]>

  getActiveCase: () => WorkspaceCase
  getCaseEvidence: (caseId?: string) => EvidenceItem[]
  getSelectedEvidence: () => EvidenceItem | undefined
  addEvidence: (item: EvidenceItem, caseId?: string) => AddEvidenceResult
  setSelectedCase: (caseId: string) => void
  setSelectedEvidence: (evidenceId: string | null) => void
  toggleEvidencePin: (evidenceId: string) => void
  addNote: (note: string, caseId?: string) => void
  setReviewed: (reviewed: boolean, caseId?: string) => void
  createInvestigation: (input: CreateInvestigationInput) => string
}

function buildInitialState(): Pick<
  InvestigationStoreState,
  'cases' | 'evidenceByCase' | 'selectedCaseId' | 'selectedEvidenceId' | 'notesByCase'
> {
  return {
    cases: [WORKSPACE_CASE],
    evidenceByCase: { [WORKSPACE_CASE.caseId]: EVIDENCE_ITEMS.map(reviveEvidence) },
    selectedCaseId: WORKSPACE_CASE.caseId,
    selectedEvidenceId: EVIDENCE_ITEMS[0]?.id ?? null,
    notesByCase: { [WORKSPACE_CASE.caseId]: [...WORKSPACE_CASE.analystNotes] },
  }
}

export const useInvestigationStore = create<InvestigationStoreState>()(
  persist(
    (set, get) => ({
      ...buildInitialState(),

      getActiveCase: () => {
        const { cases, selectedCaseId, evidenceByCase } = get()
        const base = cases.find((c) => c.caseId === selectedCaseId) ?? cases[0]
        const evidence = evidenceByCase[selectedCaseId] ?? []
        const { overallRiskScore, threatLevel } = computeCaseRisk(evidence, base)
        return { ...base, overallRiskScore, threatLevel }
      },

      getCaseEvidence: (caseId) => {
        const id = caseId ?? get().selectedCaseId
        return (get().evidenceByCase[id] ?? []).map(reviveEvidence)
      },

      getSelectedEvidence: () => {
        const { selectedEvidenceId, selectedCaseId, evidenceByCase } = get()
        const list = evidenceByCase[selectedCaseId] ?? []
        if (!selectedEvidenceId) return list[0]
        return list.find((e) => e.id === selectedEvidenceId) ?? list[0]
      },

      addEvidence: (item, caseId) => {
        const targetCaseId = caseId ?? get().selectedCaseId
        const existing = get().evidenceByCase[targetCaseId] ?? []

        if (item.dedupeKey && existing.some((e) => e.dedupeKey === item.dedupeKey)) {
          return 'duplicate'
        }

        const evidenceItem = reviveEvidence({
          ...item,
          timeline: [
            ...item.timeline,
            {
              id: `t-add-${Date.now()}`,
              time: new Date().toLocaleTimeString(),
              title: 'Added to Investigation',
              description: `${item.title} linked to case ${targetCaseId}`,
              severity: item.threatLevel,
              source: item.sourceModule
                ? `${item.sourceModule.charAt(0).toUpperCase()}${item.sourceModule.slice(1)} Analysis`
                : 'Analysis',
            },
          ],
        })

        const nextEvidence = [evidenceItem, ...existing]
        const { overallRiskScore, threatLevel } = computeCaseRisk(nextEvidence)

        set((state) => ({
          evidenceByCase: { ...state.evidenceByCase, [targetCaseId]: nextEvidence },
          selectedCaseId: targetCaseId,
          selectedEvidenceId: evidenceItem.id,
          cases: state.cases.map((c) =>
            c.caseId === targetCaseId ? { ...c, overallRiskScore, threatLevel } : c,
          ),
        }))

        return 'added'
      },

      setSelectedCase: (caseId) => {
        const evidence = get().evidenceByCase[caseId] ?? []
        set({
          selectedCaseId: caseId,
          selectedEvidenceId: evidence[0]?.id ?? null,
        })
      },

      setSelectedEvidence: (evidenceId) => set({ selectedEvidenceId: evidenceId }),

      toggleEvidencePin: (evidenceId) => {
        const { selectedCaseId, evidenceByCase } = get()
        const list = evidenceByCase[selectedCaseId] ?? []
        set({
          evidenceByCase: {
            ...evidenceByCase,
            [selectedCaseId]: list.map((e) =>
              e.id === evidenceId ? { ...e, pinned: !e.pinned } : e,
            ),
          },
        })
      },

      addNote: (note, caseId) => {
        const targetCaseId = caseId ?? get().selectedCaseId
        const trimmed = note.trim()
        if (!trimmed) return
        set((state) => ({
          notesByCase: {
            ...state.notesByCase,
            [targetCaseId]: [...(state.notesByCase[targetCaseId] ?? []), trimmed],
          },
        }))
      },

      setReviewed: (reviewed, caseId) => {
        const targetCaseId = caseId ?? get().selectedCaseId
        set((state) => ({
          cases: state.cases.map((c) =>
            c.caseId === targetCaseId ? { ...c, reviewed } : c,
          ),
        }))
      },

      createInvestigation: (input) => {
        const caseId = generateCaseId()
        const initialScore = severityToInitialScore(input.severity)
        const newCase: WorkspaceCase = {
          id: `ws-${Date.now()}`,
          caseId,
          title: input.title.trim(),
          subtitle: input.description?.trim() || 'New investigation case',
          overallRiskScore: initialScore,
          threatLevel: input.severity,
          incidentSummary: input.description?.trim() || `Investigation opened for ${input.title.trim()}.`,
          reviewed: false,
          createdAt: new Date(),
          analystNotes: [],
          owner: input.owner.trim(),
          tags: input.tags,
          status: input.status,
        }

        set((state) => ({
          cases: [newCase, ...state.cases],
          evidenceByCase: { ...state.evidenceByCase, [caseId]: [] },
          notesByCase: { ...state.notesByCase, [caseId]: [] },
          selectedCaseId: caseId,
          selectedEvidenceId: null,
        }))

        return caseId
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        cases: state.cases,
        evidenceByCase: state.evidenceByCase,
        selectedCaseId: state.selectedCaseId,
        selectedEvidenceId: state.selectedEvidenceId,
        notesByCase: state.notesByCase,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<InvestigationStoreState> | undefined
        if (!p?.evidenceByCase) return { ...current, ...buildInitialState() }

        const evidenceByCase: Record<string, EvidenceItem[]> = {}
        for (const [caseId, items] of Object.entries(p.evidenceByCase)) {
          evidenceByCase[caseId] = (items as EvidenceItem[]).map(reviveEvidence)
        }

        return {
          ...current,
          ...p,
          cases: (p.cases ?? current.cases).map(reviveCase),
          evidenceByCase,
        }
      },
    },
  ),
)

export function getSourceModuleLabel(module?: EvidenceItem['sourceModule']) {
  if (!module) return 'Manual'
  const labels: Record<NonNullable<EvidenceItem['sourceModule']>, string> = {
    url: 'URL Analysis',
    email: 'Email Analysis',
    document: 'Document Analysis',
    upload: 'File Upload',
    manual: 'Manual',
  }
  return labels[module]
}
