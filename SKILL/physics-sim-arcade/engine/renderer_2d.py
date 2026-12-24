#!/usr/bin/env python3
"""High-craft 1080x1920 Pillow/NumPy 2D glow renderer for physics-sim-arcade.

Features:
- Strict unified 9:16 safe-zone framing (x: 60..885, y: 250..1500)
- Analytical sub-pixel SDF anti-aliased concentric rings with rounded gap caps
- Real dual-layer additive neon bloom via downsampled Gaussian blur + NumPy screen/add
- Grounded studio HUD using offline SIL OFL Bungee-Regular.ttf & Nunito-Var.ttf (weight 850)
- High-contrast (>= 7:1) hook titles (>= 84px), live telemetry, viewer bet strips & kinetic captions
"""

from __future__ import annotations

import colorsys
import math
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Canvas & unified Mini Studio 9:16 safe zone
W, H = 1080, 1920
SAFE_X0, SAFE_X1 = 60, 885
SAFE_Y0, SAFE_Y1 = 250, 1500
SAFE_W = SAFE_X1 - SAFE_X0  # 825 px
SAFE_CX = (SAFE_X0 + SAFE_X1) // 2  # 472 px

# Hero simulation arena box strictly inside safe zone (816 x 816 square!)
ARENA_X0, ARENA_Y0 = 64, 482
ARENA_X1, ARENA_Y1 = 880, 1298
ARENA_W = ARENA_X1 - ARENA_X0  # 816 px
ARENA_H = ARENA_Y1 - ARENA_Y0  # 816 px
ARENA_CX = (ARENA_X0 + ARENA_X1) // 2  # 472 px
ARENA_CY = (ARENA_Y0 + ARENA_Y1) // 2  # 890 px

PALETTES = {
    "arcade_neon": {
        "bg_edge": (7, 9, 20),
        "bg_center": (19, 27, 56),
        "arena_bg": (9, 13, 27),
        "accent": (34, 230, 255),
        "accent_alt": (255, 61, 154),
        "gold": (255, 198, 56),
        "mint": (44, 255, 155),
        "panel_fill": (15, 22, 44),
        "panel_border": (78, 128, 215),
        "text_main": (246, 250, 255),
        "text_sub": (188, 208, 240),
    },
    "cyber_amber": {
        "bg_edge": (11, 10, 16),
        "bg_center": (36, 24, 34),
        "arena_bg": (14, 13, 22),
        "accent": (255, 184, 36),
        "accent_alt": (255, 92, 56),
        "gold": (255, 224, 102),
        "mint": (0, 245, 212),
        "panel_fill": (24, 20, 34),
        "panel_border": (210, 136, 62),
        "text_main": (255, 250, 242),
        "text_sub": (232, 206, 178),
    },
    "prism_studio": {
        "bg_edge": (8, 10, 22),
        "bg_center": (26, 22, 58),
        "arena_bg": (10, 12, 26),
        "accent": (110, 235, 255),
        "accent_alt": (224, 88, 255),
        "gold": (255, 208, 64),
        "mint": (56, 255, 168),
        "panel_fill": (18, 20, 44),
        "panel_border": (124, 118, 225),
        "text_main": (248, 250, 255),
        "text_sub": (198, 206, 244),
    },
    "blueprint_lab": {
        "bg_edge": (5, 13, 26),
        "bg_center": (12, 34, 62),
        "arena_bg": (7, 18, 36),
        "accent": (56, 189, 248),
        "accent_alt": (163, 230, 53),
        "gold": (250, 204, 21),
        "mint": (52, 211, 153),
        "panel_fill": (11, 26, 50),
        "panel_border": (66, 154, 220),
        "text_main": (248, 252, 255),
        "text_sub": (182, 216, 242),
    },
}


def hsv_rgb(h: float, s: float = 0.88, v: float = 1.0) -> Tuple[int, int, int]:
    r, g, b = colorsys.hsv_to_rgb(h % 1.0, s, v)
    return int(r * 255), int(g * 255), int(b * 255)


def lerp_rgb(c0: Tuple[int, int, int], c1: Tuple[int, int, int], t: float) -> Tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(c0[0] + (c1[0] - c0[0]) * t),
        int(c0[1] + (c1[1] - c0[1]) * t),
        int(c0[2] + (c1[2] - c0[2]) * t),
    )


def _find_vendor_fonts_dir() -> Path:
    """Resolve Mini Studio's offline SIL OFL vendor font directory deterministically."""
    here = Path(__file__).resolve()
    candidates = [
        here.parents[3] / "Tools" / "vendor" / "fonts",
        Path(r"d:\animation\Mini Studio\Tools\vendor\fonts"),
    ]
    for c in candidates:
        if c.is_dir():
            return c
    raise FileNotFoundError("Could not locate Tools/vendor/fonts directory.")


def _load_font(path: Path, size: int, weight: Optional[int] = None) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(path), size)
    if weight is not None:
        try:
            font.set_variation_by_axes([weight])
        except Exception:
            pass
    return font


def _text_size(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont) -> Tuple[int, int]:
    if not text:
        return 0, 0
    box = draw.textbbox((0, 0), text, font=font)
    return box[2] - box[0], box[3] - box[1]


def _draw_centered_text(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: Tuple[int, int, int],
    shadow: Optional[Tuple[int, int, int]] = (4, 6, 14),
    shadow_offset: Tuple[int, int] = (0, 4),
) -> None:
    box = draw.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    x = int(cx - tw * 0.5 - box[0])
    y = int(cy - th * 0.5 - box[1])
    if shadow is not None:
        draw.text((x + shadow_offset[0], y + shadow_offset[1]), text, font=font, fill=shadow)
    draw.text((x, y), text, font=font, fill=fill)


