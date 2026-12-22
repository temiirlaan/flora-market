"""
Рендерит детали торта в 3D (Blender Cycles) для конструктора: public/cake/*.webp и src/lib/cake-sprites.json.
Для работы сайта не нужен: картинки уже лежат в проекте. Запускать, если добавляете форму, покрытие или украшение.

  pip install bpy OpenEXR numpy scipy pillow      # Blender как модуль Python
  python scripts/cake-sprites.py                  # всё; или часть: python scripts/cake-sprites.py tier-round-18 berry
  WORKERS=4 python scripts/cake-sprites.py        # в несколько процессов

Картинка — пять серых полос сверху вниз: свет, блик, доля второго цвета, доля третьего цвета, непрозрачность.
Цвета подставляет браузер (src/lib/cake-sprites.ts), поэтому одна картинка годится для любого цвета продавца.
Единица длины — сантиметр. Взгляд такой же, как в cake-render.ts: круг сплющен в 0.3 раза.
"""
import json, math, os, subprocess, sys, tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "cake"
META = ROOT / "src" / "lib" / "cake-sprites.json"
TILT = 0.3
COS = math.sqrt(1 - TILT**2)
TIER = 10 / COS            # на картинке ярус ровно 10 см высотой
CUT = (0.2, 1.36)          # как в cake-render.ts
SIZES = (12, 18, 24, 36)  # как в cake-render.ts
FINISHES = ("smooth", "texture", "glaze", "naked")
SHADE_MAX, SPEC_MAX = 1.6, 2.0
SPP = int(os.environ.get("SPP", "40"))

# ---------- шум и сетки ----------

def noise(p, seed=0):
    """Градиентный шум в точках p (..., 3), примерно -1…1."""
    rs = np.random.RandomState(seed)
    perm = np.concatenate([rs.permutation(256)] * 3)
    g = rs.normal(size=(256, 3)); g /= np.linalg.norm(g, axis=1, keepdims=True)
    i = np.floor(p).astype(int); f = p - i; i &= 255
    u = f * f * f * (f * (f * 6 - 15) + 10)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = perm[perm[perm[(i[..., 0] + dx) & 255] + ((i[..., 1] + dy) & 255)] + ((i[..., 2] + dz) & 255)]
                d = (g[h] * (f - np.array([dx, dy, dz]))).sum(-1)
                w = np.where(dx, u[..., 0], 1 - u[..., 0]) * np.where(dy, u[..., 1], 1 - u[..., 1]) * np.where(dz, u[..., 2], 1 - u[..., 2])
                out = out + d * w
    return out * 1.6

def fbm(p, seed=0, oct=3):
    return sum(noise(p * 2**k, seed + k) / 2**k for k in range(oct))

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def normals(P):
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    l = np.linalg.norm(n, axis=-1, keepdims=True)
    return n / np.maximum(l, 1e-9)

def reach(shape, a, r):
    if shape != "square":
        return np.full_like(a, r)
    t = a - 0.35
    c, s = np.abs(np.cos(t)), np.abs(np.sin(t))
    return r * 0.9 / (c**9 + s**9) ** (1 / 9)

def crumb(p, seed, density=22.0):
    """Пористый мякиш: глубина (см) и тон."""
    from scipy.spatial import cKDTree
    lo, hi = p.reshape(-1, 3).min(0) - 0.3, p.reshape(-1, 3).max(0) + 0.3
    hi = np.maximum(hi, lo + 0.6)
    rs = np.random.RandomState(seed)
    n = int(min(400_000, np.prod(hi - lo) * density))
    size = 0.045 + 0.17 * rs.rand(n) ** 4
    d, k = cKDTree(rs.uniform(lo, hi, (n, 3))).query(p, k=3)
    pits = (np.exp(-((d / size[k]) ** 2)) * size[k]).max(-1)
    depth = -0.95 * pits + 0.05 * fbm(p * 3, seed, 3) + 0.03 * noise(p * 11, seed + 9)
    tone = 1.02 + 0.1 * fbm(p * 1.7, seed + 3, 3) + 0.09 * noise(p * 13, seed + 5) - 1.7 * pits
    return depth, np.clip(tone, 0.45, 1.12)


class Part:
    """Сетка m×n с долями цветов и свойствами поверхности."""
    def __init__(self, P, second=0.0, third=0.0, alb=1.0, rough=0.5, spec=0.4, wrap=False, holdout=False):
        self.P, self.wrap, self.holdout = np.asarray(P, float), wrap, holdout
        full = lambda v: np.broadcast_to(np.asarray(v, float), self.P.shape[:2])
        self.second, self.third, self.alb, self.rough, self.spec = map(full, (second, third, alb, rough, spec))


# ---------- ярус ----------

BANDS = (0.27, 0.365, 0.635, 0.73)

