import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bot, Send, User, Copy, Check, Zap, RefreshCw, Shield, AlertTriangle,
  FileText, Clock, Sparkles, ChevronRight, MessageSquare
} from 'lucide-react'
import { CHAT_RESPONSES } from '@/data/mockData'
import { GlassCard, PromptChip, CodeBlock, CopyButton, ExportButton } from '@/components/ui'
import { useToast } from '@/components/ui/ToastProvider'
import { chatWithOpenAI, getOpenAIConfig, isOpenAIConfigured } from '@/services/ai/client'
import clsx from 'clsx'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface ChatSession {
  id: string
  title: string
  messages: Message[]
  updatedAt: Date
}

const SUGGESTED_PROMPTS = [
  { label: 'Is this ransomware?', icon: '🔒', key: 'ransomware' },
  { label: 'MITRE ATT&CK mapping', icon: '🗺️', key: 'mitre' },
  { label: 'Generate YARA rule', icon: '📋', key: 'yara' },
  { label: 'Generate Sigma rule', icon: '⚡', key: 'sigma' },
  { label: 'Generate Splunk query', icon: '🔍', key: 'splunk' },
  { label: 'Generate KQL for Sentinel', icon: '🛡️', key: 'kql' },
]

const INITIAL_MESSAGE: Message = {
  id: '0',
  role: 'assistant',
  content: CHAT_RESPONSES.default,
  timestamp: new Date(),
}

function extractCodeBlocks(text: string): { lang: string; code: string }[] {
  const blocks: { lang: string; code: string }[] = []
  const regex = /```(\w+)?\n([\s\S]+?)```/g
  let match
  while ((match = regex.exec(text)) !== null) {
    blocks.push({ lang: match[1] || 'code', code: match[2].trim() })
  }
  return blocks
}

