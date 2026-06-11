"""Generate PWA icons for World Cup Concierge.

The mark echoes the app's signature element: the circular Watch Score ring on a
dark "analyst terminal" background, with the score gauge sweeping from
signal-green through heat-amber, and a clean monospace-styled "26" at the centre.
"""
import math
from PIL import Image, ImageDraw, ImageFont

# Palette (from globals.css)
BG = (10, 14, 20)          # #0A0E14
BG2 = (16, 22, 32)
TRACK = (32, 40, 54)
SIGNAL = (74, 222, 128)    # green
HEAT = (251, 191, 36)      # amber
TEXT = (237, 242, 250)
MUTED = (140, 152, 170)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def find_font(size, bold=True):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for c in candidates:
        try:
            return ImageFont.truetype(c, size)
        except OSError:
            continue
    return ImageFont.load_default()


def make_icon(size, maskable=False):
    # Supersample for crisp anti-aliasing.
    S = size * 4
    img = Image.new("RGB", (S, S), BG)
    d = ImageDraw.Draw(img)

    # Subtle radial-ish background using concentric soft rings.
    cx = cy = S / 2
    for r in range(S, 0, -S // 40):
        t = r / S
        col = lerp(BG2, BG, t)
        d.ellipse([cx - r / 2, cy - r / 2, cx + r / 2, cy + r / 2], fill=col)

    # Rounded-square plate (skip extra inset for maskable so it fills safe zone).
    pad = S * (0.10 if maskable else 0.14)
    plate = [pad, pad, S - pad, S - pad]
    radius = (S - 2 * pad) * 0.28
    d.rounded_rectangle(plate, radius=radius, fill=BG2)

    # The Watch Score ring.
    ring_pad = S * (0.20 if maskable else 0.24)
    box = [ring_pad, ring_pad, S - ring_pad, S - ring_pad]
    width = int(S * 0.055)

    # Full faint track.
    d.arc(box, 0, 360, fill=TRACK, width=width)

    # Score sweep (~84%), green→amber gradient drawn as many short arcs.
    start = -90
    sweep = 360 * 0.84
    steps = 120
    for i in range(steps):
        a0 = start + sweep * (i / steps)
        a1 = start + sweep * ((i + 1) / steps)
        col = lerp(SIGNAL, HEAT, i / steps)
        d.arc(box, a0, a1 + 1, fill=col, width=width)

    # Leading dot at the end of the sweep.
    end_ang = math.radians(start + sweep)
    rr = (box[2] - box[0]) / 2
    ex = cx + rr * math.cos(end_ang)
    ey = cy + rr * math.sin(end_ang)
    dot = width * 0.85
    d.ellipse([ex - dot, ey - dot, ex + dot, ey + dot], fill=TEXT)

    # Centre label: "26".
    f_big = find_font(int(S * 0.20), bold=True)
    label = "26"
    tb = d.textbbox((0, 0), label, font=f_big)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    d.text((cx - tw / 2 - tb[0], cy - th / 2 - tb[1] - S * 0.015), label, font=f_big, fill=TEXT)

    # Small "WATCH" tick under the number.
    f_small = find_font(int(S * 0.052), bold=True)
    sub = "WATCH"
    sb = d.textbbox((0, 0), sub, font=f_small)
    sw = sb[2] - sb[0]
    d.text((cx - sw / 2 - sb[0], cy + S * 0.085), sub, font=f_small, fill=MUTED)

    return img.resize((size, size), Image.LANCZOS)


import os
os.makedirs("public/icons", exist_ok=True)
make_icon(192).save("public/icons/icon-192.png")
make_icon(512).save("public/icons/icon-512.png")
make_icon(512, maskable=True).save("public/icons/icon-maskable-512.png")
# Apple touch + favicon-ish
make_icon(180).save("public/icons/apple-touch-icon.png")
print("icons written:", os.listdir("public/icons"))
