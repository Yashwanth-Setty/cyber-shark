import { useState, useCallback } from 'react'
import { useToastStore } from '@/components/ui/ToastProvider'
import { useStore } from '@/store'
import { useInvestigationStore } from '@/store/investigation'
import type { EvidenceItem } from '@/data/investigationWorkspaceData'
import { investigationFromEvidence } from '@/lib/analysisToEvidence'

export function useAnalysisInvestigation() {
  const { addInvestigation } = useStore()
  const addEvidence = useInvestigationStore((s) => s.addEvidence)
  const caseId = useInvestigationStore((s) => s.selectedCaseId)
  const [added, setAdded] = useState(false)

  const resetAdded = useCallback(() => setAdded(false), [])

  const addToInvestigation = useCallback((evidence: EvidenceItem) => {
    if (added) return false

    const result = addEvidence(evidence)

    if (result === 'duplicate') {
      useToastStore.getState().addToast({
        type: 'warning',
        title: 'Already in investigation',
        message: `${evidence.title} is already linked to ${caseId}`,
      })
      setAdded(true)
      return false
    }

    addInvestigation(investigationFromEvidence(evidence))
    useToastStore.getState().addToast({
      type: evidence.riskScore >= 70 ? 'success' : 'info',
      title: `Evidence added to ${caseId}`,
      message: `${evidence.title} · risk score ${evidence.riskScore}`,
    })
    setAdded(true)
    return true
  }, [added, addEvidence, addInvestigation, caseId])

  return { added, addToInvestigation, resetAdded, caseId }
}
