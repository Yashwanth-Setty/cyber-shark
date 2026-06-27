import { motion, AnimatePresence } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  X, Send, Sparkles, Paperclip, ChevronDown, ChevronUp,
  Plus, PanelRight, Target, FileText, Mail, Globe, ScrollText,
  FolderSearch, Loader2,
} from 'lucide-react'
import { useStore } from '@/store'
import { useInvestigationStore } from '@/store/investigation'
import { Button, Badge } from '@/components/ui/shadcn'
import { chatCopilot, getOpenAIConfig, isOpenAIConfigured } from '@/services/ai/client'
import {
  buildEvidenceAttachment,
  buildFileAttachment,
  buildInvestigationAttachment,
  buildInvestigationContext,
  buildIocAttachment,
  type CopilotAttachment,
} from '@/services/ai/copilotContext'
import { cn } from '@/lib/utils'
import { CopilotMessage, type CopilotChatMessage } from './CopilotMessage'
import { useToastStore } from '@/components/ui/ToastProvider'

const SUGGESTED_PROMPTS = [
  'How do I scan an email?',
  'Analyze this IOC',
  'Explain this investigation',
  'Generate incident summary',
  'Create remediation steps',
  'Generate Sigma rule',
  'Generate Splunk query',
  'Create executive report',
  'What should I do next?',
]

