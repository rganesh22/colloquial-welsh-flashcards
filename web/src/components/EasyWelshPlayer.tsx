import { useEffect, useRef } from 'react'
import { Key } from './Key'

const HOST = 'https://www.youtube-nocookie.com'
const PLAYING = 1
const BUFFERING = 3

/**
 * An Easy Welsh video with play, back and forward outside the player, so the
 * keys work without clicking into YouTube first.
 */
export function EasyWelshPlayer({ id, title }: { id: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  /** What the player last told us. */
  const now = useRef({ time: 0, state: -1 })

  const post = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), HOST)
  const command = (func: string, ...args: unknown[]) => post({ event: 'command', func, args })

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return
      try {
        const info = (JSON.parse(e.data) as { info?: { currentTime?: number; playerState?: number } }).info
        if (typeof info?.currentTime === 'number') now.current.time = info.currentTime
        if (typeof info?.playerState === 'number') now.current.state = info.playerState
      } catch {
        /* not a player message */
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  const toggle = () => command([PLAYING, BUFFERING].includes(now.current.state) ? 'pauseVideo' : 'playVideo')
  const skip = (seconds: number) => {
    const to = Math.max(0, now.current.time + seconds)
    // So that quick presses add up before the player answers.
    now.current.time = to
    command('seekTo', to, true)
  }

  return (
    <>
      <div className="sprint-embed">
        <iframe
          ref={frame}
          src={`${HOST}/embed/${id}?rel=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          onLoad={() => post({ event: 'listening', id: 1, channel: 'widget' })}
        />
      </div>
      <div className="sprint-row">
        <button type="button" className="ghost-btn small" aria-keyshortcuts="j" onClick={() => skip(-5)}>
          Back 5s <Key k="J" />
        </button>
        <button type="button" className="ghost-btn small" aria-keyshortcuts="k Space" onClick={toggle}>
          Play / pause <Key k="K" />
        </button>
        <button type="button" className="ghost-btn small" aria-keyshortcuts="l" onClick={() => skip(5)}>
          Forward 5s <Key k="L" />
        </button>
        {document.fullscreenEnabled && (
          <button
            type="button"
            className="ghost-btn small"
            aria-keyshortcuts="f"
            onClick={() =>
              void (document.fullscreenElement ? document.exitFullscreen() : frame.current?.requestFullscreen())?.catch(() => {})
            }
          >
            Full screen <Key k="F" />
          </button>
        )}
      </div>
    </>
  )
}
