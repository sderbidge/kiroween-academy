# Product: Kiroween Academy, Broom Racing Championship

A spooky 2D pixel-art browser game. The player enrolls at a haunted wizard academy, builds a witch or wizard, and races flying brooms against rival students.

## Core loop

Explore the courtyard, pick a mode at the Race Gate, race, earn Koins and XP, spend Koins, repeat.

## Rules that must not change by accident

- **Winning is decided by the finish line.** The first racer across wins. Rings, Koins and hits never change the order.
- **Koins are scarce.** All race payouts are multiplied by `KOIN_SCALE` (0.5) in `src/modes.ts`. Shop prices stay fixed.
- **One art style: Spooky Night.** There is no theme switcher. Do not add one.
- **Rivals must stay challenging.** Difficulty (Easy to Impossible) scales rival speed and skill, damage taken, heart spacing, HP regeneration and rewards.
- **Obstacles hurt.** A boulder deals 40 HP and a ghost deals 30. At 0 HP the racer is exhausted for 4 seconds.
- **Courtyard music cycles by itself.** There is no track picker. Every other screen has its own track. Nothing may be very slow.
- **Everything works with keyboard and mouse.**

## Modes

- **Race:** the player against three rivals.
- **Trials:** one rival, one challenge, unlocked by level.
- **Tournament:** three rounds, points decide the champion. Opens at level 2.

## Progression

XP gives levels. Levels unlock trials, the tournament, and the best broom trails. Three save slots live in the browser's local storage.
