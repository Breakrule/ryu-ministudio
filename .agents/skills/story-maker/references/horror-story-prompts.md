# Horror Story & Scene Prompts Framework — Mini Studio Edition (Lazy Reference)

> Load when the user selects **Horror, Folklore, Urban Legend, or Supernatural Dread** in `story-maker` Gate 0. Guides step-by-step creation of consistent character model sheets, location locks, atmosphere-first horror scripts, and standalone image/video prompts or direct Mini Studio local 2D/3D renders.

---

## 1. Core Rules & Green-Dollar Horror Hygiene
1. **Flexible Configuration:** Any video language (`Indonesian` default, `English`, etc.), format (`Shorts 9:16 45–58s`, `Mid-form 16:9 2–4m`, `Long-form 16:9 8–15m`), and delivery route:
   - **Route A — 100% Offline Local Mini Studio Render** (`YouTube Altered/Synthetic Content Disclosure: No`): hand off directly to `ps1-retro-3d`, `pov-painted-3d`, `silhouette-psych-parable`, `pastel-stickman-story`, or night-lit `iso-cozy-diorama`.
   - **Route B — Illustrated Multi-Ref Cinema / External AI Prompts** (`handdrawn-cinema` via Antigravity `image-generator` subagent, or external Midjourney/Kling/Veo/Runway): log all generated assets in `Project/<N>_project/assets/ASSET_MANIFEST.json` (`synthetic_ai_media_used: true`) and set `YouTube Altered / Synthetic Content Disclosure: Yes` in `publish.md` whenever photorealistic/synthetic AI media is used.
2. **4 Ready `STYLE LOCK` Presets (or Custom):**
   - **Preset 1 — `Dark Ink Sickly Green`:** `"dark 2D hand-drawn horror animation style, bold ink linework, hard cel-shaded black shadows, desaturated muted palette with a single sickly green accent, subtle film grain"`
   - **Preset 2 — `Crimson Moon Noir`:** `"stylized 2D dark graphic-novel horror illustration, heavy chiaroscuro ink shadows, slate-charcoal palette with eerie crimson rim lighting and cold moonlight, fine paper grain"`
   - **Preset 3 — `VHS Analog Found-Footage 2D`:** `"retro 1990s dark anime OVA horror aesthetic, muted CRT phosphor tones, subtle VHS scanlines and chromatic aberration, deep shadow contrast, single flashlight beam"`
   - **Preset 4 — `Pale Chalk Nusantara Folklore`:** `"atmospheric Nusantara folklore 2D painted cutout style, textured charcoal and bone-chalk brushwork, misty indigo-umber night palette with warm oil-lamp amber glow"`
3. **Zero-Placeholder Embedding Rule (Route B Prompts):**
   - Every image and video prompt MUST embed the **full verbatim `STYLE LOCK`** text (never write `"[STYLE LOCK]"` or `"same as before"`).
   - Every scene prompt MUST embed the **full verbatim `LOCATION LOCK`** (`BASE + SPOT + STATE`) under `ENVIRONMENT`.
   - Write image/video visual prompts in **English** for model precision; keep spoken VO quotes in the chosen Video Language.
4. **Atmosphere > Gore (`GREEN_DOLLAR_GUIDE.md` Strict Lock):**
   - Build dread from footsteps, slightly wrong proportions, eerie household rules, silence, and doorway silhouettes.
   - **NEVER** show explicit blood, open wounds, mutilation, self-harm, torture, rapid strobe flashing (use irregular slow flicker), real private citizen names/addresses, or banned `0:00–0:15` terms (`darah`, `mayat`, `bunuh diri`, `pembunuhan`, `sadis`, `tewas`, `gore`, `blood`, `corpse`, `murder`).
   - **Rewatch Anomaly Plant (Mandatory):** Hide `1` subtle wrong silhouette or detail at the dark edge of **Scene 01/02** without calling camera attention to it; make it the key reveal at climax.

---

## 2. 5-Stage Gate Workflow (Stop at Each Gate)

### Stage 0 — Production Config (Gate 0)
Ask concisely via `ask_question` (skip fields already specified):
1. **Language:** `Indonesian (Recommended)` | `English` | Other
2. **Format & Aspect:** `Shorts 9:16 (45–58s)` | `Mid-form 16:9 (2–4m)` | `Long-form 16:9 (8–15m)`
3. **Delivery Route & `STYLE LOCK`:** Local Mini Studio style (`ps1-retro-3d`, `pov-painted-3d`, `silhouette-psych-parable`, `pastel-stickman-story`) OR Illustrated/AI (`handdrawn-cinema` / external prompts + Preset `1–4`)
4. **Subgenre:** `Folklore & Local Taboos` | `Haunted Spaces (Kos, Village, Old House)` | `Strange Rules & Night Shifts (Elevator, Toll Road, Guard Post)`

