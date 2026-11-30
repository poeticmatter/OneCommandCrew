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

The third rule: **pop numbers and words only through `OCC.popNumber(effects, { x, y, text, meaning, importance, icon })`.** `meaning` is one of `dealt` (damage you deal), `taken` (damage you take, losses), `gain` (repair, materials, energy, shield) or `info` (neutral notices), and sets the colour. `importance` is one of `faint` (routine noise like drone duels), `minor`, `normal` or `major` (big hits, system offline, perfect taps, hits on you), and sets size and opacity. The palette lives in `THEME.numbers`.

The second rule: **graphics must not recompute game rules.** If the screen needs a number the rules decide (damage preview, how many items are loaded, whether a slot is blocked, where the sweet spot is), call a query from `js/game/`. If no query exists yet, add one there, next to the rule it reads. Copying a formula into graphics means the screen goes wrong the next time the rule changes. Plain display arithmetic is fine, such as hull ÷ max hull for a bar or turning 0.42 into "42%".

## Files

| File | What it draws / does |
|---|---|
| `draw-helpers.js` | Shared Canvas2D primitives: defensive gradient wrappers, chamfered panels, hexagons, segmented bars, and glow beams. |
| `icons.js` | Custom vector icon library (`OCC.drawIcon`) for every wheel slot, weapon, enemy system, resource pod, and alert badge. |
| `theme.js` | **Start here.** Tactical Vector color palette, font, and each wheel's title, hint and slot labels, keyed by wheel id and slot id. |
| `layout.js` | Screen positions (720×1280 design space), battle-corridor coordinate projection (`OCC.projectWorldPoint`, `OCC.systemPoint`, `OCC.weaponOrigin`), plus text, bar and color helpers. |
| `render-ships.js` | Parallax starfield, nebula auras, Enemy Dreadnought (hardpoint collars, plasma charge orb, damage cracks), and Player Command Cruiser (aft ion thrusters, conduits, shield dome, cutaway bridge core). |
| `render-frame.js` | Entry point: background, ship/wheel draw order with recoil sync, screen shake, title legend, and end screens. |
| `render-hud.js` | Top enemy hull bar, hardpoint telemetry collars, bottom resource icon pods, player hull and shield bars, message screens. |
| `render-wheel.js` | Icon-first rotary wheel: holographic bezel housing, segments (from `OCC.wheelLayout`), highlight lift and glow, needle trail, detent sparks, Energy sweet-spot bands, center module. |
| `wheel-text.js` | The words and icons on the wheel: slot sub-labels (previewed damage, ammo…), badge icons, and center readout (energy, hold progress). |
| `render-battle.js` | Starfighter drones, finned missiles, EMP disruptors, crystal pickups with tractor beams, plus beams, rings, sparks, number pops, flashes and tension vignette. |
| `effects.js` | Juice state: trauma, pops, shots, beams, rings, particles, flashes, recoil, hit flashes, shield pulse, needle trail, transition springs. |
| `render-tutorial.js` | Tutorial callouts: white target ring, stylized leader line, underlined label, spotlight dim on info steps; the title/end "HOLD FOR TUTORIAL" hint. Targets are resolved here from ids in `js/app/tutorial.js`. |
| `render-stats.js` | End of run: the player statistics card (from `OCC.playerStats`), then the aftermath view (battlefield with a play-again prompt). |
| `feedback.js` | Maps each combat/nav event (`playerFire`, `enemyLaserHit`, `droneShot`…) to sounds, beams, recoil, and effects. Add new juice here. |
| `feedback-player.js` | The same, for the player's own actions (`energyCharged`, `shieldRaised`, `deployLaunched`, `upgradeTaken`…). |

## The view object

```
view.screen             'title' | 'playing' | 'over'
view.time               seconds since load (real time; use it for pulses and bobbing)
view.config             effective run config (base + upgrades): damage numbers, timings, canvas size
view.wheels[wheelId]    { id, slots[], lapSeconds, hasSweetSpots?, chargesEnergyOnIdleSection? }
view.nav                { wheelId, position 0..1, isHolding, heldSlot, isIdleSectionArmed }
view.combat             full game state (see js/game/combat.js createCombat)
  .player               { hull, ammo, materials, energy, shield (null or {pool, fullBlockSeconds}), hold }
  .enemy                { hull, isHoldingFire (tutorial), exposedId, systems{laser,missile,interceptor}{hp, chargeTimer, chargeDuration (length of the current countdown), offlineTimer, disruptedTimer} }
  .missiles / .drones / .disruptors / .pickups
  .upgrades             { meters{energy,deploy,salvage}, offers{…}, taken[] }
view.tutorial           null, or { step{kind,target,label}, stepIndex, stepCount, stepAge, skipProgress }
view.endView            on the end screen: 'stats' then 'aftermath'
view.playerStats        { isWin, elapsedSeconds, headline, rows[{ id, label, value, meaning, icon }] } (game/player-stats.js)
view.titlePressProgress 0..1 while the button is held on the title/end screen (hold = tutorial)
view.effects            graphics-owned juice state
view.displayEnemyHull / view.displayPlayerHull   eased values for the hull bars
```

Queries for previews and readouts: `OCC.energyPreview(combat, config.energy)` (laser damage + sweep count, railgun system chance, shield % after raising), `OCC.deployPreview(combat, config)` (count loaded, at limit, progress to next, release queued), `OCC.salvageBlockedReason(combat, utilityId, config)`, `OCC.holdStopReason(combat, config)`, `OCC.sweetSpotRange(config.energy)`, `OCC.shieldStatus(shield, config.energy)` (pool, current laser/missile block, full-block seconds), `OCC.pickupLifeLeft(pickup, config)`. Events carry their own verdicts too, e.g. `energySpent.isPerfect`.

Other helpers you can call from graphics, all read-only: `OCC.wheelLayout(wheel, combat, config)` + `OCC.segmentAt(layout, position)`, `OCC.isSystemOnline(system)`, `OCC.isSystemDisrupted(system)`, `OCC.shieldReduction(shield, 'laser'|'missile', config.energy)`, `OCC.laserDamageFor(energy, config.energy)`, `OCC.deployCountFor(...)`, `OCC.deployLoadFor(heldSeconds, config)`, `OCC.disruptorPosition(d)`, `OCC.upgradeById(id).text`, `OCC.dronePosition(combat, id)`, `OCC.missilePosition(missile)`, `OCC.formatNumber(n)`.

## Positions

`OCC.LAYOUT` (graphics) holds where HUD elements and the player bridge core sit. `OCC.WORLD` (in `js/game/units.js`) holds logical positions the rules use for drops and tractor pulls; `OCC.projectWorldPoint` maps those logical positions cleanly into the open space corridor between the two ships.

## Gotcha: one shared scope

The scripts are plain `<script>` tags, so every top-level `const`/`function` name is global across all files. Reusing a name in two files breaks the page. `node tests/smoke.js` loads everything the way the browser does and fails on a clash, so run it after editing.

## Checking your work

```
node --test tests/logic.test.js   # game rules
node tests/smoke.js               # every script loads together and survives ~15 minutes of random play
```
