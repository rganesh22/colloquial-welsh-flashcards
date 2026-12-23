import { useEffect } from 'react'

const NOT_TYPED = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color']

export function isTypingTarget(target: EventTarget | null): boolean {
  return (
    (target instanceof HTMLInputElement && !NOT_TYPED.includes(target.type)) ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  )
}

/** Whether the focused control was reached with the keyboard rather than clicked. */
let byKeyboard = false
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (byKeyboard = false), true)
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) byKeyboard = true
    },
    true,
  )
}

/** Enter or Space on a control reached by keyboard belongs to that control, not to the page. */
function pressesFocused(e: KeyboardEvent): boolean {
  return (
    byKeyboard &&
    (e.key === 'Enter' || e.key === ' ') &&
    e.target instanceof HTMLElement &&
    e.target.matches('button:not(:disabled), a[href], summary, input')
  )
}

/** Keys a page handler must leave alone: typing, browser shortcuts, and anything open on top. */
export function keyTaken(e: KeyboardEvent): boolean {
  if (isTypingTarget(e.target) || pressesFocused(e)) return true
  if (e.metaKey || e.ctrlKey || e.altKey) return true
  if (document.querySelector('dialog[open], .nav-more[open]')) return true
  return e.key !== 'Escape' && document.querySelector('.modal-backdrop') !== null
}

/** Something is open over the page that Escape should close first. */
export const overlayOpen = () => document.querySelector('.modal-backdrop, .ask-dock, .settings-bar') !== null

/** Global key handler that ignores typing fields. */
export function useKeydown(
  handler: (e: KeyboardEvent) => void,
  deps: unknown[] = [],
): void {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (keyTaken(e)) return
      handler(e)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

export function digitIndex(key: string): number | null {
  if (key >= '1' && key <= '9') return Number(key) - 1
  if (key === '0') return 9
  return null
}
