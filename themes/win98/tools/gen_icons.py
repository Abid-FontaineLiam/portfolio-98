#!/usr/bin/env python3
"""Génère themes/win98/layouts/_partials/icon.html : icônes pixel-art 32×32 façon Windows 98.

Chaque icône est construite à partir de formes simples (rectangles, ellipses, lignes),
puis reçoit automatiquement le relief Win98 : contour noir, arête claire en haut/à gauche,
arête sombre en bas/à droite. Le résultat est exporté en SVG (un <path> par couleur).

Usage : python3 themes/win98/tools/gen_icons.py
"""
import math
from pathlib import Path

N = 32
BLACK, WHITE, FACE, SHADOW = "#000000", "#ffffff", "#c0c0c0", "#808080"
NAVY, TEAL, BLUE = "#000080", "#008080", "#1084d0"


# ---------- Masques (ensembles de pixels) ----------
def rect(x0, y0, x1, y1):
    return {(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)}


def ellipse(cx, cy, rx, ry):
    return {(x, y) for x in range(N) for y in range(N)
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}


def line(x0, y0, x1, y1):
    pts, dx, dy = set(), abs(x1 - x0), -abs(y1 - y0)
    sx, sy, err = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1), dx + dy
    while True:
        pts.add((x0, y0))
        if (x0, y0) == (x1, y1):
            return pts
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy


class Icon:
    def __init__(self):
        self.px = {}

    def paint(self, mask, color):
        for p in mask:
            if 0 <= p[0] < N and 0 <= p[1] < N:
                self.px[p] = color

    def bevel(self, mask, fill, hi=WHITE, sh=SHADOW, outline=BLACK):
        """Remplit le masque avec contour + relief Win98 ; renvoie l'intérieur."""
        edge = {(x, y) for (x, y) in mask
                if any(n not in mask for n in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)))}
        inner = mask - edge
        self.paint(edge, outline)
        self.paint(inner, fill)
        for (x, y) in inner:
            if sh and ((x+1, y) in edge or (x, y+1) in edge):
                self.px[(x, y)] = sh
            elif hi and ((x-1, y) in edge or (x, y-1) in edge):
                self.px[(x, y)] = hi
        return inner

    def svg(self):
        by_color = {}
        for y in range(N):
            x = 0
            while x < N:
                c = self.px.get((x, y))
                if c is None:
                    x += 1; continue
                start = x
                while x < N and self.px.get((x, y)) == c:
                    x += 1
                by_color.setdefault(c, []).append(f"M{start} {y}h{x-start}v1h-{x-start}z")
        return "".join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in by_color.items())


# ---------- Briques réutilisées ----------
def page(ic):
    """Feuille blanche avec coin replié."""
    m = {(x, y) for (x, y) in rect(6, 2, 25, 29) if x - y <= 17}
    ic.bevel(m, WHITE, hi=None, sh=FACE)
    ic.paint({(x, y) for (x, y) in rect(20, 3, 24, 7) if x - y < 17}, FACE)
    ic.paint(line(19, 2, 19, 8) | line(19, 8, 25, 8), BLACK)


def computer(ic, ox, oy, w, h, base_h):
    ic.bevel(rect(ox, oy, ox + w, oy + h), FACE)
    s = rect(ox + 3, oy + 3, ox + w - 3, oy + h - 4)
    ic.paint(s, SHADOW)
    ic.paint(rect(ox + 4, oy + 4, ox + w - 3, oy + h - 4), WHITE)
    ic.paint(rect(ox + 4, oy + 4, ox + w - 4, oy + h - 5), TEAL)
    ic.paint({(ox + 5, oy + 5), (ox + 6, oy + 5), (ox + 5, oy + 6)}, "#5fd0d0")
    ic.paint({(ox + w - 3, oy + h - 2)}, "#00c000")
    return rect(ox + 1, oy + h + 1, ox + w - 1, oy + h + base_h)


# ---------- Icônes ----------
def i_fichier():
    ic = Icon(); page(ic); return ic


def i_projet():
    ic = Icon(); page(ic)
    ic.paint(rect(9, 11, 16, 12), NAVY)
    for y, x1 in ((15, 22), (18, 22), (21, 20), (24, 22), (27, 17)):
        ic.paint(rect(9, y, x1, y), SHADOW)
    return ic


def i_code():
    ic = Icon(); page(ic)
    glyphs = (line(12, 13, 8, 17) | line(8, 17, 12, 21) | line(17, 11, 14, 23)
              | line(19, 13, 23, 17) | line(23, 17, 19, 21))
    ic.paint(glyphs | {(x + 1, y) for x, y in glyphs}, NAVY)
    return ic


def i_dossier():
    ic = Icon()
    tab = rect(3, 6, 12, 10) | rect(13, 7, 13, 10) | rect(14, 8, 14, 10)
    ic.bevel(tab | rect(2, 9, 29, 27), "#ffd34f", hi="#fff6b5", sh="#c79a1a")
    front = rect(3, 13, 28, 26)
    ic.paint(rect(3, 12, 28, 12), "#c79a1a")
    ic.paint(front, "#ffe680")
    ic.paint(rect(3, 13, 28, 13), "#fff6b5")
    ic.paint(rect(28, 13, 28, 26) | rect(3, 26, 28, 26), "#c79a1a")
    return ic


def i_ordinateur():
    ic = Icon()
    base = computer(ic, 4, 1, 23, 18, 0)
    ic.paint(rect(11, 20, 20, 21), BLACK)
    ic.paint(rect(12, 20, 19, 20), SHADOW)
    ic.bevel(rect(2, 22, 29, 29), FACE)
    ic.paint(rect(16, 25, 26, 25), BLACK)
    ic.paint(rect(16, 26, 26, 26), WHITE)
    ic.paint({(5, 25), (6, 25)}, "#00c000")
    return ic


