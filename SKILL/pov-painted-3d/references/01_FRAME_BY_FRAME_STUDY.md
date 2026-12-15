# 01 — Forensic Frame-by-Frame & Audio Dissection (All 6 Reference Videos)

Complete technical and creative reverse-engineering of the 6-part *Lockdown* POV reference series (`483.3 seconds` total, `14,498 frames`, `1080×1920 @ 30 fps`, H.264 + AAC 44.1 kHz stereo).

---

## 1. Episode Inventory & Measured Technical Specs

| Part | File Title | Duration | Frames | Editorial Cuts Inside Story | Integrated LUFS | LRA (LU) |
|---|---|---:|---:|---:|---:|---:|
| **Part 1** | *Someone is at the door... and it sounds like Zoe. Would you open it* | `122.17s` | 3,665 | **0 hard cuts** (1 light-snap @ `39.9s`, 1 blackout @ `118.4s`) | `-14.88` | `6.4` |
| **Part 2** | *You kept the door locked... so it went for Zoe. Run to her or stay hidden* | `67.90s` | 2,037 | **0 hard cuts** (continuous one-take until Choice Card @ `64.3s`) | `-14.93` | `3.7` |
| **Part 3** | *You stayed hidden... now it copies your voice. Make noise or stay silent* | `68.27s` | 2,048 | **0 hard cuts** (continuous one-take until Choice Card @ `64.6s`) | `-14.85` | `6.7` |
| **Part 4** | *You stayed silent... now it uses all your voices. Leave the room or wait* | `70.03s` | 2,101 | **0 hard cuts** (phone dies @ `38.8s`, Choice Card @ `66.5s`) | `-14.71` | `8.7` |
| **Part 5** | *You waited... now it stands between you and the exit. Run or freeze* | `76.30s` | 2,289 | **1 doorway pass-wipe** @ `43.3s` (exiting into hallway), Choice Card @ `72.7s` | `-14.70` | `7.8` |
| **Part 6** | *You froze... it walked right past you. But who is number 24* | `78.60s` | 2,358 | **1 sunlight whiteout burst** @ `46.5s` (exiting outdoors), End Card @ `75.0s` | `-14.70` | `6.7` |

**Core Discovery #1:** This style is a **TRUE CONTINUOUS ONE-TAKE FIRST-PERSON POV**. Scene-change detectors barely trigger inside any episode because the camera NEVER jumps to cinematic third-person coverage — every transition between desk, friend, teacher, phone, door, hallway, and entity is achieved by **turning the protagonist's head, crouching, raising the phone, walking through a door, or bursting into sunlight**.

---

## 2. Frame-by-Frame Structural Breakdown Across All 6 Parts

