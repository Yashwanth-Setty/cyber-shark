/** True when the event target is a field where the user is typing. */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return target.isContentEditable
}

/** Skip app-wide shortcuts while typing or during IME composition. */
export function shouldIgnoreGlobalShortcut(event: KeyboardEvent): boolean {
  if (event.isComposing) return true
  return isEditableElement(event.target)
}
