# Starship Captain

A fast space combat game for your phone. Build a starship out of guns and supports, then win battles with quick hands and clever combinations. Cross three sectors to reach Haven.

**Play:** https://davidbarrette00.github.io/starship-captain/

## Add it to your phone

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, open the menu, then Add to Home screen.

After the first visit it works offline. The voyage is saved on that phone only.

## How it plays

- **Fire fast.** Guns charge by themselves. The sooner you tap one after it lights up, the harder it hits.
- **Block late.** Tap a lane as a shot lands. The last instant is a parry. Hold for beams, and leave green decoys alone.
- **Mix elements.** Heat, Frost, Static and Blast: any two different ones set off a reaction.
- **Build tight.** Supports work on the guns they touch. Move parts around, add compartments and level parts up.

## Working on it

Plain JavaScript, no dependencies. Content, timing windows and balance numbers are in `js/data.js`, the rules in `js/engine.js` (no DOM), drawing in `js/art.js` and `js/view.js`, and the interface in `js/main.js`. The first version, a crew survival game, is in the history at commit b8800d2.

```
npm start          # serve locally
npm test           # rules and full simulated voyages
npm run balance    # how slow, average and sharp hands fare on each ship and difficulty
npm run build      # run after every change: stamps sw.js so phones pick up the update
```

Font: Gabarito, under the SIL Open Font License (see `fonts/`).