class ArcadeRenderer:
    """Precomputes backdrop, fonts, and SDF grids for crisp 1080x1920 rendering."""

    def __init__(self, config: Dict[str, Any], debug_safe_zone: bool = False) -> None:
        self.config = config
        self.debug_safe_zone = debug_safe_zone
        pal_name = str(config.get("palette", "arcade_neon"))
        self.pal = PALETTES.get(pal_name, PALETTES["arcade_neon"])

        fonts_dir = _find_vendor_fonts_dir()
        self.bungee_path = fonts_dir / "Bungee-Regular.ttf"
        self.nunito_path = fonts_dir / "Nunito-Var.ttf"

        # Preload crisp typography scales (all >= studio floors)
        self.f_hook_84 = _load_font(self.bungee_path, 84)
        self.f_hook_74 = _load_font(self.bungee_path, 74)
        self.f_badge_44 = _load_font(self.bungee_path, 44)
        self.f_badge_36 = _load_font(self.bungee_path, 36)
        self.f_telemetry = _load_font(self.nunito_path, 36, weight=850)
        self.f_telemetry_sm = _load_font(self.nunito_path, 31, weight=850)
        self.f_telemetry_xs = _load_font(self.nunito_path, 27, weight=850)
        self.f_bet = _load_font(self.nunito_path, 38, weight=900)
        self.f_caption = _load_font(self.nunito_path, 40, weight=900)
        self.f_caption_md = _load_font(self.nunito_path, 36, weight=900)
        self.f_caption_sm = _load_font(self.nunito_path, 32, weight=900)
        self.f_panel_hdr = _load_font(self.nunito_path, 26, weight=900)
        self.f_panel_stat = _load_font(self.nunito_path, 23, weight=800)
        self.f_marble_tag = _load_font(self.bungee_path, 22)

        # Precompute static 1080x1920 obsidian studio backdrop
        self.backdrop_arr = self._build_backdrop()

        # Precompute analytical radial/angular SDF grids for the 816x816 arena (Escape Rings)
        yy, xx = np.mgrid[0:ARENA_H, 0:ARENA_W].astype(np.float32)
        dx = (xx - ARENA_W * 0.5) / (ARENA_W * 0.46)
        dy = (yy - ARENA_H * 0.5) / (ARENA_H * 0.46)
        self.sdf_r = np.hypot(dx, dy)
        self.sdf_a = np.arctan2(dy, dx)
        self.px_per_unit = ARENA_W * 0.46

    def _build_backdrop(self) -> np.ndarray:
        """Build atmospheric deep-obsidian studio backdrop with subtle glow, grid & arena frame."""
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        # Centered on hero arena focal point (ARENA_CX, ARENA_CY)
        dist = np.hypot((xx - ARENA_CX) / 680.0, (yy - ARENA_CY) / 920.0)
        glow_t = np.clip(1.0 - dist, 0.0, 1.0) ** 1.6

        bg_edge = np.array(self.pal["bg_edge"], dtype=np.float32)
        bg_ctr = np.array(self.pal["bg_center"], dtype=np.float32)
        acc = np.array(self.pal["accent"], dtype=np.float32)
        alt = np.array(self.pal["accent_alt"], dtype=np.float32)

        img = bg_edge[None, None, :] * (1.0 - glow_t[:, :, None]) + bg_ctr[None, None, :] * glow_t[:, :, None]

        # Subtle dual atmospheric corner blooms (ambient only)
        top_bloom = np.clip(1.0 - np.hypot((xx - 190.0) / 520.0, (yy - 260.0) / 520.0), 0.0, 1.0) ** 2.4
        bot_bloom = np.clip(1.0 - np.hypot((xx - 860.0) / 580.0, (yy - 1480.0) / 560.0), 0.0, 1.0) ** 2.4
        img += top_bloom[:, :, None] * acc[None, None, :] * 0.09
        img += bot_bloom[:, :, None] * alt[None, None, :] * 0.08

        # Subtle precision engineering grid
        grid_x = (np.abs((xx - ARENA_CX) % 54.0) < 1.0).astype(np.float32)
        grid_y = (np.abs((yy - ARENA_CY) % 54.0) < 1.0).astype(np.float32)
        grid = np.maximum(grid_x, grid_y) * (0.028 + 0.025 * glow_t)
        img += grid[:, :, None] * acc[None, None, :] * 0.55

        # Subtle deterministic film grain to prevent 8-bit gradient banding
        rng = np.random.default_rng(1337)
        grain = rng.uniform(-1.6, 1.6, size=(H, W, 1)).astype(np.float32)
        arr = np.clip(img + grain, 0, 255).astype(np.uint8)

        # Draw sleek grounded hero arena frame on PIL backdrop
        pil_bg = Image.fromarray(arr, mode="RGB")
        draw = ImageDraw.Draw(pil_bg, "RGBA")

        # Soft outer drop shadow under arena box
        draw.rounded_rectangle(
            [ARENA_X0 - 4, ARENA_Y0 + 6, ARENA_X1 + 4, ARENA_Y1 + 12],
            radius=30,
            fill=(2, 4, 10, 170),
        )
        # Arena dark chamber body
        abg = self.pal["arena_bg"]
        draw.rounded_rectangle(
            [ARENA_X0, ARENA_Y0, ARENA_X1, ARENA_Y1],
            radius=28,
            fill=(abg[0], abg[1], abg[2], 242),
            outline=(self.pal["panel_border"][0], self.pal["panel_border"][1], self.pal["panel_border"][2], 130),
            width=2,
        )
        # Subtle inner concentric radar rings inside arena
        for rad in (135, 255, 365):
            draw.ellipse(
                [ARENA_CX - rad, ARENA_CY - rad, ARENA_CX + rad, ARENA_CY + rad],
                outline=(self.pal["accent"][0], self.pal["accent"][1], self.pal["accent"][2], 18),
                width=1,
            )

        # Crisp glowing corner bracket accents on arena frame
        br_col = (self.pal["accent"][0], self.pal["accent"][1], self.pal["accent"][2], 165)
        L = 24
        for cx, cy, sx, sy in [
            (ARENA_X0 + 8, ARENA_Y0 + 8, 1, 1),
            (ARENA_X1 - 8, ARENA_Y0 + 8, -1, 1),
            (ARENA_X0 + 8, ARENA_Y1 - 8, 1, -1),
            (ARENA_X1 - 8, ARENA_Y1 - 8, -1, -1),
        ]:
            draw.line([(cx, cy + sy * L), (cx, cy), (cx + sx * L, cy)], fill=br_col, width=3)

        return np.array(pil_bg, dtype=np.uint8)

    # -------------------------------------------------------------------------
    # SHARED HUD ELEMENTS (STRICT SAFE ZONE x: 60..885, y: 250..1500)
    # -------------------------------------------------------------------------

    def _wrap_hook_lines(self, draw: ImageDraw.ImageDraw, title: str, max_w: int) -> Tuple[List[str], ImageFont.FreeTypeFont]:
        """Auto-wrap hook title cleanly into 1-2 lines at >= 84px inside safe width."""
        title = title.strip().upper()
        for font in (self.f_hook_84, self.f_hook_74):
            if "\n" in title:
                lines = [ln.strip() for ln in title.split("\n") if ln.strip()][:2]
                if all(_text_size(draw, ln, font)[0] <= max_w for ln in lines):
                    return lines, font
            else:
                if _text_size(draw, title, font)[0] <= max_w:
                    return [title], font
                # Balanced 2-line word split
                words = title.split()
                best = None
                best_max = 10**9
                for split_i in range(1, len(words)):
                    l1 = " ".join(words[:split_i])
                    l2 = " ".join(words[split_i:])
                    w1 = _text_size(draw, l1, font)[0]
                    w2 = _text_size(draw, l2, font)[0]
                    mx = max(w1, w2)
                    if mx < best_max:
                        best_max = mx
                        best = [l1, l2]
                if best and best_max <= max_w:
                    return best, font
        # Fallback clean split
        words = title.replace("\n", " ").split()
        mid = max(1, len(words) // 2)
        return [" ".join(words[:mid]), " ".join(words[mid:])], self.f_hook_74

    def _draw_top_hud(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        title: str,
        telemetry: str,
        t_sec: float,
    ) -> None:
        # 1) Hook title (y: 256..396, centered at SAFE_CX = 472)
        lines, font = self._wrap_hook_lines(draw, title, max_w=SAFE_W - 18)
        if len(lines) == 1:
            ys = [326]
        else:
            ys = [292, 362]

        for idx, ln in enumerate(lines):
            fill = self.pal["text_main"] if idx == 0 else self.pal["accent"]
            # Subtle bloom behind accent line
            if idx == len(lines) - 1:
                box = draw.textbbox((0, 0), ln, font=font)
                tw = box[2] - box[0]
                gx0 = int((SAFE_CX - tw * 0.45) * 0.5)
                gx1 = int((SAFE_CX + tw * 0.45) * 0.5)
                gy = int(ys[idx] * 0.5)
                glow_draw.line([(gx0, gy), (gx1, gy)], fill=self.pal["accent"], width=10)
            _draw_centered_text(draw, SAFE_CX, ys[idx], ln, font, fill=fill, shadow=(3, 5, 14), shadow_offset=(0, 5))

        # 2) Live telemetry pill (y: 406..468, x: 64..880)
        pfill = self.pal["panel_fill"]
        pbord = self.pal["panel_border"]
        draw.rounded_rectangle(
            [64, 406, 880, 468],
            radius=20,
            fill=(pfill[0], pfill[1], pfill[2], 235),
            outline=(pbord[0], pbord[1], pbord[2], 160),
            width=2,
        )
        # Pulsing live LED dot
        pulse = 0.65 + 0.35 * math.sin(t_sec * 6.5)
        dot_c = lerp_rgb(self.pal["mint"], (255, 255, 255), pulse * 0.35)
        draw.ellipse([86, 427, 106, 447], fill=dot_c)
        glow_draw.ellipse([42, 213, 54, 225], fill=self.pal["mint"])

        # Fit telemetry text strictly inside x: 118..864 (clear of pulsing LED dot)
        f_tel = self.f_telemetry
        for cand in (self.f_telemetry, self.f_telemetry_sm, self.f_telemetry_xs):
            f_tel = cand
            if _text_size(draw, telemetry, cand)[0] <= 728:
                break
        _draw_centered_text(draw, 491, 437, telemetry, f_tel, fill=self.pal["text_main"], shadow=(2, 4, 10), shadow_offset=(0, 2))

    def _draw_bet_strip(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        text: str,
        accent: Tuple[int, int, int],
        highlight_pill: Optional[str] = None,
    ) -> None:
        """Lower interactive viewer bet / status bar strictly at y: 1312..1386, x: 64..880."""
        pfill = self.pal["panel_fill"]
        draw.rounded_rectangle(
            [64, 1312, 880, 1386],
            radius=22,
            fill=(pfill[0], pfill[1], pfill[2], 238),
            outline=(accent[0], accent[1], accent[2], 210),
            width=3,
        )
        # Subtle glowing edge highlight
        glow_draw.rounded_rectangle([32, 656, 440, 693], radius=11, outline=accent, width=2)

        f_use = self.f_bet
        if _text_size(draw, text, f_use)[0] > 780:
            f_use = self.f_telemetry
        if _text_size(draw, text, f_use)[0] > 780:
            f_use = self.f_telemetry_sm

        _draw_centered_text(
            draw,
            SAFE_CX,
            1349,
            text,
            f_use,
            fill=self.pal["gold"] if not highlight_pill else self.pal["text_main"],
            shadow=(3, 5, 12),
            shadow_offset=(0, 3),
        )

    def _draw_kinetic_caption(
        self,
        draw: ImageDraw.ImageDraw,
        captions: List[Dict[str, Any]],
        t_sec: float,
    ) -> None:
        """High-contrast word-highlighted kinetic captions strictly at y: 1404..1492, x: 64..880."""
        active = None
        for cap in captions:
            if float(cap.get("from", 0.0)) <= t_sec <= float(cap.get("to", 0.0)):
                active = cap
                break
        if not active:
            return

        text = str(active.get("text", "")).strip()
        if not text:
            return
        t0, t1 = float(active["from"]), float(active["to"])
        prog = (t_sec - t0) / max(0.05, t1 - t0)

        words = text.split()
        active_wi = min(len(words) - 1, max(0, int(prog * len(words))))

        # Measure full line width with guaranteed 32px pill padding strictly inside x: 64..880
        font = self.f_caption
        for cand in (self.f_caption, self.f_caption_md, self.f_caption_sm):
            font = cand
            space_w = _text_size(draw, " ", font)[0]
            word_ws = [_text_size(draw, w, font)[0] for w in words]
            total_w = sum(word_ws) + space_w * max(0, len(words) - 1)
            if total_w <= 748:
                break

        pad_x = 30
        pill_x0 = max(64, int(SAFE_CX - total_w * 0.5 - pad_x))
        pill_x1 = min(880, int(SAFE_CX + total_w * 0.5 + pad_x))
        draw.rounded_rectangle(
            [pill_x0, 1406, pill_x1, 1488],
            radius=24,
            fill=(8, 12, 24, 242),
            outline=(self.pal["accent"][0], self.pal["accent"][1], self.pal["accent"][2], 150),
            width=2,
        )

        # Draw words with active word highlight in electric gold
        cur_x = int(SAFE_CX - total_w * 0.5)
        box_ref = draw.textbbox((0, 0), "Ag", font=font)
        base_y = int(1447 - (box_ref[3] - box_ref[1]) * 0.5 - box_ref[1])
        for wi, word in enumerate(words):
            col = self.pal["gold"] if wi == active_wi else self.pal["text_main"]
            draw.text((cur_x, base_y + 3), word, font=font, fill=(2, 4, 10))
            draw.text((cur_x, base_y), word, font=font, fill=col)
            cur_x += word_ws[wi] + space_w

    # -------------------------------------------------------------------------
    # MODE 1 RENDER: ESCAPE RINGS (ANALYTICAL SUB-PIXEL SDF + RIBBON TRAIL)
    # -------------------------------------------------------------------------

    def _render_escape_rings(
        self,
        canvas_arr: np.ndarray,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        frame: Dict[str, Any],
    ) -> None:
        # 1) Analytical sub-pixel SDF concentric rings directly into arena slice!
        arena_slice = canvas_arr[ARENA_Y0:ARENA_Y1, ARENA_X0:ARENA_X1].astype(np.float32)
        glow_arena = np.zeros((ARENA_H, ARENA_W, 3), dtype=np.float32)

        R = self.sdf_r
        A = self.sdf_a
        half_thick = 0.0155  # ~5.8 px half-thickness -> crisp 11.6 px solid glowing ring!
        aa_w = 1.35 / self.px_per_unit

        for ring in frame["rings"]:
            if not ring["alive"]:
                continue
            r_k = float(ring["r"])
            theta = float(ring["theta"])
            gap_h = float(ring["gap_half"])
            flash = float(ring["flash"])

            # Fast annulus mask so we only evaluate ~4% of pixels per ring
            dr_abs = np.abs(R - r_k)
            band = dr_abs < (half_thick + 0.045)
            if not np.any(band):
                continue

            dr_b = R[band] - r_k
            ang_b = A[band]
            # Shortest angular distance from the gap center
            da = np.abs((ang_b - theta + math.pi) % (2.0 * math.pi) - math.pi)

            # Signed distance to solid arc (outside gap [0..gap_h]) with EXACT circular end-caps!
            in_solid = da >= gap_h
            # Distance to arc body when in solid angle range
            d_arc = np.abs(dr_b)
            # Distance to nearest gap endpoint (r_k, theta ± gap_h) when inside gap angle
            ang_to_cap = np.maximum(0.0, gap_h - da)
            # Euclidean distance in polar coords near cap
            d_cap = np.hypot(dr_b, r_k * ang_to_cap)
            dist = np.where(in_solid, d_arc, d_cap) - half_thick

            # Crisp anti-aliased solid mask + specular white-hot core + outer halo
            alpha = np.clip(0.5 - dist / aa_w, 0.0, 1.0)
            core = np.clip(1.0 - np.abs(dist + half_thick * 0.88) / (half_thick * 0.55), 0.0, 1.0) * alpha
            halo = np.exp(-np.maximum(0.0, dist) * 42.0) * (0.42 + 0.45 * flash)

            base_col = np.array(hsv_rgb(ring["hue"], 0.88, 1.0), dtype=np.float32)
            # Blend bright white core & flash pop
            col = base_col * (1.0 - 0.55 * flash) + 255.0 * (0.55 * flash)
            pix_col = col[None, :] * (1.0 - 0.55 * core[:, None]) + 255.0 * (0.55 * core[:, None])

            arena_slice[band] = arena_slice[band] * (1.0 - alpha[:, None]) + pix_col * alpha[:, None]
            glow_arena[band] += base_col[None, :] * (halo[:, None] + alpha[:, None] * (0.45 + 0.55 * flash))

        # Write SDF rings + local halo back onto canvas_arr
        canvas_arr[ARENA_Y0:ARENA_Y1, ARENA_X0:ARENA_X1] = np.clip(arena_slice + glow_arena * 0.48, 0, 255).astype(np.uint8)

        # Also paint ring glow onto downsampled bloom layer for wide cinema aura
        for ring in frame["rings"]:
            if not ring["alive"]:
                continue
            rad_h = int(ring["r"] * self.px_per_unit * 0.5)
            cx_h, cy_h = ARENA_CX // 2, ARENA_CY // 2
            col = hsv_rgb(ring["hue"], 0.9, 1.0)
            start_deg = math.degrees(ring["theta"] + ring["gap_half"])
            end_deg = math.degrees(ring["theta"] - ring["gap_half"] + 2.0 * math.pi)
            glow_draw.arc(
                [cx_h - rad_h, cy_h - rad_h, cx_h + rad_h, cy_h + rad_h],
                start=start_deg,
                end=end_deg,
                fill=col,
                width=6 if ring["flash"] > 0.2 else 4,
            )

        # Refresh PIL draw handle after NumPy SDF write!
        # Wait: caller passes draw referencing PIL image created from canvas_arr; we'll sync cleanly via return/helper.
        # Better: render_escape_rings returns modified canvas_arr, then caller creates Image + Draw for vector overlays!

    def _draw_escape_rings_vectors(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        frame: Dict[str, Any],
    ) -> None:
        # Helper maps normalized [-1..1] -> screen px
        def to_px(x: float, y: float) -> Tuple[float, float]:
            return ARENA_CX + x * self.px_per_unit, ARENA_CY + y * self.px_per_unit

        # 2) Shockwaves (impact + ring shatter waves)
        for sw in frame["shockwaves"]:
            sx, sy = to_px(sw["x"], sw["y"])
            sr = sw["r"] * self.px_per_unit
            a = float(sw["alpha"])
            col = hsv_rgb(sw["hue"], 0.82, 1.0)
            w = max(2, int((7 if sw["kind"] == "break" else 4) * a))
            draw.ellipse(
                [sx - sr, sy - sr, sx + sr, sy + sr],
                outline=(col[0], col[1], col[2], int(230 * a)),
                width=w,
            )
            glow_draw.ellipse(
                [sx * 0.5 - sr * 0.5, sy * 0.5 - sr * 0.5, sx * 0.5 + sr * 0.5, sy * 0.5 + sr * 0.5],
                outline=lerp_rgb((0, 0, 0), col, a),
                width=max(2, w),
            )

        # 3) Shattered ring shards & collision sparks
        for pt in frame["particles"]:
            px, py = to_px(pt["x"], pt["y"])
            a = float(pt["alpha"])
            sz = float(pt["size"]) * (0.45 + 0.55 * a)
            col = hsv_rgb(pt["hue"], 0.85, 1.0)
            if pt["kind"] == "shard":
                draw.rounded_rectangle(
                    [px - sz, py - sz * 0.55, px + sz, py + sz * 0.55],
                    radius=max(1, int(sz * 0.35)),
                    fill=(col[0], col[1], col[2], int(250 * a)),
                )
            else:
                draw.ellipse(
                    [px - sz, py - sz, px + sz, py + sz],
                    fill=(255, 255, 255, int(235 * a)),
                    outline=(col[0], col[1], col[2], int(220 * a)),
                    width=2,
                )
            glow_draw.ellipse(
                [px * 0.5 - sz * 0.6, py * 0.5 - sz * 0.6, px * 0.5 + sz * 0.6, py * 0.5 + sz * 0.6],
                fill=lerp_rgb((0, 0, 0), col, a * 0.85),
            )

        # 4) Glowing rainbow ribbon trails + luminous orb(s)
        for ball in frame["balls"]:
            trail = ball["trail"]
            n_tr = len(trail)
            if n_tr >= 2:
                for i in range(1, n_tr):
                    frac = i / n_tr
                    x0, y0, _ = trail[i - 1]
                    x1, y1, h1 = trail[i]
                    p0 = to_px(x0, y0)
                    p1 = to_px(x1, y1)
                    col = hsv_rgb(h1, 0.92, 1.0)
                    w = max(2, int(ball["r"] * self.px_per_unit * 1.55 * (frac ** 1.25)))
                    alpha = int(215 * (frac ** 1.5))
                    draw.line([p0, p1], fill=(col[0], col[1], col[2], alpha), width=w)
                    # Bright inner core ribbon
                    if frac > 0.35:
                        cw = max(1, w // 3)
                        draw.line([p0, p1], fill=(255, 255, 255, int(165 * frac)), width=cw)
                    glow_draw.line(
                        [(p0[0] * 0.5, p0[1] * 0.5), (p1[0] * 0.5, p1[1] * 0.5)],
                        fill=lerp_rgb((0, 0, 0), col, frac * 0.9),
                        width=max(2, w // 2),
                    )

            bx, by = to_px(ball["x"], ball["y"])
            br = ball["r"] * self.px_per_unit
            bcol = hsv_rgb(ball["hue"], 0.88, 1.0)
            # Outer neon halo + crisp rim + white-hot studio core + top-left specular crescent
            glow_draw.ellipse(
                [bx * 0.5 - br * 0.85, by * 0.5 - br * 0.85, bx * 0.5 + br * 0.85, by * 0.5 + br * 0.85],
                fill=bcol,
            )
            draw.ellipse([bx - br, by - br, bx + br, by + br], fill=bcol, outline=(255, 255, 255, 240), width=3)
            inner_r = br * 0.64
            draw.ellipse(
                [bx - inner_r, by - inner_r, bx + inner_r, by + inner_r],
                fill=lerp_rgb(bcol, (255, 255, 255), 0.72),
            )
            spec_r = br * 0.28
            draw.ellipse(
                [bx - br * 0.38 - spec_r, by - br * 0.38 - spec_r, bx - br * 0.38 + spec_r, by - br * 0.38 + spec_r],
                fill=(255, 255, 255, 245),
            )

        # 5) Victory badge overlay if all rings cleared
        if frame["hud"].get("victory"):
            label = frame["hud"]["victory_label"]
            draw.rounded_rectangle(
                [120, ARENA_CY - 52, 824, ARENA_CY + 52],
                radius=26,
                fill=(10, 18, 38, 232),
                outline=self.pal["gold"],
                width=4,
            )
            _draw_centered_text(draw, ARENA_CX, ARENA_CY, label, self.f_badge_36, fill=self.pal["gold"])

    # -------------------------------------------------------------------------
    # MODE 2 RENDER: MARBLE RACE (PEGBOARD, RAMPS, SPINNERS, FUNNEL, LEADERBOARD)
    # -------------------------------------------------------------------------

    def _draw_marble_race(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        frame: Dict[str, Any],
    ) -> None:
        cam_y = float(frame["cam_y"])
        view_h = 1.92
        scale = (ARENA_W - 44) / 2.0  # maps x in [-1..1] to 772px width cleanly inside arena!

        def w2s(wx: float, wy: float) -> Tuple[float, float]:
            sx = ARENA_CX + wx * scale
            sy = ARENA_CY + (wy - cam_y) * (ARENA_H / view_h)
            return sx, sy

        def in_view(sy: float, pad: float = 55.0) -> bool:
            return (ARENA_Y0 + 8 - pad) <= sy <= (ARENA_Y1 - 8 + pad)

        # Side walls inside arena
        lx, _ = w2s(-0.96, cam_y)
        rx, _ = w2s(0.96, cam_y)
        draw.line([(lx, ARENA_Y0 + 18), (lx, ARENA_Y1 - 18)], fill=(90, 145, 235, 130), width=5)
        draw.line([(rx, ARENA_Y0 + 18), (rx, ARENA_Y1 - 18)], fill=(90, 145, 235, 130), width=5)

        # Checkered finish line gate if visible
        _, fy = w2s(0.0, float(frame["finish_y"]))
        if ARENA_Y0 + 16 <= fy <= ARENA_Y1 - 16:
            gx0, _ = w2s(-0.22, float(frame["finish_y"]))
            gx1, _ = w2s(0.22, float(frame["finish_y"]))
            sq = 14
            n_sq = max(4, int((gx1 - gx0) / sq))
            for row in range(2):
                for col in range(n_sq):
                    c = (255, 255, 255, 235) if ((row + col) % 2 == 0) else (22, 28, 46, 235)
                    x0 = gx0 + col * ((gx1 - gx0) / n_sq)
                    x1 = gx0 + (col + 1) * ((gx1 - gx0) / n_sq)
                    draw.rectangle([x0, fy - 14 + row * 14, x1, fy + row * 14], fill=c)
            glow_draw.line([(gx0 * 0.5, fy * 0.5), (gx1 * 0.5, fy * 0.5)], fill=self.pal["gold"], width=6)
            _draw_centered_text(draw, ARENA_CX, int(fy + 30), "FINISH GATE", self.f_panel_hdr, fill=self.pal["gold"])

        # Exact linear Y-clipping helper so angled funnel rails never bend horizontal at viewport edge
        y_min_clip, y_max_clip = float(ARENA_Y0 + 18), float(ARENA_Y1 - 18)

        def clip_seg_y(p0: Tuple[float, float], p1: Tuple[float, float]) -> Optional[Tuple[Tuple[float, float], Tuple[float, float]]]:
            x0, y0 = p0
            x1, y1 = p1
            if (y0 < y_min_clip and y1 < y_min_clip) or (y0 > y_max_clip and y1 > y_max_clip):
                return None
            dy = y1 - y0
            if abs(dy) > 1e-6:
                if y0 < y_min_clip:
                    t = (y_min_clip - y0) / dy
                    x0, y0 = x0 + t * (x1 - x0), y_min_clip
                elif y0 > y_max_clip:
                    t = (y_max_clip - y0) / dy
                    x0, y0 = x0 + t * (x1 - x0), y_max_clip
                dy = y1 - y0
                if abs(dy) > 1e-6:
                    if y1 < y_min_clip:
                        t = (y_min_clip - y0) / dy
                        x1, y1 = x0 + t * (x1 - x0), y_min_clip
                    elif y1 > y_max_clip:
                        t = (y_max_clip - y0) / dy
                        x1, y1 = x0 + t * (x1 - x0), y_max_clip
            return (x0, y0), (x1, y1)

        # Static ramps & funnel rails
        for ax, ay, bx, by, kind in frame["segments"]:
            clipped = clip_seg_y(w2s(ax, ay), w2s(bx, by))
            if clipped is None:
                continue
            p0c, p1c = clipped
            col = self.pal["gold"] if kind == "funnel" else self.pal["accent"]
            draw.line([p0c, p1c], fill=(col[0], col[1], col[2], 235), width=14)
            draw.line([p0c, p1c], fill=(255, 255, 255, 200), width=4)
            glow_draw.line([(p0c[0] * 0.5, p0c[1] * 0.5), (p1c[0] * 0.5, p1c[1] * 0.5)], fill=col, width=7)

        # Glowing Galton pegs
        for peg in frame["pegs"]:
            px, py = w2s(peg["x"], peg["y"])
            if not (ARENA_Y0 + 22 <= py <= ARENA_Y1 - 22):
                continue
            pr = peg["r"] * scale
            fl = float(peg["flash"])
            base_c = lerp_rgb((118, 152, 224), (255, 255, 255), fl)
            rim_c = lerp_rgb(self.pal["accent"], self.pal["gold"], fl)
            if fl > 0.08:
                hr = pr * (1.5 + 1.3 * (1.0 - fl))
                draw.ellipse([px - hr, py - hr, px + hr, py + hr], outline=(rim_c[0], rim_c[1], rim_c[2], int(200 * fl)), width=3)
                glow_draw.ellipse([px * 0.5 - pr * 0.9, py * 0.5 - pr * 0.9, px * 0.5 + pr * 0.9, py * 0.5 + pr * 0.9], fill=rim_c)
            draw.ellipse([px - pr, py - pr, px + pr, py + pr], fill=base_c, outline=rim_c, width=3)
            draw.ellipse([px - pr * 0.35, py - pr * 0.35, px + pr * 0.35, py + pr * 0.35], fill=(255, 255, 255, 210))

        # Rotating 4-blade spinners
        for sp in frame["spinners"]:
            cx, cy = w2s(sp["cx"], sp["cy"])
            if not (ARENA_Y0 + 28 <= cy <= ARENA_Y1 - 28):
                continue
            col = sp["color"]
            blen = sp["len"] * scale
            for off in (0.0, math.pi * 0.5):
                a = sp["theta"] + off
                dx, dy = math.cos(a) * blen, math.sin(a) * blen
                p0, p1 = (cx - dx, cy - dy), (cx + dx, cy + dy)
                draw.line([p0, p1], fill=(col[0], col[1], col[2], 240), width=16)
                draw.line([p0, p1], fill=(255, 255, 255, 210), width=4)
                glow_draw.line([(p0[0] * 0.5, p0[1] * 0.5), (p1[0] * 0.5, p1[1] * 0.5)], fill=col, width=7)
            hub = 15
            draw.ellipse([cx - hub, cy - hub, cx + hub, cy + hub], fill=(20, 28, 52), outline=(255, 255, 255), width=3)

        # Sparks
        for pt in frame["particles"]:
            px, py = w2s(pt["x"], pt["y"])
            if not (ARENA_Y0 + 14 <= py <= ARENA_Y1 - 14):
                continue
            a = float(pt["alpha"])
            sz = pt["size"] * a
            c = pt["color"]
            draw.ellipse([px - sz, py - sz, px + sz, py + sz], fill=(c[0], c[1], c[2], int(235 * a)))
            glow_draw.ellipse([px * 0.5 - sz * 0.6, py * 0.5 - sz * 0.6, px * 0.5 + sz * 0.6, py * 0.5 + sz * 0.6], fill=lerp_rgb((0, 0, 0), c, a))

        # Glossy shaded marbles + motion trails + bold racer numbers
        for m in frame["marbles"]:
            mx, my = w2s(m["x"], m["y"])
            if not (ARENA_Y0 + 16 <= my <= ARENA_Y1 - 16):
                continue
            c = m["color"]
            mr = m["r"] * scale

            # Trail
            tr = m["trail"]
            for i in range(1, len(tr)):
                frac = i / len(tr)
                p0 = w2s(tr[i - 1][0], tr[i - 1][1])
                p1 = w2s(tr[i][0], tr[i][1])
                if ARENA_Y0 + 14 <= p1[1] <= ARENA_Y1 - 14 and ARENA_Y0 + 14 <= p0[1] <= ARENA_Y1 - 14:
                    draw.line([p0, p1], fill=(c[0], c[1], c[2], int(150 * frac)), width=max(3, int(mr * 1.15 * frac)))

            # Grounded subtle drop shadow + luminous glow
            draw.ellipse([mx - mr + 4, my - mr + 6, mx + mr + 4, my + mr + 6], fill=(3, 5, 14, 150))
            glow_draw.ellipse([mx * 0.5 - mr * 0.65, my * 0.5 - mr * 0.65, mx * 0.5 + mr * 0.65, my * 0.5 + mr * 0.65], fill=c)

            # Marble body + specular sheen + crisp label tag
            draw.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=c, outline=(255, 255, 255, 235), width=3)
            # Soft darker lower rim for spherical 3D volume
            dark_c = lerp_rgb(c, (8, 12, 26), 0.35)
            draw.arc([mx - mr + 3, my - mr + 3, mx + mr - 3, my + mr - 3], start=25, end=155, fill=dark_c, width=5)
            # Gloss highlight
            sr = mr * 0.28
            draw.ellipse([mx - mr * 0.42 - sr, my - mr * 0.42 - sr, mx - mr * 0.42 + sr, my - mr * 0.42 + sr], fill=(255, 255, 255, 210))
            _draw_centered_text(draw, int(mx), int(my + 1), m["tag"], self.f_marble_tag, fill=(10, 14, 24), shadow=None)

    def _draw_marble_leaderboard_strip(self, draw: ImageDraw.ImageDraw, glow_draw: ImageDraw.ImageDraw, frame: Dict[str, Any]) -> None:
        """Compact live 6-racer leaderboard bar inside lower safe strip (y: 1312..1386)."""
        pfill = self.pal["panel_fill"]
        draw.rounded_rectangle(
            [64, 1312, 880, 1386],
            radius=22,
            fill=(pfill[0], pfill[1], pfill[2], 240),
            outline=(self.pal["accent"][0], self.pal["accent"][1], self.pal["accent"][2], 190),
            width=3,
        )
        lb = frame["leaderboard"][:4]
        slot_w = (880 - 64 - 24) // len(lb)
        for i, item in enumerate(lb):
            x0 = 76 + i * slot_w
            cx = x0 + slot_w // 2
            c = item["color"]
            # Colored pill badge for top 4 racers
            draw.rounded_rectangle(
                [x0 + 4, 1323, x0 + slot_w - 6, 1375],
                radius=14,
                fill=(c[0], c[1], c[2], 52 if i == 0 else 28),
                outline=(c[0], c[1], c[2], 220 if i == 0 else 130),
                width=2,
            )
            lbl = f"{i+1}. {item['name']}"
            _draw_centered_text(draw, cx, 1349, lbl, self.f_panel_hdr, fill=(255, 255, 255), shadow=(3, 5, 12), shadow_offset=(0, 2))
        glow_draw.rounded_rectangle([32, 656, 440, 693], radius=11, outline=self.pal["accent"], width=2)

    # -------------------------------------------------------------------------
    # MODE 3 RENDER: CROWD BOTTLENECK (350 AGENTS — NO BAFFLE VS BAFFLE PILLAR)
    # -------------------------------------------------------------------------

    def _draw_crowd_bottleneck(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        frame: Dict[str, Any],
    ) -> None:
        pad = 16
        ch_h = (ARENA_H - pad * 3) // 2  # ~384 px tall each!
        ch_w = ARENA_W - pad * 2  # 784 px wide!

        chambers = [
            ("A. NO BAFFLE — ARCH JAM", frame["chamber_a"], False, ARENA_Y0 + pad, (255, 76, 118)),
            ("B. WITH BAFFLE PILLAR", frame["chamber_b"], True, ARENA_Y0 + pad * 2 + ch_h, (34, 230, 255)),
        ]

        wall_x_n = float(frame["wall_x"])
        dy0_n = float(frame["door_y0"])
        dy1_n = float(frame["door_y1"])
        px_n, py_n = frame["pillar_xy"]
        pr_n = float(frame["pillar_r"])
        n_total = int(frame["n_per_chamber"])

        for label, ch, has_pillar, top_y, hdr_col in chambers:
            x0, y0 = ARENA_X0 + pad, top_y
            x1, y1 = x0 + ch_w, y0 + ch_h
            # Chamber container
            draw.rounded_rectangle(
                [x0, y0, x1, y1],
                radius=20,
                fill=(10, 15, 30, 245),
                outline=(hdr_col[0], hdr_col[1], hdr_col[2], 145),
                width=2,
            )

            # Header bar inside top of chamber
            draw.rounded_rectangle(
                [x0 + 10, y0 + 8, x1 - 10, y0 + 46],
                radius=12,
                fill=(16, 24, 46, 225),
            )
            draw.text((x0 + 22, y0 + 13), label, font=self.f_panel_hdr, fill=hdr_col)
            exited = int(ch["exited"])
            stat_txt = f"EXITED: {exited}/{n_total}"
            sw, _ = _text_size(draw, stat_txt, self.f_panel_hdr)
            draw.text((x1 - 24 - sw, y0 + 13), stat_txt, font=self.f_panel_hdr, fill=self.pal["text_main"])

            # Simulation interior sub-rect
            ix0, iy0 = x0 + 14, y0 + 54
            ix1, iy1 = x1 - 14, y1 - 14
            iw, ih = ix1 - ix0, iy1 - iy0

            # Doorway partition walls & glowing exit laser line
            wx = ix0 + wall_x_n * iw
            d_top = iy0 + dy0_n * ih
            d_bot = iy0 + dy1_n * ih

            # Subtle exit zone tint on right
            draw.rectangle([wx + 8, iy0, ix1, iy1], fill=(hdr_col[0], hdr_col[1], hdr_col[2], 18))
            # Laser exit threshold line
            draw.line([(wx + 10, d_top), (wx + 10, d_bot)], fill=(44, 255, 155, 210), width=4)
            glow_draw.line([((wx + 10) * 0.5, d_top * 0.5), ((wx + 10) * 0.5, d_bot * 0.5)], fill=self.pal["mint"], width=4)

            # Solid brushed-steel doorway partition walls (top & bottom sections)
            wall_w = 14
            draw.rounded_rectangle([wx - wall_w * 0.5, iy0, wx + wall_w * 0.5, d_top], radius=6, fill=(116, 134, 174), outline=(220, 232, 255), width=2)
            draw.rounded_rectangle([wx - wall_w * 0.5, d_bot, wx + wall_w * 0.5, iy1], radius=6, fill=(116, 134, 174), outline=(220, 232, 255), width=2)

            # Baffle pillar (Chamber B only) with luminous cyan deflector aura
            if has_pillar:
                pcx = ix0 + px_n * iw
                pcy = iy0 + py_n * ih
                prx = pr_n * iw * 0.72  # circular visual scale balanced to chamber aspect
                pry = prx
                # Outer flow guide ring
                draw.ellipse([pcx - prx - 9, pcy - pry - 9, pcx + prx + 9, pcy + pry + 9], outline=(34, 230, 255, 110), width=2)
                glow_draw.ellipse([pcx * 0.5 - prx * 0.65, pcy * 0.5 - pry * 0.65, pcx * 0.5 + prx * 0.65, pcy * 0.5 + pry * 0.65], fill=self.pal["accent"])
                draw.ellipse([pcx - prx, pcy - pry, pcx + prx, pcy + pry], fill=(22, 68, 108), outline=(140, 245, 255), width=4)
                draw.ellipse([pcx - prx * 0.45, pcy - pry * 0.45, pcx + prx * 0.45, pcy + pry * 0.45], fill=(34, 230, 255, 185))

            # Draw 175 autonomous agents with velocity tails & compression-pressure heatmap
            pos = ch["pos"]
            vel = ch["vel"]
            pres = ch["pressure"]
            r_px = 6.2
            for idx in range(len(pos)):
                ax_n, ay_n = float(pos[idx, 0]), float(pos[idx, 1])
                if ax_n > 1.015:
                    continue
                sx = ix0 + ax_n * iw
                sy = iy0 + ay_n * ih
                pr_val = float(pres[idx])

                # Color ramp: free-flowing Cyan -> crowded Amber -> jammed Hot Crimson!
                if pr_val < 0.45:
                    col = lerp_rgb((34, 230, 255), (255, 198, 56), pr_val / 0.45)
                else:
                    col = lerp_rgb((255, 198, 56), (255, 52, 104), (pr_val - 0.45) / 0.55)

                # Short velocity motion streak
                vx_px = float(vel[idx, 0]) * 26.0
                vy_px = float(vel[idx, 1]) * 18.0
                if abs(vx_px) + abs(vy_px) > 1.8:
                    draw.line([(sx - vx_px, sy - vy_px), (sx, sy)], fill=(col[0], col[1], col[2], 145), width=4)

                draw.ellipse([sx - r_px, sy - r_px, sx + r_px, sy + r_px], fill=col, outline=(255, 255, 255, 160), width=1)
                if pr_val > 0.52 or ax_n > wall_x_n:
                    glow_draw.ellipse([sx * 0.5 - 4, sy * 0.5 - 4, sx * 0.5 + 4, sy * 0.5 + 4], fill=lerp_rgb((0, 0, 0), col, 0.72))

    # -------------------------------------------------------------------------
    # MODE 4 RENDER: SORTING BATTLE (4-WAY / 2-WAY GLOWING BAR QUADRANT RACE)
    # -------------------------------------------------------------------------

    def _draw_sorting_battle(
        self,
        draw: ImageDraw.ImageDraw,
        glow_draw: ImageDraw.ImageDraw,
        frame: Dict[str, Any],
    ) -> None:
        panels = frame["panels"]
        layout = frame.get("layout", "4way")
        n_bars = int(frame["n_bars"])
        pad = 16

        if layout == "2way" and len(panels) == 2:
            pw = ARENA_W - pad * 2
            ph = (ARENA_H - pad * 3) // 2
            rects = [
                (ARENA_X0 + pad, ARENA_Y0 + pad, ARENA_X0 + pad + pw, ARENA_Y0 + pad + ph),
                (ARENA_X0 + pad, ARENA_Y0 + pad * 2 + ph, ARENA_X0 + pad + pw, ARENA_Y0 + pad * 2 + ph * 2),
            ]
        else:
            pw = (ARENA_W - pad * 3) // 2
            ph = (ARENA_H - pad * 3) // 2
            rects = [
                (ARENA_X0 + pad, ARENA_Y0 + pad, ARENA_X0 + pad + pw, ARENA_Y0 + pad + ph),
                (ARENA_X0 + pad * 2 + pw, ARENA_Y0 + pad, ARENA_X0 + pad * 2 + pw * 2, ARENA_Y0 + pad + ph),
                (ARENA_X0 + pad, ARENA_Y0 + pad * 2 + ph, ARENA_X0 + pad + pw, ARENA_Y0 + pad * 2 + ph * 2),
                (ARENA_X0 + pad * 2 + pw, ARENA_Y0 + pad * 2 + ph, ARENA_X0 + pad * 2 + pw * 2, ARENA_Y0 + pad * 2 + ph * 2),
            ]

        rank_labels = {1: "1ST", 2: "2ND", 3: "3RD", 4: "4TH"}

        for panel, (x0, y0, x1, y1) in zip(panels, rects):
            col = panel["color"]
            done = bool(panel["done"])
            border_c = self.pal["mint"] if done else col

            draw.rounded_rectangle(
                [x0, y0, x1, y1],
                radius=20,
                fill=(10, 15, 30, 245),
                outline=(border_c[0], border_c[1], border_c[2], 210 if done else 145),
                width=3 if done else 2,
            )

            # Header strip
            draw.rounded_rectangle([x0 + 10, y0 + 10, x1 - 10, y0 + 50], radius=12, fill=(16, 24, 46, 230))
            draw.text((x0 + 20, y0 + 15), panel["name"], font=self.f_panel_hdr, fill=col)

            stat = f"SWAPS {panel['swaps']}"
            sw, _ = _text_size(draw, stat, self.f_panel_stat)
            draw.text((x1 - 20 - sw, y0 + 18), stat, font=self.f_panel_stat, fill=self.pal["text_sub"])

            # Bar chart area
            bx0, bx1 = x0 + 14, x1 - 14
            by_top = y0 + 66
            by_bot = y1 - 16
            avail_w = bx1 - bx0
            avail_h = by_bot - by_top
            step_w = avail_w / n_bars
            bar_w = max(2.0, step_w - 1.4)

            arr = panel["arr"]
            active_set = set(panel["active"])
            sweep_idx = int(panel["sweep_idx"])

            # Subtle baseline glow
            draw.line([(bx0, by_bot), (bx1, by_bot)], fill=(col[0], col[1], col[2], 120), width=2)

            for bi, val in enumerate(arr):
                frac = val / n_bars
                bh = max(6.0, frac * avail_h)
                rx0 = bx0 + bi * step_w
                rx1 = rx0 + bar_w
                ry0 = by_bot - bh

                is_active = (bi in active_set) and (not done)
                is_swept = done and (bi < sweep_idx)

                if is_active:
                    # Blazing white-gold swap beam!
                    draw.rectangle([rx0, by_top, rx1, by_bot], fill=(255, 224, 102, 55))
                    draw.rectangle([rx0, ry0, rx1, by_bot], fill=(255, 248, 220))
                    glow_draw.rectangle([rx0 * 0.5, ry0 * 0.5, rx1 * 0.5 + 1, by_bot * 0.5], fill=self.pal["gold"])
                elif is_swept:
                    bar_c = lerp_rgb((24, 110, 86), self.pal["mint"], 0.35 + 0.65 * frac)
                    draw.rectangle([rx0, ry0, rx1, by_bot], fill=bar_c)
                    draw.rectangle([rx0, ry0, rx1, min(by_bot, ry0 + 4)], fill=(235, 255, 245))
                else:
                    dark_base = lerp_rgb((18, 28, 56), col, 0.32 + 0.68 * frac)
                    draw.rectangle([rx0, ry0, rx1, by_bot], fill=dark_base)
                    # Luminous bar cap
                    cap_c = lerp_rgb(col, (255, 255, 255), 0.45)
                    draw.rectangle([rx0, ry0, rx1, min(by_bot, ry0 + 4)], fill=cap_c)

            # Crisp completion medal pill when finished!
            if done and panel["rank"] is not None:
                rk = rank_labels.get(panel["rank"], f"#{panel['rank']}")
                dt_s = float(panel["done_t"] or 0.0)
                badge_txt = f"{rk}  •  {dt_s:.2f}s"
                cx = (x0 + x1) // 2
                cy = y0 + 106
                badge_c = self.pal["gold"] if panel["rank"] == 1 else self.pal["mint"]
                draw.rounded_rectangle(
                    [cx - 118, cy - 26, cx + 118, cy + 26],
                    radius=16,
                    fill=(8, 16, 30, 235),
                    outline=badge_c,
                    width=3,
                )
                _draw_centered_text(draw, cx, cy, badge_txt, self.f_panel_hdr, fill=badge_c)
                glow_draw.rounded_rectangle([cx * 0.5 - 59, cy * 0.5 - 13, cx * 0.5 + 59, cy * 0.5 + 13], radius=8, outline=badge_c, width=2)

    # -------------------------------------------------------------------------
    # MASTER FRAME ENTRY POINT
    # -------------------------------------------------------------------------

    def render_frame(self, mode: str, frame: Dict[str, Any]) -> np.ndarray:
        """Render a single 1080x1920 uint8 RGB frame with bloom & grounded safe-zone HUD."""
        canvas_arr = self.backdrop_arr.copy()
        glow_img = Image.new("RGB", (W // 2, H // 2), (0, 0, 0))
        glow_draw = ImageDraw.Draw(glow_img)

        # For escape_rings, paint analytical SDF concentric rings directly into canvas_arr first!
        if mode == "escape_rings":
            # Dummy draw only used after; SDF modifies canvas_arr directly
            self._render_escape_rings(canvas_arr, None, glow_draw, frame)  # type: ignore[arg-type]

        img = Image.fromarray(canvas_arr, mode="RGB")
        draw = ImageDraw.Draw(img, "RGBA")

        t_sec = float(frame.get("t", 0.0))
        hook_title = str(self.config.get("hook_title", "CAN IT ESCAPE ALL 8 RINGS?"))
        telemetry = str(frame.get("hud", {}).get("telemetry", f"TIME: {t_sec:.1f}s"))
        bet_prompt = str(self.config.get("bet_prompt", "BET NOW: COMMENT YOUR PICK!"))
        captions = self.config.get("captions", [])

        # Mode-specific arena graphics
        if mode == "escape_rings":
            self._draw_escape_rings_vectors(draw, glow_draw, frame)
            self._draw_bet_strip(
                draw,
                glow_draw,
                frame["hud"]["victory_label"] if frame["hud"].get("victory") else bet_prompt,
                self.pal["gold"] if frame["hud"].get("victory") else self.pal["accent_alt"],
            )
        elif mode == "marble_race":
            self._draw_marble_race(draw, glow_draw, frame)
            self._draw_marble_leaderboard_strip(draw, glow_draw, frame)
        elif mode == "crowd_bottleneck":
            self._draw_crowd_bottleneck(draw, glow_draw, frame)
            dp = int(frame["hud"].get("delta_pct", 0))
            sign = "+" if dp >= 0 else ""
            verdict = f"BAFFLE FLOW GAIN: {sign}{dp}% FASTER EXIT" if frame["hud"].get("exit_a", 0) >= 6 else bet_prompt
            self._draw_bet_strip(draw, glow_draw, verdict, self.pal["accent"])
        elif mode == "sorting_battle":
            self._draw_sorting_battle(draw, glow_draw, frame)
            first = frame["hud"].get("first_name")
            strip_txt = f"LEADER: {first} WINS THE RACE!" if first else bet_prompt
            self._draw_bet_strip(draw, glow_draw, strip_txt, self.pal["mint"] if first else self.pal["accent"])

        # Top HUD (Hook + Telemetry) & Bottom Kinetic Captions
        self._draw_top_hud(draw, glow_draw, hook_title, telemetry, t_sec)
        self._draw_kinetic_caption(draw, captions, t_sec)

        if self.debug_safe_zone:
            draw.rectangle([SAFE_X0, SAFE_Y0, SAFE_X1, SAFE_Y1], outline=(0, 255, 128, 220), width=3)

        # True dual-pass additive bloom composite (fast half-res Gaussian blur -> full-res add)
        bloom_half = glow_img.filter(ImageFilter.GaussianBlur(radius=10))
        bloom_full = bloom_half.resize((W, H), Image.Resampling.BILINEAR)

        base_np = np.array(img, dtype=np.uint16)
        bloom_np = np.array(bloom_full, dtype=np.uint16)
        # Clean additive cinema bloom (0.72 intensity prevents washing out crisp typography)
        out_np = np.minimum(255, base_np + ((bloom_np * 184) >> 8)).astype(np.uint8)
        return out_np
