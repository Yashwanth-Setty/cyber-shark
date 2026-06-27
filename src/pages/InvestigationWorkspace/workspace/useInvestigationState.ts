import { useState, useCallback, useMemo, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { useToastStore } from '@/components/ui/ToastProvider'
import { useStore } from '@/store'
import { useInvestigationStore } from '@/store/investigation'
import { CASE_CONTEXT, type EvidenceItem } from '@/data/investigationWorkspaceData'

export type WorkspaceTab = 'overview' | 'evidence' | 'timeline' | 'iocs' | 'mitre' | 'report'

export function useInvestigationState() {
  const {
    setActivePage, workspaceStatus, workspaceSeverity, workspaceTags,
    setWorkspaceStatus, setWorkspaceSeverity, addWorkspaceTag, removeWorkspaceTag,
    setCommandPaletteOpen, setCopilotOpen,
  } = useStore()

  const caseData = useInvestigationStore((s) => s.getActiveCase())
  const evidence = useInvestigationStore((s) => s.getCaseEvidence())
  const selected = useInvestigationStore((s) => s.getSelectedEvidence()) ?? evidence[0]
  const selectedCaseId = useInvestigationStore((s) => s.selectedCaseId)
  const selectedEvidenceId = useInvestigationStore((s) => s.selectedEvidenceId)
  const setSelectedEvidence = useInvestigationStore((s) => s.setSelectedEvidence)
  const addEvidence = useInvestigationStore((s) => s.addEvidence)
  const toggleEvidencePin = useInvestigationStore((s) => s.toggleEvidencePin)
  const storeAddNote = useInvestigationStore((s) => s.addNote)
  const storeSetReviewed = useInvestigationStore((s) => s.setReviewed)
  const notesByCase = useInvestigationStore((s) => s.notesByCase)

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview')
  const [newNote, setNewNote] = useState('')
  const [newTag, setNewTag] = useState('')
  const [showAddEvidence, setShowAddEvidence] = useState(false)
  const [progressStep, setProgressStep] = useState(3)
  const [isBooting, setIsBooting] = useState(true)

  const notes = notesByCase[selectedCaseId] ?? []
  const reviewed = caseData.reviewed

  useEffect(() => {
    const t = setTimeout(() => setIsBooting(false), 800)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (caseData.status) setWorkspaceStatus(caseData.status)
    setWorkspaceSeverity(caseData.threatLevel)
  }, [selectedCaseId, caseData.status, caseData.threatLevel, setWorkspaceStatus, setWorkspaceSeverity])

  const setSelectedId = useCallback((id: string) => {
    setSelectedEvidence(id)
  }, [setSelectedEvidence])

  const lastUpdated = useMemo(() => {
    if (!evidence.length) return new Date()
    const max = Math.max(...evidence.map((e) => e.timestamp.getTime()))
    return new Date(max)
  }, [evidence])

  const onDrop = useCallback((files: File[]) => {
    if (!files.length) return
    const file = files[0]
    const newEv: EvidenceItem = {
      id: `ev-${Date.now()}`,
      type: 'document',
      sourceModule: 'upload',
      dedupeKey: `upload:${file.name.toLowerCase()}:${file.size}`,
      title: file.name,
      subtitle: 'Uploaded evidence file',
      riskScore: 45,
      threatLevel: 'medium',
      status: 'analyzing',
      timestamp: new Date(),
      pinned: false,
      summary: `Uploaded file pending analysis: ${file.name}`,
      aiSummary: 'Analysis in progress.',
      riskExplanation: 'Pending automated analysis.',
      iocs: [],
      mitreTechniques: [],
      recommendedActions: ['Wait for automated analysis to complete'],
      timeline: [{
        id: 't-new',
        time: new Date().toLocaleTimeString(),
        title: 'Evidence Uploaded',
        description: file.name,
        severity: 'info',
        source: 'Analyst',
      }],
      correlatedIds: [],
      fileSize: `${((file.size) / 1024).toFixed(0)} KB`,
    }

    const result = addEvidence(newEv)
    if (result === 'duplicate') {
      useToastStore.getState().addToast({
        type: 'warning',
        title: 'Already in investigation',
        message: `${file.name} is already linked to ${selectedCaseId}`,
      })
    } else {
      setActiveTab('evidence')
      setProgressStep(0)
      setTimeout(() => setProgressStep(1), 800)
      setTimeout(() => setProgressStep(2), 1600)
      setTimeout(() => setProgressStep(3), 2400)
      useToastStore.getState().addToast({
        type: 'success',
        title: `Evidence added to ${selectedCaseId}`,
        message: file.name,
      })
    }
    setShowAddEvidence(false)
  }, [addEvidence, selectedCaseId])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: !showAddEvidence })

  const addNote = () => {
    if (!newNote.trim()) return
    storeAddNote(newNote)
    setNewNote('')
    useToastStore.getState().addToast({ type: 'info', title: 'Note added' })
  }

  const addTag = () => {
    if (!newTag.trim()) return
    addWorkspaceTag(newTag.trim().toLowerCase())
    setNewTag('')
  }

  const allIocs = useMemo(() => {
    const seen = new Set<string>()
    return evidence.flatMap((e) => e.iocs).filter((ioc) => {
      if (seen.has(ioc.value)) return false
      seen.add(ioc.value)
      return true
    })
  }, [evidence])

  const allMitre = useMemo(() => {
    const seen = new Set<string>()
    return evidence.flatMap((e) => e.mitreTechniques).filter((t) => {
      if (seen.has(t.id)) return false
      seen.add(t.id)
      return true
    })
  }, [evidence])

  const allTimeline = useMemo(() =>
    evidence.flatMap((e) => e.timeline.map((t) => ({ ...t, evidenceTitle: e.title })))
      .sort((a, b) => a.time.localeCompare(b.time)),
  [evidence])

  const exportReport = () => {
    const report = [
      `CYBER SHARK INVESTIGATION REPORT`, `Case: ${caseData.caseId}`,
      `Title: ${caseData.title}`, `Risk Score: ${caseData.overallRiskScore}/100`,
      `\n--- INCIDENT SUMMARY ---\n${caseData.incidentSummary}`,
      `\n--- IOCs (${allIocs.length}) ---`, ...allIocs.map((i) => `[${i.type}] ${i.value}`),
      `\nGenerated: ${new Date().toISOString()}`,
    ].join('\n')
    const blob = new Blob([report], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${caseData.caseId}-report.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    caseData,
    context: CASE_CONTEXT,
    evidence,
    selected,
    selectedId: selectedEvidenceId ?? selected?.id ?? '',
    setSelectedId,
    activeTab,
    setActiveTab,
    reviewed,
    setReviewed: (v: boolean) => storeSetReviewed(v),
    notes,
    newNote,
    setNewNote,
    addNote,
    newTag,
    setNewTag,
    addTag,
    showAddEvidence,
    setShowAddEvidence,
    progressStep,
    isBooting,
    lastUpdated,
    workspaceStatus,
    workspaceSeverity,
    workspaceTags,
    setWorkspaceStatus,
    setWorkspaceSeverity,
    removeWorkspaceTag,
    allIocs,
    allMitre,
    allTimeline,
    togglePin: toggleEvidencePin,
    exportReport,
    setActivePage,
    setCommandPaletteOpen,
    setCopilotOpen,
    getRootProps,
    getInputProps,
    isDragActive,
  }
}
