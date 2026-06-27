import { Bot, User, Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { CodeBlock } from '@/components/ui'
import { cn } from '@/lib/utils'
import { extractCodeBlocks, parseCopilotMarkdown } from './copilotMarkdown'

export interface CopilotChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface CopilotMessageProps {
  message: CopilotChatMessage
}

export function CopilotMessage({ message }: CopilotMessageProps) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const copyAll = () => {
    void navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className={cn('flex gap-3 w-full', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-[var(--cs-accent-muted)] border border-[var(--cs-border)] flex items-center justify-center mt-0.5">
          <Bot size={16} className="text-[var(--cs-accent)]" />
        </div>
      )}

      <div className={cn('group max-w-[min(100%,720px)]', isUser && 'order-first')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed',
            isUser
              ? 'bg-[var(--cs-accent)] text-white rounded-br-md'
              : 'bg-[var(--cs-card)] border border-[var(--cs-border)] text-[var(--cs-text)] rounded-bl-md',
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <>
              <div
                className="copilot-markdown"
                dangerouslySetInnerHTML={{ __html: parseCopilotMarkdown(message.content) }}
              />
              {extractCodeBlocks(message.content).map((block, i) => (
                <CodeBlock key={`${message.id}-code-${i}`} code={block.code} language={block.lang} />
              ))}
            </>
          )}
        </div>

        <div className={cn('flex items-center gap-2 mt-1.5 px-1', isUser ? 'justify-end' : 'justify-start')}>
          <span className="text-[10px] text-[var(--cs-text-muted)]">
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {!isUser && (
            <button
              type="button"
              onClick={copyAll}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-[var(--cs-accent-muted)]"
              aria-label="Copy message"
            >
              {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} className="text-[var(--cs-text-muted)]" />}
            </button>
          )}
        </div>
      </div>

      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-[var(--cs-elevated)] border border-[var(--cs-border)] flex items-center justify-center mt-0.5">
          <User size={16} className="text-[var(--cs-text-secondary)]" />
        </div>
      )}
    </div>
  )
}
