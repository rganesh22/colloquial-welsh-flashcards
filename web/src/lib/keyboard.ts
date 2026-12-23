import { useEffect } from 'react'
import { isTypingTarget } from './keys'

/*
 * Keyboard control for the whole site, driven by the page itself:
 *  - A control that has a key says so with aria-keyshortcuts ("1", "Enter R", "Escape").
 *    Pressing the key clicks it, so keys and mouse always do the same thing.
 *  - Enter with no explicit owner presses the green button.
 *  - Arrows move to the nearest control in that direction; Enter presses it.
 * Views with their own key handler run first (they call preventDefault).
 */

const FOCUSABLE = 'button, a[href], input, select, textarea, summary, [tabindex="0"]'
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
/** A line of Welsh and the button that plays it. */
const LINE = '.sprint-line, .talk-line, .dialogue-script li'
const PLAY = '.sprint-play, .speak-btn'

/** The last control the arrows reached, so a control that went away or got disabled doesn't lose your place. */
let last: HTMLElement | null = null

/** Really on the page. What a closed <details> holds still has a size, so size alone won't do. */
function shown(el: HTMLElement): boolean {
  if (!el.isConnected || el.getBoundingClientRect().width === 0) return false
  if (el.checkVisibility) return el.checkVisibility({ visibilityProperty: true })
  const folded = el.closest('details:not([open])')
  return !folded || el.closest('summary')?.parentElement === folded
}

const usable = (el: HTMLElement) => !(el as HTMLButtonElement).disabled && !el.closest('[inert]') && shown(el)

const inView = (r: DOMRect) => r.bottom > 0 && r.top < window.innerHeight

const keysOf = (el: Element) => (el.getAttribute('aria-keyshortcuts') ?? '').split(/\s+/).filter(Boolean)

const keyName = (key: string) => (key === ' ' ? 'Space' : key.length === 1 ? key.toLowerCase() : key)

function find(root: ParentNode, key: string): HTMLElement | null {
  const all = [...root.querySelectorAll<HTMLElement>('[aria-keyshortcuts]')]
  return all.find((el) => keysOf(el).some((k) => keyName(k) === key) && usable(el)) ?? null
}

/** Where keys apply: only the top layer if one is open, otherwise the page before the header. */
function roots(): HTMLElement[] {
  const layer = document.querySelector<HTMLElement>('dialog[open], .modal-backdrop, .nav-more[open]')
  if (layer) return [layer]
  const page = [...document.querySelectorAll<HTMLElement>('.settings-bar'), ...document.querySelectorAll<HTMLElement>('main'), ...document.querySelectorAll<HTMLElement>('.topbar')]
  return page.length ? page : [document.body]
}

function shortcut(key: string): HTMLElement | null {
  const areas = roots()
  for (const area of areas) {
    const hit = find(area, key)
    if (hit) return hit
  }
  if (key !== 'Enter') return null
  const green = areas
    .filter((a) => !a.matches('.topbar'))
    .flatMap((a) => [...a.querySelectorAll<HTMLElement>('.primary-btn')])
    .filter(usable)
  return green.find((el) => inView(el.getBoundingClientRect())) ?? green[0] ?? null
}

function moveTo(el: HTMLElement) {
  last = el
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

/** Let go of the focused control, so Enter means the green button again. Arrows still resume from it. */
function release() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

function press(el: HTMLElement, key: string) {
  // Enter or a number for something you can't see yet: show it first, press on the next one.
  if ((key === 'Enter' || /^\d$/.test(key)) && !inView(el.getBoundingClientRect())) {
    last = el
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'center' })
    return
  }
  if (el.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, select')) {
    moveTo(el)
    return
  }
  el.click()
  if (el.matches('.nav-more > summary')) {
    const first = el.parentElement!.querySelector<HTMLElement>('.nav-more-menu button')
    if (first && el.parentElement!.matches('[open]')) moveTo(first)
  }
}

/** The nearest control in the direction of an arrow, or null. */
function neighbour(from: DOMRect, key: string, options: HTMLElement[], skip: Element | null): HTMLElement | null {
  let best: HTMLElement | null = null
  let bestScore = Infinity
  const vertical = key === 'ArrowUp' || key === 'ArrowDown'
  for (const el of options) {
    if (el === skip) continue
    const r = el.getBoundingClientRect()
    const gap =
      key === 'ArrowDown' ? r.top - from.bottom : key === 'ArrowUp' ? from.top - r.bottom : key === 'ArrowRight' ? r.left - from.right : from.left - r.right
    if (gap < -4) continue
    const cross = vertical
      ? Math.max(0, r.left - from.right, from.left - r.right)
      : Math.max(0, r.top - from.bottom, from.top - r.bottom)
    // Left and right stay on the row.
    if (!vertical && Math.min(r.bottom, from.bottom) - Math.max(r.top, from.top) < 4) continue
    const align = vertical ? Math.abs(r.left - from.left) : Math.abs(r.top - from.top)
    const score = Math.max(0, gap) + cross * 2 + align * 0.05
    if (score < bestScore) {
      bestScore = score
      best = el
    }
  }
  return best
}

