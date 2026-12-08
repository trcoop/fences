import { useState } from 'react'
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from '../../engine/difficulty'
import { MAX_SIZE, MIN_SIZE } from '../../engine/generate'
import { addGenerated } from '../../library'
import { Button } from '../components/Button'
import { TopBar } from '../components/TopBar'
import { useGenerator } from '../generation'
import { GenerateSheet } from './GenerateSheet'

const PRESETS = [5, 7, 10, 15, 20, 30, 40, 50]
const OPTIONS_KEY = 'fences:v1:new-options'

const ABOUT: Record<Difficulty, string> = {
  beginner: 'Every step follows from one number or one dot.',
  easy: 'Common patterns: corners, pairs of 3s, lines running into 1s and 3s.',
  medium: 'Look further: whole-loop and inside/outside reasoning.',
  hard: 'Follow chains across several numbers, and a few short 50/50s.',
  expert: 'More 50/50s, and longer ones to think through.',
}

interface Options {
  w: string
  h: string
  difficulty: Difficulty
}

function loadOptions(): Options {
  try {
    const d = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? 'null') as Partial<Options> | null
    if (d && typeof d.w === 'string' && typeof d.h === 'string' && DIFFICULTIES.includes(d.difficulty as Difficulty)) return d as Options
  } catch {
    // Fall through to defaults.
  }
  return { w: '10', h: '10', difficulty: 'easy' }
}

const valid = (s: string) => /^\d+$/.test(s) && Number(s) >= MIN_SIZE && Number(s) <= MAX_SIZE

/** Pick a size and level, then make a puzzle in the background. */
export function NewPuzzleScreen({ onBack, onMade }: { onBack: () => void; onMade: (id: string) => void }) {
  const [opts, setOpts] = useState(loadOptions)
  const set = (patch: Partial<Options>) => setOpts((o) => ({ ...o, ...patch }))
  const preset = opts.w === opts.h && PRESETS.includes(Number(opts.w)) ? Number(opts.w) : null
  const [custom, setCustom] = useState(preset === null)
  const ok = valid(opts.w) && valid(opts.h)

  const gen = useGenerator((p) => {
    addGenerated(p)
    onMade(p.id)
  })

  const make = () => {
    if (!ok) return
    try {
      localStorage.setItem(OPTIONS_KEY, JSON.stringify(opts))
    } catch {
      // Not important.
    }
    gen.start(Number(opts.w), Number(opts.h), opts.difficulty)
  }

  const cells = ok ? Number(opts.w) * Number(opts.h) : 0
  const slow = cells >= 900 && (opts.difficulty === 'hard' || opts.difficulty === 'expert')

  return (
    <div className="newp">
      <TopBar title="New puzzle" subtitle="Made on this device" backLabel="Back to puzzles" onBack={onBack} />
      <form
        className="newp-body"
        onSubmit={(e) => {
          e.preventDefault()
          make()
        }}
      >
        <section>
          <h2 className="field-label">Size</h2>
          <div className="choice-grid" role="radiogroup" aria-label="Size">
            {PRESETS.map((n) => (
              <button
                type="button"
                key={n}
                role="radio"
                aria-checked={!custom && preset === n}
                className={`choice${!custom && preset === n ? ' is-on' : ''}`}
                onClick={() => {
                  setCustom(false)
                  set({ w: String(n), h: String(n) })
                }}
              >
                {n}
                <small>× {n}</small>
              </button>
            ))}
          </div>
          <button type="button" role="switch" aria-checked={custom} className={`choice wide${custom ? ' is-on' : ''}`} onClick={() => setCustom((c) => !c)}>
            Custom size
          </button>
          {custom && (
            <div className="custom-size">
              <label>
                <span>Width</span>
                <input type="number" inputMode="numeric" min={MIN_SIZE} max={MAX_SIZE} value={opts.w} onChange={(e) => set({ w: e.target.value })} aria-invalid={!valid(opts.w)} />
              </label>
              <span className="times" aria-hidden>
                ×
              </span>
              <label>
                <span>Height</span>
                <input type="number" inputMode="numeric" min={MIN_SIZE} max={MAX_SIZE} value={opts.h} onChange={(e) => set({ h: e.target.value })} aria-invalid={!valid(opts.h)} />
              </label>
            </div>
          )}
          {custom && !ok && <p className="field-note is-bad">Each side can be {MIN_SIZE} to {MAX_SIZE}.</p>}
        </section>

        <section>
          <h2 className="field-label">Level</h2>
          <div className="level-list" role="radiogroup" aria-label="Level">
            {DIFFICULTIES.map((d) => (
              <button type="button" key={d} role="radio" aria-checked={opts.difficulty === d} className={`level${opts.difficulty === d ? ' is-on' : ''}`} onClick={() => set({ difficulty: d })}>
                <strong>{DIFFICULTY_LABEL[d]}</strong>
                <small>{ABOUT[d]}</small>
              </button>
            ))}
          </div>
        </section>

        <div className="newp-go">
          {slow && <p className="field-note">Big hard boards can take up to a minute to make.</p>}
          <Button type="submit" variant="primary" onClick={() => {}} disabled={!ok}>
            Make {ok ? `${opts.w} × ${opts.h} ` : ''}puzzle
          </Button>
        </div>
      </form>

      {gen.state.kind !== 'idle' && <GenerateSheet state={gen.state} onCancel={gen.cancel} onRetry={make} />}
    </div>
  )
}
