#!/usr/bin/env python3
"""Python 270x480 -> 4x Nearest-Neighbor 1080x1920 Real-World Zero-Cut Pixel Engineering Cutaway Renderer.

Features:
- True-to-life shaded pixel-art device (curved ergonomic housing, specular reflection bands,
  brushed steel blade teeth, wound copper coils, ribbed rubber grip, rivets, cast shadows).
- STRICTLY ZERO CUTS: One continuous 3D camera driven purely by punchy snap-ease zoom-ins,
  zoom-outs, pans, orbits, impact micro-shakes, and zoom-coupled X-ray shell dissolves.
- Minimal viral HUD (compact top-left speed pill + plain-English <=3 word callouts).
"""
import argparse
import math
import os
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from music_and_sfx import (
    SR,
    save_wav,
    synth_arcade_bleep,
    synth_badge_pop,
    synth_impact_slam,
    synth_level_clear_ding,
    synth_motor_buzz,
    synth_original_bgm,
    synth_snip_click,
    synth_spark_zap,
    synth_tape_stop,
    synth_zoom_whoosh,
)

VW, VH = 270, 480
SCALE = 4
OW, OH = VW * SCALE, VH * SCALE

BAYER4 = np.array(
    [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
    ],
    dtype=np.float32,
) / 16.0 - 0.5

