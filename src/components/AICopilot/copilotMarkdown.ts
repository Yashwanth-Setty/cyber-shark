/** Lightweight markdown → HTML for Copilot assistant messages */

export function extractCodeBlocks(text: string): { lang: string; code: string }[] {
  const blocks: { lang: string; code: string }[] = []
  const regex = /```(\w+)?\n([\s\S]+?)```/g
  let match
  while ((match = regex.exec(text)) !== null) {
    blocks.push({ lang: match[1] || 'code', code: match[2].trim() })
  }
  return blocks
}

export function parseCopilotMarkdown(text: string): string {
  return text
    .replace(/^### (.+)$/gm, '<h3 class="copilot-h3">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="copilot-h2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="copilot-h1">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="copilot-inline-code">$1</code>')
    .replace(/```[\s\S]+?```/g, '')
    .replace(/^- (.+)$/gm, '<li class="copilot-li">$1</li>')
    .replace(/^\d+\. (.+)$/gm, '<li class="copilot-li-ordered">$1</li>')
    .replace(/(<li class="copilot-li">[\s\S]+?<\/li>\n?)+/g, (m) => `<ul class="copilot-ul">${m}</ul>`)
    .replace(/(<li class="copilot-li-ordered">[\s\S]+?<\/li>\n?)+/g, (m) => `<ol class="copilot-ol">${m}</ol>`)
    .replace(/^(?!<[h1-6]|<ul|<ol|<li|<p|<div)(.+)$/gm, (_, line) =>
      line.trim() ? `<p class="copilot-p">${line}</p>` : '')
}