def layers(z, wob):
    """Доля начинки на высоте z (0…1) с неровными границами слоёв."""
    e = 0.006
    f = lambda a, b: smooth(a - e, a + e, z + wob) * (1 - smooth(b - e, b + e, z + wob))
    return f(BANDS[0], BANDS[1]) + f(BANDS[2], BANDS[3])

def shell_base(shape, r, cut, edge):
    """Стенка и верх яруса: углы × профиль снизу вверх и к середине."""
    span = (CUT[1], CUT[0] + 2 * math.pi) if cut else (0.8, 0.8 + 2 * math.pi)
    a = np.linspace(*span, int(max(500, r * 90)))
    wall = np.linspace(0, TIER - edge, 230)
    arc = np.linspace(0, math.pi / 2, 24)[1:]
    top = np.linspace(1, 0, int(r * 20))[1:]
    R = reach(shape, a, r)[:, None]
    inset = np.concatenate([np.zeros_like(wall), edge * (1 - np.cos(arc)), np.full_like(top, edge)])[None]
    k = np.concatenate([np.ones(len(wall) + len(arc)), top])[None]
    z = np.concatenate([wall, TIER - edge + edge * np.sin(arc), np.full_like(top, TIER)])[None]
    d = (R - inset) * k
    P = np.stack([np.cos(a)[:, None] * d, -np.sin(a)[:, None] * d, np.broadcast_to(z, d.shape)], -1)
    # длина вдоль стенки — по ней тянутся следы шпателя
    x, y = np.cos(a) * R[:, 0], np.sin(a) * R[:, 0]
    along = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])[:, None]
    n = normals(P)
    if (n[:, 100] * P[:, 100] * [1, 1, 0]).sum(-1).mean() < 0:
        n = -n
    n[:, -3:] = [0, 0, 1]
    return a, P, n, np.broadcast_to(along, d.shape), np.broadcast_to(z, d.shape), np.broadcast_to(k, d.shape)

def coat_relief(finish, P, along, z, k, r):
    """Рельеф покрытия (см)."""
    onwall = smooth(TIER - 0.2, TIER - 0.7, z)
    st = lambda fx, fz, q=0.0: np.stack([along * fx, z * fz + q, np.full_like(z, 3.7)], -1)
    if finish == "glaze":
        return 0.05 * noise(P * 0.22, 5)
    if finish == "texture":
        # мазки мастихином: волны вдоль стенки, на верхе — по спирали
        ang = np.arctan2(P[..., 1], P[..., 0])
        rad = np.hypot(P[..., 0], P[..., 1])
        warp = 0.9 * noise(st(0.22, 0.3), 21) + 0.35 * noise(st(0.6, 0.7), 22)
        f = np.where(k >= 1, z * 0.62 + warp, rad * 0.62 + ang / (2 * math.pi) + 0.5 * noise(P * 0.35, 23))
        t = f - np.floor(f)
        ridge = smooth(0, 0.72, t) * (1 - smooth(0.8, 1.0, t))
        amp = 0.24 + 0.14 * noise(P * 0.3, 24)
        streak = noise(np.stack([along * 0.35, f * 9, z * 0], -1), 25) * 0.022
        return ridge * amp + streak - 0.1
    # гладкий крем: еле заметные волны и следы шпателя
    d = 0.12 * noise(P * 0.24, 1) + 0.035 * noise(P * 0.8, 2)
    d = d + onwall * (0.034 * noise(st(0.09, 1.9), 3) + 0.013 * noise(st(0.16, 7), 4))
    return d + (1 - onwall) * 0.03 * noise(np.stack([np.hypot(P[..., 0], P[..., 1]) * 3, P[..., 0] * 0.15, P[..., 1] * 0.15], -1), 6)

