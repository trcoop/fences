const NAMES: Record<string, string> = {
  'starter-5': 'Starter',
  'easy-7': 'Warm-up',
  'ten-10': 'Classic',
  'fifteen-15': 'Large',
  'big-25': 'Grand',
}

export const puzzleName = (id: string) => NAMES[id] ?? id
