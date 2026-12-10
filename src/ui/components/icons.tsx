const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const UndoIcon = () => (
  <svg {...base}><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
)
export const RedoIcon = () => (
  <svg {...base}><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>
)
export const RestartIcon = () => (
  <svg {...base}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
)
export const FitIcon = () => (
  <svg {...base}><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
)
export const BackIcon = () => (
  <svg {...base}><path d="m15 18-6-6 6-6" /></svg>
)
export const CheckIcon = () => (
  <svg {...base} width={16} height={16} strokeWidth={2.6}><path d="M20 6 9 17l-5-5" /></svg>
)
export const ChevronIcon = () => (
  <svg {...base} width={18} height={18}><path d="m9 18 6-6-6-6" /></svg>
)
export const PlusIcon = () => (
  <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
)
export const MinusIcon = () => (
  <svg {...base}><path d="M5 12h14" /></svg>
)
export const TrashIcon = () => (
  <svg {...base} width={18} height={18}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
)
/** A cell half filled: inside/outside shading. */
export const ShadeIcon = () => (
  <svg {...base}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4.6 19.4 19.4 4.6V17a3 3 0 0 1-3 3H7z" fill="currentColor" fillOpacity={0.45} stroke="none" /></svg>
)
export const EraseIcon = () => (
  <svg {...base}><path d="m15.5 4.5 4 4a1.5 1.5 0 0 1 0 2.1L12 18H8l-3.5-3.5a1.5 1.5 0 0 1 0-2.1l9-7.9a1.5 1.5 0 0 1 2 0zM9.5 9.5l5 5M12 18h8" /></svg>
)
export const CalendarIcon = () => (
  <svg {...base}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
)
export const ShareIcon = () => (
  <svg {...base}><path d="M12 15V4M8 8l4-4 4 4M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12" /></svg>
)
export const StatsIcon = () => (
  <svg {...base}><path d="M5 20V12M12 20V5M19 20v-9" /></svg>
)
export const FlagIcon = () => (
  <svg {...base}><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></svg>
)
export const CheckCircleIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
)
export const SettingsIcon = () => (
  <svg {...base}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
)
export const HelpIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.4" /><path d="M12 17h.01" /></svg>
)
export const BulbIcon = () => (
  <svg {...base}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" /></svg>
)
export const ClockIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
)
export const LockIcon = () => (
  <svg {...base}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
)
export const UnlockIcon = () => (
  <svg {...base}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.7-1.5" /></svg>
)
/** A padlock with a plus: lock what is on the board now, moving the lock forward. */
export const LockMoreIcon = () => (
  <svg {...base}><rect x="3" y="11" width="13" height="9" rx="2" /><path d="M6 11V8a3.5 3.5 0 0 1 7 0v3" /><path d="M19.5 3v6M16.5 6h6" /></svg>
)
/** A back arrow to a padlock: clear everything since the lock. */
export const LockBackIcon = () => (
  <svg {...base}><rect x="12" y="11" width="10" height="9" rx="2" /><path d="M14.5 11V8.5a2.5 2.5 0 0 1 5 0V11" /><path d="M9 15.5H2" /><path d="m5 12.5-3 3 3 3" /></svg>
)
export const UndoToIcon = () => (
  <svg {...base}><path d="M5 4v16" /><path d="M20 12H9" /><path d="m13 8-4 4 4 4" /></svg>
)
export const AlertIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5" /><path d="M12 16.5h.01" /></svg>
)
export const CloseIcon = () => (
  <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