def tier(shape, size, finish, cut):
    r = size / 2
    edge = {"glaze": 0.85, "texture": 0.45, "naked": 0.25}.get(finish, 0.38)
    a, P, n, along, z, k = shell_base(shape, r, cut, edge)
    if finish == "naked":
        sp, tone = crumb(P, 40)
        wob = 0.02 * noise(np.stack([along * 0.5, z * 0, z * 0], -1), 41)
        fill = np.where(k >= 1, layers(z / TIER, wob), 0) * smooth(TIER - 0.1, TIER - 0.4, z)
        cream = 0.62 * noise(np.stack([along * 0.09, z * 0.6, z * 0], -1), 42) + 0.4 * noise(np.stack([along * 0.2, z * 2.4, z * 0], -1), 43) + 0.25 * noise(np.stack([along * 0.6, z * 7, z * 0], -1), 44)
        c = 0.3 + 0.7 * smooth(-0.45, 0.5, cream + 0.02)
        c = np.where(k >= 1, np.maximum(c * 0.94, smooth(TIER - 0.75, TIER - 0.35, z)), 1.0)
        relief = coat_relief("smooth", P, along, z, k, r)
        disp = relief * 0.5 + c * 0.05 + (1 - c) * (1 - fill) * sp * 0.8
        alb = 1 * c + (1 - c) * np.where(fill > 0.5, 1, tone * 0.97)
        parts = [Part(P + n * disp[..., None], (1 - c) * (1 - fill), (1 - c) * fill, alb, 0.6, 0.25, wrap=not cut)]
    else:
        disp = coat_relief(finish, P, along, z, k, r)
        rough, spec = {"glaze": (0.07, 0.9), "texture": (0.42, 0.4)}.get(finish, (0.46, 0.35))
        parts = [Part(P + n * disp[..., None], rough=rough, spec=spec, wrap=not cut)]
    if cut:
        for col, ang, seed in ((-1, CUT[0], 60), (0, CUT[1], 70)):
            R = float(reach(shape, np.array([ang]), r)[0])
            u, v = np.meshgrid(np.linspace(0, 1, int(R * 26)), np.linspace(0, 1, 270), indexing="ij")
            x, h = u * R, v * TIER
            # скруглённый край
            ox, oz = x - (R - edge), h - (TIER - edge)
            q = np.hypot(ox, oz); out = (ox > 0) & (oz > 0) & (q > edge)
            x = np.where(out, R - edge + ox * edge / np.maximum(q, 1e-6), x); h = np.where(out, TIER - edge + oz * edge / np.maximum(q, 1e-6), h)
            # край среза тянется до настоящей поверхности крема
            wallpart = k[0] >= 1
            dw = np.interp(h, z[0][wallpart][:230], disp[col][wallpart][:230])
            dt = np.interp(x, (np.hypot(P[col, :, 0], P[col, :, 1]))[~wallpart][::-1], disp[col][~wallpart][::-1])
            near_w, near_t = smooth(R - 0.5, R, x), smooth(TIER - 0.5, TIER, h)
            x2, h2 = x + dw * near_w, h + dt * near_t
            base = np.stack([math.cos(ang) * x2, -math.sin(ang) * x2, h2], -1)
            thick = 0.12 if finish == "naked" else 0.42
            wav = 0.09 * noise(np.stack([x * 0.9, h * 0.9, h * 0 + ang], -1), seed)
            coat = np.maximum(smooth(R - thick - 0.05, R - thick + 0.05, x + wav), smooth(TIER - thick - 0.05, TIER - thick + 0.05, h + wav))
            wob = 0.011 * noise(np.stack([x * 0.45, h * 0, h * 0 + ang], -1), seed + 1) + 0.006 * noise(np.stack([x * 1.8, h * 1.8, h * 0], -1), seed + 2)
            fill = layers(h / TIER, wob) * (1 - coat)
            sp, tone = crumb(base, seed + 3)
            sponge = np.clip(1 - coat - fill, 0, 1)
            # корочка коржа чуть темнее
            near = np.min([np.abs(h / TIER + wob - b) for b in (0,) + BANDS], 0) * TIER
            tone = tone * (1 - 0.16 * np.exp(-((near / 0.13) ** 2)))
            soft = 0.05 + 0.03 * noise(base * 1.6, seed + 4)
            dep = sponge * sp + (1 - sponge) * soft - (0.15 if ang == CUT[1] else 0)
            side = np.array([-math.sin(ang), -math.cos(ang), 0]) * (1 if ang == CUT[0] else -1)
            parts.append(Part(base + side * dep[..., None], sponge, fill, sponge * tone + (1 - sponge), 0.62, 0.22 + 0.1 * fill))
    return parts

def drip(shape, size, cut):
    """Подтёки глазури. Сам ярус — «дырка»: закрывает, но не рисуется."""
    r, edge = size / 2, 0.38
    a, P, n, along, z, k = shell_base(shape, r, cut, edge)
    rs = np.random.RandomState(size + (7 if shape == "square" else 0))
    total = float(along[-1, 0])
    down = np.where(k >= 1, TIER - z, -(1 - k) * r)
    d = down - (0.75 + 0.25 * noise(np.stack([along * 0.5, z * 0, z * 0], -1), 81))
    count = int(total / 1.75)
    for i in range(count):
        x = (i + 0.5 + (rs.rand() - 0.5) * 0.55) * total / count
        w, L = 0.36 + 0.2 * rs.rand(), 1.2 + 4.3 * rs.rand() ** 1.5
        dx = np.abs(along - x)
        if not cut: dx = np.minimum(dx, total - dx)
        t = np.clip(down / L, 0, 1)
        ww = w * (1 - 0.18 * np.sin(t * math.pi)) * (1 + 0.14 * t**6)  # капля чуть толще внизу
        c = np.hypot(dx, np.maximum(down - L, 0)) - ww
        h = np.clip(0.5 + 0.5 * (d - c) / 0.4, 0, 1)
        d = d * (1 - h) + c * h - 0.4 * h * (1 - h)
    t = np.clip(-d / 0.42, 0, 1)
    thick = 0.3 * np.sqrt(1 - (1 - t) ** 2)
    disp = np.where(d < 0, thick, -0.2) + 0.015 * noise(P * 0.5, 82)
    Q = P + n * disp[..., None]
    if cut:  # закрываем торцы у выреза
        Q = np.concatenate([(P - n * 0.3)[:1], Q, (P - n * 0.3)[-1:]])
    body = [Part(p.P, holdout=True, wrap=p.wrap) for p in tier(shape, size, "smooth", cut)]
    return [Part(Q, rough=0.16, spec=0.6, wrap=not cut)] + body

