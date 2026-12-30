# Dr. Alien - Level 20 Surprise Video Plan

## Goal
After beating level 20, play a surprise video animation, then unlock bonus levels 21–25.

## Changes Needed

### 1. Extend Level Selector
- Change `for (let i = 0; i <= 20; i++)` to `i <= 25`
- Update all level clamping from `Math.min(20, ...)` to `Math.min(25, ...)`

### 2. Detect Level 20 Completion
- In `finish(won)`, when `level === 20` and won, trigger the surprise video instead of normal "Next level" flow

### 3. Surprise Video Overlay
- Add a new overlay section in HTML for the video
- Implement one of the 5 video options (A–E) as CSS/JS animations
- After video plays, show option to continue to bonus levels

### 4. Bonus Levels 21–25
- Seed more spores for higher difficulty
- Update progress saving to support levels up to 25
- Update "Next level" button to work through bonus levels

## Video Options

| Option | Name | Description |
|--------|------|-------------|
| A | The Queen's Transformation | Queen steps out of portrait, reveals alien crown |
| B | Emergency Broadcast | Corrupted signal, giant eye, "THE SPORES WERE THE EGG" |
| C | Dr. Alien's Dance Break | Comedic celebration with bouncing capsules |
| D | Bonus-Chamber Teaser | Five chambers open one by one |
| E | Hybrid Reveal | Serious reveal → joke → all chambers open |

## Pending Decisions
- [ ] Which video option to implement (A, B, C, D, or E, or a mix)
- [ ] Should bonus levels have unique mechanics or just harder difficulty?
- [ ] Any special reward for completing all 25 levels?
