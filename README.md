# Starship Captain

A crew survival game for your phone. Design a ship room by room, choose the people who live in it, keep them fed, sane and alive, and fight your way through three gates to Haven.

**Play:** https://davidbarrette00.github.io/starship-captain/

## Add it to your phone

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, open the menu, then Add to Home screen.

After the first visit it works offline. The voyage is saved on that phone only.

## How it plays

- The crew acts on its own: people eat, sleep, work, make friends, fall out, get hurt and sometimes snap. Tap a person, then a room, to give an order. **Jobs** sets what each person does first.
- Fifteen kinds of room, each with three levels, on a reactor with limited power. Rooms can be moved and the hull can grow.
- In a fight, tap an enemy room to aim. Guns fire by themselves; **Volley**, **Brace** and **Vent** are yours to time.
- Wounds bleed until someone treats them. The dead stay dead.

## Working on it

Plain JavaScript, no dependencies. Content and balance numbers are in `js/data.js`, encounters in `js/events.js`, the simulation in `js/engine.js` (no DOM), drawing in `js/art.js` and `js/view.js`, and the interface in `js/main.js`.

```
npm start          # serve locally
npm test           # rules, every event, full simulated voyages
npm run balance    # how a simple bot captain fares on each ship and difficulty
npm run build      # run after every change: stamps sw.js so phones pick up the update
```

Font: Gabarito, under the SIL Open Font License (see `fonts/`).
