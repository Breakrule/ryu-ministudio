# 06 — First-Person POV Camera Grammar & Physical Directing

In this style, **the camera IS a terrified human head**. Every rule below turns static 3D animation into visceral, claustrophobic first-person cinema (`kit/povRig.js`).

---

## 1. The Golden Law: Continuous One-Take Head Motion (Zero Hard Cuts)

Across Parts 2, 3, 4, 5, and 6 of the reference series, there are **ZERO editorial cuts inside continuous physical spaces**:
- Never jump-cut from Protagonist's desk to Buddy's face -> **Turn the camera left (`yaw +58°`) over `0.42s`**.
- Never cut to an insert close-up of the phone -> **Pitch down (`-12°`) while gliding the 3D phone + hands up into frame over `0.36s`**.
- Never cut to a wide shot of the door -> **Turn smoothly toward the door (`yaw -14°`, `pitch +4°`) while narrowing FOV (`74° -> 60°`)**.
- **Only 3 legal visual transitions exist:**
  1. **Light-Switch Snap** (`0.08s` 3-frame flicker from daylight to lockdown darkness).
  2. **Physical Door-Edge Pass-Wipe** (crouch-walking past a doorframe that briefly fills the lens for `0.25s`, seamlessly entering the hallway).
  3. **Sunlight Whiteout Burst / Blackout Boom** (bursting out double EXIT doors into blinding `#FFFFFF` sun exposure, or `0.35s` blackout boom into the final Choice Card).

---

## 2. The 6 Layered Human POV Physics Channels (`kit/povRig.js`)

Never leave a POV camera locked on a mathematical tripod. Every rendered frame sums **six deterministic layers**:

| Layer | Parameters | Calm State | Tense / Hiding State | Panic / Run State |
|---|---|---|---|---|
| **1. Base Keyframe Track** | `(pos, yaw, pitch, roll, fov)` | Cubic/quintic ease between look targets | Tighter holds with slow dread creep | Rapid whip-looks + posture drops |
| **2. Head-Turn Overshoot** | Natural neck inertia (`4–7%`) | Gentle settle over `0.15s` | Snappy `0.26s` whip-look toward bangs/knocks | Sharp `0.18s` reactive jolts |
| **3. Breathing Cycle** | Vertical `Y` + micro-pitch sine | `±0.006m`, `0.32 Hz` | `±0.009m`, `0.68 Hz` | `±0.015m`, `1.25 Hz` |
| **4. Neck / Adrenaline Tremor** | Multi-freq deterministic noise | `±0.3°` yaw/pitch | `±0.7°` yaw/pitch | `±1.8°` yaw/pitch/roll |
| **5. Locomotion Gait** | Step bounce + shoulder roll | `0` (seated/standing) | Crouch-walk (`y=0.86m`, `±0.028m` dip, `±3.0°` roll @ `1.7 Hz`) | Run (`y=1.36m`, `±0.055m` dip, `±5.5°` roll @ `2.8 Hz`) |
| **6. Impulse Shock / Jolt** | Damped spring on loud bangs | Triggered by bangs/knocks/slams | Sharp `-1.8°` pitch flinch + `0.02m` recoil decaying over `0.22s` | Heavy impact jolt on door slam / twist |

---

## 3. Posture Height & Framing Geometry

Keep eye height strictly grounded to human physical posture (1 unit = 1 meter):
- **Seated at Desk:** `y = 1.12m` (eyes clear desk top at `0.74m` with both sleeved arms visible writing on paper).
- **Standing Upright:** `y = 1.56m` (eye level with standing teacher / classmates).
- **Crouched Hiding (Against Lockers / Desks):** `y = 0.72–0.78m` (looking slightly up at standing threats, eye-to-eye with crouched Buddy hugging knees, looking under desk legs toward the glowing door crack!).
- **Crouch-Walking in Hallway:** `y = 0.86m` (low predatory stealth angle; makes the `1.92m` standing Entity tower over the frame!).
- **Frozen / Entity Inches Away:** `y = 0.78m`, pitch tilted UP `+24°` so the Entity's blind white eyes loom ominously over the top half of the portrait frame.

---

## 4. Directing Techniques That Maximize Tension

1. **The "Look-Speak-React" Triangle:**
   - Arrange your 3 spatial anchors in a `110°` horizontal arc from the POV corner so head turns stay crisp and readable:
     - **Left (`+45° to +65°`):** Close Buddy (Marcus crouched by lockers)
     - **Center-Front (`0°`):** Authority (Teacher crouched by desks) + Door / Hallway Exit
     - **Right (`-35° to -55°`):** Windows with police siren blinds (or hallway exit corridor)
     - **Bottom (`pitch -22°`):** POV Phone / Hands / Floor props
2. **Pre-Beat Anticipation (Sound Leads the Camera by `0.15s`):**
   - When a loud bang, knock, or voice hits off-screen, fire the SFX **4–5 frames (`0.15s`) BEFORE** the camera begins its reactive whip-look toward the source! That micro-delay makes the viewer feel genuine human reaction time.
3. **Psychological FOV Tunnel Vision:**
   - Default wide FOV (`74°`) establishes claustrophobic peripheral awareness (you see desks, classmates, door, lockers).
   - When dread spikes (shadow passing under the door, Entity stepping closer, radio crackling in hallway), smoothly narrow FOV to `52°–58°` over `1.5–2.5s` — pulling the threat straight toward the viewer's face without teleporting the protagonist!
4. **Blocking the Lens for Physical Conflict:**
   - When the protagonist surges upward to help Zoe (`"That's her voice!"` / `"I have to go!"`), physically move the Teacher **straight into the center of the POV lens** (`z = 0.75m` away), arm raised, glasses filling the center third! The viewer literally feels stopped in their tracks.
5. **Silent Lip-Read Tension (`NO SOUND · LIPS ONLY`):**
   - Cut ALL spoken audio for 4–8 seconds during maximum proximity. Zoom slightly onto Zoe's or the Teacher's face as their lips silently form `"Don't. Move."` or `"The radio. Throw it."` while only heartbeat and heavy footsteps play.
6. **Diegetic Phone Framing + Dual Readability:**
   - Keep the 3D phone angled slightly (`±3°` natural hand tilt) in the lower 65% of the frame, leaving room at the top (`y = 8–22%`) for the **warm-cream bordered notification card** mirroring the latest text in crisp large typography — ensuring 100% mobile readability even on small phone screens.
7. **Lap-Peek Continuity:**
   - When lowering the phone after texting, don't teleport it completely off-screen during tense waiting beats — rest its top corner slightly visible at bottom-right (`y = -0.34`), so when a new message buzzes in, the viewer sees the screen light up in their lap right before raising it!
8. **6 Ready POV Handheld Props (`kit/povRig.js`):**
   - `deskHands` (cuffed sleeves + pencil writing on Scantron/paper)
   - `phoneRaise` + `phoneScreen` (5-finger 3D grip + live `PointLight` + `chat` / `incoming` / `audio_call` / `video_call` / `off`)
   - `flashlight` (3D flashlight casting a real `SpotLight` cone sweeping wherever the POV head turns!)
   - `noteRaise` + `noteCard` (both POV thumbs holding up a readable handwritten rule sheet, receipt, letter, or clue!)
   - `cupHold` (painted coffee cup / drink in foreground hand for cafe, comedy, office, or casual conversations!)
   - `radioHold` (rounded hand gripping a walkie-talkie / throwable prop!)
