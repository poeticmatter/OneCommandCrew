# One Command Crew — Design Journal

Slapjam #3, theme "One Button". Proof-of-human-effort log.

**Attribution key**
- **HUMAN** — Starlight's idea (including answers to clarifying questions).
- **HUMAN-CHOSE** — Claude proposed options independently; Starlight picked one.
- **HUMAN-MODIFIED** — Claude proposed; Starlight meaningfully changed it.
- **CLAUDE** — Claude decided without Starlight's input (flagged for review).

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