### Part 1 (122.2s — Pilot / World Setup)
- **0:00–0:05 — Grounded Normalcy + Visual Foreshadowing:** Seated POV at wooden desk. Slate-grey sleeved arms + rounded tan hands hold yellow pencil over `BIOLOGY — FINAL EXAM (Name: Noah R.)` Scantron sheet. Top-left stamp: `TUESDAY · 10:42 AM / Room 214 — Biology final`. **Foreshadowing prop:** Purple backpack on floor at left with white tag `"ZOE"` right beside Noah's desk. Teacher in mustard sweater stands by chalkboard (`BIOLOGY FINAL / 10:00 - 11:30`, chalk DNA helix). Right wall: red-bordered `LOCKDOWN (1 LOCK / 2 LIGHTS / 3 OUT OF SIGHT)` poster + wall clock + green `EXIT` sign above closed door.
- **0:05–0:15 — First & Second Disturbance:** Loud metallic slam off-screen -> POV head whips left to friend Marcus (red sweater, curly afro cluster, huge white eyes) at adjacent desk. Marcus blinks deadpan half-lidded: `"Relax. Somebody slammed a locker."` Second heavier thud -> Marcus's pupils shrink: `"Okay, that's not a locker."`
- **0:16–0:29 — Coded PA Announcement:** Head turns right to front of room. PA chime (`ding-dong-ding`) + band-pass school speaker: `"Attention, all teachers. The science fair has been moved to the gym."` Marcus whispers: `"Science fair? That was last month."`
- **0:30–0:39 — Lockdown Rush (Dynamic POV Locomotion):** Teacher realizes (`"It's a code."`) and shouts `"Everybody down! Away from the door! Now!"`. POV camera stands/drops rapidly (`0:32–0:35`), running across the room with heavy roll-tilt (`±5°`) to crouch in the back-left corner by the metal lockers. Teacher locks door (`"Lights off. Phones silent. Not one sound."`).
- **0:40 — The Light Snap (Signature Mood Shift):** Crisp switch click -> frame snaps in 2 frames from bright neutral daylight (`62 lum`, `5%` shadow) to deep indigo darkness (`23 lum`, `70%` shadow). Marcus's oversized white eyes stay softly visible in the gloom.
- **0:41–0:52 — Missing Friend Setup:** Teacher whispers `"We don't run drills during finals."` Noah pans to empty desk with Zoe's purple backpack: `"Wait. Where did Zoe go?"` Marcus: `"She took the hall pass. Like, ten minutes ago."`
- **0:53–1:06 — Interactive 3D Phone Sequence:** Phone buzzes -> POV raises matte black smartphone held by left thumb + 4 right fingers. Phone screen emits cool blue glow onto fingers. Cream bordered top card mirrors Zoe's messages (`someone is in the hallway`, `im hiding in the supply closet`, `noah im scared`). Noah replies live (`Stay there. Don't open for ANYONE.`) with typing indicator & send sound.
- **1:07–1:20 — Under-Door Shadow & Handle Rattle:** Phone lowers to lap (still visible at bottom edge!). POV looks toward closed door. **Bright warm-white hallway light leaks under the door crack.** Heavy footsteps approach; dark foot shadows slice across the light beam! Door handle physically jiggles (`chk-chk-chk`). Marcus: `"He's checking doors."`
- **1:21–1:29 — Police Siren Wash (False Hope):** POV glances toward right window blinds: alternating crimson red (`#ff2644`) & cobalt blue (`#1e60ff`) police lights sweep ceiling and blinds! Teacher warns: `"Outside. Not up here. Stay down."`
- **1:30–1:45 — Voice at the Door (Dilemma Trigger):** Sobbing female voice (pink captions): `"Noah? Noah, it's me. Please, let me in."` Noah surges upward (`"That's Zoe! That's her voice!"`) -> Teacher steps directly into POV blocking the aisle, hand held out: `"Sit down. We do not open that door."` Red/blue sirens still wash across her glasses and mustard sweater.
- **1:46–1:57 — The Contradiction Twist:** Phone buzzes again. Cream top card flashes bold red: `still in the closet. who's knocking?? DON'T OPEN`. POV snaps to Marcus (`"If Zoe's in the closet... who's at the door?"`), looks back down to phone (`"Or... somebody has her phone."`), then turns slowly back to the glowing door crack as Zoe's voice pleads `"Noah... please."`
- **1:58–2:02 — Blackout Boom & Choice Card:** `0.4s` blackout + `40Hz` sub-bass drop -> dimmed freeze-frame with `WHAT WOULD YOU DO?`, green `OPEN THE DOOR` vs red `KEEP IT LOCKED`, `Comment for Part 2 ↓`.

### Part 2 (67.9s — Escalation: The Recording & Your Stolen Voice)
- **0:00–0:03 — Continuity Stamp:** Top-left badge: `PART 2 / You chose: KEEP IT LOCKED`. Immediately resumes inside the same dark room (`"No. We're not opening it."`).
- **0:04–0:25 — The Pattern Discovery:** Same exact Zoe plea replays word-for-word (`"Noah, it's me. Please, let me in."` / `"He's coming back!"`). Marcus freezes: `"Wait. She said that already. Exactly like that."` Third loop glitches and pitch-drags downward (`"Pleeease..."`). Noah whispers: `"That's not Zoe. It's a recording."`
- **0:26–0:46 — The Spatial Reversal:** Footsteps recede under the door. Then a muffled voice echoes down the hall (`FROM THE HALLWAY` badge): `"Zoe, it's me. Please, let me in."` — **IN NOAH'S OWN VOICE.** Marcus's eyes go huge: `"Noah... that's your voice."` Noah panics: `"I never said that!"`
- **0:47–1:03 — Phone Panic & Moral Trap:** Zoe texts `noah?? is that u outside the closet` -> `ok hold on. im opening`. Noah frantically types `NO!! THAT'S NOT ME. DON'T OPEN`, tries to bolt (`"I have to go!"`), Teacher physically blocks him (`"Open that door and you put all of us in danger."`), Marcus adds `"And if you don't... Zoe opens hers."`
- **1:04–1:08 — Choice Card:** `RUN TO ZOE` vs `STAY HIDDEN` (`Comment for Part 3 ↓`).

