import { useState } from 'react'
import { storageUse, tidyStorage } from '../../storageSpace'

const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))}\u00a0KB` : `${(bytes / 1e6).toFixed(1)}\u00a0MB`)

/** How much the app has saved on this device, and a safe way to free some. */
export function StorageUse() {
  const [used, setUsed] = useState(() => storageUse().bytes)
  const [freed, setFreed] = useState<number | null>(null)
  const free = () => {
    setFreed(tidyStorage())
    setUsed(storageUse().bytes)
  }
  return (
    <div className="storage-use">
      <p>
        Saved on this device: {size(used)} of about {'5\u00a0MB'}
        {freed !== null && <small>{freed > 0 ? `Freed ${size(freed)}. All progress is kept.` : 'Nothing to free. All progress is kept.'}</small>}
      </p>
      <button className="link-btn" onClick={free}>
        Free up space
      </button>
    </div>
  )
}
