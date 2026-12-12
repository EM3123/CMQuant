"""
Builds components/site/skyDragonFrames.ts: the ASCII dragon that flies across
the background of the index and lesson pages.

    python scripts/build-sky-dragon.py            # write the TS module
    python scripts/build-sky-dragon.py --preview  # also write a PNG sheet

The dragon is modelled, not typed. A body is swept along a spine; each wing is
a bat-wing planform that rotates about the body's long axis in 3D and is
projected with the camera a little above, so the far wing tucks behind the
body on the downstroke. Each frame is rasterised, then quantised to a
character grid: structure glyphs (/ \\ | _ -) where the silhouette has an edge,
a density ramp inside the body, and direction glyphs along the wing bones.

The output is plain strings. The page shows them with CSS alone, one frame at
a time through a stepped keyframe, so nothing here runs in the browser.

Needs numpy and Pillow. Deterministic: same file every run.
"""
import math, sys, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageChops

# ---------------------------------------------------------------- PARAMS
COLS, ROWS = 60, 31          # one geometry unit = one column = half a row
K = 8                        # supersampling per unit
FRAMES = 12                  # one wing-beat
DOWN_SHARE = 0.42            # the downstroke takes 42% of the beat, the upstroke the rest
TOP, BOTTOM = 68, -38        # wing elevation at the top and bottom of the beat, degrees
PROJ_X, PROJ_Y = 0.18, 0.42  # how depth shows on screen: the camera is a little above
WING_NEAR, WING_FAR = 1.12, 1.02
BODY_RAMP = "=+*#%@"
NEAR_FILL, FAR_FILL = ":", "."
STARS = 46
FIRE_COLS, FIRE_ROWS, FIRE_FRAMES = 34, 11, 8
LAND_COLS, LAND_ROWS = 300, 30
MOUTH = (57, 12.8)           # where the fire leaves the jaw, as (column, row) in the dragon grid
OUT = Path(__file__).resolve().parent.parent / "components" / "site" / "skyDragonFrames.ts"

W_U, H_U = COLS, ROWS * 2

# Wing planform as (along the body, along the span); shoulder at 0,0, + toward the head.
WRIST = (3.0, 10.5)
FINGERS = [(-3.5, 25.0), (-10.5, 21.0), (-15.5, 13.5)]   # tips, leading edge first
ROOT = (-11.5, 0.5)                                       # where the membrane meets the flank


