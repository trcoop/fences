/** A short message that fades in, stays a moment and fades out (re-mount with a new key to show again). */
export function Toast({ text }: { text: string }) {
  return (
    <div className="toast" role="status">
      {text}
    </div>
  )
}