### Stage 1 — High-Retention Horror Idea Bank (`5–10` Ideas) (Gate 1)
Check `episode_ledger.py history`, then emit `5` sharp ideas (or `10` if requested). Each includes:
- Working Title & Subgenre (100% Green-Dollar clean)
- Premise & Strange Rule (`1` sentence)
- `Rewatch Anomaly Plant` (subtle opening background cue)
- `Final Sting` (twist proving the dread isn't over)

Wait for user to choose `1` idea.

### Stage 2 — High-CTR Packaging, SEO Kit & Dual TTS Script (Gate 2)
1. **Packaging (`publish.md` ready):** `3` A/B Titles (Curiosity / Warning / Twist), high-contrast faceless Thumbnail prompt (`STYLE LOCK` + `1` eerie silhouette/object + `<= 4`-word non-repeating `COVER_TEXT`), SEO Description, clean Tags, Pinned Comment rewatch prompt, and AI Disclosure flag.
2. **Compact Horror Arc:** *Cold Open (Rule/Strange Sound + Zeigarnik Mission)* -> *Normal Routine* -> *First Anomaly (Dismissed)* -> *Closing Escalation (`TAPI / PADAHAL`)* -> *0.5s Real Silence* -> *Final Sting + Comment Trigger*.
3. **Dual Ready-to-Copy Scripts (`~2.0 wps`, saved to `src/tts_script.txt`):**
   - **`[TTS BUBBLE — CLEAN / ELEVENLABS / LOCAL vo_pipeline.py]`:** Pure spoken text with `...` dread pauses, zero scene/SFX labels.
   - **`[GOOGLE AI STUDIO — GEMINI TTS]`:** Voice pairing (`Charon` / `Enceladus` / `Algenib`) + `Style Prompt` + `<short pause>`, `<long pause>`, `<sigh>`.

Wait for approval before Stage 3. *(If choosing Route A local Mini Studio render, jump straight to `scaffold_project.py` + `TREATMENT.md` / `FACTS.md` / `timeline.json` -> `storyboard_gate.py`.)*

### Stage 3 — Character Model Sheets & Location Locks (Gate 3 — Route B)
1. **Character Model Sheet Prompts (`CHAR-01`, `CHAR-02`, ... + `ENT-01`):**
   - Full verbatim `STYLE LOCK`, front/side/back/3/4 turnaround, key expressions, motivated handheld light prop (`flashlight / phone / oil lamp`), clean neutral grey backdrop.
   - Entity (`ENT-01`): unsettling via slightly off proportions, tilted/obscured head, or unnatural stillness (zero gore), tracked by visibility state: `silhouette` (early), `partial` (climax), `full` (only if requested).
2. **Location Lock Registry (`LOC-A`, `LOC-B`, ...):**
   - Fixed `BASE` (`3–4` sentences locking materials, palette, practical light), `SPOTS` (`A1`, `A2`, ...), and `STATES` (`NIGHT`, `HAUNTED`).

Wait for approval before Stage 4.

### Stage 4 — `SCENE PLAN` Table + Standalone `IMAGE` / `VIDEO` Prompts (Route B)
1. **`SCENE PLAN` Table:** `Scene | Beat (DREAD / REWATCH_PLANT / ANOMALY / ESCALATION / REVEAL / STING) | Type (IMAGE / VIDEO) | Duration | Refs | Location·Spot·State | Shot Size`. Rotate shot sizes (`wide`, `medium`, `close-up`, `detail`, `low floor-level`, `high corner`). Plant `Rewatch Anomaly` in Scene 01/02; make `REVEAL` a `VIDEO` beat.
2. **Sequential Standalone Prompts:**
   - **`IMAGE` Scene:** Exact VO quote, character sheet refs, full verbatim `STYLE LOCK`, `SUBJECT`, `EXPRESSION`, `ENVIRONMENT` (full `LOCATION LOCK`), `LIGHTING` (`1` motivated source), `COMPOSITION` (negative space holding dread), `AVOID`, and `EDIT MOTION & SOUND` (2.5D push-in/parallax + ambience + `1` SFX cue via `earshot` / `real-sound`).
   - **`VIDEO` Scene (`4s / 6s / 8s / 10s`):** Exact VO quote, refs, full `STYLE LOCK`, `ACTION` every `2s` (`0–2s`, `2–4s`, ...), `ENVIRONMENT` (full `LOCATION LOCK`), `LIGHTING`, `CAMERA` (`static` or `1` continuous slow move), `SOUND`, and guard (`one continuous uninterrupted shot, no gore, no strobe`).
3. When executing in Mini Studio (`handdrawn-cinema`), save generated assets in `Project/<N>_project/assets/`, log provenance in `ASSET_MANIFEST.json`, and run `director_gate.py` + `asset_firewall.py` before shipping.