def ease(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


def lift(p):
    """0 with the wings at the top of the beat, 1 at the bottom."""
    p %= 1
    if p < DOWN_SHARE:
        return ease(p / DOWN_SHARE)
    return 1 - ease((p - DOWN_SHARE) / (1 - DOWN_SHARE))


def upness(p):
    """How far into the upstroke, 0..1..0; the hand folds and trails while it rises."""
    p %= 1
    return 0.0 if p < DOWN_SHARE else math.sin(math.pi * (p - DOWN_SHARE) / (1 - DOWN_SHARE))


def catmull(pts, n=16):
    p = [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = map(np.array, (p[i - 1], p[i], p[i + 1], p[i + 2]))
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return out + [np.array(pts[-1], dtype=float)]


def model(p):
    """Rasterised layers for phase p, the eye position and the bone segments (pixels)."""
    bob = 2.4 * (lift(p - 0.12) - 0.5)                        # the body answers the wings late
    sw = lambda k: 1.8 * math.sin(2 * math.pi * (p - 0.15 * k))  # tail swish, later toward the tip
    layers = {k: Image.new("L", (W_U * K, H_U * K)) for k in ("far", "body", "near")}
    D = {k: ImageDraw.Draw(v) for k, v in layers.items()}
    segs = []

    def P(x, y, z=0.0):
        return ((x + PROJ_X * z) * K, (y + 5 + bob + PROJ_Y * z) * K)

    spine = [(5, 34 + sw(4), .35), (10, 35.5 + sw(3), .6), (15.5, 33.5 + sw(2), .95), (21, 31 + sw(1) * .5, 1.4),
             (27, 29.5, 2.4), (33, 29, 3.3), (39, 28.2, 3.2), (43.5, 26.5, 2.2), (46.5, 23.5, 1.6),
             (48.5, 20.5, 1.45), (51, 18.6, 2.1), (54.5, 18.8, 1.7), (58, 20.0, .9)]
    for x, y, r in catmull(spine):
        cx, cy = P(x, y)
        D["body"].ellipse([cx - r * K, cy - r * K, cx + r * K, cy + r * K], fill=255)
    tx, ty = 5, 34 + sw(4)
    D["body"].polygon([P(tx + .5, ty), P(tx - 2.5, ty - 2.4), P(tx - 4.2, ty + .4), P(tx - 2.0, ty + 2.4)], fill=255)
    D["body"].polygon([P(52, 17.4), P(47, 14.2), P(50.5, 17.9)], fill=255)      # horn
    D["body"].polygon([P(50, 20.2), P(55.5, 21.6), P(51, 21.2)], fill=255)       # jaw
    for a, b, c in [((30, 31), (28, 35), (25, 36.2)), ((40, 30), (42.5, 33.2), (45, 33.6))]:
        segs += [("leg", P(*a), P(*b)), ("leg", P(*b), P(*c))]

    def wing(layer, S, side, lag, scale):
        th = math.radians(TOP + (BOTTOM - TOP) * lift(p - lag))
        u = upness(p - lag)
        fold, sweep = 1 - 0.30 * u, -2.5 * u

        def pt(a, s, hand):
            a2 = a + (sweep if hand else 0)
            s2 = s * scale * (fold if hand else 1)
            return (S[0] + a2 * scale, S[1] - s2 * math.sin(th), side * s2 * math.cos(th))

        wr = pt(*WRIST, False)
        tips = [pt(a, s, True) for a, s in FINGERS]
        ends = tips + [(S[0] + ROOT[0] * scale, S[1] + .6, 0)]
        poly = [(S[0], S[1], 0), wr]
        for i, e in enumerate(ends):
            if i:
                A, B = np.array(ends[i - 1]), np.array(e)
                M = (A + B) / 2
                poly.append(tuple(M + .34 * (np.array(wr) - M)))      # scalloped trailing edge
            poly.append(e)
        D[layer].polygon([P(*q) for q in poly], fill=255)
        segs.append((layer, P(S[0], S[1]), P(*wr)))
        segs.extend((layer, P(*wr), P(*t)) for t in tips)

    wing("far", (36.5, 26.8), -1, 0.05, WING_FAR)
    wing("near", (35.0, 28.0), 1, 0.0, WING_NEAR)
    return layers, P(53.3, 18.2), segs


def cells(img):
    a = np.asarray(img, dtype=np.float32) / 255
    return a.reshape(ROWS, 2 * K, COLS, K).mean(axis=(1, 3))


def line_glyph(dx, dy):
    a = math.degrees(math.atan2(-dy, dx)) % 180
    if a < 22 or a >= 158:
        return "-"
    if a < 68:
        return "/"
    if a < 112:
        return "|"
    return "\\"


def edge_glyph(gx, gy):
    """The gradient points into the shape; the edge runs across it."""
    n = (math.degrees(math.atan2(-gy, gx)) + 90) % 180
    if n < 22 or n >= 158:
        return "_" if gy > 0 else "-"      # filled below: the line sits low in the cell
    if n < 68:
        return "/"
    if n < 112:
        return "|"
    return "\\"


def frame(p):
    L, eye, segs = model(p)
    body, near = cells(L["body"]), cells(L["near"])
    union = ImageChops.lighter(ImageChops.lighter(L["body"], L["near"]), L["far"])
    sm = np.asarray(union.resize((COLS * 2, ROWS * 4), Image.BILINEAR), dtype=np.float32) / 255
    gy, gx = np.gradient(sm)
    gx = gx.reshape(ROWS, 4, COLS, 2).mean(axis=(1, 3))
    gy = gy.reshape(ROWS, 4, COLS, 2).mean(axis=(1, 3))
    U = cells(union)
    core = cells(L["body"].resize((COLS, ROWS * 2)).resize((COLS * K, ROWS * 2 * K)))
    g = [[" "] * COLS for _ in range(ROWS)]
    for r in range(ROWS):
        for c in range(COLS):
            u = U[r, c]
            if u < 0.10:
                continue
            if u < 0.80 and abs(gx[r, c]) + abs(gy[r, c]) > 0.02:
                g[r][c] = edge_glyph(gx[r, c], gy[r, c]) if body[r, c] > .05 or near[r, c] > .05 else "."
            elif body[r, c] > 0.5:
                v = min(1, body[r, c] * (0.6 + 0.4 * core[r, c]))
                g[r][c] = BODY_RAMP[int(v * (len(BODY_RAMP) - 1))]
            else:
                g[r][c] = NEAR_FILL if near[r, c] > 0.5 else FAR_FILL
    for kind, a, b in segs:
        a, b = np.array(a) / K, np.array(b) / K
        d = b - a
        n = int(max(abs(d[0]), abs(d[1]) / 2) * 2) + 1
        ch = line_glyph(*d)
        for k in range(1, n):
            q = a + d * k / n
            cc, rr = int(q[0]), int(q[1] / 2)
            if not (0 <= rr < ROWS and 0 <= cc < COLS):
                continue
            if kind == "far":
                if body[rr, cc] < .3 and near[rr, cc] < .3:
                    g[rr][cc] = ":"
            elif kind == "near" or body[rr, cc] < .5:
                g[rr][cc] = ch
    ex, ey = int(eye[0] / K), int(eye[1] / K / 2)
    g[ey][ex] = "o"
    rows = ["".join(row) for row in g]
    assert not rows[0].strip() and not rows[-1].strip(), "a frame touches the top or bottom edge"
    assert all(r[0] == " " and r[-1] == " " for r in rows), "a frame touches a side edge"
    return rows, (ex, ey)


def fire():
    """A breath of fire leaving the mouth to the right, as two layers per frame:
    the outer flame and the hot core, so each can take its own colour. The
    turbulence uses whole-number frequencies of the loop phase, so the last
    frame runs straight back into the first."""
    outer_ramp, core_ramp = ".:-=+*", "%#@"
    mid = (FIRE_ROWS - 1) / 2
    outer, core = [], []
    for f in range(FIRE_FRAMES):
        t = f / FIRE_FRAMES
        o = [[" "] * FIRE_COLS for _ in range(FIRE_ROWS)]
        k = [[" "] * FIRE_COLS for _ in range(FIRE_ROWS)]
        for x in range(FIRE_COLS):
            u = x / FIRE_COLS
            half = 0.8 + u * 5.2
            cy = mid + 0.9 * u * math.sin(2 * math.pi * (t - 1.4 * u))
            for y in range(FIRE_ROWS):
                d = abs(y - cy) / half
                if d >= 1:
                    continue
                n = (0.5 + 0.28 * math.sin(2 * math.pi * (2 * t - 3 * u) + 1.3 * y)
                     + 0.22 * math.sin(2 * math.pi * (3 * t - 5 * u) - 0.8 * y + 1.0))
                i = (1 - d * d) * (1 - u) ** 0.65 * (0.45 + 0.55 * n)
                if u > 0.55 and n < 0.35:          # ragged, breaking tip
                    continue
                if i > 0.52:
                    k[y][x] = core_ramp[min(len(core_ramp) - 1, int((i - 0.52) / 0.48 * len(core_ramp)))]
                elif i > 0.08:
                    o[y][x] = outer_ramp[min(len(outer_ramp) - 1, int((i - 0.08) / 0.44 * len(outer_ramp)))]
        outer.append(["".join(r).rstrip() for r in o])
        core.append(["".join(r).rstrip() for r in k])
    return outer, core


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.g = [[" "] * w for _ in range(h)]
        self.solid = [[False] * w for _ in range(h)]   # cells a castle covers, so the hills behind stay hidden

    def put(self, x, y, ch, solid=True):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = ch
            if solid:
                self.solid[y][x] = True

    def text(self, x, y, s):
        for i, ch in enumerate(s):
            if ch != "~":
                self.put(x + i, y, ch)

    def rows(self):
        return ["".join(r).rstrip() for r in self.g]


def crenels(cv, x0, w, y):
    """Battlements across the top of a wall or tower, two rows tall."""
    for i in range(w):
        m = i % 4
        cv.put(x0 + i, y + 1, "|" if m in (0, 2) else ("_" if m == 3 else " "))
        if m == 1:
            cv.put(x0 + i, y, "_")
    cv.put(x0 + w - 1, y + 1, "|")


def body(cv, x0, w, top, ground):
    for y in range(top, ground):
        cv.put(x0, y, "|")
        cv.put(x0 + w - 1, y, "|")
        for x in range(x0 + 1, x0 + w - 1):
            cv.put(x, y, " ")


def tower(cv, x0, w, h, ground, roof="flat", flag=False, windows=()):
    top = ground - h
    if roof == "flat":
        crenels(cv, x0, w, top - 2)
        body(cv, x0, w, top, ground)
    else:
        half = w // 2
        tip = top - half
        for k in range(half):
            y = tip + k
            cv.put(x0 + half - 1 - k, y, "/")
            cv.put(x0 + w - half + k, y, "\\")
            for x in range(x0 + half - k, x0 + w - half + k):
                cv.put(x, y, "_" if k == half - 1 else " ")
        if flag:
            cv.text(x0 + half - 1, tip - 2, "|>")
            cv.put(x0 + half - 1, tip - 1, "|")
        body(cv, x0, w, top, ground)
    for dy in windows:
        cv.text(x0 + w // 2 - 1, top + dy, "[]" if w >= 6 else "|")


def curtain(cv, x0, x1, h, ground, gate=False):
    w = x1 - x0
    top = ground - h
    crenels(cv, x0, w, top - 2)
    body(cv, x0, w, top, ground)
    for y in range(top + 2, ground, 3):                 # a few courses of masonry
        for x in range(x0 + 2 + (y % 2) * 3, x1 - 2, 7):
            cv.put(x, y, "_")
    if gate:
        g = x0 + w // 2 - 3
        cv.text(g, ground - 5, "~____~")
        cv.text(g, ground - 4, "/    \\")
        for y in range(ground - 3, ground):
            cv.text(g, y, "|####|")


def ridge(cv, heights, glyph_flat="_", fill=".", solid=False, density=0.0, seed=1):
    """Draw a skyline of hills from a height per column, rows above the bottom."""
    rng = np.random.default_rng(seed)
    for x, h in enumerate(heights):
        y = cv.h - 1 - int(round(h))
        prev = heights[x - 1] if x else h
        nxt = heights[x + 1] if x + 1 < len(heights) else h
        slope = nxt - prev
        ch = glyph_flat if abs(slope) < 0.5 else ("/" if slope > 0 else "\\")
        if 0 <= y < cv.h and not cv.solid[y][x]:
            cv.put(x, y, ch, solid)
        # a steep step would leave a gap between this column and the last: climb it
        py = cv.h - 1 - int(round(prev))
        for yy in range(min(py, y) + 1, max(py, y)):
            if 0 <= yy < cv.h and not cv.solid[yy][x]:
                cv.put(x, yy, "/" if py > y else "\\", solid)
        for yy in range(y + 1, cv.h):
            if density and rng.random() < density and not cv.solid[yy][x]:
                cv.put(x, yy, fill, solid)


def landscape():
    """Castles on hills along the bottom of the screen, with a far range behind.
    Returns two layers, far mountains and near land, so the far one can sit dimmer."""
    W, H = LAND_COLS, LAND_ROWS
    near = Canvas(W, H)
    xs = np.arange(W)
    hill = (3 + 2.2 * np.sin(xs / 23.0) + 1.4 * np.sin(xs / 9.0 + 1.0) + 1.2 * np.sin(xs / 41.0 + 2.0))
    hill = np.clip(hill, 1, None)

    def ground_at(x0, x1):
        h = int(round(hill[x0:x1].max()))
        hill[max(0, x0 - 2):x1 + 2] = np.maximum(hill[max(0, x0 - 2):x1 + 2], h)   # flatten a seat for the castle
        return H - 1 - h

    # the great castle, left of centre
    g = ground_at(62, 140)
    tower(near, 62, 11, 15, g, roof="flat", windows=(3, 8))
    curtain(near, 72, 96, 9, g, gate=True)
    tower(near, 95, 12, 20, g, roof="cone", flag=True, windows=(3, 9, 14))
    curtain(near, 106, 124, 9, g)
    tower(near, 123, 11, 14, g, roof="flat", windows=(4,))
    tower(near, 134, 8, 10, g, roof="cone", windows=(3,))
    # a keep on the right-hand hill
    g = ground_at(212, 246)
    tower(near, 212, 8, 9, g, roof="cone", flag=True, windows=(3,))
    curtain(near, 219, 236, 6, g)
    tower(near, 235, 11, 12, g, roof="flat", windows=(3, 7))
    # a lone watchtower far left
    g = ground_at(16, 23)
    tower(near, 16, 7, 8, g, roof="cone", windows=(3,))
    ridge(near, hill, density=0.05, seed=3)

    far = Canvas(W, H)
    mts = (9 + 5.5 * np.abs(np.sin(xs / 31.0 + .4)) + 3.5 * np.abs(np.sin(xs / 13.0 + 2.0)))
    ridge(far, mts, glyph_flat="-", fill=".", density=0.02, seed=5)
    for y in range(H):                                   # the near land hides the range behind it
        for x in range(W):
            if near.solid[y][x] or y >= H - 1 - int(round(hill[x])):
                far.g[y][x] = " "
    return far.rows(), near.rows()


def stars():
    rng = np.random.default_rng(20261212)
    out = []
    for _ in range(STARS):
        out.append({
            "x": round(float(rng.uniform(1, 99)), 1),
            "y": round(float(rng.uniform(1, 99)), 1),
            "ch": str(rng.choice(list("..+*"))),
            "dur": round(float(rng.uniform(3, 8)), 1),
            "delay": round(float(-rng.uniform(0, 8)), 1),
        })
    return out


def main():
    frames = [frame(i / FRAMES) for i in range(FRAMES)]
    body = [[r.rstrip() for r in rows] for rows, _ in frames]
    eyes = [list(e) for _, e in frames]
    ts = (
        "// Generated by scripts/build-sky-dragon.py. Edit the script, not this file.\n\n"
        f"export const SKY_COLS = {COLS};\n"
        f"export const SKY_ROWS = {ROWS};\n\n"
        "/** One wing-beat, frame by frame; rows have trailing spaces trimmed. */\n"
        f"export const SKY_FRAMES: readonly (readonly string[])[] = {json.dumps(body, indent=1)};\n\n"
        "/** Where the eye sits in each frame, as [column, row]. */\n"
        f"export const SKY_EYES: readonly (readonly [number, number])[] = {json.dumps(eyes)};\n\n"
        "/** Star positions in percent of the layer, with a twinkle period and a negative delay. */\n"
        f"export const SKY_STARS: readonly {{ x: number; y: number; ch: string; dur: number; delay: number }}[] = "
        f"{json.dumps(stars(), indent=1)};\n"
    )
    fire_outer, fire_core = fire()
    far, near = landscape()
    ts += (
        "\n/** Fire breath, leaving the mouth to the right: outer flame and hot core, frame by frame. */\n"
        f"export const FIRE_ROWS = {FIRE_ROWS};\n"
        f"export const FIRE_COLS = {FIRE_COLS};\n"
        f"export const FIRE_OUTER: readonly (readonly string[])[] = {json.dumps(fire_outer)};\n"
        f"export const FIRE_CORE: readonly (readonly string[])[] = {json.dumps(fire_core)};\n"
        "/** Where the fire leaves the jaw, as [column, row] in the dragon grid. */\n"
        f"export const SKY_MOUTH = {json.dumps(list(MOUTH))} as const;\n\n"
        "/** The land along the bottom of the screen: a far range and the castles on their hills. */\n"
        f"export const LAND_COLS = {LAND_COLS};\n"
        f"export const LAND_FAR = {json.dumps(chr(10).join(far))};\n"
        f"export const LAND_NEAR = {json.dumps(chr(10).join(near))};\n"
    )
    OUT.write_text(ts, encoding="utf-8", newline="\n")
    print(f"wrote {OUT} ({len(ts)} bytes)")

    if "--preview" in sys.argv:
        from PIL import ImageFont
        font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 12)
        gw, gh = 7, 14
        sheet = Image.new("RGB", ((COLS * gw + 16) * 4, (ROWS * gh + 16) * 3), (11, 12, 16))
        dr = ImageDraw.Draw(sheet)
        for i, (rows, eye) in enumerate(frames):
            ox, oy = (i % 4) * (COLS * gw + 16) + 8, (i // 4) * (ROWS * gh + 16) + 8
            for r, line in enumerate(rows):
                for c, ch in enumerate(line):
                    if ch != " ":
                        dr.text((ox + c * gw, oy + r * gh), ch, font=font,
                                fill=(239, 58, 71) if (c, r) == eye else (229, 233, 240))
        # the whole scene at full strength: land, a duel, fire
        land = Image.new("RGB", (LAND_COLS * gw + 16, LAND_ROWS * gh + 330), (11, 12, 16))
        dl = ImageDraw.Draw(land)
        base = 330
        for rows, col in ((far, (120, 124, 132)), (near, (229, 233, 240))):
            for r, line in enumerate(rows):
                for c, ch in enumerate(line):
                    if ch != " ":
                        dl.text((8 + c * gw, base + r * gh), ch, font=font, fill=col)
        def drag(ox, oy, f, mirror):
            rows, eye = frames[f]
            for r, line in enumerate(rows):
                for c, ch in enumerate(line):
                    if ch != " ":
                        cc = COLS - 1 - c if mirror else c
                        ch2 = {"/": "\\", "\\": "/"}.get(ch, ch) if mirror else ch
                        dl.text((ox + cc * gw, oy + r * gh), ch2, font=font,
                                fill=(239, 58, 71) if (c, r) == eye else (229, 233, 240))
        def flame(ox, oy, f, mirror):
            for layer, col in ((fire_outer, (239, 58, 71)), (fire_core, (212, 175, 55))):
                for r, line in enumerate(layer[f]):
                    for c, ch in enumerate(line):
                        if ch != " ":
                            cc = -c if mirror else c
                            dl.text((ox + cc * gw, oy + r * gh), ch, font=font, fill=col)
        ax, ay = 300, 20
        drag(ax, ay, 2, False)
        flame(ax + MOUTH[0] * gw, ay + (MOUTH[1] - FIRE_ROWS / 2) * gh, 3, False)
        drag(1500, 60, 7, True)
        land.save(OUT.with_name("skyScene.preview.png"))
        preview = OUT.with_name("skyDragonFrames.preview.png")
        sheet.save(preview)
        print(f"wrote {preview}")


if __name__ == "__main__":
    main()
