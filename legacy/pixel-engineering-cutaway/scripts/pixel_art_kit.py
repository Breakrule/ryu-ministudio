#!/usr/bin/env python3
"""Pure Code-Driven 2.5D/3D Pixel-Art Generator Kit (270x480 -> 4x Nearest-Neighbor 1080x1920).

Provides real-world material shaders, lit industrial/mechanical pixel primitives (zero flat
boxes), zero-cut snap-ease camera helpers, 4x4 Bayer dithering + 1px contour compositing,
and minimal viral HUD utilities—100% procedural pixel art with zero external/AI images.
"""
import math
import os
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VW, VH = 270, 480
SCALE = 4
OW, OH = VW * SCALE, VH * SCALE

BAYER4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    / 16.0
    - 0.5
)
BAYER_TILED = np.tile(BAYER4, (VH // 4 + 1, VW // 4 + 1))[:VH, :VW]

# Real-world 3-tone material presets: (base_rgb, highlight_rgb, shadow_rgb)
MATERIALS = {
    "brushed_steel": ((156, 170, 190), (255, 255, 255), (62, 70, 86)),
    "chrome": ((188, 202, 220), (255, 255, 255), (76, 86, 106)),
    "dark_gunmetal": ((56, 62, 76), (154, 168, 192), (22, 26, 38)),
    "brass": ((218, 168, 64), (255, 244, 182), (108, 74, 22)),
    "wound_copper": ((204, 114, 52), (255, 226, 154), (96, 44, 18)),
    "crimson_enamel": ((204, 42, 48), (255, 162, 158), (94, 18, 24)),
    "industrial_yellow": ((236, 174, 38), (255, 244, 174), (126, 78, 16)),
    "cobalt_plastic": ((56, 114, 218), (176, 216, 255), (24, 48, 108)),
    "emerald_cell": ((56, 176, 122), (178, 248, 210), (26, 88, 62)),
    "matte_rubber": ((36, 40, 52), (104, 114, 136), (16, 18, 28)),
    "tinted_glass": ((36, 72, 98), (192, 236, 255), (16, 28, 46)),
    "wood_oak": ((176, 118, 64), (232, 182, 120), (94, 56, 26)),
    "ferrocerium": ((66, 72, 86), (178, 190, 210), (24, 28, 38)),
    "ice_blue": ((76, 198, 236), (218, 250, 255), (28, 92, 132)),
    "plasma_hot": ((248, 124, 34), (255, 248, 190), (138, 34, 18)),
}


def resolve_material(mat):
    if isinstance(mat, str):
        return MATERIALS.get(mat, MATERIALS["brushed_steel"])
    return mat


def load_pixel_font(size):
    here = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.abspath(os.path.join(here, "..", "..", "..", "Tools", "vendor", "fonts", "PixelifySans-700-normal.woff2")),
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


# --- Zero-Cut Punchy Camera & Motion Helpers ---

def lerp(a, b, t):
    return a + (b - a) * t


def snap_ease(u, overshoot=0.065):
    """Punchy expo-out acceleration with crisp subtle spring overshoot (zero cuts)."""
    u = max(0.0, min(1.0, u))
    if u <= 0.0:
        return 0.0
    if u >= 1.0:
        return 1.0
    core = 1.0 - (2.0 ** (-10.0 * u))
    bump = overshoot * math.sin(u * math.pi) * ((1.0 - u) ** 1.5)
    return core + bump


def impact_shake(t_sec, hit_times, amp=2.6):
    """Crisp 2-4 frame virtual-pixel recoil impulse on physical hits."""
    sx, sy = 0.0, 0.0
    for ht in hit_times:
        dt = t_sec - ht
        if 0.0 <= dt <= 0.16:
            dec = math.exp(-dt * 28.0)
            sx += amp * dec * math.sin(dt * 115.0)
            sy += amp * dec * math.cos(dt * 92.0) * 0.7
    return sx, sy


def proj(x, y, z, st, cy_anchor=0.50):
    """Unified 3D perspective projection onto the 270x480 virtual buffer."""
    cy, sy = math.cos(st["yaw"]), math.sin(st["yaw"])
    rx = (x - st.get("cam_x", 0.0)) * cy - z * sy
    rz = (x - st.get("cam_x", 0.0)) * sy + z * cy + 360.0
    f = (340.0 * st["zoom"]) / max(65.0, rz)
    px = int(round(VW / 2 + rx * f + st.get("shake_x", 0.0)))
    py = int(round(VH * cy_anchor + (y - st.get("cam_y", 0.0)) * f + st.get("shake_y", 0.0)))
    return px, py, f


# --- Lit Real-World 3D/2.5D Pixel Primitives (Zero Flat Boxes) ---

def _shade_band(n_axis, base_rgb, hi_rgb, sh_rgb, warm_glow=0.0):
    nz = math.sqrt(max(0.0, 1.0 - n_axis * n_axis))
    diff = max(0.0, n_axis * -0.45 + nz * 0.89)
    spec = max(0.0, n_axis * -0.32 + nz * 0.94) ** 14
    rim = max(0.0, (1.0 - nz) ** 2.0) * (0.42 if n_axis > 0.2 else 0.16)
    r = sh_rgb[0] * (1 - diff) + base_rgb[0] * diff + hi_rgb[0] * (spec * 0.88 + rim * 0.25) + 70 * warm_glow * nz
    g = sh_rgb[1] * (1 - diff) + base_rgb[1] * diff + hi_rgb[1] * (spec * 0.88 + rim * 0.25) + 36 * warm_glow * nz
    b = sh_rgb[2] * (1 - diff) + base_rgb[2] * diff + hi_rgb[2] * (spec * 0.88 + rim * 0.25) + 12 * warm_glow * nz
    return int(min(255, r)), int(min(255, g)), int(min(255, b))


def draw_cylinder_v(d, x0, y0, x1, y1, mat="brushed_steel", alpha=255, warm_glow=0.0):
    """Vertically oriented lit cylinder with Lambert diffuse, specular sheen & rim light."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    w = max(2, x1 - x0)
    if y1 <= y0:
        return
    for dx in range(w):
        nx = (dx / max(1, w - 1)) * 2.0 - 1.0
        r, g, b = _shade_band(nx, base_rgb, hi_rgb, sh_rgb, warm_glow)
        d.line([(x0 + dx, y0), (x0 + dx, y1)], fill=(r, g, b, alpha), width=1)


def draw_cylinder_h(d, x0, y0, x1, y1, mat="brushed_steel", alpha=255, warm_glow=0.0):
    """Horizontally oriented lit cylinder (axles, pistons, grips, barrels, shafts)."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    h = max(2, y1 - y0)
    if x1 <= x0:
        return
    for dy in range(h):
        ny = (dy / max(1, h - 1)) * 2.0 - 1.0
        r, g, b = _shade_band(ny, base_rgb, hi_rgb, sh_rgb, warm_glow)
        d.line([(x0, y0 + dy), (x1, y0 + dy)], fill=(r, g, b, alpha), width=1)


def draw_beveled_housing(d, x0, y0, x1, y1, mat="dark_gunmetal", alpha=255, bolts=True, vents=0):
    """Contoured industrial casing with chamfered specular rim, AO edge, bolts & vents."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    if x1 <= x0 + 4 or y1 <= y0 + 4:
        return
    draw_cylinder_v(d, x0, y0, x1, y1, mat, alpha=alpha)
    # Crisp 1px top/left bevel highlight & bottom/right crevice AO shadow
    d.line([(x0 + 1, y0), (x1 - 1, y0)], fill=(*hi_rgb, alpha), width=1)
    d.line([(x0, y1), (x1, y1)], fill=(*sh_rgb, alpha), width=1)
    d.rectangle([x0, y0, x1, y1], outline=(*sh_rgb, min(255, alpha)), width=1)
    if bolts and (x1 - x0) >= 24 and (y1 - y0) >= 24:
        for bx in (x0 + 6, x1 - 6):
            for by in (y0 + 6, y1 - 6):
                draw_hex_bolt(d, bx, by, 3, mat="chrome", alpha=alpha)
    if vents > 0 and (x1 - x0) >= 20:
        vx0, vx1 = x0 + 8, x1 - 8
        for i in range(vents):
            vy = y0 + 12 + i * 5
            if vy < y1 - 8:
                d.line([(vx0, vy), (vx1, vy)], fill=(16, 18, 28, alpha), width=2)
                d.line([(vx0, vy + 2), (vx1, vy + 2)], fill=(*hi_rgb, int(alpha * 0.45)), width=1)


def draw_tapered_cone(d, x0_top, x1_top, y_top, x0_bot, x1_bot, y_bot, mat="brushed_steel", alpha=255, slices=14):
    """Lit 3D frustum/cone (nose cones, nozzles, train wheels, funnels)."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    for i in range(slices):
        f0, f1 = i / slices, (i + 1) / slices
        nx = ((f0 + f1) * 0.5) * 2.0 - 1.0
        r, g, b = _shade_band(nx, base_rgb, hi_rgb, sh_rgb)
        tx0, tx1 = lerp(x0_top, x1_top, f0), lerp(x0_top, x1_top, f1)
        bx0, bx1 = lerp(x0_bot, x1_bot, f0), lerp(x0_bot, x1_bot, f1)
        d.polygon([(tx0, y_top), (tx1, y_top), (bx1, y_bot), (bx0, y_bot)], fill=(r, g, b, alpha))


def draw_gear_wheel(d, cx, cy, radius, teeth=14, phase=0.0, mat="brushed_steel", alpha=255):
    """Rotating toothed gear or knurled wheel with shaded body and center axle hub."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    cx, cy, r = int(round(cx)), int(round(cy)), max(6, int(round(radius)))
    for i in range(teeth):
        ang = phase + (i / teeth) * 2.0 * math.pi
        x1, y1 = cx + int(math.cos(ang) * (r * 0.78)), cy + int(math.sin(ang) * (r * 0.78))
        x2, y2 = cx + int(math.cos(ang) * (r * 1.14)), cy + int(math.sin(ang) * (r * 1.14))
        col = (*hi_rgb, alpha) if math.sin(ang) < 0 else (*sh_rgb, alpha)
        d.line([(x1, y1), (x2, y2)], fill=col, width=max(2, r // 7))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*base_rgb, alpha), outline=(*sh_rgb, alpha))
    ir = int(r * 0.68)
    d.ellipse([cx - ir, cy - ir, cx + ir, cy + ir], fill=(*hi_rgb, int(alpha * 0.65)))
    hr = max(2, r // 4)
    d.ellipse([cx - hr, cy - hr, cx + hr, cy + hr], fill=(*sh_rgb, alpha))


def draw_coil_spring(d, x, y0, y1, width, coils=10, mat="chrome", thickness=2, alpha=255):
    """Helical metallic compression/extension spring with front/back shading depth."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    x, y0, y1, hw = int(round(x)), int(round(y0)), int(round(y1)), max(3, int(round(width / 2)))
    for c in range(coils):
        ya = int(lerp(y0, y1, c / coils))
        yb = int(lerp(y0, y1, (c + 0.5) / coils))
        yc = int(lerp(y0, y1, (c + 1.0) / coils))
        d.line([(x - hw, ya), (x + hw, yb)], fill=(*hi_rgb, alpha), width=thickness)
        d.line([(x + hw, yb), (x - hw, yc)], fill=(*sh_rgb, alpha), width=thickness)


def draw_copper_coil(d, x0, y0, x1, y1, phase=0.0, wire_pitch=4, alpha=255):
    """Wound copper motor/electromagnet coil with wire-turn grooves & rotating glint."""
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    draw_cylinder_v(d, x0, y0, x1, y1, "wound_copper", alpha=alpha)
    for wy in range(y0 + 2, y1 - 1, max(2, int(wire_pitch))):
        d.line([(x0 + 1, wy), (x1 - 1, wy)], fill=(104, 48, 18, int(alpha * 0.72)), width=1)
    cw = max(4, x1 - x0)
    soff = int(((phase / (2.0 * math.pi)) % 1.0) * cw * 0.65)
    d.rectangle([x0 + soff, y0 + 2, x0 + soff + max(3, cw // 5), y1 - 2], fill=(255, 224, 156, int(alpha * 0.55)))


def draw_glass_panel(d, x0, y0, x1, y1, mat="tinted_glass", alpha=220, wiper=False):
    """Tinted glass windshield/canopy/door with crisp diagonal specular reflections."""
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    d.rectangle([x0, y0, x1, y1], fill=(*base_rgb, alpha), outline=(*sh_rgb, alpha))
    span = max(4, (x1 - x0) // 4)
    d.line([(x0 + 4, y1 - 3), (x0 + 4 + span, y0 + 3)], fill=(*hi_rgb, min(255, alpha + 20)), width=2)
    d.line([(x0 + 9, y1 - 3), (x0 + 9 + span, y0 + 3)], fill=(*hi_rgb, int(alpha * 0.6)), width=1)
    if wiper:
        xm = (x0 + x1) // 2
        d.line([(xm, y0 + 1), (xm + span // 2, y1 - 4)], fill=(18, 20, 30, alpha), width=2)


def draw_hex_bolt(d, cx, cy, r=3, mat="chrome", alpha=255):
    base_rgb, hi_rgb, sh_rgb = resolve_material(mat)
    cx, cy, r = int(round(cx)), int(round(cy)), max(2, int(round(r)))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*base_rgb, alpha), outline=(*sh_rgb, alpha))
    d.line([(cx - r + 1, cy), (cx + r - 1, cy)], fill=(*sh_rgb, alpha), width=1)
    d.point((cx - r // 2, cy - r // 2), fill=(*hi_rgb, alpha))


def draw_wood_plank(d, x0, y0, x1, y1, mat="wood_oak", alpha=255):
    x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
    draw_cylinder_h(d, x0, y0, x1, y1, mat, alpha=alpha)
    for gy in range(y0 + 4, y1 - 3, 6):
        d.line([(x0 + 2, gy), (x1 - 2, gy)], fill=(112, 68, 32, int(alpha * 0.65)), width=1)
    d.line([(x0, y0), (x1, y0)], fill=(238, 196, 138, alpha), width=1)


def draw_pixel_flame(d, cx, base_y, width, height, t_sec, intensity=1.0):
    """Multi-layered realistic pixel flame: sapphire-blue core -> white -> gold -> orange tip."""
    if intensity <= 0.03:
        return
    fx0, fy0 = int(round(cx)), int(round(base_y))
    fw = max(5, int(round(width * intensity)))
    fh = max(8, int(round(height * intensity * (0.94 + 0.06 * math.sin(t_sec * 34.0)))))
    sway = int(round(math.sin(t_sec * 24.0) * fw * 0.22 + math.cos(t_sec * 41.0) * fw * 0.10))
    d.polygon([
        (fx0, fy0 + 2), (fx0 - fw, fy0 - int(fh * 0.28)),
        (fx0 - int(fw * 0.65) + int(sway * 0.4), fy0 - int(fh * 0.68)),
        (fx0 + sway, fy0 - fh),
        (fx0 + int(fw * 0.65) + int(sway * 0.4), fy0 - int(fh * 0.68)),
        (fx0 + fw, fy0 - int(fh * 0.28)),
    ], fill=(255, 124, 24, 245))
    d.polygon([
        (fx0, fy0), (fx0 - int(fw * 0.68), fy0 - int(fh * 0.26)),
        (fx0 - int(fw * 0.35) + int(sway * 0.35), fy0 - int(fh * 0.62)),
        (fx0 + int(sway * 0.75), fy0 - int(fh * 0.84)),
        (fx0 + int(fw * 0.35) + int(sway * 0.35), fy0 - int(fh * 0.62)),
        (fx0 + int(fw * 0.68), fy0 - int(fh * 0.26)),
    ], fill=(255, 232, 82, 250))
    d.ellipse([fx0 - int(fw * 0.36), fy0 - int(fh * 0.48), fx0 + int(fw * 0.36), fy0 - int(fh * 0.06)],
              fill=(255, 254, 232, 255))
    d.ellipse([fx0 - int(fw * 0.42), fy0 - int(fh * 0.22), fx0 + int(fw * 0.42), fy0 + 2],
              fill=(56, 152, 255, 240))


def draw_glow_orb(d, cx, cy, r, core_rgb=(255, 255, 240), halo_rgb=(255, 224, 112), alpha=255):
    cx, cy, r = int(round(cx)), int(round(cy)), max(2, int(round(r)))
    d.ellipse([cx - int(r * 1.6), cy - int(r * 1.6), cx + int(r * 1.6), cy + int(r * 1.6)],
              fill=(*halo_rgb, int(alpha * 0.35)))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*halo_rgb, alpha))
    hr = max(1, r // 2)
    d.ellipse([cx - hr, cy - hr, cx + hr, cy + hr], fill=(*core_rgb, alpha))


# --- Post-Processing & Minimal Viral HUD ---

def composite_bayer_outline(bg_img, fg_rgba, fg_step=20.0, bg_step=22.0, outline_rgb=(14, 14, 30)):
    """Apply 4x4 ordered Bayer dithering to BOTH background & foreground + 1px dark contour."""
    bg = np.array(bg_img, dtype=np.float32)
    fg = np.array(fg_rgba, dtype=np.float32)
    alpha = fg[:, :, 3] / 255.0
    mask = fg[:, :, 3] > 26

    comp = bg * (1.0 - alpha[:, :, None]) + fg[:, :, :3] * alpha[:, :, None]
    step = np.where(mask[:, :, None], fg_step, bg_step)
    strength = np.where(mask[:, :, None], fg_step * 0.78, bg_step * 0.80)
    quant = np.clip(np.round((comp + BAYER_TILED[:, :, None] * strength) / step) * step, 0, 255).astype(np.uint8)

    m = mask.astype(bool)
    dil = m.copy()
    dil[1:, :] |= m[:-1, :]
    dil[:-1, :] |= m[1:, :]
    dil[:, 1:] |= m[:, :-1]
    dil[:, :-1] |= m[:, 1:]
    edge = dil & (~m)
    quant[edge] = outline_rgb
    return quant


def draw_minimal_hud(rgb_arr, pill_txt, pill_rgb, callouts, st, proj_fn=proj):
    """Draw compact top-left speed/status pill + clamped safe-zone <=3 word callouts."""
    hud_img = Image.fromarray(rgb_arr)
    hd = ImageDraw.Draw(hud_img)
    f9, f8 = load_pixel_font(9), load_pixel_font(8)

    pb = hd.textbbox((0, 0), pill_txt, font=f9)
    pw = (pb[2] - pb[0]) + 14
    hd.rectangle([10, 12, 10 + pw, 27], fill=pill_rgb, outline=(14, 14, 30))
    hd.text((17, 14), pill_txt, font=f9, fill=(255, 255, 255))

    for lbl, pt, dx, dy in callouts:
        cx, cy, _ = proj_fn(pt[0], pt[1], pt[2], st)
        ex = max(18, min(VW - 18, cx + dx))
        ey = max(48, min(VH - 92, cy + dy))
        hd.line([(cx, cy), (ex, ey)], fill=(14, 14, 30), width=3)
        hd.line([(cx, cy), (ex, ey)], fill=(255, 255, 255), width=1)
        hd.rectangle([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 232, 117), outline=(14, 14, 30))
        lb = hd.textbbox((0, 0), lbl, font=f8)
        lw = (lb[2] - lb[0]) + 8
        lx = max(14, min(VW - lw - 14, ex - 4 if dx >= 0 else ex - lw + 4))
        hd.rectangle([lx, ey - 7, lx + lw, ey + 6], fill=(244, 240, 226), outline=(14, 14, 30))
        hd.text((lx + 4, ey - 5), lbl, font=f8, fill=(14, 14, 30))
    return np.array(hud_img)


def render_showcase(out_path=None):
    """Render a 270x480 -> 4x nearest-neighbor visual showcase of all pixel_art_kit primitives."""
    if out_path is None:
        out_path = os.path.join(tempfile.gettempdir(), "pixel_art_kit_showcase.png")
    yy, xx = np.mgrid[0:VH, 0:VW]
    dist = np.clip(np.hypot(xx - VW * 0.5, yy - VH * 0.45) / 250.0, 0.0, 1.0)
    bg_arr = (np.array([38, 48, 72]) * (1 - dist[:, :, None]) + np.array([12, 14, 28]) * dist[:, :, None]).astype(np.uint8)
    bg = Image.fromarray(bg_arr)
    fg = Image.new("RGBA", (VW, VH), (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)

    draw_beveled_housing(d, 22, 46, 124, 128, "crimson_enamel", bolts=True, vents=3)
    draw_glass_panel(d, 146, 48, 246, 126, "tinted_glass", wiper=True)
    draw_copper_coil(d, 28, 152, 86, 232, phase=0.8, wire_pitch=4)
    draw_gear_wheel(d, 142, 192, 28, teeth=14, phase=0.3, mat="chrome")
    draw_coil_spring(d, 218, 150, 234, 24, coils=9, mat="brass", thickness=2)
    draw_tapered_cone(d, 56, 84, 258, 28, 112, 336, "brushed_steel", slices=16)
    draw_pixel_flame(d, 194, 338, 24, 78, t_sec=1.2, intensity=1.0)
    draw_wood_plank(d, 20, 360, 250, 404, "wood_oak")
    draw_glow_orb(d, 222, 272, 8)

    pix = composite_bayer_outline(bg, fg)
    st = dict(yaw=0.0, zoom=1.0, cam_x=0.0, cam_y=0.0, shake_x=0.0, shake_y=0.0)
    pix = draw_minimal_hud(pix, "PIXEL KIT v3", (37, 99, 235), [], st)
    up = np.repeat(np.repeat(pix, SCALE, axis=0), SCALE, axis=1)
    Image.fromarray(up).save(out_path)
    print(f"Saved pixel_art_kit showcase to {out_path} ({OW}x{OH})")


if __name__ == "__main__":
    render_showcase()
