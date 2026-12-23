/** The key that presses a button, shown on it. Hidden on touch screens. */
export function Key({ k }: { k: string }) {
  return (
    <kbd className="key-hint" aria-hidden>
      {k}
    </kbd>
  )
}