BAYER_TILED = np.tile(BAYER4, (VH // 4 + 1, VW // 4 + 1))[:VH, :VW]


def load_pixel_font(size):
    here = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.abspath(os.path.join(here, "..", "..", "..", "Tools", "vendor", "fonts", "Nunito-Var.ttf")),
        os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", "consolab.ttf"),
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                continue
    return ImageFont.load_default()


def snap_ease(u, overshoot=0.06):
    """Punchy fast-acceleration, crisp-settle curve with subtle spring overshoot."""
    u = max(0.0, min(1.0, u))
    if u <= 0.0:
        return 0.0
    if u >= 1.0:
        return 1.0
    core = 1.0 - (2.0 ** (-10.0 * u))
    bump = overshoot * math.sin(u * math.pi) * ((1.0 - u) ** 1.5)
    return core + bump


def lerp(a, b, t):
    return a + (b - a) * t


def impact_shake(t_sec, hit_times, amp=2.6):
    sx, sy = 0.0, 0.0
    for ht in hit_times:
        dt = t_sec - ht
        if 0.0 <= dt <= 0.16:
            dec = math.exp(-dt * 28.0)
            sx += amp * dec * math.sin(dt * 115.0)
            sy += amp * dec * math.cos(dt * 90.0) * 0.7
    return sx, sy


def proj(x, y, z, st):
    cy, sy = math.cos(st["yaw"]), math.sin(st["yaw"])
    rx = (x - st["cam_x"]) * cy - z * sy
    rz = (x - st["cam_x"]) * sy + z * cy + 360.0
    f = (330.0 * st["zoom"]) / max(70.0, rz)
    px = int(round(VW / 2 + rx * f + st["shake_x"]))
    py = int(round(VH * 0.54 + (y - st["cam_y"]) * f + st["shake_y"]))
    return px, py, f


def director_state(t_sec, duration):
    """Continuous zero-cut 24s one-take camera with punchy snap-ease zooms & moves."""
    u = (t_sec % duration) / duration
    hits = [0.0, duration * 0.80]
    shx, shy = impact_shake(t_sec % duration, hits, amp=2.6)

    # Continuous keyframes: (u, zoom, cam_x, cam_y, yaw, xray, slow_pow)
    # Every transition is a fast punchy snap-ease move (ZERO cuts!)
    kfs = [
        (0.00, 1.00, 0.0, -4.0, 0.00, 1.00, 0.0),   # 0.0s Instant Action Hook (Real exterior)
        (0.06, 1.14, 0.0, -10.0, 0.06, 1.00, 0.0),  # 1.4s Punch-in impulse
        (0.09, 2.05, 0.0, -56.0, -0.18, 0.20, 6.5), # 2.2s Whip-zoom IN + X-ray dissolve to blades
        (0.24, 2.10, 2.0, -54.0, 0.14, 0.18, 6.5),  # 5.8s Slow living orbit on blades
        (0.27, 2.45, 0.0, -14.0, -0.22, 0.18, 5.5), # 6.5s Snap-pan down to eccentric cam & yoke
        (0.45, 2.35, -2.0, -12.0, 0.24, 0.18, 5.5), # 10.8s Orbit cam/yoke
        (0.48, 2.15, 0.0, 58.0, -0.20, 0.18, 4.0),  # 11.5s Snap-pan down to copper motor & magnets
        (0.62, 2.25, 0.0, 60.0, 0.22, 0.18, 3.5),   # 14.9s Orbit copper coil
        (0.66, 3.25, 0.0, -18.0, 0.06, 0.15, 5.0),  # 15.8s Deep Macro Delight Push-In on eccentric pin
        (0.78, 3.10, 0.0, -22.0, -0.10, 0.16, 2.0), # 18.7s Speed ramp up
        (0.82, 1.04, 0.0, 2.0, 0.12, 0.26, 0.0),    # 19.7s Whip-zoom OUT to REAL SPEED payoff
        (0.92, 1.02, 0.0, -2.0, -0.05, 0.72, 0.0),  # 22.1s Shell solidifying
        (1.00, 1.00, 0.0, -4.0, 0.00, 1.00, 0.0),   # 24.0s Exact Frame 0 seamless loop
    ]

    i = 0
    while i < len(kfs) - 2 and u >= kfs[i + 1][0]:
        i += 1
    k0, k1 = kfs[i], kfs[i + 1]
    seg_u = (u - k0[0]) / max(1e-6, (k1[0] - k0[0]))
    # Use snappy overshoot on fast travel beats, smooth drift on hold beats
    fast_beat = (k1[0] - k0[0]) <= 0.06
    e = snap_ease(seg_u, overshoot=0.07 if fast_beat else 0.0)

    zoom = lerp(k0[1], k1[1], e)
    cam_x = lerp(k0[2], k1[2], e)
    cam_y = lerp(k0[3], k1[3], e)
    yaw = lerp(k0[4], k1[4], e)
    xray = max(0.0, min(1.0, lerp(k0[5], k1[5], e)))
    slow_pow = max(0.0, lerp(k0[6], k1[6], e))

    # Minimal plain-English <=3 word micro-callouts (max 1-2 at a time)
    callouts = []
    if 0.10 <= u < 0.24:
        callouts = [("BLADES SLIDE", (16, -78, 6), 44, -20)]
    elif 0.29 <= u < 0.45:
        callouts = [("SPINNING PIN", (0, -18, 12), 46, -24), ("SIDE-TO-SIDE", (-20, -18, 6), -48, 22)]
    elif 0.50 <= u < 0.63:
        callouts = [("MAGNETS", (34, 58, 0), 40, -16), ("COPPER COIL", (0, 62, 10), -52, 22)]
    elif 0.68 <= u < 0.78:
        callouts = [("240 SNIPS/SEC", (0, -24, 12), 42, -26)]
    elif 0.82 <= u < 0.93:
        callouts = [("FULL POWER!", (0, -78, 8), 40, -20)]

    payoff_glow = max(0.0, min(1.0, (u - 0.78) / 0.12)) if u >= 0.78 else 0.0
    if u > 0.94:
        payoff_glow *= max(0.0, (1.0 - u) / 0.06)

    return dict(
        zoom=zoom, cam_x=cam_x, cam_y=cam_y, yaw=yaw, xray=xray, slow_pow=slow_pow,
        shake_x=shx, shake_y=shy, callouts=callouts, payoff_glow=payoff_glow, u=u,
    )


def draw_shaded_cylinder(d, x0, y0, x1, y1, base_rgb, hi_rgb, sh_rgb, alpha=255):
    """Draw a realistically lit cylindrical body with Lambert + specular band."""
    w = max(2, x1 - x0)
    if y1 <= y0:
        return
    for dx in range(w):
        nx = (dx / max(1, w - 1)) * 2.0 - 1.0  # -1..+1 across cylinder
        nz = math.sqrt(max(0.0, 1.0 - nx * nx))
        # Key light from upper-left (-0.45, 0.89)
        diff = max(0.0, nx * -0.45 + nz * 0.89)
        spec = max(0.0, (nx * -0.35 + nz * 0.93)) ** 14
        rim = max(0.0, (1.0 - nz) ** 2.2) * (0.45 if nx > 0.2 else 0.15)
        r = sh_rgb[0] * (1 - diff) + base_rgb[0] * diff + hi_rgb[0] * (spec * 0.85 + rim * 0.25)
        g = sh_rgb[1] * (1 - diff) + base_rgb[1] * diff + hi_rgb[1] * (spec * 0.85 + rim * 0.25)
        b = sh_rgb[2] * (1 - diff) + base_rgb[2] * diff + hi_rgb[2] * (spec * 0.85 + rim * 0.25)
        col = (int(min(255, r)), int(min(255, g)), int(min(255, b)), alpha)
        d.line([(x0 + dx, y0), (x0 + dx, y1)], fill=col, width=1)


def render_pixel_background(theme, st, t_sec):
    """Camera-coupled real-world pixel environment with zoom + pan parallax."""
    px = int(round(-st["yaw"] * 48 - st["cam_x"] * 0.5 + st["shake_x"] * 0.4))
    py = int(round(-st["cam_y"] * 0.42 + st["shake_y"] * 0.4))

    if theme == "barber":
        bg = Image.new("RGB", (VW, VH), (26, 62, 76))
        d = ImageDraw.Draw(bg)
        # Subtle tile shading on back wall
        for ty in range((py % 20) - 20, 340 + py, 20):
            d.line([(0, ty), (VW, ty)], fill=(20, 50, 62), width=1)
        floor_y = 338 + py
        d.rectangle([0, floor_y, VW, VH], fill=(214, 205, 182))
        d.rectangle([0, floor_y, VW, floor_y + 4], fill=(120, 82, 48))
        for x in range((px % 22) - 22, VW + 22, 22):
            d.line([(x, floor_y + 4), (x, VH)], fill=(186, 176, 150), width=1)
        # Vanity Mirror + Warm Glowing Bulbs
        mx, my, mw, mh = 44 + px, 118 + py, 182, 190
        d.rectangle([mx - 6, my - 6, mx + mw + 6, my + mh + 6], fill=(118, 68, 34), outline=(18, 16, 36))
        d.rectangle([mx, my, mx + mw, my + mh], fill=(235, 240, 242))
        d.rectangle([mx + 5, my + 5, mx + mw - 5, my + mh - 5], fill=(206, 224, 232))
        # Diagonal mirror glass sheen
        d.polygon([(mx + 14, my + 6), (mx + 42, my + 6), (mx + 6, my + 90), (mx + 6, my + 58)], fill=(238, 248, 252))
        for i in range(5):
            by = my + 16 + i * 38
            for bx in (mx - 12, mx + mw + 12):
                d.ellipse([bx - 8, by - 8, bx + 8, by + 8], fill=(185, 165, 108))
                d.ellipse([bx - 4, by - 4, bx + 4, by + 4], fill=(255, 246, 196))
                d.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=(255, 255, 255))
        # Spinning Barber Pole
        pole_x, pole_y, pw, ph = 8 + px, 146 + py, 14, 142
        d.rectangle([pole_x - 2, pole_y - 7, pole_x + pw + 2, pole_y], fill=(195, 204, 214), outline=(18, 16, 36))
        d.rectangle([pole_x - 2, pole_y + ph, pole_x + pw + 2, pole_y + ph + 7], fill=(195, 204, 214), outline=(18, 16, 36))
        d.rectangle([pole_x, pole_y, pole_x + pw, pole_y + ph], fill=(246, 244, 238), outline=(18, 16, 36))
        scroll = int((t_sec * 26) % 24)
        for sy in range(-24, ph + 24, 24):
            y1, y2 = max(pole_y, pole_y + sy + scroll), min(pole_y + ph, pole_y + sy + scroll + 7)
            if y2 > y1:
                d.rectangle([pole_x + 1, y1, pole_x + pw - 1, y2], fill=(212, 64, 58))
            y3, y4 = max(pole_y, pole_y + sy + scroll + 12), min(pole_y + ph, pole_y + sy + scroll + 19)
            if y4 > y3:
                d.rectangle([pole_x + 1, y3, pole_x + pw - 1, y4], fill=(42, 88, 192))
        # Smooth twilight dim tied to zoom-coupled X-ray depth
        dim = (1.0 - st["xray"]) * 0.64
        if dim > 0.02:
            arr = np.array(bg, dtype=np.float32)
            arr = arr * (1.0 - dim) + np.array([16, 14, 36], dtype=np.float32) * dim
            bg = Image.fromarray(arr.astype(np.uint8))

    elif theme == "bathroom":
        bg = Image.new("RGB", (VW, VH), (48, 54, 82))
        d = ImageDraw.Draw(bg)
        tw, th = 26, 14
        for row in range(-2, VH // th + 3):
            y = row * th + (py % th)
            shift = (0 if row % 2 == 0 else tw // 2) + (px % tw)
            d.line([(0, y), (VW, y)], fill=(28, 32, 54), width=1)
            for col in range(-2, VW // tw + 3):
                x = col * tw + shift
                d.line([(x, y), (x, y + th)], fill=(28, 32, 54), width=1)
        tx, ty = 148 + px, 132 + py
        d.rectangle([tx - 8, ty - 4, tx + 78, ty], fill=(168, 188, 210), outline=(18, 16, 36))
        for i in range(7):
            c = (128, 52, 72) if i % 2 == 0 else (88, 34, 52)
            d.rectangle([tx + i * 10, ty, tx + (i + 1) * 10, ty + 112], fill=c)
        d.rectangle([0, 330 + py, VW, VH], fill=(32, 36, 60))

    else:  # workshop / desk_gadget
        yy, xx = np.mgrid[0:VH, 0:VW]
        dist = np.hypot(xx - (VW * 0.64 + px), yy - (VH * 0.46 + py)) / 235.0
        dist = np.clip(dist, 0.0, 1.0)
        c0 = np.array([128, 76, 40], dtype=np.float32)
        c1 = np.array([54, 34, 44], dtype=np.float32)
        c2 = np.array([14, 16, 38], dtype=np.float32)
        arr = np.where(
            dist[:, :, None] < 0.45,
            c0 * (1 - dist[:, :, None] / 0.45) + c1 * (dist[:, :, None] / 0.45),
            c1 * (1 - (dist[:, :, None] - 0.45) / 0.55) + c2 * ((dist[:, :, None] - 0.45) / 0.55),
        )
        bg = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
        d = ImageDraw.Draw(bg)
        for x in range((px % 22) - 22, VW + 22, 22):
            d.line([(x, 0), (x, VH)], fill=(18, 20, 40), width=1)

    return bg


def composite_pixel_frame(bg_img, fg_rgba):
    """Apply 4x4 Bayer dithering to BOTH environment & real-world mechanism + 1px dark contour."""
    bg = np.array(bg_img, dtype=np.float32)
    fg = np.array(fg_rgba, dtype=np.float32)
    alpha = fg[:, :, 3] / 255.0
    mask = fg[:, :, 3] > 24

    comp = bg * (1.0 - alpha[:, :, None]) + fg[:, :, :3] * alpha[:, :, None]
    step = np.where(mask[:, :, None], 24.0, 26.0)
    strength = np.where(mask[:, :, None], 18.0, 20.0)
    quant = np.clip(np.round((comp + BAYER_TILED[:, :, None] * strength) / step) * step, 0, 255).astype(np.uint8)

    m = mask.astype(bool)
    dil = m.copy()
    dil[1:, :] |= m[:-1, :]
    dil[:-1, :] |= m[1:, :]
    dil[:, 1:] |= m[:, :-1]
    dil[:, :-1] |= m[:, 1:]
    edge = dil & (~m)
    quant[edge] = (18, 16, 36)
    return quant


def render_virtual_frame(theme, st, phase, rings, t_sec):
    bg_img = render_pixel_background(theme, st, t_sec)
    bd = ImageDraw.Draw(bg_img)

    # Subtle radial shockwave rings behind active blade head
    tx, ty, _ = proj(0, -82, 0, st)
    for r, a in rings:
        col = (int(190 * a + 40), int(215 * a + 40), int(250 * a + 5))
        bd.ellipse([tx - r, ty - r, tx + r, ty + r], outline=col, width=1)

    fg = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)

    # 1. Realistic DC Motor: Curved Permanent Magnets + Wound Copper Armature Coil
    mx, my, ms = proj(0, 20, 0, st)
    _, my2, _ = proj(0, 108, 0, st)
    mw = max(14, int(46 * ms))
    # Left (North) and Right (South) shaded magnets
    draw_shaded_cylinder(d, mx - mw, my, mx - int(mw * 0.62), my2, (52, 118, 232), (165, 208, 255), (24, 52, 118))
    draw_shaded_cylinder(d, mx + int(mw * 0.62), my, mx + mw, my2, (218, 66, 66), (255, 178, 170), (112, 26, 34))
    # Wound copper cylinder with fine wire-turn grooves + spinning specular
    cw = max(12, int(mw * 1.18))
    draw_shaded_cylinder(d, mx - cw // 2, my + 4, mx + cw // 2, my2 - 4, (206, 118, 56), (255, 224, 152), (96, 44, 18))
    wire_step = max(3, int(4 * ms))
    for wy in range(my + 6, my2 - 6, wire_step):
        d.line([(mx - cw // 2 + 1, wy), (mx + cw // 2 - 1, wy)], fill=(116, 56, 24, 170), width=1)
    soff = int(((phase / (2 * math.pi)) % 1.0) * cw * 0.62)
    d.rectangle([mx - cw // 2 + soff, my + 6, mx - cw // 2 + soff + max(3, cw // 5), my2 - 6], fill=(255, 214, 148, 145))
    # Steel motor drive shaft extending up to eccentric cam
    sh_w = max(3, int(7 * ms))
    _, yk_top, _ = proj(0, -18, 0, st)
    draw_shaded_cylinder(d, mx - sh_w // 2, yk_top, mx + sh_w // 2, my + 4, (160, 174, 192), (248, 252, 255), (72, 80, 96))

    # 2. Cylindrical Li-Ion Battery Cell with metallic cap & label band
    bx, by, bs = proj(0, 116, 0, st)
    bw, bh = max(14, int(40 * bs)), max(20, int(68 * bs))
    draw_shaded_cylinder(d, bx - bw // 2, by, bx + bw // 2, by + bh, (56, 176, 122), (178, 248, 210), (26, 88, 62))
    d.rectangle([bx - bw // 2 + 1, by + int(bh * 0.2), bx + bw // 2 - 1, by + int(bh * 0.36)], fill=(244, 218, 138, 230))
    d.rectangle([bx - bw // 4, by - max(2, int(4 * bs)), bx + bw // 4, by], fill=(210, 220, 232, 255))

    # 3. Eccentric Brass Cam Pin + Brushed-Steel Slotted Yoke
    ecc_x, ecc_z = math.sin(phase) * 14.0, math.cos(phase) * 14.0
    yx, yy, ys = proj(ecc_x, -18, 0, st)
    yw, yh = max(14, int(44 * ys)), max(10, int(28 * ys))
    draw_shaded_cylinder(d, yx - yw // 2, yy - yh // 2, yx + yw // 2, yy + yh // 2, (206, 214, 226), (255, 255, 255), (98, 108, 124))
    d.rectangle([yx - int(yw * 0.16), yy - int(yh * 0.36), yx + int(yw * 0.16), yy + int(yh * 0.36)], fill=(38, 42, 66, 255))
    px, py, ps = proj(ecc_x, -18, ecc_z * 0.6, st)
    pr = max(4, int(7.5 * ps))
    d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=(226, 76, 68, 255), outline=(36, 16, 24, 255))
    d.ellipse([px - pr // 2, py - pr // 2, px, py], fill=(255, 198, 182, 255))

    # 4. Real Brushed-Steel Clipper Blades (Fixed Gold/Brass Comb + Sliding Chrome Cutter)
    blx, bly, bls = proj(0, -78, 0, st)
    blw, blh = max(36, int(112 * bls)), max(12, int(34 * bls))
    draw_shaded_cylinder(d, blx - blw // 2, bly, blx + blw // 2, bly + blh, (212, 162, 74), (255, 240, 178), (112, 78, 30))
    # Two hex mounting screws on blade plate
    sr = max(2, int(4 * bls))
    for sx_off in (-int(blw * 0.28), int(blw * 0.28)):
        d.ellipse([blx + sx_off - sr, bly + blh // 2 - sr, blx + sx_off + sr, bly + blh // 2 + sr],
                  fill=(188, 198, 210, 255), outline=(42, 46, 62, 255))
    for i in range(10):
        x0 = blx - blw // 2 + int(i * blw / 10)
        tw = max(3, blw // 14)
        d.rectangle([x0 + 1, bly - int(15 * bls), x0 + tw, bly + 1], fill=(218, 172, 86, 255))
        d.line([(x0 + 1, bly - int(15 * bls)), (x0 + 1, bly)], fill=(255, 242, 194, 255), width=1)
    slide_px = int(ecc_x * 0.78 * bls)
    for i in range(9):
        x0 = blx - blw // 2 + slide_px + 5 + int(i * blw / 10)
        tw = max(3, blw // 16)
        d.rectangle([x0, bly - int(12 * bls), x0 + tw, bly + 2], fill=(208, 218, 232, 255))
        d.line([(x0, bly - int(12 * bls)), (x0, bly)], fill=(255, 255, 255, 255), width=1)

    # 5. Curved Ergonomic Real-World Outer Shell (Zoom-Coupled X-Ray Dissolve — ZERO cuts!)
    shell_pal = {
        "barber": ((212, 58, 54), (255, 178, 168), (104, 22, 28)),
        "bathroom": ((58, 112, 214), (176, 214, 255), (26, 48, 108)),
        "workshop": ((236, 188, 48), (255, 242, 172), (124, 86, 18)),
    }
    base_c, hi_c, sh_c = shell_pal.get(theme, shell_pal["barber"])
    hx, hy, hs = proj(0, -48, 0, st)
    _, hy2, _ = proj(0, 198, 0, st)
    hw = max(36, int(118 * hs))
    if st["xray"] > 0.02:
        shell_layer = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shell_layer)
        al = int(255 * st["xray"])
        # Curved cylindrical real-world shell with vertical specular reflection
        draw_shaded_cylinder(sd, hx - hw // 2, hy, hx + hw // 2, hy2, base_c, hi_c, sh_c, alpha=al)
        # Metallic collar trim band + cooling vents + ribbed matte grip + power LED
        sd.rectangle([hx - hw // 2, hy + int(8 * hs), hx + hw // 2, hy + int(17 * hs)], fill=(224, 176, 92, al))
        grip_y0, grip_y1 = hy + int((hy2 - hy) * 0.56), hy2 - int((hy2 - hy) * 0.12)
        sd.rectangle([hx - hw // 2 + 2, grip_y0, hx + hw // 2 - 2, grip_y1], fill=(32, 36, 52, al))
        for gy in range(grip_y0 + 3, grip_y1 - 2, max(4, int(6 * hs))):
            sd.line([(hx - hw // 2 + 4, gy), (hx + hw // 2 - 4, gy)], fill=(58, 66, 88, al), width=1)
        # Glowing power LED indicator (brightens during payoff)
        led_col = (120, 255, 160, min(255, al + 90)) if st["payoff_glow"] > 0.2 else (255, 214, 92, min(255, al + 70))
        lr = max(2, int(4 * hs))
        sd.ellipse([hx - lr, hy + int(34 * hs) - lr, hx + lr, hy + int(34 * hs) + lr], fill=led_col)
        # Crisp 1px ice-white Fresnel rim highlight (keeps silhouette readable in X-ray mode)
        sd.rectangle([hx - hw // 2, hy, hx + hw // 2, hy2], outline=(220, 236, 255, 215), width=1)
        fg = Image.alpha_composite(fg, shell_layer)

    pix = composite_pixel_frame(bg_img, fg)
    hud_img = Image.fromarray(pix)
    hd = ImageDraw.Draw(hud_img)
    f9, f8 = load_pixel_font(9), load_pixel_font(8)

    # Minimal Viral HUD: Compact top-left speed pill ONLY (85%+ clear frame, ZERO giant banners)
    is_real = st["slow_pow"] < 0.35
    slow_fac = int(round(2 ** st["slow_pow"]))
    pill_txt = "READY!" if st["payoff_glow"] > 0.35 else ("▶ REAL" if is_real else f"{slow_fac}x SLOWER")
    pill_col = (22, 163, 74) if st["payoff_glow"] > 0.35 else ((217, 70, 64) if is_real else (37, 99, 235))
    pb = hd.textbbox((0, 0), pill_txt, font=f9)
    pw = (pb[2] - pb[0]) + 14
    hd.rectangle([10, 12, 10 + pw, 27], fill=pill_col, outline=(18, 16, 36))
    hd.text((17, 14), pill_txt, font=f9, fill=(255, 255, 255))

    # Plain-English <=3 word micro-callouts inside Reels safe zone
    for lbl, pt, dx, dy in st["callouts"]:
        cx, cy, _ = proj(pt[0], pt[1], pt[2], st)
        ex = max(18, min(VW - 18, cx + dx))
        ey = max(48, min(VH - 92, cy + dy))
        hd.line([(cx, cy), (ex, ey)], fill=(18, 16, 36), width=3)
        hd.line([(cx, cy), (ex, ey)], fill=(255, 255, 255), width=1)
        hd.rectangle([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 232, 117), outline=(18, 16, 36))
        lb = hd.textbbox((0, 0), lbl, font=f8)
        lw = (lb[2] - lb[0]) + 8
        lx = max(14, min(VW - lw - 14, ex - 4 if dx >= 0 else ex - lw + 4))
        hd.rectangle([lx, ey - 7, lx + lw, ey + 6], fill=(244, 240, 226), outline=(18, 16, 36))
        hd.text((lx + 4, ey - 5), lbl, font=f8, fill=(18, 16, 36))

    return np.array(hud_img)


def build_soundtrack(duration, snip_events, out_wav):
    n = int(duration * SR)
    mix = synth_original_bgm(duration) * 0.56

    def add(sig, t_s, gain=1.0):
        i0 = max(0, int(t_s * SR))
        i1 = min(n, i0 + len(sig))
        if i1 > i0:
            mix[i0:i1] += sig[: i1 - i0] * gain

    # 0.0s Instant Action Hook Slam + Motor
    add(synth_impact_slam(), 0.0, 0.90)
    add(synth_motor_buzz(duration * 0.08, 7200), 0.0, 0.48)
    # Whip-Zoom IN + Slow-Mo entry
    add(synth_zoom_whoosh("in"), duration * 0.06, 0.78)
    add(synth_tape_stop(0.65), duration * 0.07, 0.72)
    # Snap-Pan moves
    add(synth_zoom_whoosh("in"), duration * 0.24, 0.65)
    add(synth_zoom_whoosh("in"), duration * 0.45, 0.65)
    add(synth_spark_zap(), duration * 0.52, 0.52)
    # Deep Macro Delight push-in + playful bleeps
    add(synth_zoom_whoosh("in"), duration * 0.62, 0.75)
    for k in range(5):
        add(synth_arcade_bleep(1.0 + k * 0.14), duration * (0.67 + k * 0.022), 0.52)
    # Whip-Zoom OUT + Payoff Ding
    add(synth_zoom_whoosh("out"), duration * 0.79, 0.82)
    add(synth_level_clear_ding(), duration * 0.82, 0.85)
    add(synth_motor_buzz(duration * 0.14, 7200), duration * 0.82, 0.45)

    for t_ev, p_mult in snip_events:
        add(synth_snip_click(p_mult), t_ev, 0.36)
    save_wav(out_wav, np.tanh(mix * 1.05) * 0.92)


def main():
    p = argparse.ArgumentParser(description="Render 1080x1920 Zero-Cut Real-World Pixel Engineering Cutaway MP4.")
    p.add_argument("--out", default="pixel_cutaway_reel.mp4", help="Output MP4 path")
    p.add_argument("--duration", type=float, default=24.0, help="Loop duration in seconds (22-28s recommended)")
    p.add_argument("--fps", type=int, default=30, help="Frame rate (30 preview, 60 master)")
    p.add_argument("--theme", choices=["barber", "bathroom", "workshop"], default="barber", help="Pixel-art environment")
    args = p.parse_args()

    total_frames = int(args.duration * args.fps)
    raw_mp4 = args.out + ".video.mp4"
    wav_path = args.out + ".wav"
    ff_vid = subprocess.Popen(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OW}x{OH}", "-r", str(args.fps), "-i", "pipe:0",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            raw_mp4,
        ],
        stdin=subprocess.PIPE,
    )
    assert ff_vid.stdin is not None

    phase, last_half, rings, snip_events = 0.0, 0, [], []
    dt = 1.0 / args.fps

    for f in range(total_frames):
        t_sec = f * dt
        st = director_state(t_sec, args.duration)
        t_scale = 2.0 ** (-st["slow_pow"])
        phase += dt * (2 * math.pi * 120.0) * t_scale
        half = int(phase // math.pi)
        if half != last_half:
            last_half = half
            rings.append([14.0, 0.75])
            if st["slow_pow"] > 0.6:
                snip_events.append((t_sec, 1.0 + (6.5 - st["slow_pow"]) * 0.10))
        rings = [[r + dt * (45 + 140 * t_scale), a - dt * 0.75] for r, a in rings if a > 0.05]

        v_rgb = render_virtual_frame(args.theme, st, phase, rings, t_sec)
        up_rgb = np.repeat(np.repeat(v_rgb, SCALE, axis=0), SCALE, axis=1)
        ff_vid.stdin.write(up_rgb.tobytes())
    ff_vid.stdin.close()
    if ff_vid.wait() != 0:
        raise RuntimeError("FFmpeg rawvideo pipe failed")

    build_soundtrack(args.duration, snip_events, wav_path)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp4, "-i", wav_path,
            "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-shortest", "-movflags", "+faststart", args.out,
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    os.remove(raw_mp4)
    os.remove(wav_path)
    print(f"Rendered {args.out} ({OW}x{OH} @ {args.fps}fps, duration={args.duration}s, theme={args.theme})")


if __name__ == "__main__":
    main()
