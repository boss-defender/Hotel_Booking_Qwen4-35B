#!/usr/bin/env python3
"""
AURELIA — deterministic SVG scene generator.

Produces all imagery for the site as self-contained, hand-composed SVG files:
landscape scenes (hero, stays, destinations, experiences) and interior scenes
(room cards). Everything is seeded, so re-running the script reproduces the
exact same artwork.

Usage:  python3 tools/generate_art.py
"""

import math
import os
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "assets" / "img"


# --------------------------------------------------------------------------
# colour helpers
# --------------------------------------------------------------------------
def hx(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def to_hex(rgb):
    return "#%02X%02X%02X" % tuple(max(0, min(255, int(round(v)))) for v in rgb)


def mix(a, b, t):
    a, b = hx(a), hx(b)
    return to_hex(tuple(a[i] + (b[i] - a[i]) * t for i in range(3)))


def lighten(c, t=0.5):
    return mix(c, "#FFFFFF", t)


def darken(c, t=0.5):
    return mix(c, "#000000", t)


def rgba(c, a):
    r, g, b = hx(c)
    return f"rgb({r},{g},{b})" + (" " + str(a) if False else "")


# palettes: sky gradient stops, top -> horizon
PALETTES = {
    "dusk":   ["#FFEFC4", "#FFC08A", "#B27A8E", "#3B2A57"],
    "night":  ["#7C96CC", "#43599B", "#202C60", "#0A0F2B"],
    "dawn":   ["#FFF0DC", "#FFC3AE", "#C08AAE", "#3A2E5C"],
    "lagoon": ["#DFFAF3", "#7FD6CE", "#1E8A90", "#063038"],
    "forest": ["#F2F6D2", "#BFD98D", "#54805C", "#122A20"],
    "desert": ["#FFE7BE", "#FFB377", "#C06C52", "#4B2436"],
    "tundra": ["#F1FAFF", "#C3DCEB", "#6E92AE", "#1C3348"],
    "ember":  ["#FFD9B0", "#F0896A", "#8A3A63", "#28113C"],
    "jade":   ["#EAFBE9", "#9ADBB4", "#2F7F7A", "#08312F"],
    "amber":  ["#FFF3D0", "#FFCC85", "#C98A55", "#402038"],
}


def sky_colors(name):
    return PALETTES[name]


# --------------------------------------------------------------------------
# geometry helpers
# --------------------------------------------------------------------------
def ridge(w, y_base, amp, seed, harmonics=(1.0, 0.42, 0.18, 0.07)):
    """A smooth mountain ridge / hill line as an SVG path (closed to bottom)."""
    rnd = random.Random(seed)
    phases = [rnd.uniform(0, math.tau) for _ in harmonics]
    freqs = [rnd.uniform(0.7, 1.4) for _ in harmonics]
    pts = []
    step = max(6, w // 160)
    x = 0
    while x <= w + step:
        t = x / w * math.tau * 2.2
        y = y_base
        for a, (f, ph) in zip(harmonics, zip(freqs, phases)):
            y -= amp * a * (0.5 + 0.5 * math.sin(t * f * 1.6 + ph))
        pts.append((x, y))
        x += step
    d = f"M 0,{pts[0][1]:.1f} "
    d += " ".join(f"L {x:.1f},{y:.1f}" for x, y in pts[1:])
    return d + f" L {w},{y_base + amp} L 0,{y_base + amp} Z", pts


def smooth_path(pts):
    """Catmull-Rom-ish smoothing through points."""
    if len(pts) < 3:
        return ""
    d = f"M {pts[0][0]:.1f},{pts[0][1]:.1f}"
    for i in range(len(pts) - 1):
        p0 = pts[max(0, i - 1)]
        p1 = pts[i]
        p2 = pts[i + 1]
        p3 = pts[min(len(pts) - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f" C {c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d


def mountains(w, base, amp, seed, jag=0.6):
    """Continuous jagged mountain range: alternating peaks and valleys."""
    rnd = random.Random(seed)
    pts = []
    x = -0.08 * w
    up = True
    guard = 0
    while x < w * 1.08 and guard < 80:
        guard += 1
        pw = rnd.uniform(0.07, 0.17) * w
        if up:
            pts.append((x + pw * rnd.uniform(0.30, 0.60), base - amp * rnd.uniform(0.45, 1.0)))
        else:
            pts.append((x + pw * rnd.uniform(0.2, 0.7), base - amp * rnd.uniform(0.03, 0.28) * jag))
        x += pw * rnd.uniform(0.85, 1.3)
        up = not up
    pts.append((w, base - amp * 0.05))
    d = f"M 0,{base:.1f} L {pts[0][0]:.1f},{pts[0][1]:.1f} "
    d += " ".join(f"L {p[0]:.1f},{p[1]:.1f}" for p in pts[1:])
    return d + f" L {w},{base + amp} L 0,{base + amp} Z"


def hills(w, base, amp, seed, octaves=4):
    """Soft rolling hills via fractal value noise."""
    rnd = random.Random(seed)
    tables = [[rnd.random() for _ in range(256)] for _ in range(octaves)]
    pts = []
    step = max(5, w // 200)
    x = 0
    while x <= w + step:
        t = x / w
        y = 0.0
        amp = 1.0
        tot = 0.0
        freq = 1.6
        for o in range(octaves):
            tab = tables[o]
            pos = t * freq * 6 + o * 13.7
            i0 = int(pos) % 256
            i1 = (i0 + 1) % 256
            f = pos - int(pos)
            sf = f * f * (3 - 2 * f)
            y += amp * (tab[i0] + (tab[i1] - tab[i0]) * sf)
            tot += amp
            amp *= 0.5
            freq *= 2.1
        n = y / tot
        pts.append((x, base - amp * (n * 1.35 - 0.15)))
        x += step
    d = f"M 0,{pts[0][1]:.1f} "
    d += " ".join(f"L {p[0]:.1f},{p[1]:.1f}" for p in pts[1:])
    return d + f" L {w},{base + amp} L 0,{base + amp} Z"


# --------------------------------------------------------------------------
# scene parts
# --------------------------------------------------------------------------
def defs(w, h, sky, seed, uid):
    """Gradients + filters shared by a scene."""
    s = ""
    s += f'<linearGradient id="{uid}sky" x1="0" y1="0" x2="0" y2="1">'
    for i, c in enumerate(sky):
        s += f'<stop offset="{i / (len(sky) - 1):.2f}" stop-color="{c}"/>'
    s += "</linearGradient>"

    s += f'<radialGradient id="{uid}glow" cx="0.5" cy="0.5" r="0.5">'
    s += f'<stop offset="0" stop-color="{lighten(sky[1], 0.55)}" stop-opacity="0.95"/>'
    s += f'<stop offset="0.55" stop-color="{sky[1]}" stop-opacity="0.35"/>'
    s += f'<stop offset="1" stop-color="{sky[1]}" stop-opacity="0"/>'
    s += "</radialGradient>"

    s += f'<linearGradient id="{uid}vig" x1="0" y1="0" x2="0" y2="1">'
    s += f'<stop offset="0" stop-color="{darken(sky[3], 0.5)}" stop-opacity="0"/>'
    s += f'<stop offset="0.7" stop-color="{darken(sky[3], 0.6)}" stop-opacity="0.12"/>'
    s += f'<stop offset="1" stop-color="{darken(sky[3], 0.85)}" stop-opacity="0.55"/>'
    s += "</linearGradient>"

    s += f'<radialGradient id="{uid}vin" cx="0.5" cy="0.45" r="0.75">'
    s += '<stop offset="0.55" stop-color="#000" stop-opacity="0"/>'
    s += '<stop offset="1" stop-color="#000" stop-opacity="0.45"/>'
    s += "</radialGradient>"

    s += f'<filter id="{uid}soft" x="-30%" y="-30%" width="160%" height="160%">'
    s += '<feGaussianBlur stdDeviation="' + str(max(6, w // 40)) + '"/></filter>'
    s += f'<filter id="{uid}grain">'
    s += '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="' + str(seed % 999) + '"/>'
    s += '<feColorMatrix type="saturate" values="0"/>'
    s += "</filter>"
    return s


def sun(w, h, sky, horizon, rnd, uid):
    cx = rnd.uniform(0.2, 0.8) * w
    cy = horizon - rnd.uniform(0.02, 0.16) * h
    r = rnd.uniform(0.10, 0.20) * w
    out = f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{r * 1.5:.0f}" ry="{r * 1.5:.0f}" fill="url(#{uid}glow)"/>'
    out += f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r * 0.28:.0f}" fill="{lighten(sky[0], 0.35)}" opacity="0.95"/>'
    return out, cx


def clouds(w, h, sky, horizon, rnd, uid, n=5):
    out = ""
    for _ in range(n):
        cy = rnd.uniform(0.08, 0.55) * horizon
        cx = rnd.uniform(-0.1, 1.1) * w
        rx = rnd.uniform(0.09, 0.26) * w
        ry = rx * rnd.uniform(0.10, 0.20)
        col = lighten(sky[1], rnd.uniform(0.25, 0.7))
        out += (f'<ellipse cx="{cx:.0f}" cy="{cy:.0f}" rx="{rx:.0f}" ry="{ry:.0f}" '
                f'fill="{col}" opacity="{rnd.uniform(0.20, 0.45):.2f}" filter="url(#{uid}soft)"/>')
    return out


def water(w, h, sky, horizon, rnd, uid, sun_x=None):
    """Reflective water plane below the horizon."""
    deep = mix(sky[3], "#000000", 0.30)
    out = f'<rect x="0" y="{horizon:.0f}" width="{w}" height="{h - horizon:.0f}" fill="{deep}"/>'
    out += (f'<rect x="0" y="{horizon:.0f}" width="{w}" height="{(h - horizon) * 0.62:.0f}" '
            f'fill="{mix(sky[2], sky[1], 0.35)}" opacity="0.34"/>')
    out += (f'<rect x="0" y="{horizon:.0f}" width="{w}" height="{(h - horizon) * 0.18:.0f}" '
            f'fill="{lighten(sky[1], 0.35)}" opacity="0.22"/>')
    if sun_x is not None:
        out += (f'<ellipse cx="{sun_x:.0f}" cy="{horizon + (h - horizon) * 0.22:.0f}" rx="{w * 0.035:.0f}" '
                f'ry="{(h - horizon) * 0.30:.0f}" fill="{lighten(sky[1], 0.55)}" opacity="0.16" '
                f'filter="url(#{uid}soft)"/>')
    for i in range(34):
        y = horizon + (h - horizon) * (i / 34) ** 1.4
        wd = rnd.uniform(0.06, 0.40) * w
        x = rnd.uniform(-0.15, 1.05) * w
        out += (f'<rect x="{x:.0f}" y="{y:.0f}" width="{wd:.0f}" height="{rnd.uniform(1, 2.6):.1f}" rx="1.5" '
                f'fill="{lighten(sky[1], 0.65)}" opacity="{rnd.uniform(0.05, 0.26):.2f}"/>')
    return out


def city(w, h, sky, horizon, rnd, uid, scale=1.0):
    """Silhouetted skyline with lit windows."""
    base = horizon
    xs = -0.05 * w
    warm = lighten("#FFD9A0", 0.1)
    out = ""
    body = darken(sky[3], 0.45)
    while xs < w:
        bw = rnd.uniform(0.035, 0.085) * w * scale
        bh = rnd.uniform(0.10, 0.34) * h * scale
        y = base - bh
        out += f'<rect x="{xs:.0f}" y="{y:.0f}" width="{bw:.0f}" height="{bh:.0f}" fill="{body}" opacity="0.92"/>'
        if rnd.random() < 0.35:  # antenna
            ax = xs + bw * 0.5
            out += (f'<rect x="{ax:.0f}" y="{y - bh * 0.18:.0f}" width="{max(1.5, bw * 0.03):.0f}" '
                    f'height="{bh * 0.18:.0f}" fill="{body}" opacity="0.9"/>')
        # windows
        cols = max(2, int(bw / (9 * scale)))
        rows = max(3, int(bh / (11 * scale)))
        gx, gy = bw / cols, bh / rows
        for r_i in range(rows):
            for c_i in range(cols):
                if rnd.random() < 0.42:
                    wx = xs + c_i * gx + gx * 0.22
                    wy = y + r_i * gy + gy * 0.24
                    op = rnd.uniform(0.35, 0.95)
                    out += (f'<rect x="{wx:.1f}" y="{wy:.1f}" width="{gx * 0.5:.1f}" height="{gy * 0.42:.1f}" '
                            f'rx="{gx * 0.12:.1f}" fill="{warm}" opacity="{op:.2f}"/>')
        xs += bw * rnd.uniform(1.0, 1.35)
    return out


def palms(w, h, sky, rnd, y_base, count=7, scale=1.0):
    """Palm silhouettes: tapered trunks + crown of arching, drooping fronds."""
    out = ""
    col = darken(sky[3], 0.72)
    nl = (count + 1) // 2
    nr = count // 2
    li = ri = 0
    for i in range(count):
        if i % 2 == 0:  # left band, spread out
            t = li / max(1, nl - 1)
            x = (0.04 + 0.16 * t + rnd.uniform(-0.02, 0.02)) * w
            li += 1
        else:  # right band
            t = ri / max(1, nr - 1)
            x = (0.80 + 0.16 * t + rnd.uniform(-0.02, 0.02)) * w
            ri += 1
        sc = rnd.uniform(0.75, 1.3) * scale
        th = rnd.uniform(0.13, 0.24) * h * sc
        lean = rnd.uniform(-0.16, 0.16)
        top = (x + lean * th * 0.9, y_base - th)
        halfw = max(1.4, 5.5 * sc)
        out += (f'<path d="M {x - halfw:.1f},{y_base:.1f} C {x - halfw + lean * th * 0.3:.1f},{y_base - th * 0.5:.1f} '
                f'{top[0] - halfw * 0.4:.1f},{top[1] + th * 0.2:.1f} {top[0]:.1f},{top[1]:.1f} '
                f'C {top[0] + halfw * 0.4:.1f},{top[1] + th * 0.2:.1f} {x + halfw + lean * th * 0.3:.1f},{y_base - th * 0.5:.1f} '
                f'{x + halfw:.1f},{y_base:.1f} Z" fill="{col}"/>')
        # crown: fronds fan upward from the crown then droop
        n = 8
        for k in range(n):
            t = k / (n - 1) * 2 - 1          # -1 .. 1
            theta = math.radians(-88 + 176 * t)
            dx, dy = math.sin(theta), -math.cos(theta)
            fl = th * rnd.uniform(0.30, 0.44) * (0.75 + 0.5 * (1 - abs(t)))
            droop = fl * rnd.uniform(0.45, 0.85) * (0.4 + abs(dx) * 0.9)
            tipx, tipy = top[0] + dx * fl, top[1] + dy * fl + droop
            c1x, c1y = top[0] + dx * fl * 0.45, top[1] + dy * fl * 0.45 - fl * 0.22
            c2x, c2y = top[0] + dx * fl * 0.8, top[1] + dy * fl * 0.8 + droop * 0.55 + fl * 0.05
            out += (f'<path d="M {top[0]:.1f},{top[1]:.1f} Q {c1x:.1f},{c1y:.1f} {tipx:.1f},{tipy:.1f} '
                    f'Q {c2x:.1f},{c2y:.1f} {top[0]:.1f},{top[1]:.1f} Z" fill="{col}" opacity="{rnd.uniform(0.9, 1):.2f}"/>')
    return out


def pines(w, h, sky, rnd, y_base, count=14, scale=1.0):
    out = ""
    col = darken(sky[3], 0.75)
    for i in range(count):
        x = rnd.uniform(-0.05, 1.05) * w
        th = rnd.uniform(0.07, 0.16) * h * scale
        bw = th * rnd.uniform(0.30, 0.5)
        for tier in range(3):
            ty = y_base - th * (1 - tier * 0.30)
            tw = bw * (1 - tier * 0.22)
            out += (f'<path d="M {x - tw / 2:.1f},{ty:.1f} L {x + tw / 2:.1f},{ty:.1f} L {x:.1f},{ty - th * 0.5:.1f} Z" '
                    f'fill="{col}" opacity="{0.9 - tier * 0.1:.2f}"/>')
    return out


def dunes(w, h, sky, horizon, rnd, uid):
    out = ""
    for i in range(3):
        base = horizon + i * (h - horizon) / 3.2
        amp = (h - horizon) * (0.22 - i * 0.05)
        d, _ = ridge(w, base, amp, 100 + i, (1.0, 0.5, 0.2))
        col = mix(sky[2], sky[3], i / 3)
        out += f'<path d="{d}" fill="{col}" opacity="{0.85 - i * 0.1:.2f}"/>'
    return out


# --------------------------------------------------------------------------
# landscape scene composer
# --------------------------------------------------------------------------
def landscape(seed, w, h, pal, features, horizon_ratio=0.60):
    """
    Layered scene, back -> front:
      sky -> clouds -> sun -> far ridges -> skyline -> water -> foreground band
      -> palms / pines -> vignette + grain
    """
    rnd = random.Random(seed)
    sky = sky_colors(pal)
    uid = f"s{seed}_"
    horizon = int(h * horizon_ratio)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">']
    out.append(f"<defs>{defs(w, h, sky, seed, uid)}</defs>")
    out.append(f'<rect width="{w}" height="{h}" fill="url(#{uid}sky)"/>')
    out.append(clouds(w, h, sky, horizon, rnd, uid, 6))
    glow, sun_x = sun(w, h, sky, horizon, rnd, uid)
    out.append(glow)

    # atmospheric haze near the horizon for depth
    out.append(f'<rect x="0" y="{horizon - h * 0.30:.0f}" width="{w}" height="{h * 0.30:.0f}" '
               f'fill="{lighten(sky[1], 0.5)}" opacity="0.16" filter="url(#{uid}soft)"/>')

    feats = features

    # --- far ridges (behind everything solid) ---
    if "mountains" in feats:
        layers = [(0.30, horizon - 0.02 * h, 0.40, "m"), (0.20, horizon + 0.03 * h, 0.75, "m"),
                  (0.10, horizon + 0.06 * h, 1.0, "h")]
        grads = ""
        for i, (amp, base, op, kind) in enumerate(layers):
            col = mix(sky[2], sky[3], 0.15 + i * 0.35)
            # atmospheric fade: peaks read solid, bases melt into haze
            grads += (f'<linearGradient id="{uid}m{i}" x1="0" y1="0" x2="0" y2="1">'
                      f'<stop offset="0" stop-color="{col}" stop-opacity="{0.8 * op:.2f}"/>'
                      f'<stop offset="1" stop-color="{mix(col, sky[1], 0.55)}" stop-opacity="{0.15 * op:.2f}"/>'
                      f'</linearGradient>')
        out.append(f'<defs>{grads}</defs>')
        for i, (amp, base, op, kind) in enumerate(layers):
            if kind == "m":
                d = mountains(w, base, amp * h, seed + 7 + i, 0.55)
            else:
                d = hills(w, base, amp * h, seed + 7 + i)
            out.append(f'<path d="{d}" fill="url(#{uid}m{i})"/>')

    if "desert" in feats:
        for i in range(3):
            base = horizon - 0.06 * h + i * (h - horizon) * 0.10
            d = hills(w, base, (h - horizon) * (0.14 - i * 0.03), seed + 60 + i, 3)
            out.append(f'<path d="{d}" fill="{mix(sky[2], sky[3], 0.3 + i * 0.25)}" opacity="{0.9 - i * 0.1:.2f}"/>')

    if "forest" in feats:
        for i in range(2):
            base = horizon - 0.05 * h + i * (h - horizon) * 0.14
            d = hills(w, base, (h - horizon) * 0.10, seed + 40 + i, 3)
            out.append(f'<path d="{d}" fill="{mix(sky[3], "#000000", 0.30 + i * 0.22)}" opacity="0.92"/>')

    # --- skyline sitting on the horizon ---
    if "city" in feats:
        out.append(city(w, h, sky, horizon - 0.01 * h, rnd, uid, 1.0))
        out.append(city(w, h, sky, horizon + 0.01 * h, rnd, uid, 0.55))

    # --- water in front of the far layers ---
    if "water" in feats:
        out.append(water(w, h, sky, horizon, rnd, uid, sun_x))
    else:
        # dry ground band
        band = mix(sky[3], "#000000", 0.45)
        out.append(f'<rect x="0" y="{horizon:.0f}" width="{w}" height="{h - horizon:.0f}" fill="{band}" opacity="0.85"/>')

    # --- foreground silhouette band ---
    fg = mix(sky[3], "#000000", 0.65)
    out.append(f'<rect x="0" y="{h * 0.86:.0f}" width="{w}" height="{h * 0.14:.0f}" fill="{fg}" opacity="0.95"/>')
    out.append(f'<path d="{hills(w, h * 0.88, h * 0.03, seed + 99, 2)}" fill="{fg}" opacity="0.9"/>')

    if "palms" in feats:
        out.append(palms(w, h, sky, rnd, h * 0.92, 5, 1.2))
    if "pines" in feats:
        out.append(pines(w, h, sky, rnd, h * 0.90, 14, 1.4))

    out.append(f'<rect width="{w}" height="{h}" fill="url(#{uid}vig)"/>')
    out.append(f'<rect width="{w}" height="{h}" fill="url(#{uid}vin)"/>')
    out.append(f'<rect width="{w}" height="{h}" filter="url(#{uid}grain)" opacity="0.045"/>')
    out.append("</svg>")
    return "".join(out)


# --------------------------------------------------------------------------
# interior scene composer (room cards)
# --------------------------------------------------------------------------

def interior(seed, w, h, pal, style):
    """
    Stylised hotel interior, warm and layered:
      wall panels -> window with view -> curtains -> floor w/ light pool
      -> furniture (bed / lounge / tub / terrace) -> lamp glow -> vignette
    """
    rnd = random.Random(seed)
    sky = sky_colors(pal)
    uid = f"i{seed}_"
    warm = "#FFD9A2"
    wood = mix("#8A6446", sky[3], 0.28)
    linen = mix("#F3E8D6", sky[0], 0.18)
    wall_a = mix(sky[3], "#3A3040", 0.42)
    wall_b = mix(sky[3], "#120E18", 0.72)

    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">']
    out.append(f"<defs>{defs(w, h, sky, seed, uid)}</defs>")
    out.append(f'<linearGradient id="{uid}wall" x1="0" y1="0" x2="0.25" y2="1">'
               f'<stop offset="0" stop-color="{lighten(wall_a, 0.16)}"/>'
               f'<stop offset="1" stop-color="{wall_b}"/></linearGradient>')
    out.append(f'<linearGradient id="{uid}floor" x1="0" y1="0" x2="0" y2="1">'
               f'<stop offset="0" stop-color="{mix(wood, "#000000", 0.15)}"/>'
               f'<stop offset="1" stop-color="{mix(wood, "#000000", 0.62)}"/></linearGradient>')
    out.append(f'<radialGradient id="{uid}lamp" cx="0.5" cy="0.5" r="0.5">'
               f'<stop offset="0" stop-color="{warm}" stop-opacity="0.9"/>'
               f'<stop offset="1" stop-color="{warm}" stop-opacity="0"/></radialGradient>')
    out.append(f'<radialGradient id="{uid}pool" cx="0.5" cy="0.5" r="0.5">'
               f'<stop offset="0" stop-color="{lighten(sky[1], 0.5)}" stop-opacity="0.55"/>'
               f'<stop offset="1" stop-color="{lighten(sky[1], 0.5)}" stop-opacity="0"/></radialGradient>')

    out.append(f'<rect width="{w}" height="{h}" fill="url(#{uid}wall)"/>')
    # subtle wall panel seams
    for i in range(1, 5):
        x = w * (i / 5) + rnd.uniform(-10, 10)
        out.append(f'<rect x="{x:.0f}" y="0" width="{max(1, w // 400)}" height="{h * 0.72:.0f}" '
                   f'fill="{lighten(wall_a, 0.35)}" opacity="0.10"/>')

    floor_y = int(h * 0.70)
    out.append(f'<rect x="0" y="{floor_y}" width="{w}" height="{h - floor_y}" fill="url(#{uid}floor)"/>')
    # plank seams in perspective
    for i in range(1, 7):
        t = i / 7
        y = floor_y + (h - floor_y) * t * t
        out.append(f'<rect x="0" y="{y:.0f}" width="{w}" height="{max(1, h // 300)}" '
                   f'fill="{lighten(wood, 0.35)}" opacity="{0.10 + 0.06 * t:.2f}"/>')
    out.append(f'<rect x="0" y="{floor_y}" width="{w}" height="{max(2, h // 220)}" fill="{lighten(wood, 0.4)}" opacity="0.35"/>')
    # light pool cast from the window
    out.append(f'<ellipse cx="{w * 0.30:.0f}" cy="{floor_y + (h - floor_y) * 0.45:.0f}" rx="{w * 0.34:.0f}" '
               f'ry="{(h - floor_y) * 0.85:.0f}" fill="url(#{uid}pool)"/>')

    # ---------------- window with a view ----------------
    win_x, win_y = int(w * 0.07), int(h * 0.10)
    win_w, win_h = int(w * 0.50), int(h * 0.50)
    out.append(f'<rect x="{win_x}" y="{win_y}" width="{win_w}" height="{win_h}" rx="{int(win_w * 0.02)}" fill="url(#{uid}sky)"/>')
    hz = win_y + int(win_h * 0.60)
    out.append(f'<ellipse cx="{win_x + win_w * 0.36:.0f}" cy="{hz - win_h * 0.20:.0f}" rx="{win_w * 0.55:.0f}" '
               f'ry="{win_w * 0.55:.0f}" fill="url(#{uid}glow)"/>')
    out.append(f'<g transform="translate({win_x},{win_y})">')
    if style in ("lagoon", "beach", "terrace"):
        out.append(f'<rect x="0" y="{hz - win_y:.0f}" width="{win_w}" height="{win_y + win_h - hz:.0f}" fill="{mix(sky[3], "#0E2A33", 0.35)}"/>')
        out.append(palms(win_w, win_h, sky, random.Random(seed + 3), hz + win_h * 0.10, 4, 0.55))
    elif style in ("city", "urban", "suite", "default"):
        out.append(f'<rect x="0" y="{hz - win_y:.0f}" width="{win_w}" height="{win_y + win_h - hz:.0f}" '
                   f'fill="{mix(sky[3], "#000000", 0.45)}"/>')
        out.append(city(win_w, win_h * 2, sky, hz - win_y, random.Random(seed + 5), f"w{seed}_", 0.55))
    elif style in ("mountain", "alpine"):
        for i in range(3):
            d = mountains(win_w, hz - win_y + i * 8, (win_h * 0.42) * (1 - i * 0.22), seed + i, 0.5)
            out.append(f'<path d="{d}" fill="{mix(sky[2], sky[3], 0.2 + i * 0.3)}" opacity="0.95"/>')
    elif style in ("forest", "lake", "spa"):
        out.append(pines(win_w, win_h * 2, sky, random.Random(seed + 9), hz + 10, 12, 0.6))
    else:
        out.append(f'<path d="{mountains(win_w, hz - win_y, win_h * 0.3, seed, 0.6)}" fill="{darken(sky[3], 0.3)}" opacity="0.9"/>')
    out.append("</g>")
    # frame + mullion + transom
    fw = max(3, w // 190)
    out.append(f'<rect x="{win_x}" y="{win_y}" width="{win_w}" height="{win_h}" rx="{int(win_w * 0.02)}" '
               f'fill="none" stroke="{mix(wood, "#000000", 0.45)}" stroke-width="{fw}" opacity="0.85"/>')
    out.append(f'<rect x="{win_x + win_w * 0.52:.0f}" y="{win_y}" width="{max(2, fw - 1)}" height="{win_h}" fill="{mix(wood, "#000000", 0.45)}" opacity="0.7"/>')
    # sheer curtain on the right of the window
    cx = win_x + win_w
    out.append(f'<path d="M {cx:.0f},{win_y:.0f} q {w * 0.035:.0f},{win_h * 0.5:.0f} 0,{win_h:.0f} '
               f'L {cx + w * 0.05:.0f},{win_y + win_h:.0f} q {w * 0.02:.0f},{-win_h * 0.5:.0f} 0,{-win_h:.0f} Z" '
               f'fill="{linen}" opacity="0.26"/>')
    for i in range(3):
        fx = cx + w * 0.012 + i * w * 0.013
        out.append(f'<path d="M {fx:.0f},{win_y:.0f} q {w * 0.012:.0f},{win_h * 0.5:.0f} 0,{win_h:.0f}" '
                   f'fill="none" stroke="{linen}" stroke-width="{max(1, w // 320)}" opacity="0.22"/>')

    # ---------------- furniture ----------------
    if style in ("bedroom", "suite", "default"):
        bx, bw = w * 0.575, w * 0.31
        by = floor_y - h * 0.01
        # floor shadow
        out.append(f'<ellipse cx="{bx + bw * 0.5:.0f}" cy="{by + h * 0.012:.0f}" rx="{bw * 0.62:.0f}" '
                   f'ry="{h * 0.022:.0f}" fill="{mix(wood, "#000000", 0.75)}" opacity="0.5"/>')
        # headboard
        out.append(f'<rect x="{bx:.0f}" y="{by - h * 0.24:.0f}" width="{bw:.0f}" height="{h * 0.24:.0f}" '
                   f'rx="{bw * 0.05:.0f}" fill="{mix(wood, "#000000", 0.5)}"/>')
        out.append(f'<rect x="{bx + bw * 0.07:.0f}" y="{by - h * 0.215:.0f}" width="{bw * 0.86:.0f}" '
                   f'height="{h * 0.085:.0f}" rx="{bw * 0.05:.0f}" fill="{mix(linen, "#8A7A6A", 0.35)}" opacity="0.75"/>')
        # mattress
        out.append(f'<rect x="{bx - bw * 0.05:.0f}" y="{by - h * 0.095:.0f}" width="{bw * 1.10:.0f}" '
                   f'height="{h * 0.095:.0f}" rx="{bw * 0.05:.0f}" fill="{linen}"/>')
        out.append(f'<rect x="{bx - bw * 0.05:.0f}" y="{by - h * 0.095:.0f}" width="{bw * 1.10:.0f}" '
                   f'height="{h * 0.022:.0f}" rx="{bw * 0.02:.0f}" fill="{lighten(linen, 0.3)}" opacity="0.8"/>')
        # throw blanket
        out.append(f'<rect x="{bx - bw * 0.05:.0f}" y="{by - h * 0.048:.0f}" width="{bw * 1.10:.0f}" '
                   f'height="{h * 0.048:.0f}" rx="{bw * 0.03:.0f}" fill="{mix(sky[2], "#7A5A4A", 0.45)}"/>')
        # pillows
        for i, px in enumerate((bx + bw * 0.08, bx + bw * 0.50)):
            out.append(f'<rect x="{px:.0f}" y="{by - h * 0.125:.0f}" width="{bw * 0.32:.0f}" height="{h * 0.04:.0f}" '
                       f'rx="{h * 0.018:.0f}" fill="{lighten(linen, 0.35)}" opacity="{0.97 - i * 0.05:.2f}"/>')
        # nightstand + lamp
        nx = bx + bw * 1.12
        out.append(f'<rect x="{nx:.0f}" y="{floor_y - h * 0.085:.0f}" width="{w * 0.07:.0f}" height="{h * 0.085:.0f}" '
                   f'rx="{w * 0.01:.0f}" fill="{mix(wood, "#000000", 0.45)}"/>')
        out.append(f'<rect x="{nx + w * 0.026:.0f}" y="{floor_y - h * 0.125:.0f}" width="{max(2, w // 200)}" '
                   f'height="{h * 0.04:.0f}" fill="{mix(wood, "#000000", 0.25)}"/>')
        out.append(f'<ellipse cx="{nx + w * 0.035:.0f}" cy="{floor_y - h * 0.15:.0f}" rx="{w * 0.028:.0f}" '
                   f'ry="{h * 0.022:.0f}" fill="{warm}" opacity="0.92"/>')
        lx, ly = nx + w * 0.035, floor_y - h * 0.155
    elif style == "lounge":
        sx, sw = w * 0.58, w * 0.36
        out.append(f'<rect x="{sx:.0f}" y="{h * 0.50:.0f}" width="{sw:.0f}" height="{h * 0.15:.0f}" '
                   f'rx="{w * 0.02:.0f}" fill="{mix(wood, "#000000", 0.35)}"/>')
        out.append(f'<rect x="{sx - w * 0.01:.0f}" y="{h * 0.455:.0f}" width="{sw + w * 0.02:.0f}" '
                   f'height="{h * 0.075:.0f}" rx="{w * 0.02:.0f}" fill="{linen}" opacity="0.9"/>')
        out.append(f'<rect x="{sx + sw * 0.06:.0f}" y="{h * 0.47:.0f}" width="{sw * 0.22:.0f}" height="{h * 0.05:.0f}" '
                   f'rx="{h * 0.02:.0f}" fill="{mix(sky[2], "#7A5A4A", 0.5)}" opacity="0.9"/>')
        out.append(f'<ellipse cx="{sx + sw * 0.5:.0f}" cy="{h * 0.70:.0f}" rx="{sw * 0.7:.0f}" ry="{h * 0.03:.0f}" '
                   f'fill="{mix(wood, "#000000", 0.7)}" opacity="0.45"/>')
        lx, ly = w * 0.93, h * 0.34
    elif style == "bath":
        tx, ty = w * 0.62, floor_y - h * 0.02
        out.append(f'<ellipse cx="{tx + w * 0.13:.0f}" cy="{ty - h * 0.02:.0f}" rx="{w * 0.155:.0f}" '
                   f'ry="{h * 0.075:.0f}" fill="{linen}" opacity="0.95"/>')
        out.append(f'<ellipse cx="{tx + w * 0.13:.0f}" cy="{ty - h * 0.035:.0f}" rx="{w * 0.13:.0f}" '
                   f'ry="{h * 0.055:.0f}" fill="{lighten(sky[1], 0.45)}" opacity="0.55"/>')
        out.append(f'<rect x="{tx - w * 0.02:.0f}" y="{ty - h * 0.16:.0f}" width="{max(2, w // 150)}" '
                   f'height="{h * 0.14:.0f}" fill="{mix(wood, "#000000", 0.4)}"/>')
        lx, ly = w * 0.92, h * 0.30
    else:  # terrace
        out.append(f'<rect x="{w * 0.58:.0f}" y="{h * 0.55:.0f}" width="{w * 0.34:.0f}" height="{h * 0.08:.0f}" '
                   f'rx="{w * 0.015:.0f}" fill="{mix(wood, "#000000", 0.45)}"/>')
        out.append(palms(w, h, sky, random.Random(seed + 11), h * 0.62, 3, 0.5))
        lx, ly = w * 0.90, h * 0.36

    # ---------------- warm lamp glow ----------------
    out.append(f'<ellipse cx="{lx:.0f}" cy="{ly:.0f}" rx="{w * 0.16:.0f}" ry="{w * 0.16:.0f}" fill="url(#{uid}lamp)"/>')
    out.append(f'<circle cx="{lx:.0f}" cy="{ly:.0f}" r="{max(3, w * 0.014):.0f}" fill="{lighten(warm, 0.45)}"/>')

    out.append(f'<rect width="{w}" height="{h}" fill="url(#{uid}vin)"/>')
    out.append(f'<rect width="{w}" height="{h}" filter="url(#{uid}grain)" opacity="0.05"/>')
    out.append("</svg>")
    return "".join(out)



# --------------------------------------------------------------------------
# writing helpers
# --------------------------------------------------------------------------
def save(name, svg):
    p = IMG / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(svg, encoding="utf-8")
    return p


def landscape_set(prefix, items, w, h, folder):
    """items: list of (slug, palette, features)"""
    made = []
    for i, (slug, pal, feats) in enumerate(items, start=1):
        seed = 1000 + i * 37 + len(slug) * 11
        svg = landscape(seed, w, h, pal, feats)
        save(f"{folder}/{slug}.svg", svg)
        made.append(f"{folder}/{slug}.svg")
    return made


STAYS = [
    ("stay-01", "dusk",   ["water", "mountains", "city"]),
    ("stay-02", "lagoon", ["water", "palms"]),
    ("stay-03", "dawn",   ["mountains", "forest"]),
    ("stay-04", "night",  ["city", "water"]),
    ("stay-05", "jade",   ["forest", "mountains"]),
    ("stay-06", "amber",  ["desert", "mountains"]),
    ("stay-07", "tundra", ["mountains", "water"]),
    ("stay-08", "ember",  ["city", "mountains"]),
    ("stay-09", "dusk",   ["water", "palms"]),
    ("stay-10", "jade",   ["water", "mountains", "palms"]),
    ("stay-11", "dawn",   ["forest", "pines"]),
    ("stay-12", "amber",  ["water", "city"]),
    ("stay-13", "lagoon", ["mountains", "forest"]),
    ("stay-14", "night",  ["mountains", "pines"]),
    ("stay-15", "dusk",   ["desert", "mountains"]),
    ("stay-16", "tundra", ["city", "water"]),
]

DESTS = [
    ("dest-kyoto",    "dawn",   ["forest", "mountains", "pines"], 900, 1200),
    ("dest-amalfi",   "dusk",   ["water", "mountains"],            900, 1200),
    ("dest-patagonia","tundra", ["mountains", "pines"],             900, 1200),
    ("dest-marrakech","amber",  ["desert", "mountains"],            900, 1200),
    ("dest-reykjavik","lagoon", ["mountains", "water"],              900, 1200),
    ("dest-bora",     "jade",   ["water", "palms"],                  900, 1200),
    ("dest-kyoto-b",  "ember",  ["city", "mountains"],                900, 1200),
    ("dest-lake",     "night",  ["water", "mountains", "pines"],      900, 1200),
]

EXPS = [
    ("exp-onsen",   "dusk",   ["mountains", "water"]),
    ("exp-heli",    "tundra", ["mountains"]),
    ("exp-sail",    "lagoon", ["water", "palms"]),
    ("exp-vine",    "amber",  ["mountains", "forest"]),
    ("exp-forest",  "jade",   ["forest", "pines"]),
    ("exp-city",    "night",  ["city", "water"]),
    ("exp-dune",    "ember",  ["desert", "mountains"]),
    ("exp-reef",    "jade",   ["water"]),
]

ROOMS = [
    ("room-suite",  "dusk",   "suite"),
    ("room-loft",   "night",  "city"),
    ("room-lagoon", "lagoon", "lagoon"),
    ("room-alpine", "tundra", "mountain"),
    ("room-spa",    "jade",   "bath"),
    ("room-lounge", "amber",  "lounge"),
    ("room-terrace","dawn",   "terrace"),
    ("room-forest", "forest", "forest"),
]


def main():
    print("landscape: hero")
    save("hero.svg", landscape(9001, 1920, 1080, "dusk", ["water", "mountains", "palms"], 0.58))

    print("landscape: stays")
    stays = landscape_set("stay", STAYS, 1200, 900, "stays")

    print("landscape: destinations")
    dests = []
    for i, (slug, pal, feats, w, h) in enumerate(DESTS, start=1):
        seed = 2000 + i * 53
        save(f"dest/{slug}.svg", landscape(seed, w, h, pal, feats, 0.64))
        dests.append(f"dest/{slug}.svg")

    print("landscape: experiences")
    exps = []
    for i, (slug, pal, feats) in enumerate(EXPS, start=1):
        seed = 3000 + i * 71
        save(f"exp/{slug}.svg", landscape(seed, 800, 600, pal, feats, 0.58))
        exps.append(f"exp/{slug}.svg")

    print("interior: rooms")
    rooms = []
    for i, (slug, pal, style) in enumerate(ROOMS, start=1):
        seed = 4000 + i * 97
        save(f"rooms/{slug}.svg", interior(seed, 1200, 800, pal, style))
        rooms.append(f"rooms/{slug}.svg")

    # three gallery shots per stay: original scene, a warm re-light, a close view
    alt_pal = ["lagoon", "dawn", "dusk", "night", "jade", "amber", "ember", "tundra"]
    for i, (slug, pal, feats) in enumerate(STAYS, start=1):
        key = f"stay-{i:02d}"
        variants = [
            (pal, feats, 0.55),
            (alt_pal[i % len(alt_pal)], feats, 0.62),
            (pal, [f for f in feats if f not in ("city", "palms")] or ["mountains"], 0.70),
        ]
        for j, (vpal, vfeats, hz) in enumerate(variants):
            seed = 5000 + i * 131 + j * 17
            save(f"stays/{key}-{j + 1}.svg", landscape(seed, 1200, 900, vpal, vfeats, hz))

    print("done")
    print(f"  stays={len(stays)} dests={len(dests)} exps={len(exps)} rooms={len(rooms)} hero=1")


if __name__ == "__main__":
    main()