# ---------- украшения ----------

def rot(P, rx=0.0, ry=0.0, rz=0.0, at=(0, 0, 0)):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return P @ (Z @ Y @ X).T + np.array(at)

def lathe(rad, z, n=160):
    a = np.linspace(0, 2 * math.pi, n)[:, None]
    rad, z = np.asarray(rad)[None], np.asarray(z)[None]
    return np.stack([np.cos(a) * rad, np.sin(a) * rad, np.broadcast_to(z, (n, z.shape[1]))], -1)

def ball(r, at=(0, 0, 0), sq=(1, 1, 1), n=64):
    t = np.linspace(-math.pi / 2, math.pi / 2, n)
    return lathe(r * np.cos(t), r * np.sin(t), n) * np.array(sq) + np.array(at)

def strawberry(v):
    t = np.linspace(0, 1, 140)
    rad = 1.3 * np.sin(math.pi * np.clip(t, 0, 1) ** 0.62) ** 0.72 * (1 - 0.12 * t)
    z = 3.0 * (1 - t)
    P = lathe(rad, 3.0 - z, 220)                      # носик внизу, хвостик вверху
    P[..., 2] = 3.0 * (1 - np.broadcast_to(t[None], P.shape[:2]))
    P = P * np.array([1, 0.94, 1]) + 0.0
    P[..., 0] *= 1 + 0.05 * math.sin(v * 3)
    N = normals(P)
    if (N[:, 60] * P[:, 60] * [1, 1, 0]).sum(-1).mean() < 0: N = -N
    parts, seeds, disp = [], [], 0.05 * noise(P * 0.8, 90 + v)
    rows = 9
    for j in range(rows):
        tj = 0.12 + 0.76 * j / (rows - 1)
        rr = float(np.interp(tj, t, rad)); cnt = max(4, int(rr * 9))
        for i in range(cnt):
            ang = (i + 0.5 * (j % 2)) / cnt * 2 * math.pi + v
            ia, it = int(ang % (2 * math.pi) / (2 * math.pi) * (P.shape[0] - 1)), int(tj * (len(t) - 1))
            p, nn = P[ia, it], N[ia, it]
            dd = np.linalg.norm((P - p) * [1, 1, 0.75], axis=-1)
            disp = disp - 0.07 * np.exp(-((dd / 0.1) ** 2))
            seeds.append((p, nn))
    parts.append(Part(P + N * disp[..., None], alb=1 + 0.25 * smooth(0.12, 0.0, np.broadcast_to(t[None], disp.shape)), rough=0.24, spec=0.55))
    for p, nn in seeds:
        parts.append(Part(ball(0.055, p - nn * 0.045, (0.8, 0.8, 1.5), 12), third=1, rough=0.35))
    for i in range(9):  # чашелистики
        s, q = np.meshgrid(np.linspace(0, 1, 26), np.linspace(-1, 1, 11), indexing="ij")
        L = 1.05 + 0.25 * math.sin(i * 5 + v)
        w = 0.3 * np.sin(math.pi * s**0.75) ** 0.8
        lift = 0.45 + 0.4 * math.sin(i * 2.4 + v)
        leaf = np.stack([s * L, q * w, 0.06 + lift * s**1.8 * 0.7 - 0.35 * s * (1 - s) + 0.13 * np.abs(q) * w * 3], -1)
        parts.append(Part(rot(leaf, rz=i / 9 * 2 * math.pi + v, at=(0, 0, 2.93)), second=1, alb=0.9 + 0.2 * (np.abs(q) < 0.12), rough=0.5, spec=0.3))
    tilt = [(0.5, 0.35, 0.3), (0.75, -0.45, 0), (0.25, 0.75, 1.0)][v]
    return [Part(rot(p.P, *tilt), p.second, p.third, p.alb, p.rough, p.spec) for p in parts]

def blueberry(at, rx, ry, s=1.0):
    t = np.linspace(-math.pi / 2, math.pi / 2, 90)
    P = lathe(0.75 * np.cos(t), 0.68 * np.sin(t), 120)
    a = np.arctan2(P[..., 1], P[..., 0]); q = np.hypot(P[..., 0], P[..., 1])
    top = P[..., 2] > 0
    star = 0.25 + 0.05 * np.cos(a * 5)
    P[..., 2] += top * (0.1 * np.exp(-(((q - star) / 0.06) ** 2)) - 0.26 * smooth(star, star - 0.09, q))
    bloom = 1 + 0.55 * np.clip(fbm(P * 1.6, 7), -0.4, 0.8) - 0.5 * (top & (q < 0.22))
    return Part(rot(P * s, rx, ry, 0, at), alb=bloom, rough=0.42, spec=0.35)