function parseMarkdown(text: string): string {
  return text
    .replace(/^### (.+)$/gm, '<h3 class="text-slate-200 font-semibold text-sm mt-3 mb-1.5">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-slate-100 font-bold text-base mt-4 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-white font-bold text-lg mt-4 mb-2">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-slate-100 font-semibold">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="bg-cyber-bg/80 border border-white/10 rounded px-1 py-0.5 text-cyan-400 text-[11px] font-mono">$1</code>')
    .replace(/```[\s\S]+?```/g, '')
    .replace(/^\| (.+) \|$/gm, (row) => {
      const cells = row.slice(1, -1).split(' | ')
      return `<tr>${cells.map((c) => `<td class="border border-white/10 px-3 py-2 text-xs text-slate-300">${c}</td>`).join('')}</tr>`
    })
    .replace(/^-{3,}$/gm, '')
    .replace(/^- (.+)$/gm, '<li class="text-slate-300 text-xs ml-4 list-disc">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="text-slate-300 text-xs ml-4 list-decimal">$1</li>')
    .replace(/^(?!<[h1-6]|<li|<div|<pre|<tr|<td|<th)(.+)$/gm, (_, line) =>
      line.trim() ? `<p class="text-slate-300 text-xs leading-relaxed">${line}</p>` : '')
}

export function SecurityAssistant() {
  const toast = useToast()
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: '1', title: 'New Investigation', messages: [INITIAL_MESSAGE], updatedAt: new Date() },
  ])
  const [activeSessionId, setActiveSessionId] = useState('1')
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [aiLive, setAiLive] = useState(false)
  const [aiModel, setAiModel] = useState('gpt-4o')
  const [copied, setCopied] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0]
  const messages = activeSession.messages

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    void (async () => {
      const live = await isOpenAIConfigured()
      setAiLive(live)
      const config = await getOpenAIConfig()
      setAiModel(config.model)
    })()
  }, [])

  const contextPanel = useMemo(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')
    if (!lastAssistant) return null
    const codeBlocks = extractCodeBlocks(lastAssistant.content)
    const hasThreat = lastAssistant.content.toLowerCase().includes('critical') || lastAssistant.content.toLowerCase().includes('ransomware')
    return { codeBlocks, hasThreat, content: lastAssistant.content }
  }, [messages])

  const updateSessionMessages = (sessionId: string, updater: (msgs: Message[]) => Message[]) => {
    setSessions((prev) => prev.map((s) =>
      s.id === sessionId
        ? { ...s, messages: updater(s.messages), updatedAt: new Date(), title: s.title === 'New Investigation' && updater(s.messages).length > 2 ? updater(s.messages)[1]?.content.slice(0, 40) + '...' : s.title }
        : s,
    ))
  }

  const sendMessage = async (text?: string) => {
    const content = text || input.trim()
    if (!content || isTyping) return
    setInput('')
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content, timestamp: new Date() }
    const priorMessages = [...messages, userMsg]
    updateSessionMessages(activeSessionId, () => priorMessages)
    setIsTyping(true)

    try {
      const history = priorMessages
        .filter((m) => m.id !== '0')
        .map((m) => ({ role: m.role, content: m.content }))

      const result = await chatWithOpenAI(history)
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.content,
        timestamp: new Date(),
      }
      updateSessionMessages(activeSessionId, (prev) => [...prev, assistantMsg])
      setAiLive(!result.mock)
      if (result.model) setAiModel(result.model)
      toast.success(result.mock ? 'Offline analysis (mock)' : 'OpenAI analysis complete')
    } catch {
      toast.error('Analysis failed', 'Could not reach OpenAI.')
    } finally {
      setIsTyping(false)
    }
  }

  const newChat = () => {
    const id = Date.now().toString()
    setSessions((prev) => [{ id, title: 'New Investigation', messages: [INITIAL_MESSAGE], updatedAt: new Date() }, ...prev])
    setActiveSessionId(id)
  }

  const copyMessage = (content: string, id: string) => {
    navigator.clipboard.writeText(content)
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left — Chat History */}
      <div className="w-56 xl:w-64 flex-shrink-0 border-r border-white/[0.06] bg-cyber-surface/50 flex flex-col">
        <div className="p-4 border-b border-white/[0.06]">
          <button
            onClick={newChat}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-600/80 to-purple-600/80 hover:from-blue-500 hover:to-purple-500 text-white text-xs font-semibold border border-white/10 shadow-lg shadow-blue-500/20 transition-all"
          >
            <Sparkles size={13} /> New Investigation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={clsx(
                'w-full text-left px-3 py-2.5 rounded-xl transition-all group',
                activeSessionId === session.id
                  ? 'bg-blue-500/15 border border-blue-500/30 text-slate-200'
                  : 'hover:bg-white/5 text-slate-500 border border-transparent',
              )}
            >
              <div className="flex items-center gap-2">
                <MessageSquare size={12} className={activeSessionId === session.id ? 'text-cyan-400' : 'text-slate-600'} />
                <span className="text-xs font-medium truncate flex-1">{session.title}</span>
              </div>
              <div className="text-[9px] text-slate-600 mt-1 flex items-center gap-1">
                <Clock size={8} />
                {session.updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-white/[0.06]">
          <div className="text-[9px] text-slate-600 text-center">
            Cyber Shark AI · {aiLive ? `OpenAI ${aiModel}` : 'Offline mock'}
          </div>
        </div>
      </div>

      {/* Center — Main Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] bg-cyber-surface/30 backdrop-blur-xl flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Bot size={17} className="text-white" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-cyber-bg" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Security Assistant</h2>
              <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                {aiLive ? `OpenAI ${aiModel}` : 'Offline mock — add key in Settings'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ExportButton label="Export Chat" variant="ghost" onClick={() => {
              const text = messages.map((m) => `[${m.role}] ${m.content}`).join('\n\n')
              navigator.clipboard.writeText(text)
            }} />
            <button onClick={newChat} className="flex items-center gap-1.5 px-3 py-1.5 glass-card rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-all">
              <RefreshCw size={11} /> Reset
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={clsx('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}
              >
                <div className={clsx(
                  'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-1 border',
                  msg.role === 'assistant'
                    ? 'bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border-cyan-500/20'
                    : 'bg-slate-700/50 border-slate-600/30',
                )}>
                  {msg.role === 'assistant' ? <Bot size={15} className="text-cyan-400" /> : <User size={15} className="text-slate-300" />}
                </div>
                <div className={clsx('max-w-[80%] group', msg.role === 'user' ? 'items-end' : 'items-start')}>
                  <div className={clsx(
                    'rounded-2xl px-4 py-3',
                    msg.role === 'assistant'
                      ? 'glass-card border border-white/[0.06] rounded-tl-sm'
                      : 'bg-gradient-to-br from-blue-600 to-blue-500 rounded-tr-sm shadow-lg shadow-blue-500/20',
                  )}>
                    {msg.role === 'assistant' ? (
                      <>
                        <div className="chat-content" dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }} />
                        {extractCodeBlocks(msg.content).map((block, i) => (
                          <CodeBlock key={i} code={block.code} language={block.lang} />
                        ))}
                      </>
                    ) : (
                      <p className="text-sm text-white">{msg.content}</p>
                    )}
                  </div>
                  <div className={clsx('flex items-center gap-2 mt-1 px-1', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <span className="text-[10px] text-slate-600">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {msg.role === 'assistant' && (
                      <button onClick={() => copyMessage(msg.content, msg.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/10 rounded">
                        {copied === msg.id ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} className="text-slate-500" />}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-500/20 flex items-center justify-center">
                <Bot size={15} className="text-cyan-400" />
              </div>
              <GlassCard className="!p-3 !rounded-2xl !rounded-tl-sm">
                <div className="flex gap-1.5 items-center h-5">
                  {[0, 1, 2].map((i) => (
                    <motion.div key={i} className="w-1.5 h-1.5 bg-cyan-400 rounded-full" animate={{ y: [-3, 3, -3] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />
                  ))}
                  <span className="text-[11px] text-slate-500 ml-1">Analyzing threat intelligence...</span>
                </div>
              </GlassCard>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length <= 2 && (
          <div className="px-5 pb-3 flex-shrink-0">
            <p className="text-[10px] text-slate-600 mb-2 uppercase tracking-widest font-semibold">Suggested Prompts</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <PromptChip key={p.key} label={p.label} icon={p.icon} onClick={() => sendMessage(p.label)} />
              ))}
            </div>
          </div>
        )}

        <div className="flex-shrink-0 px-5 pb-4 pt-2 border-t border-white/[0.06] bg-cyber-surface/20">
          <div className="flex gap-2 glass-card rounded-2xl p-2 focus-within:border-cyan-500/30 transition-colors">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Zap size={14} className="text-cyan-400" />
            </div>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
              rows={1}
              placeholder="Ask about threats, generate YARA/Sigma rules, explain alerts..."
              className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-600 outline-none resize-none py-1.5 max-h-32"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-40 flex items-center justify-center transition-all flex-shrink-0 shadow-lg shadow-blue-500/25"
            >
              <Send size={14} className="text-white" />
            </button>
          </div>
          <p className="text-[10px] text-slate-600 text-center mt-2">
            Shift+Enter new line · Enter to send · {aiLive ? 'Live OpenAI' : 'Mock fallback'}
          </p>
        </div>
      </div>

      {/* Right — Context / Artifacts Panel */}
      <div className="hidden lg:flex w-72 xl:w-80 flex-shrink-0 border-l border-white/[0.06] bg-cyber-surface/30 flex-col">
        <div className="p-4 border-b border-white/[0.06]">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Context Panel</h3>
          <p className="text-[10px] text-slate-600 mt-0.5">Artifacts & risk indicators</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <GlassCard glow={contextPanel?.hasThreat ? 'red' : 'blue'} className="!p-3">
            <div className="flex items-center gap-2 mb-2">
              <Shield size={13} className="text-cyan-400" />
              <span className="text-xs font-semibold text-slate-200">Risk Assessment</span>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Threat Level', value: contextPanel?.hasThreat ? 'HIGH' : 'MONITORING', color: contextPanel?.hasThreat ? 'text-red-400' : 'text-emerald-400' },
                { label: 'Confidence', value: '94%', color: 'text-cyan-400' },
                { label: 'MITRE Techniques', value: '3 mapped', color: 'text-purple-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{item.label}</span>
                  <span className={clsx('font-bold', item.color)}>{item.value}</span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="!p-3">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={13} className="text-orange-400" />
              <span className="text-xs font-semibold text-slate-200">Active IOCs</span>
            </div>
            {['185.220.101.45', 'microsofft-login.ru', 'stage2.ps1'].map((ioc) => (
              <div key={ioc} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                <code className="text-[10px] font-mono text-slate-400 truncate flex-1">{ioc}</code>
                <CopyButton value={ioc} />
              </div>
            ))}
          </GlassCard>

          {contextPanel && contextPanel.codeBlocks.length > 0 && (
            <GlassCard glow="purple" className="!p-3">
              <div className="flex items-center gap-2 mb-2">
                <FileText size={13} className="text-purple-400" />
                <span className="text-xs font-semibold text-slate-200">Generated Artifacts</span>
              </div>
              {contextPanel.codeBlocks.map((block, i) => (
                <div key={i} className="mb-2 last:mb-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[9px] font-mono text-purple-400 uppercase">{block.lang}</span>
                    <ChevronRight size={10} className="text-slate-600" />
                  </div>
                  <pre className="text-[9px] font-mono text-emerald-400/80 bg-cyber-bg/60 rounded-lg p-2 max-h-20 overflow-hidden">{block.code.slice(0, 120)}...</pre>
                </div>
              ))}
            </GlassCard>
          )}

          <GlassCard className="!p-3">
            <div className="text-[10px] text-slate-500 leading-relaxed">
              Context panel updates based on the latest assistant response. {aiLive ? 'Powered by OpenAI.' : 'Add your OpenAI API key in Settings → API Integrations for live analysis.'}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}
