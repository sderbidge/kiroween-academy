# Project structure

```
src/
  main.ts            Phaser game config and scene list
  save.ts            3 save slots, player data, buying and equipping
  modes.ts           Race, Trials and Tournament setup, rival stats, difficulties, KOIN_SCALE
  theme.ts           the one Spooky Night palette
  tiles.ts           tileset art and the courtyard map
  wizard.ts          character sprite (wizard or witch, skin, hair, hats, robes)
  items.ts           hats and robes
  potions.ts         potion data and pixel bottles
  trails.ts          broom trail colors, effects and the particle emitter
  npcs.ts            courtyard NPCs and their dialogue
  clock.ts           day and night cycle
  music.ts           procedural music, one track per screen, race fanfares
  scenes/
    Title.ts         cover art, New Game and Load Game
    Create.ts        character creator
    Hub.ts           courtyard: walking, NPCs, doors, lights, click to walk
    Modes.ts         Race Gate menu and difficulty
    Race.ts          racing, rival AI, health, hearts, potions, results
    Shop.ts          Broom Shop (upgrades and potions)
    Boutique.ts      hats, robes and broom trails
    Mirror.ts        change hair, skin and worn clothes
    ui.ts            status panel, buttons and click helpers
```

## Scene flow

Title -> (Create) -> Hub. From the Hub, a door opens Modes, Shop, Boutique or Mirror. Modes launches Race. Race returns to the Hub when it ends.

The Hub sleeps while another scene is open and wakes when it closes. Other scenes stop themselves.