def blueberries(v):
    lay = [[(-0.75, 0, 0.7, 0.5, -0.4), (0.72, 0.1, 0.68, 0.9, 0.5), (0.05, -0.85, 0.66, 0.6, 0.1), (0, -0.15, 1.75, 0.5, 0.2)],
           [(-0.7, -0.2, 0.68, 0.9, -0.2), (0.7, -0.1, 0.7, 0.4, 0.6)]][v]
    return [blueberry((x, y, z), rx, ry, 0.95 + 0.07 * math.sin(i * 9)) for i, (x, y, z, rx, ry) in enumerate(lay)]

def raspberry(v):
    parts, rows = [], 8
    for j in range(rows):
        t = j / (rows - 1)
        rr = 0.95 * math.cos(t * 1.38) ** 0.75; z = 0.25 + 1.75 * t
        cnt = max(1, int(rr * 2 * math.pi / 0.42))
        for i in range(cnt):
            a = (i + 0.5 * (j % 2)) / cnt * 2 * math.pi
            k = 0.25 + 0.03 * math.sin(i * 7 + j * 3)
            parts.append(Part(rot(ball(k, (rr * math.cos(a), rr * math.sin(a), z), n=22), [0.25, 0.8][v], [-0.2, 0.5][v]), alb=0.95 + 0.12 * math.sin(i * 3.1 + j), rough=0.3, spec=0.5))
    parts.append(Part(rot(ball(0.8, (0, 0, 0.9), (1, 1, 1.2), 32), [0.25, 0.8][v], [-0.2, 0.5][v]), alb=0.7))
    return parts

def macaron(v):
    def half(sign):
        s = np.linspace(0, 1, 120)
        R = 2.15
        rad = np.where(s < 0.55, R * np.sin(s / 0.55 * math.pi / 2) ** 0.8, R)
        z = np.where(s < 0.55, 0.62 + 0.5 * np.cos(s / 0.55 * math.pi / 2), 0.62 - (s - 0.55) / 0.45 * 0.42)
        P = lathe(rad, z, 260)
        S = np.broadcast_to(s[None], P.shape[:2]); foot = smooth(0.66, 0.74, S)
        N = np.stack([P[..., 0] / R, P[..., 1] / R, P[..., 2] * 0], -1)
        ruff = 0.12 * fbm(P * np.array([2.6, 2.6, 5]), 11 + sign, 3) + 0.05
        P = P + N * (foot * ruff - 0.05 * np.exp(-(((S - 0.66) / 0.03) ** 2)))[..., None]
        P[..., 2] += (1 - foot) * 0.012 * noise(P * 2.2, 13)
        lid = P[:, -1:] * np.array([0.7, 0.7, 1])  # низ половинки, чтобы внутрь не было видно
        P = np.concatenate([P, lid], 1)
        S, foot = np.concatenate([S, S[:, -1:]], 1), np.concatenate([foot, foot[:, -1:]], 1)
        P[..., 2] *= sign
        return Part(P, alb=1 - 0.1 * foot + 0.05 * noise(P * 5, 14), rough=0.55, spec=0.25)
    t = np.linspace(-1, 1, 40)
    c = lathe(1.95 + 0.1 * np.sqrt(1 - t**2), t * 0.27, 200)
    c[..., :2] *= (1 + 0.02 * noise(c * 1.2, 15))[..., None]
    parts = [half(1), half(-1), Part(c, second=1, rough=0.45, spec=0.3)]
    rx, ry, up = [(0.12, -0.1, 1.15), (0.95, 0.35, 1.9), (0.2, 0.75, 1.9)][v]
    return [Part(rot(p.P, rx, ry, v * 1.3, (0, 0, up)), p.second, p.third, p.alb, p.rough, p.spec) for p in parts]