function focusedControl(): HTMLElement | null {
  const el = document.activeElement
  if (!(el instanceof HTMLElement) || el === document.body || !el.matches(FOCUSABLE) || !usable(el)) return null
  return el
}

/** Returns true when the arrow moved or scrolled. */
function arrow(key: string): boolean {
  const vertical = key === 'ArrowUp' || key === 'ArrowDown'
  const areas = roots()
  const options = areas
    .flatMap((a) => [...a.querySelectorAll<HTMLElement>(a.matches('.nav-more') ? '.nav-more-menu button' : FOCUSABLE)])
    .filter(usable)
  const held = focusedControl() ?? (last && shown(last) ? last : null)
  const rect = held?.getBoundingClientRect()
  const from = rect && inView(rect) && areas.some((a) => a.contains(held)) ? rect : null

  let target: HTMLElement | null
  if (from) {
    target = neighbour(from, key, options, held)
  } else {
    if (!vertical) return false
    // Nothing chosen yet: start with what's on screen, past the header and the back link.
    const seen = options.filter((el) => inView(el.getBoundingClientRect()) && !(el.closest('.topbar') && !el.closest('.nav-more[open]')))
    const main = seen.filter(
      (el) => !el.matches('input, select, textarea') && !keysOf(el).some((k) => k === 'Escape' || k.startsWith('Arrow')),
    )
    const list = main.length ? main : seen
    target = key === 'ArrowDown' ? (list.find((el) => el.hasAttribute('data-nav-start')) ?? list[0] ?? null) : (list.at(-1) ?? null)
  }

  if (!vertical) {
    if (target) moveTo(target)
    return Boolean(target)
  }
  const r = target?.getBoundingClientRect()
  // A long stretch of text comes first: scroll through it rather than jump over it.
  const far = r && (key === 'ArrowDown' ? r.top > window.innerHeight + 80 : r.bottom < -80)
  if (!target || far) {
    if (!roots()[0]?.matches('main, .settings-bar, .topbar')) return false
    window.scrollBy({ top: (key === 'ArrowDown' ? 1 : -1) * window.innerHeight * 0.4 })
    return true
  }
  moveTo(target)
  return true
}

function onKey(e: KeyboardEvent) {
  if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
  const target = e.target instanceof HTMLElement ? e.target : null
  if (target?.closest('.ask-dock')) return
  const key = keyName(e.key)
  const isArrow = ARROWS.includes(e.key)

  if (isTypingTarget(target)) {
    if (key === 'Escape') {
      e.preventDefault()
      target!.blur()
      return
    }
    // Enter opens a drop-down.
    if (key === 'Enter' && target instanceof HTMLSelectElement) {
      e.preventDefault()
      target.showPicker?.()
      return
    }
    // Up and down move on, and never change a number or a choice on the way past.
    // Long text and boxes with suggestions keep them.
    const passes = target instanceof HTMLSelectElement || (target instanceof HTMLInputElement && !target.list)
    if (!passes || !(key === 'ArrowUp' || key === 'ArrowDown')) return
    e.preventDefault()
  }

  // The browser's own: leaving full screen, and closing a dialog.
  if (key === 'Escape' && (document.fullscreenElement || document.querySelector('dialog[open]'))) return
  if (key === 'Escape') {
    const menu = document.querySelector<HTMLDetailsElement>('.nav-more[open]')
    if (menu) {
      e.preventDefault()
      menu.open = false
      release()
      return
    }
  }

  if (isArrow && arrow(e.key)) {
    e.preventDefault()
    return
  }

  const on = focusedControl()
  if (on && (key === 'Enter' || key === 'Space')) {
    // The control you're on wins. Checkboxes only know Space, so give them Enter too.
    if (key === 'Enter' && on.matches('input[type="checkbox"], input[type="radio"]')) {
      e.preventDefault()
      if (!e.repeat) on.click()
    }
    return
  }

  // R on a line plays that line.
  const line = key === 'r' ? on?.closest(LINE)?.querySelector<HTMLElement>(PLAY) : null
  const hit = line ?? shortcut(key)
  if (!hit) {
    if (key === 'Escape') release()
    return
  }
  e.preventDefault()
  // Holding a key down shouldn't answer the next question too.
  if (e.repeat) return
  if (!line) release()
  press(hit, key)
}

/** Site-wide keys: shortcuts, arrows, Enter and Escape. Mount once. */
export function useKeyboardNav(): void {
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
