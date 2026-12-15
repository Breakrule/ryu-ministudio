# Mini Studio — Professional Storyboard & Retention Engine

Mandatory pre-production harness for **every** Mini Studio animation (fuses `Tools/standalone/video-director/video-director/` with interactive retention & uniqueness engineering). **Never write scene code before passing all 4 gates below.**

---

## Gate 1 — Anti-Sameness DNA Lock (`episode_ledger.py`)

Before drafting a single beat, run:
```powershell
python "Tools/director/episode_ledger.py" suggest
```
Lock **9 Episode DNA dimensions** in `Project/<N>_project/src/TREATMENT.md` and validate against the last 5 episodes:
```powershell
python "Tools/director/episode_ledger.py" check --style <style> --structure <struct> --hook <hook> ^
  --palette <palette> --mood <mood> --cast <cast> --camera <cam> --bgm <bgm> --interactive <mech>
```
- **Hard Rule:** At least **7 of 9 dimensions** must differ from the immediately prior episode, and at least **4 of 6 core dimensions** (`structure`, `hook`, `palette`, `camera`, `bgm`, `interactive`) must differ from the last 3 episodes. Consecutive use of the same style requires `--series-override` + 4 different visual/sonic dimensions.

---

## Gate 2 — Dramatic Story Architecture (`TREATMENT.md` + `FACTS.md`)

Draft `Project/<N>_project/src/TREATMENT.md` (using `Tools/standalone/video-director/video-director/references/briefs.md` schema) + `FACTS.md`:

1. **One-Sentence Spine:** `<Subject> faces <contradiction/problem>, then <turn>, so viewer feels/discovers <payoff>.`
2. **Write 3 Candidate Structures — Kill 2:** Never pick your first cliché structure. Choose from distinct narrative shapes:
   - `mystery-box` (anomaly at 0s -> 3 escalating clues -> silent breath -> reversal reveal)
   - `mechanism-peel` (familiar everyday action -> cutaway reveal -> hidden chain reaction -> counterintuitive rule)
   - `before-after-turn` (common belief/habit -> hidden cost escalates -> experiment/turn -> transformed method)
   - `countdown-escalation` (rising concrete quantity/timer -> compounding stakes -> snap climax -> calm aftermath)
   - `two-perspective-collision` (split cast/worldview -> intersecting clue -> single shared twist)
   - `parable-to-mirror` (short concrete fable -> reversal -> named real-world concept -> viewer reflection)
3. **Human Voice Pass:** Apply `Tools/standalone/humanizer/CHEATSHEET.md` (zero `"In today's video"`, `"Let's dive in"`, `"Di video kali ini"`, forced `"Not X, but Y"`, or robotic triads).
4. **Clean Zone Lock (`0:00–0:15`):** Zero profanity, slurs, graphic violence, or dark buzzwords (`Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md`).
5. **Truth Lock (`FACTS.md`):** Every number, date, or scientific claim traces to a real source or carries an explicit on-screen `SCHEMATIC` / `ILLUSTRATION` label.

---

## Gate 3 — Retention Curve & Interactive Mechanics (Keep Audience Watching & Commenting)

Every storyboard beat sheet MUST engineer **both watch-time retention AND viewer interaction**:

### A. Retention Cadence Rules
| Window | Required Craft Beat | Failure If Missing |
| :--- | :--- | :--- |
| **`0.0s` (Frame 0)** | Finished poster composition + thumbnail promise visually matched. | Blank fade-in loses 40% scroll-past viewers. |
| **`0.0s–3.0s` (Muted Hook)** | Core curiosity gap readable **with sound OFF** (`hook >= 84px`, `>= 7:1` contrast) + immediate motion/action on frame 1. | Slow logo/title card kills retention. |
| **Every `2.0s–4.0s`** | **Pattern Interrupt:** new visual plane, shot size change, prop transformation, camera move shift, or micro-reveal. Never repeat same shot size or camera move back-to-back. | Static slide/screensaver triggers swipe-away. |
| **Midpoint (`~45%`)** | **Second Hook / Escalation Turn:** raise stakes, invert expectation, or introduce a fresh visual scale/location. | Mid-video dip flattens watch time. |
| **Pre-Payoff (`65%–80%`)** | **Real Silence / Breath (`0.4s–0.7s`)** right before the hero visual peak & loudest non-VO impact. | Climax blends into background noise. |
| **Ending (`88%–100%`)** | **Callback + Interactive Payoff** (answers Frame 0 visually or bridges seamlessly into Frame 0 for instant replay). | Abrupt fade leaves zero comments/rewatches. |

### B. Interactive Audience Mechanics (Pick >= 1 Primary + 1 Subtle per Episode)
| Mechanic ID | How to Stage in Storyboard | Best Genres |
| :--- | :--- | :--- |
| **`binary-dilemma`** | Stage an irreversible A/B choice at climax (`"Door A or Door B — what would you do?"` — rendered as clean in-world cards/overlay, `>= 4.5:1` contrast). | POV thriller, psychology parable, dilemmas |
| **`prediction-pause`** | Freeze/slow-mo `1.5s` right before an experiment/physics outcome with visual countdown (`"Guess which breaks first"`), then snap-reveal. | Cutaway, science, physics, what-if |
| **`visual-easter-egg`** | Plant 1 subtle recurring clue/background detail in Shot 1 that changes meaning after the twist — prompts viewers to rewatch & comment timestamps. | Mystery, true story, diorama, narrative |
| **`vs-verdict`** | Split-screen comparison pitting Option A vs Option B on real measured criteria, ending with a sharp polarizing verdict question. | Explainers, habits, tech, design |
| **`next-object-vote`** | End on a teaser silhouette of 2–3 next mechanisms/stories (`"Which one should we open next?"`). | Cutaways, anthology series, STEM |
| **`seamless-loop-bridge`** | Ending VO clause + visual motion physically completes into Frame 0 (`f(0) === f(DUR)` in position AND velocity) driving >110% average view duration. | Short explainers, pixel loops, pop-up dioramas |

---

## Gate 4 — Beat-by-Beat Storyboard & Machine-Verified `timeline.json`

Every row of the storyboard table in `TREATMENT.md` MUST specify **all 9 Director Columns**:

`| # | Time | Shot Size & Camera | Props / Set / Crowd | Character Pose & Eye-Line | Lighting / Shadow / Texture | Spoken VO & Text (Read Time) | SFX / Music / Silence | Guard (Do Not...) |`

Then compile `Project/<N>_project/src/timeline.json` and pass the machine gate before writing scene code:
```powershell
"Tools/standalone/video-director/.venv/Scripts/python.exe" ^
  "Tools/standalone/video-director/video-director/scripts/check_timeline.py" ^
  "Project/<N>_project/src/timeline.json"
```
**Must return `0 error(s)` before Phase 3 (Look Proof stills).**
