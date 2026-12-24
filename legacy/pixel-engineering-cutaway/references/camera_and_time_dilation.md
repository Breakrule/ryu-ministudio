# Zero-Cut Camera Choreography, Punchy Zooms & Time-Dilation (22–28s Spec)

## 1. Strictly Zero Cuts — One Continuous Unbroken Shot

**Every video is a single continuous camera take inside ONE unified 3D pixel world.**
- **NO hard cuts, NO jump cuts, NO glitch/static transitions, NO unrelated slides or scene swaps.**
- All storytelling happens purely through **punchy zoom-ins, zoom-outs, pans, tilts, 3D yaw orbits, and zoom-coupled X-ray shell dissolves**.
- Camera state `(zoom, cam_x, cam_y, yaw, xray)` must be **100% continuous** from `t = 0.0s` to `t = T_end`, returning seamlessly to the exact starting pose (`frame_0 == frame_last`).

## 2. Punchy Snap-Ease Motion Curves (How to Make Zero Cuts Feel Viral)

A continuous shot fails if the camera drifts lazily. Make zoom-ins, pans, and zoom-outs feel **snappy, kinetic, and punchy** using fast **Snap-Ease (Expo-Out / Subtle Overshoot)** transitions paired with short `1.5–2.2s` readable holds:

```python
def snap_ease(u: float, overshoot: float = 0.06) -> float:
    """Punchy fast-acceleration, crisp-settle curve with subtle spring overshoot."""
    u = max(0.0, min(1.0, u))
    if u == 0.0 or u == 1.0:
        return u
    # Fast expo-out core + damped overshoot settle
    core = 1.0 - (2.0 ** (-10.0 * u))
    bump = overshoot * math.sin(u * math.pi) * ((1.0 - u) ** 1.5)
    return core + bump

def impact_shake(t_since_hit: float, amp: float = 2.5) -> tuple[float, float]:
    """Crisp 2-4 frame virtual-pixel recoil on mechanical impacts (zero cuts)."""
    if t_since_hit < 0.0 or t_since_hit > 0.16:
        return 0.0, 0.0
    decay = math.exp(-t_since_hit * 28.0)
    return (
        amp * decay * math.sin(t_since_hit * 110.0),
        amp * decay * math.cos(t_since_hit * 85.0) * 0.7,
    )
```

- **Travel Duration**: Keep each whip-zoom or snap-pan tight (**`0.28s–0.45s`**) and lock a `zoom_whoosh` SFX directly to its peak velocity.
- **Micro-Life During Holds**: Never freeze the camera dead-still; add a tiny living micro-orbit or subtle breathing drift (`±0.03 rad` yaw or `±1.5%` zoom) while the mechanism fires.
- **Zoom-Coupled X-Ray Peel**: Tie the exterior shell opacity smoothly to camera entry (`xray = 1.0 -> 0.18` during the first punch-in, and `0.18 -> 1.0` during the final pull-out) so the camera glides straight through the real outer casing without a cut.

## 3. Phase-Integrated Mechanical Simulation

Never compute rotation as `angle = t * omega * timeScale`. When `timeScale` ramps down from `1.0` to `1/256`, multiplying by absolute `t` causes parts to violently spin backward. Always integrate per frame:

```python
phase += dt * base_omega * current_time_scale
# Shared phase drives every linked mechanical part in perfect lockstep:
pin_angle = phase
yoke_x = math.sin(pin_angle) * eccentric_radius
blade_x = yoke_x
gear_angle = phase / gear_ratio
```

## 4. The 5-Act Zero-Cut Viral Arc (22–28s Seamless Loop)

Keep total duration tight (**22–28 seconds**) with a punchy camera move, zoom shift, or physical state change every **1.5–2.5 seconds**:

| Act | Time Window | Speed / Progress Pill | Continuous Camera & Visual Action (Zero Cuts) |
| :--- | :--- | :--- | :--- |
| **1. Instant Action Hook** | `0.0s - 1.4s` | `▶ REAL` | **Mid-action on Frame 0:** Full real-world exterior fires immediately (button slam, blades engaging, spark, drop, crash) with `2–3px` impact micro-shake + quick `1.0x -> 1.14x` punch-in. Zero idle intros. |
| **2. Whip-Zoom In + X-Ray Peel** | `1.4s - 3.2s` | `▶ SLOW` / `64x SLOWER` | Punchy `0.38s` snap-zoom inward (`1.14x -> 2.0x`) + smooth zoom-coupled shell dissolve (`alpha 1.0 -> 0.18`) + `zoom_whoosh` & `tape_stop` SFX. Camera literally flies inside the real device with zero cuts. |
| **3. Punchy Internal Tracking** | `3.2s - 12.5s` | `64x -> 16x` or `▶▶ 10 SEC` | **3 snappy camera moves (`2.5–3.0s` each):** Fast `0.35s` snap-pans, tilts, and 3D orbits tracking energy step-by-step (source → transmission → output). Pop **1–2 plain words** (`COIL SPINS`, `PIN SLIDES`, `BLADES SNIP`) as each move settles. |
| **4. Deep Macro "Delight" Push-In** | `12.5s - 18.5s` | `8x -> 4x` or `▶▶ 30 SEC` | **Whip-zoom deep into macro (`2.2x -> 3.6x`)** on the signature phenomenon with playful arcade rhythm (glowing bouncing molecules, clicking pins, synchronized sparks) + rhythmic `arcade_bleep` / `snip_click` SFX. |
| **5. Whip-Zoom Pull-Out & Loop** | `18.5s - 24.0s` | `▶ REAL` / `READY!` | Punchy pull-out (`3.6x -> 1.0x`) + rapid ramp back to `REAL SPEED` revealing the unmistakable **Before → After transformation** (`00:00` *DING!*, *POP!*, *CLICK!* + micro-shake). Outer shell smoothly solidifies back to exact Frame 0 (`frame_0 == frame_last`). |

## 5. Pacing Guardrails

- **Rule of 2 Seconds:** If two frames spaced 2.0 seconds apart look nearly identical, add a snap-zoom, pan/orbit move, heat/color shift, or particle burst.
- **Never Cut to Fix Framing:** If you need to show a distant sub-component (e.g., motor at bottom vs. blades at top), execute a fast `0.35s` vertical snap-pan + zoom adjustment with a `zoom_whoosh` SFX.
- **Finish the Payoff:** Always complete the physical transformation and trigger the completion sound before smoothly returning to Frame 0.