def i_reseau():
    ic = Icon()
    for ox in (1, 18):
        computer(ic, ox, 3, 12, 10, 0)
        ic.bevel(rect(ox, 14, ox + 12, 17), FACE)
        ic.paint(rect(ox + 6, 18, ox + 6, 26), BLACK)
    ic.paint(rect(1, 27, 30, 28), BLACK)
    ic.paint(rect(2, 27, 29, 27), SHADOW)
    return ic


def i_graphique():
    ic = Icon()
    ic.bevel(rect(2, 3, 29, 28), WHITE, hi=None, sh=FACE)
    ic.paint(rect(6, 6, 6, 24) | rect(6, 24, 26, 24), BLACK)
    for x0, top, col in ((9, 16, NAVY), (14, 9, "#008000"), (19, 13, "#800000")):
        ic.bevel(rect(x0, top, x0 + 4, 24), col, hi=None, sh=None)
    ic.paint(line(8, 18, 13, 11) | line(13, 11, 18, 14) | line(18, 14, 25, 7), "#e03b24")
    return ic


def i_engrenage():
    ic = Icon()
    m = set()
    for x in range(N):
        for y in range(N):
            dx, dy = x + .5 - 16, y + .5 - 16
            r = math.hypot(dx, dy)
            a = (math.atan2(dy, dx) / (2 * math.pi) * 8 + 8.2) % 1
            if 3.6 < r <= 10.6 or (r <= 14.2 and a < 0.5):
                m.add((x, y))
    ic.bevel(m, FACE)
    return ic


def i_globe():
    ic = Icon()
    g = ellipse(16, 15, 13.5, 13.5)
    inner = ic.bevel(g, BLUE, hi="#87ceeb", sh=NAVY)
    land = (ellipse(11, 9, 6, 4) | ellipse(9, 14, 3, 5) | ellipse(21, 19, 4, 6)
            | ellipse(22, 8, 3, 2) | ellipse(13, 22, 2, 2))
    ic.paint({p for p in land & inner}, "#00a000")
    ic.paint({p for p in land & inner if p[0] + p[1] > 34}, "#006000")
    ic.paint(rect(13, 29, 18, 29) | rect(15, 28, 16, 28), SHADOW)
    return ic


def i_contact():
    ic = Icon()
    ic.bevel(rect(2, 7, 29, 25), WHITE, hi=None, sh=FACE)
    ic.paint(line(3, 23, 12, 15) | line(28, 23, 19, 15), SHADOW)
    ic.paint(line(3, 8, 15, 18) | line(28, 8, 16, 18), BLACK)
    return ic


def i_windows():
    ic = Icon()
    panes = ((3, 14, 3, 13, "#e03b24"), (17, 28, 3, 13, "#2a9d3c"),
             (3, 14, 16, 26, "#1d5fd0"), (17, 28, 16, 26, "#f8c822"))
    for x0, x1, y0, y1, col in panes:
        for x in range(x0, x1 + 1):
            dy = round(1.6 * math.sin((x - 3) / 25 * math.pi))
            ic.paint(rect(x, y0 - dy, x, y1 - dy), col)
    return ic


def i_musique():
    ic = Icon()
    shape = ellipse(9, 24.5, 4.5, 3.5) | ellipse(23, 21.5, 4.5, 3.5) | rect(12, 6, 13, 24) | rect(26, 3, 27, 21)
    for x in range(12, 28):
        top = 7 - round((x - 12) * 4 / 15)
        shape |= rect(x, top, x, top + 3)
    ic.bevel(shape, NAVY, hi=BLUE, sh=None)
    return ic


def i_image():
    ic = Icon()
    ic.bevel(rect(1, 4, 30, 27), FACE)
    ic.paint(rect(4, 7, 27, 24), BLACK)
    ic.paint(rect(5, 8, 26, 23), "#87ceeb")
    ic.paint(ellipse(21.5, 12.5, 2.6, 2.6), "#ffff00")
    hills = {(x, y) for x, y in rect(5, 8, 26, 23) if y >= 18 + round(2.2 * math.sin(x / 3.2))}
    #ic.paint(hills, "#008000")
    #ic.paint({(x, y) for x, y in hills if y >= 21 + round(1.5 * math.sin(x / 2.1 + 1))}, "#006000")
    return ic


ICONS = {
    "dossier": i_dossier, "ordinateur": i_ordinateur, "code": i_code, "engrenage": i_engrenage,
    "reseau": i_reseau, "graphique": i_graphique, "globe": i_globe, "contact": i_contact,
    "projet": i_projet, "windows": i_windows, "musique": i_musique, "image": i_image,
}

out = ['{{- /* Icônes pixel-art 32×32 façon Windows 98, générées par themes/win98/tools/gen_icons.py',
       '     (ne pas modifier à la main). Usage : partial "icon.html" "dossier" */ -}}',
       '{{- $n := . -}}',
       '<svg class="ico" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">']
for i, (name, fn) in enumerate(ICONS.items()):
    out.append(("{{- if" if i == 0 else "{{- else if") + f' eq $n "{name}" -}}}}')
    out.append(fn().svg())
out += ["{{- else -}}", i_fichier().svg(), "{{- end -}}", "</svg>"]

dest = Path(__file__).resolve().parents[1] / "layouts/_partials/icon.html"
dest.write_text("\n".join(out) + "\n", encoding="utf-8")
print(f"{len(ICONS) + 1} icônes écrites dans {dest}")
