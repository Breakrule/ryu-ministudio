# Episode Script Template — POV Painted 3D

- **Series Title:** `[Series Name]`
- **Part:** `Part 1` (or `Part N — You chose: [PREVIOUS CHOICE]`)
- **Location(s):** `[Room 214 Classroom -> Hallway]`
- **Target Duration:** `70s` (~125 words, 2–6 words/beat)
- **Green-Dollar Check:** Zero profanity, blood, gore, weapons, or dark buzzwords in 0:00–0:15, title, thumbnail, or captions.

---

## Cast & Caption Color Lock
- `pov` (`#FFFFFF`): Noah (You — protagonist)
- `buddy` (`#7CE8FF`): Marcus (Crouched left)
- `authority` (`#FFD84D`): Teacher (Front/center)
- `ally` (`#FF82AD`): Zoe (Isolated via phone/door)
- `radio` (`#8CFF9E`): Police Radio / Device

---

## Timed Script (Compatible with `scripts/align_script.py`)

@MOOD daylight
@SFX pencil_scratch.wav gain=-10
[authority|close|] Ten more minutes. Eyes on your own paper.
@PAUSE 0.5
@SFX locker_slam.wav gain=-2
[pov|close|] What was that?
[buddy|close|] Relax. Somebody slammed a locker.
@PAUSE 0.4
@SFX heavy_thud.wav gain=0
[buddy|whisper|] Okay... that's not a locker.

@SFX pa_chime.wav gain=-3
[authority|pa|SCHOOL SPEAKER] Attention, all teachers. The science fair has been moved to the gym.
[buddy|whisper|] Science fair? That was last month.
[authority|close|] Everybody down! Away from the door! Now!

@MOOD lockdown
@SFX light_switch.wav gain=-2
@SFX dread_drone.wav gain=-18
@SFX heartbeat_slow.wav gain=-16
[buddy|whisper|] This is a drill... right?
[authority|whisper|] We don't run drills during finals.

@SFX phone_buzz.wav gain=-5
@SFX msg_pop.wav gain=-6
[pov|whisper|] She's in the supply closet. Alone.
@SFX footsteps_hall.wav gain=-4
@SFX handle_rattle.wav gain=-4
[buddy|whisper|] He's checking doors.

@SFX siren_distant.wav gain=-9
@SFX door_knock_3.wav gain=-3
[ally|behind_door|AT THE DOOR] Noah? Please, let me in!
[authority|whisper|] Sit down. We do not open that door.

@SFX phone_buzz.wav gain=-4
[pov|whisper|] If Zoe's in the closet... who's at the door?
@PAUSE 0.6
@SFX riser_boom.wav gain=-1

---

## End Choice Card
- **Question:** `WHAT WOULD YOU DO?`
- **Option A (Green):** `OPEN THE DOOR` — *she's right outside.*
- **Option B (Red):** `KEEP IT LOCKED` — *she texted DON'T OPEN.*
- **CTA:** `Comment for Part 2 ↓`