export function CopilotAssistant() {
  const copilotOpen = useStore((s) => s.copilotOpen)
  const setCopilotOpen = useStore((s) => s.setCopilotOpen)

  const selectedCaseId = useInvestigationStore((s) => s.selectedCaseId)
  const cases = useInvestigationStore((s) => s.cases)
  const notesByCase = useInvestigationStore((s) => s.notesByCase)
  const getActiveCase = useInvestigationStore((s) => s.getActiveCase)
  const getCaseEvidence = useInvestigationStore((s) => s.getCaseEvidence)
  const getSelectedEvidence = useInvestigationStore((s) => s.getSelectedEvidence)

  const [messages, setMessages] = useState<CopilotChatMessage[]>([])
  const [query, setQuery] = useState('')
  const [attachments, setAttachments] = useState<CopilotAttachment[]>([])
  const [isSending, setIsSending] = useState(false)
  const [aiLive, setAiLive] = useState(false)
  const [aiModel, setAiModel] = useState('gpt-4o')
  const [useCurrentInvestigation, setUseCurrentInvestigation] = useState(true)
  const [contextExpanded, setContextExpanded] = useState(false)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const attachMenuRef = useRef<HTMLDivElement>(null)

  const activeCase = getActiveCase()
  const evidence = getCaseEvidence()
  const notes = notesByCase[selectedCaseId] ?? []
  const selectedEvidence = getSelectedEvidence()

  const investigationContext = useMemo(
    () => buildInvestigationContext(
      activeCase,
      evidence,
      notes,
      !evidence.some((e) => e.providers?.length && e.providers.length > 0),
    ),
    [activeCase, evidence, notes],
  )

  useEffect(() => {
    if (!copilotOpen) return
    void (async () => {
      const live = await isOpenAIConfigured()
      setAiLive(live)
      const config = await getOpenAIConfig()
      setAiModel(config.model)
    })()
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [copilotOpen])

  useEffect(() => {
    if (!copilotOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCopilotOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [copilotOpen, setCopilotOpen])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending])

  useEffect(() => {
    if (!attachMenuOpen) return
    const close = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [attachMenuOpen])

  const addAttachment = useCallback((att: CopilotAttachment) => {
    setAttachments((prev) => {
      if (prev.some((a) => a.id === att.id)) return prev
      return [...prev, att]
    })
    setAttachMenuOpen(false)
  }, [])

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const newChat = () => {
    setMessages([])
    setAttachments([])
    setQuery('')
  }

  const send = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || isSending) return

    setIsSending(true)
    setQuery('')

    const userMsg: CopilotChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date(),
    }
    setMessages((m) => [...m, userMsg])

    const history = messages.map((m) => ({ role: m.role, content: m.content }))

    try {
      const result = await chatCopilot(trimmed, history, {
        investigation: useCurrentInvestigation ? investigationContext : null,
        attachments,
        includeInvestigation: useCurrentInvestigation,
      })

      const assistantMsg: CopilotChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.content,
        timestamp: new Date(),
      }
      setMessages((m) => [...m, assistantMsg])
      setAiLive(!result.mock)
      if (result.model) setAiModel(result.model)
    } finally {
      setIsSending(false)
    }
  }

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const att = await buildFileAttachment(file)
    if (!att) {
      useToastStore.getState().addToast({
        type: 'warning',
        title: 'Unsupported file',
        message: 'Use .txt, .log, .eml, .csv, .json, .md, .xml, or .yaml under 48KB.',
      })
      return
    }
    addAttachment(att)
  }

  const attachOptions = [
    {
      label: 'Current investigation',
      icon: FolderSearch,
      action: () => addAttachment(buildInvestigationAttachment(activeCase, evidence, notes)),
    },
    {
      label: 'Selected evidence',
      icon: FileText,
      disabled: !selectedEvidence,
      action: () => selectedEvidence && addAttachment(buildEvidenceAttachment(selectedEvidence)),
    },
    {
      label: 'All case evidence',
      icon: FileText,
      disabled: !evidence.length,
      action: () => evidence.forEach((e) => addAttachment(buildEvidenceAttachment(e))),
    },
    {
      label: 'URL analysis results',
      icon: Globe,
      disabled: !evidence.some((e) => e.type === 'url'),
      action: () => evidence.filter((e) => e.type === 'url').forEach((e) => addAttachment(buildEvidenceAttachment(e))),
    },
    {
      label: 'Email analysis results',
      icon: Mail,
      disabled: !evidence.some((e) => e.type === 'email'),
      action: () => evidence.filter((e) => e.type === 'email').forEach((e) => addAttachment(buildEvidenceAttachment(e))),
    },
    {
      label: 'Document analysis results',
      icon: FileText,
      disabled: !evidence.some((e) => e.type === 'document'),
      action: () => evidence.filter((e) => e.type === 'document').forEach((e) => addAttachment(buildEvidenceAttachment(e))),
    },
    {
      label: 'Log analysis results',
      icon: ScrollText,
      disabled: !evidence.some((e) => e.type === 'log' || e.type === 'firewall'),
      action: () => evidence.filter((e) => e.type === 'log' || e.type === 'firewall').forEach((e) => addAttachment(buildEvidenceAttachment(e))),
    },
    {
      label: 'All IOCs in case',
      icon: Target,
      disabled: !investigationContext.iocs.length,
      action: () => addAttachment(buildIocAttachment(investigationContext.iocs, activeCase.caseId)),
    },
    {
      label: 'Upload document…',
      icon: Paperclip,
      action: () => fileInputRef.current?.click(),
    },
  ]

  if (!copilotOpen) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 z-[90] flex flex-col bg-[var(--cs-bg)]"
        role="dialog"
        aria-modal="true"
        aria-label="Cyber Shark AI Copilot"
      >
        {/* Header */}
        <header className="flex-shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 h-14 border-b border-[var(--cs-border)] bg-[var(--cs-surface)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[var(--cs-accent-muted)] flex items-center justify-center flex-shrink-0">
              <Sparkles size={18} className="text-[var(--cs-accent)]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-[var(--cs-text)] truncate">Cyber Shark AI</h1>
              <p className="text-[11px] text-[var(--cs-text-muted)] truncate">
                {aiLive ? `OpenAI ${aiModel}` : 'Offline mock · Settings → OpenAI for live AI'}
              </p>
            </div>
            <Badge variant="secondary" className="hidden sm:inline-flex flex-shrink-0">
              {cases.length} case{cases.length === 1 ? '' : 's'}
            </Badge>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <Button variant="ghost" size="sm" onClick={newChat} className="gap-1.5 hidden sm:flex">
              <Plus size={14} /> New Chat
            </Button>
            <Button
              variant={useCurrentInvestigation ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setUseCurrentInvestigation((v) => !v)}
              className="gap-1.5 text-xs hidden md:flex"
              title="Include active investigation in AI context"
            >
              <FolderSearch size={14} />
              {useCurrentInvestigation ? 'Using case' : 'No case context'}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setContextExpanded((v) => !v)}
              aria-label={contextExpanded ? 'Hide context' : 'Show context'}
              title="Investigation context"
            >
              <PanelRight size={16} />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setCopilotOpen(false)} aria-label="Close Copilot">
              <X size={18} />
            </Button>
          </div>
        </header>

        {/* Collapsible investigation context */}
        <AnimatePresence>
          {contextExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-shrink-0 overflow-hidden border-b border-[var(--cs-border)] bg-[var(--cs-card)]"
            >
              <div className="px-4 sm:px-6 py-3 max-w-3xl mx-auto w-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-semibold text-[var(--cs-text)]">
                      {activeCase.title}
                      <span className="ml-2 font-mono text-[var(--cs-accent)]">{activeCase.caseId}</span>
                    </div>
                    <div className="text-[11px] text-[var(--cs-text-muted)] flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>Severity: {investigationContext.severity}</span>
                      <span>Risk: {investigationContext.riskScore}/100</span>
                      <span>Evidence: {investigationContext.evidenceCount}</span>
                      <span>IOCs: {investigationContext.iocs.length}</span>
                    </div>
                    <p className="text-xs text-[var(--cs-text-secondary)] line-clamp-2">{activeCase.incidentSummary}</p>
                  </div>
                  <button type="button" onClick={() => setContextExpanded(false)} className="p-1 text-[var(--cs-text-muted)]">
                    <ChevronUp size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat area */}
        <div className="flex-1 min-h-0 overflow-y-auto enterprise-scroll">
          <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
            {messages.length === 0 ? (
              <div className="pt-8 pb-4 text-center space-y-6">
                <div className="space-y-2">
                  <h2 className="text-xl font-semibold text-[var(--cs-text)]">How can I help with your investigation?</h2>
                  <p className="text-sm text-[var(--cs-text-secondary)] max-w-lg mx-auto">
                    Ask about threats, Cyber Shark workflows, or attach evidence for case-specific guidance.
                    {useCurrentInvestigation && (
                      <> Active case: <span className="font-mono text-[var(--cs-accent)]">{activeCase.caseId}</span>.</>
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => void send(prompt)}
                      className="px-4 py-3 rounded-xl text-sm text-[var(--cs-text-secondary)] bg-[var(--cs-card)] border border-[var(--cs-border)] hover:border-[var(--cs-accent)] hover:bg-[var(--cs-accent-muted)] transition-colors text-left disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => <CopilotMessage key={m.id} message={m} />)
            )}

            {isSending && (
              <div className="flex items-center gap-2 text-sm text-[var(--cs-text-muted)]">
                <Loader2 size={16} className="animate-spin text-[var(--cs-accent)]" />
                {aiLive ? 'Cyber Shark AI is thinking…' : 'Generating offline guidance…'}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Sticky input */}
        <div className="flex-shrink-0 border-t border-[var(--cs-border)] bg-[var(--cs-surface)] px-4 sm:px-6 py-3">
          <div className="max-w-3xl mx-auto w-full space-y-2">
            {/* Mobile toggles */}
            <div className="flex gap-2 md:hidden">
              <Button variant="ghost" size="sm" onClick={newChat} className="text-xs">
                <Plus size={12} /> New
              </Button>
              <Button
                variant={useCurrentInvestigation ? 'secondary' : 'ghost'}
                size="sm"
                className="text-xs"
                onClick={() => setUseCurrentInvestigation((v) => !v)}
              >
                {useCurrentInvestigation ? 'Case on' : 'Case off'}
              </Button>
            </div>

            {/* Attachment chips */}
            {(attachments.length > 0 || useCurrentInvestigation) && (
              <div className="flex flex-wrap gap-1.5">
                {useCurrentInvestigation && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] bg-[var(--cs-accent-muted)] text-[var(--cs-text-secondary)] border border-[var(--cs-border)]">
                    <FolderSearch size={11} className="text-[var(--cs-accent)]" />
                    {activeCase.caseId}
                  </span>
                )}
                {attachments.map((a) => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-1 pl-2 pr-1 py-1 rounded-md text-[11px] bg-[var(--cs-card)] border border-[var(--cs-border)] text-[var(--cs-text-secondary)] max-w-[200px]"
                  >
                    <span className="truncate">{a.label}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(a.id)}
                      className="p-0.5 rounded hover:bg-[var(--cs-accent-muted)]"
                      aria-label={`Remove ${a.label}`}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="relative flex gap-2 items-end rounded-xl border border-[var(--cs-border)] bg-[var(--cs-card)] p-2 focus-within:border-[var(--cs-accent)] focus-within:ring-2 focus-within:ring-[var(--cs-accent-muted)]">
              <div className="relative flex-shrink-0" ref={attachMenuRef}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => setAttachMenuOpen((v) => !v)}
                  aria-label="Attach context"
                  disabled={isSending}
                >
                  <Paperclip size={16} />
                </Button>

                {attachMenuOpen && (
                  <div className="absolute bottom-full left-0 mb-2 w-64 rounded-lg border border-[var(--cs-border)] bg-[var(--cs-card)] shadow-lg py-1 z-10 max-h-72 overflow-y-auto">
                    {attachOptions.map((opt) => {
                      const Icon = opt.icon
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={opt.disabled}
                          onClick={opt.action}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left text-[var(--cs-text-secondary)] hover:bg-[var(--cs-accent-muted)] disabled:opacity-40 disabled:pointer-events-none"
                        >
                          <Icon size={14} className="text-[var(--cs-accent)] flex-shrink-0" />
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <textarea
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void send(query)
                  }
                }}
                rows={1}
                placeholder="Ask about Cyber Shark, your case, or defensive analysis…"
                disabled={isSending}
                className="flex-1 bg-transparent text-sm text-[var(--cs-text)] placeholder:text-[var(--cs-text-muted)] outline-none resize-none py-2 max-h-32 min-h-[36px]"
              />

              <Button
                type="button"
                size="icon"
                className="h-9 w-9 flex-shrink-0"
                onClick={() => void send(query)}
                disabled={isSending || !query.trim()}
                aria-label="Send message"
              >
                <Send size={16} />
              </Button>
            </div>

            <p className="text-[10px] text-center text-[var(--cs-text-muted)]">
              Shift+Enter for new line · Esc to close · Defensive guidance only
              {!contextExpanded && investigationContext.evidenceCount > 0 && (
                <button
                  type="button"
                  onClick={() => setContextExpanded(true)}
                  className="ml-2 text-[var(--cs-accent)] hover:underline inline-flex items-center gap-0.5"
                >
                  View case context <ChevronDown size={10} />
                </button>
              )}
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.log,.eml,.csv,.json,.md,.xml,.yaml,.yml"
          className="hidden"
          onChange={(e) => void handleFilePick(e)}
        />
      </motion.div>
    </AnimatePresence>
  )
}
