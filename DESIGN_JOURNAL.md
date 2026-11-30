# One Command Crew — Design Journal

Slapjam #3, theme "One Button". Proof-of-human-effort log.

**Attribution key**
- **HUMAN** — Starlight's idea (including answers to clarifying questions).
- **HUMAN-CHOSE** — Claude proposed options independently; Starlight picked one.
- **HUMAN-MODIFIED** — Claude proposed; Starlight meaningfully changed it.
- **CLAUDE** — Claude decided without Starlight's input (flagged for review).
- **GEMINI** — Gemini (Starlight's separate AI in Antigravity) built it from Starlight's brief, without per-decision input; Starlight reviewed and chose among its results.

**Tags:** [DESIGN] = rules, mechanics, content, numbers, theme. [DEV] = UI, graphics, sound, feel, code, build.

"Claude" in the pre-build section means Starlight's design assistant (a separate Claude session). From the build onward, "Claude" means the developer session.

---

## Pre-build history (Starlight + design assistant)

Exact times for these were not recorded; they happened before the build started on 2026-11-29.

### Pre-build — [DESIGN] — Core concept: nested wheels
- **Decision:** Nested wheels. A highlight steps through options; tap to select. Selecting a sub-wheel enters it.
- **By:** HUMAN
- **Notes:**

### Pre-build — [DESIGN] — Thinking fast, not reflexes
- **Decision:** Not a timing/reflex game. A stepping highlight, not a spinning wheel; the challenge is thinking fast.
- **By:** HUMAN
- **Notes:**

### Pre-build — [DESIGN] — Pressure from timed enemy attacks
- **Decision:** Pressure comes from enemy attacks on a timer. Options later on the wheel are stronger, so waiting costs time but buys power.
- **By:** HUMAN
- **Notes:** Replaced Starlight's earlier idea of taking damage when the highlight reaches the end of the wheel.

### Pre-build — [DESIGN] — Telegraphed attacks
- **Decision:** The enemy telegraphs each attack with a countdown.
- **By:** HUMAN
- **Notes:**

### Pre-build — [DESIGN] — Space-fight theme
- **Decision:** Combat theme, space fight.
- **By:** HUMAN
- **Notes:** Chosen because ships are easy to generate procedurally and don't need animation.

### Pre-build — [DESIGN] — Highlight resumes where it stopped
- **Decision:** The highlight resumes where it last stopped.
- **By:** HUMAN-CHOSE
- **Options considered:** reset to start / **resume where it stopped (chosen)**
- **Notes:** The design assistant raised the options.

### Pre-build — [DESIGN] — Exiting a sub-wheel
- **Decision:** A "back" slot on each sub-wheel. Also test Starlight's alternative: auto-back when the highlight reaches the back spot. Test both.
- **By:** HUMAN-MODIFIED
- **Options considered:** double-tap (Starlight's original; assistant flagged input lag) / hold-to-exit (assistant) / **back slot (assistant; chosen)** / **auto-back when highlight reaches the back spot (Starlight's addition; to be tested alongside)**
- **Notes:**

### Pre-build — [DESIGN] — Future features (not in first prototype)
- **Decision:** Upgrades change wheel order; loot drops mid-fight and must be collected with a tractor beam; upgrading is its own wheel used during windows in the fight.
- **By:** HUMAN
- **Notes:** Deferred past the first prototype.

### Pre-build — [DESIGN] — One continuous fight
- **Decision:** One continuous fight against a huge ship that you chew through (not a string of ships).
- **By:** HUMAN
- **Notes:**

### Pre-build — [DESIGN] — Length: 5 minutes
- **Decision:** A run lasts about 5 minutes.
- **By:** HUMAN-MODIFIED
- **Options considered:** ~15 minutes (Starlight's original) → assistant flagged that jam judges won't play that long → **5 minutes (Starlight's choice)**
- **Notes:**

### Pre-build — [DESIGN] — Name: One Command Crew
- **Decision:** Title "One Command Crew".
- **By:** HUMAN-MODIFIED
- **Options considered:** "One Command" (assistant) → Starlight said it needed an alliterative word and came up with "Crew".
- **Notes:**

### Pre-build — [DESIGN] — First prototype spec
- **Decision:** Colored wheels: one main wheel leading to 4 sub-wheels. 3 sub-wheels are damage types, 1 is defense. Enemy has 3 attack types and 3 defense types. Defenses reduce damage, never nullify it. Big numbers. No enemy art: text telegraphs the incoming attack plus a visible countdown.
- **By:** HUMAN
- **Notes:**

### Pre-build — [DEV] — Feel over graphics
- **Decision:** Don't invest in graphics. Invest in feel: highlight step ticks, satisfying selection response, hit feedback, number pops, screen shake, sound, tension as the countdown runs low.
- **By:** HUMAN
- **Notes:**

### Pre-build — [DEV] — Platform and input
- **Decision:** Mobile portrait browser game (720×1280), HTML5 for itch.io. Strict one-button: tap anywhere. Space/click on desktop. No swipes, zones, or double-tap.
- **By:** HUMAN
- **Notes:** Jam constraint plus Starlight's interpretation.

---

## Build log

### 2026-11-29 10:05 — [DESIGN] — Enemy defense: one active, rotates
- **Decision:** The enemy shows one active defense at a time; it resists one of the player's damage types. It rotates.
- **By:** HUMAN-CHOSE
- **Options considered:** **one active defense that rotates (chosen)** / fixed resistances per enemy part / rock-paper-scissors (strong vs one, weak vs another)
- **Notes:**

### 2026-11-29 10:05 — [DESIGN] — Player defense must match the attack type
- **Decision:** The defense sub-wheel has one defense per enemy attack type. A matching defense reduces the hit a lot; a mismatched one does little.
- **By:** HUMAN-CHOSE
- **Options considered:** **match the attack (chosen)** / generic defense by strength only / match + multiple strengths per type
- **Notes:**

### 2026-11-29 10:05 — [DESIGN] — Damage sub-wheel: 4 power levels + back
- **Decision:** Each damage sub-wheel is the same weapon at 4 escalating strengths, then the back slot.
- **By:** HUMAN-CHOSE
- **Options considered:** **4 power levels + back (chosen)** / 3 power levels + back / mixed power + utility slot
- **Notes:**

### 2026-11-29 10:08 — [DESIGN] — Defense duration: fixed time
- **Decision:** A raised defense lasts a fixed duration, then drops.
- **By:** HUMAN-CHOSE
- **Options considered:** until next hit / **fixed duration (chosen)** / until replaced
- **Notes:**

### 2026-11-29 10:08 — [DESIGN] — Enemy defense swaps on its own timer
- **Decision:** The enemy's active defense swaps on its own visible timer, independent of attacks.
- **By:** HUMAN-CHOSE
- **Options considered:** after each attack / **own timer (chosen)** / reactively vs the player's most-used weapon
- **Notes:**

### 2026-11-29 10:08 — [DESIGN] — Run ends: kill it or die
- **Decision:** No clock. Huge enemy HP tuned so a good run kills it in ~5 minutes; you lose at 0 HP.
- **By:** HUMAN-CHOSE
- **Options considered:** **kill it or die (chosen)** / 5-minute clock + damage score / kill it, time is the score
- **Notes:**

### 2026-11-29 10:12 — [DESIGN] — Return to main wheel after every action
- **Decision:** After selecting an option on a sub-wheel (fire or defend), the highlight returns to the main wheel. (Supersedes the earlier pick of "stay in sub-wheel".)
- **By:** HUMAN
- **Options considered:** Claude had first offered "back to main" / "stay in sub-wheel"; Starlight picked "stay". Claude then flagged that "stay" lets you fire slots 1+2+3+4 in one pass, and offered: fire resets to slot 1 / weapon reload timer / keep it. Starlight rejected those and chose return-to-main as her own fix.
- **Notes:**

### 2026-11-29 10:15 — [DESIGN] — Sub-wheels always start at slot 1
- **Decision:** "Resume where it stopped" applies only to the main wheel. Every sub-wheel entry starts at slot 1, so strength always costs waiting.
- **By:** HUMAN-CHOSE
- **Options considered:** **sub-wheels start at 1 (chosen)** / resume one step past where you stopped / resume exactly (allows fast double-tap max shots)
- **Notes:** Claude flagged the exploit: fire slot 4, return, re-enter on slot 4 instantly.

### 2026-11-29 10:15 — [DESIGN] — Defense wheel: 3 types, ramping
- **Decision:** Defense sub-wheel has one slot per enemy attack type (+ back), and later slots are stronger, so slot order matters.
- **By:** HUMAN-CHOSE
- **Options considered:** 3 types + back, equal strength / **3 types, ramping (chosen)**
- **Notes:** How it ramps (longer duration) was decided by Claude — see the CLAUDE placeholder entry below.

### 2026-11-29 10:38 — [DESIGN] — Placeholder numbers and content (FOR REVIEW)
- **Decision:** All placeholder values, in `js/config.js`:
  - Highlight step: 0.55 s. Highlight holds 0.2 s after a selection.
  - Player hull 60,000. Enemy hull 2,400,000.
  - Weapon damage per slot: 10,000 / 22,000 / 38,000 / 60,000 (same for all three weapons). Grows faster than linear so waiting pays.
  - Enemy resist: −70% to the resisted weapon. Enemy defense swaps every 12 s, always to a different type at random.
  - Enemy attack: 8 s countdown, 1.2 s gap before the next telegraph, base 9,000 damage, +4% per attack. Attack type is uniformly random.
  - Player defense: matching −75%, mismatched −20%. Durations ramp 5 s / 7 s / 9 s by slot. Raising a defense replaces the current one.
  - Back-slot mode: highlight wraps from back to slot 1 if you don't tap back.
  - Names: weapons LASER / MISSILE / ION; enemy defenses REFLECTOR / FLAK SCREEN / GROUNDING; enemy attacks BEAM / TORPEDO / DRONE SWARM; player defenses DEFLECTOR / INTERCEPT / SCRAMBLER; enemy DREADNOUGHT; defense wheel "SHIELDS"; main wheel "COMMAND".
  - Defense ramp = longer duration (not more reduction).
- **By:** CLAUDE
- **Notes:** Numbers from rough arithmetic only (no bot sim). Waiting for Starlight's playtest.

### 2026-11-29 10:38 — [DEV] — First playable loop
- **Decision:** Plain HTML5 canvas + vanilla JS, no build step (works from file:// and on itch.io). 720×1280 letterboxed. Space/click/tap anywhere = the one input. Back mode switchable via URL `?back=auto` / `?back=slot` (default slot) so both can be tested.
- **By:** CLAUDE
- **Notes:** Logic is in pure functions with node tests (`node --test tests/logic.test.js`).

### 2026-11-29 10:38 — [DEV] — UI readability choices (FOR REVIEW)
- **Decision:** Wheel slots show effective damage (already reduced if the enemy resists that weapon), and the main wheel tags the resisted weapon "RESISTED". The telegraph names the counter defense ("counter: INTERCEPT"). Defense slots are colored by the attack they counter. A progress ring in the wheel center shows time until the next step.
- **By:** CLAUDE
- **Notes:** These lower the reading load, which affects difficulty — Starlight may want some of them removed so the player must think more.

### 2026-11-29 10:38 — [DEV] — Feel pass 1
- **Decision:** Step tick whose pitch rises along the wheel (higher when tense); selection pop + slot/wheel punch; weapon shots that travel then hit, with particle burst, shake and number pop scaled by power; resisted hits are grey and dull; incoming hit streak with big red flash/shake, or a teal "BLOCKED" pop; countdown beeps every second, louder and red-pulsing in the last 3 s, with a red vignette; HP bars ease down; synthesized WebAudio sound (no assets).
- **By:** CLAUDE
- **Notes:** Implements Starlight's feel list (HUMAN spec); the specific treatments are Claude's.

### 2026-11-29 10:52 — [DEV] — End-of-run log with summary stats
- **Decision:** After each run, show a full copy-pasteable log with summary statistics, including damage prevented by the player's shields and damage the enemy prevented with its defenses.
- **By:** HUMAN
- **Notes:** Starlight's request (playtest tool).

### 2026-11-29 10:52 — [DEV] — Run log contents and presentation (FOR REVIEW)
- **Decision:** Log panel (text box + COPY LOG button) over the lower half of the end screen; also printed to the browser console. Tapping the panel doesn't restart; tapping above it does. Stats: result, time, hull left, settings used; offense (damage dealt, shots, resisted shots, enemy-prevented damage, average per shot, shots per power slot, per-weapon totals); defense (incoming raw, taken, prevented by shields split into matched / wrong / no shield, shields raised per type, expired unused, replaced early); tempo (actions per minute, average time in a sub-wheel before acting, tapped vs auto backs, DPS). Full timestamped event log (wheel entries, backs, fires, shields, telegraphs, hits, enemy defense swaps).
- **By:** CLAUDE
- **Notes:** The panel uses a real button, which breaks the one-button rule on the end screen. Fine as a playtest tool; decide whether it stays in the jam build.

### 2026-11-29 10:55 — [DESIGN] — Playtest 1 feedback
- **Decision:** Base speed (0.55 s/step) was too fast at first, but Starlight improved quickly over a couple of plays, which was super fun. Keep that learning curve.
- **By:** HUMAN
- **Notes:** First human playtest.

### 2026-11-29 10:55 — [DESIGN] — Per-wheel speed; speed upgrades
- **Decision:** Each wheel has its own speed; some wheels are fast by default, others slow. Upgrades can make a wheel faster or slower. Faster is beneficial if you can manage it (more done in less time). Speed upgrades are not reversible.
- **By:** HUMAN
- **Notes:** Upgrades come later; for now, slow the starting speed so a first-time player survives the opening, and make per-wheel speed configurable.

### 2026-11-29 10:55 — [DESIGN] — Starting speed 0.9 s per step
- **Decision:** Baseline step time 0.9 s (was 0.55 s).
- **By:** HUMAN-CHOSE
- **Options considered:** 0.75 s / **0.9 s (chosen)** / 1.1 s
- **Notes:**

### 2026-11-29 10:55 — [DESIGN] — All wheels start at equal speed for now
- **Decision:** At launch every wheel (main, three weapons, shields) steps at 0.9 s. Per-wheel values exist in config for upgrades to change later.
- **By:** HUMAN-CHOSE
- **Options considered:** main fast, subs slow / main slow, subs fast / each weapon differs / **all equal for now (chosen)**
- **Notes:**

### 2026-11-29 10:55 — [DESIGN] — Fast/slow spread: small (±15%)
- **Decision:** When wheels do start at different speeds, the gap between fast and slow is small, about ±15% around the base (e.g. 0.75 s vs 1.0 s around 0.9 s).
- **By:** HUMAN-CHOSE
- **Options considered:** **small ±15% (chosen)** / large ±30%
- **Notes:** Not applied yet, since all wheels start equal.

### 2026-11-29 10:55 — [DEV] — Per-wheel step speed in config
- **Decision:** `config.wheel.stepSecondsByWheel` holds one value per wheel; each wheel steps at its own speed, the center progress ring follows it, and the run log prints all five values.
- **By:** CLAUDE
- **Notes:** Implementation of the HUMAN decision above.

---

## Iteration 2 — the real design

"Assistant" below = Starlight's separate design-assistant session. "Claude" = this developer session.

### 2026-11-29 14:41 — [DESIGN] — Playtest notes after prototype 1
- **Decision:** It's fun as is. Starlight improved quickly after a couple of plays, which was great. The base speed was too fast at first. The attack/defense matching was only a feel test; the real design needs real play decisions, not matching.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 14:41 — [DEV] — Keep the visuals and feel; no enemy art
- **Decision:** The visuals are good: tune them, don't replace them. No enemy art is fine and doesn't hurt the feel. Keep the existing feel work (ticks, pops, shake, sound, countdown tension) and build on it. Keep the run-log export (very useful for analysis).
- **By:** HUMAN
- **Notes:**

### 2026-11-29 14:41 — [DESIGN] — Continuous dial on every wheel
- **Decision:** Movement is the same on every wheel so it isn't confusing: a constant, continuous dial moving around the circle, no longer jumping slot to slot.
- **By:** HUMAN
- **Notes:** Answering the assistant's question about whether only Weapons should move continuously.

### 2026-11-29 14:41 — [DESIGN] — Every action returns to main; back slot removed
- **Decision:** Every action returns to the main wheel. The back slot is mostly pointless, so remove it, except possibly in Upgrades.
- **By:** HUMAN
- **Notes:** Supersedes the back-slot / auto-back test from the prototype.

### 2026-11-29 14:41 — [DESIGN] — Later slots have bigger effects
- **Decision:** On every wheel, later slots have bigger effects.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 14:41 — [DESIGN] — Per-wheel speed, irreversible speed upgrades (restated)
- **Decision:** Each wheel has its own speed. Upgrades can make a wheel faster or slower, and can't be reversed.
- **By:** HUMAN
- **Notes:** From an earlier session (logged 2026-11-29 above).

### 2026-11-29 14:41 — [DESIGN] — Positive interactions: switching gives boosts
- **Decision:** Positive interactions, not punishments: switching between menus should give boosts instead of being forced by cooldowns.
- **By:** HUMAN
- **Options considered:** The assistant offered time-cost options: reach time only / global lockout / per-system cooldown / channel time / highlight slowdown. Starlight rejected all of them in favor of her own approach.
- **Notes:** Which switches are rewarded, and how, is still open.

### 2026-11-29 14:41 — [DESIGN] — Each sub-wheel uses the button its own way
- **Decision:** Weapons = timing, Power = patience, Utility = hold, Upgrades = slow time.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 14:41 — [DESIGN] — Main wheel
- **Decision:** Main wheel slots: Weapons · Power · Utility · Upgrades.
- **By:** HUMAN
- **Notes:** Replaces the prototype's LASER / MISSILE / ION / SHIELDS.

### 2026-11-29 14:41 — [DESIGN] — Weapons wheel (timing)
- **Decision:** Slots: Lasers · Railgun · Missiles · Interceptors.
  - Lasers fire the moment you select them (slot 1), so you can enter Weapons and fire immediately.
  - Railgun: Starlight's idea is that it can take down incoming missiles.
  - Missiles: big damage, limited ammo refilled by collecting materials, and the easiest for the enemy to intercept.
  - Interceptors: deploy and keep fighting until destroyed.
  - Timing bonus: hitting the last 5% of a weapon's slot does double damage. Upgrades can widen that window.
- **By:** HUMAN
- **Notes:** Railgun's role is unresolved: the assistant noted that in the trope, railguns are usually armor-piercing and point defense handles missiles. Starlight will decide.

### 2026-11-29 14:41 — [DESIGN] — Power wheel (patience)
- **Decision:** Slots: Shields · Weapons · Mechanics. All systems are always on; selecting one diverts power to it and boosts it until you switch to another. Shields work best against lasers and similar attacks. Weapons gets a damage boost. Mechanics boosts Utility. A mark at the start/end of the circle: every lap that passes the mark increases the boost for the system you pick — more time invested, bigger boost. There must be real reasons to switch away even after building a big boost.
- **By:** HUMAN
- **Notes:** Numbers and cap not decided yet.

### 2026-11-29 14:41 — [DESIGN] — Utility wheel (hold)
- **Decision:** Slots: Repairs · Collect · Disruption. Long press; the dial freezes on the slot while held.
  - Repairs: keeps repairing while held, possibly scaling up the longer you hold. Uses materials; without materials it still works at about 20% of the normal rate.
  - Collect: hold to tractor-beam in everything collectable on screen (materials from the fight).
  - Disruption: hold to charge, fires on release, stops the enemy from using one of its systems for a while. Target is random for now.
- **By:** HUMAN
- **Notes:** Scanning removed for now (doesn't fit).

### 2026-11-29 14:41 — [DESIGN] — Upgrades wheel (slow time)
- **Decision:** Time slows while in this menu so the player can read. Offers vary over the game, 3–4 at a time: one makes a system's numbers go up, one makes a wheel faster, one is a simple effect upgrade. Very short text, no long roguelike descriptions.
- **By:** HUMAN
- **Notes:** —

### 2026-11-29 14:41 — [DESIGN] — Slowing the fight via Upgrades is allowed
- **Decision:** Players using the Upgrades menu to slow the fight down is fine.
- **By:** HUMAN-CHOSE
- **Options considered:** treat it as an exploit to fix (raised by the assistant) / **allow it (chosen)**
- **Notes:**

### 2026-11-29 14:41 — [DESIGN] — Materials are shared
- **Decision:** Collected materials feed both missile ammo and repairs, so spending them is a real decision.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 14:41 — [DESIGN] — Open questions (to be answered by Starlight as they come up)
- **Decision:** Open: which switching is rewarded and how (assistant offered: variety chain multiplier / specific system pairs that prime each other / "fresh" bonus for neglected systems); whether firing still causes a delay now that cooldowns are out; enemy attacks (lasers and missiles implied), its systems for Disruption, and how telegraphs work now; how defense works without the shield wheel and matching; Railgun's role; all numbers (dial speeds, power boost per lap and cap, repair rate, ammo, enemy hull).
- **By:** HUMAN
- **Notes:** Enemy hull must be retuned: playtest 1 measured ~3,200 damage per second; a 5-minute fight against 2.4M would need ~8,000.

### 2026-11-29 14:41 — [DEV] — Working rules for iteration 2
- **Decision:** Propose a build order (playable core first) and confirm before building. Ask iteratively. Placeholders allowed if marked CLAUDE. No rule changes from bot sims before Starlight plays. Hard deadline Nov 30, 15:00 UTC.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 15:01 — [DEV] — Build order for iteration 2
- **Decision:** (1) playable core: continuous dial, main wheel, Weapons, Power, new enemy with lasers + missiles, defense, run log → playtest 2; (2) Utility + materials; (3) Upgrades; (4) switching rewards, hull retune, polish, itch build; (5) buffer, submit ~13:00 UTC.
- **By:** HUMAN-CHOSE
- **Options considered:** **approve as proposed (chosen)** / Utility before Power / Upgrades earlier
- **Notes:** Order proposed by Claude.

### 2026-11-29 15:01 — [DESIGN] — Defense: shields + shoot-down
- **Decision:** Enemy lasers charge on a visible countdown, then hit; reduced by your always-on shields (more if Power is on Shields). Enemy missiles fly down the screen and can be shot down before impact; shields barely help against them.
- **By:** HUMAN-CHOSE
- **Options considered:** **shields + shoot-down (chosen)** / shields cover all, shoot-down is a bonus / shoot-down only
- **Notes:** This also answers "how telegraphs work now".

### 2026-11-29 15:01 — [DESIGN] — Railgun is armor-piercing → hits systems
- **Decision:** Railgun picked as the armor-piercing role, then defined by Starlight: Railgun deals 75% to enemy systems and 25% to hull. Lasers deal 100% to hull.
- **By:** HUMAN-MODIFIED
- **Options considered:** shoots down missiles (Starlight's earlier idea) / **armor-piercing (chosen, then redefined as the systems split)** / both
- **Notes:**

### 2026-11-29 15:01 — [DESIGN] — Interceptors and missiles
- **Decision:** Interceptors: each shot has a 50% chance to target enemy missiles (if any) and 50% to target enemy interceptors (if any); if the chosen target doesn't exist, it hits the hull. Missiles damage hull AND systems, but can be intercepted.
- **By:** HUMAN
- **Notes:** Starlight's own rule. The "per-shot coin flip" reading was confirmed by HUMAN-CHOSE: options were **per-shot coin flip (chosen)** / split each shot's damage in half.

### 2026-11-29 15:01 — [DESIGN] — No delay after firing
- **Decision:** After firing you're back on the main wheel instantly; the only cost is dial travel time.
- **By:** HUMAN-CHOSE
- **Options considered:** **no delay (chosen)** / short recoil freeze for weight
- **Notes:**

### 2026-11-29 15:01 — [DESIGN] — Power boosts add up, and old boosts fade
- **Decision:** Re-selecting the same Power system adds the new laps onto its current boost (up to a cap). When you switch the boost to another system, the old one fades over time instead of vanishing.
- **By:** HUMAN-CHOSE
- **Options considered:** re-pick: replaces / keeps the higher / **adds up (chosen)**. Old boost: lost immediately / **fades over time (chosen)**.
- **Notes:**

### 2026-11-29 15:01 — [DESIGN] — Enemy systems: one per ability, self-repairing
- **Decision:** The enemy has one system per ability, each with its own HP. Damaged = weaker; destroyed = offline until it self-repairs. Disruption will later target these.
- **By:** HUMAN-CHOSE
- **Options considered:** **one per ability, self-repair (chosen)** / single pooled systems bar / per-ability, no repair
- **Notes:** Because interception is done by enemy interceptors (below), the systems are Laser Battery, Missile Bay and Interceptor Bay; the "Point Defense" example from the option text is not used (CLAUDE reading — confirm).

### 2026-11-29 15:01 — [DESIGN] — Your missiles are intercepted by enemy interceptors
- **Decision:** The enemy deploys its own interceptor drones; they shoot down your missiles, and your interceptors can kill them.
- **By:** HUMAN-CHOSE
- **Options considered:** **enemy interceptors (chosen)** / point-defense system / both
- **Notes:**

### 2026-11-29 15:01 — [DESIGN] — System damage goes to the exposed system
- **Decision:** The enemy shows one "exposed" system that rotates on a timer; Railgun and Missile system damage goes there. Gives a reason to time Railgun shots.
- **By:** HUMAN-CHOSE
- **Options considered:** random system / spread evenly / **exposed system (chosen)**
- **Notes:**

### 2026-11-29 15:09 — [DESIGN] — Phase 1 placeholder rules (FOR REVIEW)
- **Decision:** Rules Claude filled in to make phase 1 playable:
  - Enemy systems are Laser Battery, Missile Bay, Interceptor Bay (no Point Defense). Each acts on its own charge timer. A damaged system works at 40% + 60% × its HP fraction (laser damage and missile salvo size scale; interceptor bay unaffected until destroyed). Destroyed → offline 15 s, then reboots at 40% HP.
  - System damage overflow (and system damage while the exposed system is offline) spills onto the hull. Exposed system rotates every 10 s to a random different live system, and immediately if the exposed one goes offline.
  - Missiles: 50% hull / 50% exposed system. Enemy missiles do 0 system damage to you (you have no systems yet).
  - Enemy drones use the same per-shot coin flip as yours (your missiles / your drones / else your hull). One drone shot kills one missile or one drone. Enemy lasers don't destroy your drones.
  - Shields count enemy drone fire as "lasers and similar".
  - Power: levels gained = 1 + laps passed since entering Power. Cap 10. Fade: −1 level every 1.5 s once another system is boosted. Shields: 30% laser reduction +6%/level (max 90%); 10% missile reduction +2%/level. Weapons: +10% damage per level. Mechanics builds levels but has no effect until Utility exists.
  - "Later slots bigger effects" on Power is not applied (each system's boost has its own meaning) — needs Starlight's call.
  - Perfect hit (last 5%) doubles damage; for Interceptors it doubles drones deployed.
  - Missiles: 8 to start, no refill until materials exist (phase 2).
- **By:** CLAUDE
- **Notes:** All need review after playtest 2.

### 2026-11-29 15:09 — [DESIGN] — Phase 1 placeholder numbers (FOR REVIEW)
- **Decision:** In `js/config.js`: lap time 3.6 s on every wheel (= 0.9 s per slot on a 4-slot wheel, same angular speed everywhere). Player hull 60,000. Lasers 12,000. Railgun 40,000 (75% systems). Missile 50,000, 1.6 s flight. Interceptors: 1 per deploy, max 4, shoot every 1.0 s, 2,500 to hull. Enemy hull 1,500,000 (unretuned). Systems 120,000 HP each. Enemy laser 9,000 every 8 s; missile salvo 3 × 3,500 every 14 s, 3.5 s flight; interceptor bay 1 drone every 12 s, max 3; enemy drones shoot every 1.4 s for 700.
- **By:** CLAUDE
- **Notes:** The 5% sweet spot at 0.9 s per slot is only ~45 ms — very tight. Hull retune is phase 4.

### 2026-11-29 15:09 — [DEV] — Phase 1 build: continuous dial and new HUD
- **Decision:** Dial needle sweeps continuously; current slot lifts and glows; tick on each slot boundary (kept). Weapons slots show a white sweet-spot band at their end; "PERFECT ×2" pop + chime. Power wheel shows a lap-mark triangle at the top, a big "+N" pending boost in the center, and a chime that rises with each lap. Main wheel shows UTILITY / UPGRADES greyed "soon" (tap = dud sound). Enemy panel: hull bar + three system rows (HP bar, charge bar, timer, OFFLINE state, yellow EXPOSED frame). Laser countdown keeps the beeps, pulse and red vignette. Missiles and drones are drawn as simple shapes on the field; drone shots draw short tracer lines. Player panel: ammo/drones, hull, three Power chips with live effect (% laser shield, damage multiplier) and a ↓ fade marker. Run log rewritten with offense by weapon, perfect hits, system damage, interception both ways, shield prevention by attack type, power picks/peak/time boosted, and wait times inside each wheel.
- **By:** CLAUDE
- **Notes:** Built on the existing feel work per Starlight's instruction.

### 2026-11-29 15:28 — [DESIGN] — Sweet spot widened to 15%
- **Decision:** The perfect-hit window is the last 15% of a weapon slot (was 5%).
- **By:** HUMAN
- **Notes:** After Claude flagged that 5% at 0.9 s/slot was ~45 ms.

### 2026-11-29 15:28 — [DESIGN] — Materials drop from hits and from wrecks
- **Decision:** Hull/system hits on the enemy knock materials loose, and shot-down missiles and destroyed drones (both sides) leave salvage.
- **By:** HUMAN-CHOSE
- **Options considered:** chunks knocked off by hits / wrecks of kills / **both (chosen)** / independent drifting field
- **Notes:**

### 2026-11-29 15:28 — [DESIGN] — Materials drift away
- **Decision:** Uncollected materials float away and are lost after a while.
- **By:** HUMAN-CHOSE
- **Options considered:** **drift away (chosen)** / stay until collected
- **Notes:**

### 2026-11-29 15:28 — [DESIGN] — Build Ammo is a Utility hold action
- **Decision:** Missile ammo is built by holding a Utility slot, which spends materials; it lives next to Repair.
- **By:** HUMAN
- **Notes:** Starlight rejected Claude's options (one shared pool / auto-split on collect / ammo is materials) and gave this instead. Clarified as HUMAN-CHOSE: options were **add a slot to Utility (chosen)** / rename Utility to Mechanics / new separate Mechanics wheel.

### 2026-11-29 15:28 — [DESIGN] — Utility slot order
- **Decision:** Repair · Ammo · Collect · Disrupt.
- **By:** HUMAN-CHOSE
- **Options considered:** Collect·Repair·Ammo·Disrupt / **Repair·Ammo·Collect·Disrupt (chosen)** / Repair·Collect·Ammo·Disrupt
- **Notes:**

### 2026-11-29 15:28 — [DESIGN] — Disruption: longer charge = longer jam
- **Decision:** Any charge works; the disable duration scales with charge time, up to a cap.
- **By:** HUMAN-CHOSE
- **Options considered:** must fully charge / **longer = longer (chosen)** / threshold + bonus
- **Notes:**

### 2026-11-29 15:28 — [DESIGN] — Phase 2 placeholder rules and numbers (FOR REVIEW)
- **Decision:**
  - Utility lap 3.6 s; dial starts on Repair. Holding freezes the dial; release returns to COMMAND.
  - Repair: 2,500 hull/s, ramping ×(1 + 0.5 × seconds held) up to ×3; costs 4 materials/s; no materials → 20% rate; no cost at full hull.
  - Build Ammo: 1 missile per 1.2 s held, 8 materials each; stops if materials run out or ammo is full (12).
  - Collect: pulls every pickup on screen toward the ship (up to 900 px/s); materials only count once they reach the ship.
  - Disruption: jam = 2.5 s per second charged, max 12 s, random online target. Jammed systems pause charging but can still be damaged and exposed.
  - Mechanics power: +10% per level to all four Utility actions.
  - Drops: 1 material per 12,000 hull damage and per 8,000 system damage (fraction = chance of one more); 3 per destroyed missile; 4 per destroyed drone; your drones' hull hits also drop. Start with 10 materials.
  - Drift: pickups scatter, then drift sideways and vanish after 12 s (blinking in the last 3 s).
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 15:28 — [DEV] — Phase 2 build
- **Decision:** Utility enabled on COMMAND. Press-and-hold input (pointer/Space down = press, up = release; window blur also releases). Center of the wheel shows a live readout while holding (hull repaired, ammo + build ring, materials collected, jam seconds + charge ring). Pickups are spinning cyan squares with tractor lines while pulled. Jammed enemy systems show "JAMMED x.x" in purple; disruption fires a purple beam to the system row. HUD shows materials. Run log adds a Materials & Utility section (collected, drifted away, spent on repair/ammo, holds per action, jam seconds per system) and Utility wait time.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Phase 2 accepted
- **Decision:** Phase 2 is "good enough"; move on to phase 3 (Upgrades).
- **By:** HUMAN
- **Notes:**

### 2026-11-29 15:57 — [DEV] — Graphics layer kept separate
- **Decision:** The graphics layer must be separate so Starlight can work on it later.
- **By:** HUMAN
- **Notes:** Implementation below (CLAUDE).

### 2026-11-29 15:57 — [DEV] — Layered code structure (FOR REVIEW)
- **Decision:** js/game (rules, no visuals), js/audio, js/graphics (reads state, never changes it), js/app (loop and input). One entry point, OCC.renderFrame(ctx, view). All colors, the font, wheel titles, hints and slot labels moved to graphics/theme.js; game wheel definitions carry only ids and rules. GRAPHICS.md documents the files, the view object and the shared-scope gotcha. tests/smoke.js now loads scripts exactly as index.html does (one shared scope), so name clashes are caught.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Upgrade picks come in timed windows
- **Decision:** A pick becomes available every 30 s; unused picks stack.
- **By:** HUMAN-CHOSE
- **Options considered:** costs materials / upgrade points at hull milestones / **timed windows (chosen)** / points from knocking out systems. Interval: **every 30 s, stack (chosen)** / every 30 s, no stack / every 45 s, stack.
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Offers reroll after a pick
- **Decision:** Taking an offer replaces the whole set with a new random set.
- **By:** HUMAN-CHOSE
- **Options considered:** **reroll after pick (chosen)** / replace only the taken one / refresh on a timer
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Upgrades: 50% slow motion, back slot
- **Decision:** The fight runs at 50% speed while the Upgrades wheel is open; the wheel has a BACK slot.
- **By:** HUMAN-CHOSE
- **Options considered:** 25% + back slot / **50% + back slot (chosen)** / 25% without back
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Visiting Upgrades early speeds up the next pick
- **Decision:** You can always enter Upgrades; going in makes the next upgrade come sooner after a full sweep of the dial.
- **By:** HUMAN
- **Notes:** Starlight's own answer to Claude's "can you enter when nothing is ready?" (offered: greyed out / enter to look). How much sooner is a CLAUDE placeholder (below).

### 2026-11-29 15:57 — [DESIGN] — Effect upgrade categories
- **Decision:** The effect pool includes all four kinds: wider sweet spot, bigger/longer things, economy, defensive.
- **By:** HUMAN-CHOSE
- **Options considered:** **wider sweet spot / bigger-longer things / economy / defensive (all chosen)**
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Dial-speed offers are faster only
- **Decision:** Speed offers only ever make a wheel faster.
- **By:** HUMAN-CHOSE
- **Options considered:** **faster only (chosen)** / faster or slower
- **Notes:**

### 2026-11-29 15:57 — [DESIGN] — Phase 3 placeholder rules and numbers (FOR REVIEW)
- **Decision:**
  - Each full lap of the Upgrades dial cuts 5 s off the wait for the next pick (applies whether or not a pick is ready).
  - The Upgrades dial runs at normal speed; only the fight (and its effects) slows. The pick timer runs on fight time.
  - Wheel slots: three offers + BACK. Offer 1 = a stat upgrade, offer 2 = a dial speed upgrade, offer 3 = an effect upgrade (later slot = bigger, rule-changing).
  - Tapping an offer with no pick ready = "LOCKED", you stay in the wheel.
  - Stat pool: LASERS +25%, RAILGUN +25%, MISSILES +25%, DRONE DMG +30%, REPAIR +30%, SHIELDS +8%.
  - Speed pool: COMMAND / WEAPONS / POWER / UTILITY dial +10% faster (lap time ÷ 1.1), repeatable.
  - Effect pool: PERFECT ZONE +5% (max 40%), DRONE CAP +1, JAM CAP +4s, POWER CAP +3, AMMO CAP +4, SALVAGE +50%, AMMO COST -2 (min 2), DRIFT +5s, HULL +10% (also heals the added amount), MSL SHIELD +10%, REPAIR RAMP +50%.
  - Offers can repeat; there is no limit on stacking the same upgrade.
- **By:** CLAUDE
- **Notes:** The pool content is Claude's within Starlight's categories.

### 2026-11-29 15:57 — [DEV] — Phase 3 build
- **Decision:** UPGRADES slot on COMMAND shows "READY ×N" or the countdown. Inside: blue slow-motion tint, lap mark, center shows ready state / countdown and "lap = sooner"; locked offers are dimmed. Pops for UPGRADE READY, -5s per sweep, LOCKED, and the taken upgrade's text; chimes for ready and taken. Run log adds an Upgrades section (picks earned/taken/unused, sweeps and seconds cut, locked taps, list taken) and the average Upgrades visit time.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 18:56 — [DESIGN] — Power wheel removed; shields charge from idling
- **Decision:** Starlight doesn't like the Power module, and wants something to happen if nothing is clicked. The Power wheel is removed. COMMAND has 3 items (Weapons · Utility · Upgrades) and takes over the lap mechanism: leave the dial alone for a full lap and the shield powers up. Shields never stop all damage and have diminishing returns (the first lap is worth more than the second, and so on).
- **By:** HUMAN
- **Notes:** Supersedes the Power wheel (Shields · Weapons · Mechanics), its lap boosts, fade, and the "positive interactions" boosts that lived there.

### 2026-11-29 18:56 — [DESIGN] — Weapons and Mechanics power boosts removed
- **Decision:** The damage boost and the Utility boost go away with the Power wheel. Upgrades that touched Power were removed or reworked.
- **By:** HUMAN-CHOSE
- **Options considered:** **remove both (chosen)** / move them into Upgrades
- **Notes:**

### 2026-11-29 18:56 — [DESIGN] — An idle lap = a full untouched lap past the mark
- **Decision:** The COMMAND dial has to complete a full lap mark-to-mark with no tap. Any tap resets it, so the first mark pass after a tap only starts the lap.
- **By:** HUMAN-CHOSE
- **Options considered:** **full lap past the mark (chosen)** / any untouched 360° from wherever the dial is
- **Notes:**

### 2026-11-29 18:56 — [DESIGN] — Shields decay slowly
- **Decision:** Built-up shield drains over time, so you must idle now and then.
- **By:** HUMAN-CHOSE
- **Options considered:** **decays slowly (chosen)** / worn down by hits / drops when you act / stays all run
- **Notes:**

### 2026-11-29 18:56 — [DESIGN] — Shields stay strong vs lasers, weak vs missiles
- **Decision:** Shields still block lasers and drone fire much more than missiles; interceptors remain the answer to missiles.
- **By:** HUMAN-CHOSE
- **Options considered:** **keep the split (chosen)** / same % for everything
- **Notes:**

### 2026-11-29 18:56 — [DESIGN] — Shield numbers and upgrade rework (FOR REVIEW)
- **Decision:**
  - Each charge closes 40% of the gap to the maximum: 1 lap = 34% vs lasers, 2 = 54%, 3 = 66%, 4 = 74%… never reaching the 85% max. Missiles: same curve to a 35% max.
  - No base shield: 0 charges = 0%. The run starts with the dial on the mark, so the first lap counts.
  - Decay: one charge every 6 s, continuously.
  - Only the COMMAND dial charges shields (laps inside sub-wheels don't).
  - Upgrades: "SHIELDS +8%" → "SHIELD LAPS +25%" (+0.1 step, max 0.8); "POWER CAP +3" → "SHIELD LASTS +33%" (slower decay); "MSL SHIELD +10%" now raises the missile max (up to 70%); the POWER dial speed offer is gone.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 18:56 — [DEV] — Shield presentation
- **Decision:** COMMAND center shows current shield % and a ring that fills while an untouched lap is under way (empties on tap); lap mark on COMMAND. Idle lap = chime rising with charge, teal flash, "SHIELD 54%" pop. The power chips are replaced by two shield bars (vs laser, vs missile) with a tick at the never-reached max. Run log: Shields section (idle laps, per minute, peak %, average shield when laser/drone fire hit, unshielded hits). Smoke bot now alternates tapping and idling.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 19:28 — [DESIGN] — Shield ticks per COMMAND section, not per lap
- **Decision:** The shield ticks up between any two sections on COMMAND, not only on a full lap.
- **By:** HUMAN
- **Notes:** Supersedes "one charge per untouched lap".

### 2026-11-29 19:28 — [DESIGN] — Each section gives a full step
- **Decision:** Each untouched section gives what a whole lap gave before (shields build 3× faster).
- **By:** HUMAN-CHOSE
- **Options considered:** 1/3 of a lap's worth (same rate over time) / **full step per section (chosen)**
- **Notes:**

### 2026-11-29 19:28 — [DESIGN] — A section must be crossed whole
- **Decision:** After a tap, the first section boundary only arms it; the dial must cross a whole section untouched to tick.
- **By:** HUMAN-CHOSE
- **Options considered:** **needs a full section (chosen)** / any boundary counts
- **Notes:**

### 2026-11-29 19:28 — [DEV] — Section-tick presentation (FOR REVIEW)
- **Decision:** The lap mark is removed from COMMAND (it no longer means anything there). The center ring now fills across the current section. Hint text "wait = shield". Upgrade text renamed to "SHIELD STEP +25%".
- **By:** CLAUDE
- **Notes:** With 1.2 s per section, three idle sections (3.6 s) reach 78% vs lasers, against a 6 s decay per charge — likely much stronger than before; the decay time and step fraction are the first numbers to tune.

---

## Iteration 3 — wheel rework

### 2026-11-29 19:58 — [DESIGN] — New wheel layout
- **Decision:** COMMAND: Energy · Deploy · Salvage. Energy: Laser · Railgun · Shield. Deploy: Missile · Interceptors · Disruptor. Salvage: Collect · Ammo · Repair. Upgrades move into the 3 sub-menus; they are not full size and only show when available.
- **By:** HUMAN
- **Notes:** Replaces Weapons / Utility / Upgrades wheels and the idle-shield on COMMAND.

### 2026-11-29 19:58 — [DESIGN] — Idle COMMAND sections charge Energy
- **Decision:** The ticks that powered shields now charge energy. Using anything under Energy spends the entire stored energy. All three Energy actions get bigger with energy spent, with diminishing returns: Shield is stronger and lasts longer; Laser does more damage; Railgun gets a higher chance to hit a system. Railgun always damages the hull and has a percentage chance to also damage a system.
- **By:** HUMAN
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Button behaviour per sub-menu
- **Decision:** Energy uses the sweet-spot mechanic. Deploy uses hold-and-release: holding longer deploys more missiles / interceptors / disruptors. Salvage uses hold-and-release for now (Starlight will likely change it).
- **By:** HUMAN
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Disruptors are deployed ordnance
- **Decision:** Disruptors are ordnance that get deployed and jam a system. Enemy lasers and interceptors destroy disruptors, and disruptors diminish over time.
- **By:** HUMAN
- **Notes:** Replaces the Utility → Disrupt hold action.

### 2026-11-29 19:58 — [DESIGN] — Energy actions work at 0 energy
- **Decision:** With no stored energy, Laser / Railgun / Shield still work at a base strength; energy adds on top.
- **By:** HUMAN-CHOSE
- **Options considered:** **base effect (chosen)** / needs at least one tick
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Energy keeps until spent
- **Decision:** No decay and no cap; diminishing returns on spending are the only limit.
- **By:** HUMAN-CHOSE
- **Options considered:** **keeps until spent (chosen)** / decays slowly / capped
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — All Deploy items use ammo
- **Decision:** One shared ordnance ammo pool, built in Salvage → Ammo, used by missiles, interceptors and disruptors.
- **By:** HUMAN-CHOSE
- **Options considered:** only missiles use ammo / **all use ammo (chosen)** / missiles ammo, the rest materials
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Upgrade meters fill while a menu is NOT used
- **Decision:** Each sub-menu has an upgrade meter that fills while you don't use that menu; using it pauses the meter (progress is kept).
- **By:** HUMAN
- **Notes:** Starlight's own answer (Claude offered shared 30 s windows / per-menu timers / earned by use). Pause-vs-reset was HUMAN-CHOSE: reset to 0 / **pauses (chosen)** / drains.

### 2026-11-29 19:58 — [DESIGN] — Enemy lasers hit you and a disruptor
- **Decision:** An enemy laser shot hits you as usual AND destroys a disruptor.
- **By:** HUMAN-CHOSE
- **Options considered:** disruptor soaks the shot / **hits both (chosen)** / coin flip
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Disruptors jam a random system
- **Decision:** Each disruptor jams a random live enemy system.
- **By:** HUMAN-CHOSE
- **Options considered:** exposed system / **random system (chosen)** / spread out over unjammed systems
- **Notes:**

### 2026-11-29 19:58 — [DESIGN] — Energy perfect tap doubles energy spent
- **Decision:** A tap in the sweet spot counts as if you had stored twice the energy (so it follows the diminishing returns too).
- **By:** HUMAN-CHOSE
- **Options considered:** doubles the effect / **doubles energy spent (chosen)** / doesn't consume energy
- **Notes:**

### 2026-11-29 20:10 — [DESIGN] — Iteration 3 placeholder rules and numbers (FOR REVIEW)
- **Decision:**
  - Diminishing returns use curve(e) = 1 − (1 − step)^e.
  - Laser: 12,000 × (1 + 3 × curve), step 0.3 (1 energy ≈ 22,800; 3 ≈ 35,700; max → 48,000).
  - Railgun: always 25,000 hull; system-hit chance 25% → 95% (step 0.35); a system hit adds 50,000 to the exposed system.
  - Shield: 30% → 85% vs lasers and 3 s → 12 s (step 0.35); missiles get 40% of the laser reduction. Raising a shield replaces the current one.
  - A perfect tap at 0 energy still spends 0 (doubling nothing).
  - Deploy: 1 item, +1 per 0.5 s held, max 6 per release, 1 ammo each; interceptors also limited by free drone slots (4). Ammo starts 8, max 12.
  - Disruptors: 1.2 s flight, then latch for 10 s; a disruptor falls off if its system goes offline. Enemy drones now pick among your missiles / drones / disruptors (1/3 each, else hull). The enemy laser destroys the oldest disruptor.
  - Upgrade meters: 30 s to fill; while full, the menu shows a slot 0.45× normal width at the end of its wheel; one offer per menu, rerolled after taking. Being anywhere in a sub-menu (including holding) pauses that menu's meter.
  - Upgrade pools — Energy: LASER +25%, RAIL +25%, RAIL SYS +10%, SHIELD +2s, SHIELD +8%, PERFECT +5%, ENERGY DIAL+, COMMAND DIAL+. Deploy: MISSILE +25%, DRONE +30%, DRONE CAP +1, DISRUPT +30% (life), LOAD FASTER, AMMO CAP +4, DEPLOY DIAL+. Salvage: REPAIR +30%, RAMP +50%, SALVAGE +50%, AMMO -2 MATS, DRIFT +5s, HULL +10%, SALVAGE DIAL+.
  - Removed: Upgrades wheel, slow motion, sweep bonus, the Utility Disrupt hold, idle shield charge/decay.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 20:10 — [DEV] — Iteration 3 build
- **Decision:** Slots now have widths (OCC.wheelLayout), so the narrow upgrade slot can appear and disappear. COMMAND center shows ⚡ energy with a ring filling across the current section; COMMAND slots show "UPGRADE!" when that menu has an offer. Energy slots preview the effect at current energy (damage / system chance / shield % and seconds). Deploy hold shows ×N loading with a ring. Disruptors drawn as purple rings (pulsing in flight, shrinking as they wear out). Shield HUD bar drains with time left. Smoke test: varied tempo bot plus a coverage line listing how often each action happened.
- **By:** CLAUDE
- **Notes:**

### 2026-11-29 20:42 — [DESIGN] — Enemy drones: 2 every 30 s; player drone cap 2
- **Decision:** The enemy Interceptor Bay deploys 2 drones every 30 seconds. Player drone capacity starts at 2.
- **By:** HUMAN
- **Notes:** Enemy max active drones stays at 3 (CLAUDE, unchanged), so a second wave only adds 1 if the first two are still alive.

### 2026-11-29 20:42 — [DESIGN] — Energy sweet spot: mid-slot, saves energy on a gradient
- **Decision:** The Energy sweet spot is in the middle of the slot. A tap always gets the effect of the current energy; at the perfect middle it spends only 50%, so energy is left to use again. Approaching the middle gives a partial saving (a gradient); tapping after the sweet spot gives the regular effect (spends all).
- **By:** HUMAN
- **Notes:** Supersedes "end-of-slot sweet spot doubles energy spent".

### 2026-11-29 20:42 — [DESIGN] — Gradient rises to the middle; fractional energy
- **Decision:** The saving builds up as the dial approaches the middle (100% → 50% spent), then drops straight back to regular right after the middle. Energy may be fractional (e.g. ⚡1.5).
- **By:** HUMAN-CHOSE
- **Options considered:** symmetric zone around the middle / **rising to the middle (chosen)**. Rounding: **allow fractions (chosen)** / round in your favour / round against you.
- **Notes:**

### 2026-11-29 20:42 — [DESIGN] — Sweet-spot ramp width (FOR REVIEW)
- **Decision:** The ramp covers the 15% of the slot just before the middle (35% → 50% of the slot), spending linearly from 100% down to 50%. The PERFECT +5% upgrade widens the ramp (max 45%). Feedback: "KEPT ⚡x" pop, and "PERFECT" when within 3% of the best saving.
- **By:** CLAUDE
- **Notes:** The wheel band brightens and thickens toward the middle to show the gradient.

### 2026-11-29 22:01 — [DESIGN] — Playtest notes (run log, victory 3:23)
- **Decision:** The shield should not expire: you put it up and it only shrinks when it absorbs hits. The laser doesn't compare well to the railgun. Friendly interceptors are too strong against enemy missiles and should die more.
- **By:** HUMAN
- **Notes:** Claude's read of the log: drones did 65% of all damage (1.1M of 1.7M) with only 2 losses; they shot down all 39 enemy missiles. Shields prevented 17% of incoming damage.

### 2026-11-29 22:01 — [DESIGN] — Shield is a pool whose strength shrinks as it empties
- **Decision:** Energy buys an absorb pool. Its block % scales with how full the pool is, so it weakens hit by hit; what it blocks comes out of the pool. Never expires on time.
- **By:** HUMAN-CHOSE
- **Options considered:** pool with fixed % / **pool with shrinking % (chosen)** / strength decays per hit / hit charges
- **Notes:**

### 2026-11-29 22:01 — [DESIGN] — Re-raising adds to the pool
- **Decision:** Raising a shield while one is up tops the pool up (capped).
- **By:** HUMAN-CHOSE
- **Options considered:** **adds to the pool (chosen)** / replaces it / keeps the stronger
- **Notes:**

### 2026-11-29 22:01 — [DESIGN] — Laser sweeps the field; Railgun hull damage cut
- **Decision:** Laser still hits the hull and also destroys up to N enemy missiles/drones (missiles first), N growing with energy. Railgun's hull damage is lowered so it's about systems.
- **By:** HUMAN-CHOSE
- **Options considered:** hull specialist / **field sweeper (chosen)** / **nerf Railgun (chosen)** / hull specialist + nerf. Sweep form: **hull + sweeps N (chosen)** / sweep or hull / sweeps everything.
- **Notes:** Starlight picked options 2 + 3 together.

### 2026-11-29 22:01 — [DESIGN] — Friendly drones die to missile blasts and to enemy lasers (shield-dependent)
- **Decision:** Shooting down a missile has a chance to destroy the drone too. Each enemy laser shot can also kill a drone, with a chance based on your shields: the higher your shield, the less likely.
- **By:** HUMAN-MODIFIED
- **Options considered:** limited shots / **kills cost them (chosen)** / **enemy lasers kill one (chosen, modified)** / wear out over time
- **Notes:** Starlight combined 2 + 3 and added the shield-based chance.

### 2026-11-29 22:01 — [DESIGN] — Numbers for this change (FOR REVIEW)
- **Decision:**
  - Shield pool added: 8,000 at 0 energy → up to 30,000 (step 0.35); capacity 30,000; blocks 75% of lasers × (pool / capacity), missiles at 40% of that; a pool under 300 collapses.
  - Laser sweep: 1 target + 1 per 2 energy. Swept missiles/drones drop materials like other wrecks.
  - Railgun hull damage 25,000 → 8,000 (system damage unchanged at 50,000).
  - Drone blast death: 50% per missile shot down. Enemy laser kills one of your drones with chance (1 − current laser shield %); with no shield, every laser shot kills one.
  - Upgrades reworked: SHIELD +2s → SHIELD POOL +25% (pool and capacity); SHIELD +8% → SHIELD +10% (full-pool strength, max 90%).
- **By:** CLAUDE
- **Notes:** Also fixed two run-log display bugs (raw fractional energy; "1:60.0" clock).

### 2026-11-29 22:12 — [DEV] — Hold wheels auto-release when they run out
- **Decision:** In the press-and-hold wheels, running out of ammo/materials automatically releases and pops you out.
- **By:** HUMAN
- **Notes:** UX tuning.

### 2026-11-29 22:12 — [DESIGN] — Repair needs materials
- **Decision:** Repair no longer works without materials (the 20%-without-materials rule is removed); running dry auto-releases.
- **By:** HUMAN-CHOSE
- **Options considered:** release, keep the 20% rule on re-hold / keep going at 20% / **release and drop the 20% (chosen)**
- **Notes:**

### 2026-11-29 22:12 — [DEV] — Other auto-release cases
- **Decision:** Holds also auto-release on: ammo full (Salvage → Ammo), hull full (Repair), drone slots full (Deploy → Interceptors), and the per-release Deploy max loaded.
- **By:** HUMAN-CHOSE
- **Options considered:** **ammo full / hull full / drone slots full / deploy max reached (all chosen)**
- **Notes:** Deploy releases (and launches) the moment the last possible item is loaded. A Deploy hold with 0 ammo releases immediately ("NO AMMO"). The reason pops in the wheel center and is logged (CLAUDE presentation).

### 2026-11-29 22:30 — [DEV] — Graphics redesign brief to Gemini
- **Decision:** Starlight asked a separate AI (Gemini, in Antigravity) to build graphic designs in a clone (C:\Code\OneCommandCrewUI), with this prompt: "Build 3 possible graphic designs for the game. The current design is working, but it is not attractive, and it doesn't fully convey the theme. 1 where it keeps the more command panel style without showing actual ships. 2 where you can see an enemy ship and player ship with the command module inside. Feel free to use vector or rasterized images where appropriate. In everything you should use iconography as much as possible. And add lots of juice. Also, add changes to the logs as instructed in claude.md".
- **By:** HUMAN
- **Notes:** Time approximate (the brief predates Gemini's first entry). The prompt describes two of the three designs; the third was Gemini's.

### 2026-11-29 22:35 — [DEV] — Three switchable graphic designs
- **Decision:** Gemini built three live-switchable designs: (1) `console` "Bridge Console" — naval CIC command-panel style with no external ships (console plates, riveted bezels, oscilloscope weapon-threat bays, polar radar scope, backlit icon resource pods); (2) `vector` "Tactical Vector" — enemy dreadnought on top and player command cruiser below in layered geometric vector art, with the Command Wheel inside the cruiser's cutaway bridge core (conduits, aft thrusters, curved shield dome, floating hardpoint collars); (3) `painted` "Ironclad Armada" — hand-painted raster ships and nebula backdrop with live Canvas2D thrusters, plasma shield dome and charge orbs.
- **By:** GEMINI
- **Notes:** Designs 1 and 2 follow Starlight's brief; design 3 is Gemini's own addition. Originally logged by Gemini as HUMAN; corrected by Claude during PR review (the request was Starlight's, the designs are Gemini's).

### 2026-11-29 22:35 — [DEV] — Iconography, juice and ship-view layout
- **Decision:**
  - `js/graphics/icons.js`: 22 Canvas2D vector icons across wheel slots, center readouts, resource pods, hardpoint collars, damage pops and the title legend.
  - `js/graphics/draw-helpers.js`: defensive gradient wrappers, segmented bars, chamfered panels, glow beams.
  - Juice in `effects.js`, `feedback.js`, `feedback-player.js`: multi-layer laser/railgun/sweep beams, shock rings, spark streaks, ship hit flashes and recoil, shield ripples, wheel transition springs, needle trails, slot detent sparks.
  - `OCC.projectWorldPoint` / `OCC.systemPoint` / `OCC.weaponOrigin` in `layout.js` map the unchanged `OCC.WORLD` positions into the battle corridor between the two ships; no game rules (`js/game/`) changed.
- **By:** GEMINI
- **Notes:** Originally logged by Gemini as CLAUDE; corrected during review — this work is Gemini's, not the developer Claude session's. Gemini reported 42/42 tests and a passing smoke run.

### 2026-11-29 22:49 — [DESIGN] — First Deploy item takes time too; early release is held
- **Decision:** The first Deploy item takes time to load like the rest. To prevent unwanted early release, a click holds until the first item is released, if there is ammo to deploy.
- **By:** HUMAN
- **Notes:** Starlight correctly suspected the first item launched instantly (it did: 1 + one per 0.5 s).

### 2026-11-29 22:49 — [DEV] — Deploy loading details (FOR REVIEW)
- **Decision:** Every item takes 0.5 s (config renamed secondsPerExtra → secondsPerItem), so the max of 6 now takes 3 s. Letting go early is queued only when something can launch (ammo and, for interceptors, a free slot); otherwise it releases at once with the auto-release reason. While queued, the wheel center says "launching"; before the first item it says "loading". LOAD FASTER now speeds every item, including the first.
- **By:** CLAUDE
- **Notes:** Built in parallel with the graphics work; reconciled with it at merge (see the PR review entry).

### 2026-11-30 08:30 — [DEV] — Tactical Vector design selected
- **Decision:** Design 2, Tactical Vector, becomes the game's graphics: enemy dreadnought on top, player command cruiser below with the Command Wheel inside its bridge core.
- **By:** HUMAN-CHOSE
- **Options considered:** `console` (Bridge Console, no ships) / **`vector` (Tactical Vector, chosen)** / `painted` (Ironclad Armada) — all three proposed and built by Gemini.
- **Notes:** Before opening the PR, Gemini removed the unselected designs, the switcher and the raster assets, and extracted `render-ships.js` as the ship and starfield renderer.


### 2026-11-30 08:41 — [DEV] — Review and merge of Gemini's graphics PR (#1)
- **Decision:** Accepted and merged PR #1 (Tactical Vector UI). Review: changes stay inside js/graphics/, index.html and docs; no game rules touched; graphics never write game state; all world positions go through one projection (units, pickups, shots, pops agree); new files are wrapped in closures (no shared-scope name clashes); no external assets or risky browser APIs. Merge fixes: the Deploy load readout in wheel-text.js still used the old "first item is free" math and the removed secondsPerExtra setting — now uses OCC.deployLoadFor with the "loading / launching" states; journal conflict resolved and Gemini's entries re-attributed (GEMINI label added to the key).
- **By:** CLAUDE
- **Notes:** Not yet checked in a real browser/phone (headless checks only: 45/45 tests, smoke run with all 31 scripts). render-wheel.js (343 lines) and icons.js (413) exceed the ~300-line guideline; ~12 shadowBlur glow sites — watch frame rate on phones.

### 2026-11-30 08:47 — [DEV] — Graphics stops recomputing game rules
- **Decision:** Starlight questioned why a UI element was doing math. Graphics was duplicating rules: laser sweep count, Deploy load limit, Ammo/Repair blocked states, sweet-spot position, pickup life, and the PERFECT threshold. These now live as read-only queries in js/game/ (energyPreview, deployPreview, salvageBlockedReason, sweetSpotRange, pickupLifeLeft, and isPerfect on the energySpent event; the PERFECT tolerance moved into config). Graphics only formats and draws. GRAPHICS.md gains the rule "graphics must not recompute game rules".
- **By:** HUMAN-MODIFIED
- **Notes:** Starlight raised the problem; Claude proposed the fix and Starlight cleared it once Gemini was done. The duplication was Claude's own (it caused the stale Deploy readout in Gemini's PR). Behaviour unchanged: 49/49 tests, including new tests that check previews match what the actions actually do.

### 2026-11-30 09:05 — [DESIGN] — Tutorial
- **Decision:** A tutorial on first play goes over the components and asks the player to perform certain actions. Tap-and-hold skips it; tap moves to the next step. It can slow time. It does not explain interactions — the player discovers them. Callouts are white circles with a stylized sci-fi line coming out, then underlining the label.
- **By:** HUMAN
- **Notes:**

### 2026-11-30 09:05 — [DESIGN] — Tutorial steps, speed and replay
- **Decision:** Steps: DREADNOUGHT (enemy hull) · ITS SYSTEMS · YOUR HULL · COMMAND · ENERGY · then actions STORE 2 ENERGY · FIRE THE LASER · RAISE A SHIELD · DEPLOY INTERCEPTORS · COLLECT MATERIALS · then UPGRADES APPEAR HERE · DESTROY IT. Info steps pause the fight; action steps run the fight at 50%; the dial always runs at real speed. Shown automatically on the first run; holding on the title screen replays it.
- **By:** HUMAN-CHOSE
- **Options considered:** steps: **full list (chosen)** / shorter, actions only / full list + Railgun and Disruptor. Speed: **pause info, 50% actions (chosen)** / 25% throughout / pause info, full speed actions. Dial: **only the fight slows (chosen)** / dial too. When: **first run + title hold (chosen)** / first run only / every run, skippable.
- **Notes:** Step list proposed by Claude.

### 2026-11-30 09:05 — [DEV] — Tutorial implementation details (FOR REVIEW)
- **Decision:** Info steps freeze the fight and the dial; tap = next, hold 0.8 s = skip (a bar fills under the label). Action steps hand the button back to the game and complete when the action happens (Collect completes on any Collect hold, so it can't get stuck with nothing on screen). Skipping is only possible from info steps, because holds are game actions in Deploy/Salvage. Title and end screens now start the run on release (so a hold can pick the tutorial) and show "HOLD FOR TUTORIAL". Info steps dim the screen except the circled target. Callout: pulsing white ring with a rotating segmented outer ring and bracket ticks; a leader that draws on over 0.35 s with a glow, a thin parallel rail, a diamond elbow node, end ticks and a travelling light pulse; label above the underline, caption below ("TAP NEXT · HOLD SKIP" and step n/12). Slot targets follow the dial: on COMMAND the menu slot is circled, inside the menu the action's slot. Progress is remembered in browser storage; if storage is blocked the tutorial simply shows again. Run log records tutorial steps and finish/skip.
- **By:** CLAUDE
- **Notes:**

### 2026-11-30 09:11 — [DEV] — Tutorial callout placement fixed after a visual check
- **Decision:** Rendered every tutorial step in headless Edge and fixed what showed up: labels ran off the screen edge (placement now measures label + caption and slides the label on screen); ITS SYSTEMS now rings all three hardpoints and DREADNOUGHT rings the ship itself (targets can have several rings; the spotlight cuts a hole for each); labels for anything on the wheel go in the open space above it, with the leader running from the ring toward the label.
- **By:** CLAUDE
- **Notes:** Starlight asked Claude to check label placement itself.

### 2026-11-30 09:22 — [DESIGN] — Tutorial explains, not just points
- **Decision:** The tutorial needs to explain more. Order: this is your command module (it spins until you click a subsystem) → go into Energy and explain the sweet spot → go to Deploy and explain hold-to-deploy → go to Salvage and explain collecting and using materials → explain storing energy → explain the countdowns on enemy systems → explain exposed, vaguely ("your railgun will deal damage to exposed systems").
- **By:** HUMAN
- **Notes:** Supersedes "don't explain interactions" and the earlier 12-step list.

### 2026-11-30 09:22 — [DESIGN] — Tutorial wording and extra steps (FOR REVIEW)
- **Decision:** 15 steps: COMMAND MODULE · GO INTO ENERGY · SWEET SPOT · FIRE THE LASER · GO INTO DEPLOY · HOLD TO DEPLOY · DEPLOY INTERCEPTORS · GO INTO SALVAGE · MATERIALS · COLLECT MATERIALS · STORING ENERGY · STORE 2 ENERGY · ENEMY SYSTEMS · EXPOSED · DESTROY IT. Body text: "The dial spins until you tap a subsystem." / "Energy actions use all your energy. Tap mid-slot, on the bright band, to spend less." / "Hold to load more. Release to launch. Each costs 1 ammo." / "Hold COLLECT to pull in drifting materials. Spend them on AMMO and REPAIR." / "Leave COMMAND alone: each full section it passes stores 1 ⚡ energy." / "Each one fires when its countdown runs out." / "Your railgun damages exposed systems." The do-it steps (fire laser, deploy interceptors, collect, store 2 energy) and the closing DESTROY IT are Claude's additions; the shield step was dropped (not in Starlight's list).
- **By:** CLAUDE
- **Notes:** Layout checked in headless Edge for all 15 steps.

### 2026-11-30 09:29 — [DESIGN] — Last tutorial step: the dreadnought's hull is the win condition
- **Decision:** Replace "DESTROY IT" with a step highlighting the dreadnought's hull: reduce the hull to 0 to destroy the dreadnought.
- **By:** HUMAN-MODIFIED
- **Options considered:** Starlight's suggestion "reduce hull to 0 to destroy the dreadnought" (or better phrasing) → Claude's wording **DREADNOUGHT HULL — "Bring it to zero to destroy the dreadnought."**
- **Notes:** The hull bar is highlighted with a bracketed box (a ring can't wrap a wide bar). Labels for top-of-screen targets now hang below the dreadnought instead of over its hull (CLAUDE presentation).

### 2026-11-30 09:34 — [DESIGN] — Tutorial branches on mistakes
- **Decision:** If the player makes a "mistake" the tutorial branches. Going into the wrong menu (e.g. Deploy on the Energy step) brings them back, with: that is the deploy system, click on energy or skip the tutorial to explore yourself. Not holding Collect long enough explains that they need to hold until the materials reach the ship.
- **By:** HUMAN
- **Notes:**

### 2026-11-30 09:34 — [DESIGN] — Tutorial correction details (FOR REVIEW)
- **Decision:** Corrections behave like info steps (fight paused; tap returns to the same step; hold skips the tutorial). Wrong menu: on any action step that expects a menu, opening a different one sends the dial back to COMMAND and shows "THAT'S <MENU> — That's the <MENU> system. Tap <EXPECTED> instead, or hold to skip the tutorial and explore on your own." On STORE 2 ENERGY, opening any menu is the mistake: "To store energy, don't tap: let COMMAND spin. Or hold to skip and explore." Collect: releasing with materials on screen but none collected shows "HOLD LONGER — Keep holding COLLECT until the materials reach the ship."; the step now completes only when materials arrive (or if there was nothing to collect). The MATERIALS step drops 8 materials near the enemy if fewer than 4 are on screen, so there is something to practise on. Picking the wrong slot inside the right menu (e.g. Railgun on the laser step) is not treated as a mistake.
- **By:** CLAUDE
- **Notes:** Layout checked in headless Edge.

### 2026-11-30 09:44 — [DESIGN] — Sweet spot multiplies power instead of saving energy
- **Decision:** The energy-saving sweet spot was unintuitive (obvious once the tutorial had to explain it). The sweet spot now does up to ×2.5, with the start of the sweet spot at ×1.1. Railgun does more damage, laser does more damage, the shield loads more (its pool goes up).
- **By:** HUMAN
- **Notes:** Supersedes "spend 50% at the middle". Whether it still saved energy was HUMAN-CHOSE: **no, spends all (chosen)** / keep both.

### 2026-11-30 09:44 — [DESIGN] — Multiplier details (FOR REVIEW)
- **Decision:** Same band as before (15% of the slot leading up to its middle): ×1.1 at the band's start rising linearly to ×2.5 at the middle; ×1 elsewhere, including just past the middle. Laser: damage × (sweep count unchanged). Railgun: hull and system damage × (system-hit chance unchanged). Shield: pool added ×, still capped at pool capacity. PERFECT = within 3% of the middle. Every Energy action spends all stored energy. Texts updated: tutorial SWEET SPOT ("Tap on the bright band for more power: up to ×2.5 right at its end."), Energy wheel hint "band = ×2.5", title legend, pop "×2.3" / "PERFECT ×2.5".
- **By:** CLAUDE
- **Notes:**

### 2026-11-30 09:55 — [DESIGN] — Railgun 32,000 to systems; energy = damage, sweet spot = special effect
- **Decision:** Railgun base damage to systems is 32,000. Swap what energy and the sweet spot do: for the Railgun the sweet spot gives accuracy (system-hit chance) and energy increases damage; for the Laser the sweet spot increases sweeps and energy increases damage.
- **By:** HUMAN
- **Notes:** Shield unchanged (energy and sweet spot both grow the pool added).

### 2026-11-30 09:55 — [DESIGN] — Swap details (FOR REVIEW)
- **Decision:** Railgun damage (hull 8,000 and system 32,000) scales with energy on the same curve as the Laser (up to ×4, step 0.3). Sweet-spot strength runs 0 → 1 across the band (a little at its start, full at the middle). Railgun system-hit chance: 25% outside the band → 95% at the middle. Laser sweeps: 1 outside the band → 5 at the middle (1 + 4 × strength, rounded). Slot previews: Laser shows its damage, Railgun "SYS <system damage>". Sweet-spot pop now says "SWEET SPOT" / "PERFECT". Tutorial SWEET SPOT text: "Tap on the bright band for a bonus: more sweeps, better aim, bigger shields. Best right at its end." Energy wheel hint "band = bonus".
- **By:** CLAUDE
- **Notes:**

### 2026-11-30 10:36 — [DESIGN] — Shield rework: design intent
- **Decision:** The shield is a decision to invest in defense, not a timing skill shot (it's the third Energy slot, so it's hard to time). Many small shields vs one big shield should be roughly equivalent for the time invested (a big shield = time idling for energy; small shields = trips to the Shield slot). A big shield is fire-and-forget, so big shields get mild diminishing returns to keep players on their toes. The previous math felt wonky: block % shrinking as the pool drained made it weaken twice per hit and was hard to read.
- **By:** HUMAN
- **Notes:** Supersedes "pool with shrinking %" and the shield's sweet-spot pool multiplier.

### 2026-11-30 10:36 — [DESIGN] — Shield model: fixed % + pool
- **Decision:** The shield is a pool that blocks a FIXED percentage of each hit; whatever it blocks comes out of the pool. It never expires on time, only drains when hit. If the pool has less left than the blocked amount, it blocks what it can and breaks. Raising spends all energy and ADDS to the pool: pool added = 8,000 + 2,750 × energy^0.8 (≈ 8,000 at 0 energy, 14,630 at 3, 19,520 at 6, 25,350 at 10; per second invested, counting ~3.5 s to reach the slot and 1.2 s per energy, ~2,290/s for small shields down to ~1,640/s at 10 energy, so big shields are ~30% less efficient at the extreme; the 0.8 exponent is the tuning knob). No pool cap. Missiles are blocked at 40% of the laser rate; interceptors stay the main answer to missiles.
- **By:** HUMAN-CHOSE
- **Options considered:** overshield / **fixed % + pool (chosen)** / fixed hits — proposed by Starlight's design assistant. The formula and the time-per-second analysis were also proposed by the assistant and accepted by Starlight.
- **Notes:**

### 2026-11-30 10:36 — [DESIGN] — Shield block 70%
- **Decision:** Base block vs lasers and drone fire is 70%; missiles 28% (40% of that).
- **By:** HUMAN-CHOSE
- **Options considered:** 60% (the brief's placeholder) / 50% / **70% (chosen)**
- **Notes:**

### 2026-11-30 10:36 — [DESIGN] — Shield sweet spot: full-block window
- **Decision:** The Shield's sweet spot no longer adds pool. It raises laser block to 100% for up to 5 seconds after raising, so a well-timed shield completely blocks a laser shot. The window scales with sweet-spot strength like the other Energy sweet spots (short at the start of the band, the full 5 s at the middle). The pool still pays for everything it blocks during the window.
- **By:** HUMAN
- **Notes:** The existing drone rule is unchanged and now naturally uses the current block %: drones die 30% of the time under a normal shield and are safe during a full-block window.

### 2026-11-30 10:36 — [DESIGN] — Stacked full-block windows add up, no cap
- **Decision:** Raising a shield while a full-block window is running adds the new window to the remaining time, with no cap.
- **By:** HUMAN-MODIFIED
- **Options considered:** keep the longer / restart / add up (capped at 5 s) — Starlight chose add up and removed the cap ("I am not even sure it is possible to get back to shield in time").
- **Notes:**

### 2026-11-30 10:36 — [DEV] — Shield rework implementation (FOR REVIEW)
- **Decision:** Game: OCC.shieldPoolFor / raiseShield / shieldReduction / absorbHit / updateShield (window runs down in fight time) / shieldStatus (read-only HUD query); energyPreview.shield.poolAdded. The full block applies to lasers and drone fire (both count as "laser" hits); missiles stay at 28%. Upgrades reworked: SHIELD POOL +25% scales the base and the energy coefficient; SHIELD +10% raises the 70% block (max 90%). HUD: segmented bar scaled to a 30,000 display pool (display only — the pool is uncapped), "70% LASER · 28% MSL · pool"; during full block the bar gets a white border/glow, a white timer strip under it, and "FULL BLOCK 3.4s · pool". Shield slot preview "+14,623" (pool added at current energy). Raise pop "SHIELD +14,623" or "FULL BLOCK 2.1s". Tutorial SWEET SPOT text: "…more sweeps, better aim, or a full-block shield." Run log: pool added per raise, full-block seconds added/total, laser shots fully blocked.
- **By:** CLAUDE
- **Notes:** HUD checked in headless Edge (normal and full-block). Fixed during the check: the display scale had landed inside the wrong theme entry, leaving the bar and the shield dome empty.

### 2026-11-30 10:55 — [DESIGN] — First-time-player readability pass (friend's playtest)
- **Decision:** Feedback (verbatim): "No idea what I'm doing, some things are clicks and some are holds, some are around the radius and some in the center. All the while I'm being shot at and numbers appear and I don't know if they're good or bad or where the information I need is" (also: "the game looks nice").
- **By:** HUMAN
- **Notes:** Playtest by a friend of Starlight's. The design assistant suggested: grace period / color-coded and quieter numbers / bringing the threat to the wheel / tap-hold cue.

### 2026-11-30 10:55 — [DESIGN] — Grace period
- **Decision:** The enemy holds fire at the start so new players can press things safely, visibly (its systems show they're powering up). 20 seconds. There's no fight during the tutorial at all, and the 20-second grace follows it.
- **By:** HUMAN-CHOSE
- **Options considered:** grace period **(chosen)** / color-coded and quieter numbers / threat on the wheel / tap-hold cue — from the design assistant. Length: **20 s (chosen)** / 15 s / 30 s. Timing with the tutorial: Starlight's own answer ("no fight during tutorial and 20 seconds after it").
- **Notes:**

### 2026-11-30 10:55 — [DEV] — Numbers: color by meaning, size by importance
- **Decision:** Clear colors by meaning — damage you deal vs damage you take (red) vs gains (repair, materials, energy, shield) — in one small palette used everywhere; size by importance (big moments get big pops, routine numbers small). Drone noise small and faint.
- **By:** HUMAN-CHOSE
- **Options considered:** (assistant's list above, **color coding + sizing chosen**). Drone pops: merged running total / **small and faint (chosen)** / no pops.
- **Notes:**

### 2026-11-30 10:55 — [DEV] — Tap / hold cue
- **Decision:** Every slot shows whether it's a tap or a hold before you commit, readable at a glance on a phone, and hold menus look distinct.
- **By:** HUMAN-CHOSE
- **Options considered:** (assistant's list above, **tap-hold cue chosen**)
- **Notes:**

### 2026-11-30 10:55 — [DEV] — More pronounced enemy fire timers instead of moving the threat
- **Decision:** Don't move the threat onto the wheel. Instead make the countdowns on the enemy's systems more noticeable: bigger and clearer, escalating as they get close to firing (especially the laser's last 3 s).
- **By:** HUMAN-MODIFIED
- **Options considered:** bringing the threat to the wheel (assistant) → rejected; Starlight asked for more pronounced system fire timers instead.
- **Notes:**

### 2026-11-30 10:55 — [DESIGN] — Start with a shield
- **Decision:** Runs start with a 16,000 shield pool already up. After the tutorial, the shield is topped up to 16,000 if the player didn't raise more than that.
- **By:** HUMAN
- **Notes:**

### 2026-11-30 10:55 — [DEV] — Readability implementation details (FOR REVIEW)
- **Decision:** Grace: while it runs the enemy's systems don't charge and exposure doesn't rotate; collars read "ONLINE 12s" with a dim power-up ring; "ENEMY SYSTEMS ONLINE" pop and a ring on each system when it ends. Number palette (THEME.numbers): dealt gold #ffd54a, taken red #ff3b5c, gain green #4ef59a, info grey-blue #c8d2f0; sizes faint 17 (55% opacity) / minor 22 / normal 30 / major 48. Major: hits on the enemy ≥ 60,000, system offline, perfect taps, full-block shields, upgrades taken, enemy laser hits on you (a fully blocked laser pops "BLOCKED" in green). Faint: drone duels (SHOT DOWN / DRONE DOWN), laser sweeps, lost disruptors. Energy gain pops "+1 ⚡3" small; deploys pop "3 DRONES OUT" as info. All pops go through OCC.popNumber (rule added to GRAPHICS.md). Note: drone hits on the enemy hull never popped numbers; the drone noise was the duel words, now faint. Tap/hold cue: every non-upgrade slot has a corner badge — TAP = dot in a thin ring, HOLD = dot with a filling three-quarter arc — with the word under it; hold wheels (Deploy, Salvage) get a slowly turning dashed outer ring. Fire timers: collar text 17 px with a verb (FIRE / LAUNCH / DEPLOY), growing to 30 px over the last 3 s with a pulsing halo and thicker ring — red for the laser, the system's own colour for the others. Bars and the run log keep their existing colours (the run log is plain text).
- **By:** CLAUDE
- **Notes:** Checked in headless Edge: grace state, hold wheel, urgent laser, and the full popup palette. The tap/hold cues were enlarged after the first check (too small for a phone).

### 2026-11-30 11:04 — [DESIGN] — Opening countdowns replace the grace period
- **Decision:** The grace period is only on during the tutorial (enemy systems offline). When the game starts, each system's first countdown is +10 seconds, the next +5 seconds after it shoots, then the normal timers.
- **By:** HUMAN
- **Notes:** Supersedes the 20 s grace period after the tutorial / at run start. The 16,000 starting shield and the post-tutorial top-up stay.

### 2026-11-30 11:04 — [DESIGN] — Player-facing end-of-run statistics
- **Decision:** Instead of the developer log at the end, show statistics aimed at the player. Keep the full log in dev mode. After the statistics, a tap shows the aftermath of the fight; another tap restarts.
- **By:** HUMAN
- **Notes:**

### 2026-11-30 11:04 — [DEV] — Statistics and timer details (FOR REVIEW)
- **Decision:** Statistics card rows (colored like the popups): damage dealt, biggest hit, systems knocked out, perfect taps, damage blocked by shields, missiles shot down, materials collected, damage taken, upgrades taken; header TARGET DOWN / HULL BREACHED, run time, and "Dreadnought hull left: N%" on a loss. Prompts: "TAP TO SEE THE BATTLEFIELD", then "TAP TO PLAY AGAIN" with "HOLD FOR TUTORIAL". Dev mode = add ?dev=1 to the URL: the full run log goes to the console at the end and the copy panel appears on the aftermath view (so it doesn't cover the card). During the tutorial the enemy collars read "OFFLINE" with an empty ring; when the tutorial ends, "ENEMY SYSTEMS ONLINE" pops. Each system's charge ring now tracks the length of its current countdown (so the longer opening countdowns fill correctly). Statistics are computed in js/game/player-stats.js; graphics only draws them.
- **By:** CLAUDE
- **Notes:** Checked in headless Edge (win card, loss card, aftermath). The smoke test now runs in dev mode so its coverage line can read the log.

### 2026-11-30 11:12 — [DEV] — Tutorial hold reads STANDBY
- **Decision:** While the tutorial holds the enemy's systems, their collars read "STANDBY" (not "OFFLINE", which means a destroyed system).
- **By:** HUMAN-CHOSE
- **Options considered:** OFFLINE / **STANDBY (chosen)** — raised by Claude.
- **Notes:**

### 2026-11-30 11:34 — [DEV] — itch.io cover image (FOR REVIEW)
- **Decision:** Two 630×500 covers rendered from the game's own graphics (a staged battle moment through OCC.renderFrame, screenshotted in headless Edge): itch/cover.png — title left, game on the right showing the dreadnought, a railgun beam and the Energy wheel; itch/cover-alt.png — full-width action shot with a big centered title. Title "ONE COMMAND CREW", tagline "One button. Command the whole crew."
- **By:** CLAUDE
- **Notes:** Starlight requested a cover image for itch.io; composition, staging and tagline are Claude's. Claude recommended cover.png (it shows the wheel).

### 2026-11-30 14:01 — [DEV] — Fix: iOS players stuck on the title screen
- **Decision:** An iOS tester couldn't get past the title. Cause: every press started the audio system before recording the press, so if audio failed on the iPhone the press was never recorded and the release did nothing. Older iOS audio also crashed on chained connect() calls. Fixes: the press is recorded before touching audio; audio resumes on creation, never chains connect(), and any audio error switches sound off (logged once) instead of breaking input; the frame loop keeps running if a frame throws and shows the error on screen for testers. Reproduced and verified in WebKit (Playwright, iPhone profile) with blocked audio and old-Safari audio: before the fix stuck on the title / crashing, after the fix playing normally. The smoke test now runs every sound through old-Safari-style audio and fails on any logged error.
- **By:** CLAUDE
- **Notes:** Reported by a tester (via Starlight). Not yet confirmed on a real iPhone.

### 2026-11-30 14:40 — [DEV] — iOS hardening from the tester's checklist
- **Decision:** Went through the tester's seven-point iOS checklist. Added: (1) an on-screen error overlay with ?debug=1 (window errors, unhandled promise rejections, console.error; loaded before every other script, never blocks taps); (4) touchstart/touchmove listeners with passive: false + preventDefault on the canvas and page (the dev run-log panel keeps scrolling), plus touch-action: none and no long-press callout, so iOS can't turn a hold into a scroll, zoom or callout; (6) page and canvas sizing use 100dvh with a 100vh fallback, so Safari's toolbar no longer clips the bottom of the game. Already done: (5) audio unlock (fixed in the previous entry — the most likely cause of the title freeze). Not applicable: (2) no Android-only APIs (vibrate, fullscreen, orientation lock) are used; (3) input already uses pointer events, not click; (7) the game draws with Canvas 2D, no WebGL.
- **By:** CLAUDE
- **Notes:** Checklist supplied by the tester (via Starlight); the implementation is Claude's. Verified in WebKit (iPhone profile) under three audio conditions, plus the smoke and logic tests. Not yet confirmed on a real iPhone.