def sweep(path, size, lobes=7, deep=0.42, twist=0.0):
    """Крем из звёздчатой насадки вдоль пути."""
    path = np.asarray(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    side = np.cross(T, [0, 0, 1.0]); side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
    up = np.cross(side, T)
    q = np.linspace(0, 2 * math.pi, 130)[None]; s = np.linspace(0, 1, len(path))[:, None]
    rad = np.asarray(size)[:, None] * (1 - deep * (0.5 + 0.5 * np.cos(lobes * (q + twist * s))) ** 1.1)
    return path[:, None] + side[:, None] * (np.cos(q) * rad)[..., None] + up[:, None] * (np.sin(q) * rad)[..., None]

def rosette(v):
    t = np.linspace(0, 1, 420)
    ang = t * 2.55 * 2 * math.pi + v * 2.1
    R = 0.12 + 1.5 * np.clip(t, 0, 1) ** 0.85
    path = np.stack([R * np.cos(ang), R * np.sin(ang), 1.45 - 0.85 * t], -1)
    size = 0.66 * smooth(0, 0.06, t) ** 0.5 * (1 - 0.92 * smooth(0.86, 1, t)) + 0.02
    P = sweep(path, size, twist=5.0)
    P = P + 0.02 * noise(P * 2, 30 + v)[..., None]
    P[..., 2] = np.maximum(P[..., 2], 0)
    return [Part(rot(P, 0.28, [0.1, -0.12, 0][v], 0), rough=0.42, spec=0.35), Part(ball(1.3, (0, 0, 0.5), (1, 1, 0.5), 40))]

def meringue(v):
    s = np.linspace(0, 1, 260)
    rad = 1.75 * (1 - s) ** 0.72 * (1 + 0.1 * np.sin(s * 3.2 * 2 * math.pi + 1)) * smooth(-0.04, 0.05, s)
    a = np.linspace(0, 2 * math.pi, 320)[:, None]
    lob = 1 - 0.2 * (0.5 + 0.5 * np.cos(9 * a + s * 4.2 + v)) ** 1.4
    rr = rad[None] * lob
    z = np.broadcast_to(3.3 * s[None] ** 0.92, rr.shape)
    bend = 0.45 * s[None] ** 5
    P = np.stack([rr * np.cos(a) + bend * math.cos(v * 2), rr * np.sin(a), z], -1)
    return [Part(P + 0.02 * noise(P * 1.5, 50 + v)[..., None], alb=1 - 0.05 * s[None] ** 6, rough=0.6, spec=0.2)]

def chocolate(v):
    rs = np.random.RandomState(60 + v)
    w, h = 1.15 + 0.5 * rs.rand(), 3.3 + 1.1 * rs.rand()
    u, q = np.meshgrid(np.linspace(-1, 1, 70), np.linspace(0, 1, 90), indexing="ij")
    left = -w + 0.7 * q * rs.rand(); right = w - 0.8 * q * rs.rand()
    x = left + (right - left) * (u + 1) / 2
    z = q * h * (1 - (0.2 + 0.25 * rs.rand()) * (u + 1) / 2 * (1 if v % 2 else -1) - 0.12)
    y = 0.16 * x**2 + 0.05 * noise(np.stack([x, z, z * 0], -1), 61 + v)
    face = np.stack([x, y, z], -1)
    rough = 0.3
    back = face + np.array([0, 0.22, 0])
    rim = lambda i: np.stack([face[i], back[i]], 1) if not isinstance(i, tuple) else np.stack([face[:, i[1]], back[:, i[1]]], 1)
    parts = [Part(face, rough=rough, spec=0.45), Part(back, rough=rough)] + [Part(rim(i), alb=1.25, rough=0.5) for i in (0, -1, (0, 0), (0, -1))]
    return [Part(rot(p.P, -0.12, [0.16, -0.2, 0.05][v], [0.35, -0.4, 0.1][v]), alb=p.alb, rough=p.rough, spec=p.spec) for p in parts]

def candle(v):
    a = np.linspace(0, 2 * math.pi, 140)[:, None]; z = np.linspace(0, 6, 420)[None]
    ph = a + z * 2.6
    rad = 0.27 + 0.022 * np.cos(2 * ph)
    rad = rad * smooth(6.0, 5.85, z)
    P = np.stack([np.cos(a) * rad, np.sin(a) * rad, np.broadcast_to(z, rad.shape)], -1)
    wick = lathe(np.full(10, 0.045), np.linspace(5.9, 6.5, 10), 16)
    return [Part(P, second=smooth(-0.1, 0.1, np.cos(ph)), rough=0.35, spec=0.45), Part(wick, third=1, alb=0.3)]

def plate():
    r = np.concatenate([np.linspace(0, 9.2, 60), np.linspace(9.25, 10, 40), np.linspace(10, 9.9, 12)[1:], np.linspace(9.9, 6.5, 30)[1:]])
    z = np.concatenate([np.full(60, 0.0), 0.28 * smooth(9.2, 10, np.linspace(9.25, 10, 40)), np.linspace(0.28, 0.12, 12)[1:], np.linspace(0.12, -0.7, 30)[1:]])
    gold = smooth(9.72, 9.76, r) * (np.arange(len(r)) < 112)
    return [Part(lathe(r, z, 400), second=gold[None], rough=0.12, spec=0.5)]

# имя → (сетки, пикселей на см)
SPRITES = {}
for sh in ("round", "square"):
    for sz in SIZES:
        for c in (True, False):
            tail = f"{sh}-{sz}" + ("-cut" if c else "")
            for fi in FINISHES:
                SPRITES[f"tier-{tail}-{fi}"] = ((lambda sh=sh, sz=sz, fi=fi, c=c: tier(sh, sz, fi, c)), 32 if sz < 30 else 22)
            SPRITES[f"drip-{tail}"] = ((lambda sh=sh, sz=sz, c=c: drip(sh, sz, c)), 32 if sz < 30 else 22)
for name, fn, n, ppc in (("strawberry", strawberry, 3, 52), ("blueberry", blueberries, 2, 52), ("raspberry", raspberry, 2, 52), ("macaron", macaron, 3, 40),
                         ("rosette", rosette, 3, 44), ("meringue", meringue, 2, 44), ("chocolate", chocolate, 3, 40), ("candle", candle, 1, 40)):
    for i in range(n):
        SPRITES[f"{name}-{i}"] = ((lambda fn=fn, i=i: fn(i)), ppc)
SPRITES["pearl-0"] = (lambda: [Part(ball(0.55, (0, 0, 0.5)), rough=0.14, spec=0.6)], 60)
SPRITES["plate"] = (plate, 40)

# ---------- рендер ----------

def scene():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.render.film_transparent = True
    s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", "4"))
    s.render.image_settings.file_format = "OPEN_EXR"
    s.render.image_settings.color_depth = "32"
    s.view_settings.view_transform = "Raw"
    c = s.cycles
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.04
    c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.caustics_reflective = False
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes["Background"]
    # студия: сверху светлее, снизу темнее
    g = nt.nodes.new("ShaderNodeTexGradient"); m = nt.nodes.new("ShaderNodeMapping"); t = nt.nodes.new("ShaderNodeTexCoord")
    m.inputs["Rotation"].default_value = (0, math.pi / 2, 0); m.inputs["Location"].default_value = (0.5, 0, 0); m.inputs["Scale"].default_value = (0.5, 0.5, 0.5)
    nt.links.new(t.outputs["Generated"], m.inputs["Vector"]); nt.links.new(m.outputs["Vector"], g.inputs["Vector"]); nt.links.new(g.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.42
    def lamp(name, at, size, power):
        from mathutils import Vector
        l = bpy.data.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = power
        o = bpy.data.objects.new(name, l); o.location = at
        o.rotation_euler = (Vector((0, 0, 5)) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    lamp("key", (-38, -36, 44), (22, 30), 21000)
    lamp("front", (24, -60, 18), (40, 30), 3800)
    lamp("rim", (30, 40, 34), (20, 20), 9000)
    return s

def material(kind):
    import bpy
    m = bpy.data.materials.new(kind); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    def attr(n):
        a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = n; return a
    if kind == "holdout":
        nt.links.new(nt.nodes.new("ShaderNodeHoldout").outputs[0], out.inputs[0]); return m
    if kind == "mask":
        e = nt.nodes.new("ShaderNodeEmission"); nt.links.new(attr("mix").outputs["Color"], e.inputs["Color"]); nt.links.new(e.outputs[0], out.inputs[0]); return m
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); nt.links.new(b.outputs[0], out.inputs[0])
    if kind == "shade":
        b.inputs["Specular IOR Level"].default_value = 0; b.inputs["Roughness"].default_value = 1
        nt.links.new(attr("tone").outputs["Color"], b.inputs["Base Color"])
        b.inputs["Subsurface Weight"].default_value = 0.35; b.inputs["Subsurface Radius"].default_value = (1, 1, 1); b.inputs["Subsurface Scale"].default_value = 0.1
    else:
        sep = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(attr("surf").outputs["Color"], sep.inputs[0])
        b.inputs["Base Color"].default_value = (0, 0, 0, 1)
        nt.links.new(sep.outputs[0], b.inputs["Roughness"]); nt.links.new(sep.outputs[1], b.inputs["Specular IOR Level"])
    return m

def add(s, part):
    import bpy
    P = part.P; m, n = P.shape[:2]
    idx = np.arange(m * n).reshape(m, n)
    i = np.arange(m if part.wrap else m - 1)
    A, B = idx[i], idx[(i + 1) % m]
    if part.wrap:  # первый и последний столбец — одно место, усредняем рельеф
        P = P.copy(); P[0] = P[-1] = (P[0] + P[-1]) / 2
    f = np.stack([A[:, :-1], B[:, :-1], B[:, 1:], A[:, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("m")
    me.vertices.add(m * n); me.vertices.foreach_set("co", P.astype("f4").ravel())
    me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.astype("i4").ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4, dtype="i4"))
    me.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    def attr(name, r, g, b):
        at = me.attributes.new(name, "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.stack([r, g, b, np.ones_like(r)], -1).astype("f4").ravel())
    tone = 0.8 * part.alb
    attr("tone", tone, tone, tone)
    attr("surf", part.rough, part.spec, part.rough * 0)
    attr("mix", 1 - part.second - part.third, part.second, part.third)
    me.update(); me.validate()
    o = bpy.data.objects.new("o", me); s.collection.objects.link(o)
    return o

def shape_of(name):
    """Сетки детали и её кадр: края в сантиметрах и размер в пикселях."""
    build, ppc = SPRITES[name]
    parts = build()
    if not name.startswith(("tier", "drip", "plate")):  # украшение лежит на столе, а не в нём
        low = min(p.P[..., 2].min() for p in parts)
        for p in parts: p.P = p.P - np.array([0, 0, low])
    V = np.concatenate([p.P.reshape(-1, 3) for p in parts if not p.holdout])
    sx, sy = V[:, 0], V[:, 2] * COS + V[:, 1] * TILT     # sy — вверх по экрану
    pad = 0.15
    x0, x1, y0, y1 = sx.min() - pad, sx.max() + pad, sy.min() - pad, sy.max() + pad
    w, h = math.ceil((x1 - x0) * ppc / 2) * 2, math.ceil((y1 - y0) * ppc / 2) * 2
    return parts, ppc, x0, y0, w, h

def frame(name):
    """Кадр для cake-sprites.json: размер, точка опоры, пикселей на сантиметр."""
    _, ppc, x0, y0, w, h = shape_of(name)
    return {"w": w, "h": h, "x": round(float(-x0 * ppc), 1), "y": round(float(h + y0 * ppc), 1), "k": ppc}

def render(name):
    import bpy, OpenEXR
    from PIL import Image
    parts, ppc, x0, y0, w, h = shape_of(name)
    s = scene()
    objs = [(add(s, p), p) for p in parts]
    if name != "plate":  # невидимый стол: отсвет и тень у основания
        lift = 0.0
        pl = Part(np.array([[[-80, -80, lift], [-80, 80, lift]], [[80, -80, lift], [80, 80, lift]]]), alb=0.8)
        floor = add(s, pl); floor.visible_camera = False
        floor.data.materials.append(material("shade"))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = max(w, h) / ppc; cam.clip_end = 500
    co = bpy.data.objects.new("c", cam); s.collection.objects.link(co); s.camera = co
    mx, my = x0 + w / ppc / 2, y0 + h / ppc / 2
    up, back = np.array([0, TILT, COS]), np.array([0, -COS, TILT])
    co.location = tuple(np.array([mx, 0, 0]) + up * my + back * 120)
    co.rotation_euler = (math.pi / 2 - math.asin(TILT), 0, 0)
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    res = {}
    mats = {k: material(k) for k in ("shade", "gloss", "mask", "holdout")}
    for kind, spp in (("shade", SPP), ("gloss", SPP), ("mask", 24)):
        for o, p in objs:
            o.data.materials.clear(); o.data.materials.append(mats["holdout" if p.holdout else kind])
        s.cycles.samples = spp
        s.cycles.use_denoising = kind != "mask"; s.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        path = os.path.join(tempfile.gettempdir(), f"sprite-{os.getpid()}-{kind}.exr")
        s.render.filepath = path
        bpy.ops.render.render(write_still=True)
        ch = OpenEXR.File(path).channels()
        res[kind] = np.asarray((ch.get("RGBA") or ch["RGB"]).pixels); os.remove(path)
    al = np.clip(res["mask"][..., 3], 0, 1); un = 1 / np.maximum(al, 1e-3)
    g = lambda k, c=1: res[k][..., c] * un
    solid = al > 0.02
    shade = np.sqrt(np.clip(g("shade") / 0.8 / SHADE_MAX, 0, 1)); gloss = np.sqrt(np.clip(g("gloss") / SPEC_MAX, 0, 1))
    bands = [np.where(solid, shade, 0.5), np.where(solid, gloss, 0), g("mask", 1) * solid, g("mask", 2) * solid, al]
    img = (np.clip(np.concatenate(bands), 0, 1) * 255 + 0.5).astype("u1")
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, "L").convert("RGB").save(OUT / f"{name}.webp", quality=84, method=6)
    lum = g("shade")[al > 0.9] / 0.8
    print(name, w, h, "свет", np.percentile(lum, [5, 50, 95, 99.5]).round(2), flush=True)

def main():
    want = [a for a in sys.argv[1:] if not a.startswith("--")]
    names = [n for n in SPRITES if not want or any(n.startswith(w) for w in want)]
    names.sort(key=lambda n: "cut" not in n)  # сначала то, что видно чаще
    workers = int(os.environ.get("WORKERS", "1"))
    if "--part" in sys.argv:
        names = [n for n in os.environ["PART"].split(",")]
        for n in names: render(n)
        return
    procs = [subprocess.Popen([sys.executable, __file__, "--part"], text=True, stdout=subprocess.PIPE,
                              env={**os.environ, "PART": ",".join(names[i::workers]), "THREADS": str(max(1, (os.cpu_count() or 4) // workers))})
             for i in range(min(workers, len(names)))]
    for p in procs:
        for line in p.stdout:
            if line.startswith(tuple(names)): print(line, end="", flush=True)
        p.wait()
    meta = json.loads(META.read_text()) if META.exists() else {}
    meta.update({n: frame(n) for n in names})
    META.write_text(json.dumps({n: meta[n] for n in sorted(meta) if n in SPRITES}, indent=1) + "\n")

if __name__ == "__main__":
    main()
