#!/usr/bin/env python3
"""Deterministic 60fps pure-Python/NumPy physics & multi-agent simulation core.

Supports 4 flagship arcade simulation modes:
  1. escape_rings      - Glowing gravity orb(s) breaking through rotating concentric rings
  2. marble_race       - 6 labeled racers through multi-tier pegboard, ramps, spinners & funnel
  3. crowd_bottleneck  - 350 autonomous social-force agents: doorway jam vs baffle pillar
  4. sorting_battle    - 2-way or 4-way visual sorting algorithm race (Quick/Merge/Insertion/Bubble)

Every simulation returns a SimResult with per-frame render states and an exact
sub-frame timestamped audio event list: (t_sec, event_type, intensity, note_idx).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any, Dict, Generator, List, Tuple

import numpy as np

AudioEvent = Tuple[float, str, float, int]


@dataclass
class SimResult:
    mode: str
    fps: int
    duration_sec: float
    total_frames: int
    frames: List[Dict[str, Any]]
    events: List[AudioEvent]
    summary: Dict[str, Any] = field(default_factory=dict)


def _wrap_angle(a: float) -> float:
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def _closest_point_on_segment(
    px: float, py: float, ax: float, ay: float, bx: float, by: float
) -> Tuple[float, float, float]:
    abx, aby = bx - ax, by - ay
    ab2 = abx * abx + aby * aby
    if ab2 < 1e-12:
        return ax, ay, 0.0
    t = ((px - ax) * abx + (py - ay) * aby) / ab2
    t = max(0.0, min(1.0, t))
    return ax + t * abx, ay + t * aby, t


# =============================================================================
# MODE 1: ESCAPE RINGS
# =============================================================================

def simulate_escape_rings(config: Dict[str, Any]) -> SimResult:
    fps = int(config.get("fps", 60))
    duration_sec = float(config.get("duration_sec", 15.0))
    total_frames = int(round(fps * duration_sec))
    seed = int(config.get("seed", 2026))
    p = config.get("sim_params", {})

    num_rings = int(p.get("num_rings", 8))
    num_balls = max(1, min(3, int(p.get("num_balls", 1))))
    gravity = float(p.get("gravity", 2.35))
    restitution = float(p.get("restitution", 0.995))
    speed_gain = float(p.get("speed_gain", 1.016))
    max_speed = float(p.get("max_speed", 2.55))
    ball_radius = float(p.get("ball_radius", 0.044))
    grow_on_bounce = float(p.get("grow_on_bounce", 0.0004))
    max_ball_radius = float(p.get("max_ball_radius", 0.068))
    gap_deg = float(p.get("gap_deg", 46.0))
    substeps = 8

    rng = np.random.default_rng(seed)
    dt_frame = 1.0 / fps
    dt = dt_frame / substeps

    # Build concentric rings with vivid spectrum hues and alternating rotation
    rings: List[Dict[str, Any]] = []
    r_min, r_max = 0.29, 0.93
    for k in range(num_rings):
        frac = k / max(1, num_rings - 1)
        radius = r_min + frac * (r_max - r_min)
        direction = 1.0 if (k % 2 == 0) else -1.0
        omega = direction * (0.95 + 0.14 * k)
        # Deterministic staggered gap phases so escapes cascade rhythmically
        theta0 = float(rng.uniform(-math.pi, math.pi))
        gap_half = math.radians(gap_deg * 0.5 + (num_rings - 1 - k) * 0.6)
        hue = (0.52 + k * 0.11) % 1.0
        rings.append({
            "idx": k,
            "r": radius,
            "theta": theta0,
            "omega": omega,
            "gap_half": gap_half,
            "hue": hue,
            "alive": True,
            "flash": 0.0,
        })

    # Initialize glowing ball(s)
    balls: List[Dict[str, Any]] = []
    for b_idx in range(num_balls):
        ang = -0.55 + b_idx * 1.15
        balls.append({
            "id": b_idx,
            "x": 0.06 * math.cos(ang),
            "y": -0.07 + 0.04 * math.sin(ang),
            "vx": 0.78 * math.cos(ang + 0.4),
            "vy": -0.45 - 0.15 * b_idx,
            "r": ball_radius,
            "hue": (0.50 + 0.35 * b_idx) % 1.0,
            "trail": [],
            "bounces": 0,
            "escaped_all": False,
        })

    particles: List[Dict[str, Any]] = []
    shockwaves: List[Dict[str, Any]] = []
    events: List[AudioEvent] = []
    frames: List[Dict[str, Any]] = []

    total_bounces = 0
    rings_broken = 0
    victory_triggered = False
    victory_time = None

    for f_idx in range(total_frames):
        t_frame = f_idx * dt_frame

        for sub in range(substeps):
            t_now = t_frame + sub * dt

            # Rotate active rings & decay hit flashes
            for ring in rings:
                if ring["alive"]:
                    ring["theta"] = _wrap_angle(ring["theta"] + ring["omega"] * dt)
                    ring["flash"] = max(0.0, ring["flash"] - dt * 5.5)

            # Find innermost alive ring index
            inner_idx = None
            for ring in rings:
                if ring["alive"]:
                    inner_idx = ring["idx"]
                    break

            for ball in balls:
                ball["vy"] += gravity * dt
                ball["x"] += ball["vx"] * dt
                ball["y"] += ball["vy"] * dt

                # Check collision against active rings (from innermost outward)
                if inner_idx is not None:
                    ring = rings[inner_idx]
                    dist = math.hypot(ball["x"], ball["y"])
                    if dist + ball["r"] >= ring["r"] and dist > 1e-6:
                        ang = math.atan2(ball["y"], ball["x"])
                        diff = abs(_wrap_angle(ang - ring["theta"]))
                        # Margin ensures ball body visually clears the gap
                        ang_ball = math.asin(min(0.95, ball["r"] / max(ring["r"], 0.1)))
                        if diff <= max(0.14, ring["gap_half"] - ang_ball * 0.45):
                            # RING ESCAPE! Shatter ring into flying luminous arc shards
                            ring["alive"] = False
                            rings_broken += 1
                            events.append((t_now, "ring_break", 1.0, rings_broken * 2))
                            shockwaves.append({
                                "x": 0.0,
                                "y": 0.0,
                                "r": ring["r"],
                                "max_r": ring["r"] + 0.34,
                                "age": 0.0,
                                "life": 0.55,
                                "hue": ring["hue"],
                                "kind": "break",
                            })
                            # Spawn 36 luminous arc shards around shattered ring
                            for s_i in range(36):
                                s_ang = (s_i / 36.0) * 2.0 * math.pi + float(rng.uniform(-0.05, 0.05))
                                if abs(_wrap_angle(s_ang - ring["theta"])) < ring["gap_half"]:
                                    continue
                                spd = float(rng.uniform(0.45, 1.35))
                                particles.append({
                                    "x": ring["r"] * math.cos(s_ang),
                                    "y": ring["r"] * math.sin(s_ang),
                                    "vx": spd * math.cos(s_ang) + float(rng.uniform(-0.18, 0.18)),
                                    "vy": spd * math.sin(s_ang) + float(rng.uniform(-0.18, 0.18)),
                                    "age": 0.0,
                                    "life": float(rng.uniform(0.55, 1.05)),
                                    "size": float(rng.uniform(4.5, 9.5)),
                                    "hue": (ring["hue"] + float(rng.uniform(-0.04, 0.04))) % 1.0,
                                    "kind": "shard",
                                })
                            # Slight celebratory outward nudge
                            ball["vx"] *= 1.04
                            ball["vy"] *= 1.04
                            # Check if ALL rings escaped
                            if rings_broken >= num_rings and not victory_triggered:
                                victory_triggered = True
                                victory_time = t_now
                                ball["escaped_all"] = True
                                events.append((t_now + 0.04, "win_fanfare", 1.0, 0))
                                # Celebratory starburst
                                for c_i in range(60):
                                    ca = (c_i / 60.0) * 2.0 * math.pi
                                    cs = float(rng.uniform(0.6, 1.9))
                                    particles.append({
                                        "x": ball["x"],
                                        "y": ball["y"],
                                        "vx": cs * math.cos(ca),
                                        "vy": cs * math.sin(ca),
                                        "age": 0.0,
                                        "life": float(rng.uniform(0.9, 1.6)),
                                        "size": float(rng.uniform(5.0, 10.5)),
                                        "hue": (c_i / 60.0) % 1.0,
                                        "kind": "spark",
                                    })
                            # Advance inner_idx immediately for next substep
                            inner_idx = None
                            for r2 in rings:
                                if r2["alive"]:
                                    inner_idx = r2["idx"]
                                    break
                        else:
                            # SOLID RING BOUNCE!
                            nx = -ball["x"] / dist
                            ny = -ball["y"] / dist
                            # Push cleanly inside wall
                            safe_d = ring["r"] - ball["r"] - 1e-4
                            ball["x"] = -nx * safe_d
                            ball["y"] = -ny * safe_d

                            vn = ball["vx"] * nx + ball["vy"] * ny
                            if vn < 0.0:
                                ball["vx"] -= (1.0 + restitution) * vn * nx
                                ball["vy"] -= (1.0 + restitution) * vn * ny

                                # Tangential spin kick from rotating wall so ball explores angles
                                tx, ty = -ny, nx
                                spin_kick = ring["omega"] * ring["r"] * 0.14
                                ball["vx"] += tx * spin_kick
                                ball["vy"] += ty * spin_kick

                                # Speed gain clamped to crisp readable peak
                                spd = math.hypot(ball["vx"], ball["vy"])
                                new_spd = min(max_speed, max(0.82, spd * speed_gain))
                                if spd > 1e-6:
                                    ball["vx"] *= new_spd / spd
                                    ball["vy"] *= new_spd / spd

                                ball["r"] = min(max_ball_radius, ball["r"] + grow_on_bounce)
                                ball["bounces"] += 1
                                total_bounces += 1
                                ball["hue"] = (ball["hue"] + 0.055) % 1.0
                                ring["flash"] = 1.0

                                intensity = float(np.clip(abs(vn) / 1.9, 0.38, 1.0))
                                events.append((t_now, "bounce", intensity, total_bounces))

                                cx_hit = -nx * ring["r"]
                                cy_hit = -ny * ring["r"]
                                shockwaves.append({
                                    "x": cx_hit,
                                    "y": cy_hit,
                                    "r": 0.025,
                                    "max_r": 0.22,
                                    "age": 0.0,
                                    "life": 0.34,
                                    "hue": ball["hue"],
                                    "kind": "bounce",
                                })
                                for sp_i in range(10):
                                    spread = float(rng.uniform(-0.95, 0.95))
                                    base_a = math.atan2(ny, nx) + spread
                                    sp_v = float(rng.uniform(0.35, 1.05))
                                    particles.append({
                                        "x": cx_hit,
                                        "y": cy_hit,
                                        "vx": sp_v * math.cos(base_a),
                                        "vy": sp_v * math.sin(base_a),
                                        "age": 0.0,
                                        "life": float(rng.uniform(0.24, 0.48)),
                                        "size": float(rng.uniform(3.0, 6.5)),
                                        "hue": ball["hue"],
                                        "kind": "spark",
                                    })
                else:
                    # All rings broken: soft outer bounding containment box so orb dances in arena
                    bound = 0.96 - ball["r"]
                    if abs(ball["x"]) > bound:
                        ball["x"] = math.copysign(bound, ball["x"])
                        ball["vx"] = -ball["vx"] * 0.92
                    if abs(ball["y"]) > bound:
                        ball["y"] = math.copysign(bound, ball["y"])
                        ball["vy"] = -ball["vy"] * 0.92

            # Update particles & shockwaves
            alive_particles = []
            for pt in particles:
                pt["age"] += dt
                if pt["age"] < pt["life"]:
                    pt["vy"] += 0.65 * dt
                    pt["vx"] *= (1.0 - 1.2 * dt)
                    pt["vy"] *= (1.0 - 1.2 * dt)
                    pt["x"] += pt["vx"] * dt
                    pt["y"] += pt["vy"] * dt
                    alive_particles.append(pt)
            particles = alive_particles

            alive_sw = []
            for sw in shockwaves:
                sw["age"] += dt
                if sw["age"] < sw["life"]:
                    alive_sw.append(sw)
            shockwaves = alive_sw

        # Record smooth trail once per 60fps frame
        for ball in balls:
            ball["trail"].append((ball["x"], ball["y"], ball["hue"]))
            if len(ball["trail"]) > 44:
                ball["trail"].pop(0)

        lead_spd = max((math.hypot(b["vx"], b["vy"]) for b in balls), default=0.0)
        speed_mult = lead_spd / 0.90
        rings_left = num_rings - rings_broken

        frames.append({
            "t": t_frame,
            "rings": [
                {
                    "r": r["r"],
                    "theta": r["theta"],
                    "gap_half": r["gap_half"],
                    "hue": r["hue"],
                    "alive": r["alive"],
                    "flash": r["flash"],
                }
                for r in rings
            ],
            "balls": [
                {
                    "x": b["x"],
                    "y": b["y"],
                    "r": b["r"],
                    "hue": b["hue"],
                    "trail": list(b["trail"]),
                }
                for b in balls
            ],
            "particles": [
                {
                    "x": pt["x"],
                    "y": pt["y"],
                    "alpha": max(0.0, 1.0 - pt["age"] / pt["life"]),
                    "size": pt["size"],
                    "hue": pt["hue"],
                    "kind": pt["kind"],
                }
                for pt in particles
            ],
            "shockwaves": [
                {
                    "x": sw["x"],
                    "y": sw["y"],
                    "r": sw["r"] + (sw["max_r"] - sw["r"]) * (sw["age"] / sw["life"]) ** 0.6,
                    "alpha": max(0.0, 1.0 - sw["age"] / sw["life"]),
                    "hue": sw["hue"],
                    "kind": sw["kind"],
                }
                for sw in shockwaves
            ],
            "hud": {
                "telemetry": f"RINGS LEFT: {rings_left}/{num_rings}   •   BOUNCES: {total_bounces}   •   {speed_mult:.2f}x",
                "rings_broken": rings_broken,
                "rings_total": num_rings,
                "bounces": total_bounces,
                "victory": victory_triggered,
                "victory_label": f"ALL {num_rings} RINGS CLEARED IN {victory_time:.2f}s!" if victory_time else "",
            },
        })

    return SimResult(
        mode="escape_rings",
        fps=fps,
        duration_sec=duration_sec,
        total_frames=total_frames,
        frames=frames,
        events=events,
        summary={
            "rings_broken": rings_broken,
            "num_rings": num_rings,
            "total_bounces": total_bounces,
            "victory_time": victory_time,
            "event_count": len(events),
        },
    )


# =============================================================================
# MODE 2: MARBLE RACE (6 LABELED RACERS, PEGBOARD, RAMPS, SPINNERS, FUNNEL)
# =============================================================================

MARBLE_ROSTER = [
    ("SOLAR", (255, 72, 118), "01"),
    ("CYAN", (0, 229, 255), "02"),
    ("AMBER", (255, 184, 28), "03"),
    ("MINT", (44, 255, 148), "04"),
    ("VIOLET", (184, 102, 255), "05"),
    ("CORAL", (255, 122, 51), "06"),
]


def simulate_marble_race(config: Dict[str, Any]) -> SimResult:
    fps = int(config.get("fps", 60))
    duration_sec = float(config.get("duration_sec", 15.0))
    total_frames = int(round(fps * duration_sec))
    seed = int(config.get("seed", 404))
    p = config.get("sim_params", {})

    gravity = float(p.get("gravity", 1.18))
    marble_r = float(p.get("marble_radius", 0.068))
    substeps = 8
    dt_frame = 1.0 / fps
    dt = dt_frame / substeps
    rng = np.random.default_rng(seed)

    finish_y = 3.55

    # Build multi-tier obstacle course in x in [-0.95, 0.95], y in [0.0, 3.85]
    pegs: List[Dict[str, Any]] = []
    # Tier 1: Staggered glowing Galton pegboard (5 rows)
    for row in range(5):
        y_peg = 0.42 + row * 0.18
        cols = 6 if (row % 2 == 0) else 5
        span = 1.48 if cols == 6 else 1.24
        for col in range(cols):
            x_peg = -span * 0.5 + (col / max(1, cols - 1)) * span
            pegs.append({"x": x_peg, "y": y_peg, "r": 0.032, "flash": 0.0, "col": col})

    # Tier 3: Diamond deflector pegs in lower chute
    for px, py in [(-0.46, 2.25), (0.0, 2.15), (0.46, 2.25), (-0.25, 2.58), (0.25, 2.58), (0.0, 2.86)]:
        pegs.append({"x": px, "y": py, "r": 0.038, "flash": 0.0, "col": int((px + 1.0) * 4)})

    # Static angled ramps & converging finish funnel walls
    segments: List[Tuple[float, float, float, float, str]] = [
        # Tier 2 funnel-in ramps
        (-0.96, 1.28, -0.34, 1.54, "ramp"),
        (0.96, 1.28, 0.34, 1.54, "ramp"),
        # Tier 3 zigzag guide rails
        (-0.96, 1.98, -0.26, 2.16, "ramp"),
        (0.96, 2.34, 0.22, 2.52, "ramp"),
        (-0.96, 2.68, -0.28, 2.90, "ramp"),
        # Tier 4 converging glass finish funnel
        (-0.96, 3.04, -0.22, 3.44, "funnel"),
        (0.96, 3.04, 0.22, 3.44, "funnel"),
        (-0.22, 3.44, -0.22, 3.82, "funnel"),
        (0.22, 3.44, 0.22, 3.82, "funnel"),
    ]

    # Counter-rotating 4-blade mechanical spinners
    spinners = [
        {"cx": -0.32, "cy": 1.72, "len": 0.26, "theta": 0.2, "omega": 2.9, "color": (0, 229, 255)},
        {"cx": 0.32, "cy": 1.72, "len": 0.26, "theta": 1.1, "omega": -2.9, "color": (255, 72, 118)},
        {"cx": 0.0, "cy": 2.38, "len": 0.24, "theta": 0.6, "omega": 3.2, "color": (255, 184, 28)},
    ]

    # Spawn 6 marbles in staggered starting gate at top
    marbles: List[Dict[str, Any]] = []
    start_xs = np.linspace(-0.62, 0.62, len(MARBLE_ROSTER))
    order = rng.permutation(len(MARBLE_ROSTER))
    for slot_i, roster_i in enumerate(order):
        name, color, tag = MARBLE_ROSTER[int(roster_i)]
        marbles.append({
            "id": int(roster_i),
            "name": name,
            "color": color,
            "tag": tag,
            "x": float(start_xs[slot_i]) + float(rng.uniform(-0.02, 0.02)),
            "y": 0.14 + (slot_i % 2) * 0.055,
            "vx": float(rng.uniform(-0.18, 0.18)),
            "vy": float(rng.uniform(0.05, 0.16)),
            "r": marble_r,
            "trail": [],
            "finished_t": None,
            "stuck_timer": 0.0,
        })

    particles: List[Dict[str, Any]] = []
    events: List[AudioEvent] = []
    frames: List[Dict[str, Any]] = []

    cam_y = 0.85
    winner_name = None
    winner_time = None

    for f_idx in range(total_frames):
        t_frame = f_idx * dt_frame

        for sub in range(substeps):
            t_now = t_frame + sub * dt

            for peg in pegs:
                peg["flash"] = max(0.0, peg["flash"] - dt * 5.0)
            for sp in spinners:
                sp["theta"] += sp["omega"] * dt

            # Integrate marbles
            for m in marbles:
                m["vy"] += gravity * dt
                # Slight air drag to keep pack racing smoothly
                m["vx"] *= (1.0 - 0.18 * dt)
                m["vy"] *= (1.0 - 0.12 * dt)
                # Cap terminal speed so pegboard collisions stay clear & dramatic
                spd = math.hypot(m["vx"], m["vy"])
                if spd > 1.65:
                    m["vx"] *= 1.65 / spd
                    m["vy"] *= 1.65 / spd
                m["x"] += m["vx"] * dt
                m["y"] += m["vy"] * dt

                # Anti-stall nudge if marble ever balances on a peg crest
                if m["finished_t"] is None and spd < 0.09:
                    m["stuck_timer"] += dt
                    if m["stuck_timer"] > 0.18:
                        m["vx"] += float(rng.choice([-1.0, 1.0])) * 0.36
                        m["vy"] += 0.22
                        m["stuck_timer"] = 0.0
                else:
                    m["stuck_timer"] = 0.0

                # Side arena walls
                if m["x"] - m["r"] < -0.96:
                    m["x"] = -0.96 + m["r"]
                    m["vx"] = abs(m["vx"]) * 0.78
                elif m["x"] + m["r"] > 0.96:
                    m["x"] = 0.96 - m["r"]
                    m["vx"] = -abs(m["vx"]) * 0.78

                # Floor catcher well below finish line
                if m["y"] + m["r"] > 3.82:
                    m["y"] = 3.82 - m["r"]
                    m["vy"] = -abs(m["vy"]) * 0.35
                    m["vx"] *= 0.85

                # Peg collisions
                for peg in pegs:
                    dx = m["x"] - peg["x"]
                    dy = m["y"] - peg["y"]
                    min_d = m["r"] + peg["r"]
                    d2 = dx * dx + dy * dy
                    if d2 < min_d * min_d and d2 > 1e-10:
                        d = math.sqrt(d2)
                        nx, ny = dx / d, dy / d
                        m["x"] = peg["x"] + nx * (min_d + 1e-4)
                        m["y"] = peg["y"] + ny * (min_d + 1e-4)
                        vn = m["vx"] * nx + m["vy"] * ny
                        if vn < 0.0:
                            m["vx"] -= 1.68 * vn * nx
                            m["vy"] -= 1.68 * vn * ny
                            # Tiny asymmetric bounce scatter so marbles fan out naturally
                            m["vx"] += float(rng.uniform(-0.07, 0.07))
                            peg["flash"] = 1.0
                            intensity = float(np.clip(abs(vn) / 1.1, 0.3, 0.95))
                            events.append((t_now, "peg_tick", intensity, peg["col"] + m["id"]))
                            if len(particles) < 160:
                                for _ in range(4):
                                    pa = float(rng.uniform(0, 2.0 * math.pi))
                                    pv = float(rng.uniform(0.25, 0.85))
                                    particles.append({
                                        "x": peg["x"] + nx * peg["r"],
                                        "y": peg["y"] + ny * peg["r"],
                                        "vx": pv * math.cos(pa),
                                        "vy": pv * math.sin(pa),
                                        "age": 0.0,
                                        "life": 0.28,
                                        "color": m["color"],
                                        "size": 4.2,
                                    })

                # Static ramp / funnel segment collisions
                for ax, ay, bx, by, _kind in segments:
                    cx, cy, _ = _closest_point_on_segment(m["x"], m["y"], ax, ay, bx, by)
                    dx = m["x"] - cx
                    dy = m["y"] - cy
                    min_d = m["r"] + 0.018
                    d2 = dx * dx + dy * dy
                    if d2 < min_d * min_d and d2 > 1e-10:
                        d = math.sqrt(d2)
                        nx, ny = dx / d, dy / d
                        m["x"] = cx + nx * (min_d + 1e-4)
                        m["y"] = cy + ny * (min_d + 1e-4)
                        vn = m["vx"] * nx + m["vy"] * ny
                        if vn < 0.0:
                            m["vx"] -= 1.52 * vn * nx
                            m["vy"] -= 1.52 * vn * ny

                # Spinning turbine blade collisions (2 crossed bars = 4 blades)
                for sp in spinners:
                    for offset_ang in (0.0, math.pi * 0.5):
                        a = sp["theta"] + offset_ang
                        dx_b = math.cos(a) * sp["len"]
                        dy_b = math.sin(a) * sp["len"]
                        ax, ay = sp["cx"] - dx_b, sp["cy"] - dy_b
                        bx, by = sp["cx"] + dx_b, sp["cy"] + dy_b
                        cx, cy, _ = _closest_point_on_segment(m["x"], m["y"], ax, ay, bx, by)
                        dx = m["x"] - cx
                        dy = m["y"] - cy
                        min_d = m["r"] + 0.022
                        d2 = dx * dx + dy * dy
                        if d2 < min_d * min_d and d2 > 1e-10:
                            d = math.sqrt(d2)
                            nx, ny = dx / d, dy / d
                            m["x"] = cx + nx * (min_d + 1e-4)
                            m["y"] = cy + ny * (min_d + 1e-4)
                            # Blade linear velocity at contact point
                            rx, ry = cx - sp["cx"], cy - sp["cy"]
                            bvx = -sp["omega"] * ry
                            bvy = sp["omega"] * rx
                            rvx = m["vx"] - bvx
                            rvy = m["vy"] - bvy
                            rvn = rvx * nx + rvy * ny
                            if rvn < 0.0:
                                m["vx"] -= 1.65 * rvn * nx
                                m["vy"] -= 1.65 * rvn * ny
                                events.append((t_now, "peg_tick", 0.72, 7 + m["id"]))

                # Check finish line crossing
                if m["finished_t"] is None and m["y"] >= finish_y:
                    m["finished_t"] = t_now
                    if winner_name is None:
                        winner_name = m["name"]
                        winner_time = t_now
                        events.append((t_now, "win_fanfare", 1.0, 0))
                        for c_i in range(45):
                            ca = (c_i / 45.0) * 2.0 * math.pi
                            cv = float(rng.uniform(0.4, 1.5))
                            particles.append({
                                "x": m["x"],
                                "y": finish_y,
                                "vx": cv * math.cos(ca),
                                "vy": cv * math.sin(ca) - 0.3,
                                "age": 0.0,
                                "life": 0.95,
                                "color": m["color"],
                                "size": 6.5,
                            })
                    else:
                        events.append((t_now, "ring_break", 0.65, 4 + m["id"]))

            # Marble-vs-marble elastic collisions
            n_m = len(marbles)
            for i in range(n_m):
                mi = marbles[i]
                for j in range(i + 1, n_m):
                    mj = marbles[j]
                    dx = mj["x"] - mi["x"]
                    dy = mj["y"] - mi["y"]
                    min_d = mi["r"] + mj["r"]
                    d2 = dx * dx + dy * dy
                    if d2 < min_d * min_d and d2 > 1e-10:
                        d = math.sqrt(d2)
                        nx, ny = dx / d, dy / d
                        overlap = 0.5 * (min_d - d)
                        mi["x"] -= nx * overlap
                        mi["y"] -= ny * overlap
                        mj["x"] += nx * overlap
                        mj["y"] += ny * overlap
                        rvx = mj["vx"] - mi["vx"]
                        rvy = mj["vy"] - mi["vy"]
                        rvn = rvx * nx + rvy * ny
                        if rvn < 0.0:
                            imp = -0.92 * rvn
                            mi["vx"] -= imp * nx
                            mi["vy"] -= imp * ny
                            mj["vx"] += imp * nx
                            mj["vy"] += imp * ny
                            if abs(rvn) > 0.25:
                                events.append((t_now, "marble_clack", min(0.85, abs(rvn)), (i + j) % 10))

            # Update sparks
            alive_p = []
            for pt in particles:
                pt["age"] += dt
                if pt["age"] < pt["life"]:
                    pt["vy"] += 0.55 * dt
                    pt["x"] += pt["vx"] * dt
                    pt["y"] += pt["vy"] * dt
                    alive_p.append(pt)
            particles = alive_p

        # Smooth camera follows leading pack with subtle lookahead
        sorted_m = sorted(
            marbles,
            key=lambda m: (0 if m["finished_t"] is not None else 1,
                           m["finished_t"] if m["finished_t"] is not None else -m["y"]),
        )
        lead_y = sorted_m[0]["y"]
        pack_y = 0.65 * lead_y + 0.35 * sorted_m[min(2, len(sorted_m) - 1)]["y"]
        target_cam_y = float(np.clip(pack_y + 0.16, 0.92, 2.86))
        cam_y += (target_cam_y - cam_y) * 0.12

        for m in marbles:
            m["trail"].append((m["x"], m["y"]))
            if len(m["trail"]) > 18:
                m["trail"].pop(0)

        leaderboard = [
            {
                "rank": idx + 1,
                "name": m["name"],
                "tag": m["tag"],
                "color": m["color"],
                "progress": float(np.clip(m["y"] / finish_y, 0.0, 1.0)),
                "finished": m["finished_t"] is not None,
            }
            for idx, m in enumerate(sorted_m)
        ]

        leader = leaderboard[0]
        frames.append({
            "t": t_frame,
            "cam_y": cam_y,
            "finish_y": finish_y,
            "pegs": [{"x": pg["x"], "y": pg["y"], "r": pg["r"], "flash": pg["flash"]} for pg in pegs],
            "segments": segments,
            "spinners": [
                {"cx": sp["cx"], "cy": sp["cy"], "len": sp["len"], "theta": sp["theta"], "color": sp["color"]}
                for sp in spinners
            ],
            "marbles": [
                {
                    "x": m["x"],
                    "y": m["y"],
                    "r": m["r"],
                    "color": m["color"],
                    "tag": m["tag"],
                    "name": m["name"],
                    "trail": list(m["trail"]),
                }
                for m in marbles
            ],
            "particles": [
                {
                    "x": pt["x"],
                    "y": pt["y"],
                    "alpha": max(0.0, 1.0 - pt["age"] / pt["life"]),
                    "color": pt["color"],
                    "size": pt["size"],
                }
                for pt in particles
            ],
            "leaderboard": leaderboard,
            "hud": {
                "telemetry": (
                    f"WINNER: {winner_name} ({winner_time:.2f}s)"
                    if winner_name
                    else f"LEADER: #{leader['tag']} {leader['name']}   •   {int(leader['progress']*100)}%   •   {t_frame:.1f}s"
                ),
                "winner": winner_name,
            },
        })

    return SimResult(
        mode="marble_race",
        fps=fps,
        duration_sec=duration_sec,
        total_frames=total_frames,
        frames=frames,
        events=events,
        summary={
            "winner": winner_name,
            "winner_time": winner_time,
            "final_order": [m["name"] for m in sorted_m],
            "event_count": len(events),
        },
    )


# =============================================================================
# MODE 3: CROWD BOTTLENECK (350 AGENTS — NO BAFFLE VS BAFFLE PILLAR)
# =============================================================================

def _init_chamber_agents(n_agents: int, rng: np.random.Generator) -> Tuple[np.ndarray, np.ndarray]:
    """Place agents cleanly in a compact packed crowd on the left side of the chamber."""
    cols = 14
    rows = int(math.ceil(n_agents / cols))
    xs = np.linspace(0.06, 0.56, cols)
    ys = np.linspace(0.09, 0.91, rows)
    grid_x, grid_y = np.meshgrid(xs, ys)
    pos = np.stack([grid_x.ravel()[:n_agents], grid_y.ravel()[:n_agents]], axis=1)
    pos += rng.uniform(-0.010, 0.010, size=pos.shape)
    pos[:, 0] = np.clip(pos[:, 0], 0.045, 0.58)
    pos[:, 1] = np.clip(pos[:, 1], 0.07, 0.93)
    vel = np.zeros_like(pos)
    return pos.astype(np.float64), vel.astype(np.float64)


def _step_chamber(
    pos: np.ndarray,
    vel: np.ndarray,
    exited: np.ndarray,
    has_pillar: bool,
    dt: float,
    wall_x: float,
    door_y0: float,
    door_y1: float,
    pillar_xy: Tuple[float, float],
    pillar_r: float,
) -> Tuple[np.ndarray, int]:
    """Vectorized social-force crowd step with authentic high-pressure arching friction."""
    r_agent = 0.0185
    min_dist = 2.0 * r_agent

    # Goal attraction: rush toward narrow doorway gap (or accelerate cleanly once past exit)
    door_cy = 0.5 * (door_y0 + door_y1)
    goal = np.empty_like(pos)
    past = pos[:, 0] >= wall_x - 0.008
    goal[~past, 0] = wall_x + 0.035
    goal[~past, 1] = np.clip(pos[~past, 1], door_y0 + 0.015, door_y1 - 0.015)
    far = (~past) & (pos[:, 0] < wall_x - 0.12)
    goal[far, 1] = 0.45 * goal[far, 1] + 0.55 * door_cy
    goal[past, 0] = 1.25
    goal[past, 1] = pos[past, 1] * 0.85 + door_cy * 0.15

    # In Chamber B, the baffle pillar splits incoming rush into two orderly low-pressure streams
    if has_pillar:
        px, py = pillar_xy
        to_p = pos - np.array([px, py])
        d_p = np.hypot(to_p[:, 0], to_p[:, 1])
        near_p = (~past) & (pos[:, 0] < px + pillar_r * 1.1) & (d_p < pillar_r + 0.16)
        go_up = pos[:, 1] < py
        goal[near_p & go_up, 1] = np.minimum(goal[near_p & go_up, 1], py - pillar_r - 0.045)
        goal[near_p & (~go_up), 1] = np.maximum(goal[near_p & (~go_up), 1], py + pillar_r + 0.045)

    to_goal = goal - pos
    dist_g = np.hypot(to_goal[:, 0], to_goal[:, 1])[:, None] + 1e-6
    # Authentic Helbing Faster-Is-Slower regime: eager rush builds high arch pressure without baffle
    desired_speed = np.where(past, 0.36, 0.145 if not has_pillar else 0.165)[:, None]
    desired_vel = (to_goal / dist_g) * desired_speed
    force = (desired_vel - vel) * 5.8

    # Pairwise repulsion + Helbing tangential jam friction under compression
    dx = pos[:, 0:1] - pos[:, 0:1].T
    dy = pos[:, 1:2] - pos[:, 1:2].T
    d2 = dx * dx + dy * dy
    np.fill_diagonal(d2, 99.0)

    cutoff = min_dist * 1.50
    mask = d2 < (cutoff * cutoff)
    d = np.sqrt(np.where(mask, d2, 1.0))
    nx = np.where(mask, dx / (d + 1e-6), 0.0)
    ny = np.where(mask, dy / (d + 1e-6), 0.0)

    overlap = np.maximum(0.0, min_dist - d) * mask
    soft_rep = np.maximum(0.0, cutoff - d) * mask

    f_norm = 68.0 * overlap + 3.4 * soft_rep
    fx = np.sum(f_norm * nx, axis=1)
    fy = np.sum(f_norm * ny, axis=1)

    # Strong tangential contact friction under compression creates real doorway arch clogging
    # in Chamber A, while Chamber B's pillar reduces upstream radial force chains
    in_contact = overlap > 0.0
    if np.any(in_contact):
        tx = -ny
        ty = nx
        dvx = vel[:, 0:1].T - vel[:, 0:1]
        dvy = vel[:, 1:2].T - vel[:, 1:2]
        vt = (dvx * tx + dvy * ty) * in_contact
        fric_coeff = 62.0 if not has_pillar else 14.0
        f_fric = fric_coeff * overlap * vt
        fx += np.sum(f_fric * tx, axis=1)
        fy += np.sum(f_fric * ty, axis=1)

    force[:, 0] += fx
    force[:, 1] += fy

    # Local compression pressure per agent for glowing heatmap (0=cyan -> 0.5=amber -> 1=crimson)
    pressure = np.clip(np.sum(overlap, axis=1) * 58.0, 0.0, 1.0)

    # Doorway arch congestion damping in Chamber A when agents pile up right against the narrow jambs
    if not has_pillar:
        in_throat = (~past) & (pos[:, 0] > wall_x - 0.14) & (np.abs(pos[:, 1] - door_cy) < 0.22)
        jam_drag = np.where(in_throat & (pressure > 0.22), 0.72, 1.0)
        vel[:, 0] *= jam_drag
        vel[:, 1] *= jam_drag

    # Pillar collision (Chamber B)
    if has_pillar:
        px, py = pillar_xy
        pdx = pos[:, 0] - px
        pdy = pos[:, 1] - py
        pd = np.hypot(pdx, pdy) + 1e-6
        p_min = pillar_r + r_agent
        hit_p = pd < p_min
        if np.any(hit_p):
            pnx = pdx[hit_p] / pd[hit_p]
            pny = pdy[hit_p] / pd[hit_p]
            pos[hit_p, 0] = px + pnx * p_min
            pos[hit_p, 1] = py + pny * p_min
            vn = vel[hit_p, 0] * pnx + vel[hit_p, 1] * pny
            vel[hit_p, 0] -= np.minimum(0.0, vn) * pnx * 1.08
            vel[hit_p, 1] -= np.minimum(0.0, vn) * pny * 1.08

    # Integrate velocity & position
    vel += force * dt
    spd = np.hypot(vel[:, 0], vel[:, 1])
    max_v = np.where(past, 0.42, 0.18 if not has_pillar else 0.21)
    too_fast = spd > max_v
    if np.any(too_fast):
        scale = max_v[too_fast] / (spd[too_fast] + 1e-6)
        vel[too_fast, 0] *= scale
        vel[too_fast, 1] *= scale

    pos += vel * dt

    # Chamber outer boundaries (top, bottom, left)
    pos[:, 0] = np.maximum(0.03 + r_agent, pos[:, 0])
    pos[:, 1] = np.clip(pos[:, 1], 0.04 + r_agent, 0.96 - r_agent)

    # Narrow doorway partition wall at x = wall_x
    wall_thick = 0.017
    in_wall_x = np.abs(pos[:, 0] - wall_x) < (wall_thick + r_agent)
    outside_door = (pos[:, 1] < door_y0 + r_agent) | (pos[:, 1] > door_y1 - r_agent)
    hit_wall = in_wall_x & outside_door
    if np.any(hit_wall):
        left_side = pos[hit_wall, 0] <= wall_x
        idx_hit = np.where(hit_wall)[0]
        idx_l = idx_hit[left_side]
        idx_r = idx_hit[~left_side]
        if len(idx_l):
            pos[idx_l, 0] = wall_x - wall_thick - r_agent
            vel[idx_l, 0] = np.minimum(0.0, vel[idx_l, 0])
            if not has_pillar:
                vel[idx_l, 1] *= 0.80
        if len(idx_r):
            pos[idx_r, 0] = wall_x + wall_thick + r_agent
            vel[idx_r, 0] = np.maximum(0.0, vel[idx_r, 0])

    # Doorway rounded jamb corners
    for jy in (door_y0, door_y1):
        jdx = pos[:, 0] - wall_x
        jdy = pos[:, 1] - jy
        jd = np.hypot(jdx, jdy) + 1e-6
        j_min = wall_thick + r_agent
        hit_j = jd < j_min
        if np.any(hit_j):
            jnx = jdx[hit_j] / jd[hit_j]
            jny = jdy[hit_j] / jd[hit_j]
            pos[hit_j, 0] = wall_x + jnx * j_min
            pos[hit_j, 1] = jy + jny * j_min
            vn = vel[hit_j, 0] * jnx + vel[hit_j, 1] * jny
            vel[hit_j, 0] -= np.minimum(0.0, vn) * jnx * 1.05
            vel[hit_j, 1] -= np.minimum(0.0, vn) * jny * 1.05

    # Count newly exited agents crossing the laser sensor line
    newly_exited = (~exited) & (pos[:, 0] > wall_x + 0.028)
    count_new = int(np.sum(newly_exited))
    if count_new:
        exited[newly_exited] = True

    pos[:, 0] = np.minimum(1.12, pos[:, 0])
    return pressure, count_new


def simulate_crowd_bottleneck(config: Dict[str, Any]) -> SimResult:
    fps = int(config.get("fps", 60))
    duration_sec = float(config.get("duration_sec", 15.0))
    total_frames = int(round(fps * duration_sec))
    seed = int(config.get("seed", 77))
    p = config.get("sim_params", {})

    total_agents = int(p.get("num_agents", 350))
    n_per_chamber = max(60, total_agents // 2)
    substeps = 3
    dt_frame = 1.0 / fps
    dt = dt_frame / substeps

    wall_x = 0.72
    door_y0, door_y1 = 0.435, 0.565
    pillar_xy = (0.605, 0.52)  # Classic Helbing slightly asymmetric baffle pillar!
    pillar_r = 0.052

    rng_a = np.random.default_rng(seed)
    pos_a, vel_a = _init_chamber_agents(n_per_chamber, rng_a)
    pos_b, vel_b = pos_a.copy(), vel_a.copy()
    exited_a = np.zeros(n_per_chamber, dtype=bool)
    exited_b = np.zeros(n_per_chamber, dtype=bool)

    events: List[AudioEvent] = []
    frames: List[Dict[str, Any]] = []
    exit_count_a = 0
    exit_count_b = 0
    done_b_time = None
    whoosh_cooldown = 0.0

    for f_idx in range(total_frames):
        t_frame = f_idx * dt_frame
        press_a = np.zeros(n_per_chamber)
        press_b = np.zeros(n_per_chamber)

        for sub in range(substeps):
            t_now = t_frame + sub * dt
            press_a, new_a = _step_chamber(
                pos_a, vel_a, exited_a, False, dt, wall_x, door_y0, door_y1, pillar_xy, pillar_r
            )
            press_b, new_b = _step_chamber(
                pos_b, vel_b, exited_b, True, dt, wall_x, door_y0, door_y1, pillar_xy, pillar_r
            )
            exit_count_a += new_a
            exit_count_b += new_b

            if new_b > 0:
                events.append((t_now, "crowd_exit", 0.65, 5 + (exit_count_b % 8)))
            if new_a > 0:
                events.append((t_now, "crowd_exit", 0.45, exit_count_a % 5))

            whoosh_cooldown = max(0.0, whoosh_cooldown - dt)
            if (new_b >= 2) and whoosh_cooldown <= 0.0:
                events.append((t_now, "crowd_whoosh", 0.62, 4))
                whoosh_cooldown = 1.4

            if done_b_time is None and exit_count_b >= int(n_per_chamber * 0.90):
                done_b_time = t_now
                events.append((t_now, "win_fanfare", 0.95, 0))

        delta_pct = int(round(((exit_count_b - exit_count_a) / max(1, exit_count_a)) * 100))
        frames.append({
            "t": t_frame,
            "wall_x": wall_x,
            "door_y0": door_y0,
            "door_y1": door_y1,
            "pillar_xy": pillar_xy,
            "pillar_r": pillar_r,
            "n_per_chamber": n_per_chamber,
            "chamber_a": {
                "pos": pos_a.astype(np.float32).copy(),
                "vel": vel_a.astype(np.float32).copy(),
                "pressure": press_a.astype(np.float32).copy(),
                "exited": exit_count_a,
            },
            "chamber_b": {
                "pos": pos_b.astype(np.float32).copy(),
                "vel": vel_b.astype(np.float32).copy(),
                "pressure": press_b.astype(np.float32).copy(),
                "exited": exit_count_b,
            },
            "hud": {
                "telemetry": f"NO PILLAR: {exit_count_a}/{n_per_chamber}   •   BAFFLE: {exit_count_b}/{n_per_chamber}",
                "delta_pct": delta_pct,
                "exit_a": exit_count_a,
                "exit_b": exit_count_b,
            },
        })

    return SimResult(
        mode="crowd_bottleneck",
        fps=fps,
        duration_sec=duration_sec,
        total_frames=total_frames,
        frames=frames,
        events=events,
        summary={
            "total_agents": n_per_chamber * 2,
            "exited_no_pillar": exit_count_a,
            "exited_with_baffle": exit_count_b,
            "baffle_advantage_pct": int(round(((exit_count_b - exit_count_a) / max(1, exit_count_a)) * 100)),
            "event_count": len(events),
        },
    )


# =============================================================================
# MODE 4: SORTING BATTLE (4-WAY / 2-WAY REAL ALGORITHM RACE)
# =============================================================================

def _gen_quicksort(arr: List[int]) -> Generator[Tuple[str, int, int], None, None]:
    def _qs(lo: int, hi: int) -> Generator[Tuple[str, int, int], None, None]:
        if lo >= hi:
            return
        pivot = arr[hi]
        i = lo
        for j in range(lo, hi):
            yield ("compare", j, hi)
            if arr[j] <= pivot:
                if i != j:
                    arr[i], arr[j] = arr[j], arr[i]
                    yield ("swap", i, j)
                i += 1
        if i != hi:
            arr[i], arr[hi] = arr[hi], arr[i]
            yield ("swap", i, hi)
        yield from _qs(lo, i - 1)
        yield from _qs(i + 1, hi)

    yield from _qs(0, len(arr) - 1)


def _gen_mergesort(arr: List[int]) -> Generator[Tuple[str, int, int], None, None]:
    def _ms(lo: int, hi: int) -> Generator[Tuple[str, int, int], None, None]:
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        yield from _ms(lo, mid)
        yield from _ms(mid, hi)
        left = arr[lo:mid]
        right = arr[mid:hi]
        i = j = 0
        k = lo
        while i < len(left) and j < len(right):
            yield ("compare", lo + i, mid + j)
            if left[i] <= right[j]:
                arr[k] = left[i]
                i += 1
            else:
                arr[k] = right[j]
                j += 1
            yield ("swap", k, k)
            k += 1
        while i < len(left):
            arr[k] = left[i]
            yield ("swap", k, k)
            i += 1
            k += 1
        while j < len(right):
            arr[k] = right[j]
            yield ("swap", k, k)
            j += 1
            k += 1

    yield from _ms(0, len(arr))


def _gen_insertion(arr: List[int]) -> Generator[Tuple[str, int, int], None, None]:
    for i in range(1, len(arr)):
        j = i
        while j > 0:
            yield ("compare", j - 1, j)
            if arr[j - 1] > arr[j]:
                arr[j - 1], arr[j] = arr[j], arr[j - 1]
                yield ("swap", j - 1, j)
                j -= 1
            else:
                break


def _gen_bubble(arr: List[int]) -> Generator[Tuple[str, int, int], None, None]:
    n = len(arr)
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            yield ("compare", j, j + 1)
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                yield ("swap", j, j + 1)
                swapped = True
        if not swapped:
            break


def simulate_sorting_battle(config: Dict[str, Any]) -> SimResult:
    fps = int(config.get("fps", 60))
    duration_sec = float(config.get("duration_sec", 15.0))
    total_frames = int(round(fps * duration_sec))
    seed = int(config.get("seed", 99))
    p = config.get("sim_params", {})

    layout = str(p.get("battle_layout", "4way"))
    n_bars = int(p.get("num_bars", 48 if layout == "4way" else 64))
    ops_per_frame = int(p.get("ops_per_frame", 2))

    rng = np.random.default_rng(seed)
    base_arr = [int(v) for v in rng.permutation(np.arange(1, n_bars + 1))]

    specs = [
        ("QUICKSORT", (34, 230, 255), _gen_quicksort),
        ("MERGESORT", (44, 255, 155), _gen_mergesort),
        ("INSERTION", (255, 184, 48), _gen_insertion),
        ("BUBBLE", (255, 61, 154), _gen_bubble),
    ]
    if layout == "2way":
        specs = [specs[0], specs[3]]

    algos: List[Dict[str, Any]] = []
    for idx, (name, color, gen_fn) in enumerate(specs):
        arr_copy = list(base_arr)
        algos.append({
            "id": idx,
            "name": name,
            "color": color,
            "arr": arr_copy,
            "gen": gen_fn(arr_copy),
            "ops": 0,
            "swaps": 0,
            "active": [],
            "done": False,
            "done_t": None,
            "rank": None,
            "sweep_idx": 0,
        })

    events: List[AudioEvent] = []
    frames: List[Dict[str, Any]] = []
    dt_frame = 1.0 / fps
    finish_rank = 0

    for f_idx in range(total_frames):
        t_frame = f_idx * dt_frame
        frame_sound_emitted = False

        for algo in algos:
            algo["active"] = []
            if not algo["done"]:
                for step_i in range(ops_per_frame):
                    try:
                        kind, i, j = next(algo["gen"])
                        algo["ops"] += 1
                        if kind == "swap":
                            algo["swaps"] += 1
                        algo["active"] = [i, j]
                        # Emit crisp musical note pitched by bar height
                        if not frame_sound_emitted and (kind == "swap" or step_i == 0):
                            val = algo["arr"][min(i, n_bars - 1)]
                            note_idx = int((val / n_bars) * 12)
                            events.append((t_frame + step_i * 0.004, "swap_blip", 0.58, note_idx))
                            frame_sound_emitted = True
                    except StopIteration:
                        algo["done"] = True
                        algo["done_t"] = t_frame
                        finish_rank += 1
                        algo["rank"] = finish_rank
                        if finish_rank == 1:
                            events.append((t_frame, "win_fanfare", 0.95, 0))
                        else:
                            events.append((t_frame, "ring_break", 0.72, 4 + finish_rank * 2))
                        break
            else:
                # Luminous verification sweep left-to-right across completed bars
                if algo["sweep_idx"] < n_bars:
                    algo["sweep_idx"] = min(n_bars, algo["sweep_idx"] + 2)
                    note_idx = int((algo["sweep_idx"] / n_bars) * 12)
                    if algo["sweep_idx"] % 4 == 0:
                        events.append((t_frame, "peg_tick", 0.55, note_idx))

        done_count = sum(1 for a in algos if a["done"])
        first_algo = next((a for a in algos if a["rank"] == 1), None)
        frames.append({
            "t": t_frame,
            "layout": layout,
            "n_bars": n_bars,
            "panels": [
                {
                    "name": a["name"],
                    "color": a["color"],
                    "arr": list(a["arr"]),
                    "active": list(a["active"]),
                    "ops": a["ops"],
                    "swaps": a["swaps"],
                    "done": a["done"],
                    "done_t": a["done_t"],
                    "rank": a["rank"],
                    "sweep_idx": a["sweep_idx"],
                }
                for a in algos
            ],
            "hud": {
                "telemetry": (
                    f"1ST: {first_algo['name']} ({first_algo['done_t']:.2f}s)   •   FINISHED: {done_count}/{len(algos)}"
                    if first_algo
                    else f"SORTING {n_bars} BARS   •   LIVE OPS RACE   •   {t_frame:.1f}s"
                ),
                "done_count": done_count,
                "first_name": first_algo["name"] if first_algo else None,
            },
        })

    return SimResult(
        mode="sorting_battle",
        fps=fps,
        duration_sec=duration_sec,
        total_frames=total_frames,
        frames=frames,
        events=events,
        summary={
            "layout": layout,
            "n_bars": n_bars,
            "results": [
                {"name": a["name"], "rank": a["rank"], "done_t": a["done_t"], "ops": a["ops"], "swaps": a["swaps"]}
                for a in algos
            ],
            "event_count": len(events),
        },
    )


# =============================================================================
# DISPATCHER
# =============================================================================

MODES = {
    "escape_rings": simulate_escape_rings,
    "marble_race": simulate_marble_race,
    "crowd_bottleneck": simulate_crowd_bottleneck,
    "sorting_battle": simulate_sorting_battle,
}


def run_simulation(config: Dict[str, Any]) -> SimResult:
    mode = str(config.get("mode", "escape_rings")).strip().lower()
    if mode not in MODES:
        raise ValueError(f"Unsupported simulation mode {mode!r}. Expected one of: {', '.join(MODES)}")
    return MODES[mode](config)
