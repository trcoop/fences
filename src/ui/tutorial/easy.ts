import { ruleBoard, ruleName } from './moveBoard'
import type { Step } from './types'

export const EASY: Step[] = [
  {
    title: ruleName('closed-corner'),
    text: 'The loop can’t leave this corner, so it must turn through it. A 3 can’t skip two sides: draw both corner sides. (For a 1, x both.)',
    praise: 'Exactly!',
    board: ruleBoard('closed-corner', 'h 0,0=l v 0,0=l'),
  },
  {
    title: ruleName('line-into-3'),
    text: 'A line touches a corner of this 3. First x the way up from that corner, then draw the two far sides.',
    praise: 'Great!',
    board: ruleBoard('line-into-3', 'h 1,2=l v 2,1=l v 1,0=x'),
  },
  {
    title: ruleName('line-into-1'),
    text: 'The line at the corner must go along the 1. That is its one line, so x the two far sides.',
    praise: 'Yes!',
    board: ruleBoard('line-into-1', 'h 1,2=x v 2,1=x'),
  },
  {
    title: ruleName('adjacent-3s'),
    text: 'First x the two sides that carry straight on from the middle line. Then draw the side the 3s share and both far sides.',
    praise: 'Super. You’ll see this one a lot.',
    board: ruleBoard('adjacent-3s', 'v 1,1=l v 2,1=l v 3,1=l v 2,0=x v 2,2=x'),
  },
  {
    title: ruleName('diagonal-3s'),
    text: 'These 3s touch at a corner. Each one needs its two sides farthest from the other. Draw all four.',
    praise: 'You’re ready for Easy!',
    board: ruleBoard('diagonal-3s', 'h 1,1=l v 1,1=l h 2,3=l v 3,2=l'),
  },
]
