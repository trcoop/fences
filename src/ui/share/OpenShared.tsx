import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Puzzle } from '../../engine/puzzle'
import { openShared } from '../../sharedPuzzle'

interface Props {
  known: Puzzle[]
  onOpen: (id: string) => void
  /** Why a shared link couldn't open, shown here when the list appears. */
  linkError: string
  onClearLinkError: () => void
}

/** A field for a code or link someone shared; the puzzle joins the player's own. */
export function OpenShared({ known, onOpen, linkError, onClearLinkError }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const shown = error || linkError

  useEffect(() => {
    if (linkError) ref.current?.scrollIntoView({ block: 'center' })
  }, [linkError])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    const r = openShared(text, known)
    if ('id' in r) {
      setText('')
      onOpen(r.id)
    } else setError(r.error)
  }

  return (
    <form className="open-shared" ref={ref} onSubmit={submit}>
      <label className="field-label" htmlFor="shared-code">
        Open a shared puzzle
      </label>
      <div className="open-shared-row">
        <input
          id="shared-code"
          value={text}
          placeholder="Paste a code or link"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={!!shown}
          aria-describedby={shown ? 'shared-error' : undefined}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
            onClearLinkError()
          }}
        />
        <button type="submit" className="btn primary" disabled={!text.trim()}>
          Open
        </button>
      </div>
      {shown && (
        <p id="shared-error" className="field-note is-bad" role="alert">
          {shown}
        </p>
      )}
    </form>
  )
}
