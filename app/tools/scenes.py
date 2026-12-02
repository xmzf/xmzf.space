"""Generates the six scene plates the camera flies through."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1200


def canvas(base, top, bottom):
    yy = np.linspace(0, 1, H)[:, None]
    grad = (np.array(top)[None, None, :] * (1 - yy[..., None]) + np.array(bottom)[None, None, :] * yy[..., None])
    img = np.repeat(grad, W, axis=1)
    return img


def glow(img, cx, cy, r, color, strength):
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    g = np.clip(1 - d, 0, 1) ** 2.2 * strength
    return img * (1 - g[..., None]) + np.array(color)[None, None, :] * g[..., None]


def horizon_grid(img, hy, accent, vanish_x=0.5):
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(layer)
    vx = W * vanish_x
    for i in range(-26, 27):
        x = vx + i * (W / 11)
        dr.line([(vx, hy), (x + i * 26, H)], fill=accent + (46,), width=2)
    y = hy
    step = 3.0
    while y < H:
        dr.line([(0, y), (W, y)], fill=accent + (40,), width=2)
        step *= 1.34
        y += step
    layer = layer.filter(ImageFilter.GaussianBlur(1.1))
    out = np.asarray(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))).astype(float)
    la = np.asarray(layer).astype(float)
    return out * (1 - la[..., 3:4] / 255) + la[..., :3] * (la[..., 3:4] / 255)


def slab(img, cx, cy, w, h, d, top_col, side_col, edge):
    """An isometric slab floating in the scene."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(layer)
    x0, x1 = cx - w / 2, cx + w / 2
    y0, y1 = cy - h / 2, cy + h / 2
    dx, dy = d * 0.55, -d * 0.32
    top = [(x0, y0), (x1, y0), (x1 + dx, y0 + dy), (x0 + dx, y0 + dy)]
    left = [(x0, y0), (x0 + dx, y0 + dy), (x0 + dx, y1 + dy), (x0, y1)]
    right = [(x1, y0), (x1 + dx, y0 + dy), (x1 + dx, y1 + dy), (x1, y1)]
    dr.polygon(left, fill=side_col + (235,))
    dr.polygon(right, fill=tuple(int(c * 0.62) for c in side_col) + (235,))
    dr.polygon(top, fill=top_col + (245,))
    dr.line(top + [top[0]], fill=edge + (200,), width=3)
    dr.line([top[1], right[0]], fill=edge + (120,), width=2)
    layer = layer.filter(ImageFilter.GaussianBlur(0.6))
    out = np.asarray(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))).astype(float)
    la = np.asarray(layer).astype(float)
    return out * (1 - la[..., 3:4] / 255) + la[..., :3] * (la[..., 3:4] / 255)


def finish(img, seed=1, vig=0.55):
    yy, xx = np.mgrid[0:H, 0:W]
    dx = (xx - W / 2) / (W / 2)
    dy = (yy - H / 2) / (H / 2)
    v = np.clip(1 - (dx ** 2 * 0.75 + dy ** 2 * 0.9) * vig, 0, 1)
    img = img * v[..., None]
    rng = np.random.default_rng(seed)
    img = img + rng.normal(0, 3.2, (H, W, 1))
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))


def build(name, sky_top, sky_bot, glows, slabs, accent, grid_y=760, seed=1):
    img = canvas((0, 0, 0), sky_top, sky_bot)
    for (cx, cy, r, col, s) in glows:
        img = glow(img, cx * W, cy * H, r, col, s)
    img = horizon_grid(img, grid_y, accent)
    for (cx, cy, w, h, d, top_col, side_col) in slabs:
        img = slab(img, cx * W, cy * H, w, h, d, top_col, side_col, accent)
    finish(img, seed).save(f"public/img/{name}.jpg", quality=88)
    print("wrote", name)


# 0 — hero: a wide vista, the studio as a small world
build(
    "scene-hero",
    (12, 14, 30), (4, 5, 12),
    [(0.62, 0.34, 620, (86, 118, 255), 0.50),
     (0.30, 0.24, 520, (168, 96, 235), 0.34),
     (0.86, 0.62, 480, (36, 168, 196), 0.26)],
    [(0.62, 0.52, 420, 120, 90, (58, 74, 160), (30, 38, 92)),
     (0.40, 0.62, 250, 70, 60, (44, 56, 120), (22, 28, 70)),
     (0.79, 0.66, 190, 56, 52, (40, 62, 128), (20, 30, 74))],
    (150, 170, 255), grid_y=790, seed=3,
)

