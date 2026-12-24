# Episode Specification — Inside a Power Drill (`render-kit` v2 Showcase)

- **Format:** `1080×1920` (9:16), `30 fps`, `32.0s` seamless infinite loop (`16 bars @ 120 BPM`, `F major`).
- **Visual Identity:** Original `engineering-pixel` Pixel-CAD schematic style (`hudTheme: "amberLab"`), top-corner minimal telemetry brackets, wide-open center 3D stage (`y = 78..474`), lower-third chamfered editorial blueprint card (`y = 492..554`), and dark-glass 3D crosshair callouts.
- **4-Pass Graphics Stack:** `1024×1024` orthographic cast shadows -> `360×640` view normals -> `360×640` HalfFloat 4-stop hue-shifted Bayer toon + procedural surface patterns + holographic Fresnel X-ray + glowing cyan scanner clip-plane wipe -> `1080×1920` studio cyclorama + 8-tap SSAO + selective silhouette/crease/bevel-catch edges + smooth HDR bloom.
- **Chapter Arc:**
  - `0.0–2.1s`: `INSIDE A POWER DRILL` (`LIVE 1:1`, `15360 RPM` -> `3840 RPM`) — grounded sculpted yellow drill on chamfered oak workbench with cast shadows, glowing green battery LEDs, diamond-knurled grip, flying sparks.
  - `2.1–4.1s`: `X-RAY DRIVETRAIN` — signature audio tape-stop slowdown; glowing cyan scanner plane wipes solid shell into holographic Fresnel X-ray.
  - `4.2–9.8s`: `01 / 04 ELECTROMAGNETIC DRIVE` (`TIME 1/1024`, `18V DC`) — curved red/blue stator magnets, bright striated wound copper armature coils, commutator sparks.
  - `10.2–17.2s`: `02 / 04 PLANETARY GEARSTAGE` (`TIME 1/256`, `4:1 GEAR`) — brushed steel 3× planets, gold brass sun pinion, cutaway fixed ring gear, chrome ball bearing race.
  - `17.7–23.2s`: `03 / 04 SPRING DETENT CLUTCH` (`TIME 1/64`, `42 NM CAP`) — upright numbered torque collar, helical coil preload spring, chrome ball bearing, 3-jaw chuck.
  - `23.8–29.8s`: `04 / 04 DRIVETRAIN IN SYNC` -> `4X TORQUE MULTIPLIER` — full X-ray drivetrain ramping back to `LIVE 1:1`, calibration sync pulse, reverse cyan scanner wipe restoring solid shell.
  - `29.9–32.0s`: Grounded oak workshop returns; camera closes pixel-exact onto Frame `0.00s`.
