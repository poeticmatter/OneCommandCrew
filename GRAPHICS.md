# Graphics layer guide

The game is split into layers that only talk in one direction:

```
js/game/      rules and state            (no drawing, no colors, no sound)
js/audio/     synthesized sound effects
js/graphics/  everything you see         (reads game state, never changes it)
js/app/       loop, input, run-log panel (owns state, calls the other layers)
```

Every frame, `js/app/main.js` builds a read-only **view** and calls `OCC.renderFrame(ctx, view)`. That function is the single entry point into graphics. Nothing else draws.

You can rewrite anything in `js/graphics/` without touching game rules. The one rule: **graphics must not modify `view.combat`, `view.nav` or `view.config`.** Change only graphics-owned state (`view.effects`, and the display-hull targets in feedback.js).

## Files

| File | What it draws / does |
|---|---|
| `theme.js` | **Start here.** Every color, the font, and each wheel's title, hint and slot labels, keyed by wheel id and slot id. |
| `layout.js` | Screen positions (720×1280 design space), plus text, bar and color helpers. |
| `render-frame.js` | Entry point: background, draw order, screen shake, slow-motion tint, title and end screens. |
| `render-hud.js` | Enemy panel (hull and the three system rows), player panel (materials, ammo, hull, shield bars), message screens. |
| `render-wheel.js` | Wheel shapes: segments (from `OCC.wheelLayout`, which includes the narrow upgrade slot when present), highlight lift and glow, needle, Energy sweet-spot bands, center circle. |
| `wheel-text.js` | The words on the wheel: slot sub-labels (previewed damage, ammo…) and the center readout (energy, hold progress). |
| `render-battle.js` | Missiles, drones, disruptors, material pickups, plus shots, particles, number pops, flashes and the red tension vignette. |
| `effects.js` | Juice state: shake trauma, pops, shots, particles, flashes, punch timers. |
| `feedback.js` | Maps each game event (`playerFire`, `enemyLaserHit`, `droneShot`…) to sounds and effects. Add new juice here. |
| `feedback-player.js` | The same, for the player's own actions (`energyCharged`, `shieldRaised`, `deployLaunched`, `upgradeTaken`…). |

## The view object

```
view.screen             'title' | 'playing' | 'over'
view.time               seconds since load (real time; use it for pulses and bobbing)
view.config             effective run config (base + upgrades): damage numbers, timings, canvas size
view.wheels[wheelId]    { id, slots[], lapSeconds, hasSweetSpots?, chargesEnergyOnIdleSection? }
view.nav                { wheelId, position 0..1, isHolding, heldSlot, isIdleSectionArmed }
view.combat             full game state (see js/game/combat.js createCombat)
  .player               { hull, ammo, materials, energy, shield (null or {laserReduction, missileReduction, remaining, durationSeconds}), hold }
  .enemy                { hull, exposedId, systems{laser,missile,interceptor}{hp, chargeTimer, offlineTimer, disruptedTimer} }
  .missiles / .drones / .disruptors / .pickups
  .upgrades             { meters{energy,deploy,salvage}, offers{…}, taken[] }
view.effects            graphics-owned juice state
view.displayEnemyHull / view.displayPlayerHull   eased values for the hull bars
```

Helpers you can call from graphics, all read-only: `OCC.wheelLayout(wheel, combat, config)` + `OCC.segmentAt(layout, position)`, `OCC.isSystemOnline(system)`, `OCC.isSystemDisrupted(system)`, `OCC.shieldReduction(shield, 'laser'|'missile')`, `OCC.laserDamageFor(energy, config.energy)`, `OCC.deployCountFor(...)`, `OCC.disruptorPosition(d)`, `OCC.upgradeById(id).text`, `OCC.dronePosition(combat, id)`, `OCC.missilePosition(missile)`, `OCC.formatNumber(n)`.

## Positions

`OCC.LAYOUT` (graphics) holds where HUD elements sit. `OCC.WORLD` (in `js/game/units.js`) holds positions the rules also use: the player ship, drone rows, the enemy hull edge, and missile lanes, used for material drops and the tractor beam. If you move the ship or drone rows, change `OCC.WORLD`, so pickups still fly to the right place.

## Gotcha: one shared scope

The scripts are plain `<script>` tags, so every top-level `const`/`function` name is global across all files. Reusing a name in two files breaks the page. `node tests/smoke.js` loads everything the way the browser does and fails on a clash, so run it after editing.

## Checking your work

```
node --test tests/logic.test.js   # game rules
node tests/smoke.js               # every script loads together and survives ~15 minutes of random play
```