### Part 3 (68.3s — Escalation: The Audio Call & "It Hears Everything")
- **0:00–0:12 — Consequence:** `PART 3 / You chose: STAY HIDDEN`. Noah lowers himself (`"Okay... I'll stay."`). Phone shows `Zoe is typing...` -> dots disappear -> `Read 10:56` -> distant closet door creaks open. Marcus: `"She opened it."`
- **0:13–0:28 — Live Audio Call UI:** Phone switches from chat to **Incoming Call screen** (pink `Z` avatar, pulsing audio waveform bars, call timer `0:01... 0:12`, `Speaker / End` buttons). Zoe whispers: `"There's nobody here. Just a phone on the floor... playing your voice."` Teacher directs: `"Tell her to come. Four knocks, so we know it's her."` Noah whispers into phone: `"Knock four times."`
- **0:29–0:50 — The Four-Knock Trap:** Heavy footsteps approach door -> **KNOCK. KNOCK. KNOCK. KNOCK.** Marcus celebrates (`"Four knocks. It's her!"`). Simultaneously on the live phone call, Zoe whispers: `"Noah... I'm still on the stairs. Who's knocking?"` Then right outside the door, **Noah's own recorded voice** plays back (`AT THE DOOR · YOUR VOICE` badge): `"Knock four times."` Marcus freezes: `"It heard us. It hears everything."`
- **0:51–1:04 — Silent Text Dilemma:** Zoe whispers `"I can see your door. Someone's standing there."` Call cuts to silent texting (`is he looking at you?` / `no. he hasnt seen me` / `what do i do??`).
- **1:05–1:08 — Choice Card:** `MAKE NOISE` (*it comes for you. Zoe can run.*) vs `STAY SILENT` (*you stay safe. Zoe is on her own.*).

### Part 4 (70.0s — Escalation: Video Call Reveal + Stolen Voices on PA)
- **0:00–0:19 — Multi-Voice Mimicry:** `PART 4 / You chose: STAY SILENT`. Outside the door, the Entity replays Noah (`"Knock four times."`), Marcus (`"Four knocks. It's her!"`), and Teacher (`"Tell her to come."`). Teacher covers mouth gesturing silence: `"It can only repeat us. So nobody talks."`
- **0:20–0:41 — Live Video Call & Entity First Glimpse:** Noah texts `hide. video call me. dont talk`. Phone switches to **Video Call screen** (`Muted / Flip / End`, `3%` red battery!). Zoe appears on screen holding finger to lips (`shush` pose!), flips rear camera out a hallway window showing **empty police cars with flashing lightbars** (`the cop cars are empty / nobody came back out`), then pans down the bright hallway showing the **tall pitch-black Entity with glowing white eyes standing right outside Noah's classroom door**. At `1%`, `Low Battery` modal flashes right as the Entity slowly turns its head toward Zoe's phone — screen goes dead black!
- **0:42–1:05 — School PA Mashup Twist:** Marcus whispers `"Noah, what did you see?"` -> Entity instantly parrots Marcus's whisper back through the door -> footsteps run down hallway toward Zoe -> wall PA speaker pulses with orange concentric rings (`SCHOOL SPEAKER` badge) stitching together stitched stolen clips: PA `"Attention, all teachers."` + Marcus `"It's leaving."` + Teacher `"Everybody outside. Now!"` Other classrooms open doors! Teacher warns: `"That's not the office. Those are our voices."`
- **1:06–1:10 — Choice Card:** `LEAVE THE ROOM` (*everyone else is leaving.*) vs `WAIT` (*that was not one voice. it was yours.*).

### Part 5 (76.3s — Breakout: Handwritten Sign & Hallway Standoff)
- **0:00–0:14 — Chorus of Stolen Voices:** `PART 5 / You chose: WAIT`. Outside in the hallway, a layered multi-voice chorus screams `"Everybody outside! Now!"` (`IN THE HALLWAY · EVERY VOICE AT ONCE`). Noah: `"It has all their voices now."`
- **0:15–0:35 — Visual Non-Verbal Twist (Zoe at the Door Window):** Zoe's face appears in the vertical frosted glass door window holding handwritten paper signs pressed against the glass (mirrored by cream top card `Sign at the door`): **`IT'S ZOE`** -> **`IT CAN'T SEE`** -> **`COME. NO SOUND`**. Teacher: `"It can't write. That's really her."`
- **0:36–0:48 — Physical Transition Into Hallway:** Teacher quietly unlocks and swings open the classroom door -> bright fluorescent hallway light spills across the floor -> everyone crouch-walks out single-file (`0:43` door-edge wipe transitions smoothly into hallway!). Zoe whispers: `"It can't see. I walked right past it."`
- **0:49–1:12 — Hallway Standoff & Police Radio:** POV pans down the sterile blue-white tiled hallway. At the far end, silhouetted against blinding double EXIT doors, stands the **pitch-black Entity**! On the floor halfway down lie a dropped **police cap** and a **blinking red-LED police radio**. Radio crackles (`POLICE RADIO` mint-green captions): `"Unit four, what's your status? Unit four?"` The Entity's head snaps 90° and repeats `"Unit four?"` -> turns directly toward the crouching students!
- **1:13–1:16 — Choice Card:** `RUN` (*the exit is right behind it.*) vs `FREEZE` (*it can't see. don't make a sound.*).

