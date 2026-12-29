# Starship Captain

Design a starship compartment by compartment, launch it, and find out whether it holds together. Cross three sectors to reach Haven.

**Play:** https://davidbarrette00.github.io/starship-captain/

## Add it to your phone

- **iPhone:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, open the menu, then Add to Home screen.

After the first visit it works offline. The voyage is saved on that phone only.

## How it plays

- **Everything is a target.** Every hit lands on a real compartment, and whatever depended on it stops too.
- **Ammo and power.** Cannons, missiles and railguns need an ammo store. Lasers, shields and engines need a power station. Both travel through compartments that touch, so a wreck can cut off half the ship. A wrecked ammo store explodes.
- **Front to back.** Most shots hit the first compartment in a column. Missiles drop in anywhere, drones come from the sides.
- **Test before launch.** Tap a compartment in the hit test to see what fails without it.
- **See it coming.** Red marks show where the enemy will shoot this turn. Knock a gun out first and its shot never comes.
- **Make them surrender.** A ship with no working guns gives up, and you keep one of its compartments. Wrecking the bridge also wins, but leaves nothing to take.
- **One shot at a time.** Aim, fire, and tap when the target flashes: fast taps hit harder on your turn and block on theirs.

## Working on it

Plain JavaScript, no dependencies. Content, timing windows and balance numbers are in `js/data.js`, the rules in `js/engine.js` (no DOM), drawing in `js/art.js` and `js/view.js`, and the interface in `js/main.js`. The pictures in `img/` (one plain colour and one bold shape per compartment) are rendered with Blender from the scripts in `tools/art` (`pip install bpy shapely pillow numpy`; run `fx.py`, `dock.py`, `hull.py`, `space.py` and `rooms.py` into one folder, then `pack.py`). Earlier versions are in the history: a crew survival game (b8800d2) and real-time reaction battles (3ccc2b2).

```
npm start          # serve locally
npm test           # rules and full simulated voyages
npm run balance    # how slow, average and sharp hands fare on each ship and difficulty
npm run build      # raise RELEASE in js/version.js, then run after every change: stamps sw.js so phones pick up the update
```

Font: Gabarito, under the SIL Open Font License (see `fonts/`).