# 1 — ClerkBox: graphite and lime, blocks and pipes
build(
    "scene-clerk",
    (14, 17, 14), (4, 6, 5),
    [(0.66, 0.32, 560, (168, 214, 92), 0.42),
     (0.28, 0.58, 470, (78, 132, 190), 0.26)],
    [(0.66, 0.50, 400, 150, 110, (74, 92, 62), (34, 42, 30)),
     (0.40, 0.60, 230, 80, 70, (58, 72, 52), (26, 32, 24)),
     (0.84, 0.62, 170, 58, 58, (52, 64, 48), (22, 28, 20)),
     (0.53, 0.36, 120, 40, 44, (96, 118, 74), (40, 50, 34))],
    (200, 241, 105), grid_y=770, seed=11,
)

# 2 — Joule: amber foundry
build(
    "scene-joule",
    (30, 17, 8), (7, 4, 3),
    [(0.60, 0.30, 600, (255, 132, 26), 0.52),
     (0.26, 0.52, 460, (196, 66, 18), 0.30),
     (0.88, 0.68, 400, (255, 186, 96), 0.22)],
    [(0.60, 0.50, 430, 140, 104, (128, 62, 18), (58, 28, 10)),
     (0.38, 0.61, 240, 74, 66, (100, 48, 16), (44, 22, 8)),
     (0.82, 0.63, 180, 54, 56, (92, 44, 14), (40, 20, 8)),
     (0.48, 0.34, 130, 40, 46, (160, 82, 24), (66, 32, 12))],
    (255, 138, 40), grid_y=780, seed=17,
)

# 3 — vAI Learn: indigo, a floating book of pages
build(
    "scene-learn",
    (12, 18, 44), (4, 6, 16),
    [(0.64, 0.30, 580, (58, 106, 255), 0.50),
     (0.24, 0.50, 470, (128, 168, 255), 0.26),
     (0.88, 0.64, 420, (36, 60, 170), 0.26)],
    [(0.64, 0.50, 420, 132, 100, (46, 74, 176), (22, 34, 92)),
     (0.40, 0.61, 235, 72, 64, (36, 60, 150), (16, 26, 76)),
     (0.83, 0.63, 175, 52, 54, (34, 56, 140), (14, 24, 70)),
     (0.50, 0.33, 124, 38, 44, (62, 96, 200), (26, 40, 104))],
    (128, 168, 255), grid_y=775, seed=23,
)

# 4 — PodForge: charcoal and lava
build(
    "scene-pf",
    (18, 12, 10), (5, 3, 3),
    [(0.60, 0.32, 580, (255, 122, 41), 0.50),
     (0.28, 0.56, 450, (176, 62, 26), 0.28),
     (0.86, 0.60, 420, (255, 168, 92), 0.20)],
    [(0.60, 0.50, 420, 146, 102, (92, 44, 22), (40, 20, 12)),
     (0.39, 0.61, 230, 70, 62, (72, 34, 18), (30, 15, 9)),
     (0.82, 0.63, 172, 52, 54, (64, 30, 16), (26, 13, 8)),
     (0.49, 0.34, 126, 38, 44, (128, 62, 26), (52, 26, 12))],
    (255, 122, 41), grid_y=778, seed=29,
)

# 5 — finale: the whole world in one palette
build(
    "scene-finale",
    (16, 17, 34), (5, 6, 14),
    [(0.50, 0.36, 700, (120, 140, 255), 0.46),
     (0.22, 0.30, 480, (176, 104, 240), 0.28),
     (0.80, 0.34, 470, (46, 176, 200), 0.24)],
    [(0.50, 0.54, 480, 160, 116, (62, 74, 168), (30, 36, 90)),
     (0.30, 0.63, 230, 74, 64, (48, 60, 138), (22, 28, 70)),
     (0.71, 0.63, 200, 62, 58, (46, 64, 144), (20, 28, 74)),
     (0.40, 0.36, 130, 40, 46, (78, 92, 190), (34, 42, 104))],
    (170, 184, 255), grid_y=790, seed=31,
)