### Part 6 (78.6s — Finale: Silent Lip-Read, Radio Toss, Sunlight Escape & Final Twist)
- **0:00–0:26 — Peak Claustrophobia (Entity Inches From Camera):** `PART 6 / Final part · You chose: FREEZE`. Zoe mouths silently (`NO SOUND · LIPS ONLY` badge): `"Don't. Move."` Heartbeat pounds at `120 BPM`. Overhead ceiling fluorescent strips flicker and die as the Entity walks slowly past the blinking radio (`"All units, do not enter the building."`), stops **centimeters from the POV lens** (`0:22–0:25`!), cloudy pupil-less white eyes staring blankly inches away, tilting its head and whispering in Zoe's voice (`RIGHT NEXT TO YOU · ZOE'S VOICE`): `"Noah... please."`
- **0:27–0:46 — POV Action Climax & Escape:** Entity moves slightly past. Teacher silently mouths (`NO SOUND · LIPS ONLY`): `"The radio. Throw it."` POV hand reaches down (`0:30–0:31`), red radio LED glows on the rounded POV fingers as Noah grabs the police radio and hurls it down the far corridor! Radio broadcasts `"Unit four, what's your status?"` far away -> Entity turns and stalks after the sound! Teacher mouths `"Go."` -> Everyone sprints crouching to the glowing double EXIT doors, Zoe shoves the push-bar (`0:45`), quick glance back shows the Entity spinning around (`0:46`) -> **BLINDING WHITEOUT SUNLIGHT FLASH (`0:47`)**!
- **0:48–1:14 — Outdoor Relief -> Headcount Twist:** Crisp sunny grass lawn outside school, blue sky with fluffy clouds, empty police cars, crowd of relieved students. Marcus breathes: `"We made it. We actually made it."` Teacher counts heads pointing across crowd: `"Twenty-one. Twenty-two. Twenty-three. That's everyone."` Zoe freezes: `"Wait. Count again."` Teacher counts again... `"Twenty-three... Twenty-four."` Directly behind the POV (`BEHIND YOU · YOUR VOICE` badge), Noah's own voice from Part 3 whispers: **`"Okay... I'll stay."`**
- **1:13–1:18 — Cold Twist Reveal & Finale Card:** POV whips 180° around -> brightness & saturation drop instantly, vignette tightens. Standing on the walkway in front of `HIGH SCHOOL` is a **pale greyscale monochrome version of Noah with blank milky eyes**. Dark blur card: `THE END? / WHO IS NUMBER 24? / Comment your theory ↓`.

---

## 3. Quantitative Reference Measurements (Hero Frames)

Measured programmatically across 13 full-res (`1080×1920`) frames (top-right badge masked out):

| Lighting Mood | Reference Frames | Brightness (`/100`) | Median Lum (`p50`) | Shadow % (`<0.28`) | Highlight % (`>0.85`) | Contrast (`std`) | Saturation % | Mean Tint Hex |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Daylight Classroom** | `p1_desk_day`, `p1_marcus_day`, `p1_teacher_day` | `58.3–65.0` | `58.8–73.0` | `4.4–6.3%` | `2.1–15.8%` | `16.3–22.3` | `21.9–28.0%` | `#aaa5a0` |
| **Lockdown Dark + Door/Siren** | `p1_door_underglow`, `p1_teacher_siren` | `23.3–23.4` | `20.3–22.5` | `65.8–72.1%` | `0.7–1.0%` | `11.9–13.0` | `45.5–51.8%` | `#343a5e` |
| **Lockdown + Phone UI** | `p4_videocall_zoe`, `p4_videocall_entity` | `27.0–28.5` | `20.4–21.1` | `72.5–76.5%` | `1.8–5.9%` | `20.7–23.6` | `45.8–48.9%` | `#3e4363` |
| **Hallway Wide (Backlit)** | `p5_hallway_entity` | `56.9` | `53.4` | `10.0%` | `22.8%` | `27.1` | `25.8%` | `#8592a8` |
| **Hallway Entity Close-Up** | `p6_entity_closeup` | `30.6` | `37.9` | `43.8%` (`39%` pure ink) | `1.0%` | `25.7` | `41.3%` | `#484d5b` |
| **Outdoor Relief** | `p6_outdoor_crowd` | `61.1` | `67.1` | `13.1%` | `0.8%` | `20.0` | `39.1%` | `#87a38d` |
| **Final Cold Twist** | `p6_number24_twist` | `43.4` | `47.8` | `21.4%` | `0.1%` | `18.6` | `23.8%` | `#697072` |
