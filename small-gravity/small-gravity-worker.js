// Small gravity 1.0.0. Grows planets in the background. Keep it next to small-gravity.js. Generated: see SKILL.md and references/api.md, not this file.

// src/core/random.js
function hashOf(value) {
  const text = String(value);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}
function mix2(a, b) {
  let h = (a ^ Math.imul(b | 0, 2654435761)) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 739982445);
  h ^= h >>> 12;
  h = Math.imul(h, 695872825);
  h ^= h >>> 15;
  return h >>> 0;
}
function randomFrom(seed2) {
  let a = hashOf(seed2) || 1;
  const next = () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  next.range = (low, high) => low + (high - low) * next();
  next.int = (count) => Math.floor(next() * count);
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  next.bell = () => (next() + next() + next()) / 1.5 - 1;
  next.sphere = (out = [0, 0, 0]) => {
    const y = next() * 2 - 1, a2 = next() * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
    out[0] = Math.cos(a2) * r;
    out[1] = y;
    out[2] = Math.sin(a2) * r;
    return out;
  };
  next.shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      const keep = list[i];
      list[i] = list[j];
      list[j] = keep;
    }
    return list;
  };
  return next;
}
var clamp = (x, low = 0, high = 1) => x < low ? low : x > high ? high : x;
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (low, high, x) => {
  const t = clamp((x - low) / (high - low));
  return t * t * (3 - 2 * t);
};
function standing(ux, uy, uz, spin = 0) {
  let x, y, z, w;
  if (uy < -0.99999) {
    x = 1;
    y = 0;
    z = 0;
    w = 0;
  } else {
    const s = Math.sqrt((1 + uy) * 2);
    x = uz / s;
    y = 0;
    z = -ux / s;
    w = s / 2;
  }
  const a = Math.sin(spin / 2), b = Math.cos(spin / 2);
  return [x * b - z * a, y * b + w * a, z * b + x * a, w * b - y * a];
}
var hypot3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function heading(forward, up) {
  const cross5 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit7 = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const x = unit7(cross5(up, forward)), z = unit7(cross5(x, up)), y = up, t = x[0] + y[1] + z[2];
  if (t > 0) {
    const s3 = Math.sqrt(t + 1) * 2;
    return [(y[2] - z[1]) / s3, (z[0] - x[2]) / s3, (x[1] - y[0]) / s3, s3 / 4];
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s3 = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    return [s3 / 4, (y[0] + x[1]) / s3, (z[0] + x[2]) / s3, (y[2] - z[1]) / s3];
  }
  if (y[1] > z[2]) {
    const s3 = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    return [(y[0] + x[1]) / s3, s3 / 4, (z[1] + y[2]) / s3, (z[0] - x[2]) / s3];
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}

// src/core/noise.js
var GX = new Float64Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, -1, 0, 0]);
var GY = new Float64Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, 1, -1, -1]);
var GZ = new Float64Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 0, 1, -1]);
var Noise = class {
  constructor(seed2) {
    const random = randomFrom(`noise ${seed2}`);
    const order = new Uint8Array(256);
    for (let i = 0; i < 256; i++) order[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      const keep = order[i];
      order[i] = order[j];
      order[j] = keep;
    }
    this.p = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.p[i] = order[i & 255];
    this.f1 = 0;
    this.f2 = 0;
    this.id = 0;
    this.cx = 0;
    this.cy = 0;
    this.cz = 0;
  }
  /** Simplex noise, about -1..1. */
  at(x, y, z) {
    const p = this.p;
    const s = (x + y + z) / 3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
    const t = (i + j + k) / 6;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 1;
        k2 = 0;
      } else if (x0 >= z0) {
        i1 = 1;
        j1 = 0;
        k1 = 0;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      } else {
        i1 = 0;
        j1 = 0;
        k1 = 1;
        i2 = 1;
        j2 = 0;
        k2 = 1;
      }
    } else if (y0 < z0) {
      i1 = 0;
      j1 = 0;
      k1 = 1;
      i2 = 0;
      j2 = 1;
      k2 = 1;
    } else if (x0 < z0) {
      i1 = 0;
      j1 = 1;
      k1 = 0;
      i2 = 0;
      j2 = 1;
      k2 = 1;
    } else {
      i1 = 0;
      j1 = 1;
      k1 = 0;
      i2 = 1;
      j2 = 1;
      k2 = 0;
    }
    const x1 = x0 - i1 + 1 / 6, y1 = y0 - j1 + 1 / 6, z1 = z0 - k1 + 1 / 6;
    const x2 = x0 - i2 + 1 / 3, y2 = y0 - j2 + 1 / 3, z2 = z0 - k2 + 1 / 3;
    const x3 = x0 - 0.5, y3 = y0 - 0.5, z3 = z0 - 0.5;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = 0, a, g;
    a = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
    if (a > 0) {
      g = p[ii + p[jj + p[kk]]] & 15;
      a *= a;
      n += a * a * (GX[g] * x0 + GY[g] * y0 + GZ[g] * z0);
    }
    a = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
    if (a > 0) {
      g = p[ii + i1 + p[jj + j1 + p[kk + k1]]] & 15;
      a *= a;
      n += a * a * (GX[g] * x1 + GY[g] * y1 + GZ[g] * z1);
    }
    a = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
    if (a > 0) {
      g = p[ii + i2 + p[jj + j2 + p[kk + k2]]] & 15;
      a *= a;
      n += a * a * (GX[g] * x2 + GY[g] * y2 + GZ[g] * z2);
    }
    a = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
    if (a > 0) {
      g = p[ii + 1 + p[jj + 1 + p[kk + 1]]] & 15;
      a *= a;
      n += a * a * (GX[g] * x3 + GY[g] * y3 + GZ[g] * z3);
    }
    return 32 * n;
  }
  /** Several sizes of noise added up, about -1..1. */
  layers(x, y, z, count, gain = 0.5, lacunarity = 2.03) {
    let sum = 0, size = 1, total = 0;
    for (let o = 0; o < count; o++) {
      sum += size * this.at(x, y, z);
      total += size;
      size *= gain;
      x = x * lacunarity + 17.13;
      y = y * lacunarity - 9.41;
      z = z * lacunarity + 4.77;
    }
    return sum / total;
  }
  /** Sharp crests, 0..1. */
  ridges(x, y, z, count, gain = 0.5) {
    let sum = 0, size = 1, total = 0, carry = 1;
    for (let o = 0; o < count; o++) {
      let r = 1 - Math.abs(this.at(x, y, z));
      r *= r;
      sum += size * r * carry;
      total += size;
      carry = Math.min(1, r * 1.6);
      size *= gain;
      x = x * 2.07 + 11.3;
      y = y * 2.07 + 5.9;
      z = z * 2.07 - 7.7;
    }
    return sum / total;
  }
  /**
   * Cells around scattered points. Sets f1 and f2 (distance to the nearest and second nearest point),
   * id (a number 0..1 that belongs to the cell) and cx, cy, cz (the nearest point). Returns f1.
   */
  cells(x, y, z, jitter = 0.9) {
    const p = this.p;
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    let f12 = 9, f22 = 9, id = 0, cx = 0, cy = 0, cz = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = xi + dx, Y = yi + dy, Z = zi + dz;
      const h = p[(X & 255) + p[(Y & 255) + p[Z & 255]]];
      const h2 = p[h + 1], h3 = p[h2 + 7];
      const px = X + 0.5 + (h / 255 - 0.5) * jitter;
      const py = Y + 0.5 + (h2 / 255 - 0.5) * jitter;
      const pz = Z + 0.5 + (h3 / 255 - 0.5) * jitter;
      const ddx = px - x, ddy = py - y, ddz = pz - z;
      const d = ddx * ddx + ddy * ddy + ddz * ddz;
      if (d < f12) {
        f22 = f12;
        f12 = d;
        id = p[h3 + 31] / 255;
        cx = px;
        cy = py;
        cz = pz;
      } else if (d < f22) f22 = d;
    }
    this.f1 = Math.sqrt(f12);
    this.f2 = Math.sqrt(f22);
    this.id = id;
    this.cx = cx;
    this.cy = cy;
    this.cz = cz;
    return this.f1;
  }
};

// src/core/forms.js
var { abs, max, min, sqrt, sign, sin, cos, atan2, asin, round, floor, exp, log, PI } = Math;
var hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z);
var join = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
var cutBy = (a, b, k) => -join(-a, -b, k);
function limb(q, y, r1, r2, h) {
  const lean = (r1 - r2) / h, t = clamp((y - q * lean / sqrt(1 - lean * lean)) / h);
  return hypot(q, y - t * h) - (r1 + (r2 - r1) * t);
}
function bone(from, to2, r1, r2, flat2 = 1) {
  const d = [to2[0] - from[0], (to2[1] - from[1]) / flat2, to2[2] - from[2]], h = hypot(...d), [dx, dy, dz] = d.map((v) => v / h), k = flat2 < 1 ? 0.5 + 0.5 * flat2 : 1;
  return (x, y, z) => {
    const u = x - from[0], v = (y - from[1]) / flat2, w = z - from[2], along7 = u * dx + v * dy + w * dz;
    return limb(sqrt(max(0, u * u + v * v + w * w - along7 * along7)), along7, r1, r2, h) * k;
  };
}
var egg = (x, y, z, a, b, c, low = b) => {
  const h = y < 0 ? low : b, k0 = hypot(x / a, y / h, z / c), k1 = hypot(x / (a * a), y / (h * h), z / (c * c));
  return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -min(a, h, c);
};
function paddle(mid, along7, flat2, long, wide2, thin) {
  const unit7 = (v) => {
    const l = hypot(...v);
    return v.map((c2) => c2 / l);
  }, a = unit7(along7), k = flat2[0] * a[0] + flat2[1] * a[1] + flat2[2] * a[2], n = unit7(flat2.map((v, i) => v - a[i] * k)), c = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
  return (x, y, z) => {
    x -= mid[0];
    y -= mid[1];
    z -= mid[2];
    return egg(x * a[0] + y * a[1] + z * a[2], x * n[0] + y * n[1] + z * n[2], x * c[0] + y * c[1] + z * c[2], long, thin, wide2);
  };
}
function turned(points, n = 110) {
  let G = null, w = 0, h = 0, q0 = 0, y0 = 0, step = 0;
  const build2 = () => {
    const l = [];
    for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 8; k++) {
      const [a, b, c, d] = [max(0, i - 1), i, i + 1, min(points.length - 1, i + 2)].map((j) => points[j]), t = k / 8;
      l.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
    }
    l.push(points[points.length - 1]);
    const far3 = max(...l.map((v) => v[0])) + 0.7, top = max(...l.map((v) => v[1])) + 0.7, bottom = min(...l.map((v) => v[1])) - 0.7;
    step = (top - bottom) / n;
    q0 = -2 * step;
    y0 = bottom;
    w = Math.ceil((far3 - q0) / step) + 2;
    h = n + 3;
    G = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = abs(q0 + i * step), y = y0 + j * step;
      let best = 1e9, inside = false;
      for (let k = 1; k < l.length; k++) {
        const [ax, ay] = l[k - 1], [bx, by] = l[k], ex = bx - ax, ey = by - ay, t = clamp(((q - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1e-9)), dx = ax + ex * t - q, dy = ay + ey * t - y;
        best = min(best, dx * dx + dy * dy);
        if (ay > y !== by > y && q < ax + (y - ay) / (by - ay) * ex) inside = !inside;
      }
      G[j * w + i] = inside ? -sqrt(best) : sqrt(best);
    }
  };
  return (q, y) => {
    if (!G) build2();
    const cq = min(q, q0 + (w - 3) * step), cy = clamp(y, y0 + step, y0 + (h - 3) * step), u = (cq - q0) / step, v = (cy - y0) / step, i = round(u), j = round(v), s = u - i, t = v - j;
    const a = 0.5 * (0.5 - s) ** 2, b = 0.75 - s * s, c = 0.5 * (0.5 + s) ** 2, o = j * w + i, row = (k) => a * G[k - 1] + b * G[k] + c * G[k + 1];
    return 0.5 * (0.5 - t) ** 2 * row(o - w) + (0.75 - t * t) * row(o) + 0.5 * (0.5 + t) ** 2 * row(o + w) + hypot(q - cq, y - cy);
  };
}
function between(x, y, z, faces, k) {
  let top = -1e9;
  for (const f of faces) top = max(top, f[0] * x + f[1] * y + f[2] * z - f[3]);
  let sum = 0;
  for (const f of faces) sum += exp((f[0] * x + f[1] * y + f[2] * z - f[3] - top) / k);
  return top + k * log(sum);
}
var slab = (flat2, high, r) => min(max(flat2, high), 0) + hypot(max(flat2, 0), max(high, 0)) - r;
function tube(line3, r, parts2 = 160, roll = false) {
  const P = new Float64Array(parts2 * 3), p = [0, 0, 0], d = [0, 0, 0], e = [0, 0, 0], long = [0];
  let far3 = 0;
  for (let i = 0; i <= parts2; i++) {
    line3(i / parts2 * 2 * PI, p, d, e);
    if (i) {
      const o = (i - 1) * 3;
      long.push(long[i - 1] + hypot(p[0] - P[o], p[1] - P[o + 1], p[2] - P[o + 2]));
    }
    if (i < parts2) P.set(p, i * 3);
    far3 = max(far3, hypot(...p));
  }
  const cross5 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const along7 = (a) => {
    line3(a, p, d, e);
    const l = hypot(...d);
    return d.map((v) => v / l);
  }, across2 = (T, v) => {
    const k = dot2(T, v), n = v.map((x, i) => x - T[i] * k), l = hypot(...n) || 1;
    return n.map((x) => x / l);
  };
  let N = null, over = 0;
  if (roll) {
    N = [across2(along7(0), [0, 1, 0])];
    for (let i = 1; i <= parts2; i++) N.push(across2(along7(i / parts2 * 2 * PI), N[i - 1]));
    over = atan2(dot2(cross5(N[parts2], N[0]), along7(0)), dot2(N[parts2], N[0]));
  }
  const total = long[parts2];
  return {
    r,
    length: total,
    reach: far3 + r,
    sdf(x, y, z) {
      let best = 1e9, at2 = 0;
      for (let i = 0; i < parts2; i++) {
        const o = i * 3, u = P[o] - x, v = P[o + 1] - y, w = P[o + 2] - z, q = u * u + v * v + w * w;
        if (q < best) {
          best = q;
          at2 = i;
        }
      }
      let a = at2 / parts2 * 2 * PI;
      for (let k = 0; k < 2; k++) {
        line3(a, p, d, e);
        const u = p[0] - x, v = p[1] - y, w = p[2] - z, down = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + u * e[0] + v * e[1] + w * e[2];
        a -= clamp((u * d[0] + v * d[1] + w * d[2]) / max(down, 0.2 * (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])), -0.06, 0.06);
      }
      line3(a, p, d, e);
      return hypot(p[0] - x, p[1] - y, p[2] - z) - r;
    },
    /** t from 0 to 1 at even speed: the middle, the direction away from the axis and the one across. */
    at(t) {
      const want = t * total;
      let i = 0;
      while (i < parts2 - 1 && long[i + 1] < want) i++;
      const T = along7((i + (want - long[i]) / (long[i + 1] - long[i])) / parts2 * 2 * PI), m = [...p];
      let n;
      if (roll) {
        const a = over * t, c = cos(a), s = sin(a), q = across2(T, N[i]), w = cross5(T, q);
        n = q.map((v, k) => v * c + w[k] * s);
      } else {
        const o = hypot(p[0], p[2]) || 1;
        n = across2(T, [p[0] / o, 0, p[2] / o]);
      }
      return { p: m, n, b: cross5(T, n) };
    }
  };
}
function hoop(R, r, reach2, section, edge) {
  return {
    r,
    length: 2 * PI * R,
    reach: reach2,
    sdf: (x, y, z) => section(atan2(z, x), hypot(x, z) - R, y),
    at(t) {
      const a = t * 2 * PI, c = cos(a), s = sin(a);
      return { p: [c * R, 0, s * R], n: [c, 0, s], b: [0, 1, 0] };
    },
    around: (t, k) => edge(t * 2 * PI, k)
  };
}
var beadAt = (a) => 0.185 + 0.215 * (0.5 + 0.5 * cos(6 * a)) ** 0.75;
var beads = hoop(1.06, 0.31, 1.5, (a, u, v) => (hypot(u, v) - beadAt(a)) * 0.82, (a, k) => {
  const w = k * 2 * PI, r = beadAt(a);
  return [cos(w) * r, sin(w) * r];
});
var BAND = { wide: 0.4, thick: 0.045, r: 0.095 };
var ribbon = hoop(1.08, 0.34, 1.62, (a, u, v) => {
  const c = cos(a), s = sin(a), p = u * c + v * s, q = v * c - u * s;
  return slab(abs(p) - BAND.wide, abs(q) - BAND.thick, BAND.r) * 0.82;
}, (a, k) => {
  const { wide: A, thick: B, r } = BAND, side = 2 * A, end = PI * (B + r), all = 2 * (side + end);
  let l = (k + 0.5) % 1 * all, p, q;
  const half = floor(l / (side + end));
  l -= half * (side + end);
  if (l < side) {
    p = A - l;
    q = B + r;
  } else {
    const w = PI / 2 + (l - side) / end * PI;
    p = -A + cos(w) * r;
    q = sin(w) * (B + r);
  }
  if (half) {
    p = -p;
    q = -q;
  }
  const c = cos(a), s = sin(a);
  return [p * c - q * s, p * s + q * c];
});
var loop = tube((a, p, d, e) => {
  const s = sin(a), c = cos(a), s22 = sin(2 * a), c2 = cos(2 * a);
  p[0] = 1.32 * s;
  p[1] = 0.47 * c;
  p[2] = 0.7 * s22;
  d[0] = 1.32 * c;
  d[1] = -0.47 * s;
  d[2] = 1.4 * c2;
  e[0] = -1.32 * s;
  e[1] = -0.47 * c;
  e[2] = -2.8 * s22;
}, 0.29, 200, true);
var spring = tube((a, p, d, e) => {
  const n = 5, k = 0.42, c = cos(a), s = sin(a), C = cos(n * a), S = sin(n * a), q = 1.02 + k * C, q1 = -k * n * S, q2 = -k * n * n * C;
  p[0] = q * c;
  p[1] = k * S;
  p[2] = q * s;
  d[0] = q1 * c - q * s;
  d[1] = k * n * C;
  d[2] = q1 * s + q * c;
  e[0] = q2 * c - 2 * q1 * s - q * c;
  e[1] = -k * n * n * S;
  e[2] = q2 * s + 2 * q1 * c - q * s;
}, 0.205, 240, true);
function boxEdge(w, h, r, t) {
  const a = 2 * h, b = 2 * w, c = PI / 2 * r, side = [a, c, b, c, a, c, b, c];
  let l = (t % 1 + 1) % 1 * (2 * (a + b) + 4 * c) + h, i = 0;
  while (l > side[i % 8]) l -= side[i++ % 8];
  i %= 8;
  const f = l / side[i], turn = floor(i / 2) * PI / 2, [x, y] = i % 2 ? [(i % 4 === 1 ? w : h) + r * cos(f * PI / 2), (i % 4 === 1 ? h : w) + r * sin(f * PI / 2)] : i % 4 === 0 ? [w + r, (2 * f - 1) * h] : [h + r, (2 * f - 1) * w];
  return [x * cos(turn) - y * sin(turn), x * sin(turn) + y * cos(turn)].map((v) => abs(v) < 1e-9 ? 0 : v);
}
var COG = { teeth: 9, deep: 0.13, wide: 0.24, high: 0.2, r: 0.1 };
var toothAt = (a) => {
  const t = clamp(0.5 + 1.5 * cos(COG.teeth * a));
  return COG.deep * t * t * (3 - 2 * t);
};
var cog = hoop(0.98, 0.33, 1.55, (a, u, v) => {
  const t = toothAt(a);
  return slab(abs(u - t) - COG.wide - t, abs(v) - COG.high, COG.r) * 0.8;
}, (a, k) => {
  const t = toothAt(a), [u, v] = boxEdge(COG.wide + t, COG.high, COG.r, k);
  return [u + t, v];
});
var under = (ny) => clamp((0.12 - ny) * 3.2);
var golden = (1 + sqrt(5)) / 2;
var gl = hypot(1, golden);
var g1 = 1 / gl;
var g2 = golden / gl;
var pyramid = [[0.8107, 0.5858, 0, 0.62], [-0.8107, 0.5858, 0, 0.62], [0, 0.5858, 0.8107, 0.62], [0, 0.5858, -0.8107, 0.62], [0, -1, 0, 0.58]];
var twelve = [];
for (const a of [1, -1]) twelve.push([0, a * g1, g2, 0.99], [a * g1, g2, 0, 0.99], [g2, 0, a * g1, 0.99]);
var puffs = [[0, 0.02, 0, 0.7], [-0.68, -0.14, 0.12, 0.52], [0.72, -0.12, -0.06, 0.55], [0.3, 0.4, 0.14, 0.5], [-0.3, 0.36, -0.12, 0.47], [0.1, -0.12, 0.48, 0.45], [-0.04, -0.12, -0.5, 0.44], [1.08, -0.26, 0.04, 0.34], [-1.04, -0.27, -0.02, 0.32]];
var ringOf = (a, p, d, e) => {
  const c = cos(a) * 1.08, s = sin(a) * 1.08;
  p[0] = c;
  p[2] = s;
  d[0] = -s;
  d[2] = c;
  e[0] = -c;
  e[2] = -s;
};
var crown = tube((a, p, d, e) => {
  ringOf(a, p, d, e);
  p[1] = 0.27 * sin(3 * a);
  d[1] = 0.81 * cos(3 * a);
  e[1] = -2.43 * sin(3 * a);
}, 0.33);
var knot = tube((a, p, d, e) => {
  const k = 0.55, m = 0.7, h = 0.74, s = sin(a), c = cos(a), s22 = 2 * sin(2 * a), c2 = 2 * cos(2 * a);
  p[0] = k * (m * s + s22);
  p[1] = h * sin(3 * a);
  p[2] = k * (m * c - c2);
  d[0] = k * (m * c + 2 * c2);
  d[1] = 3 * h * cos(3 * a);
  d[2] = k * (-m * s + 2 * s22);
  e[0] = k * (-m * s - 4 * s22);
  e[1] = -9 * h * sin(3 * a);
  e[2] = k * (-m * c + 4 * c2);
}, 0.29, 220);
var arc = { far: 0.84, wide: 2, x: 0.62 };
var mirrored = (l) => [...l, ...l.slice(0, -1).reverse().map(([q, y]) => [q, -y])];
var acorn = turned([[0, 1.3], [0.085, 1.28], [0.11, 1.18], [0.12, 1], [0.24, 0.9], [0.62, 0.77], [0.92, 0.5], [1.03, 0.22], [0.98, 0.08], [0.85, 0.05], [0.8, -0.04], [0.79, -0.26], [0.68, -0.6], [0.42, -0.9], [0.18, -1.05], [0.09, -1.14], [0, -1.2]]);
var hourglass = turned(mirrored([[0, 1.06], [0.4, 1.06], [0.72, 1.03], [0.87, 0.93], [0.88, 0.78], [0.76, 0.6], [0.5, 0.36], [0.33, 0.16], [0.29, 0]]));
var tiers = turned([[0, 1.04], [0.26, 1.03], [0.4, 0.98], [0.44, 0.84], [0.45, 0.6], [0.52, 0.5], [0.68, 0.47], [0.8, 0.42], [0.84, 0.28], [0.85, 0.08], [0.92, -0.02], [1.08, -0.05], [1.21, -0.11], [1.26, -0.27], [1.22, -0.48], [1.06, -0.64], [0.7, -0.76], [0.35, -0.81], [0, -0.82]]);
var leafEdge = turned([[0, 1.52], [0.13, 1.3], [0.42, 0.86], [0.76, 0.28], [0.88, -0.28], [0.74, -0.78], [0.42, -1.1], [0.16, -1.2], [0, -1.22]]);
var gourdStem = bone([0, 0.38, 0], [0.13, 0.92, 0.05], 0.19, 0.11);
var leafStem = bone([0, -0.02, -1.12], [0.12, 0.14, -1.74], 0.11, 0.13);
var snailTail = bone([-1.42, -0.74, 0], [-0.5, -0.66, 0], 0.1, 0.25);
var snailFoot = bone([-0.5, -0.66, 0], [0.84, -0.66, 0], 0.25, 0.27);
var snailNeck = bone([0.86, -0.6, 0], [1.28, 0, 0], 0.26, 0.28);
var snailHorn = bone([1.3, 0.12, 0.14], [1.48, 0.46, 0.35], 0.145, 0.13);
var whaleBack = bone([0.2, 0, 0], [-1, 0.1, 0], 0.57, 0.2);
var whaleTail = bone([-0.98, 0.1, 0], [-1.38, 0.5, 0], 0.2, 0.13);
var whaleFluke = paddle([-1.52, 0.66, 0.34], [-0.4, 0.34, 0.9], [0.83, 0.55, 0], 0.46, 0.225, 0.125);
var whaleFin = paddle([0.24, -0.42, 0.78], [-0.42, -0.3, 0.85], [0.2, 0.95, 0.2], 0.46, 0.21, 0.11);
var turtleArm = paddle([0.98, -0.08, 0.82], [0.9, -0.12, 0.42], [0.05, 1, 0.1], 0.54, 0.27, 0.125);
var turtleHand = paddle([1.4, -0.14, 0.78], [0.72, -0.14, -0.62], [0.05, 1, 0.05], 0.42, 0.2, 0.105);
var turtleLeg = paddle([0.8, -0.1, -0.98], [0.66, -0.08, -0.72], [0, 1, 0], 0.46, 0.23, 0.125);
var turtleNeck = bone([0, 0.04, 0.88], [0, 0.22, 1.42], 0.22, 0.22);
var turtleTail = bone([0, -0.06, -1], [0, -0.1, -1.42], 0.17, 0.105);
var forms = {
  ball: { sdf: (x, y, z) => sqrt(x * x + y * y + z * z) - 1 },
  egg: { seen: { axis: 1, want: 0.3, upright: true }, sdf: (x, y, z) => limb(hypot(x, z), y + 0.22, 0.93, 0.56, 0.74) },
  drop: {
    seen: { axis: 1, want: 0.22, upright: true },
    slide: true,
    calm: 0.8,
    sdf(x, y, z) {
      const q = hypot(x - (y > 0 ? 0.13 * y * y : 0), z);
      return join(hypot(q, y + 0.24) - 0.86, limb(q, y, 0.62, 0.17, 1.15), 0.4) * 0.97;
    }
  },
  pill: {
    seen: { axis: 1, want: 0.3 },
    sdf(x, y, z) {
      const yy = y - clamp(y, -0.58, 0.58);
      return sqrt(x * x + yy * yy + z * z) - 0.7;
    }
  },
  peanut: {
    seen: { axis: 1, want: 0.25 },
    sdf: (x, y, z) => join(sqrt(x * x + (y - 0.6) * (y - 0.6) + z * z) - 0.66, sqrt(x * x + (y + 0.55) * (y + 0.55) + z * z) - 0.78, 0.42)
  },
  barrel: {
    seen: { axis: 1, want: 0.34, upright: true },
    sdf(x, y, z, s) {
      const r = 0.12 + 0.22 * s;
      return slab(hypot(x, z) - (0.9 - 0.13 * y * y - r), abs(y) - (0.84 - r), r);
    }
  },
  block: {
    sdf(x, y, z, s) {
      const r = 0.14 + 0.4 * s, b = 0.84 - r, qx = abs(x) - b, qy = abs(y) - b, qz = abs(z) - b, ox = max(qx, 0), oy = max(qy, 0), oz = max(qz, 0);
      return sqrt(ox * ox + oy * oy + oz * oz) + min(max(qx, qy, qz), 0) - r;
    }
  },
  gem: {
    sdf(x, y, z, s) {
      const soft3 = 0.1 + 0.3 * s, size = 1.5 - soft3 * 1.45, px = abs(x), py = abs(y), pz = abs(z), m = px + py + pz - size;
      let a, b, c;
      if (3 * px < m) {
        a = px;
        b = py;
        c = pz;
      } else if (3 * py < m) {
        a = py;
        b = pz;
        c = px;
      } else if (3 * pz < m) {
        a = pz;
        b = px;
        c = py;
      } else return m * 0.57735027 - soft3;
      const k = clamp(0.5 * (c - b + size), 0, size);
      return hypot(a, b - size + k, c - k) - soft3;
    }
  },
  pyramid: { seen: { axis: 1, want: 0.3, home: 0.6, upright: true, high: 0.42 }, calm: 0.6, sdf: (x, y, z, s) => between(x, y - 0.06, z, pyramid, 0.045 + 0.14 * s) },
  dodeca: { calm: 0.85, sdf: (x, y, z, s) => between(abs(x), abs(y), abs(z), twelve, 0.03 + 0.1 * s) },
  disc: {
    seen: { axis: 1, want: 0.62, high: 0.8, top: true },
    sdf(x, y, z, s) {
      const r = 0.16 + 0.26 * s;
      return slab(hypot(x, z) - (1.24 - r), abs(y) - (0.44 - r), r);
    }
  },
  bowl: {
    seen: { axis: 1, want: 0.62, high: 0.62, top: true },
    slide: true,
    calm: 0.7,
    sdf: (x, y, z, s) => cutBy(sqrt(x * x + y * y + z * z) - 1.14, 1.17 - sqrt(x * x + (y - 1.27) * (y - 1.27) + z * z), 0.1 + 0.2 * s)
  },
  flower: {
    seen: { axis: 1, want: 0.72, high: 0.62, top: true },
    slide: true,
    calm: 0.85,
    sdf(x, y, z, s) {
      const r = 0.17 + 0.12 * s, part = 2 * PI / 5, a = atan2(z, x), k = abs(a - part * round(a / part)), q = hypot(x, z), petal2 = (t) => hypot(q * cos(t) - 0.88, q * sin(t)) - (0.5 - r);
      return slab(join(join(petal2(k), petal2(k - part), 0.16), q - (0.6 - r), 0.2), abs(y) - (0.16 + 0.16 * exp(-q * q * 7)), r);
    }
  },
  isle: {
    seen: { axis: 1, want: 0.5, high: 0.98, top: true },
    bare: under,
    // A flat top with a tapering underside, like a piece of land lifted out of the ground.
    sdf(x, y, z, s) {
      const r = 0.1 + 0.16 * s, h = 0.66, r1 = 0.16, r2 = 1.24 - r, qx = hypot(x, z), qy = y + 0.12, k2x = r2 - r1, k2y = 2 * h;
      const cax = qx - min(qx, qy < 0 ? r1 : r2), cay = abs(qy) - h, t = clamp(((r2 - qx) * k2x + (h - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
      const cbx = qx - r2 + k2x * t, cby = qy - h + k2y * t;
      return (cbx < 0 && cay < 0 ? -1 : 1) * sqrt(min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - r;
    }
  },
  mushroom: {
    seen: { axis: 1, want: 0.34, high: 1.08, top: true },
    bare: under,
    slide: true,
    calm: 0.85,
    sdf(x, y, z, s) {
      const q = hypot(x, z), v = y - 0.12, k0 = hypot(q / 1.26, v / 0.8), k1 = hypot(q / 1.5876, v / 0.64), dome2 = k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -0.8;
      const cap2 = cutBy(dome2, -(y + 0.14) + 0.1 * q * q, 0.16 + 0.2 * s);
      return join(cap2, limb(q, y + 1.02, 0.5, 0.36, 0.9), 0.24);
    }
  },
  star: {
    seen: { axis: 2, want: 0.93, upright: true, high: 0.4 },
    sdf(x, y, z, s) {
      const r = 0.2 + 0.14 * s, size = 1.42 - r, rf = 0.52, k1x = 0.809016994375, k1y = -0.587785252292;
      let px = abs(x), py = y, d = 2 * max(k1x * px + k1y * py, 0);
      px -= d * k1x;
      py -= d * k1y;
      d = 2 * max(-k1x * px + k1y * py, 0);
      px += d * k1x;
      py -= d * k1y;
      px = abs(px);
      py -= size;
      const bax = rf * -k1y, bay2 = rf * k1x - 1, h = clamp((px * bax + py * bay2) / (bax * bax + bay2 * bay2), 0, size);
      const flat2 = hypot(px - bax * h, py - bay2 * h) * sign(py * bax - px * bay2);
      return slab(flat2, abs(z) - 0.2 * (1.25 - 0.5 * clamp(hypot(x, y) / 1.4)), r);
    }
  },
  heart: {
    seen: { axis: 2, want: 0.93, upright: true, high: 0.4 },
    sdf(x, y, z, s) {
      const r = 0.2 + 0.14 * s, scale = 1.72, px = abs(x) / scale, py = (y + 0.98) / scale;
      let flat2;
      if (py + px > 1) flat2 = hypot(px - 0.25, py - 0.75) - 0.35355339;
      else {
        const m = 0.5 * max(px + py, 0);
        flat2 = sqrt(min(px * px + (py - 1) * (py - 1), (px - m) * (px - m) + (py - m) * (py - m))) * sign(px - py);
      }
      return slab(flat2 * scale + r * 0.72, abs(z) - 0.24, r);
    }
  },
  moon: {
    seen: { axis: 2, want: 0.9, upright: true, high: 0.42 },
    slide: true,
    calm: 0.62,
    reach: 1.42,
    sdf(x, y, z) {
      const px = x - arc.x, a = clamp(atan2(y, -px), -arc.wide, arc.wide), k = a / arc.wide;
      return hypot(px + cos(a) * arc.far, y - sin(a) * arc.far, z) - (0.55 - 0.33 * k * k);
    },
    start(dx, dy, dz) {
      const a = asin(clamp(dy, -1, 1)) / (PI / 2) * arc.wide * 1.05, l = hypot(dx, dz) || 1, k = a / arc.wide, r = (0.55 - 0.33 * k * k) * sqrt(l), o = arc.far + -dx / l * r;
      return [arc.x - cos(a) * o, sin(a) * o, dz / l * r];
    }
  },
  cloud: {
    seen: { axis: 2, want: 0.86, upright: true, high: 0.5 },
    slide: true,
    calm: 0.62,
    sdf(x, y, z, s) {
      let d = 9;
      const k = 0.05 + 0.13 * s;
      for (const p of puffs) d = join(d, hypot(x - p[0], y - p[1], z - p[2]) - p[3], k);
      return cutBy(d, -(y + 0.46), 0.2);
    }
  },
  cat: {
    seen: { axis: 2, want: 0.88, upright: true, high: 0.5 },
    slide: true,
    calm: 0.66,
    sdf(x, y, z) {
      const head = egg(x, y + 0.12, z, 1.04, 0.95, 0.93), u = abs(x) - 0.55, v = y - 0.44, along7 = u * 0.33 + v * 0.944, side = u * 0.944 - v * 0.33;
      return join(head, limb(hypot(side, z * 1.3), along7, 0.4, 0.085, 0.74) * 0.9, 0.13);
    }
  },
  jack: {
    seen: { axis: 1, want: 0.5, high: 0.5 },
    slide: true,
    calm: 0.8,
    sdf(x, y, z, s) {
      const a = abs(x), b = abs(y), c = abs(z), m = max(a, b, c), side = sqrt(max(0, a * a + b * b + c * c - m * m)), k = 0.2 + 0.2 * s;
      let d = join(hypot(a, b, c) - 0.6, hypot(max(m - 0.9, 0), side) - 0.27, k);
      d = join(d, hypot(m - 1.02, side) - 0.42, k);
      return d;
    }
  },
  donut: { seen: { axis: 1, want: 0.78, high: 0.6, top: true }, tube: { ...tube((a, p, d, e) => {
    ringOf(a, p, d, e);
    for (const v of [p, d, e]) {
      v[0] *= 1.02 / 1.08;
      v[1] = 0;
      v[2] *= 1.02 / 1.08;
    }
  }, 0.43), sdf: (x, y, z) => {
    const q = hypot(x, z) - 1.02;
    return sqrt(q * q + y * y) - 0.43;
  } } },
  crown: { seen: { axis: 1, want: 0.62, high: 0.66, top: true }, tube: crown, calm: 0.8 },
  knot: { seen: { axis: 1, want: 0.72, high: 0.55, top: true }, tube: knot, calm: 0.66 },
  gourd: {
    seen: { axis: 1, want: 0.42, upright: true, high: 0.5 },
    slide: true,
    calm: 0.85,
    sdf(x, y, z, s) {
      const q = hypot(x, z), rib = sqrt(abs(cos(atan2(z, x) * 4.5 + 0.4))), body = (hypot(q - 0.44, y * 1.12) - 0.66) * 0.94;
      return join(body + (0.13 - 0.07 * s) * (1 - rib) * clamp(q * 2.4), gourdStem(x, y, z), 0.16);
    }
  },
  acorn: { seen: { axis: 1, want: 0.26, upright: true, high: 0.62 }, slide: true, calm: 0.75, sdf: (x, y, z) => acorn(hypot(x - 0.1 * max(0, y - 0.8) ** 2 * 4, z), y) },
  stones: {
    seen: { axis: 1, want: 0.24, upright: true, high: 0.62 },
    slide: true,
    calm: 0.72,
    sdf(x, y, z, s) {
      const k = 0.05 + 0.1 * s, tilt = (t, u, v) => [u * cos(t) - v * sin(t), u * sin(t) + v * cos(t)];
      const [ax, ay] = tilt(0.09, x - 0.02, y + 0.62), [bx, by] = tilt(-0.13, x + 0.1, y - 0.2), [cx, cy] = tilt(0.16, x - 0.07, y - 0.82);
      return join(join(egg(ax, ay, z, 1.12, 0.5, 0.98), egg(bx, by, z - 0.05, 0.8, 0.4, 0.74), k), egg(cx, cy, z + 0.03, 0.52, 0.31, 0.47), k);
    }
  },
  hourglass: { seen: { axis: 1, want: 0.36, upright: true, high: 0.72 }, slide: true, calm: 0.7, sdf: (x, y, z) => hourglass(hypot(x, z), y) },
  tiers: { seen: { axis: 1, want: 0.46, upright: true, high: 0.5 }, slide: true, calm: 0.62, sdf: (x, y, z) => tiers(hypot(x, z), y) },
  leaf: {
    seen: { axis: 1, want: 0.74, high: 0.5, top: true },
    slide: true,
    calm: 0.62,
    bare: under,
    sdf(x, y, z, s) {
      const a = abs(x), r = 0.09 + 0.06 * s, bend = 0.2 * sqrt(a * a + 0.02) + 0.12 * a * a + (z > 0 ? 0.2 : 0.05) * z * z - 0.12;
      return join(slab(leafEdge(a, z) + r, abs(y - bend) - 0.085, r) * 0.84, leafStem(x, y, z), 0.14);
    }
  },
  pinwheel: {
    seen: { axis: 1, want: 0.74, high: 0.6, top: true },
    slide: true,
    calm: 0.72,
    sdf(x, y, z, s) {
      const q = hypot(x, z), part = 2 * PI / 3, w = atan2(z, x) + 1.15 * q, a = w - part * round(w / part), r = 0.17 + 0.1 * s;
      const arm = (t) => limb(abs(q * sin(t)), q * cos(t), 0.4 - r, 0.3 - r, 1.06), flat2 = join(join(arm(a), join(arm(a - part), arm(a + part), 0.2), 0.3), q - (0.55 - r), 0.2);
      return slab(flat2 * 0.72, abs(y) - (0.13 + 0.15 * exp(-q * q * 6)), r);
    }
  },
  snail: {
    seen: { axis: 2, want: 0.86, upright: true, high: 0.5 },
    slide: true,
    calm: 0.62,
    sdf(x, y, z) {
      const px = x + 0.36, py = y - 0.27, q = hypot(px, py), grow = 0.128, mouth = -1, full = 0.76, k = 0.45, back = ((atan2(py, px) - mouth) % (2 * PI) + 2 * PI) % (2 * PI);
      let d = hypot(px - cos(mouth) * full, py - sin(mouth) * full, z) - full * k, mid = full * exp(-grow * back);
      for (let n = 0, w = clamp(back / 0.7); n < 3; n++, mid *= 0.4474, w = 1) d = w < 0.02 ? min(d, hypot(q - mid, z) - mid * k) : join(d, (hypot(q - mid, z * (1 - 0.06 * w)) - mid * k * (1 + 0.02 * w)) * (1 - 0.03 * w), 0.05 * w);
      d = join(d, hypot(q, z * 0.8) - 0.2, 0.1);
      if (x > 0.2 || y < 0.12 || d > 0.36) d = join(d, join(join(snailTail(x, y, z), snailFoot(x, y, z), 0.12), join(snailNeck(x, y, z), join(snailHorn(x, y, abs(z)), hypot(x - 1.5, y - 0.5, abs(z) - 0.37) - 0.18, 0.05), 0.08), 0.2), 0.4);
      return d;
    }
  },
  whale: {
    seen: { axis: 2, want: 0.8, upright: true, high: 0.42 },
    slide: true,
    calm: 0.62,
    sdf(x, y, z) {
      const side = abs(z), head = egg(x - 0.42, y + 0.02, z, 0.88, 0.64, 0.66, 0.52), body = join(join(head, whaleBack(x, y, z), 0.35), whaleTail(x, y, z), 0.2);
      return join(body, min(whaleFluke(x, y, side), whaleFin(x, y, side)), 0.12);
    }
  },
  turtle: {
    seen: { axis: 1, want: 0.6, high: 0.62, top: true },
    slide: true,
    calm: 0.7,
    sdf(x, y, z) {
      const side = abs(x), v = z + 0.06, shell = egg(x, y - 0.02, v, 0.98, 0.7, 1.08, 0.3), rim2 = hypot(egg(x, 0, v, 1, 1, 1.1), y) - 0.085;
      const limbs = min(join(turtleArm(side, y, z), turtleHand(side, y, z), 0.14), turtleLeg(side, y, z)), head = join(turtleNeck(x, y, z), egg(x, y - 0.27, z - 1.5, 0.3, 0.26, 0.38), 0.14);
      return join(join(shell, rim2, 0.07), min(join(limbs, head, 0.08), turtleTail(x, y, z)), 0.11);
    }
  },
  ribbon: { seen: { axis: 1, want: 0.66, high: 0.55, top: true }, tube: ribbon, calm: 0.62 },
  beads: { seen: { axis: 1, want: 0.72, high: 0.55, top: true }, tube: beads, calm: 0.72 },
  eight: { seen: { axis: 1, want: 0.74, high: 0.5, top: true }, tube: loop, calm: 0.66 },
  spring: { seen: { axis: 1, want: 0.66, high: 0.5, top: true }, tube: spring, calm: 0.5 },
  cog: { seen: { axis: 1, want: 0.7, high: 0.6, top: true }, tube: cog, calm: 0.72 },
  boulder: { sdf: (x, y, z) => sqrt(x * x + y * y + z * z) - 1, wobble: 0.55 }
};
for (const f of Object.values(forms)) if (f.tube) f.sdf = f.tube.sdf;
var formNames = Object.keys(forms);

// src/core/shapes.js
var { max: max2, min: min2, sqrt: sqrt2, sin: sin2, cos: cos2 } = Math;
var hypot2 = (x, y, z = 0) => sqrt2(x * x + y * y + z * z);
var Shape = class {
  /** @param {{form:string,size:number,stretch:number,twist:number,wobble:number,soft:number,seed:number}} options */
  constructor(options) {
    const form = forms[options.form] || forms.ball;
    this.form = forms[options.form] ? options.form : "ball";
    this.tube = form.tube || null;
    this.ring = !!form.tube;
    this.size = options.size;
    this.sy = 1 + 0.55 * (options.stretch || 0);
    this.twist = (options.twist || 0) * 1.1;
    this.soft = options.soft ?? 0.5;
    this.wobble = (form.wobble || 0) + (options.wobble || 0);
    this.sdf = form.sdf;
    this.bare = form.bare || null;
    this.seen = form.seen || null;
    this.start = form.start || null;
    this.slide = !!(form.slide || form.start);
    this.calm = form.calm || 1;
    this.noise = new Noise(`shape ${options.seed || 0}`);
    this.plain = this.form === "ball" && this.sy === 1 && this.twist === 0 && this.wobble === 0;
    this.key = [this.form, this.size, this.sy, this.twist, this.soft, this.wobble, options.seed || 0].join("|");
    this.reach = this.#findReach(form);
  }
  /** Distance from sea level in meters. Negative inside the planet. */
  distance(x, y, z) {
    const R = this.size;
    if (this.plain) return sqrt2(x * x + y * y + z * z) - R;
    x /= R;
    y /= R * this.sy;
    z /= R;
    if (this.twist) {
      const a = -this.twist * y, c = cos2(a), s = sin2(a), nx = x * c - z * s;
      z = x * s + z * c;
      x = nx;
    }
    let d = this.sdf(x, y, z, this.soft);
    if (this.wobble) {
      const n = this.noise, k = 0.95;
      d -= this.wobble * (0.24 * n.at(x * k + 3.1, y * k, z * k) + 0.09 * n.at(x * k * 2.1, y * k * 2.1 + 7.7, z * k * 2.1));
    }
    return d * R * min2(1, this.sy);
  }
  /** From the form as it was written (radius 1, not stretched or twisted) to where that point is on this planet. */
  place(x, y, z, out = [0, 0, 0]) {
    const R = this.size, a = this.twist * y, c = cos2(a), s = sin2(a);
    out[0] = (x * c - z * s) * R;
    out[1] = y * this.sy * R;
    out[2] = (x * s + z * c) * R;
    return out;
  }
  /** The direction away from the ground (unit length). Gravity is the opposite. */
  up(x, y, z, out = [0, 0, 0]) {
    if (this.plain) {
      const l2 = hypot2(x, y, z) || 1;
      out[0] = x / l2;
      out[1] = y / l2;
      out[2] = z / l2;
      return out;
    }
    const e = this.size * 0.02;
    const a = this.distance(x + e, y - e, z - e), b = this.distance(x - e, y - e, z + e);
    const c = this.distance(x - e, y + e, z - e), d = this.distance(x + e, y + e, z + e);
    let gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d;
    const l = hypot2(gx, gy, gz) || 1;
    out[0] = gx / l;
    out[1] = gy / l;
    out[2] = gz / l;
    return out;
  }
  /** Is there room for something tall? False where another part of the planet hangs over this ground. */
  open(x, y, z, u, tall) {
    if (this.plain) return true;
    for (const h of [tall * 0.55, tall]) if (this.distance(x + u[0] * h, y + u[1] * h, z + u[2] * h) < h * 0.72) return false;
    return true;
  }
  /** Distance from the center to sea level along a direction. Not for ring shapes. */
  radius(dx, dy, dz) {
    if (this.plain) return this.size;
    let low = 0, high = this.size * 3.2;
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2;
      if (this.distance(dx * mid, dy * mid, dz * mid) > 0) high = mid;
      else low = mid;
    }
    return (low + high) / 2;
  }
  #findReach(form) {
    if (this.plain) return this.size;
    const wide2 = max2(1, this.sy) * this.size;
    if (this.tube) return this.tube.reach * wide2 * 1.02 + this.wobble * this.size * 0.2;
    if (form.reach) return form.reach * wide2 + this.wobble * this.size * 0.2;
    let far3 = 0;
    for (let i = 0; i < 400; i++) {
      const y = 1 - 2 * (i + 0.5) / 400, r = sqrt2(1 - y * y), a = i * 2.399963;
      far3 = max2(far3, this.radius(cos2(a) * r, y, sin2(a) * r));
    }
    return far3;
  }
};

// src/core/grid.js
var length = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
var FACES = [
  (u, v, n) => [n, v, n - u],
  (u, v, n) => [0, v, u],
  (u, v, n) => [u, n, n - v],
  (u, v, n) => [u, 0, v],
  (u, v, n) => [u, v, n],
  (u, v, n) => [n - u, v, 0]
];
var cache = /* @__PURE__ */ new Map();
var remember = (key, make) => {
  if (!cache.has(key)) {
    if (cache.size > 5) cache.delete(cache.keys().next().value);
    cache.set(key, make());
  }
  return cache.get(key);
};
var ballGrid = (n) => remember(`ball ${n}`, () => {
  const m = n + 1;
  const idAt = new Int32Array(m * m * m).fill(-1);
  const faceMap = new Int32Array(6 * m * m);
  const count = 6 * n * n + 2;
  const dirs = new Float32Array(count * 3);
  const lattice = new Int16Array(count * 3);
  const slot = new Int32Array(count);
  const line3 = new Float64Array(m);
  for (let i = 0; i < m; i++) line3[i] = Math.tan((i / n - 0.5) * (Math.PI / 2));
  let next = 0;
  for (let f = 0; f < 6; f++) for (let v = 0; v < m; v++) for (let u = 0; u < m; u++) {
    const [x, y, z] = FACES[f](u, v, n);
    const key = (x * m + y) * m + z;
    let id = idAt[key];
    if (id < 0) {
      id = next++;
      idAt[key] = id;
      const px = line3[x], py = line3[y], pz = line3[z], l = length(px, py, pz);
      dirs[id * 3] = px / l;
      dirs[id * 3 + 1] = py / l;
      dirs[id * 3 + 2] = pz / l;
      lattice[id * 3] = x;
      lattice[id * 3 + 1] = y;
      lattice[id * 3 + 2] = z;
      slot[id] = f * m * m + v * m + u;
    }
    faceMap[f * m * m + v * m + u] = id;
  }
  const near3 = new Int32Array(count * 4);
  const find = (x, y, z) => x < 0 || y < 0 || z < 0 || x > n || y > n || z > n ? -1 : idAt[(x * m + y) * m + z];
  for (let id = 0; id < count; id++) {
    const x = lattice[id * 3], y = lattice[id * 3 + 1], z = lattice[id * 3 + 2];
    const pairs2 = [], singles = [];
    for (let axis = 0; axis < 3; axis++) {
      const a = find(x + (axis === 0), y + (axis === 1), z + (axis === 2));
      const b = find(x - (axis === 0), y - (axis === 1), z - (axis === 2));
      if (a >= 0 && b >= 0) pairs2.push(a, b);
      else if (a >= 0) singles.push(a);
      else if (b >= 0) singles.push(b);
    }
    const all = pairs2.concat(singles);
    while (all.length < 4) all.push(all[all.length - 1]);
    near3.set(all.slice(0, 4), id * 4);
  }
  const cells2 = new Uint32Array(6 * n * n * 4);
  let c = 0;
  for (let f = 0; f < 6; f++) for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) {
    const a = f * m * m + v * m + u;
    cells2[c++] = faceMap[a];
    cells2[c++] = faceMap[a + 1];
    cells2[c++] = faceMap[a + m + 1];
    cells2[c++] = faceMap[a + m];
  }
  return { kind: "ball", n, count, dirs, near: near3, cells: cells2, faceMap, slot };
});
var ringGrid = (nu, nv) => remember(`ring ${nu} ${nv}`, () => {
  const count = nu * nv;
  const near3 = new Int32Array(count * 4), cells2 = new Uint32Array(count * 4);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const id = i * nv + j, ip = (i + 1) % nu * nv + j, jp = i * nv + (j + 1) % nv;
    const im = (i + nu - 1) % nu * nv + j, jm = i * nv + (j + nv - 1) % nv;
    near3.set([ip, im, jp, jm], id * 4);
    cells2.set([id, jp, (i + 1) % nu * nv + (j + 1) % nv, ip], id * 4);
  }
  return { kind: "ring", nu, nv, count, near: near3, cells: cells2 };
});
function coarseCells(grid3, step) {
  const known = grid3.coarse ||= /* @__PURE__ */ new Map();
  if (known.has(step)) return known.get(step);
  const out = [], lines2 = (n) => {
    const l = [];
    for (let i = 0; i < n; i += step) l.push([i, Math.min(n, i + step)]);
    return l;
  };
  if (grid3.kind === "ring") for (const [i, a] of lines2(grid3.nu)) for (const [j, b] of lines2(grid3.nv)) {
    const p = i * grid3.nv, q = a % grid3.nu * grid3.nv, r = b % grid3.nv;
    out.push(p + j, p + r, q + r, q + j);
  }
  else {
    const m = grid3.n + 1, l = lines2(grid3.n);
    for (let f = 0; f < 6; f++) for (const [v, b] of l) for (const [u, a] of l) {
      const o = f * m * m;
      out.push(grid3.faceMap[o + v * m + u], grid3.faceMap[o + v * m + a], grid3.faceMap[o + b * m + a], grid3.faceMap[o + b * m + u]);
    }
  }
  const cells2 = Uint32Array.from(out);
  known.set(step, cells2);
  return cells2;
}
function walks(grid3) {
  if (grid3.far) return grid3.far;
  const { count, near: near3 } = grid3;
  const far3 = new Int32Array(count * 12);
  for (let id = 0; id < count; id++) {
    for (let d = 0; d < 4; d++) {
      let from = id, at2 = near3[id * 4 + d];
      for (let step = 1; step <= 8; step++) {
        if (step === 2) far3[id * 12 + d * 3] = at2;
        else if (step === 4) far3[id * 12 + d * 3 + 1] = at2;
        else if (step === 8) {
          far3[id * 12 + d * 3 + 2] = at2;
          break;
        }
        const b = at2 * 4;
        const s = near3[b] === from ? 0 : near3[b + 1] === from ? 1 : near3[b + 2] === from ? 2 : 3;
        const onward = near3[b + (s ^ 1)];
        from = at2;
        at2 = onward;
      }
    }
  }
  grid3.far = far3;
  return far3;
}
function eightAround(grid3) {
  if (grid3.eight) return grid3.eight;
  const { count, near: near3 } = grid3, out = new Int32Array(count * 8);
  for (let i = 0; i < count; i++) {
    const o = i * 8;
    let n = 4;
    for (let d = 0; d < 4; d++) out[o + d] = near3[i * 4 + d];
    for (let d = 0; d < 2; d++) {
      const a = near3[i * 4 + d] * 4, side = near3[a] === i || near3[a + 1] === i ? 2 : 0;
      out[o + n++] = near3[a + side];
      out[o + n++] = near3[a + side + 1];
    }
  }
  return grid3.eight = out;
}
function normalsFrom(positions, cells2, out) {
  out.fill(0);
  for (let c = 0; c < cells2.length; c += 4) {
    const a = cells2[c] * 3, b = cells2[c + 1] * 3, d = cells2[c + 2] * 3, e = cells2[c + 3] * 3;
    const ux = positions[d] - positions[a], uy = positions[d + 1] - positions[a + 1], uz = positions[d + 2] - positions[a + 2];
    const vx = positions[e] - positions[b], vy = positions[e + 1] - positions[b + 1], vz = positions[e + 2] - positions[b + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    out[a] += nx;
    out[a + 1] += ny;
    out[a + 2] += nz;
    out[b] += nx;
    out[b + 1] += ny;
    out[b + 2] += nz;
    out[d] += nx;
    out[d + 1] += ny;
    out[d + 2] += nz;
    out[e] += nx;
    out[e + 1] += ny;
    out[e + 2] += nz;
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = length(out[i], out[i + 1], out[i + 2]) || 1;
    out[i] /= l;
    out[i + 1] /= l;
    out[i + 2] /= l;
  }
  return out;
}
var cubic = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function layOnShape(grid3, shape) {
  const key = shape.key;
  if (grid3.laid?.key === key) return grid3.laid;
  const { count } = grid3;
  const base = new Float32Array(count * 3), up = new Float32Array(count * 3);
  const R = shape.size;
  if (grid3.kind === "ring") {
    const { tube: tube2 } = shape, simple = shape.wobble === 0 && shape.twist === 0 && shape.sy === 1, { nu, nv } = grid3, c = [0, 0, 0];
    for (let i = 0; i < nu; i++) {
      const { p, n, b } = tube2.at(i / nu);
      shape.place(p[0], p[1], p[2], c);
      for (let j = 0; j < nv; j++) {
        const a = j / nv * Math.PI * 2, e = tube2.around?.(i / nu, j / nv), far3 = e ? length(e[0], e[1]) : 1, B = (e ? far3 : tube2.r) * R, u = e ? e[0] / far3 : Math.cos(a), v = e ? e[1] / far3 : Math.sin(a), nx = n[0] * u + b[0] * v, ny = n[1] * u + b[1] * v, nz = n[2] * u + b[2] * v, o = (i * nv + j) * 3;
        let t = B;
        if (!simple) {
          let low = 0, high = B * 1.9;
          for (let k = 0; k < 14; k++) {
            t = (low + high) / 2;
            if (shape.distance(c[0] + nx * t, c[1] + ny * t, c[2] + nz * t) > 0) high = t;
            else low = t;
          }
        }
        base[o] = c[0] + nx * t;
        base[o + 1] = c[1] + ny * t;
        base[o + 2] = c[2] + nz * t;
      }
    }
    normalsFrom(base, grid3.cells, up);
  } else if (shape.plain) {
    for (let i = 0; i < count * 3; i++) {
      up[i] = grid3.dirs[i];
      base[i] = grid3.dirs[i] * R;
    }
  } else {
    const g3 = [0, 0, 0], { slide } = shape, wrap2 = slide && !shape.start ? [0.45, 0.2, 0].map((v) => v * R) : [0, 0, 0];
    let lift = wrap2[0];
    const settle = (arr, i, rounds) => {
      if (slide) {
        for (let k = 0; k < rounds; k++) {
          const d = clamp(shape.distance(arr[i], arr[i + 1], arr[i + 2]) - lift, -R * 0.2, R * 0.2);
          shape.up(arr[i], arr[i + 1], arr[i + 2], g3);
          arr[i] -= g3[0] * d;
          arr[i + 1] -= g3[1] * d;
          arr[i + 2] -= g3[2] * d;
        }
        return;
      }
      const l = length(arr[i], arr[i + 1], arr[i + 2]);
      const dx = arr[i] / l, dy = arr[i + 1] / l, dz = arr[i + 2] / l;
      let r = l;
      const e = R * 4e-3;
      for (let k = 0; k < rounds; k++) {
        const d = shape.distance(dx * r, dy * r, dz * r);
        const slope2 = (shape.distance(dx * (r + e), dy * (r + e), dz * (r + e)) - d) / e;
        r -= clamp(d / Math.max(0.25, slope2), -R * 0.3, R * 0.3);
      }
      arr[i] = dx * r;
      arr[i + 1] = dy * r;
      arr[i + 2] = dz * r;
    };
    const spread = (ball2, at4, rounds, thick, thin) => {
      const N = slide ? new Float64Array(at4.length) : null;
      let to2 = new Float64Array(at4.length);
      if (N) for (let i = 0; i < ball2.count; i++) {
        settle(at4, i * 3, 1);
        N.set(g3, i * 3);
      }
      for (let round16 = 0; round16 < rounds; round16++) {
        lift = thin + (thick - thin) * Math.max(0, 1 - round16 / (rounds * 0.88)) ** 1.5;
        for (let i = 0; i < ball2.count; i++) {
          let x = 0, y = 0, z = 0, all = 0;
          const a = i * 3, px = at4[a], py = at4[a + 1], pz = at4[a + 2];
          for (let k = 0; k < 4; k++) {
            const j = ball2.near[i * 4 + k] * 3, w = slide ? Math.pow((at4[j] - px) ** 2 + (at4[j + 1] - py) ** 2 + (at4[j + 2] - pz) ** 2 + 1e-6, 0.6) : 1;
            x += at4[j] * w;
            y += at4[j + 1] * w;
            z += at4[j + 2] * w;
            all += w;
          }
          const step = slide ? 0.55 : 0.65;
          x = (x / all - px) * step;
          y = (y / all - py) * step;
          z = (z / all - pz) * step;
          if (N) {
            const k = x * N[a] + y * N[a + 1] + z * N[a + 2];
            x -= N[a] * k;
            y -= N[a + 1] * k;
            z -= N[a + 2] * k;
          }
          to2[a] = px + x;
          to2[a + 1] = py + y;
          to2[a + 2] = pz + z;
          settle(to2, a, 1);
          if (N) {
            N[a] = g3[0];
            N[a + 1] = g3[1];
            N[a + 2] = g3[2];
          }
        }
        [at4, to2] = [to2, at4];
      }
      return at4;
    };
    const fill = (from, at4, ball2, out) => {
      const n = ball2.n, m = n + 1, nc = from.n, mc = nc + 1, fm = from.faceMap, row = [0, 0, 0, 0];
      for (let i = 0; i < ball2.count; i++) {
        const s = ball2.slot[i], f = Math.floor(s / (m * m)), rest = s - f * m * m;
        const u = rest % m / n * nc, v = Math.floor(rest / m) / n * nc;
        const iu = Math.min(nc - 1, Math.floor(u)), iv = Math.min(nc - 1, Math.floor(v)), tu = u - iu, tv = v - iv;
        for (let axis = 0; axis < 3; axis++) {
          for (let r = -1; r < 3; r++) {
            const y = clamp(iv + r, 0, nc), base0 = f * mc * mc + y * mc;
            const p1 = at4[fm[base0 + iu] * 3 + axis], p2 = at4[fm[base0 + iu + 1] * 3 + axis];
            const p0 = iu > 0 ? at4[fm[base0 + iu - 1] * 3 + axis] : 2 * p1 - p2;
            const p3 = iu < nc - 1 ? at4[fm[base0 + iu + 2] * 3 + axis] : 2 * p2 - p1;
            row[r + 1] = cubic(p0, p1, p2, p3, tu);
          }
          if (iv === 0) row[0] = 2 * row[1] - row[2];
          if (iv === nc - 1) row[3] = 2 * row[2] - row[1];
          out[i * 3 + axis] = cubic(row[0], row[1], row[2], row[3], tv);
        }
      }
      return out;
    };
    const first = ballGrid(slide ? 14 : 12), second = ballGrid(slide ? 30 : 22);
    let at2 = new Float64Array(first.count * 3);
    for (let i = 0; i < first.count; i++) {
      const dx = first.dirs[i * 3], dy = first.dirs[i * 3 + 1], dz = first.dirs[i * 3 + 2];
      if (shape.start) {
        const q = shape.start(dx, dy, dz);
        shape.place(q[0], q[1], q[2], g3);
        at2.set(g3, i * 3);
        settle(at2, i * 3, 6);
        continue;
      }
      let r = slide ? shape.reach * 1.05 + lift : shape.radius(dx, dy, dz);
      if (slide) for (let k = 0; k < 60; k++) {
        const d = shape.distance(dx * r, dy * r, dz * r) - lift;
        if (d < R * 2e-3 || r < R * 0.05) break;
        r -= d;
      }
      at2[i * 3] = dx * r;
      at2[i * 3 + 1] = dy * r;
      at2[i * 3 + 2] = dz * r;
    }
    at2 = spread(first, at2, slide ? 70 : 60, wrap2[0], wrap2[1]);
    at2 = fill(first, at2, second, new Float64Array(second.count * 3));
    for (let i = 0; i < second.count; i++) settle(at2, i * 3, 3);
    at2 = spread(second, at2, slide ? 100 : 30, wrap2[1], wrap2[2]);
    lift = 0;
    fill(second, at2, grid3, base);
    const down = slide ? new Float32Array(count * 3) : null;
    for (let i = 0; i < count; i++) {
      const a = i * 3;
      if (!slide) {
        settle(base, a, 2);
        continue;
      }
      let x = base[a], y = base[a + 1], z = base[a + 2], d = shape.distance(x, y, z);
      shape.up(x, y, z, g3);
      down[a] = g3[0];
      down[a + 1] = g3[1];
      down[a + 2] = g3[2];
      for (let k = 0; k < 3 && Math.abs(d) > R * 1e-5; k++) {
        d = clamp(d, -R * 0.1, R * 0.1);
        x -= g3[0] * d;
        y -= g3[1] * d;
        z -= g3[2] * d;
        d = shape.distance(x, y, z);
      }
      base[a] = x;
      base[a + 1] = y;
      base[a + 2] = z;
    }
    normalsFrom(base, grid3.cells, up);
    if (slide) {
      const { near: near3 } = grid3;
      let usual = 0;
      for (let i = 0; i < count; i += 7) {
        const a = i * 3, j = near3[i * 4] * 3;
        usual += length(base[a] - base[j], base[a + 1] - base[j + 1], base[a + 2] - base[j + 2]);
      }
      usual /= Math.ceil(count / 7);
      const lost = (i) => {
        const a = i * 3;
        if (up[a] * down[a] + up[a + 1] * down[a + 1] + up[a + 2] * down[a + 2] < 0.35) return true;
        let most = 0, least = 1e9;
        for (let k = 0; k < 4; k++) {
          const j = near3[i * 4 + k] * 3, l = length(base[a] - base[j], base[a + 1] - base[j + 1], base[a + 2] - base[j + 2]);
          most = Math.max(most, l);
          least = Math.min(least, l);
        }
        return most > usual * 2.8 && most > least * 2.6;
      };
      for (let round16 = 0, before = 1e9; round16 < 24; round16++) {
        const list = /* @__PURE__ */ new Set();
        for (let i = 0; i < count; i++) if (lost(i)) list.add(i);
        if (!list.size || round16 > 5 && list.size > before * 0.97) break;
        before = list.size;
        for (let ring = 0; ring < 3; ring++) for (const i of [...list]) for (let k = 0; k < 4; k++) list.add(near3[i * 4 + k]);
        for (let again = 0; again < 6; again++) for (const i of list) {
          const a = i * 3;
          let x = 0, y = 0, z = 0, all = 0;
          for (let k2 = 0; k2 < 4; k2++) {
            const j = near3[i * 4 + k2] * 3, w = (base[j] - base[a]) ** 2 + (base[j + 1] - base[a + 1]) ** 2 + (base[j + 2] - base[a + 2]) ** 2 + 1e-7;
            x += base[j] * w;
            y += base[j + 1] * w;
            z += base[j + 2] * w;
            all += w;
          }
          x = (x / all - base[a]) * 0.6;
          y = (y / all - base[a + 1]) * 0.6;
          z = (z / all - base[a + 2]) * 0.6;
          const k = x * down[a] + y * down[a + 1] + z * down[a + 2];
          base[a] += x - down[a] * k;
          base[a + 1] += y - down[a + 1] * k;
          base[a + 2] += z - down[a + 2] * k;
          settle(base, a, 1);
          down[a] = g3[0];
          down[a + 1] = g3[1];
          down[a + 2] = g3[2];
        }
        normalsFrom(base, grid3.cells, up);
      }
    }
  }
  let sum = 0, samples = 0;
  for (let i = 0; i < count; i += 37) {
    const j = grid3.near[i * 4] * 3, a = i * 3;
    sum += length(base[a] - base[j], base[a + 1] - base[j + 1], base[a + 2] - base[j + 2]);
    samples++;
  }
  grid3.laid = { key, base, up, spacing: sum / samples };
  return grid3.laid;
}
function gridFor(shape, detail) {
  if (shape.ring) {
    const { length: length2, r } = shape.tube, around2 = Math.max(1.4, length2 / (2 * Math.PI * r)), nv = Math.round(detail * Math.sqrt(6.53 / around2));
    return ringGrid(Math.round(detail * detail * 6.53 / nv), nv);
  }
  return ballGrid(detail);
}

// src/core/terrain.js
var { abs: abs2, floor: floor2, hypot: hypot4, max: max3, min: min3, pow, sqrt: sqrt3, sign: sign2, exp: exp2, cos: cos3, sin: sin3 } = Math;
var landStyles = {
  meadow: {
    label: "Rolling hills",
    steps: 0.55,
    step: 0.7,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.48),
    height(n, x, y, z, e) {
      const hill = 0.5 + 0.5 * n.layers(x * 1.8 + 9, y * 1.8, z * 1.8 - 3, 2, 0.4);
      return 1.5 * pow(e, 0.95) + 1.15 * hill * hill * smooth(0, 0.35, e);
    }
  },
  steps: {
    label: "Terraces",
    steps: 1,
    step: 0.8,
    freq: 0.95,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.42),
    height(n, x, y, z, e) {
      return 3 * pow(e, 0.92) + 0.55 * smooth(0.05, 0.4, e) * n.at(x * 1.9 + 4, y * 1.9, z * 1.9);
    }
  },
  peaks: {
    label: "Mountains",
    steps: 0.3,
    step: 0.62,
    freq: 1.05,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.5),
    height(n, x, y, z, e, t, i) {
      return 1.25 * pow(e, 0.9) + t.peak(i, n, x, y, z, 1) * smooth(-0.05, 0.12, e);
    },
    peaks: 5
  },
  mesas: {
    label: "Mesas",
    steps: 0.95,
    step: 0.95,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height(n, x, y, z, e) {
      n.cells(x * 1.42 + 0.2 * n.at(x * 1.6, y * 1.6, z * 1.6), y * 1.42, z * 1.42, 0.9);
      const gap = n.f2 - n.f1, tall = 0.3 + 0.7 * n.id;
      return smooth(0, 0.2, e) * (0.3 + 2.7 * tall * smooth(0.05, 0.3, gap));
    }
  },
  islands: {
    label: "Islands",
    steps: 0.9,
    step: 0.72,
    freq: 1.15,
    c(n, x, y, z) {
      const wx2 = x + 0.2 * n.at(x * 1.7, y * 1.7, z * 1.7), wy2 = y + 0.2 * n.at(x * 1.7 + 5, y * 1.7, z * 1.7);
      n.cells(wx2 * 1.35, wy2 * 1.35, z * 1.35, 1);
      const big = 0.55 + 0.5 * n.id;
      return (big - n.f1 * 1.55) * 0.9 + 0.12 * n.at(x * 3.4, y * 3.4, z * 3.4);
    },
    height: (n, x, y, z, e) => 2.9 * pow(e, 0.8) + 0.4 * smooth(0.1, 0.4, e) * n.at(x * 2.6, y * 2.6, z * 2.6)
  },
  craters: {
    label: "Craters",
    steps: 0.25,
    step: 0.5,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.5),
    height: (n, x, y, z, e, t, i) => 0.9 * e + 0.35 + 0.25 * n.layers(x * 2.4, y * 2.4, z * 2.4, 2) + t.crater(i),
    craters: 15
  },
  dunes: {
    label: "Dunes",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height(n, x, y, z, e) {
      const w = n.layers(x * 1.1, y * 1.1, z * 1.1, 2) * 2.2;
      const p = (y * 2.6 + x * 0.9 + w) * 1.35;
      const f = p - floor2(p);
      const ridge = f < 0.68 ? pow(f / 0.68, 1.35) : pow((1 - f) / 0.32, 1.15);
      const small2 = 0.5 + 0.5 * n.at(x * 5 + w, y * 7, z * 5);
      return 0.5 * pow(e, 0.9) + smooth(0, 0.3, e) * (1.25 * ridge * (0.65 + 0.5 * n.at(x * 0.9 + 3, y * 0.9, z * 0.9)) + 0.1 * small2);
    }
  },
  columns: {
    label: "Stone columns",
    steps: 0,
    step: 0.5,
    freq: 1,
    columns: true,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height: (n, x, y, z, e) => 2.4 * pow(e, 0.85) + 0.5 * n.at(x * 2.1, y * 2.1, z * 2.1) * smooth(0, 0.2, e)
  },
  swirl: {
    label: "Swirls",
    steps: 1,
    step: 0.78,
    freq: 0.95,
    swirl: true,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.42),
    height: (n, x, y, z, e, t, i) => 0.55 * pow(e, 0.9) + t.peak(i, n, x, y, z, 0) * 1.1 * smooth(-0.1, 0.1, e),
    peaks: 4
  },
  pillows: {
    label: "Pillows",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.4),
    height(n, x, y, z, e) {
      n.cells(x * 2.1, y * 2.1, z * 2.1, 0.85);
      const a = n.f1, id = n.id;
      const dome2 = sqrt3(max3(0, 1 - pow(min3(1, a / 0.72), 2.2)));
      return 0.9 * pow(e, 0.8) + smooth(0, 0.3, e) * dome2 * (0.7 + 1.1 * id);
    }
  },
  canyon: {
    label: "Canyons",
    steps: 1,
    step: 0.74,
    freq: 0.92,
    c: (n, x, y, z) => n.layers(x * 0.9, y * 0.9, z * 0.9, 3, 0.4),
    height(n, x, y, z, e) {
      const river = abs2(riverAt(n, x, y, z)), side = abs2(n.at(x * 1.75 - 12, y * 1.75, z * 1.75 + 5) + 0.18 * n.at(x * 4, y * 4, z * 4));
      const open = min3(smooth(0.03, 0.24, river), 0.3 + 0.7 * smooth(0.02, 0.17, side));
      return smooth(0, 0.14, e) * (0.35 + (2.2 + 0.6 * n.at(x * 0.8, y * 0.8 + 9, z * 0.8)) * open);
    }
  },
  volcano: {
    label: "Volcano",
    steps: 0.25,
    step: 0.6,
    freq: 1.05,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.5),
    height: (n, x, y, z, e, t, i) => 0.95 * pow(e, 0.85) + 0.3 * n.layers(x * 2.2, y * 2.2, z * 2.2, 2) * smooth(0.05, 0.3, e) + t.cone(i, n, x, y, z) * smooth(-0.05, 0.1, e),
    cones: 2
  },
  fjords: {
    label: "Fjords",
    steps: 0.55,
    step: 0.8,
    freq: 0.95,
    c(n, x, y, z) {
      const w = 0.5 * n.at(x * 0.7, y * 0.7, z * 0.7), long = n.layers(x * 0.62 + w, y * 2.5 + w * 1.4, z * 0.62 - w, 3, 0.42);
      return 0.55 * n.layers(x * 0.8 + 4, y * 0.8, z * 0.8, 2, 0.4) + 0.95 * (abs2(long) - 0.2);
    },
    height: (n, x, y, z, e) => 2.7 * smooth(0, 0.46, e) + 0.6 * smooth(0.1, 0.5, e) * n.layers(x * 2.4, y * 2.4, z * 2.4, 2)
  },
  atolls: {
    label: "Atolls",
    steps: 0.35,
    step: 0.55,
    freq: 1,
    c(n, x, y, z) {
      n.cells(x * 1.12, y * 1.12, z * 1.12, 0.75);
      const wide2 = 0.3 + 0.13 * n.id, ring = 0.34 - abs2(n.f1 + 0.07 * n.at(x * 2.6, y * 2.6, z * 2.6) - wide2) * 3.1;
      return ring + 0.2 * n.at(x * 1.9 + 3, y * 1.9, z * 1.9);
    },
    height: (n, x, y, z, e) => 1.5 * pow(e, 0.7) + 0.5 * smooth(0.06, 0.3, e) * (0.5 + 0.5 * n.at(x * 3, y * 3, z * 3))
  },
  spires: {
    label: "Rock spires",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height(n, x, y, z, e) {
      n.cells(x * 2.7 + 0.16 * n.at(x * 3, y * 3, z * 3), y * 2.7, z * 2.7, 0.8);
      const a = n.f1, id = n.id, group = smooth(-0.12, 0.22, n.at(x * 1.05 + 21, y * 1.05, z * 1.05)), wide2 = 0.3 + 0.12 * id;
      const tower = smooth(wide2 + 0.13, wide2 - 0.1, a) * (0.86 + 0.14 * smooth(wide2, 0, a));
      return 0.55 * pow(e, 0.8) + 0.25 + smooth(0.04, 0.2, e) * group * tower * (1.3 + 2.7 * id);
    }
  },
  lakes: {
    label: "Lake land",
    steps: 0.5,
    step: 0.62,
    freq: 1,
    c(n, x, y, z) {
      n.cells(x * 1.75 + 0.14 * n.at(x * 2, y * 2, z * 2), y * 1.75, z * 1.75, 0.85);
      return (n.f1 - (0.2 + 0.3 * n.id)) * 1.1 + 0.08 * n.at(x * 3.2, y * 3.2, z * 3.2);
    },
    height: (n, x, y, z, e) => 1.7 * pow(e, 0.75) + 0.9 * smooth(0.08, 0.4, e) * pow(0.5 + 0.5 * n.layers(x * 1.6, y * 1.6, z * 1.6 + 7, 2), 1.6)
  },
  ripples: {
    label: "Ripples",
    steps: 0,
    step: 0.6,
    freq: 0.9,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.42),
    height: (n, x, y, z, e, t, i) => 0.9 * pow(e, 0.8) + smooth(0.02, 0.24, e) * t.rings(i, n, x, y, z),
    drops: 7
  },
  labyrinth: {
    label: "Winding ridges",
    steps: 0,
    step: 0.6,
    freq: 1,
    walls: true,
    c: (n, x, y, z) => n.layers(x * 0.9, y * 0.9, z * 0.9, 3, 0.42),
    height: (n, x, y, z, e) => 0.7 * pow(e, 0.8) + 0.2 + 0.25 * n.at(x * 1.6, y * 1.6, z * 1.6) * smooth(0, 0.3, e)
  },
  plates: {
    label: "Broken plates",
    steps: 0.6,
    step: 0.5,
    freq: 1,
    c(n, x, y, z) {
      n.cells(x * 1.62 + 0.1 * n.at(x * 3, y * 3, z * 3), y * 1.62, z * 1.62, 0.92);
      return (n.f2 - n.f1) * 0.9 + 0.1 * n.at(x * 0.9, y * 0.9, z * 0.9) - (n.id < 0.12 ? 0.3 : 0);
    },
    height(n, x, y, z, e) {
      n.cells(x * 1.62 + 0.1 * n.at(x * 3, y * 3, z * 3), y * 1.62, z * 1.62, 0.92);
      return 0.42 * smooth(0, 0.05, e) + smooth(0, 0.07, e) * (0.85 * n.id * n.id + 0.12 * n.at(x * 2, y * 2, z * 2));
    }
  },
  loaves: {
    label: "Sugarloaf hills",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height(n, x, y, z, e) {
      n.cells(x * 1.66 + 0.17 * n.at(x * 2.1, y * 2.1, z * 2.1), y * 1.66 + 0.17 * n.at(x * 2.1 + 9, y * 2.1, z * 2.1), z * 1.66, 0.85);
      const id = n.id, q = n.f1 / (0.42 + 0.17 * id), group = smooth(-0.34, 0.02, n.at(x * 0.85 + 17, y * 0.85, z * 0.85));
      const dome2 = q < 1 ? pow(1 - pow(q, 3.4), 0.58) : 0, rib = 1 - 0.1 * abs2(n.at(x * 4.2, y * 4.2, z * 4.2 + 3));
      return 0.5 * pow(e, 0.8) + 0.16 + smooth(0.02, 0.13, e) * group * dome2 * rib * (1.1 + 3.3 * id * id + 0.5 * id);
    }
  },
  folds: {
    label: "Folded cliffs",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.48),
    height: (n, x, y, z, e, t, i) => 0.7 * pow(e, 0.85) + 0.12 + t.fold(i, n, x, y, z) * smooth(-0.06, 0.09, e),
    folds: 3
  },
  slabs: {
    label: "Tilted slabs",
    steps: 0,
    step: 0.6,
    freq: 1,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height(n, x, y, z, e) {
      const wx2 = x * 1.34 + 0.13 * n.at(x * 2.6, y * 2.6, z * 2.6), wy2 = y * 1.34, wz2 = z * 1.34;
      n.cells(wx2, wy2, wz2, 0.9);
      const id = n.id, gap = n.f2 - n.f1, a = id * 37, b = id * 71 + 1, along7 = (wx2 - n.cx) * cos3(a) * cos3(b) + (wy2 - n.cy) * sin3(b) + (wz2 - n.cz) * sin3(a) * cos3(b);
      return 0.45 * pow(e, 0.8) + 0.12 + smooth(0.01, 0.16, e) * max3(0.06, 0.85 + 0.9 * id + along7 * 2.9) * smooth(0, 0.055, gap);
    }
  },
  pads: {
    label: "Stepping stones",
    steps: 0,
    step: 0.6,
    freq: 1,
    c(n, x, y, z) {
      n.cells(x * 1.36, y * 1.36, z * 1.36, 0.56);
      return min3(0.3 + 0.13 * n.id - n.f1, (n.f2 - n.f1) * 0.62 - 0.1) + 0.022 * n.at(x * 3.2, y * 3.2, z * 3.2);
    },
    height(n, x, y, z, e) {
      n.cells(x * 1.36, y * 1.36, z * 1.36, 0.56);
      const id = n.id;
      return (0.36 + 2.5 * id * id * id + 0.5 * id) * smooth(-4e-3, 0.03, e) + 0.1 * n.at(x * 2, y * 2, z * 2) * smooth(0.03, 0.2, e);
    }
  },
  pools: {
    label: "Terraced pools",
    steps: 0,
    step: 0.5,
    freq: 1,
    pools: true,
    c: (n, x, y, z) => n.layers(x, y, z, 3, 0.45),
    height: (n, x, y, z, e, t, i) => 1.5 * pow(e, 0.8) + 0.2 + t.peak(i, n, x, y, z, 0) * 0.62 * smooth(-0.05, 0.12, e),
    peaks: 4
  },
  caldera: {
    label: "Crater lake",
    steps: 0.4,
    step: 0.66,
    freq: 1.05,
    c: (n, x, y, z) => n.layers(x, y, z, 4, 0.5),
    height: (n, x, y, z, e) => 1.15 * pow(e, 0.85) + 0.3 * n.layers(x * 2.2, y * 2.2, z * 2.2, 2) * smooth(0.05, 0.3, e),
    after: (h, n, x, y, z, t, i) => t.bowl(i, n, x, y, z, h),
    bowls: 1
  }
};
var riverAt = (n, x, y, z) => n.at(x * 0.72 + 70, y * 0.72 - 20, z * 0.72) + 0.13 * n.at(x * 2.3 + 9, y * 2.3, z * 2.3) + 0.03 * n.at(x * 5.7, y * 5.7 + 3, z * 5.7);
var Terrain = class {
  constructor(detail = 128) {
    this.detail = detail;
    this.marks = [];
  }
  /** Grows the land for a finished recipe (see recipe.js). */
  build(recipe) {
    const { shape: s, land, water } = recipe;
    this.recipe = recipe;
    const shapeKey = JSON.stringify([s, this.detail]);
    if (this.shapeKey !== shapeKey) {
      this.shape = new Shape({ ...s, seed: s.seed ?? recipe.seed });
      this.grid = gridFor(this.shape, this.detail);
      this.shapeKey = shapeKey;
      this.lookup = null;
    }
    const { base, up, spacing } = layOnShape(this.grid, this.shape);
    this.base = base;
    this.up = up;
    this.spacing = spacing;
    this.far = walks(this.grid);
    const count = this.count = this.grid.count;
    if (!this.pos || this.pos.length !== count * 3 || this.source?.length !== count) {
      this.pos = new Float32Array(count * 3);
      this.flat = new Float32Array(count * 3);
      this.nor = new Float32Array(count * 3);
      this.height = new Float32Array(count);
      this.E = new Float32Array(count);
      this.delta = new Float32Array(count);
      this.keep = new Float32Array(count);
      this.level = new Float32Array(count);
      this.cut = new Float32Array(count);
      this.K = new Float32Array(count);
      this.info = new Uint8Array(count * 4);
      this.coast = new Float32Array(count);
      this.path = new Float32Array(count);
      this.wet = new Float32Array(count);
      this.source = new Int32Array(count);
      this.riverField = this.scratch = this.total = this.G = this.G1 = this.glow = this.around = null;
    }
    const style = landStyles[land.style] || landStyles.meadow;
    this.style = style;
    const seed2 = mix2(recipe.seed, land.seed);
    this.random = randomFrom(`land ${seed2}`);
    const n = this.noise = new Noise(`land ${seed2}`);
    const R = this.shape.size;
    const f = this.freq = style.freq * pow(R / 10, 0.55) * pow(2, (0.5 - land.scale) * 2.1);
    const rise = this.rise = lerp(0.12, 1.88, land.height) * pow(R / 10, 0.35) * this.shape.calm;
    const dry = this.dry = water.kind === "none";
    const rough = land.rough;
    const E = this.E;
    const c = E, bins = new Uint32Array(2048);
    const bare = this.shape.bare;
    const wobble = 0.16 + 0.5 * rough;
    let rocky = 0;
    for (let i = 0; i < count; i++) {
      const a = i * 3, x = base[a] / R * f, y = base[a + 1] / R * f, z = base[a + 2] / R * f;
      const wx2 = x + wobble * 0.5 * n.at(x * 1.6 + 31, y * 1.6, z * 1.6), wy2 = y + wobble * 0.5 * n.at(x * 1.6, y * 1.6 + 31, z * 1.6);
      let v = style.c(n, wx2, wy2, z);
      if (rough > 0.02) v += rough * 0.16 * n.at(x * 4.3, y * 4.3 + 11, z * 4.3);
      c[i] = v;
      if (bare && bare(up[a + 1]) > 0) {
        rocky++;
        continue;
      }
      bins[clamp(floor2((v + 2) * 512), 0, 2047)]++;
    }
    const wide2 = count - rocky;
    let sea = -2;
    const under2 = dry ? 0 : clamp(water.level - land.rivers * 0.13 * smooth(0, 0.3, water.level)) * wide2;
    if (!dry) {
      let seen = 0;
      for (let b = 0; b < 2048; b++) {
        if (seen + bins[b] >= under2) {
          sea = (b + (under2 - seen) / max3(1, bins[b])) / 512 - 2;
          break;
        }
        seen += bins[b];
      }
    } else {
      let seen = 0;
      for (let b = 0; b < 2048; b++) {
        seen += bins[b];
        if (seen > wide2 * 0.33) {
          sea = b / 512 - 2;
          break;
        }
      }
    }
    this.sea = sea;
    if (bare) for (let i = 0; i < count; i++) {
      const b = bare(up[i * 3 + 1]);
      if (b > 0) c[i] = lerp(c[i], sea + 0.22 + 0.3 * abs2(c[i] - sea), min3(1, b * 3));
    }
    this.features = this.#placeFeatures(style, land, c, sea);
    const rivers = land.rivers > 0.01 && !dry ? land.rivers : 0;
    const riverField = rivers ? this.riverField ||= new Float32Array(count) : null;
    for (let i = 0; i < count; i++) {
      const a = i * 3, x = base[a] / R * f, y = base[a + 1] / R * f, z = base[a + 2] / R * f;
      const e = c[i] - sea;
      const k = 0.5 + 0.75 * n.at(x * 1.15 + 40, y * 1.15, z * 1.15 - 8);
      this.K[i] = clamp(k, 0, 0.93) * (style.swirl ? 0 : 1);
      if (e > 0 || dry) {
        const inland = max3(0, dry ? e * 0.8 + 0.25 : e);
        let h = style.height(n, x, y, z, inland, this, i) * rise;
        if (rough > 0.02) h += rough * smooth(0, 0.2, inland) * (0.34 * n.at(x * 5.2, y * 5.2, z * 5.2) + 0.16 * n.at(x * 11, y * 11, z * 11));
        if (dry) h -= 0.4 * rise;
        E[i] = dry ? h : max3(4e-3, h);
      } else {
        const d = -e;
        E[i] = -(2.7 * pow(d, 1.45) + 0.16 * smooth(0, 0.05, d)) * (0.85 + 0.35 * n.at(x * 2.3, y * 2.3, z * 2.3)) - 4e-3;
      }
      if (style.after) E[i] = style.after(E[i], n, x, y, z, this, i);
      if (rivers) riverField[i] = riverAt(n, x, y, z);
    }
    if (rivers) this.#carveRivers(riverField, rivers);
    if (style.columns) this.#raiseColumns(n, f, R);
    if (style.walls) this.#raiseWalls(n, f, R);
    this.still = null;
    if (style.pools) this.#raisePools(n, f, R);
    this.#trim();
    this.delta.fill(0);
    this.keep.fill(0);
    this.path.fill(0);
    this.wet.fill(0);
    this.cut.fill(0);
    this.marks = (recipe.marks || []).slice();
    for (const mark of this.marks) this.#press(mark, null);
    return this;
  }
  /** First look at the finished heights, so that brooks and builders know the lay of the land. */
  sculpt() {
    this.rims = null;
    this.#sculpt(null);
    this.#align(null);
    this.#measureCoast();
    return this;
  }
  /** Second half of building, after brooks, yards and paths are known. */
  finish(sculpted = false) {
    if (sculpted) {
      const list = [];
      for (let i = 0; i < this.count; i++) if (this.keep[i] > 0 || this.cut[i] > 0) list.push(i);
      this.#loosen();
      this.#sculpt(list);
      this.#align(null);
    } else {
      this.rims = null;
      this.#sculpt(null);
      this.#align(null);
    }
    normalsFrom(this.pos, this.grid.cells, this.nor);
    if (!sculpted) this.#measureCoast();
    this.#shade(null);
    return this;
  }
  // ————— features —————
  #placeFeatures(style, land, c, sea) {
    const random = this.random, base = this.base, up = this.up, count = this.count, R = this.shape.size;
    const list = [], bare = this.shape.bare;
    const grow = pow(R / 10, 0.7);
    const place = (number, radius, height, kind, inland, apart2) => {
      for (let k = 0; k < number; k++) {
        let best = -1, bestScore = -1e9;
        for (let tries = 0; tries < 60; tries++) {
          const i = random.int(count), a = i * 3;
          if (bare && bare(up[a + 1]) > 0.1) continue;
          let score = min3(0.5, (c[i] - sea) * inland) + random() * 0.25;
          for (const other of list) {
            const d = hypot4(base[a] - other.x, base[a + 1] - other.y, base[a + 2] - other.z);
            score -= max3(0, 1 - d / ((other.r + radius(0.5)) * apart2)) * 3;
          }
          if (score > bestScore) {
            bestScore = score;
            best = i;
          }
        }
        if (best < 0) continue;
        const s = random();
        const [ax, ay, az] = [up[best * 3], up[best * 3 + 1], up[best * 3 + 2]], east = abs2(ay) < 0.9 ? [az, 0, -ax] : [0, -az, ay], long = hypot4(...east), tx = east[0] / long, ty = east[1] / long, tz = east[2] / long;
        list.push({
          tx,
          ty,
          tz,
          bx: ay * tz - az * ty,
          by: az * tx - ax * tz,
          bz: ax * ty - ay * tx,
          kind,
          x: base[best * 3],
          y: base[best * 3 + 1],
          z: base[best * 3 + 2],
          ux: up[best * 3],
          uy: up[best * 3 + 1],
          uz: up[best * 3 + 2],
          r: radius(s),
          h: height(s),
          turn: random() * 6.28,
          spin: random() < 0.5 ? -1 : 1,
          seed: random() * 50
        });
      }
    };
    const spread = pow(2, (land.scale - 0.5) * 1.1);
    if (style.peaks) {
      place(Math.round(style.peaks * pow(R / 10, 0.9)), (s) => (3 + 2.6 * s) * grow * spread, (s) => 2.3 + 2.7 * s, "peak", 1, 0.8);
    }
    if (style.cones) place(max3(1, Math.round((style.cones + random()) * pow(R / 10, 1.1) - 0.5)), (s) => (4.6 + 1.6 * s) * grow * spread, (s) => 3.7 + 1.1 * s, "cone", 1.4, 0.75);
    if (style.folds) place(max3(2, Math.round(style.folds * pow(R / 10, 1.1))), (s) => (5.2 + 2.4 * s) * grow * spread, (s) => 3.4 + 1.9 * s, "fold", 1.2, 0.62);
    if (style.bowls) place(max3(1, Math.round(style.bowls * pow(R / 10, 1.3))), (s) => (5.4 + 0.9 * s) * grow * spread, (s) => 2.3 + 0.8 * s, "bowl", 0.8, 1.1);
    if (style.drops) place(Math.round(style.drops * pow(R / 10, 1.3)), (s) => (3.2 + 1.6 * s) * grow * spread, (s) => 0.5 + 0.3 * s, "rings", 0.4, 0.62);
    const craters = (style.craters || 0) + Math.round((land.craters || 0) * 16);
    if (craters) {
      place(Math.round(craters * pow(R / 10, 1.2)), (s) => (0.8 + 2.7 * s * s) * grow * spread, (s) => 0.55 + 1 * s, "crater", style.craters ? 0 : 0.6, 0.95);
    }
    return list;
  }
  /** Height of all mountains at a vertex, in meters before the height setting. */
  peak(i, n, x, y, z, ridged) {
    const a = i * 3, base = this.base;
    let top = 0;
    for (const p of this.features) {
      if (p.kind !== "peak") continue;
      const dx = base[a] - p.x, dy = base[a + 1] - p.y, dz = base[a + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > p.r * p.r * 1.4) continue;
      const wob = 1 + 0.2 * n.at(x * 2.2 + p.seed, y * 2.2, z * 2.2);
      const t = 1 - sqrt3(d2) / (p.r * wob);
      if (t <= 0) continue;
      let h;
      if (ridged) {
        const ridge = n.ridges(x * 2.3 + p.seed, y * 2.3, z * 2.3, 3, 0.45);
        h = p.h * pow(t, 1.35) * (0.55 + 0.75 * ridge);
      } else h = p.h * (0.25 * t + 0.95 * t * t * (3 - 2 * t) * 0.9);
      top = max3(top, h) + min3(top, h) * 0.25;
    }
    return top;
  }
  /** Volcanoes at a vertex: slopes that steepen toward the top, gullies, and a bowl in the summit. */
  cone(i, n, x, y, z) {
    const a = i * 3, base = this.base;
    let top = 0;
    for (const p of this.features) {
      if (p.kind !== "cone") continue;
      const d = hypot4(base[a] - p.x, base[a + 1] - p.y, base[a + 2] - p.z);
      if (d > p.r * 1.2) continue;
      const q = d / (p.r * (1 + 0.09 * n.at(x * 1.7 + p.seed, y * 1.7, z * 1.7))), rim2 = 0.2;
      if (q >= 1) continue;
      const side = pow(1 - q, 1.7), gully = 0.12 * n.ridges(x * 3 + p.seed, y * 3, z * 3, 2, 0.4) * smooth(rim2, rim2 + 0.2, q) * (1 - q);
      const bowl = smooth(rim2, 0.04, q) * 0.36;
      top = max3(top, p.h * (min3(side, pow(1 - rim2, 1.7)) * 1.35 - gully - bowl));
    }
    return top;
  }
  /** Mountains folded like cloth: sharp spurs run down from the top and fork on their way. */
  fold(i, n, x, y, z) {
    const a = i * 3, base = this.base;
    let top = 0;
    for (const p of this.features) {
      if (p.kind !== "fold") continue;
      const dx = base[a] - p.x, dy = base[a + 1] - p.y, dz = base[a + 2] - p.z, d = hypot4(dx, dy, dz);
      if (d > p.r * 1.15) continue;
      const q = d / (p.r * (1 + 0.12 * n.at(x * 1.6 + p.seed, y * 1.6, z * 1.6)));
      if (q >= 1) continue;
      const turn = Math.atan2(dx * p.bx + dy * p.by + dz * p.bz, dx * p.tx + dy * p.ty + dz * p.tz) / (2 * Math.PI), count = 6 + floor2(p.seed) % 3, way = turn * count + 1.05 * smooth(0.04, 0.5, q) * n.at(x * 1.25 - p.seed, y * 1.25, z * 1.25) + 0.3 * n.at(cos3(turn * 6.2832) * 1.4 + p.seed, sin3(turn * 6.2832) * 1.4, 3);
      const spur = (v) => {
        const s = abs2(v - floor2(v) - 0.5) * 2;
        return 1 - (1 - s) * (1 - s) * (0.4 + 0.6 * (1 - s));
      };
      const own = 0.72 + 0.28 * sin3(floor2(way) * 5.1 + p.seed), fork2 = 0.46 + 0.16 * sin3(floor2(way) * 2.7 + p.seed), ridge = lerp(spur(way) * own, max3(spur(way) * 0.86 * own, spur(way * 2 + 0.5) * 0.94), smooth(fork2 - 0.12, fork2 + 0.12, q)), body = pow(1 - q, 1.15), deep = 0.5 * sin3(Math.PI * min3(1, q * 1.02 + 0.06)) * (1 - 0.35 * q);
      top = max3(top, p.h * max3(0, body * 1.05 - deep * (1 - ridge)));
    }
    return top;
  }
  /** One great ring of a mountain with a lake inside and an island in the middle of it. `low` is the land without it. */
  bowl(i, n, x, y, z, low) {
    const a = i * 3, base = this.base;
    let h = low;
    for (const p of this.features) {
      if (p.kind !== "bowl") continue;
      const dx = base[a] - p.x, dy = base[a + 1] - p.y, dz = base[a + 2] - p.z, d = hypot4(dx, dy, dz);
      if (d > p.r * 1.7) continue;
      const wob = n.at(x * 1.5 + p.seed, y * 1.5, z * 1.5), q = d / (p.r * (1 + 0.1 * wob)), rim2 = 0.74, crag = 1 + 0.28 * n.at(x * 2.3, y * 2.3 + p.seed, z * 2.3) + 0.12 * n.at(x * 5, y * 5, z * 5);
      const out = q > rim2 ? pow(clamp(1 - (q - rim2) / 0.86), 1.9) : smooth(0.46, rim2 - 0.03, q), wall = p.h * this.rise * crag * out, inside = smooth(rim2 - 0.02, 0.5, q);
      const isle = 1.75 * pow(clamp(1 - q / (0.27 + 0.06 * wob)), 0.7) - 0.85;
      h = lerp(low * smooth(rim2, 1.5, q) + wall, isle, inside);
    }
    return h;
  }
  /** Rings around a few middles, like raked gravel or a drop in a pond that stood still. */
  rings(i, n, x, y, z) {
    const a = i * 3, base = this.base;
    let best = 1e9, spot = null;
    for (const p of this.features) {
      if (p.kind !== "rings") continue;
      const d2 = hypot4(base[a] - p.x, base[a + 1] - p.y, base[a + 2] - p.z) / p.r;
      if (d2 < best) {
        best = d2;
        spot = p;
      }
    }
    if (!spot) return 0;
    const d = best * spot.r * (1 + 0.05 * n.at(x * 1.4 + spot.seed, y * 1.4, z * 1.4)), wave = 0.5 + 0.5 * cos3(d * 5.2);
    return spot.h * (wave * wave * 1.3 * (1 - 0.55 * smooth(0.5, 1.3, best)) + 0.9 * exp2(-d * d * 1.4));
  }
  /** Bowls and rims at a vertex, in meters before the height setting. */
  crater(i) {
    const a = i * 3, base = this.base;
    let h = 0;
    for (const p of this.features) {
      if (p.kind !== "crater") continue;
      const dx = base[a] - p.x, dy = base[a + 1] - p.y, dz = base[a + 2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > p.r * p.r * 3.2) continue;
      const q = sqrt3(d2) / p.r;
      const deep = p.h * min3(1.2, p.r * 0.42);
      if (q < 1) h = h * smooth(0.55, 1, q) + deep * (1.28 * smooth(0.3, 1, q) - 0.95 + (p.r > 2 ? 0.34 * exp2(-q * q * 42) : 0));
      else h += deep * 0.33 * exp2(-(q - 1) * 5.2);
    }
    return h;
  }
  #slopeOf(field, i, out) {
    const { near: near3 } = this.grid, base = this.base, up = this.up, a = i * 3;
    const ux = up[a], uy = up[a + 1], uz = up[a + 2];
    let tx, ty, tz;
    if (abs2(uy) < 0.9) {
      tx = uz;
      ty = 0;
      tz = -ux;
    } else {
      tx = 0;
      ty = -uz;
      tz = uy;
    }
    const l = 1 / hypot4(tx, ty, tz);
    tx *= l;
    ty *= l;
    tz *= l;
    const bx = uy * tz - uz * ty, by = uz * tx - ux * tz, bz = ux * ty - uy * tx;
    let xx = 1e-9, xy = 0, yy = 1e-9, xv = 0, yv = 0;
    const px = base[a], py = base[a + 1], pz = base[a + 2], v = field[i];
    for (let k = 0; k < 4; k++) {
      const j = near3[i * 4 + k], b = j * 3;
      const dx = base[b] - px, dy = base[b + 1] - py, dz = base[b + 2] - pz;
      const u = dx * tx + dy * ty + dz * tz, w = dx * bx + dy * by + dz * bz, dv = field[j] - v;
      xx += u * u;
      xy += u * w;
      yy += w * w;
      xv += u * dv;
      yv += w * dv;
    }
    const det = xx * yy - xy * xy || 1e-9;
    const gu = (xv * yy - yv * xy) / det, gw = (yv * xx - xv * xy) / det;
    out[0] = tx * gu + bx * gw;
    out[1] = ty * gu + by * gw;
    out[2] = tz * gu + bz * gw;
    return hypot4(gu, gw);
  }
  /** Slopes of a field, evened out a little between neighbors. */
  #slopes(field, list) {
    const { near: near3 } = this.grid, count = this.count, g = [0, 0, 0];
    if (!this.G || this.G.length !== count * 3) {
      this.G = new Float32Array(count * 3);
      this.G1 = new Float32Array(count * 3);
    }
    const { G, G1 } = this, wide2 = list ? this.#grow(Array.from(list), 1) : null, number = wide2 ? wide2.length : count;
    for (let q = 0; q < number; q++) {
      const i = wide2 ? wide2[q] : q;
      this.#slopeOf(field, i, g);
      G1[i * 3] = g[0];
      G1[i * 3 + 1] = g[1];
      G1[i * 3 + 2] = g[2];
    }
    const some = list ? list.length : count;
    for (let q = 0; q < some; q++) {
      const i = list ? list[q] : q, a = i * 3, b = near3[i * 4] * 3, c = near3[i * 4 + 1] * 3, d = near3[i * 4 + 2] * 3, e = near3[i * 4 + 3] * 3;
      for (let k = 0; k < 3; k++) G[a + k] = G1[a + k] * 0.4 + (G1[b + k] + G1[c + k] + G1[d + k] + G1[e + k]) * 0.15;
    }
    return G;
  }
  #carveRivers(field, amount2) {
    const E = this.E, g = [0, 0, 0], count = this.count;
    const half = lerp(0.14, 0.66, amount2) * pow(this.shape.size / 10, 0.4);
    const reach2 = lerp(0.9, 3.4, amount2) * this.rise;
    const next = this.scratch ||= new Float32Array(count);
    if (next.length !== count) this.scratch = new Float32Array(count);
    const out = this.scratch;
    const bare = this.shape.bare, up = this.up;
    for (let i = 0; i < count; i++) {
      out[i] = E[i];
      if (abs2(field[i]) > 0.5 || E[i] <= 0 || bare && bare(up[i * 3 + 1]) > 0) continue;
      const s = this.#slopeOf(field, i, g);
      const d = abs2(field[i]) / max3(0.03, s);
      if (d > half + 2.4) continue;
      const bed = (d - half) * 1.35 + max3(0, E[i] - reach2) * 2.2, soft3 = 0.55, k = max3(0, soft3 - abs2(bed - E[i])) / soft3;
      out[i] = max3(min3(bed, E[i]) - k * k * soft3 * 0.25 * smooth(0.1, 0.9, E[i]), -0.62);
      if (out[i] < 0) this.K[i] = 0;
    }
    E.set(out);
  }
  #raiseColumns(n, f, R) {
    const { base, E, count } = this;
    const g = f * 5.4;
    const from = Float32Array.from(E);
    const find = (x, y, z, hint) => this.#nearestBase(x, y, z, hint);
    for (let i = 0; i < count; i++) {
      if (from[i] <= -0.25) continue;
      const a = i * 3, x = base[a] / R * g, y = base[a + 1] / R * g, z = base[a + 2] / R * g;
      n.cells(x, y, z, 0.8);
      const gap = n.f2 - n.f1, id = n.id;
      const j = find(n.cx / g * R, n.cy / g * R, n.cz / g * R, i);
      const h = from[j];
      if (h <= 0) {
        E[i] = min3(from[i], -0.05);
        continue;
      }
      const top = max3(0.12, Math.round((h + id * 0.9) / 0.32) * 0.32);
      E[i] = top - 0.3 * (1 - smooth(0.02, 0.1, gap));
    }
  }
  // Basins at different heights, each with a rim that holds its water: it runs over from one into the next.
  #raisePools(n, f, R) {
    const { base, E, count } = this, g = f * 3.1, from = Float32Array.from(E), still = this.still = new Float32Array(count), up = this.up, bare = this.shape.bare;
    for (let i = 0; i < count; i++) {
      if (from[i] <= 0.02 || bare && bare(up[i * 3 + 1]) > 0) continue;
      const a = i * 3, x = base[a] / R * g, y = base[a + 1] / R * g, z = base[a + 2] / R * g;
      n.cells(x + 0.22 * n.at(x * 0.9, y * 0.9, z * 0.9), y + 0.22 * n.at(x * 0.9 + 7, y * 0.9, z * 0.9), z, 0.85);
      const gap = (n.f2 - n.f1) / g * R, id = n.id, j = this.#nearestBase(n.cx / g * R, n.cy / g * R, n.cz / g * R, i), h = from[j];
      if (h <= 0.1) {
        E[i] = min3(from[i], 0.1 + from[i] * 0.3);
        continue;
      }
      const top = max3(0.24, floor2((h + id * 0.16) / 0.27) * 0.27 + 0.05 * id), rim2 = smooth(0.34, 0.12, gap), dry1 = id > 0.86 ? 0 : 1;
      E[i] = top + 0.075 * rim2 * dry1 - 0.05 * smooth(0.3, 0.7, gap) * dry1;
      still[i] = smooth(0.3, 0.42, gap) * dry1;
    }
  }
  // Long walls of even width that wind around each other, like a maze that grew by itself.
  #raiseWalls(n, f, R) {
    const { base, E, count } = this, field = new Float32Array(count), g = [0, 0, 0], g12 = f * 1, lines2 = 2.3;
    for (let i = 0; i < count; i++) {
      const a = i * 3, x = base[a] / R * g12, y = base[a + 1] / R * g12, z = base[a + 2] / R * g12;
      field[i] = n.at(x + 13, y, z - 7) + 0.22 * n.at(x * 2.1, y * 2.1 + 5, z * 2.1);
    }
    const tall = 1.05 * this.rise;
    for (let i = 0; i < count; i++) {
      if (E[i] <= 0) continue;
      const slope2 = this.#slopeOf(field, i, g), k = field[i] * lines2, d = abs2(k - Math.round(k)) / lines2 / max3(slope2, 0.045), room2 = 0.5 / lines2 / max3(slope2, 0.045);
      const half = min3(0.42, room2 * 0.4);
      E[i] += tall * smooth(half + 0.2, half - 0.08, d) * smooth(0.05, 0.42, E[i]) * smooth(0.035, 0.09, slope2) * smooth(0.5, 0.8, room2);
    }
  }
  // ————— shaping by hand —————
  /** Adds one touch of the brush. Returns the vertices it changed. */
  #press(mark, touched) {
    const { tool, at: at2, amount: amount2 } = mark, R = this.shape.size, r = mark.radius * R;
    if (tool !== "raise" && tool !== "lower" && tool !== "smooth" && tool !== "level") return;
    const { base, E, delta } = this, x = at2[0] * R, y = at2[1] * R, z = at2[2] * R;
    const near3 = this.#inReach(x, y, z, r);
    let mean = 0, weight = 0;
    if (tool === "smooth" || tool === "level") {
      for (const i of near3) {
        const a = i * 3, d = hypot4(base[a] - x, base[a + 1] - y, base[a + 2] - z) / r;
        const w = tool === "level" ? d < 0.3 ? 1 : 0 : 1 - d;
        mean += (E[i] + delta[i]) * w;
        weight += w;
      }
      mean /= weight || 1;
    }
    for (const i of near3) {
      const a = i * 3, q = hypot4(base[a] - x, base[a + 1] - y, base[a + 2] - z) / r;
      const w = (1 - q * q) * (1 - q * q);
      const by = tool === "raise" ? amount2 * w : tool === "lower" ? -amount2 * w : (mean - E[i] - delta[i]) * w * min3(1, amount2);
      delta[i] += by;
      if (touched) {
        touched.push(i);
        if (this.keep[i] > 0) this.level[i] += by;
      }
    }
  }
  /** Applies a brush mark at once and reshapes only the land around it. */
  touch(mark) {
    const list = [];
    this.#press(mark, list);
    if (!list.length) return list;
    const ring = this.#grow(list, 3), wide2 = this.#grow(Array.from(ring), ROUNDS + 3);
    this.#loosen();
    this.#sculpt(ring);
    this.#align(this.#grow(Array.from(ring), 3));
    this.#normalsAround(wide2);
    this.#shade(wide2);
    this.marks.push(mark);
    return wide2;
  }
  #inReach(x, y, z, r) {
    const start = this.#nearestBase(x, y, z), { near: near3 } = this.grid, base = this.base;
    const seen = /* @__PURE__ */ new Set([start]), list = [start];
    for (let k = 0; k < list.length; k++) {
      for (let d = 0; d < 4; d++) {
        const j = near3[list[k] * 4 + d];
        if (seen.has(j)) continue;
        seen.add(j);
        const a = j * 3;
        if (hypot4(base[a] - x, base[a + 1] - y, base[a + 2] - z) < r) list.push(j);
      }
    }
    return list;
  }
  #grow(list, rounds) {
    const { near: near3 } = this.grid, seen = new Set(list);
    let edge = list;
    for (let r = 0; r < rounds; r++) {
      const next = [];
      for (const i of edge) for (let d = 0; d < 4; d++) {
        const j = near3[i * 4 + d];
        if (!seen.has(j)) {
          seen.add(j);
          next.push(j);
        }
      }
      edge = next;
    }
    return Int32Array.from(seen);
  }
  /** The vertex whose place at sea level is closest to a point. */
  #nearestBase(x, y, z, hint = -1) {
    const { near: near3 } = this.grid, base = this.base;
    let at2 = hint;
    if (at2 < 0) at2 = this.#hint(x, y, z);
    let best = 1e18;
    {
      const a = at2 * 3, dx = base[a] - x, dy = base[a + 1] - y, dz = base[a + 2] - z;
      best = dx * dx + dy * dy + dz * dz;
    }
    for (let guard = 0; guard < 4e3; guard++) {
      let go = -1;
      for (let d = 0; d < 4; d++) {
        const j = near3[at2 * 4 + d], a = j * 3;
        const dx = base[a] - x, dy = base[a + 1] - y, dz = base[a + 2] - z, q = dx * dx + dy * dy + dz * dz;
        if (q < best) {
          best = q;
          go = j;
        }
      }
      if (go < 0) break;
      at2 = go;
    }
    return at2;
  }
  // A small table from direction to a vertex nearby, so that searches start close.
  #hint(x, y, z) {
    if (!this.lookup || this.lookup.key !== this.shape.key) this.lookup = this.#makeLookup();
    const { table: table2, size, half } = this.lookup;
    const q = (v) => clamp(floor2((v + half) / (2 * half) * size), 0, size - 1);
    return table2[(q(x) * size + q(y)) * size + q(z)];
  }
  #makeLookup() {
    const size = 20, half = this.shape.reach * 1.15, table2 = new Int32Array(size ** 3).fill(-1), base = this.base;
    const q = (v) => clamp(floor2((v + half) / (2 * half) * size), 0, size - 1);
    const line3 = [];
    for (let i = 0; i < this.count; i++) {
      const key = (q(base[i * 3]) * size + q(base[i * 3 + 1])) * size + q(base[i * 3 + 2]);
      if (table2[key] < 0) {
        table2[key] = i;
        line3.push(key);
      }
    }
    for (let k = 0; k < line3.length; k++) {
      const key = line3[k], z = key % size, y = floor2(key / size) % size, x = floor2(key / size / size);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= size || Y >= size || Z >= size) continue;
        const to2 = (X * size + Y) * size + Z;
        if (table2[to2] < 0) {
          table2[to2] = table2[key];
          line3.push(to2);
        }
      }
    }
    return { key: this.shape.key, table: table2, size, half };
  }
  // ————— from elevation to a surface —————
  #sculpt(list) {
    const { base, up, E, delta, K, keep, level: level2, cut, pos, flat: flat2, height, dry, style, recipe } = this;
    const total = this.total ||= new Float32Array(this.count);
    if (total.length !== this.count) this.total = new Float32Array(this.count);
    const T = this.total;
    if (list) for (const i of list) T[i] = E[i] + delta[i];
    else for (let i = 0; i < this.count; i++) T[i] = E[i] + delta[i];
    const flood = recipe.ground.cover === "paddy" || style.pools ? 0.25 : 1;
    const steps = clamp(recipe.land.steps), s = style.step * lerp(0.8, 1.25, recipe.land.height);
    const wide2 = 0.21, half = wide2 * 0.58, take = 0.27, tread = 0.13;
    const n = this.noise, g = [0, 0, 0], G = this.#slopes(T, list), gap = this.spacing;
    const number = list ? list.length : this.count;
    const turns = style.swirl ? this.features : null, { near: near3 } = this.grid;
    for (let q = 0; q < number; q++) {
      const i = list ? list[q] : q, a = i * 3;
      const e = T[i];
      let bx = base[a], by = base[a + 1], bz = base[a + 2];
      const ux = up[a], uy = up[a + 1], uz = up[a + 2];
      let h = e, ox = 0, oy = 0, oz = 0;
      const bump = 0.075 * n.at(bx * 0.42, by * 0.42, bz * 0.42) + 0.035 * n.at(bx * 1.05 + 5, by * 1.05, bz * 1.05);
      g[0] = G[a];
      g[1] = G[a + 1];
      g[2] = G[a + 2];
      const slope2 = max3(1e-4, hypot4(g[0], g[1], g[2]));
      let over = 0.5001, other = -1;
      if (!dry) for (let d = 0; d < 4; d++) {
        const j = near3[i * 4 + d], f = T[j];
        if (e > 0 === f > 0) continue;
        const t = e / (e - f);
        if (t < over || t === over && j < other) {
          over = t;
          other = j;
        }
      }
      if (other >= 0) {
        const b = other * 3;
        bx += (base[b] - bx) * over;
        by += (base[b + 1] - by) * over;
        bz += (base[b + 2] - bz) * over;
        h = 0;
      } else if ((e > 0 || dry) && steps > 0.01 && !style.columns && !style.pools) {
        let k = e / s, k0 = K[i];
        if (turns) {
          let bestD = 1e9, best = null;
          for (const p of turns) {
            const d = hypot4(bx - p.x, by - p.y, bz - p.z) / p.r;
            if (d < bestD) {
              bestD = d;
              best = p;
            }
          }
          if (best) {
            let tx, ty, tz;
            if (abs2(best.uy) < 0.9) {
              tx = best.uz;
              ty = 0;
              tz = -best.ux;
            } else {
              tx = 0;
              ty = -best.uz;
              tz = best.uy;
            }
            const l = 1 / hypot4(tx, ty, tz);
            tx *= l;
            ty *= l;
            tz *= l;
            const cx = best.uy * tz - best.uz * ty, cy = best.uz * tx - best.ux * tz, cz = best.ux * ty - best.uy * tx;
            const dx = bx - best.x, dy = by - best.y, dz = bz - best.z;
            const angle = Math.atan2(dx * cx + dy * cy + dz * cz, dx * tx + dy * ty + dz * tz);
            k0 = 0;
            k += best.spin * angle / (2 * Math.PI) + 0.5;
            const base0 = floor2(k);
            const w0 = clamp(wide2 * slope2 / s, 0.03, 0.7);
            const f02 = k - base0, up0 = f02 < 1 - w0 ? 0 : smooth(0, 1, (f02 - 1 + w0) / w0);
            const ramp = best.spin * angle / (2 * Math.PI) + 0.5;
            h = max3(0.02, s * (base0 + up0 - ramp + 0.12));
            h = lerp(e, h, steps * smooth(0, 0.35 * s, e));
          }
        }
        if (!turns) {
          k += k0;
          const w = clamp(wide2 * slope2 / s, 0.03, 0.8);
          let cell = floor2(k), part = k - cell;
          const centre = 1 - w / 2, reach2 = min3(0.6, 0.46 * s / slope2);
          let x = (part - centre) * s / slope2;
          const lower = (part + 1 - centre) * s / slope2;
          if (abs2(lower) < abs2(x)) x = lower;
          let lip = 0;
          if (reach2 > take + 0.02 && abs2(x) < reach2) {
            const m = abs2(x), moved = m < take ? m * half / take : half + (m - take) * (reach2 - half) / (reach2 - take);
            const go = (sign2(x) * moved - x) * steps * smooth(gap * 2.4, gap * 4.6, s / slope2);
            bx += g[0] / slope2 * go;
            by += g[1] / slope2 * go;
            bz += g[2] / slope2 * go;
            part += go * slope2 / s;
            if (part >= 1) {
              part -= 1;
              cell += 1;
            } else if (part < 0) {
              part += 1;
              cell -= 1;
            }
            x += go;
          }
          if (x > -half && x < 0) lip = -0.05 * (1 - abs2(x + half * 0.5) / (half * 0.5));
          else if (x >= 0 && x < half) lip = 0.085 * (x / half);
          else if (x >= half && x < half + 0.3) lip = 0.085 * (1 - (x - half) / 0.3);
          const profile = (p) => p < 1 - w ? tread * p / (1 - w) : tread + (1 - tread) * smooth(0, 1, (p - 1 + w) / w);
          const floorAt = k0 > 0 ? s * profile(k0 - floor2(k0)) : 0;
          const stepped = s * (cell + profile(part)) - floorAt;
          const fine = steps * smooth(gap * 2.4, gap * 4.6, s / slope2);
          h = lerp(e * 0.92, max3(dry ? -9 : 0.01, stepped), fine);
          const lean = lip * fine * smooth(0.1, 0.4, h) / slope2;
          ox = -g[0] * lean;
          oy = -g[1] * lean;
          oz = -g[2] * lean;
        }
      }
      if (e > 0 || dry) h += bump * flood * smooth(0, 0.35, h) * (1 - keep[i]);
      if (keep[i] > 0) h = lerp(h, level2[i], keep[i]);
      if (cut[i] > 0) h -= cut[i];
      flat2[a] = bx;
      flat2[a + 1] = by;
      flat2[a + 2] = bz;
      pos[a] = bx + ux * h + ox;
      pos[a + 1] = by + uy * h + oy;
      pos[a + 2] = bz + uz * h + oz;
      height[i] = h;
    }
  }
  // A single point that stands above all but one of the eight around it is too small for the mesh: it would look like a tooth.
  #trim() {
    const { E, count } = this, eight = eightAround(this.grid), slack = this.spacing * 0.3, from = new Float32Array(count);
    for (let pass = 0; pass < 2; pass++) {
      from.set(E);
      for (let i = 0, o = 0; i < count; i++, o += 8) {
        const e = from[i];
        let high = -1e9, second = -1e9, low = 1e9, next = 1e9;
        for (let k = 0; k < 8; k++) {
          const v = from[eight[o + k]];
          if (v > high) {
            second = high;
            high = v;
          } else if (v > second) second = v;
          if (v < low) {
            next = low;
            low = v;
          } else if (v < next) next = v;
        }
        if (e > second + slack) E[i] = second > 0 === e > 0 || this.dry ? second + slack : max3(4e-3, second + slack);
        else if (e > 0 && next > 0 && e < next - slack) E[i] = next - slack;
      }
    }
  }
  // Points along a rim line up with their neighbors on the same rim, so that edges run smoothly whichever way they cross the
  // grid. A terrace that is only one point wide comes down. `rims` remembers who lines up with whom, `loose` where they were
  // before: the brush starts again from there.
  #align(list) {
    const { pos, flat: flat2, height, up, keep, cut, count, dry } = this, eight = eightAround(this.grid);
    const bends = this.bends = this.bends?.length === count ? this.bends.fill(9) : new Float32Array(count).fill(9);
    const bend = (i) => {
      if (bends[i] !== 9) return bends[i];
      const a = i * 3, o = i * 8;
      let b = 0;
      for (let k = 0; k < 8; k++) {
        const j = eight[o + k] * 3, x = pos[j] - pos[a], y = pos[j + 1] - pos[a + 1], z = pos[j + 2] - pos[a + 2];
        b -= (x * up[a] + y * up[a + 1] + z * up[a + 2]) / (hypot4(x, y, z) + 1e-6);
      }
      return bends[i] = b / 8;
    };
    const free = (i) => keep[i] < 0.02 && cut[i] === 0 && (dry || height[i] > 0.1), rims = [], cuts = /* @__PURE__ */ new Map(), d = new Float32Array(32), slack = this.spacing * 0.45, again = list && this.rims ? new Uint8Array(count) : null;
    if (again) {
      for (const i of list) again[i] = 1;
      const { rims: old } = this;
      for (let k = 0; k < old.length; k += 3) if (!again[old[k]]) {
        rims.push(old[k], old[k + 1], old[k + 2]);
        if (old[k] === old[k + 1]) cuts.set(old[k], this.tops.get(old[k]));
      }
    }
    for (let q = 0, n4 = again ? list.length : count; q < n4; q++) {
      const i = again ? list[q] : q;
      if (!free(i)) continue;
      const b = bend(i);
      if (b < 0.16 && b > -0.16) continue;
      const a = i * 3, o = i * 8, s = b < 0 ? -1 : 1;
      if (b > 0.3) {
        let high = -1e9, second = -1e9;
        for (let k = 0; k < 8; k++) {
          const v = height[eight[o + k]];
          if (v > high) {
            second = high;
            high = v;
          } else if (v > second) second = v;
        }
        if (height[i] > second + slack && second > 0) {
          rims.push(i, i, i);
          cuts.set(i, second + slack);
          continue;
        }
      }
      let best = -0.25, one = -1, two = -1;
      for (let k = 0; k < 8; k++) {
        const j = eight[o + k], c = j * 3, x = pos[c] - pos[a], y = pos[c + 1] - pos[a + 1], z = pos[c + 2] - pos[a + 2], l = hypot4(x, y, z) + 1e-6, rise = (x * up[a] + y * up[a + 1] + z * up[a + 2]) / l, e = k * 4;
        d[e] = x / l;
        d[e + 1] = y / l;
        d[e + 2] = z / l;
        d[e + 3] = rise < 0.45 && rise > -0.45 && free(j) && bend(j) * s > 0.12 ? 1 : 0;
        if (!d[e + 3]) continue;
        for (let m = 0; m < k; m++) {
          const f = m * 4;
          if (!d[f + 3]) continue;
          const turn = d[e] * d[f] + d[e + 1] * d[f + 1] + d[e + 2] * d[f + 2];
          if (turn < best) {
            best = turn;
            one = eight[o + m];
            two = j;
          }
        }
      }
      if (one >= 0) rims.push(i, one, two);
    }
    const all = this.rims = Int32Array.from(rims), n = all.length / 3, loose = this.loose = new Float32Array(n * 7), next = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const i = all[k * 3], a = i * 3, o = k * 7;
      for (let e = 0; e < 3; e++) {
        loose[o + e] = pos[a + e];
        loose[o + 3 + e] = flat2[a + e];
      }
      loose[o + 6] = height[i];
    }
    this.tops = cuts;
    for (const [i, h] of cuts) {
      const a = i * 3, low = height[i] - h;
      pos[a] -= up[a] * low;
      pos[a + 1] -= up[a + 1] * low;
      pos[a + 2] -= up[a + 2] * low;
    }
    for (let round16 = 0; round16 < ROUNDS; round16++) {
      for (let k = 0; k < n; k++) {
        const a = all[k * 3] * 3, b = all[k * 3 + 1] * 3, c = all[k * 3 + 2] * 3;
        for (let e = 0; e < 3; e++) next[k * 3 + e] = pos[a + e] * 0.5 + (pos[b + e] + pos[c + e]) * 0.25;
      }
      for (let k = 0; k < n; k++) {
        const a = all[k * 3] * 3;
        pos[a] = next[k * 3];
        pos[a + 1] = next[k * 3 + 1];
        pos[a + 2] = next[k * 3 + 2];
      }
    }
    for (let k = 0; k < n; k++) {
      const i = all[k * 3], a = i * 3, o = k * 7, x = pos[a] - loose[o], y = pos[a + 1] - loose[o + 1], z = pos[a + 2] - loose[o + 2], h = x * up[a] + y * up[a + 1] + z * up[a + 2];
      height[i] += h;
      flat2[a] += x - up[a] * h;
      flat2[a + 1] += y - up[a + 1] * h;
      flat2[a + 2] += z - up[a + 2] * h;
    }
  }
  #loosen() {
    const { rims, loose, pos, flat: flat2, height } = this;
    if (!rims) return;
    for (let k = 0; k < rims.length / 3; k++) {
      const i = rims[k * 3], a = i * 3, o = k * 7;
      for (let e = 0; e < 3; e++) {
        pos[a + e] = loose[o + e];
        flat2[a + e] = loose[o + 3 + e];
      }
      height[i] = loose[o + 6];
    }
  }
  #normalsAround(list) {
    const { near: near3 } = this.grid, { pos, nor, up } = this;
    for (const i of list) {
      const a = i * 3, n02 = near3[i * 4] * 3, n12 = near3[i * 4 + 1] * 3, n22 = near3[i * 4 + 2] * 3, n32 = near3[i * 4 + 3] * 3;
      const ux = pos[n02] - pos[n12], uy = pos[n02 + 1] - pos[n12 + 1], uz = pos[n02 + 2] - pos[n12 + 2];
      const vx = pos[n22] - pos[n32], vy = pos[n22 + 1] - pos[n32 + 1], vz = pos[n22 + 2] - pos[n32 + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const s = x * up[a] + y * up[a + 1] + z * up[a + 2] < 0 ? -1 : 1, l = s / (hypot4(x, y, z) || 1);
      nor[a] = x * l;
      nor[a + 1] = y * l;
      nor[a + 2] = z * l;
    }
  }
  // How much sky each vertex sees, from the heights around it.
  #shade(list) {
    const { near: near3 } = this.grid, { far: far3, pos, up, info, path, wet, still, keep, height, coast } = this, soaked = still || this.recipe.ground.cover === "paddy";
    if (!soaked) this.film = null;
    else if (this.film?.length !== this.count) this.film = new Uint8Array(this.count);
    const { film } = this, number = list ? list.length : this.count;
    for (let q = 0; q < number; q++) {
      const i = list ? list[q] : q, a = i * 3;
      const px = pos[a], py = pos[a + 1], pz = pos[a + 2], ux = up[a], uy = up[a + 1], uz = up[a + 2];
      let hidden = 0, bend = 0;
      for (let d = 0; d < 4; d++) {
        let rise = 0;
        for (let s = 0; s < 4; s++) {
          const j = (s === 0 ? near3[i * 4 + d] : far3[i * 12 + d * 3 + s - 1]) * 3;
          const dx = pos[j] - px, dy = pos[j + 1] - py, dz = pos[j + 2] - pz;
          const l = hypot4(dx, dy, dz) + 0.05, h = dx * ux + dy * uy + dz * uz;
          rise = max3(rise, h / l);
          if (s < 2) bend -= h / l;
        }
        hidden += rise;
      }
      const q4 = i * 4;
      info[q4] = 255 * (1 - min3(1, hidden * 0.36));
      info[q4 + 1] = 255 * clamp(bend * 0.42 - 0.06);
      info[q4 + 2] = 255 * clamp(path[i]);
      info[q4 + 3] = 255 * clamp(wet[i]);
      if (film) {
        const level2 = this.nor[a] * ux + this.nor[a + 1] * uy + this.nor[a + 2] * uz, open = (1 - keep[i]) * (1 - clamp(path[i] * 4)) * (1 - clamp(wet[i] * 3)) * smooth(0.06, 0.2, height[i]);
        film[i] = 255 * open * (still ? still[i] * smooth(0.95, 0.985, level2) : smooth(0.945, 0.975, level2) * smooth(0.5, 0.25, info[q4 + 1] / 255) * smooth(0.35, 0.6, info[q4] / 255) * (this.dry ? 1 : smooth(0.3, 0.6, coast[i])));
      }
    }
  }
  // Distance to the shoreline along the ground: positive on land, negative at sea.
  #measureCoast() {
    const { near: near3 } = this.grid, { height, base, coast, source, count } = this;
    const line3 = [];
    source.fill(-1);
    coast.fill(99);
    if (!this.dry) {
      for (let i = 0; i < count; i++) {
        const h = height[i];
        if (h === 0) {
          source[i] = i;
          coast[i] = 0;
          line3.push(i);
          continue;
        }
        for (let d = 0; d < 4; d++) {
          const f = height[near3[i * 4 + d]];
          if (f !== 0 && f > 0 !== h > 0) {
            source[i] = i;
            coast[i] = 0;
            line3.push(i);
            break;
          }
        }
      }
    }
    for (let k = 0; k < line3.length; k++) {
      const i = line3[k], s = source[i], sa = s * 3;
      for (let d = 0; d < 4; d++) {
        const j = near3[i * 4 + d], a = j * 3;
        const far3 = hypot4(base[a] - base[sa], base[a + 1] - base[sa + 1], base[a + 2] - base[sa + 2]);
        if (far3 < coast[j] - 1e-4) {
          if (source[j] < 0 || coast[j] - far3 > 0.02) line3.push(j);
          coast[j] = far3;
          source[j] = s;
        }
      }
      if (line3.length > count * 6) break;
    }
    for (let i = 0; i < count; i++) if (height[i] <= 0 && !this.dry) coast[i] = -coast[i];
  }
  // ————— questions about the ground —————
  /**
   * The exact surface above or below a point.
   * Returns { point, normal, up, height, vertex } in planet space. Pass `out` to avoid garbage.
   */
  ground(x, y, z, out = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 }) {
    const { shape, pos, nor, flat: flat2 } = this, { near: near3 } = this.grid, up = out.up;
    let bx = x, by = y, bz = z;
    if (shape.plain) {
      const l = shape.size / (hypot4(x, y, z) || 1);
      bx = x * l;
      by = y * l;
      bz = z * l;
      shape.up(bx, by, bz, up);
    } else {
      for (let k = 0; k < 3; k++) {
        const d = shape.distance(bx, by, bz);
        shape.up(bx, by, bz, up);
        bx -= up[0] * d;
        by -= up[1] * d;
        bz -= up[2] * d;
        if (abs2(d) < 2e-3) break;
      }
    }
    let at2 = this.#nearestBase(bx, by, bz), best = 1e18;
    {
      const a = at2 * 3;
      best = (flat2[a] - bx) ** 2 + (flat2[a + 1] - by) ** 2 + (flat2[a + 2] - bz) ** 2;
    }
    for (let guard = 0; guard < 50; guard++) {
      let go = -1;
      for (let d = 0; d < 4; d++) {
        const j = near3[at2 * 4 + d], a = j * 3, q = (flat2[a] - bx) ** 2 + (flat2[a + 1] - by) ** 2 + (flat2[a + 2] - bz) ** 2;
        if (q < best) {
          best = q;
          go = j;
        }
      }
      if (go < 0) break;
      at2 = go;
    }
    out.vertex = at2;
    const ux = up[0], uy = up[1], uz = up[2];
    let top = -1e9, wa = 0, wb = 0, wc = 0, ia = at2, ib = at2, ic = at2;
    const test = (i, j, k) => {
      const a = i * 3, b = j * 3, c = k * 3;
      const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
      const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
      const px = uy * e2z - uz * e2y, py = uz * e2x - ux * e2z, pz = ux * e2y - uy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (abs2(det) < 1e-12) return;
      const inv = 1 / det, tx = bx - pos[a], ty = by - pos[a + 1], tz = bz - pos[a + 2];
      const u = (tx * px + ty * py + tz * pz) * inv;
      if (u < -1e-4 || u > 1.0001) return;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
      const v = (ux * qx + uy * qy + uz * qz) * inv;
      if (v < -1e-4 || u + v > 1.0001) return;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t > top) {
        top = t;
        wa = 1 - u - v;
        wb = u;
        wc = v;
        ia = i;
        ib = j;
        ic = k;
      }
    };
    this.#eachCellAround(at2, test);
    if (top < -1e8) {
      const a = at2 * 3;
      top = this.height[at2];
      out.normal[0] = nor[a];
      out.normal[1] = nor[a + 1];
      out.normal[2] = nor[a + 2];
    } else {
      const a = ia * 3, b = ib * 3, c = ic * 3;
      let nx = nor[a] * wa + nor[b] * wb + nor[c] * wc, ny = nor[a + 1] * wa + nor[b + 1] * wb + nor[c + 1] * wc, nz = nor[a + 2] * wa + nor[b + 2] * wb + nor[c + 2] * wc;
      const l = 1 / (hypot4(nx, ny, nz) || 1);
      out.normal[0] = nx * l;
      out.normal[1] = ny * l;
      out.normal[2] = nz * l;
    }
    out.height = top;
    out.point[0] = bx + ux * top;
    out.point[1] = by + uy * top;
    out.point[2] = bz + uz * top;
    return out;
  }
  #eachCellAround(at2, test) {
    if (!this.around) this.around = this.grid.around ||= cellsAround(this.grid);
    if (this.around.count !== this.count) this.around = this.grid.around ||= cellsAround(this.grid);
    const { cells: cells2 } = this.grid, { start, list } = this.around, { near: near3 } = this.grid, { pos } = this;
    const far3 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
    const visit = (v) => {
      for (let k = start[v]; k < start[v + 1]; k++) {
        const c = list[k] * 4, i = cells2[c], j = cells2[c + 1], m = cells2[c + 2], n = cells2[c + 3];
        if (far3(i, m) <= far3(j, n)) {
          test(i, j, m);
          test(i, m, n);
        } else {
          test(i, j, n);
          test(j, m, n);
        }
      }
    };
    visit(at2);
    for (let d = 0; d < 4; d++) visit(near3[at2 * 4 + d]);
  }
  /** Where a straight line first meets the ground, or null. Used for pointing with a mouse or finger. */
  raycast(ox, oy, oz, dx, dy, dz, far3 = 400) {
    const reach2 = this.shape.reach + 9;
    const b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - reach2 * reach2, disc = b * b - c;
    if (disc < 0) return null;
    let t = max3(0, -b - sqrt3(disc));
    const end = min3(far3, -b + sqrt3(disc));
    const hit = this.rayHit ||= { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 };
    let last = t, above = 1;
    for (let k = 0; k < 400 && t < end; k++) {
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      const d = this.shape.distance(x, y, z);
      if (d > 7) {
        last = t;
        t += max3(0.1, d - 6.5);
        continue;
      }
      this.ground(x, y, z, hit);
      const surface = max3(hit.height, this.dry ? -99 : 0);
      above = d - surface;
      if (above <= 0) {
        for (let s = 0; s < 10; s++) {
          const mid = (last + t) / 2, X = ox + dx * mid, Y = oy + dy * mid, Z = oz + dz * mid;
          this.ground(X, Y, Z, hit);
          if (this.shape.distance(X, Y, Z) - max3(hit.height, this.dry ? -99 : 0) <= 0) t = mid;
          else last = mid;
        }
        this.ground(ox + dx * t, oy + dy * t, oz + dz * t, hit);
        return { ...hit, point: [...hit.point], normal: [...hit.normal], up: [...hit.up], distance: t, water: !this.dry && hit.height < 0 };
      }
      last = t;
      t += max3(0.05, above * 0.55);
    }
    return null;
  }
  /** A place on the surface from three numbers 0..1, the same at every level of detail. Returns the point at sea level. */
  spot(a, b, c, out = [0, 0, 0]) {
    const { grid: grid3, base } = this;
    let ids2, tu, tv;
    if (grid3.kind === "ring") {
      const u = a * grid3.nu, v = b * grid3.nv, i = floor2(u) % grid3.nu, j = floor2(v) % grid3.nv, k = (i + 1) % grid3.nu, l = (j + 1) % grid3.nv;
      tu = u - floor2(u);
      tv = v - floor2(v);
      ids2 = [i * grid3.nv + j, k * grid3.nv + j, i * grid3.nv + l, k * grid3.nv + l];
    } else {
      const f = min3(5, floor2(c * 6)), m = grid3.n + 1, u = a * grid3.n, v = b * grid3.n, i = min3(grid3.n - 1, floor2(u)), j = min3(grid3.n - 1, floor2(v)), o = f * m * m + j * m + i;
      tu = u - i;
      tv = v - j;
      ids2 = [grid3.faceMap[o], grid3.faceMap[o + 1], grid3.faceMap[o + m], grid3.faceMap[o + m + 1]];
    }
    const w = [(1 - tu) * (1 - tv), tu * (1 - tv), (1 - tu) * tv, tu * tv];
    out[0] = out[1] = out[2] = 0;
    for (let k = 0; k < 4; k++) for (let q = 0; q < 3; q++) out[q] += base[ids2[k] * 3 + q] * w[k];
    return out;
  }
  /** How crowded the mesh is at a vertex, against its average. Used to spread things evenly. */
  share(i) {
    const { near: near3 } = this.grid, { base, spacing } = this, a = i * 3, b = near3[i * 4] * 3, c = near3[i * 4 + 2] * 3;
    return hypot4(base[a] - base[b], base[a + 1] - base[b + 1], base[a + 2] - base[b + 2]) * hypot4(base[a] - base[c], base[a + 1] - base[c + 1], base[a + 2] - base[c + 2]) / (spacing * spacing);
  }
  // ————— moving a finished terrain to another thread —————
  /** Everything another Terrain needs to answer questions about this ground. `shape` is left out when it did not change. */
  pack(withShape = true) {
    const out = { count: this.count, dry: this.dry, spacing: this.spacing, recipe: this.recipe };
    for (const k of packed) out[k] = this[k];
    if (withShape) {
      out.base = this.base;
      out.up = this.up;
    }
    return out;
  }
  /** Takes over what pack() gave. */
  adopt(data) {
    const { recipe } = data, s = recipe.shape, key = JSON.stringify([s, this.detail]);
    if (this.shapeKey !== key) {
      this.shape = new Shape({ ...s, seed: s.seed ?? recipe.seed });
      this.grid = gridFor(this.shape, this.detail);
      this.shapeKey = key;
      this.lookup = null;
      this.far = walks(this.grid);
    }
    if (this.count !== data.count) this.riverField = this.scratch = this.total = this.G = this.G1 = this.around = this.bends = null;
    this.count = data.count;
    this.dry = data.dry;
    this.spacing = data.spacing;
    this.recipe = recipe;
    for (const k of [...packed, "base", "up"]) if (data[k]) this[k] = data[k];
    this.style = landStyles[recipe.land.style] || landStyles.meadow;
    const seed2 = mix2(recipe.seed, recipe.land.seed);
    if (this.noiseSeed !== seed2) {
      this.noise = new Noise(`land ${seed2}`);
      this.noiseSeed = seed2;
    }
    this.marks = (recipe.marks || []).slice();
    return this;
  }
  /** Exact extra access for other builders (places, plants). */
  nearest(x, y, z) {
    return this.#nearestBase(x, y, z);
  }
  within(x, y, z, r) {
    return this.#inReach(x, y, z, r);
  }
};
var packed = ["pos", "nor", "flat", "height", "coast", "path", "wet", "info", "film", "still", "glow", "E", "delta", "K", "keep", "level", "cut", "features", "rims", "loose", "tops"];
var ROUNDS = 4;
function cellsAround(grid3) {
  const { cells: cells2, count } = grid3, start = new Uint32Array(count + 1);
  for (let c = 0; c < cells2.length; c++) start[cells2[c] + 1]++;
  for (let i = 0; i < count; i++) start[i + 1] += start[i];
  const list = new Uint32Array(cells2.length), fill = start.slice();
  for (let c = 0; c < cells2.length; c++) list[fill[cells2[c]]++] = c >> 2;
  return { count, start, list };
}

// src/core/color.js
var toLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
var toGamma = (c) => c <= 31308e-7 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
function linear(hex2) {
  const v = parseInt(hex2.slice(1), 16);
  return [toLinear((v >> 16 & 255) / 255), toLinear((v >> 8 & 255) / 255), toLinear((v & 255) / 255)];
}
function hexOf([r, g, b]) {
  const q = (c) => Math.round(clamp(toGamma(clamp(c))) * 255).toString(16).padStart(2, "0");
  return `#${q(r)}${q(g)}${q(b)}`;
}
function toLab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
}
function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ];
}
function blend(a, b, t) {
  const x = toLab(linear(a)), y = toLab(linear(b));
  return hexOf(fromLab([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]));
}
function shift(hex2, { light = 0, strong = 1, turn = 0 }) {
  const [L, a, b] = toLab(linear(hex2));
  const c = Math.hypot(a, b) * strong, h = Math.atan2(b, a) + turn * Math.PI / 180;
  return hexOf(fromLab([clamp(L + light), Math.cos(h) * c, Math.sin(h) * c]));
}

// src/core/palettes.js
var slots = [
  "grass",
  "grassLight",
  "grassDeep",
  "grassAlt",
  "rock",
  "rockLight",
  "rockDeep",
  "rockBand",
  "sand",
  "sandWet",
  "path",
  "snow",
  "bed",
  "shallow",
  "deep",
  "foam",
  "leaf",
  "leafLight",
  "leafDeep",
  "bloom",
  "bloomLight",
  "bloomDeep",
  "pine",
  "pineLight",
  "pineDeep",
  "trunk",
  "trunkLight",
  "flowerA",
  "flowerB",
  "flowerC",
  "wall",
  "wallDeep",
  "roof",
  "roofLight",
  "roofAlt",
  "wood",
  "woodLight",
  "stone",
  "stoneLight",
  "metal",
  "glow",
  "cap",
  "capLight",
  "stem",
  "crystal",
  "crystalLight",
  "white",
  "dark",
  "brass",
  "brassLight"
];
var airSlots = ["sun", "sky", "dusk", "night", "shade", "cloud", "cloudShade", "space", "nebulaA", "nebulaB", "nebulaC", "star", "ring", "ringAlt", "moon", "moonDeep"];
var written = {
  clover: {
    label: "Clover",
    grass: "#6aa650",
    grassLight: "#b2cd6d",
    grassAlt: "#88b96e",
    rock: "#a9785a",
    rockLight: "#e2b98a",
    sand: "#f1dcae",
    path: "#dcbb8a",
    bed: "#d3c795",
    shallow: "#66cfc2",
    deep: "#176585",
    leaf: "#4d9447",
    leafLight: "#acd25f",
    bloom: "#ee9fb2",
    bloomLight: "#ffdadf",
    pine: "#2f7759",
    trunk: "#7c5743",
    flowerA: "#ffd763",
    flowerB: "#fbf4ff",
    flowerC: "#f2808f",
    wall: "#f8ecd4",
    roof: "#d8624f",
    roofAlt: "#3f81a5",
    wood: "#9a6d4b",
    stone: "#a7a396",
    glow: "#ffcb6b",
    cap: "#e05a4d",
    stem: "#f6e6cd",
    crystal: "#7fdfe2",
    sun: "#fff0d2",
    sky: "#8ecdf0",
    dusk: "#ffb184",
    night: "#27406f",
    cloudShade: "#a8c4df",
    space: "#06131f",
    nebulaA: "#0f4d63",
    nebulaB: "#2c5f86",
    nebulaC: "#c98f7a",
    ring: "#ecdcba",
    ringAlt: "#9fcad0",
    moon: "#d9d3c4"
  },
  lagoon: {
    label: "Lagoon",
    grass: "#86b944",
    grassLight: "#d0de6c",
    grassAlt: "#a4cb62",
    rock: "#cfa67d",
    rockLight: "#f8e2bd",
    sand: "#fdeecd",
    path: "#f3d9a6",
    bed: "#f0e2b0",
    shallow: "#74e6d2",
    deep: "#0c78a0",
    leaf: "#3a9558",
    leafLight: "#a6d763",
    bloom: "#ff8d78",
    bloomLight: "#ffcdb8",
    pine: "#2c8067",
    trunk: "#a57f5b",
    flowerA: "#ffcf5a",
    flowerB: "#fff6ee",
    flowerC: "#ff7f75",
    wall: "#fbf1dd",
    roof: "#e4a94c",
    roofAlt: "#3da0a8",
    wood: "#b88a5c",
    stone: "#c9bda6",
    glow: "#ffd27a",
    cap: "#ff7a68",
    stem: "#fdebd2",
    crystal: "#7fe9dc",
    sun: "#fff3d6",
    sky: "#96def0",
    dusk: "#ffb49c",
    night: "#1d4a70",
    cloudShade: "#a6d0dd",
    space: "#03171c",
    nebulaA: "#0d5f66",
    nebulaB: "#1f7f86",
    nebulaC: "#e0a58a",
    ring: "#fbe6c4",
    ringAlt: "#8fdcd0",
    moon: "#e8dfca"
  },
  frost: {
    label: "Frost",
    grass: "#d8e6f0",
    grassLight: "#ffffff",
    grassAlt: "#c3d8e8",
    rock: "#6d86a6",
    rockLight: "#b4cbe2",
    sand: "#cbd9e6",
    path: "#b3c6da",
    bed: "#9fc0d4",
    shallow: "#93d9e8",
    deep: "#1d5b8c",
    leaf: "#6fa6a0",
    leafLight: "#dff2f0",
    bloom: "#a9cdf5",
    bloomLight: "#eef6ff",
    pine: "#2c6a72",
    pineLight: "#e8f3f8",
    trunk: "#5e5660",
    flowerA: "#ffd98a",
    flowerB: "#ffffff",
    flowerC: "#e58a92",
    wall: "#efe6dc",
    roof: "#c5483f",
    roofAlt: "#3c6794",
    wood: "#7a5a4c",
    stone: "#8fa0b4",
    glow: "#ffb65a",
    cap: "#c9504c",
    stem: "#f2efe9",
    crystal: "#a4ecff",
    sun: "#fff2dc",
    sky: "#bfe2ff",
    dusk: "#ffc3c6",
    night: "#23396d",
    cloudShade: "#a9bfe0",
    space: "#060d20",
    nebulaA: "#1b4475",
    nebulaB: "#2f7690",
    nebulaC: "#7fb8c9",
    ring: "#e6f3fb",
    ringAlt: "#a9cdea",
    moon: "#dfe7ee"
  },
  ember: {
    label: "Ember",
    grass: "#5d5b62",
    grassLight: "#a39a92",
    grassAlt: "#75706f",
    rock: "#33323c",
    rockLight: "#6f6871",
    sand: "#7f7672",
    path: "#a5988b",
    bed: "#5a2f2a",
    shallow: "#ffa838",
    deep: "#cf3a1c",
    foam: "#ffe2a0",
    leaf: "#c4523a",
    leafLight: "#f2a053",
    bloom: "#ef7f4a",
    bloomLight: "#ffd08a",
    pine: "#5f4a44",
    trunk: "#4a3835",
    flowerA: "#ffcf6a",
    flowerB: "#ffe9d0",
    flowerC: "#ff8a5a",
    wall: "#d9c3ae",
    roof: "#8f3f38",
    roofAlt: "#5a6470",
    wood: "#6a4a3e",
    stone: "#776a6c",
    glow: "#ffb95a",
    cap: "#e8643a",
    stem: "#ecd5bf",
    crystal: "#ffa15e",
    sun: "#fff0dc",
    sky: "#c9c3cb",
    dusk: "#ff8a5e",
    night: "#28324c",
    cloudShade: "#9a9fb0",
    space: "#080c14",
    nebulaA: "#1d3444",
    nebulaB: "#5e302b",
    nebulaC: "#e08a52",
    ring: "#d9c3b0",
    ringAlt: "#8a7a80",
    moon: "#b9b0ab"
  },
  sorbet: {
    label: "Sorbet",
    grass: "#93d8b6",
    grassLight: "#dcf6d6",
    grassAlt: "#b6e6c0",
    rock: "#eba79b",
    rockLight: "#ffe3d2",
    sand: "#fff1d8",
    path: "#ffdcbc",
    bed: "#fff0cf",
    shallow: "#a8e8ee",
    deep: "#559fcc",
    leaf: "#ef98ab",
    leafLight: "#ffd6d8",
    bloom: "#ffd58a",
    bloomLight: "#fff3cf",
    pine: "#7cc6ae",
    trunk: "#b98d7e",
    flowerA: "#fff0a6",
    flowerB: "#ffffff",
    flowerC: "#ff9aa2",
    wall: "#fff6e8",
    roof: "#ee7f88",
    roofAlt: "#7fb6dd",
    wood: "#d3a58c",
    stone: "#d9cfc6",
    glow: "#ffdc94",
    cap: "#ff8f96",
    stem: "#fff3e4",
    crystal: "#b7f0ee",
    sun: "#fff4e2",
    sky: "#c2eaf6",
    dusk: "#ffcbb8",
    night: "#3a4f86",
    cloudShade: "#bcd3e8",
    space: "#142039",
    nebulaA: "#3f6796",
    nebulaB: "#5f93b5",
    nebulaC: "#f0b2ae",
    ring: "#ffe9d4",
    ringAlt: "#b9e4de",
    moon: "#fbeee0"
  },
  lantern: {
    label: "Lantern",
    grass: "#2f7f7b",
    grassLight: "#7fd0a6",
    grassAlt: "#3f9a8c",
    rock: "#43536e",
    rockLight: "#8197b5",
    sand: "#8fa7a8",
    path: "#a9b6a4",
    bed: "#4f8a8a",
    shallow: "#46b9b4",
    deep: "#103f5b",
    leaf: "#2b8a7c",
    leafLight: "#8fe0b0",
    bloom: "#e9a6a0",
    bloomLight: "#ffe0cc",
    pine: "#1f5f66",
    trunk: "#5a5260",
    flowerA: "#ffe08f",
    flowerB: "#dff8f0",
    flowerC: "#f29a8f",
    wall: "#e6dcc8",
    roof: "#37669a",
    roofAlt: "#b8584f",
    wood: "#6f5a55",
    stone: "#7f8fa0",
    glow: "#ffd88c",
    cap: "#57cfc6",
    stem: "#dff2e6",
    crystal: "#7ff2d6",
    sun: "#ffeccc",
    sky: "#6bbccf",
    dusk: "#eda98c",
    night: "#17305c",
    cloudShade: "#86a9c4",
    space: "#040a16",
    nebulaA: "#0d4757",
    nebulaB: "#1f5d8a",
    nebulaC: "#6fc0a8",
    ring: "#cfe9d8",
    ringAlt: "#5fa9b5",
    moon: "#cfd8d4"
  },
  dune: {
    label: "Dune",
    grass: "#e0b06c",
    grassLight: "#f8dda0",
    grassAlt: "#d09a5c",
    rock: "#b4613f",
    rockLight: "#ec9f6c",
    sand: "#f5dba6",
    path: "#f9e8c0",
    bed: "#e3cf96",
    shallow: "#66cdbc",
    deep: "#1c7a88",
    leaf: "#7fa257",
    leafLight: "#c6d07c",
    bloom: "#f08a78",
    bloomLight: "#ffd3b4",
    pine: "#4f8060",
    trunk: "#96684a",
    flowerA: "#ffd56a",
    flowerB: "#fff4de",
    flowerC: "#f0706a",
    wall: "#f3dfb8",
    roof: "#c25a40",
    roofAlt: "#2f8f95",
    wood: "#a3734c",
    stone: "#cba982",
    glow: "#ffc76a",
    cap: "#dd6a4c",
    stem: "#f8e6c4",
    crystal: "#8fe6d6",
    sun: "#fff0cd",
    sky: "#a6dbe4",
    dusk: "#ff9f6c",
    night: "#2c3a68",
    cloudShade: "#c9bfc4",
    space: "#0c1420",
    nebulaA: "#563a3a",
    nebulaB: "#23596a",
    nebulaC: "#e6a06a",
    ring: "#f6d6a2",
    ringAlt: "#c98a66",
    moon: "#ead2ae"
  },
  maple: {
    label: "Maple",
    grass: "#8c9f4c",
    grassLight: "#d8d074",
    grassAlt: "#b8a04c",
    rock: "#86706a",
    rockLight: "#cdb49c",
    sand: "#e6d1a6",
    path: "#d3b488",
    bed: "#a8a07a",
    shallow: "#78bcae",
    deep: "#215468",
    leaf: "#d5652f",
    leafLight: "#f9b04e",
    bloom: "#c4413a",
    bloomLight: "#f48a5e",
    pine: "#48694a",
    trunk: "#5f463a",
    flowerA: "#ffd56c",
    flowerB: "#fbeeda",
    flowerC: "#d95f4e",
    wall: "#f1e3c8",
    roof: "#55708c",
    roofAlt: "#a3493d",
    wood: "#84583c",
    stone: "#9c9488",
    glow: "#ffc46a",
    cap: "#c9543f",
    stem: "#f2e2c8",
    crystal: "#f6c37c",
    sun: "#ffeecb",
    sky: "#c5dfe4",
    dusk: "#ffb07c",
    night: "#2a3d62",
    cloudShade: "#b5bfce",
    space: "#0b1118",
    nebulaA: "#45372b",
    nebulaB: "#1d5560",
    nebulaC: "#d99a5e",
    ring: "#ecd0a0",
    ringAlt: "#a8705a",
    moon: "#dccbb0"
  },
  peony: {
    label: "Peony",
    grass: "#e39aa8",
    grassLight: "#ffd6d6",
    grassAlt: "#f0b0b4",
    rock: "#7f7f97",
    rockLight: "#c9c6d6",
    sand: "#fdeadb",
    path: "#f7d9c6",
    bed: "#c9dccd",
    shallow: "#86dbd0",
    deep: "#277d92",
    leaf: "#3f9382",
    leafLight: "#a9ddb4",
    bloom: "#d8617f",
    bloomLight: "#ffb3bf",
    pine: "#2f7a76",
    trunk: "#77606a",
    flowerA: "#ffe39a",
    flowerB: "#ffffff",
    flowerC: "#e0607c",
    wall: "#fff3ea",
    roof: "#3f8f94",
    roofAlt: "#d9667c",
    wood: "#a47a72",
    stone: "#b5b1bd",
    glow: "#ffd392",
    cap: "#e56a84",
    stem: "#ffeee4",
    crystal: "#a7ecdf",
    sun: "#fff1e0",
    sky: "#f3d6dc",
    dusk: "#ffae9f",
    night: "#2f3f70",
    cloudShade: "#d3bfd4",
    space: "#0e1526",
    nebulaA: "#5d3a54",
    nebulaB: "#24657a",
    nebulaC: "#f0a7a4",
    ring: "#ffe2dc",
    ringAlt: "#8fd0c8",
    moon: "#f3e2dc"
  },
  fern: {
    label: "Fern",
    grass: "#4a8a48",
    grassLight: "#9ccb5c",
    grassAlt: "#63a052",
    rock: "#5b6a62",
    rockLight: "#a0b098",
    sand: "#cfc79a",
    path: "#a99874",
    bed: "#7f9a72",
    shallow: "#66bd9c",
    deep: "#154f58",
    leaf: "#2c7046",
    leafLight: "#86c25c",
    bloom: "#e9f0dc",
    bloomLight: "#ffffff",
    pine: "#1f5a48",
    trunk: "#5b4a3c",
    flowerA: "#f7e27c",
    flowerB: "#ffffff",
    flowerC: "#f0a58c",
    wall: "#ece6cf",
    roof: "#5d8a52",
    roofAlt: "#a9643f",
    wood: "#7b5c40",
    stone: "#8b978a",
    glow: "#ffd683",
    cap: "#d8703f",
    stem: "#f0ead2",
    crystal: "#8fecc0",
    sun: "#fff3cf",
    sky: "#b9e2d2",
    dusk: "#ffc290",
    night: "#1d3f55",
    cloudShade: "#a5c6c0",
    space: "#04110f",
    nebulaA: "#13493b",
    nebulaB: "#1c6274",
    nebulaC: "#b7c97c",
    ring: "#dfe6bc",
    ringAlt: "#7fb596",
    moon: "#d9dcc6"
  },
  porcelain: {
    label: "Porcelain",
    grass: "#e6edf1",
    grassLight: "#ffffff",
    grassAlt: "#cfdfec",
    rock: "#2f5ea6",
    rockLight: "#86aee0",
    sand: "#f6f1e2",
    path: "#e3cf9a",
    bed: "#cfe0ea",
    shallow: "#b2d9ec",
    deep: "#2a60a6",
    leaf: "#3a6fba",
    leafLight: "#b0cef2",
    bloom: "#f7f3ea",
    bloomLight: "#ffffff",
    pine: "#234f93",
    trunk: "#c9a75e",
    flowerA: "#e8c26a",
    flowerB: "#ffffff",
    flowerC: "#6fa0dc",
    wall: "#fbf8f0",
    roof: "#2f63ad",
    roofAlt: "#d9a94a",
    wood: "#c39a54",
    stone: "#b9c8d6",
    glow: "#ffd98c",
    cap: "#3f74bf",
    stem: "#ffffff",
    crystal: "#c4e2ff",
    sun: "#fff4df",
    sky: "#d6e7f8",
    dusk: "#ffcfae",
    night: "#22376f",
    cloudShade: "#b3c6e2",
    space: "#071022",
    nebulaA: "#1c3b76",
    nebulaB: "#2f6a94",
    nebulaC: "#d9b571",
    ring: "#f3e3b8",
    ringAlt: "#7fa6da",
    moon: "#f4f1e8"
  },
  reef: {
    label: "Reef",
    grass: "#5dbda8",
    grassLight: "#b4ecd0",
    grassAlt: "#76cbb2",
    rock: "#6b7ea2",
    rockLight: "#b9c8e0",
    sand: "#f7e4c4",
    path: "#efd0ae",
    bed: "#c7d8bc",
    shallow: "#76e0d8",
    deep: "#155f8a",
    leaf: "#f47d6a",
    leafLight: "#ffc0a0",
    bloom: "#ffc35e",
    bloomLight: "#ffecb0",
    pine: "#2a7b86",
    trunk: "#b06a66",
    flowerA: "#ffe07a",
    flowerB: "#fff6f0",
    flowerC: "#ff8f86",
    wall: "#fdf0dd",
    roof: "#ef7a62",
    roofAlt: "#2f8298",
    wood: "#b0806a",
    stone: "#a5afb8",
    glow: "#ffd98a",
    cap: "#f8705f",
    stem: "#fff0de",
    crystal: "#8ff0e2",
    sun: "#fff2d8",
    sky: "#90dbe8",
    dusk: "#ffb29a",
    night: "#1c3f72",
    cloudShade: "#a3cbdc",
    space: "#041420",
    nebulaA: "#0e5266",
    nebulaB: "#22708f",
    nebulaC: "#f09a84",
    ring: "#ffe0c2",
    ringAlt: "#7fd0cc",
    moon: "#efe2d0"
  },
  citrus: {
    label: "Citrus",
    grass: "#c9c452",
    grassLight: "#f3ea8c",
    grassAlt: "#dcd269",
    rock: "#4f8a86",
    rockLight: "#a8d2c0",
    sand: "#fff3cc",
    path: "#ffe2a0",
    bed: "#e6e6b0",
    shallow: "#84e0c6",
    deep: "#1a7488",
    leaf: "#5fa64c",
    leafLight: "#c6de64",
    bloom: "#ffb347",
    bloomLight: "#ffe3a0",
    pine: "#2f8a6c",
    trunk: "#8c6c4c",
    flowerA: "#ffffff",
    flowerB: "#fff5c8",
    flowerC: "#ff9152",
    wall: "#fffaea",
    roof: "#f0914a",
    roofAlt: "#3a968c",
    wood: "#b98a55",
    stone: "#b5c2b0",
    glow: "#ffdf8a",
    cap: "#f58a4a",
    stem: "#fff6dc",
    crystal: "#c2f3d0",
    sun: "#fff5d4",
    sky: "#b4e6dc",
    dusk: "#ffbe7c",
    night: "#1f4a66",
    cloudShade: "#b3d2cc",
    space: "#051618",
    nebulaA: "#11514f",
    nebulaB: "#247a78",
    nebulaC: "#e8c06a",
    ring: "#fff0b8",
    ringAlt: "#9ad4b4",
    moon: "#f4ecc8"
  },
  quarry: {
    label: "Moonstone",
    grass: "#a9aeb2",
    grassLight: "#dfe3e2",
    grassAlt: "#bcc0c0",
    rock: "#686f7c",
    rockLight: "#b7bcc4",
    sand: "#c6c8c6",
    path: "#d5d3ca",
    bed: "#7f8b94",
    shallow: "#8fd3d8",
    deep: "#2a5a76",
    leaf: "#6fa79c",
    leafLight: "#c3e2cc",
    bloom: "#e8b7a4",
    bloomLight: "#ffe6d6",
    pine: "#4a7a7c",
    trunk: "#7a7474",
    flowerA: "#ffe2a0",
    flowerB: "#ffffff",
    flowerC: "#efa391",
    wall: "#f0ede6",
    roof: "#d8785c",
    roofAlt: "#4a7c94",
    wood: "#8f7a6a",
    stone: "#9ea3a8",
    glow: "#ffd796",
    cap: "#e08a6c",
    stem: "#f4efe6",
    crystal: "#a6eef2",
    sun: "#fff5e6",
    sky: "#a9cfe6",
    dusk: "#ffc7a4",
    night: "#283a5e",
    cloudShade: "#adbdcc",
    space: "#05080e",
    nebulaA: "#1b2f45",
    nebulaB: "#2a5564",
    nebulaC: "#a89a84",
    ring: "#e6e2d6",
    ringAlt: "#9db2bf",
    moon: "#cfd0cc"
  },
  jade: {
    label: "Jade",
    grass: "#8fbf9a",
    grassLight: "#d4e8c2",
    grassAlt: "#a9cfa6",
    rock: "#2f7f6d",
    rockLight: "#8fd0b4",
    sand: "#f3ead2",
    path: "#e6cf9c",
    bed: "#bfe0c6",
    shallow: "#a5ead4",
    deep: "#1f7f78",
    leaf: "#2c7d58",
    leafLight: "#9ed19a",
    bloom: "#fbf3ea",
    bloomLight: "#ffffff",
    pine: "#1f5f52",
    trunk: "#6b5140",
    flowerA: "#f2c14e",
    flowerB: "#ffffff",
    flowerC: "#e98b7a",
    wall: "#faf3e1",
    roof: "#23705f",
    roofAlt: "#c2493d",
    wood: "#8a5a3e",
    stone: "#b7c4b4",
    glow: "#ffd98a",
    cap: "#c2493d",
    stem: "#f5ecd8",
    crystal: "#8ff0c8",
    sun: "#fff2d2",
    sky: "#c4ead8",
    dusk: "#ffc49a",
    night: "#1d3f58",
    cloudShade: "#a9cdc6",
    space: "#04120f",
    nebulaA: "#0f4d43",
    nebulaB: "#1f7069",
    nebulaC: "#d9b66a",
    ring: "#f4e3b2",
    ringAlt: "#8fd6b6",
    moon: "#eef0dc"
  },
  barley: {
    label: "Barley",
    grass: "#dcb75c",
    grassLight: "#f7e2a0",
    grassAlt: "#c9a24a",
    rock: "#8a7a6a",
    rockLight: "#cfc0a8",
    sand: "#f6e8c8",
    path: "#e8d3a6",
    bed: "#cfc69c",
    shallow: "#8fd0d8",
    deep: "#2b6a9a",
    leaf: "#7c9a4a",
    leafLight: "#c2cf74",
    bloom: "#f3ead6",
    bloomLight: "#ffffff",
    pine: "#4f7a56",
    trunk: "#7a5c44",
    flowerA: "#d8473c",
    flowerB: "#5a88cc",
    flowerC: "#fff4da",
    wall: "#f7ecd6",
    roof: "#4a76ae",
    roofAlt: "#b5503f",
    wood: "#9a7048",
    stone: "#b3a995",
    glow: "#ffcf7a",
    cap: "#d8473c",
    stem: "#f5e7cb",
    crystal: "#a9d8f2",
    sun: "#fff1cc",
    sky: "#9cc8ec",
    dusk: "#ffba86",
    night: "#26406e",
    cloudShade: "#b3c5dd",
    space: "#07111f",
    nebulaA: "#1f4468",
    nebulaB: "#3a6b8f",
    nebulaC: "#e0b36a",
    ring: "#f6e0a6",
    ringAlt: "#9cc0de",
    moon: "#efe4c8"
  },
  tundra: {
    label: "Tundra",
    grass: "#b5644c",
    grassLight: "#e0a06c",
    grassAlt: "#9a6a4e",
    rock: "#6a7480",
    rockLight: "#b4bec6",
    sand: "#c9c4b4",
    path: "#cdbfa6",
    bed: "#a9bcb4",
    shallow: "#7fe0d8",
    deep: "#1f7f94",
    leaf: "#c98a3c",
    leafLight: "#f0c46a",
    bloom: "#e9e4d4",
    bloomLight: "#ffffff",
    pine: "#3c5f58",
    trunk: "#6a5a50",
    flowerA: "#fff6e0",
    flowerB: "#f2c55c",
    flowerC: "#e5857a",
    wall: "#e9dfcd",
    roof: "#b2443a",
    roofAlt: "#4a7686",
    wood: "#7d6250",
    stone: "#939da4",
    glow: "#ffbf6a",
    cap: "#c2513f",
    stem: "#ece2cf",
    crystal: "#9ef0e8",
    sun: "#fff0d6",
    sky: "#b9dbe2",
    dusk: "#ffbd9c",
    night: "#24405c",
    cloudShade: "#a9bcc8",
    space: "#071116",
    nebulaA: "#1d4450",
    nebulaB: "#2f6c74",
    nebulaC: "#cf8a66",
    ring: "#dfe6e2",
    ringAlt: "#9fc4c8",
    moon: "#dcdfd9"
  },
  mint: {
    label: "Mint and cocoa",
    grass: "#8fd8b4",
    grassLight: "#d6f5dc",
    grassAlt: "#a9e2c2",
    rock: "#6b4a40",
    rockLight: "#b88a70",
    sand: "#fbeeda",
    path: "#e9cfae",
    bed: "#d7e6cf",
    shallow: "#b4efe2",
    deep: "#3f9c9c",
    leaf: "#4fae86",
    leafLight: "#b3e6b8",
    bloom: "#fff3e6",
    bloomLight: "#ffffff",
    pine: "#2f7f6a",
    trunk: "#4f352e",
    flowerA: "#ffffff",
    flowerB: "#ffd5c2",
    flowerC: "#e8848a",
    wall: "#fff6e6",
    roof: "#74493c",
    roofAlt: "#e08a86",
    wood: "#80584a",
    stone: "#c9b7a6",
    glow: "#ffdb96",
    cap: "#d96a66",
    stem: "#fff3e0",
    crystal: "#b5f7e0",
    sun: "#fff4de",
    sky: "#cdeee6",
    dusk: "#ffc6ae",
    night: "#2c4560",
    cloudShade: "#b4d3d2",
    space: "#0c1614",
    nebulaA: "#2a544b",
    nebulaB: "#3c7a74",
    nebulaC: "#d8a58c",
    ring: "#fbe6d0",
    ringAlt: "#a5ddc8",
    moon: "#f3e8d8"
  },
  olive: {
    label: "Olive grove",
    grass: "#a8b06c",
    grassLight: "#dcd9a0",
    grassAlt: "#bdb87c",
    rock: "#cbb492",
    rockLight: "#f3e6cc",
    sand: "#fdf3dc",
    path: "#f0e0c0",
    bed: "#dfe0c0",
    shallow: "#63cfe0",
    deep: "#1a5fae",
    leaf: "#7f9a72",
    leafLight: "#c3d1a6",
    bloom: "#e3608a",
    bloomLight: "#f9b4c4",
    pine: "#4b7458",
    trunk: "#8a7460",
    flowerA: "#ffffff",
    flowerB: "#f4d35e",
    flowerC: "#e3608a",
    wall: "#ffffff",
    roof: "#2f6cc0",
    roofAlt: "#d0754f",
    wood: "#a5825c",
    stone: "#e0d4be",
    glow: "#ffd88e",
    cap: "#d0754f",
    stem: "#fbf2e0",
    crystal: "#9fe3f5",
    sun: "#fff4da",
    sky: "#8cc6f2",
    dusk: "#ffbe96",
    night: "#20407a",
    cloudShade: "#b0c8e4",
    space: "#061020",
    nebulaA: "#174a80",
    nebulaB: "#2f78a8",
    nebulaC: "#e8a08c",
    ring: "#fbeccb",
    ringAlt: "#8fc0e4",
    moon: "#f5eedd"
  },
  abyss: {
    label: "Deep sea",
    grass: "#24708a",
    grassLight: "#62c6c0",
    grassAlt: "#2f8896",
    rock: "#2f4262",
    rockLight: "#6d8aac",
    sand: "#7fa6b0",
    path: "#9fbfba",
    bed: "#33708a",
    shallow: "#4fd4d4",
    deep: "#0f3a66",
    leaf: "#e5786c",
    leafLight: "#ffb49a",
    bloom: "#7ff0d8",
    bloomLight: "#d8fff0",
    pine: "#1f8088",
    trunk: "#5a5a74",
    flowerA: "#fff0a8",
    flowerB: "#8ff2e4",
    flowerC: "#ff9a8a",
    wall: "#d6e2dd",
    roof: "#e0705f",
    roofAlt: "#2f8fa0",
    wood: "#776f7c",
    stone: "#7d95a8",
    glow: "#a8f7e0",
    cap: "#ff8a76",
    stem: "#e3f2ea",
    crystal: "#74f7e6",
    sun: "#e9f5ff",
    sky: "#58b0ce",
    dusk: "#f0a090",
    night: "#12295a",
    cloudShade: "#7aa3c2",
    space: "#030a18",
    nebulaA: "#0b3c5e",
    nebulaB: "#14607c",
    nebulaC: "#d87a70",
    ring: "#a5e8e0",
    ringAlt: "#4f9fb8",
    moon: "#bcd6dc"
  },
  crimson: {
    label: "Red meadow",
    grass: "#c04c52",
    grassLight: "#f09682",
    grassAlt: "#d2645e",
    rock: "#6f7688",
    rockLight: "#bcc3d0",
    sand: "#f1e4d2",
    path: "#e6cdb2",
    bed: "#bcd6d0",
    shallow: "#8fe4dc",
    deep: "#1f6f8c",
    leaf: "#e3d2a4",
    leafLight: "#fff4d6",
    bloom: "#fff0ea",
    bloomLight: "#ffffff",
    pine: "#3a5a60",
    trunk: "#e6dfd4",
    flowerA: "#ffe6a0",
    flowerB: "#ffffff",
    flowerC: "#ffb8a8",
    wall: "#fbf1e4",
    roof: "#37586e",
    roofAlt: "#a8343f",
    wood: "#7c5a50",
    stone: "#aab0ba",
    glow: "#ffd38a",
    cap: "#f3e4cc",
    stem: "#fff5e6",
    crystal: "#c2f2ea",
    sun: "#fff0da",
    sky: "#d3e3e6",
    dusk: "#ffb49c",
    night: "#2b3c5e",
    cloudShade: "#b9c3d0",
    space: "#0e1018",
    nebulaA: "#4e2430",
    nebulaB: "#2a5a68",
    nebulaC: "#e89a80",
    ring: "#ffe0cc",
    ringAlt: "#9fcfcf",
    moon: "#efe4da"
  },
  drizzle: {
    label: "Rainy day",
    grass: "#8eb59a",
    grassLight: "#cfe2bb",
    grassAlt: "#a3c2a6",
    rock: "#768ca2",
    rockLight: "#bccbd6",
    sand: "#d6d6c6",
    path: "#c9c6b4",
    bed: "#a9bcb8",
    shallow: "#9fd0d4",
    deep: "#3c6a86",
    leaf: "#5c8a78",
    leafLight: "#a9c9a0",
    bloom: "#f0c64a",
    bloomLight: "#ffe9a6",
    pine: "#3a6668",
    trunk: "#6a625e",
    flowerA: "#f0c64a",
    flowerB: "#ffffff",
    flowerC: "#e8907a",
    wall: "#eef0ea",
    roof: "#e6b93c",
    roofAlt: "#4a7690",
    wood: "#87745f",
    stone: "#9aa8b0",
    glow: "#ffe08a",
    cap: "#e6b93c",
    stem: "#f0efe2",
    crystal: "#b9e6f0",
    sun: "#fff8e6",
    sky: "#c3d6de",
    dusk: "#f5c9a8",
    night: "#2a4058",
    cloudShade: "#9fb2c0",
    space: "#0a1218",
    nebulaA: "#2a4a5a",
    nebulaB: "#476f7e",
    nebulaC: "#d9b866",
    ring: "#e9ecdc",
    ringAlt: "#a3c1cc",
    moon: "#e3e6e0"
  },
  bluebell: {
    label: "Bluebell",
    grass: "#6a8bd0",
    grassLight: "#b2c9f4",
    grassAlt: "#7fa9b8",
    rock: "#74746c",
    rockLight: "#c0beb0",
    sand: "#efe6cc",
    path: "#d9c8a2",
    bed: "#c2d4cc",
    shallow: "#8fdcd8",
    deep: "#23608c",
    leaf: "#8cbf4a",
    leafLight: "#d6ea82",
    bloom: "#ffffff",
    bloomLight: "#ffffff",
    pine: "#3c7a5c",
    trunk: "#5a4a42",
    flowerA: "#ffffff",
    flowerB: "#cfe0ff",
    flowerC: "#ffe27a",
    wall: "#f7f0dc",
    roof: "#4f7d4e",
    roofAlt: "#5a76b8",
    wood: "#8a6c50",
    stone: "#a9a89c",
    glow: "#ffdf90",
    cap: "#ffd86a",
    stem: "#f6efd8",
    crystal: "#b4ccff",
    sun: "#fff4d0",
    sky: "#b4dcf0",
    dusk: "#ffc9a6",
    night: "#22366a",
    cloudShade: "#a9bfe0",
    space: "#080e20",
    nebulaA: "#243c7a",
    nebulaB: "#2f6f88",
    nebulaC: "#cfd77a",
    ring: "#e3ecff",
    ringAlt: "#b9d67e",
    moon: "#eceadb"
  },
  toybox: {
    label: "Toy box",
    grass: "#6fbf6a",
    grassLight: "#bfe68a",
    grassAlt: "#86cc78",
    rock: "#4a80bc",
    rockLight: "#96c4ea",
    sand: "#ffe9b4",
    path: "#ffd77a",
    bed: "#e6e2b4",
    shallow: "#7fdcea",
    deep: "#2f7fc0",
    leaf: "#f2b632",
    leafLight: "#ffe37e",
    bloom: "#e8564c",
    bloomLight: "#ffa08c",
    pine: "#2f9068",
    trunk: "#b5653f",
    flowerA: "#ffffff",
    flowerB: "#ffd84f",
    flowerC: "#e8564c",
    wall: "#fff8e8",
    roof: "#e0493f",
    roofAlt: "#2f6fb8",
    wood: "#c98a4c",
    stone: "#c3cad0",
    glow: "#ffe07a",
    cap: "#e0493f",
    stem: "#fff4dc",
    crystal: "#9fe8ff",
    sun: "#fff6dc",
    sky: "#a9dcf5",
    dusk: "#ffc094",
    night: "#2a4684",
    cloudShade: "#b4cfe8",
    space: "#081428",
    nebulaA: "#1f4f86",
    nebulaB: "#2f84a6",
    nebulaC: "#f0b05c",
    ring: "#fff0c0",
    ringAlt: "#8fc8f0",
    moon: "#fbf0d6"
  },
  heather: {
    label: "Heather",
    grass: "#b07d92",
    grassLight: "#dfb2b8",
    grassAlt: "#92925f",
    rock: "#646a72",
    rockLight: "#b2b7bc",
    sand: "#d9cfbc",
    path: "#c2b298",
    bed: "#9fb0a4",
    shallow: "#8cc6c4",
    deep: "#2a566c",
    leaf: "#6b8a4e",
    leafLight: "#b5c46e",
    bloom: "#e6a4b4",
    bloomLight: "#f9dbe0",
    pine: "#3c5f4a",
    trunk: "#5f5048",
    flowerA: "#f6dc82",
    flowerB: "#ffffff",
    flowerC: "#c8607c",
    wall: "#ece5d8",
    roof: "#5c6a78",
    roofAlt: "#8a4a4a",
    wood: "#75604e",
    stone: "#9a9c98",
    glow: "#ffc978",
    cap: "#b8505c",
    stem: "#efe6d6",
    crystal: "#cfe6f0",
    sun: "#fff2dc",
    sky: "#c6d6de",
    dusk: "#f7b7a0",
    night: "#2a3a58",
    cloudShade: "#adb8c6",
    space: "#0d1118",
    nebulaA: "#4a3444",
    nebulaB: "#2e5a66",
    nebulaC: "#d0a08a",
    ring: "#eadfd8",
    ringAlt: "#a9b6a4",
    moon: "#e0dbd2"
  },
  moonflower: {
    label: "Moonflower",
    grass: "#48699a",
    grassLight: "#9dbcdc",
    grassAlt: "#5c7fa4",
    rock: "#454f6a",
    rockLight: "#8f9ab8",
    sand: "#a9b6c8",
    path: "#b9c3cc",
    bed: "#5f7f9c",
    shallow: "#7fc4dc",
    deep: "#1c3f74",
    leaf: "#6a93ac",
    leafLight: "#c2dde2",
    bloom: "#f4f6ff",
    bloomLight: "#ffffff",
    pine: "#33567e",
    trunk: "#66647c",
    flowerA: "#ffffff",
    flowerB: "#fff1b8",
    flowerC: "#c9d8ff",
    wall: "#e6e8ec",
    roof: "#2f4a80",
    roofAlt: "#c9a24e",
    wood: "#746e80",
    stone: "#8b96a8",
    glow: "#fff0b4",
    cap: "#6f7fd0",
    stem: "#f2f4fa",
    crystal: "#cfe4ff",
    sun: "#f4f2ff",
    sky: "#8fb4dc",
    dusk: "#e9b9b0",
    night: "#1a2c62",
    cloudShade: "#8fa4c8",
    space: "#050914",
    nebulaA: "#1a2f63",
    nebulaB: "#2c5585",
    nebulaC: "#d8cfa0",
    ring: "#f3f1dc",
    ringAlt: "#8fa9d6",
    moon: "#f6f5ea"
  }
};
var cache2 = /* @__PURE__ */ new Map();
var liquids = {
  lava: { deep: "#cf3a1c", shallow: "#ffa838", foam: "#ffe2a0", bed: "#5a2f2a" },
  honey: { deep: "#a3560f", shallow: "#f5b335", foam: "#ffe7a6", bed: "#d8902f" },
  milk: { deep: "#c9bac4", shallow: "#f3eadf", foam: "#ffffff", bed: "#e2d3c8" },
  ink: { deep: "#0c0f2e", shallow: "#3a4a92", foam: "#b4bff5", bed: "#1a1e45" }
};
var ownLiquid = (kind) => kind in liquids;
function paletteOf(name, own = {}, sea = "") {
  const key = name + JSON.stringify(own) + (ownLiquid(sea) ? sea : "");
  if (cache2.has(key)) return cache2.get(key);
  const w = { ...written[name] || written.clover, ...liquids[sea] };
  if (own.grass) {
    w.grass = own.grass;
    w.grassLight = shift(own.grass, { light: 0.16, turn: -8 });
    w.grassAlt = shift(own.grass, { light: 0.07, turn: 6 });
  }
  if (own.rock) {
    w.rock = own.rock;
    w.rockLight = shift(own.rock, { light: 0.2, strong: 0.85 });
  }
  if (own.sand) {
    w.sand = own.sand;
    w.path = shift(own.sand, { light: -0.08, strong: 1.15 });
  }
  if (own.water) {
    w.deep = shift(own.water, { light: -0.14 });
    w.shallow = shift(own.water, { light: 0.2, turn: -10, strong: 0.9 });
  }
  if (own.leaf) {
    w.leaf = own.leaf;
    w.leafLight = shift(own.leaf, { light: 0.18, turn: -12 });
    w.pine = shift(own.leaf, { light: -0.1, turn: 14, strong: 0.85 });
    delete w.pineLight;
  }
  if (own.bloom) {
    w.bloom = own.bloom;
    w.bloomLight = shift(own.bloom, { light: 0.16, strong: 0.55 });
  }
  if (own.roof) w.roof = own.roof;
  if (own.sky) {
    w.sky = own.sky;
    w.nebulaA = shift(own.sky, { light: -0.42, strong: 0.9 });
  }
  if (own.space) {
    w.space = shift(own.space, { light: -0.18, strong: 0.6 });
    w.nebulaA = own.space;
    w.nebulaB = shift(own.space, { light: 0.06, turn: 35 });
  }
  const p = {
    snow: "#f7fbff",
    foam: "#f6fffc",
    star: "#fff6e6",
    white: "#fffdf8",
    dark: "#2a2c3a",
    metal: "#8d9aa6",
    cloud: "#ffffff",
    brass: "#c9964a",
    brassLight: "#f3d694",
    ...w
  };
  p.grassDeep ||= shift(p.grass, { light: -0.13, turn: 14, strong: 0.95 });
  p.rockDeep ||= shift(p.rock, { light: -0.15, turn: -18, strong: 0.9 });
  p.rockBand ||= blend(p.rock, p.rockLight, 0.5);
  p.sandWet ||= shift(p.sand, { light: -0.16, strong: 1.1 });
  p.leafDeep ||= shift(p.leaf, { light: -0.15, turn: 16 });
  p.bloomDeep ||= shift(p.bloom, { light: -0.15, turn: -14, strong: 1.05 });
  p.pineLight ||= shift(p.pine, { light: 0.17, turn: -16 });
  p.pineDeep ||= shift(p.pine, { light: -0.12, turn: 12 });
  p.trunkLight ||= shift(p.trunk, { light: 0.15 });
  p.wallDeep ||= shift(p.wall, { light: -0.17, strong: 1.6, turn: -10 });
  p.roofLight ||= shift(p.roof, { light: 0.13, turn: 8 });
  p.woodLight ||= shift(p.wood, { light: 0.15 });
  p.stoneLight ||= shift(p.stone, { light: 0.14 });
  p.capLight ||= shift(p.cap, { light: 0.16, turn: 10 });
  p.crystalLight ||= shift(p.crystal, { light: 0.12, strong: 0.6 });
  p.shade ||= blend(p.night, p.sky, 0.35);
  p.moonDeep ||= shift(p.moon, { light: -0.2, strong: 1.2 });
  cache2.set(key, p);
  if (cache2.size > 60) cache2.delete(cache2.keys().next().value);
  return p;
}
var paletteNames = Object.keys(written);

// src/core/buildings.js
var { max: max4, min: min4 } = Math;
var near = (s, k, like, range) => k.away(s, like, range);
var buildings = {
  cottage: {
    label: "Cottages",
    one: "Cottage",
    words: ["a cottage", "cottages"],
    room: 0.98,
    tall: 1.5,
    home: true,
    variants: 3,
    boxes: [[0.62, 0.5, 1.25], [0.52, 0.52, 1.4], [0.71, 0.48, 1.15]],
    light: [0, 0.42, 0.72, 1.35, 0.6],
    smoke: (v) => {
      const w = [1.12, 0.92, 1.3][v], d = [0.84, 0.86, 0.8][v], h = [0.58, 0.74, 0.54][v], high = [0.6, 0.62, 0.54][v];
      return [w * 0.27 * (v === 2 ? -1 : 1), 0.2 + h + high * 1.13, -d * 0.17];
    }
  },
  mushroomhouse: { label: "Mushroom houses", one: "Mushroom house", words: ["a mushroom house", "mushroom houses"], room: 1.04, tall: 1.6, home: true, posts: [[0, 0, 0.58, 1.4], [0.72, 0.32, 0.1, 0.5]], light: [0, 0.42, 0.74, 1.35, 0.6], smoke: () => [-0.46, 1.54, -0.24] },
  villa: { label: "White villas", one: "White villa", words: ["a white villa", "white villas"], room: 1.12, tall: 1.6, home: true, boxes: [[0.76, 0.6, 1]], light: [0.02, 0.42, 0.5, 1.35, 0.6] },
  igloo: { label: "Igloos", one: "Igloo", words: ["an igloo", "igloos"], room: 0.98, tall: 0.9, home: true, posts: [[0, 0, 0.67, 0.7]], boxes: [[0.35, 0.21, 0.46, 0, 0.7]], light: [0, 0.25, 1.02, 1.2, 0.6], smoke: () => [-0.26, 0.8, -0.24] },
  trullo: { label: "Stone cones", one: "Stone cone house", words: ["a house of stone cones", "houses of stone cones"], room: 1.08, tall: 1.6, home: true, variants: 2, posts: [[-0.08, -0.02, 0.6, 1.2], [0.46, 0.06, 0.38, 0.8], [-0.44, 0.06, 0.38, 0.8]], light: [-0.1, 0.42, 0.62, 1.35, 0.6] },
  townhouse: { label: "Tall houses", one: "Pair of tall houses", words: ["a pair of tall houses", "pairs of tall houses"], room: 1.08, tall: 2, home: true, variants: 3, boxes: [[0.76, 0.52, 1.6]], light: [0, 0.42, 0.74, 1.35, 0.6], smoke: () => [-0.56, 1.72, -0.16] },
  turf: { label: "Grass roofs", one: "Grass-roof house", words: ["a house under a grass roof", "houses under grass roofs"], room: 1.18, tall: 1.3, home: true, variants: 4, boxes: [[0.74, 0.54, 0.9], [1.02, 0.54, 0.9], [0.74, 0.54, 0.9], [1.02, 0.54, 0.9]], light: [0, 0.42, 0.72, 1.35, 0.6] },
  boathouse: { label: "Boat houses", one: "Boat house", words: ["a house under an old boat", "houses under old boats"], room: 1.1, tall: 1.3, home: true, variants: 2, boxes: [[0.5, 0.62, 1, 0, -0.14]], light: [0, 0.42, 0.72, 1.35, 0.6], smoke: () => [0.19, 1.24, -0.3] },
  stilthouse: { label: "Stilt houses", one: "Stilt house", words: ["a stilt house", "stilt houses"], room: 1.12, tall: 2, home: true, boxes: [[0.72, 0.64, 1.7]], light: [-0.5, 0.9, 0.62, 1.5, 0.6] },
  treehouse: { label: "Tree houses", one: "Tree house", words: ["a tree house", "tree houses"], room: 1.12, tall: 3.5, home: true, variants: 2, posts: [[0, -0.18, 0.3, 3]], light: [0.3, 1.2, 0.62, 1.6, 0.6] },
  windmill: {
    label: "Windmill",
    one: "Windmill",
    words: ["a windmill", "windmills"],
    room: 1.06,
    tall: 2.9,
    order: 2,
    twice: true,
    open: true,
    posts: [[0, 0, 0.62, 2.1]],
    light: [0, 0.42, 0.82, 1.35, 0.6],
    turns: [{ model: "sails 0", at: [0, 1.88, 0.63], axis: "z", speed: 0.55 }],
    likes: (s, k) => s.spread > 0.75 || s.coast < 1.1 ? -99 : s.h * 1.1 - s.spread * 1.6 - max4(0, k.wide(s.p, 2.4).high - s.h) * 1.5 + near(s, k, 5, 3) + s.luck * 0.6
  },
  lighthouse: {
    label: "Lighthouse",
    one: "Lighthouse",
    words: ["a lighthouse", "lighthouses"],
    room: 1.02,
    tall: 3.1,
    order: 1,
    posts: [[0, 0, 0.65, 3], [-0.62, -0.18, 0.4, 0.66]],
    light: [0, 0.42, 0.82, 1.35, 0.6],
    beacon: 2.57,
    likes: (s, k) => k.dry || s.coast < 0.85 || s.coast > 2.6 || s.spread > 0.8 ? -99 : k.wide(s.p, 3.4).sea * 4.5 + min4(s.h, 2) * 0.8 - s.spread - (s.coast - 0.85) * 0.5 + near(s, k, 7, 6) + s.luck * 0.5
  },
  tower: {
    label: "Castle tower",
    one: "Castle tower",
    words: ["a castle tower", "castle towers"],
    room: 0.84,
    tall: 3.8,
    order: 3,
    posts: [[0, 0, 0.66, 3.6]],
    light: [0, 0.42, 0.82, 1.35, 0.6],
    tops: [{ model: "flag 0", at: [0, 3.63, 0], scale: 0.8 }],
    likes: (s, k) => s.spread > 0.85 || s.coast < 0.9 ? -99 : s.h * 1.6 - s.spread * 1.2 + near(s, k, 10, 6) + s.luck * 0.6
  },
  observatory: {
    label: "Observatory",
    one: "Observatory",
    words: ["an observatory", "observatories"],
    room: 0.98,
    tall: 1.9,
    order: 3.2,
    posts: [[0, 0, 0.72, 1.5]],
    light: [0, 0.42, 0.86, 1.35, 0.6],
    likes: (s, k) => s.spread > 0.8 || s.coast < 0.9 ? -99 : s.h * 1.5 - s.spread * 1.3 + near(s, k, 8, 5) + s.luck * 0.6
  },
  pagoda: {
    label: "Pagoda",
    one: "Pagoda",
    words: ["a pagoda", "pagodas"],
    room: 1.16,
    tall: 2.8,
    order: 3.4,
    boxes: [[0.75, 0.75, 0.12], [0.46, 0.46, 2.2]],
    both: true,
    light: [0, 0.4, 0.75, 1.6, 0.7],
    likes: (s, k) => s.spread > 0.8 || s.coast < 1 ? -99 : 1 + min4(s.h, 2.2) * 0.6 - s.spread * 1.6 + near(s, k, 6.5, 4) + s.luck * 0.8
  },
  carousel: {
    label: "Carousel",
    one: "Carousel",
    words: ["a carousel", "carousels"],
    room: 1.06,
    tall: 1.7,
    order: 2.4,
    posts: [[0, 0, 0.84, 1.3]],
    light: [0, 0.7, 0.9, 1.8, 0.9],
    turns: [{ model: "ride 0", at: [0, 0.085, 0], axis: "y", speed: 0.32 }],
    likes: (s, k) => s.spread > 0.55 || s.coast < 1 ? -99 : 2 - s.spread * 2.6 + near(s, k, 3.8, 2.5) + s.luck * 0.6
  },
  wheel: {
    label: "Big wheel",
    one: "Big wheel",
    words: ["a big wheel", "big wheels"],
    room: 1.3,
    tall: 3.2,
    order: 2.6,
    open: true,
    boxes: [[0.7, 0.36, 1.2]],
    light: [0.42, 0.5, 0.9, 1.6, 0.7],
    turns: [{ model: "rim 0", at: [0, 1.66, 0], axis: "z", speed: 0.12 }],
    likes: (s, k) => s.spread > 0.65 || s.coast < 1.1 ? -99 : 1.6 - s.spread * 2.2 + (k.dry ? 0 : k.wide(s.p, 3).sea * 1.4) + near(s, k, 5.5, 3) + s.luck * 0.6
  },
  dome: {
    label: "Garden dome",
    one: "Garden dome",
    words: ["a garden dome", "garden domes"],
    room: 1.02,
    tall: 1.6,
    order: 4,
    posts: [[0, 0, 0.78, 1.2]],
    light: [0, 0.35, 0.4, 1.4, 0.5],
    likes: (s, k) => s.spread > 0.6 || s.coast < 0.9 ? -99 : 1.6 - s.spread * 2.2 + near(s, k, 4.5, 3) + s.luck * 0.8
  },
  barn: {
    label: "Barn",
    one: "Barn",
    words: ["a barn", "barns"],
    room: 1.4,
    tall: 1.7,
    order: 2.2,
    boxes: [[0.72, 0.62, 1.1], [0.72, 0.62, 1.1]],
    posts: [[1, -0.16, 0.31, 1.5]],
    both: true,
    light: [0, 0.42, 0.78, 1.4, 0.6],
    likes: (s, k) => s.spread > 0.75 || s.coast < 1.2 ? -99 : 1.8 - s.spread * 2 - Math.abs(s.h - 0.8) * 0.4 + near(s, k, 5.5, 3) + s.luck * 0.7
  },
  clocktower: {
    label: "Clock tower",
    one: "Clock tower",
    words: ["a clock tower", "clock towers"],
    room: 0.86,
    tall: 3.9,
    order: 1.6,
    boxes: [[0.48, 0.48, 3.4]],
    light: [0, 0.5, 0.86, 1.5, 0.7],
    turns: [{ model: "hands 0", at: [0, 2.08, 0.366], axis: "z", speed: -0.3 }, { model: "hands 1", at: [0, 2.08, 0.362], axis: "z", speed: -0.025 }],
    likes: (s, k) => s.spread > 0.7 || s.coast < 0.9 ? -99 : 2 - s.spread * 2 + min4(s.h, 1.6) * 0.3 + near(s, k, 2.9, 1.8) + s.luck * 0.5
  },
  bellhouse: {
    label: "Bell house",
    one: "Bell house",
    words: ["a bell house", "bell houses"],
    room: 1,
    tall: 2.1,
    order: 2.8,
    boxes: [[0.46, 0.58, 1.4]],
    light: [0, 0.45, 0.86, 1.4, 0.6],
    likes: (s, k) => s.spread > 0.75 || s.coast < 0.9 ? -99 : 1.2 + min4(s.h, 2) * 0.8 - s.spread * 1.7 + near(s, k, 5, 3) + s.luck * 0.7
  },
  market: {
    label: "Market",
    one: "Market",
    words: ["a market", "markets"],
    room: 1.42,
    tall: 1.3,
    order: 2.1,
    posts: [[0, -0.62, 0.42, 0.9], [-0.86, 0.02, 0.42, 0.9], [0.86, 0.02, 0.42, 0.9], [0.52, 0.76, 0.2, 0.2], [-0.52, 0.76, 0.2, 0.2]],
    light: [0, 0.6, 0, 1.7, 0.7],
    likes: (s, k) => s.spread > 0.55 || s.coast < 1 ? -99 : 2.2 - s.spread * 2.8 + near(s, k, 3.2, 2) + s.luck * 0.5
  },
  fountain: {
    label: "Fountain",
    one: "Fountain",
    words: ["a fountain", "fountains"],
    room: 1,
    tall: 1.2,
    order: 1.8,
    posts: [[0, 0, 0.92, 0.9]],
    light: [0, 0.4, 0, 1.6, 0.5],
    turns: [{ model: "spray 0", at: [0, 1.1, 0], axis: "y", speed: 1.1 }, { model: "spray 0", at: [0, 1.09, 0], axis: "y", speed: -0.8 }],
    likes: (s, k) => s.spread > 0.5 || s.coast < 1 ? -99 : 2.2 - s.spread * 3 + near(s, k, 2.7, 1.8) + s.luck * 0.5
  },
  dish: {
    label: "Listening dish",
    one: "Listening dish",
    words: ["a listening dish", "listening dishes"],
    room: 1.05,
    tall: 2.1,
    order: 5.8,
    open: true,
    posts: [[0, 0, 0.5, 1.2]],
    light: [0, 0.35, 0.6, 1.3, 0.6],
    turns: [{ model: "listener 0", at: [0, 0.66, 0], axis: "y", speed: 0.07 }],
    likes: (s, k) => s.spread > 0.7 || s.coast < 1 ? -99 : 1.4 + min4(s.h, 2.4) * 0.7 - s.spread * 1.8 + near(s, k, 9, 6) + s.luck
  },
  gate: {
    label: "Moon gate",
    one: "Moon gate",
    words: ["a moon gate", "moon gates"],
    room: 1.04,
    tall: 1.4,
    order: 4.2,
    twice: true,
    boxes: [[0.2, 0.14, 0.66, 0.76, 0], [0.2, 0.14, 0.66, -0.76, 0]],
    both: true,
    likes: (s, k) => s.spread > 0.6 || s.coast < 0.9 ? -99 : 1.5 - s.spread * 2 + near(s, k, 5, 3) + s.luck
  },
  ruins: {
    label: "Old arches",
    one: "Old arches",
    words: ["old arches", "sets of old arches"],
    room: 1.5,
    tall: 1.8,
    order: 5,
    twice: true,
    open: true,
    posts: [[-0.96, 0, 0.19, 1.2], [0, 0, 0.19, 1.2], [0.96, 0, 0.19, 0.65], [0.62, 0.5, 0.17, 0.2], [1.28, 0.42, 0.14, 0.16], [0.4, -0.46, 0.12, 0.14]],
    likes: (s, k) => {
      const w = k.wide(s.p, 1.35);
      return w.spread > 0.8 || w.sea > 0 ? -99 : 1 - w.spread * 1.5 + near(s, k, 11, 5) + s.luck * 1.6;
    }
  },
  henge: {
    label: "Stone circle",
    one: "Stone circle",
    words: ["a stone circle", "stone circles"],
    room: 1.6,
    tall: 1.3,
    order: 5.2,
    open: true,
    posts: [...Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI / 2 + Math.PI / 9 + i / 9 * Math.PI * 2;
      return [Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0.2, i === 4 || i === 7 ? 0.55 : 1.1];
    }), [0, 0, 0.38, 0.17]],
    light: [0, 0.3, 0, 1.5, 0.45],
    likes: (s, k) => {
      const w = k.wide(s.p, 1.5);
      return w.spread > 0.8 || w.sea > 0 ? -99 : 1 + s.h * 0.5 - w.spread * 1.5 + near(s, k, 10, 5) + s.luck;
    }
  },
  camp: {
    label: "Camp",
    one: "Camp",
    words: ["a camp", "camps"],
    room: 1.5,
    tall: 1,
    order: 7,
    twice: true,
    open: true,
    posts: [[0.1, 1.34, 0.24, 0.3], [0.62, 1.2, 0.12, 0.17], [0.82, 1.27, 0.12, 0.17]],
    boxes: [[0.5, 0.64, 0.74]],
    fire: [0.1, 0.16, 1.34],
    likes: (s, k) => {
      const w = k.wide(s.p, 1.4);
      return w.spread > 0.7 || w.sea > 0 ? -99 : 1.5 - w.spread * 1.6 - Math.abs(s.coast - 2) * 0.3 + near(s, k, 10, 6) + s.luck;
    }
  },
  rocket: {
    label: "Rocket",
    one: "Rocket",
    words: ["a rocket", "rockets"],
    room: 0.82,
    tall: 2.6,
    order: 6,
    posts: [[0, 0, 0.56, 2.5]],
    light: [0, 0.42, 0.82, 1.35, 0.6],
    likes: (s, k) => s.spread > 0.6 || s.coast < 1 ? -99 : 1.4 - s.spread * 2 - k.wide(s.p, 2).spread * 0.6 + near(s, k, 12, 6) + s.luck
  },
  base: {
    label: "Moon base",
    one: "Moon base",
    words: ["a moon base", "moon bases"],
    room: 1.32,
    tall: 1.2,
    order: 5.6,
    posts: [[0, 0, 0.64, 0.9], [-0.86, -0.12, 0.4, 0.6], [0.92, -0.1, 0.12, 0.5]],
    light: [0, 0.42, 0.86, 1.6, 0.8],
    likes: (s, k) => s.spread > 0.65 || s.coast < 1 ? -99 : 1.6 - s.spread * 2.2 - k.wide(s.p, 2).spread * 0.5 + near(s, k, 8, 6) + s.luck
  },
  well: { one: "Well", words: ["a well", "wells"], room: 0.5, tall: 1, posts: [[0, 0, 0.36, 0.95]] }
};
var wonders = {
  greattree: { label: "Great tree", words: ["a great tree with a house in it", "great trees"], room: 2.05, tall: 6.5, posts: [[0, 0, 0.82, 4]], light: [0, 0.45, 1.25, 2.2, 1], lights: [[0.9, 3, 0.6, 3.6, 0.9], [-0.9, 3, -0.6, 3.6, 0.9]] },
  castle: { label: "Castle", words: ["a castle", "castles"], room: 1.95, tall: 5.2, posts: [[0, 0, 1.62, 4]], light: [0, 0.45, 1.6, 2, 0.9], lights: [[0, 0.8, 0.7, 2.4, 0.5]] },
  arch: { label: "Rock arch", words: ["a great rock arch", "rock arches"], room: 1.9, tall: 4.8, posts: [[-1.42, 0, 0.72, 2.2], [1.42, 0, 0.72, 2.2]], any: true },
  crystals: { label: "Crystal crown", words: ["a crown of giant crystals", "crystal crowns"], room: 1.6, tall: 4.5, posts: [[0, 0, 1.3, 3.5]], light: [0, 0.5, 1.3, 2.6, 0.6], cold: true },
  shellhouse: { label: "Shell house", words: ["a house in a giant shell", "shell houses"], room: 1.75, tall: 2.6, posts: [[-0.1, -0.25, 1.2, 2.2]], light: [0.55, 0.4, 1.1, 1.8, 0.8] },
  islets: { label: "Floating isles", words: ["floating isles on a chain", "chains of floating isles"], room: 1.6, tall: 6.2, posts: [[0, 0, 0.5, 0.7]] },
  beanstalk: { label: "Beanstalk", words: ["a giant beanstalk", "beanstalks"], room: 1.15, tall: 6.8, posts: [[0, 0, 0.5, 5]] },
  lotus: { label: "Giant lotus", words: ["a giant lotus", "giant lotuses"], room: 1.9, tall: 1.6, posts: [[0, 0, 1.1, 0.9]], sea: true, light: [0, 0.5, 0, 2.4, 0.7] },
  railway: { label: "Railway", words: ["a railway on stone arches", "railways on stone arches"], room: 1, tall: 1, rails: true },
  terraces: { label: "Hanging gardens", words: ["hanging gardens", "hanging gardens"], room: 2.3, tall: 4.9, boxes: [[1.84, 1.84, 0.62]], posts: [[0, 0, 1.4, 2.4]], light: [0, 0.6, 2.1, 2.2, 0.6] },
  orrery: { label: "Orrery", words: ["a brass orrery", "brass orreries"], room: 2.2, tall: 3.1, posts: [[0, 0, 0.46, 2.4], ...Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * 6.2832 + 0.26) * 1.86, Math.cos(i / 12 * 6.2832 + 0.26) * 1.86, 0.09, 0.8])], light: [0, 2.5, 0, 3.4, 0.9], turns: [0, 1, 2, 3].map((i) => ({ model: `orreryarm ${i}`, at: [0, [1.3, 1.5, 1.7, 1.9][i], 0], axis: "y", speed: [0.1, 0.17, 0.27, 0.42][i] })) },
  tallship: { label: "Tall ship", words: ["a tall ship at anchor", "tall ships at anchor"], room: 1.95, tall: 3.4, sea: true, bob: true, posts: [[-1, 0, 0.5, 1], [-0.3, 0, 0.5, 1], [0.4, 0, 0.5, 1], [1, 0, 0.4, 1]], light: [-1.6, 0.8, 0, 2, 0.7] },
  skyport: { label: "Airship mast", words: ["an airship at its mast", "airships at their masts"], room: 1.35, tall: 4.4, yard: [[-2.5, -0.6, 1.9]], posts: [[0, 0, 0.5, 3]], boxes: [[0.4, 0.32, 0.6, 0.98, 0.62]], light: [0.85, 0.4, 1.05, 1.5, 0.7], turns: [{ model: "skyport 1", at: [0, 3.38, 0], axis: "y", speed: 0.13, swing: 0.3, from: 1.34 }] },
  rainbow: { label: "Rainbow", words: ["a rainbow", "rainbows"], room: 0.4, tall: 0, sky: true }
};
var kindOf = (name) => buildings[name] || wonders[name];
var homes = Object.keys(buildings).filter((k) => buildings[k].home);

// src/core/recipe.js
var FORMAT = "small-gravity/1";
var amount = (standard, about, low, high) => ({ type: "number", min: 0, max: 1, standard, about, low, high });
var seed = (about) => ({ type: "seed", standard: 1, about });
var choice = (standard, options, about) => ({ type: "choice", standard, options, about });
var many = (standard, options, about) => ({ type: "many", standard, options, about });
var treeKinds = {
  leafy: "Leafy",
  blossom: "Blossom",
  pine: "Pine",
  poplar: "Poplar",
  palm: "Palm",
  willow: "Willow",
  umbrella: "Umbrella",
  mushroom: "Mushroom",
  cactus: "Cactus",
  curl: "Curly",
  puff: "Dandelion",
  crystal: "Crystal",
  maple: "Maple",
  birch: "Birch",
  fern: "Tree fern",
  bamboo: "Bamboo",
  baobab: "Baobab",
  banana: "Banana",
  tulip2: "Giant tulip",
  sunflower: "Sunflower",
  bells: "Bellflower",
  plume: "Feather grass",
  coral: "Coral",
  bare: "Winter tree",
  wisteria: "Wisteria",
  sequoia: "Giant sequoia",
  apple: "Apple tree",
  dragontree: "Dragon tree",
  mangrove: "Mangrove",
  fanpalm: "Fan palm",
  yucca: "Yucca",
  agave: "Agave",
  lupin: "Lupins",
  calla: "Calla lily",
  lampion: "Lamp plant",
  spiral: "Clipped spiral"
};
var placeKinds = Object.fromEntries(Object.entries(buildings).filter(([, b]) => b.label).map(([k, b]) => [k, b.label]));
var wonderKinds = { none: "None", ...Object.fromEntries(Object.entries(wonders).map(([k, b]) => [k, b.label])) };
var friendKinds = {
  birds: "Birds",
  butterflies: "Butterflies",
  balloons: "Balloons",
  koi: "Koi",
  whale: "Sky whale",
  jellies: "Sky jellies",
  airship: "Airship",
  dragon: "Dragon",
  sheep: "Sheep",
  deer: "Deer",
  hares: "Hares",
  swans: "Swans",
  cranes: "Cranes",
  rays: "Sky rays",
  turtle: "Garden turtle",
  dragonflies: "Dragonflies"
};
var waterKinds = { water: "Water", ice: "Ice", glow: "Glowing tide", mist: "Mist", lava: "Lava", honey: "Honey", milk: "Milk", silver: "Quicksilver", ink: "Starry ink", floes: "Drift ice", opal: "Mother of pearl", none: "None" };
var coverKinds = {
  grass: "Grass",
  moss: "Moss",
  petals: "Petals",
  stripes: "Mown stripes",
  quilt: "Patchwork",
  sand: "Raked sand",
  frost: "Frost",
  mosaic: "Mosaic",
  dust: "Moon dust",
  bare: "Bare rock",
  tulips: "Flower fields",
  leaves: "Fallen leaves",
  tea: "Tea rows",
  paddy: "Rice fields",
  heath: "Heather",
  salt: "Salt flats",
  lichen: "Lichen",
  crystals: "Crystal crust"
};
var weatherKinds = { none: "Clear", snow: "Snow", rain: "Rain", petals: "Petals", leaves: "Leaves", seeds: "Seeds", bubbles: "Bubbles", embers: "Embers", fireflies: "Fireflies" };
var backdropKinds = { clouds: "Painted clouds", deep: "Deep stars", spiral: "Spiral galaxy", giant: "Great neighbor", comet: "Comet", veils: "Light veils", feather: "Star feather", blossom: "Star blossom", wave: "Star wave", dusk: "Evening sky", day: "Daylight" };
var moonKinds = { any: "A mix", stone: "Old stone", ice: "Cracked ice", garden: "Tiny garden", crystal: "Crystal heart", ringed: "With a ring", broken: "Broken" };
var ringKinds = { none: "None", dust: "Dust", ice: "Ice", stones: "Stones", stars: "Stars", petals: "Petals", water: "Water", rainbow: "Rainbow" };
var ids = (table2) => Object.keys(table2);
var fields = {
  name: { type: "text", standard: "", max: 40, about: "What the planet is called." },
  seed: seed("The number the whole planet grows from. Any whole number. Change it for a different planet with the same settings."),
  shape: {
    form: choice("ball", formNames, "The body of the planet. Gravity always pulls toward its surface."),
    size: { type: "number", min: 6, max: 16, standard: 10, about: "Distance from the center to sea level, in meters. A traveler is about half a meter tall, a cottage a meter and a half." },
    stretch: { type: "number", min: -1, max: 1, standard: 0, about: "Squashed (-1) to stretched tall (1).", low: "Squashed", high: "Tall" },
    twist: { type: "number", min: -1, max: 1, standard: 0, about: "Turns the top against the bottom. You see it on every form but the ball.", low: "Left", high: "Right" },
    wobble: amount(0, "How lumpy the body is.", "Even", "Lumpy"),
    soft: amount(0.5, "How round the edges are. For block, gem, pancake, floating isle, star and heart.", "Crisp", "Round"),
    seed: seed("Changes where the lumps are.")
  },
  land: {
    style: choice("meadow", ids(landStyles), "The kind of landscape."),
    height: amount(0.5, "How high hills and mountains rise.", "Low", "High"),
    scale: amount(0.5, "Many small land forms (0) or a few big ones (1).", "Small", "Big"),
    steps: { type: "number", min: 0, max: 1, standard: null, about: "Smooth slopes (0) or carved cliffs with flat tops (1). Left out, the land style decides.", low: "Smooth", high: "Carved" },
    rough: amount(0.15, "Small bumps on top of the big forms.", "Calm", "Rugged"),
    rivers: amount(0.35, "How many rivers cut through the land, and how wide.", "None", "Many"),
    streams: amount(0.5, "Brooks that run down from high ground and fall over cliffs.", "None", "Many"),
    craters: amount(0, "Round craters on top of any landscape.", "None", "Many"),
    seed: seed("Changes the map of land and sea.")
  },
  water: {
    kind: choice("water", ids(waterKinds), "What fills the seas."),
    level: amount(0.48, "The share of the planet that is under water.", "Mostly land", "Mostly sea"),
    waves: amount(0.4, "How lively the surface is.", "Still", "Lively")
  },
  ground: {
    palette: choice("clover", paletteNames, "The color world for everything on and around the planet."),
    cover: choice("grass", ids(coverKinds), "What grows on open ground."),
    grass: amount(0.5, "How tall and thick the grass is.", "Short", "Tall"),
    snow: amount(0.08, "How far snow comes down from the peaks.", "None", "Everywhere"),
    beach: amount(0.4, "How wide the sandy shores are.", "None", "Wide"),
    colors: {
      type: "colors",
      standard: {},
      keys: ["grass", "rock", "sand", "water", "leaf", "bloom", "roof", "sky", "space"],
      about: `Your own colors in place of the palette's, as "#rrggbb". Related colors follow along.`
    }
  },
  nature: {
    trees: many(["leafy", "blossom", "pine"], ids(treeKinds), "The kinds of trees that grow here."),
    amount: amount(0.45, "How many trees.", "Few", "Forest"),
    size: amount(0.5, "How big trees grow.", "Small", "Giant"),
    flowers: amount(0.45, "How many flowers.", "None", "Everywhere"),
    rocks: amount(0.35, "How many loose rocks.", "None", "Many"),
    seed: seed("Changes where things grow.")
  },
  places: {
    kinds: many(["cottage", "windmill", "lighthouse"], ids(placeKinds), "What people have built."),
    wonder: choice("none", ids(wonderKinds), "One great landmark for the whole planet."),
    amount: amount(0.4, "How many buildings.", "A few", "A village"),
    paths: { type: "switch", standard: true, about: "Footpaths between the places." },
    lamps: amount(0.5, "Lamps along the paths.", "None", "Many"),
    seed: seed("Changes where things are built.")
  },
  sky: {
    time: amount(0.3, "Where the sun stands: 0 is noon, 0.5 a low sun, 1 midnight.", "Noon", "Midnight"),
    air: amount(0.55, "How thick the glow of air around the planet is.", "None", "Thick"),
    clouds: amount(0.4, "How many clouds.", "None", "Many"),
    weather: choice("none", ids(weatherKinds), "What drifts through the air."),
    backdrop: choice("clouds", ids(backdropKinds), "What lies behind the planet, far away."),
    ring: choice("none", ids(ringKinds), "A ring around the planet."),
    ringTilt: amount(0.35, "How far the ring leans.", "Level", "Leaning"),
    ringSize: amount(0.4, "How wide the ring is.", "Slim", "Wide"),
    moons: { type: "whole", min: 0, max: 4, standard: 1, about: "How many moons." },
    moon: choice("any", ids(moonKinds), "What the moons are made of."),
    aurora: amount(0, "Northern lights on the night side.", "None", "Bright"),
    friends: many(["birds"], ids(friendKinds), "Who lives there: on the ground, on the water and up in the air."),
    seed: seed("Changes clouds, moons and stars.")
  },
  marks: { type: "marks", standard: [], about: "What was shaped, planted or cleared by hand. Best left to the editor." }
};
var isLeaf = (f) => typeof f.type === "string";
var sections = Object.keys(fields).filter((k) => !isLeaf(fields[k]));
var brushTools = ["raise", "lower", "smooth", "level", "plant", "place", "clear", "flower"];
function checkRecipe(input) {
  const problems = [];
  const say = (path, message, fix) => problems.push({ path, message, fix });
  let source = input;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      say("", "This is not valid JSON.", "Check for missing quotes or commas.");
      source = {};
    }
  }
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    if (source !== void 0 && source !== null) say("", "A recipe has to be an object.", 'Start with { "seed": 1 }.');
    source = {};
  }
  if (source.format && source.format !== FORMAT) say("format", `Unknown format "${source.format}".`, `Use "${FORMAT}".`);
  const readLeaf = (value, f, path) => {
    const standard = f.standard;
    if (value === void 0 || value === null) return structuredClone(standard);
    if (f.type === "number" || f.type === "whole") {
      const v = Number(value);
      if (typeof value === "boolean" || !Number.isFinite(v)) {
        say(path, `Expected a number, got ${JSON.stringify(value)}.`, `Use ${f.min} to ${f.max}.`);
        return standard;
      }
      if (v < f.min || v > f.max) say(path, `${v} is out of range.`, `Use ${f.min} to ${f.max}.`);
      const c = clamp(v, f.min, f.max);
      return f.type === "whole" ? Math.round(c) : c;
    }
    if (f.type === "seed") return typeof value === "number" && Number.isFinite(value) ? Math.abs(Math.floor(value)) % 4294967296 : hashOf(value);
    if (f.type === "choice") {
      if (f.options.includes(value)) return value;
      say(path, `There is no "${value}" here.`, `Choose one of: ${f.options.join(", ")}.`);
      return standard;
    }
    if (f.type === "many") {
      const list = Array.isArray(value) ? value : [value];
      const good = [...new Set(list.filter((v) => f.options.includes(v)))];
      for (const v of list) if (!f.options.includes(v)) say(path, `There is no "${v}" here.`, `Choose from: ${f.options.join(", ")}.`);
      return good;
    }
    if (f.type === "switch") return !!value;
    if (f.type === "text") return String(value).slice(0, f.max);
    if (f.type === "colors") {
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        if (!f.keys.includes(k)) say(`${path}.${k}`, `There is no color called "${k}".`, `Use any of: ${f.keys.join(", ")}.`);
        else if (!/^#[0-9a-f]{6}$/i.test(v)) say(`${path}.${k}`, `"${v}" is not a color.`, 'Write colors like "#7fb35a".');
        else out[k] = v.toLowerCase();
      }
      return out;
    }
    if (f.type === "marks") {
      if (!Array.isArray(value)) {
        say(path, "Marks have to be a list.", "Leave them out if you are writing by hand.");
        return [];
      }
      return value.map((m, i) => {
        const at2 = Array.isArray(m?.at) && m.at.length === 3 && m.at.every(Number.isFinite) ? m.at : null;
        if (!at2 || !brushTools.includes(m.tool)) {
          say(`${path}[${i}]`, "This mark is not complete.", 'It needs "tool" and "at": [x, y, z].');
          return null;
        }
        return { tool: m.tool, at: at2, radius: clamp(Number(m.radius) || 0.12, 0.02, 0.8), amount: clamp(Number(m.amount) || 0.5, 0, 6), ...m.kind ? { kind: String(m.kind) } : {} };
      }).filter(Boolean);
    }
    return value;
  };
  const recipe = { format: FORMAT };
  for (const [key, f] of Object.entries(fields)) {
    if (isLeaf(f)) {
      recipe[key] = readLeaf(source[key], f, key);
      continue;
    }
    const from = source[key] ?? {};
    if (typeof from !== "object" || Array.isArray(from)) say(key, "This part has to be an object.", `For example "${key}": {}.`);
    recipe[key] = {};
    for (const [k, leaf] of Object.entries(f)) recipe[key][k] = readLeaf(from[k], leaf, `${key}.${k}`);
    for (const k of Object.keys(from)) if (!(k in f)) say(`${key}.${k}`, "This setting does not exist.", `Settings here: ${Object.keys(f).join(", ")}.`);
  }
  for (const k of Object.keys(source)) {
    if (!(k in fields) && !["format", "$schema"].includes(k)) say(k, "This part does not exist.", `Parts: ${Object.keys(fields).join(", ")}.`);
  }
  if (recipe.land.steps === null) recipe.land.steps = landStyles[recipe.land.style].steps;
  if (!recipe.name) recipe.name = nameFor(recipe.seed);
  return { ok: problems.length === 0, recipe, problems };
}
var completeRecipe = (input) => checkRecipe(input).recipe;
function shortRecipe(recipe) {
  const full = completeRecipe(recipe), out = { format: FORMAT, name: full.name, seed: full.seed };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const tidy = (v) => typeof v === "number" && !Number.isInteger(v) ? Math.round(v * 1e3) / 1e3 : v;
  for (const key of sections) {
    const part = {};
    for (const [k, f] of Object.entries(fields[key])) {
      const v = full[key][k];
      const standard = key === "land" && k === "steps" ? landStyles[full.land.style].steps : f.standard;
      if (!same(v, standard)) part[k] = tidy(v);
    }
    if (Object.keys(part).length) out[key] = part;
  }
  if (full.marks.length) {
    out.marks = full.marks.map((m) => ({ ...m, at: m.at.map((v) => Math.round(v * 1e4) / 1e4), radius: tidy(m.radius), amount: tidy(m.amount) }));
  }
  return out;
}
var starts = ["Pem", "Bram", "Lu", "Tolly", "Wil", "Mar", "Fen", "Ola", "Hux", "Nim", "Pip", "Cora", "Dew", "Ember", "Fig", "Gale", "Hollo", "Ivy", "Juni", "Kelp", "Lark", "Miri", "Nettle", "Oto", "Plum", "Quill", "Rook", "Sorrel", "Tam", "Umber", "Vesper", "Willo", "Yarrow", "Zinni", "Bobbin", "Clem", "Dapple", "Elder", "Thistle", "Gosling"];
var ends = ["berlune", "by", "mere", "wick", "dell", "ora", "ette", "low", "ling", "holm", "field", "wood", "moor", "ston", "bell", "fen", "more", "ley", "tide", "haven", "cot", "brook", "combe", "thorpe", "nest"];
var taken = /* @__PURE__ */ new Set(["Rookwood", "Dapplewood", "Plumette", "Nimby", "Pipette", "Willing", "Thistledown", "Elderwood", "Marley", "Marston", "Emberwood"]);
function nameFor(value) {
  const h = hashOf(`name ${value}`), a = starts[h % starts.length];
  for (let k = 0; ; k++) {
    const b = ends[(Math.floor(h / 97) + k * 5 + (k >> 2)) % ends.length], name = a + b;
    if (/[aeiou]$/.test(a) && /^[aeiou]/.test(b) || /(.)\1\1/.test(name) || a.toLowerCase().endsWith(b) || taken.has(name)) continue;
    return name;
  }
}

// src/core/streams.js
var { hypot: hypot5, floor: floor3, max: max5, min: min5, ceil, sqrt: sqrt4 } = Math;
function drain(t) {
  const { count, height, base, noise: noise2 } = t, { near: near3 } = t.grid;
  const next = new Int32Array(count).fill(-2), order = new Int32Array(count), run = new Float32Array(count);
  const steps = 160, bins = 2400, head = new Int32Array(bins).fill(-1), link = new Int32Array(count).fill(-1);
  const rank = (i) => clamp(floor3((height[i] + 0.09 * noise2.at(base[i * 3] * 0.9 + 3, base[i * 3 + 1] * 0.9, base[i * 3 + 2] * 0.9)) * steps) + 20, 0, bins - 1);
  let filled = 0;
  for (let i = 0; i < count; i++) if (height[i] <= 0) {
    next[i] = -1;
  }
  for (let i = 0; i < count; i++) {
    if (height[i] > 0) continue;
    for (let d = 0; d < 4; d++) if (height[near3[i * 4 + d]] > 0) {
      link[i] = head[0];
      head[0] = i;
      break;
    }
  }
  for (let b = 0; b < bins; b++) {
    while (head[b] >= 0) {
      const i = head[b];
      head[b] = link[i];
      order[filled++] = i;
      for (let d = 0; d < 4; d++) {
        const j = near3[i * 4 + d];
        if (next[j] !== -2) continue;
        next[j] = i;
        const a = i * 3, c = j * 3;
        run[j] = run[i] + hypot5(base[a] - base[c], base[a + 1] - base[c + 1], base[a + 2] - base[c + 2]);
        const r = max5(b, rank(j));
        link[j] = head[r];
        head[r] = j;
      }
    }
  }
  return { next, run };
}
var between2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
var dist = (a, b) => hypot5(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function resample(points, step) {
  const out = [points[0]];
  let left = step;
  for (let i = 1; i < points.length; i++) {
    let a = points[i - 1];
    const b = points[i];
    let d = dist(a, b);
    while (d >= left) {
      a = between2(a, b, left / d);
      out.push(a);
      d = dist(a, b);
      left = step;
    }
    left -= d;
  }
  const last = points[points.length - 1];
  if (dist(out[out.length - 1], last) > step * 0.4) out.push(last);
  return out;
}
function soften(points, rounds) {
  let p = points;
  for (let r = 0; r < rounds; r++) {
    p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : [0, 1, 2].map((k) => p[i - 1][k] * 0.25 + q[k] * 0.5 + p[i + 1][k] * 0.25));
  }
  return p;
}
function carveStreams(t, recipe) {
  const amount2 = recipe.land.streams, R = t.shape.size;
  t.brooks = [];
  if (amount2 < 0.02 || t.dry) return t.brooks;
  const random = randomFrom(`streams ${mix2(recipe.seed, recipe.land.seed)}`);
  const { count, height, base, up, cut, wet } = t;
  const { next, run } = drain(t);
  const wanted = Math.round(lerp(1, 7.5, amount2) * Math.pow(R / 10, 1.3));
  const taken2 = new Int8Array(count), brooks = t.brooks;
  const bare = t.shape.bare;
  for (let k = 0; k < wanted; k++) {
    let best = -1, high = 0;
    for (let tries = 0; tries < 70; tries++) {
      const p = t.spot(random(), random(), random()), i = t.nearest(p[0], p[1], p[2]);
      if (height[i] < 0.75 || run[i] < 1.8 || bare && bare(up[i * 3 + 1]) > 0) continue;
      let score = height[i] * 0.75 + min5(run[i], 8) * 0.2 + random() * 0.7;
      for (const b of brooks) for (let q = 0; q < b.line.length; q += 6) {
        const d = dist(b.line[q].base, p);
        if (d < 2.6) {
          score -= (2.6 - d) * 1.6;
          break;
        }
      }
      if (score > high) {
        high = score;
        best = i;
      }
    }
    if (best < 0) break;
    const ids2 = [];
    let at2 = best, joins = null;
    while (at2 >= 0 && ids2.length < 900) {
      ids2.push(at2);
      if (taken2[at2]) {
        joins = taken2[at2];
        break;
      }
      if (height[at2] <= 0) break;
      at2 = next[at2];
    }
    if (ids2.length < 14) continue;
    for (const i of ids2) if (!taken2[i]) taken2[i] = brooks.length + 1;
    let points = ids2.map((i) => [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]);
    points = resample(soften(points, 9), 0.09);
    if (points.length < 16) continue;
    const g = t.scratchGround || (t.scratchGround = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 });
    const total = points.length * 0.09, big = random.range(0.85, 1.2);
    let level2 = 1e9, shore = 0;
    points.forEach((p, i) => {
      if (t.ground(p[0], p[1], p[2], g).height > 4e-3) shore = i;
    });
    const line3 = points.map((p, i) => {
      t.ground(p[0], p[1], p[2], g);
      const s = i / (points.length - 1), h = g.height;
      level2 = min5(level2, i <= shore ? max5(0.018, h - 0.035) : h - 0.035);
      const l = hypot5(p[0], p[1], p[2]) || 1;
      return { base: [g.point[0] - g.up[0] * h, g.point[1] - g.up[1] * h, g.point[2] - g.up[2] * h], up: [...g.up], land: h, level: level2, half: (lerp(0.09, 0.2, sqrt4(s)) * big + 0.015 * Math.sin(i * 0.23)) * Math.pow(R / 10, 0.25) * lerp(0.35, 1, smooth(0, 0.08, s)), l };
    });
    for (let round16 = 0; round16 < 3; round16++) for (let i = 1; i < line3.length - 1; i++) {
      const a = line3[i - 1].level, b = line3[i].level, c = line3[i + 1].level;
      if (a - c < 0.12) line3[i].level = min5(b, max5(c, (a + b + c) / 3));
    }
    brooks.push({ line: line3, total, joins });
  }
  const nearest = /* @__PURE__ */ new Map();
  for (const b of brooks) for (let q = 0; q < b.line.length; q++) {
    const s = b.line[q], reach2 = s.half * 1.9 + 0.12;
    if (s.level < -0.02) continue;
    for (const i of around(t, s.base, reach2)) {
      const d = hypot5(base[i * 3] - s.base[0], base[i * 3 + 1] - s.base[1], base[i * 3 + 2] - s.base[2]) / s.half;
      const old = nearest.get(i);
      if (!old || d < old[0]) nearest.set(i, [d, s]);
    }
  }
  for (const [i, [d, s]] of nearest) {
    if (height[i] <= 0) continue;
    const bed = s.level - 0.1, w = 1 - smooth(0.62, 1.5, d);
    cut[i] = max5(cut[i], (height[i] - bed) * w);
    if (cut[i] < 0) cut[i] = 0;
    wet[i] = max5(wet[i], 1 - smooth(0.9, 2.1, d));
  }
  return brooks;
}
var brooksRandom = (b) => Math.abs(Math.sin(b.total * 91.7 + b.line[0].land * 47.3));
function around(t, p, reach2) {
  const start = t.nearest(p[0], p[1], p[2]), { near: near3 } = t.grid, base = t.base, list = [start], seen = new Set(list);
  for (let k = 0; k < list.length; k++) for (let d = 0; d < 4; d++) {
    const j = near3[list[k] * 4 + d];
    if (seen.has(j)) continue;
    seen.add(j);
    if (hypot5(base[j * 3] - p[0], base[j * 3 + 1] - p[1], base[j * 3 + 2] - p[2]) < reach2) list.push(j);
  }
  return list;
}
function pourStreams(t) {
  const position = [], normal = [], flow = [], index = [], falls = [];
  const across2 = [-1, -0.62, 0, 0.62, 1];
  for (const b of t.brooks || []) {
    const pts = [];
    const L = b.line;
    let i = 0;
    const place = (s, lift = 0) => [0, 1, 2].map((k) => s.base[k] + s.up[k] * (s.level + lift));
    while (i < L.length) {
      const s = L[i];
      let j = i;
      while (j + 1 < L.length && L[j].level - L[j + 1].level > 0.055) j++;
      const drop = s.level - L[j].level;
      if (j > i && drop > 0.26) {
        const a = place(s), z = L[j], end = place(z), u = s.up;
        let ox = end[0] - a[0], oy = end[1] - a[1], oz = end[2] - a[2];
        const down = -(ox * u[0] + oy * u[1] + oz * u[2]);
        ox += u[0] * down;
        oy += u[1] * down;
        oz += u[2] * down;
        const flat2 = hypot5(ox, oy, oz) || 1e-3, n = max5(4, ceil(drop / 0.075));
        const far3 = max5(flat2, 0.1) + 0.07 + min5(0.12, drop * 0.05);
        ox /= flat2;
        oy /= flat2;
        oz /= flat2;
        for (let k2 = 0; k2 < n; k2++) {
          const w = k2 / n, y = w * w;
          pts.push({ p: [a[0] + ox * far3 * w - u[0] * down * y, a[1] + oy * far3 * w - u[1] * down * y, a[2] + oz * far3 * w - u[2] * down * y], up: u, half: s.half * lerp(0.92, 0.78, w), steep: smooth(0.05, 0.3, w), out: [ox, oy, oz] });
        }
        const foot = [a[0] + ox * far3 - u[0] * down, a[1] + oy * far3 - u[1] * down, a[2] + oz * far3 - u[2] * down];
        falls.push({ at: foot, up: [...z.up], drop, half: s.half, top: a });
        let k = j;
        const land = L[j].base;
        while (k < L.length && k < j + 6) {
          const f4 = (k - j) / 6, q = place(L[k]);
          const push = (far3 - flat2) * (1 - f4);
          pts.push({ p: [q[0] + ox * push, q[1] + oy * push, q[2] + oz * push], up: L[k].up, half: L[k].half * (1.4 - 0.4 * f4), steep: 0.55 * (1 - f4), out: null });
          k++;
          if (k < L.length && L[k - 1].level - L[k].level > 0.055) break;
        }
        i = max5(k, j + 1);
        continue;
      }
      pts.push({ p: place(s), up: s.up, half: s.half * (i < 3 ? 0.4 + i * 0.2 : 1), steep: clamp((i > 0 ? L[i - 1].level - s.level : 0) * 6), out: null });
      i++;
    }
    if (pts.length < 6) continue;
    const e = pts[pts.length - 1], f = pts[pts.length - 3];
    if (!b.joins) for (let k = 1; k <= 3; k++) pts.push({ p: [0, 1, 2].map((q) => e.p[q] + (e.p[q] - f.p[q]) * 0.5 * k - e.up[q] * 0.035 * k), up: e.up, half: e.half * (1 + k * 0.18), steep: 0, out: null });
    let run = 0, clock = brooksRandom(b) * 40;
    const start = position.length / 3;
    for (let q = 0; q < pts.length; q++) {
      const c = pts[q], a = pts[max5(0, q - 1)].p, d = pts[min5(pts.length - 1, q + 1)].p;
      let tx = d[0] - a[0], ty = d[1] - a[1], tz = d[2] - a[2];
      const l = hypot5(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      const u = c.up;
      let sx = ty * u[2] - tz * u[1], sy = tz * u[0] - tx * u[2], sz = tx * u[1] - ty * u[0];
      let m = hypot5(sx, sy, sz);
      if (m < 0.2 && c.out) {
        sx = c.out[1] * u[2] - c.out[2] * u[1];
        sy = c.out[2] * u[0] - c.out[0] * u[2];
        sz = c.out[0] * u[1] - c.out[1] * u[0];
        m = hypot5(sx, sy, sz);
      }
      sx /= m || 1;
      sy /= m || 1;
      sz /= m || 1;
      const nx = sy * tz - sz * ty, ny = sz * tx - sx * tz, nz = sx * ty - sy * tx;
      if (q) {
        const d2 = dist(c.p, pts[q - 1].p);
        run += d2;
        clock += d2 / lerp(0.42, 2.1, (c.steep + pts[q - 1].steep) / 2);
      }
      for (const v of across2) {
        const w = v * c.half * 1.12, belly = (1 - v * v) * 0.018;
        position.push(c.p[0] + sx * w + nx * belly, c.p[1] + sy * w + ny * belly, c.p[2] + sz * w + nz * belly);
        normal.push(nx + sx * v * 0.2, ny + sy * v * 0.2, nz + sz * v * 0.2);
        flow.push(clock, v, c.steep, run);
      }
      if (q) for (let k = 0; k < 4; k++) {
        const o = start + (q - 1) * 5 + k;
        index.push(o, o + 5, o + 1, o + 1, o + 5, o + 6);
      }
    }
    for (let q = start; q < position.length / 3; q++) flow[q * 4 + 3] /= run || 1;
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), flow: Float32Array.from(flow), index: Uint32Array.from(index), falls };
}

// src/core/paths.js
var { hypot: hypot6, max: max6, abs: abs3, min: min6 } = Math;
function netOf(t) {
  const { grid: grid3 } = t;
  if (grid3.net) return grid3.net;
  const nodes = [], index = /* @__PURE__ */ new Map(), links = [];
  const node = (v) => {
    if (!index.has(v)) {
      index.set(v, nodes.length);
      nodes.push(v);
      links.push(/* @__PURE__ */ new Set());
    }
    return index.get(v);
  };
  const join2 = (a, b) => {
    if (a !== b) {
      links[a].add(b);
      links[b].add(a);
    }
  };
  if (grid3.kind === "ring") {
    const U = Math.round(grid3.nu / 4.14), V = Math.round(grid3.nv / 4.08), at2 = (i, j) => node(Math.round(i % U * grid3.nu / U) % grid3.nu * grid3.nv + Math.round(j % V * grid3.nv / V) % grid3.nv);
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      join2(at2(i, j), at2(i + 1, j));
      join2(at2(i, j), at2(i, j + 1));
      join2(at2(i, j), at2(i + 1, j + 1));
      join2(at2(i + 1, j), at2(i, j + 1));
    }
  } else {
    const M = 36, m = grid3.n + 1;
    for (let f = 0; f < 6; f++) {
      const at2 = (i, j) => node(grid3.faceMap[f * m * m + Math.round(j * grid3.n / M) * m + Math.round(i * grid3.n / M)]);
      for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
        join2(at2(i, j), at2(i + 1, j));
        join2(at2(i, j), at2(i, j + 1));
        join2(at2(i + 1, j), at2(i + 1, j + 1));
        join2(at2(i, j + 1), at2(i + 1, j + 1));
        join2(at2(i, j), at2(i + 1, j + 1));
        join2(at2(i + 1, j), at2(i, j + 1));
      }
    }
  }
  return grid3.net = { nodes, links: links.map((s) => Int32Array.from(s)) };
}
var PathFinder = class {
  constructor(terrain, blocks = []) {
    this.t = terrain;
    this.net = netOf(terrain);
    const n = this.net.nodes.length;
    this.used = new Uint8Array(n);
    this.toll = new Float32Array(n);
    this.blocks = blocks;
  }
  /** Marks ground that belongs to a building. */
  block(p, r) {
    const { nodes } = this.net, { base } = this.t;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i] * 3;
      if (hypot6(base[a] - p[0], base[a + 1] - p[1], base[a + 2] - p[2]) < r) this.toll[i] = 40;
    }
  }
  closest(p) {
    const { nodes } = this.net, { base } = this.t;
    let best = 0, d = 1e9;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i] * 3, q = (base[a] - p[0]) ** 2 + (base[a + 1] - p[1]) ** 2 + (base[a + 2] - p[2]) ** 2;
      if (q < d) {
        d = q;
        best = i;
      }
    }
    return best;
  }
  /** The easiest way from a point to the net of paths so far (or to `goal`). Returns points at sea level, or null. */
  find(from, goal = null, limit = 60) {
    const { nodes, links } = this.net, { base, height, coast, wet } = this.t, n = nodes.length;
    const cost = new Float32Array(n).fill(1e9), back = new Int32Array(n).fill(-1);
    const heap = [], push = (i, c) => {
      heap.push([c, i]);
      let k = heap.length - 1;
      while (k) {
        const p = k - 1 >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (; ; ) {
          let c = k * 2 + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[k][0] <= heap[c][0]) break;
          [heap[c], heap[k]] = [heap[k], heap[c]];
          k = c;
        }
      }
      return top;
    };
    const start = this.closest(from), aim = goal ? this.closest(goal) : -1;
    cost[start] = 0;
    push(start, 0);
    let end = -1;
    while (heap.length) {
      const [c, i] = pop();
      if (c > cost[i] + 1e-3) continue;
      if (c > limit) break;
      if (aim >= 0 ? i === aim : this.used[i] && i !== start) {
        end = i;
        break;
      }
      const vi = nodes[i], a = vi * 3;
      for (const j of links[i]) {
        const vj = nodes[j], b = vj * 3, d = hypot6(base[a] - base[b], base[a + 1] - base[b + 1], base[a + 2] - base[b + 2]);
        const hj = height[vj], slope2 = abs3(hj - height[vi]) / d;
        let k = 1 + 15 * max6(0, slope2 - 0.12) + this.toll[j];
        if (hj <= 0.02) k += hj < -0.5 ? 16 : 7;
        else if (coast[vj] < 0.4) k += 0.8;
        if (wet[vj] > 0.4) k += 2.5;
        if (this.used[j]) k *= 0.35;
        const next = c + d * k;
        if (next < cost[j]) {
          cost[j] = next;
          back[j] = i;
          push(j, next);
        }
      }
    }
    if (end < 0) return null;
    const ids2 = [];
    for (let i = end; i >= 0; i = back[i]) ids2.push(i);
    ids2.reverse();
    return { ids: ids2, points: ids2.map((i) => {
      const a = nodes[i] * 3;
      return [base[a], base[a + 1], base[a + 2]];
    }) };
  }
  use(ids2) {
    for (const i of ids2) this.used[i] = 1;
  }
};

// src/core/rails.js
var { sin: sin4, cos: cos4, PI: PI2, hypot: hypot7, max: max7, min: min7, round: round2, abs: abs4, pow: pow2, ceil: ceil2 } = Math;
var TAU = PI2 * 2;
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var unit = (v) => {
  const l = hypot7(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
var far = (a, b) => hypot7(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
var across = (u, v) => {
  const d = dot(u, v);
  return v.map((c, k) => c - u[k] * d);
};
var sideOf = (up, go) => [up[1] * go[2] - up[2] * go[1], up[2] * go[0] - up[0] * go[2], up[0] * go[1] - up[1] * go[0]];
var bay = 1.5;
var pillars = [0.7, 1.4, 2.3, 3.4, 5];
function ringAround(t, c, up, length2, count, stride, g) {
  const a = unit(across(up, abs4(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = [up[1] * a[2] - up[2] * a[1], up[2] * a[0] - up[0] * a[2], up[0] * a[1] - up[1] * a[0]], n = ceil2(length2 / stride), s = length2 / n, list = [];
  for (let k = 0; k < count; k++) {
    const w = k / count * TAU;
    let d = a.map((v, i) => v * cos4(w) + b[i] * sin4(w)), p = c, h = 0, u = up;
    for (let i = 0; i < n; i++) {
      t.ground(p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s, g);
      u = [...g.up];
      h = g.height;
      p = g.point.map((v, j) => v - u[j] * h);
      d = unit(across(u, d));
    }
    list.push({ p, up: u, h });
  }
  return list;
}
function levels(ring, dry, clear, steep, rounds) {
  const n = ring.length, H = ring.map((o) => (dry ? o.h : max7(0, o.h)) + clear), gap = ring.map((o, i) => far(o.p, ring[(i + 1) % n].p));
  for (let turn = 0; turn < 2; turn++) {
    for (let i = 0; i < n * 2; i++) {
      const a = i % n, b = (a + 1) % n;
      H[b] = max7(H[b], H[a] - gap[a] * steep);
    }
    for (let i = n * 2; i > 0; i--) {
      const a = i % n, b = (a + n - 1) % n;
      H[b] = max7(H[b], H[a] - gap[b] * steep);
    }
  }
  for (let k = 0; k < rounds; k++) {
    const old = H.slice();
    for (let i = 0; i < n; i++) H[i] = (old[(i + n - 1) % n] + old[i] * 2 + old[(i + 1) % n]) / 4;
  }
  return H;
}
function planRails(t, random, size) {
  let best = null;
  for (const [part, ...how] of [[1, 90, [0.82, 0.42], 3.6, 0.1], [0.82, 150, [0.34, 0.5], 4.4, 0.14], [0.68, 260, [0.24, 0.42], 4.8, 0.17]]) {
    const line3 = search(t, random, size * part, ...how);
    if (line3 && (!best || line3.rough < best.rough)) best = line3;
    if (best?.rough <= 1) break;
  }
  return best?.rough <= 1.85 ? best : null;
}
function search(t, random, scale, tries, [near0, wide0], limit, steep) {
  const R = t.shape.size, g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 }, clear = 1.04 * scale, list = [];
  const seen = t.shape.seen;
  for (let k = 0; k < tries; k++) {
    const q = t.spot(random(), random(), random()), size = random(), luck = random();
    t.ground(q[0], q[1], q[2], g);
    const up = [...g.up], c = g.point.map((v2, i) => v2 - up[i] * g.height), length2 = max7(2.7 * scale, R * (k % 3 || near0 < 0.8 ? near0 + size * wide0 : 0.5 + size * 0.4)), count = 20, ring = ringAround(t, c, up, length2, count, R * 0.09, g);
    let wrong = 0, near3 = 1e9, long = 0;
    const gaps = ring.map((o, i) => {
      const l = far(o.p, ring[(i + 1) % count].p);
      long += l;
      near3 = min7(near3, l);
      return l;
    }), mean = long / count;
    if (max7(...gaps) > mean * 1.55 || near3 < mean * 0.5 || long < 14 * scale) continue;
    for (let i = 0; i < count; i++) {
      const a = ring[i], b = ring[(i + 1) % count], d = ring[(i + 2) % count], v2 = unit(sub(b.p, a.p)), w = unit(sub(d.p, b.p)), turn = Math.acos(clamp(dot(v2, w), -1, 1));
      if (turn * (bay * scale) / mean > 0.36) wrong = 9;
      if (dot(a.up, b.up) < 0.55 || !t.shape.open(a.p[0] + a.up[0] * 0.3, a.p[1] + a.up[1] * 0.3, a.p[2] + a.up[2] * 0.3, a.up, 3.6 * scale)) wrong = 9;
      for (let j = i + 3; j < count - (i < 3 ? 3 - i : 0); j++) if (far(a.p, ring[j].p) < 2.6 * scale) wrong = 9;
      if (wrong) break;
    }
    if (wrong) continue;
    const H = levels(ring, t.dry, clear, steep, 2), over = ring.map((o, i) => H[i] - (t.dry ? o.h : max7(0, o.h))), top = max7(...over), mid = over.reduce((s, v2) => s + v2, 0) / count, sea = ring.filter((o) => o.h < -0.05).length / count;
    if (top > limit * scale) continue;
    const facing2 = seen ? seen.home !== void 0 ? 1 - abs4(up[seen.axis] - seen.home) : seen.top ? up[1] : abs4(up[seen.axis]) : 0;
    const v = 2.4 * (length2 / R) - (mid - clear) * 1.5 - (top - clear) * 0.35 - abs4(sea - 0.35) * 0.9 + facing2 * 1.1 + luck * 0.35 - wrong;
    list.push({ v, c, up, length: length2 });
  }
  list.sort((a, b) => b.v - a.v);
  const laid = [];
  let best = null;
  for (const o of list) {
    if (laid.some((q) => far(q.c, o.c) < 0.3 * o.length && abs4(q.length - o.length) < 0.2 * o.length)) continue;
    laid.push(o);
    const line3 = lay(t, o, scale, clear, steep, g);
    if (!best || line3.rough < best.rough) best = line3;
    if (best.rough <= 1 || laid.length > 7) break;
  }
  return best;
}
function lay(t, best, scale, clear, steep, g) {
  const fine = 120, ring = ringAround(t, best.c, best.up, best.length, fine, 0.3, g);
  for (let k = 0; k < 6; k++) {
    const old = ring.map((o) => o.up);
    ring.forEach((o, i) => {
      o.up = unit([0, 1, 2].map((j) => old[(i + fine - 1) % fine][j] + old[i][j] * 2 + old[(i + 1) % fine][j]));
    });
  }
  const H = levels(ring, t.dry, clear + 0.06, steep, 14), line3 = ring.map((o, i) => o.p.map((v, j) => v + o.up[j] * H[i])), gaps = line3.map((p, i) => far(p, line3[(i + 1) % fine])), long = gaps.reduce((s, v) => s + v, 0), n = max7(8, round2(long / (bay * scale)));
  const joints = [];
  for (let i = 0, at2 = 0, run = 0; i < n; i++) {
    const s = i / n * long;
    while (at2 < fine - 1 && run + gaps[at2] < s) run += gaps[at2++];
    const f = clamp((s - run) / gaps[at2]), a = at2, b = (at2 + 1) % fine;
    joints.push({ p: line3[a].map((v, j) => v + (line3[b][j] - v) * f), up: unit(ring[a].up.map((v, j) => v + (ring[b].up[j] - v) * f)) });
  }
  const bays = [], posts = [], taken2 = [];
  joints.forEach((a, i) => {
    const b = joints[(i + 1) % n], z = joints[(i + n - 1) % n], l = far(a.p, b.p), go = unit(sub(b.p, a.p)), up = unit(across(go, a.up.map((v, j) => v + b.up[j]))), mid = a.p.map((v, j) => (v + b.p[j]) / 2);
    bays.push({ p: mid, up, go, scale: l / bay, look: i % 5 === 2 ? 1 : i % 3 === 0 ? 2 : 0 });
    t.ground(mid[0], mid[1], mid[2], g);
    const low = g.point.map((v, j) => v - g.up[j] * g.height);
    taken2.push({ p: low, r: 0.42 * scale, trees: 1 * scale, over: true, kind: "rails", top: far(low, mid) + 0.62 * scale });
    t.ground(a.p[0], a.p[1], a.p[2], g);
    const foot = [...g.point], deep = dot(sub(a.p, foot), a.up) / scale - 0.74, want = deep + 0.34;
    let look = pillars.findIndex((v) => v >= want);
    if (look < 0) look = pillars.length - 1;
    posts.push({ p: a.p, up: a.up, go: unit(across(a.up, sub(b.p, z.p))), scale, look, foot, high: deep * scale + 0.7 * scale });
    taken2.push({ p: g.point.map((v, j) => v - g.up[j] * g.height), r: 0.34 * scale, trees: 1 * scale, kind: "rails" });
  });
  let rough = 0;
  bays.forEach((a, i) => {
    const b = bays[(i + 1) % n];
    rough = max7(rough, abs4(dot(b.go, sideOf(a.up, a.go))) / 0.26, dot(b.go, a.up) / 0.1, abs4(dot(sideOf(b.up, b.go), a.up)) / 0.07);
  });
  return { rough, key: joints.map((o) => o.p.map((v) => v.toFixed(2))).join(), c: best.c, up: best.up, wide: best.length, scale, bays, posts, taken: taken2, joints, long, trains: long > 40 * scale ? 2 : 1 };
}
var AXLES = [1.2125, 0.9625, 0.7875, 0.5375].flatMap((v) => [v, -v]);
function onRails(rails, s, wheels, out = {}) {
  const J = rails.joints, n = J.length, at2 = (d) => {
    let u = (d / rails.long % 1 + 1) % 1 * n;
    const i = Math.floor(u) % n, f = u - Math.floor(u), a = J[i], b = J[(i + 1) % n];
    return [a.p.map((v, k) => v + (b.p[k] - v) * f), a.up.map((v, k) => v + (b.up[k] - v) * f), i, f];
  };
  const [A, U] = at2(s + wheels), [B, V] = at2(s - wheels), go = unit(sub(A, B)), up = unit(across(go, U.map((v, k) => v + V[k])));
  out.p = A.map((v, k) => (v + B[k]) / 2);
  out.go = go;
  out.up = up;
  const S = rails.scale, sides3 = rails.sides ||= rails.bays.map((o) => sideOf(o.up, o.go)), step = rails.long / n / S;
  let rise = 0;
  for (const e of AXLES) {
    const [p, , i, f] = at2(s + wheels * e), h = dot(sub(p, out.p), up);
    for (const [j, away] of [[i, 0], [(i + 1) % n, (1 - f) * step], [(i + n - 1) % n, f * step]]) {
      const k = clamp((0.5 - away) / 0.4);
      if (k) rise = max7(rise, h + abs4(dot(sides3[j], up)) * 0.13 * S * k * k * (3 - 2 * k));
    }
  }
  out.p = out.p.map((v, k) => v + up[k] * (rise + 2e-3 * S));
  return out;
}
var apart = 1.42;
function trainOf(rails) {
  const list = [], S = rails.scale, n = rails.trains > 1 ? 3 : 4;
  for (let k = 0; k < rails.trains; k++) for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    list.push({ name: `train-${k}-car-${i}`, model: i && !last ? "railcar 1" : "railcar 0", speed: 0.95 * S, at(s) {
      const o = onRails(rails, s + k / rails.trains * rails.long - i * apart * S, 0.4 * S);
      if (last) o.go = o.go.map((v) => -v);
      return o;
    } });
  }
  return list;
}

// src/core/places.js
var { hypot: hypot8, max: max8, min: min8, abs: abs5, round: round3, PI: PI3, cos: cos5, sin: sin5 } = Math;
var far2 = (a, b) => hypot8(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function tangents(u) {
  const x = abs5(u[1]) < 0.9 ? [u[2], 0, -u[0]] : [0, -u[2], u[1]], l = hypot8(...x);
  x[0] /= l;
  x[1] /= l;
  x[2] /= l;
  return [x, [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]]];
}
function shownSide(shape, up) {
  const s = shape.seen;
  if (!s) return 0;
  return s.home !== void 0 ? 1 - abs5(up[s.axis] - s.home) * 1.6 : s.top ? max8(0, up[1]) : s.want > 0.5 ? abs5(up[s.axis]) : 1 - abs5(up[s.axis]) * 0.8;
}
function facing(up, dir) {
  const q = standing(up[0], up[1], up[2], 0), turn = (v) => {
    const [x, y, z, w] = q, cx = y * v[2] - z * v[1] + w * v[0], cy = z * v[0] - x * v[2] + w * v[1], cz = x * v[1] - y * v[0] + w * v[2];
    return [v[0] + 2 * (y * cz - z * cy), v[1] + 2 * (z * cx - x * cz), v[2] + 2 * (x * cy - y * cx)];
  };
  const X = turn([1, 0, 0]), Z = turn([0, 0, 1]);
  return Math.atan2(dir[0] * X[0] + dir[1] * X[1] + dir[2] * X[2], dir[0] * Z[0] + dir[1] * Z[1] + dir[2] * Z[2]);
}
function handPlace(mark, p, up, items) {
  const [kind, number = hashOf(`hand ${mark.at}`)] = String(mark.kind || "cottage").split(" ");
  const other = items.length ? items.reduce((a, b) => far2(a.base, p) < far2(b.base, p) ? a : b) : null, d = other ? [0, 1, 2].map((n) => other.base[n] - p[n]) : tangents(up)[0], k = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
  return { kind, variant: Number(number) % (kindOf(kind)?.variants || 1), look: d.map((v, n) => v - up[n] * k), r: kindOf(kind)?.room };
}
function planPlaces(t, recipe) {
  const { places, marks } = recipe, R = t.shape.size, bare = t.shape.bare;
  const plan = { items: [], paths: [], taken: [], village: null, wonder: null, lamps: [], bridges: [], piers: [] };
  const seed2 = mix2(mix2(recipe.seed, recipe.land.seed), places.seed), random = randomFrom(`places ${seed2}`);
  const { height, coast, base, up, wet } = t;
  const clears = marks.filter((m) => m.tool === "clear"), cleared = clears.map((m) => ({ p: m.at.map((v) => v * R), r: m.radius * R }));
  const byHand = marks.filter((m) => m.tool === "place" && m.kind);
  if (!places.kinds.length && !byHand.length && places.wonder === "none") return plan;
  const g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 };
  const survey = (p, r) => {
    const i = t.nearest(p[0], p[1], p[2]), u = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], [x, z] = tangents(u);
    let low = 1e9, high = -1e9, sum = 0, sea = 0, damp = 0, n = 0, drop = 0, rise = 0;
    for (const ring of [0, 0.55, 1]) for (let k = 0; k < (ring ? 8 : 1); k++) {
      const a = k / 8 * PI3 * 2 + ring, c = cos5(a) * r * ring, s = sin5(a) * r * ring, j = t.nearest(p[0] + x[0] * c + z[0] * s, p[1] + x[1] * c + z[1] * s, p[2] + x[2] * c + z[2] * s), h = height[j];
      low = min8(low, h);
      high = max8(high, h);
      sum += h;
      n++;
      if (h <= 0 && !t.dry) sea++;
      damp = max8(damp, wet[j]);
      if (ring === 1) {
        const up1 = (base[j * 3] - p[0]) * u[0] + (base[j * 3 + 1] - p[1]) * u[1] + (base[j * 3 + 2] - p[2]) * u[2];
        drop = max8(drop, -up1);
        rise = max8(rise, up1);
      }
    }
    return { i, up: u, level: sum / n, spread: high - low + max8(0, drop - r * r / (R * 1.5) - 0.02) * 1.6, low, high, sea: sea / n, damp, rise: rise / (r * r) };
  };
  const sites = [];
  for (let k = 0; k < 520; k++) {
    const p = t.spot(random(), random(), random()), i = t.nearest(p[0], p[1], p[2]);
    if (height[i] < (t.dry ? -9 : 0.1) || bare && bare(up[i * 3 + 1]) > 0.02) continue;
    if (cleared.some((c) => far2(c.p, p) < c.r)) continue;
    const s = survey(p, 0.8);
    if (s.sea > 0 || s.damp > 0.2) continue;
    sites.push({ p, luck: random(), ...s, h: height[i], coast: t.dry ? 4 : coast[i] });
  }
  const free = (p, r, slack = 0.12) => plan.taken.every((o) => far2(o.p, p) > o.r + r + slack);
  const clear = (s, tall) => {
    const lift = max8(0, s.level);
    return (s.over ??= {})[tall] ??= t.shape.open(s.p[0] + s.up[0] * lift, s.p[1] + s.up[1] * lift, s.p[2] + s.up[2] * lift, s.up, tall + 0.5);
  };
  const shore = (s) => s.shore ??= (t.brooks || []).reduce((low, b) => b.line.reduce((m, q) => min8(m, far2(q.base, s.p) - q.half), low), 99);
  const pick = (score, r, tries = sites, tall = 1.6) => {
    let best = null, high = -1e9;
    for (const [deep, away2] of [[0.16, 1], [0.34, 1], [0.34, 0.55]]) {
      for (const s of tries) {
        if (s.rise * r * r > deep || !free(s.p, r) || shore(s) < r * away2 + 0.1 || !clear(s, tall)) continue;
        const v = score(s);
        if (v > high) {
          high = v;
          best = s;
        }
      }
      if (high > -50) break;
    }
    return high > -50 ? best : null;
  };
  const wide2 = (p, r) => survey(p, r);
  const front = (s, look, r, level2) => {
    const l = hypot8(...look) || 1, f = look.map((v) => v / l), side = [s.up[1] * f[2] - s.up[2] * f[1], s.up[2] * f[0] - s.up[0] * f[2], s.up[0] * f[1] - s.up[1] * f[0]];
    let best = look, least = 1e9;
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, PI3]) {
      const d = [0, 1, 2].map((n) => f[n] * cos5(a) + side[n] * sin5(a));
      let bad = 0;
      for (const k of [0.9, 1.2, 1.5]) for (const w of [-0.2, 0.2]) {
        const h = height[t.nearest(...[0, 1, 2].map((n) => s.p[n] + (d[n] * k + (side[n] * cos5(a) - f[n] * sin5(a)) * w) * r))];
        bad = max8(bad, h - level2 - 0.2, h <= 0.02 && !t.dry ? 1 : 0);
      }
      if (bad <= 0) return d;
      if (bad < least - 0.05) {
        least = bad;
        best = d;
      }
    }
    return best;
  };
  const put = (kind, s, look, variant = 0, hand = false, scale = 1) => {
    const r = (kindOf(kind)?.room || 0.8) * scale, id = `${kind} ${plan.items.filter((i) => i.kind === kind).length}`;
    const level2 = max8(t.dry ? -9 : 0.12, s.level * 0.7 + s.high * 0.3);
    if (!hand && !kindOf(kind)?.open && buildings[kind]) look = front(s, look, r, level2);
    const item = { id, kind, variant, base: s.p, up: s.up, level: level2, r, look, hand, ...scale === 1 ? {} : { scale } };
    plan.items.push(item);
    plan.taken.push({ p: s.p, r, kind });
    return item;
  };
  const toward = (s, q) => {
    const d = [q[0] - s.p[0], q[1] - s.p[1], q[2] - s.p[2]], k = d[0] * s.up[0] + d[1] * s.up[1] + d[2] * s.up[2];
    return [d[0] - s.up[0] * k, d[1] - s.up[1] * k, d[2] - s.up[2] * k];
  };
  const has = (k) => places.kinds.includes(k), more = clamp(places.amount) * Math.pow(R / 10, 1.1);
  const cones = t.features.filter((f) => f.kind === "cone"), cone = (p) => cones.length ? min8(...cones.map((f) => abs5(far2(p, [f.x, f.y, f.z]) - f.r - 2.2))) * 0.45 : 0;
  const great = wonders[places.wonder];
  if (great?.rails) {
    const rails = planRails(t, random, round3(clamp(Math.pow(R / 10, 0.7), 0.72, 1.2) * 100) / 100);
    if (rails) {
      plan.wonder = { kind: places.wonder, base: rails.c, up: rails.up, look: tangents(rails.up)[1], level: 0, r: 0.3, wonder: true, rails, scale: rails.scale };
      plan.taken.push(...rails.taken);
    }
  } else if (great && !great.sky) {
    const scale = clamp(Math.pow(R / 10, 0.7), 0.72, 1.2), r = great.room * scale, tall = great.tall * scale;
    let best = null, high = -1e9;
    if (great.sea && !t.dry) for (let k = 0; k < 900; k++) {
      const p = t.spot(random(), random(), random()), i = t.nearest(p[0], p[1], p[2]), luck = random();
      if (height[i] > -0.3 || coast[i] > -r - 0.25 || bare && bare(up[i * 3 + 1]) > 0.02) continue;
      const u = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], v = shownSide(t.shape, u) * 2 + luck * 0.8 - abs5(-coast[i] - r - 1.2) * 0.4;
      if (v > high) {
        high = v;
        best = { p, up: u, level: 0, high: 0 };
      }
    }
    if (!best) for (const s of sites) {
      const w = survey(s.p, r);
      if (w.sea > 0.12 || w.spread > 1.5) continue;
      const v = 3 - w.spread * 1.9 - w.sea * 3 + min8(s.h, 1.8) * 0.5 + shownSide(t.shape, s.up) * 2 - cone(s.p) * 0.7 + s.luck * 0.8 - (shore(s) < r + 0.1 ? 3 : 0);
      if (v > high && clear(s, tall)) {
        high = v;
        best = { ...s, ...w, level: w.level };
      }
    }
    if (best) {
      const item = put(places.wonder, best, tangents(best.up)[1], 0, false, round3(scale * 100) / 100);
      for (const [x, z, wide3] of great.yard || []) {
        const [a, b] = tangents(best.up);
        plan.yard = { x, z, wide: wide3 * scale, a, b, scale };
      }
      item.wonder = true;
      if (great.sea && !t.dry) {
        item.level = 0;
        item.floats = true;
      }
      plan.wonder = item;
    }
  }
  if (great?.sky) {
    let best = null, high = -1e9;
    for (let k = 0; k < 240; k++) {
      const p = t.spot(random(), random(), random()), i = t.nearest(p[0], p[1], p[2]), u = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], v = shownSide(t.shape, u) * 2 + random() * 0.8 - (bare ? bare(u[1]) * 3 : 0);
      if (v > high) {
        high = v;
        best = { p, u };
      }
    }
    plan.wonder = { kind: places.wonder, base: best.p, up: best.u, look: tangents(best.u)[1], level: 0, r: 0.2, wonder: true, sky: true, scale: round3(clamp(R / 10, 0.6, 1.6) * 100) / 100 };
  }
  const sight = (p) => plan.wonder && !plan.wonder.rails ? abs5(far2(p, plan.wonder.base) - plan.wonder.r - 3.1 * Math.pow(R / 10, 0.5)) * 0.55 : 0;
  const living = homes.filter(has);
  if (living.length) {
    const count = max8(1, round3(lerp(2, 9, more)));
    const heart = pick((s) => {
      if (s.spread > 0.7) return -99;
      const around2 = wide2(s.p, 2.2);
      return 3.2 - s.spread * 2.4 - around2.spread * 0.7 - around2.sea * 2.2 - abs5(s.coast - 2.4) * 0.35 - max8(0, s.h - 1.6) * 0.5 + s.luck * 0.9 + shownSide(t.shape, s.up) * 2.4 - cone(s.p) - sight(s.p);
    }, 0.9);
    if (heart) {
      plan.village = { p: heart.p, up: heart.up };
      if (count >= 3) put("well", heart, [0, 0, 1]);
      const [x, z] = tangents(heart.up), near3 = [];
      for (let k = 0; k < 260; k++) {
        const a = random() * PI3 * 2, d = lerp(1.5, 2.2 + count * 0.42, Math.sqrt(random())), q = [0, 1, 2].map((n) => heart.p[n] + (x[n] * cos5(a) + z[n] * sin5(a)) * d);
        t.ground(q[0], q[1], q[2], g);
        const p = [g.point[0] - g.up[0] * g.height, g.point[1] - g.up[1] * g.height, g.point[2] - g.up[2] * g.height], s = survey(p, 0.78);
        if (s.sea > 0 || s.damp > 0.15 || s.spread > 0.62 || s.level < 0.1 || cleared.some((c) => far2(c.p, p) < c.r) || bare && bare(s.up[1]) > 0.02) continue;
        near3.push({ p, luck: random(), d, coast: t.dry ? 4 : coast[s.i], ...s });
      }
      for (let k = 0; k < count; k++) {
        const kind = living[k % living.length], s = pick((c) => 2 - c.d * 0.34 - c.spread * 2.2 - max8(0, 0.9 - c.coast) * 2 + c.luck * 0.7, buildings[kind].room, near3, buildings[kind].tall), turn = round3(random() * 2);
        if (!s) break;
        put(kind, s, toward(s, heart.p), (k + turn) % (buildings[kind].variants || 1));
      }
    }
  }
  const home = plan.village?.p || null, away = (s, like, range) => home ? -abs5(far2(s.p, home) - like) / range : 0;
  if (plan.wonder && plan.village) plan.wonder.look = toward({ p: plan.wonder.base, up: plan.wonder.up }, plan.village.p);
  if (plan.yard) yardOf(t, plan);
  const about = { wide: wide2, away, dry: t.dry };
  for (const kind of Object.keys(buildings).filter((k) => has(k) && buildings[k].likes).sort((a, b) => buildings[a].order - buildings[b].order)) {
    const own = buildings[kind], twice = own.twice && more > 0.68 ? 2 : 1;
    for (let k = 0; k < twice; k++) {
      const big = plan.items.filter((o) => !buildings[o.kind]?.home && o.kind !== "well");
      const s = pick((c) => own.likes(c, about) - big.reduce((sum, o) => sum + max8(0, (own.order < 3 && own.order > 2.2 ? 3.6 : 5.5) * (R / 10) - far2(o.base, c.p)) * 0.9, 0), own.room, sites, own.tall);
      if (!s) continue;
      let look = home ? toward(s, home) : tangents(s.up)[0];
      if (own.open) {
        const [x, z] = tangents(s.up);
        let low = 1e9;
        for (let a = 0; a < 8; a++) {
          const c = cos5(a * 0.785), q = sin5(a * 0.785), d = [0, 1, 2].map((n) => x[n] * c + z[n] * q), j = t.nearest(s.p[0] + d[0] * 2, s.p[1] + d[1] * 2, s.p[2] + d[2] * 2), v = max8(0, height[j]) - (home ? 0.12 * (d[0] * look[0] + d[1] * look[1] + d[2] * look[2]) / (hypot8(...look) || 1) : 0);
          if (v < low) {
            low = v;
            look = d;
          }
        }
      }
      put(kind, s, look);
    }
  }
  byHand.forEach((m, k) => {
    const name = String(m.kind).split(" ")[0];
    if (!kindOf(name)) return;
    t.ground(m.at[0] * R, m.at[1] * R, m.at[2] * R, g);
    const p = [0, 1, 2].map((n) => g.point[n] - g.up[n] * g.height), s = survey(p, 0.6);
    const r = kindOf(name).room;
    if (cleared.some((c, n) => far2(c.p, p) < c.r && marks.indexOf(clears[n]) > marks.indexOf(m)) || plan.items.some((o) => o.hand && far2(o.base, p) < o.r + r) || plan.wonder?.rails?.taken.some((o) => far2(o.p, p) < o.r + r)) return;
    plan.items = plan.items.filter((o) => o.hand || far2(o.base, p) > o.r + r + 0.08);
    if (plan.wonder && !plan.wonder.sky && !plan.wonder.rails && !plan.items.includes(plan.wonder)) plan.wonder = plan.yard = null;
    plan.taken = plan.items.map((o) => ({ p: o.base, r: o.r, kind: o.kind })).concat(plan.wonder?.rails?.taken || []);
    if (plan.yard) yardOf(t, plan);
    const own = handPlace(m, p, s.up, plan.items), item = put(name, { p, ...s }, own.look, own.variant, true);
    item.id = `hand ${name} ${k}`;
  });
  const net = new PathFinder(t);
  for (const o of plan.items) net.block(o.base, o.r * 0.92);
  for (const o of plan.wonder?.rails?.taken || []) if (!o.over) net.block(o.p, o.r);
  const doorOf = (o) => {
    const l = hypot8(...o.look) || 1, d = o.kind === "well" ? 0.62 : o.r + 0.16;
    return [0, 1, 2].map((n) => o.base[n] + o.look[n] / l * d);
  };
  if (places.paths && plan.items.length > 1) {
    const order = plan.items.filter((o) => !o.floats).sort((a, b) => (a.wonder ? 1 : 0) - (b.wonder ? 1 : 0));
    const first = order.shift();
    net.used[net.closest(doorOf(first))] = 1;
    order.sort((a, b) => far2(a.base, first.base) - far2(b.base, first.base));
    for (const o of order) {
      if (o.kind === "ruins" && random() < 0.3) continue;
      const start = doorOf(o), way = net.find(start, null, 95);
      if (way) addPath(t, plan, net, way, [start]);
    }
  }
  if (plan.village && !t.dry && recipe.water.kind !== "lava") addPier(t, plan, net, survey, places.paths);
  if (places.paths) addLamps(t, plan, places.lamps, random);
  level(t, plan);
  return plan;
}
function yardOf(t, plan) {
  const o = plan.wonder, y = plan.yard;
  if (!o) return;
  const up = o.up, d = o.look[0] * up[0] + o.look[1] * up[1] + o.look[2] * up[2], f = o.look.map((v, k) => v - up[k] * d), l = hypot8(...f) || 1, front = f.map((v) => v / l), side = [up[1] * front[2] - up[2] * front[1], up[2] * front[0] - up[0] * front[2], up[0] * front[1] - up[1] * front[0]];
  const g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 };
  t.ground(...[0, 1, 2].map((k) => o.base[k] + (side[k] * y.x + front[k] * y.z) * y.scale), g);
  plan.taken.push({ p: g.point.map((v, k) => v - g.up[k] * g.height), r: y.wide, kind: "yard", over: true });
}
function addPath(t, plan, net, way, head) {
  const pts = resample(soften([...head, ...way.points.slice(1)], 4), 0.12);
  if (pts.length < 4) return null;
  const g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 };
  const line3 = pts.map((p) => {
    t.ground(p[0], p[1], p[2], g);
    const i = g.vertex;
    return { p: [0, 1, 2].map((n) => g.point[n] - g.up[n] * g.height), up: [...g.up], h: g.height, water: g.height < 0.05 || t.wet[i] > 0.62, bridge: false };
  });
  const bridges = [];
  for (let i = 0; i < line3.length; i++) {
    if (!line3[i].water) continue;
    let j = i;
    while (j + 1 < line3.length && (line3[j + 1].water || line3[min8(line3.length - 1, j + 2)].water || line3[min8(line3.length - 1, j + 3)].water)) j++;
    const a = max8(0, i - 1), b = min8(line3.length - 1, j + 1);
    if (i < 1 || j >= line3.length - 1 || far2(line3[a].p, line3[b].p) > 3.7) return null;
    bridges.push([a, b]);
    i = b;
  }
  const H = line3.map((l) => l.h);
  for (const [a, b] of bridges) {
    const lift = max8(0.16, H[a], H[b]);
    const top = max8(0.16, min8(lift, min8(H[a], H[b]) + 0.35));
    for (let k = a; k <= b; k++) H[k] = top;
    H[a] = H[b] = top;
  }
  const steep = 0.62 * 0.12;
  for (let round16 = 0; round16 < 60; round16++) for (let k = 1; k < H.length; k++) {
    const d = H[k] - H[k - 1];
    if (abs5(d) > steep) {
      const e = (abs5(d) - steep) * 0.5 * Math.sign(d);
      H[k] -= e;
      H[k - 1] += e;
    }
  }
  for (let round16 = 0; round16 < 6; round16++) for (let k = 1; k < H.length - 1; k++) H[k] = (H[k - 1] + H[k] * 2 + H[k + 1]) / 4;
  line3.forEach((l, k) => {
    l.level = max8(t.dry ? -9 : 0.09, H[k]);
  });
  for (const [a, b] of bridges) {
    const A = line3[a], B = line3[b], top = (A.level + B.level) / 2;
    A.level = B.level = top;
    for (let k = a + 1; k < b; k++) line3[k].bridge = true;
    const mid = [0, 1, 2].map((n) => (A.p[n] + B.p[n]) / 2);
    t.ground(mid[0], mid[1], mid[2], g);
    const length2 = max8(0.75, round3(far2(A.p, B.p) * 4) / 4), dip = far2(mid, [0, 1, 2].map((n) => g.point[n] - g.up[n] * g.height));
    plan.bridges.push({ base: [0, 1, 2].map((n) => g.point[n] - g.up[n] * g.height), up: [...g.up], level: top - dip, length: length2, look: [B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]] });
  }
  net.use(way.ids);
  plan.paths.push(line3);
  return line3;
}
function addPier(t, plan, net, survey, paths) {
  const { p: heart } = plan.village, { base, up, height, coast, spacing } = t;
  let best = null, high = -1e9;
  for (const i of t.within(heart[0], heart[1], heart[2], 6)) {
    if (coast[i] < 0 || coast[i] > spacing * 1.2 || height[i] > 0.45) continue;
    const p2 = [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]], u = [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]], [x, z] = tangents(u), d = far2(p2, heart);
    if (d < 1.4 || !plan.taken.every((o) => far2(o.p, p2) > o.r + 0.4)) continue;
    let look2 = null, open = 0;
    for (let a = 0; a < 16; a++) {
      const v = [0, 1, 2].map((n) => x[n] * cos5(a * 0.3927) + z[n] * sin5(a * 0.3927));
      let sea = 0;
      for (const s of [0.45, 0.8, 1.2, 1.6, 2, 2.6]) {
        const j = t.nearest(p2[0] + v[0] * s, p2[1] + v[1] * s, p2[2] + v[2] * s);
        sea += height[j] < -0.1 ? 1 : -2;
      }
      if (sea > open) {
        open = sea;
        look2 = v;
      }
    }
    if (!look2 || open < 5) continue;
    const score = -d + open * 0.5;
    if (score > high) {
      high = score;
      best = { p: p2, u, look: look2 };
    }
  }
  if (!best) return;
  const { p, look } = best, length2 = 1.75, mid = [0, 1, 2].map((n) => p[n] + look[n] * (length2 / 2 - 0.12));
  const g = t.ground(mid[0], mid[1], mid[2]), at2 = [0, 1, 2].map((n) => g.point[n] - g.up[n] * g.height);
  plan.piers.push({ base: at2, up: [...g.up], look, length: length2 });
  plan.taken.push({ p: at2, r: length2 * 0.55, kind: "pier" });
  const side = [g.up[1] * look[2] - g.up[2] * look[1], g.up[2] * look[0] - g.up[0] * look[2], g.up[0] * look[1] - g.up[1] * look[0]];
  for (const s of [1, -1]) {
    const q = [0, 1, 2].map((n) => at2[n] + look[n] * 0.42 + side[n] * 0.62 * s), c = survey(q, 0.5);
    if (c.high > -0.14) continue;
    plan.boat = { base: q, up: c.up, look: [look[0] + side[0] * 0.3, look[1] + side[1] * 0.3, look[2] + side[2] * 0.3] };
    break;
  }
  if (paths) {
    const way = net.find([0, 1, 2].map((n) => p[n] - look[n] * 0.25), null, 60);
    if (way) addPath(t, plan, net, way, [[0, 1, 2].map((n) => p[n] - look[n] * 0.1)]);
  }
}
function addLamps(t, plan, amount2, random) {
  if (amount2 < 0.02) return;
  const all = plan.paths.flat(), gap = lerp(4.6, 1.5, amount2);
  for (const line3 of plan.paths) {
    let run = gap * 0.55, side = random() < 0.5 ? 1 : -1;
    for (let k = 2; k < line3.length - 2; k++) {
      run += 0.12;
      if (run < gap || line3[k].bridge || line3[k].water) continue;
      const a = line3[k - 1].p, b = line3[k + 1].p, u = line3[k].up, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot8(...d) || 1;
      const s = [(u[1] * d[2] - u[2] * d[1]) / l, (u[2] * d[0] - u[0] * d[2]) / l, (u[0] * d[1] - u[1] * d[0]) / l], q = [0, 1, 2].map((n) => line3[k].p[n] + s[n] * 0.4 * side), i = t.nearest(q[0], q[1], q[2]);
      if (t.height[i] < 0.06 || t.wet[i] > 0.1 || abs5(t.height[i] - line3[k].level) > 0.3) continue;
      if (all.some((o) => far2(o.p, q) < 0.33) || plan.taken.some((o) => far2(o.p, q) < o.r + 0.08) || plan.lamps.some((o) => far2(o.base, q) < 1.1)) continue;
      plan.lamps.push({ base: q, up: u, look: [s[0] * -side, s[1] * -side, s[2] * -side], level: line3[k].level });
      run = 0;
      side = -side;
    }
  }
}
function level(t, plan) {
  const { base, keep, level: to2, path, cut, wet } = t;
  const weigh = /* @__PURE__ */ new Map(), firm = /* @__PURE__ */ new Set();
  const add = (i, w, h) => {
    const o = weigh.get(i), k = w / (1.015 - w);
    if (!o) weigh.set(i, [w, k * h, k]);
    else {
      o[0] = max8(o[0], w);
      o[1] += k * h;
      o[2] += k;
    }
  };
  for (const line3 of plan.paths) for (const s of line3) {
    if (s.bridge) continue;
    for (const i of t.within(s.p[0], s.p[1], s.p[2], 0.46)) {
      const d = hypot8(base[i * 3] - s.p[0], base[i * 3 + 1] - s.p[1], base[i * 3 + 2] - s.p[2]);
      path[i] = max8(path[i], 1 - smooth(0.13, 0.27, d));
      const w = 1 - smooth(0.2, 0.46, d);
      if (w > 0) add(i, w * w * 0.98, s.level);
    }
  }
  for (const o of plan.items) if (!o.floats) for (const i of t.within(o.base[0], o.base[1], o.base[2], o.r + 0.62)) {
    const d = hypot8(base[i * 3] - o.base[0], base[i * 3 + 1] - o.base[1], base[i * 3 + 2] - o.base[2]), w = 1 - smooth(o.r * 0.82, o.r + 0.6, d);
    if (w > 0) add(i, w, o.level);
    if (d < o.r * 0.6) firm.add(i);
    if (buildings[o.kind]?.home || o.kind === "well" || o.kind === "windmill" || o.kind === "carousel") path[i] = max8(path[i], 0.5 * (1 - smooth(o.r * 0.6, o.r * 1.02, d)));
  }
  for (const [i, [w, sum, total]] of weigh) {
    if (wet[i] > 0.4 && !firm.has(i)) continue;
    keep[i] = max8(keep[i], w);
    to2[i] = sum / total;
    if (w > 0.5) cut[i] = 0;
  }
}

// src/core/paint.js
import { art } from "./painted-art.js";
var SIZE = 512;
var layers = ["stone", "turf", "cobble", "sand", "bark", "ice", "oval", "flower", "maple", "coin", "needle", "strand", "frond", "spear", "water", "blooms", "fallen", "heath", "lichen", "crust", "raceme", "paddle"];
var layerOf = Object.fromEntries(layers.map((name, i) => [name, i]));
var { floor: floor4, sqrt: sqrt5, min: min9, max: max9, abs: abs6, cos: cos6, sin: sin6, PI: PI4, hypot: hypot9, exp: exp3 } = Math;
var clamp2 = (v, a = 0, b = 1) => min9(b, max9(a, v));
var smooth2 = (a, b, v) => {
  const t = clamp2((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var wrap = (v, n) => (v % n + n) % n;
function noise(freq, seed2) {
  const r = randomFrom(seed2), g = Float32Array.from({ length: freq * freq }, () => r()), n = SIZE, out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * freq, Y = y / n * freq, ix = floor4(X), iy = floor4(Y), fx = X - ix, fy = Y - iy, ex = fx * fx * (3 - 2 * fx), ey = fy * fy * (3 - 2 * fy);
    const at2 = (a, b) => g[wrap(b, freq) * freq + wrap(a, freq)], p = at2(ix, iy) + (at2(ix + 1, iy) - at2(ix, iy)) * ex, q = at2(ix, iy + 1) + (at2(ix + 1, iy + 1) - at2(ix, iy + 1)) * ex;
    out[y * n + x] = p + (q - p) * ey;
  }
  return out;
}
var mixed = (list, seed2) => {
  const out = new Float32Array(SIZE * SIZE);
  let sum = 0;
  list.forEach(([f, w], i) => {
    const a = noise(f, `${seed2} ${i}`);
    sum += w;
    for (let k = 0; k < out.length; k++) out[k] += a[k] * w;
  });
  for (let k = 0; k < out.length; k++) out[k] /= sum;
  return out;
};
function slabs(cells2, seed2, { tilt = 1, gap = 0.16, long = 1, bend = null, warp = 1.1, keep = 1 } = {}) {
  const n = SIZE, r = randomFrom(seed2), rows = max9(2, Math.round(cells2 / long)), c = Array.from({ length: cells2 * rows }, () => ({ x: r(), y: r(), a: (r() - 0.5) * tilt, b: (r() - 0.5) * tilt, h: r(), on: r() < keep, w: r() * 0.35 }));
  const height = new Float32Array(n * n), tone = new Float32Array(n * n), edge = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = y * n + x, X = x / n * cells2 + (bend ? (bend[o] - 0.5) * warp : 0), Y = y / n * rows + (bend ? (bend[wrap(y + 137, n) * n + wrap(x + 71, n)] - 0.5) * warp : 0), ix = floor4(X), iy = floor4(Y);
    let best = -9, next = -9, win = null, wx2 = 0, wy2 = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const k = c[wrap(iy + j, rows) * cells2 + wrap(ix + i, cells2)], dx = X - (ix + i + k.x), dy = Y - (iy + j + k.y), v = k.w - dx * dx - dy * dy;
      if (v > best) {
        next = best;
        best = v;
        win = k;
        wx2 = dx;
        wy2 = dy;
      } else if (v > next) next = v;
    }
    const e = best - next, bevel = smooth2(0, gap, e);
    height[o] = win.on ? (win.h * 0.5 + win.a * wx2 + win.b * wy2) * bevel : 0;
    tone[o] = win.h;
    edge[o] = win.on ? bevel : 1;
  }
  return { height, tone, edge };
}
function facets(cells2, seed2, { tilt = 1.2, round: round16 = 0.5, long = 1 } = {}) {
  const n = SIZE, r = randomFrom(seed2), rows = max9(2, Math.round(cells2 / long)), c = Array.from({ length: cells2 * rows }, () => ({ x: r(), y: r(), a: (r() - 0.5) * tilt, b: (r() - 0.5) * tilt, h: r() * 0.4, t: r() })), height = new Float32Array(n * n), tone = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n * cells2, Y = y / n * rows, ix = floor4(X), iy = floor4(Y);
    let best = -9, win = null;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const k = c[wrap(iy + j, rows) * cells2 + wrap(ix + i, cells2)], dx = X - (ix + i + k.x), dy = Y - (iy + j + k.y), v = k.h + k.a * dx + k.b * dy - round16 * (dx * dx + dy * dy);
      if (v > best) {
        best = v;
        win = k;
      }
    }
    height[y * n + x] = best;
    tone[y * n + x] = win.t;
  }
  return { height, tone };
}
var blur = (a, r) => {
  const n = SIZE, t = new Float32Array(n * n), out = new Float32Array(n * n), w = 1 / (2 * r + 1);
  for (let y = 0; y < n; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += a[y * n + wrap(x, n)];
    for (let x = 0; x < n; x++) {
      t[y * n + x] = s * w;
      s += a[y * n + wrap(x + r + 1, n)] - a[y * n + wrap(x - r, n)];
    }
  }
  for (let x = 0; x < n; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += t[wrap(y, n) * n + x];
    for (let y = 0; y < n; y++) {
      out[y * n + x] = s * w;
      s += t[wrap(y + r + 1, n) * n + x] - t[wrap(y - r, n) * n + x];
    }
  }
  return out;
};
function finish(height, tone, { depth = 1, sharp = 1, light = 1, own = null } = {}) {
  const n = SIZE, out = new Uint8Array(n * n * 4), soft3 = blur(blur(height, 7), 7), fine = blur(height, 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = y * n + x, gx = height[y * n + wrap(x + 1, n)] - height[y * n + wrap(x - 1, n)], gy = height[wrap(y + 1, n) * n + x] - height[wrap(y - 1, n) * n + x];
    const l = 0.5 + ((height[o] - soft3[o]) * 0.75 + (height[o] - fine[o]) * 1.6 * sharp) * light + (own ? own[o] : 0);
    out[o * 4] = clamp2(0.5 - gx * 4.2 * depth) * 255;
    out[o * 4 + 1] = clamp2(0.5 - gy * 4.2 * depth) * 255;
    out[o * 4 + 2] = clamp2(l) * 255;
    out[o * 4 + 3] = clamp2(tone[o]) * 255;
  }
  return out;
}
var makers = {
  stone() {
    const a = facets(4, "faces", { tilt: 1.5, round: 0.42, long: 1.3 }), b = facets(9, "chips", { tilt: 1.7, round: 0.5, long: 1.2 }), c = facets(21, "nicks", { tilt: 1.5, round: 0.6 }), grain = mixed([[60, 1], [130, 0.8]], "stone grain"), wash = mixed([[4, 1], [9, 0.6], [22, 0.3]], "stone wash"), rough = mixed([[4, 1], [8, 0.5]], "stone rough");
    const h = a.height.map((v, i) => v * 2.6 + b.height[i] * 1.05 * smooth2(0.2, 0.55, rough[i]) + c.height[i] * 0.3 * smooth2(0.42, 0.72, wash[i]) + (grain[i] - 0.5) * 0.03);
    const t = a.tone.map((v, i) => 0.5 + (v - 0.5) * 0.5 + (b.tone[i] - 0.5) * 0.3 + (wash[i] - 0.5) * 0.6);
    return finish(h, t, { depth: 1.35, sharp: 1.3, light: 2.1 });
  },
  turf() {
    const n = SIZE, r = randomFrom("turf"), swirl = mixed([[3, 1], [7, 0.6]], "turf swirl"), clump2 = mixed([[7, 1], [15, 0.8]], "turf clumps"), light = new Float32Array(n * n).fill(0.2), sx = new Float32Array(n * n), sy = new Float32Array(n * n);
    const blades = Array.from({ length: 10500 }, () => ({ x: r() * n, y: r() * n, high: r() })).sort((a, b) => a.high - b.high);
    for (const b of blades) {
      const at2 = floor4(b.y) * n + floor4(b.x), way = swirl[at2] * PI4 * 5 + (r() - 0.5) * 1.9, long = 13 + r() * 22, bend = (r() - 0.5) * 1.1, tall = 0.42 + 0.58 * b.high * (0.55 + 0.9 * clump2[at2]);
      let x = b.x, y = b.y;
      for (let s = 0; s < long; s += 0.7) {
        const k = s / long, a = way + bend * k, dx = cos6(a), dy = sin6(a), w = 2.3 * (1 - k * k * 0.85);
        x += dx * 0.7;
        y += dy * 0.7;
        for (let q = -w; q <= w; q += 0.7) {
          const o = wrap(Math.round(y + dx * q), n) * n + wrap(Math.round(x - dy * q), n), side = q / (w + 0.01);
          light[o] = tall * (0.3 + 0.7 * k) * (1 - 0.22 * side * side) + 0.05 * side;
          sx[o] = dx * 0.32 * (1 - k) - dy * side * 0.42;
          sy[o] = dy * 0.32 * (1 - k) + dx * side * 0.42;
        }
      }
    }
    const out = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      out[i * 4] = clamp2(0.5 + sx[i]) * 255;
      out[i * 4 + 1] = clamp2(0.5 + sy[i]) * 255;
      out[i * 4 + 2] = clamp2(light[i] * 1.02) * 255;
      out[i * 4 + 3] = clamp2(clump2[i]) * 255;
    }
    return out;
  },
  cobble() {
    const n = SIZE, bend = mixed([[9, 1]], "cobble bend"), a = slabs(9, "cobbles", { tilt: 0.3, gap: 0.42, bend, warp: 0.4 }), grain = mixed([[60, 1], [120, 0.7]], "cobble grain"), h = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] = sqrt5(clamp2(a.edge[i])) * (0.55 + 0.3 * a.tone[i]) + (grain[i] - 0.5) * 0.04;
    return finish(h, a.tone, { depth: 0.9, sharp: 0.8, light: 0.85 });
  },
  sand() {
    const n = SIZE, warp = mixed([[3, 1], [7, 0.55], [13, 0.2]], "sand warp"), grain = mixed([[90, 1], [170, 1]], "sand grain"), wash = mixed([[5, 1], [11, 0.5]], "sand wash"), h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = y * n + x, w = y / n * 17 + (warp[o] - 0.5) * 7, v = w - floor4(w), crest = v < 0.68 ? smooth2(0, 0.68, v) : 1 - smooth2(0.68, 1, v);
      h[o] = crest * 0.2 * smooth2(0.25, 0.7, wash[o]) + (grain[o] - 0.5) * 0.05;
    }
    return finish(h, wash, { depth: 0.9, sharp: 0.7, light: 1 });
  },
  bark() {
    const n = SIZE, bend = mixed([[6, 1], [14, 0.4]], "bark bend"), a = slabs(16, "bark plates", { tilt: 0.7, gap: 0.3, long: 4.2, bend }), fine = mixed([[70, 1]], "bark fine"), h = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] = sqrt5(clamp2(a.edge[i])) * (0.4 + 0.45 * a.tone[i]) + (fine[i] - 0.5) * 0.07;
    return finish(h, a.tone, { depth: 0.95, sharp: 1 });
  },
  ice() {
    const n = SIZE, bend = mixed([[4, 1], [9, 0.5]], "ice bend"), a = slabs(4, "floes", { tilt: 0.16, gap: 0.035, bend }), b = slabs(9, "splits", { tilt: 0.12, gap: 0.03, bend, keep: 0.5 }), wash = mixed([[4, 1], [10, 0.6], [24, 0.3]], "ice wash"), h = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) h[i] = a.height[i] * 0.4 + b.height[i] * 0.12 - (1 - a.edge[i]) * 0.12 - (1 - b.edge[i]) * 0.05;
    return finish(h, wash, { depth: 0.8, sharp: 1.6, light: 1.1 });
  }
};
var Spray = class {
  constructor() {
    const n = SIZE * SIZE;
    this.light = new Float32Array(n).fill(0.3);
    this.cover = new Float32Array(n);
    this.sx = new Float32Array(n);
    this.sy = new Float32Array(n);
  }
  /** `inside(t, s)` gives pixels to the edge (below 0 is inside) and `look(t, s)` light and slopes. t runs along the leaf, s across it, in pixels. */
  put(x, y, turn, reach2, inside, look, { own = null, shade = 13, tile = false, slim = 0, id = null } = {}) {
    const n = SIZE, c = cos6(turn), k = sin6(turn), pad = shade + 2 + (slim || reach2), ex = slim ? c * reach2 : 0, ey = slim ? k * reach2 : 0;
    const x0 = floor4(min9(x, x + ex) - pad), x1 = Math.ceil(max9(x, x + ex) + pad), y0 = floor4(min9(y, y + ey) - pad), y1 = Math.ceil(max9(y, y + ey) + pad);
    for (let py = y0; py <= y1; py++) {
      if (!tile && (py < 0 || py >= n)) continue;
      const Y = wrap(py, n);
      for (let px = tile ? x0 : max9(0, x0); px <= (tile ? x1 : min9(n - 1, x1)); px++) {
        const dx = px + 0.5 - x, dy = py + 0.5 - y, t = dx * c + dy * k, s = -dx * k + dy * c, d = inside(t, s), o = Y * n + wrap(px, n);
        if (d > shade) continue;
        const cover = clamp2(0.5 - d / 18);
        if (d > 0) {
          this.light[o] *= 0.62 + 0.38 * (d / shade);
          if (id === null && cover > this.cover[o]) this.cover[o] = cover;
          continue;
        }
        const [l, a, b] = look(t, s, d), soft3 = clamp2(-d / 1.6);
        this.light[o] += (l - this.light[o]) * soft3;
        this.sx[o] = own === null ? a * c - b * k : own - 0.5;
        this.sy[o] = a * k + b * c;
        if (id !== null) {
          if (soft3 > 0.5) this.cover[o] = id;
        } else if (cover > this.cover[o]) this.cover[o] = cover;
      }
    }
  }
  /** One pointed leaf with a middle rib, a dark foot and a light tip. */
  leaf(x, y, turn, long, wide2, tone, { fat = 0.42, bend = 0, tile = false, rib = 1, id = null, shade = 13 } = {}) {
    const width = (u) => u <= 0 || u >= 1 ? 0 : wide2 * 0.5 * (u < fat ? sin6(u / fat * PI4 * 0.5) ** 0.8 : cos6((u - fat) / (1 - fat) * PI4 * 0.5) ** 0.85);
    const inside = (t, s) => {
      const u = t / long, q = s - bend * long * u * u;
      if (u < 0) return hypot9(t, q);
      if (u > 1) return hypot9(t - long, q);
      return (abs6(q) - width(u)) * 0.9;
    };
    const look = (t, s) => {
      const u = clamp2(t / long), q = s - bend * long * u * u, w = width(u) + 0.5, v = clamp2(q / w, -1, 1), side = v < 0 ? 1 : -1, ribs = rib * smooth2(0.16, 0, abs6(v)) * (1 - u * 0.6), veins = rib * 0.07 * smooth2(0.55, 1, 0.5 + 0.5 * cos6((u * 7 - abs6(v) * 1.5) * PI4 * 2)) * smooth2(0.15, 0.4, abs6(v));
      return [tone * (0.55 + 0.6 * u) + side * 0.055 + ribs * 0.16 + veins + 0.12 * smooth2(0.72, 0.98, abs6(v)), 0.12 * (u - 0.4), v * 0.26 - side * 0.05];
    };
    this.put(x, y, turn, long, inside, look, { tile, slim: wide2 * 0.5 + abs6(bend) * long, id, shade });
  }
  twig(points, wide2, tone = 0.24) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x, y] = points[i], [a, b] = points[i + 1], l = hypot9(a - x, b - y), w = wide2 * (1 - 0.75 * (i / points.length));
      this.put(x, y, Math.atan2(b - y, a - x), l + 4, (t, s) => (t < 0 ? hypot9(t, s) : t > l ? hypot9(t - l, s) : abs6(s)) - w, (t, s) => [tone + 0.1 * (s / w), 0, s / w * 0.2], { shade: 5, slim: w });
    }
  }
  /** A blossom with five petals and a dark middle. */
  blossom(x, y, R, turn, tone, r, { tile = false, count = 5, own = null } = {}) {
    for (let i = 0; i < count; i++) {
      const a = turn + i * PI4 * 2 / count, rr = R * (0.94 + r() * 0.12), w = rr * 4.3 / count;
      this.put(x + cos6(a) * rr * 0.08, y + sin6(a) * rr * 0.08, a, rr, (t, q) => {
        const k = t / rr;
        if (k < 0) return hypot9(t, q);
        const h = w * 0.5 * min9(1, sin6(clamp2(k * 1.06) * PI4) ** 0.55 * (0.45 + 0.62 * k)), notch = k > 0.8 ? smooth2(0.12, 0, abs6(q) / rr) * smooth2(0.8, 1, k) * rr * 0.14 : 0;
        return k > 1 ? hypot9(t - rr, q) : (abs6(q) - h) * 0.9 + notch;
      }, (t, q) => {
        const k = t / rr;
        return [tone * (0.6 + 0.52 * smooth2(0.02, 0.5, k)) + 0.05 * (q > 0 ? 1 : -1) * (1 - k) + 0.05 * smooth2(0.75, 1, k), 0.16 * (0.5 - k), q / rr * 0.4];
      }, { shade: min9(9, R * 0.3), tile, own });
    }
    this.put(x, y, 0, R * 0.17, (t, q) => hypot9(t, q) - R * 0.15, (t, q) => [0.2 + 0.12 * smooth2(R * 0.12, 0, hypot9(t, q)), t / R * 0.8, q / R * 0.8], { shade: min9(7, R * 0.2), tile, own });
  }
  done() {
    const n = SIZE * SIZE, out = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      out[i * 4] = clamp2(0.5 + this.sx[i]) * 255;
      out[i * 4 + 1] = clamp2(0.5 + this.sy[i]) * 255;
      out[i * 4 + 2] = clamp2(this.light[i]) * 255;
      out[i * 4 + 3] = clamp2(this.cover[i]) * 255;
    }
    return out;
  }
};
var twigOf = (bend, high = 0.86) => Array.from({ length: 9 }, (_, i) => {
  const u = i / 8;
  return [SIZE * (0.5 + bend * sin6(u * 2.4)), SIZE * (0.02 + high * u)];
});
function pairs(name, { count = 6, long = 178, wide: wide2 = 78, spread = 0.95, fat = 0.42, bend = 0.05, shrink = 0.45, extra = 0 }) {
  const s = new Spray(), r = randomFrom(`spray ${name}`), twig = twigOf(bend), at2 = (u) => {
    const k = min9(7.999, u * 8), i = floor4(k), f = k - i;
    return [twig[i][0] + (twig[i + 1][0] - twig[i][0]) * f, twig[i][1] + (twig[i + 1][1] - twig[i][1]) * f];
  };
  for (let i = 0; i < extra; i++) {
    const u = 0.1 + r() * 0.6, [x2, y2] = at2(u);
    s.leaf(x2, y2, PI4 / 2 + (r() - 0.5) * 3, long * 0.8, wide2 * 0.85, 0.42 + r() * 0.08, { fat });
  }
  s.twig(twig, 4.5);
  for (let i = 0; i < count; i++) for (const side of i % 2 ? [-1, 1] : [1, -1]) {
    const u = 0.06 + 0.8 * (i + (side > 0 ? 0.25 : 0)) / count, [x2, y2] = at2(u), k = 1 - shrink * u;
    s.leaf(x2, y2, PI4 / 2 + side * (spread + (r() - 0.5) * 0.28) * (1 - 0.35 * u), long * k * (0.9 + r() * 0.2), wide2 * k * (0.9 + r() * 0.2), 0.52 + r() * 0.2, { fat, bend: side * -0.1 });
  }
  const [x, y] = at2(0.86);
  s.leaf(x, y, PI4 / 2 + bend, long * (1 - shrink) * 1.12, wide2 * (1 - shrink) * 1.05, 0.7, { fat });
  return s.done();
}
Object.assign(makers, {
  oval: () => pairs("oval", { count: 5, long: 224, wide: 108, spread: 1.05, fat: 0.44, shrink: 0.36, extra: 11 }),
  spear: () => pairs("spear", { count: 8, long: 250, wide: 52, spread: 0.72, fat: 0.36, bend: 0.03, shrink: 0.4, extra: 4 }),
  coin() {
    const s = new Spray(), r = randomFrom("coin"), twig = twigOf(0.07, 0.84);
    s.twig(twig, 4.5);
    const spots2 = [[0.36, 0.09], [0.66, 0.1], [0.34, 0.32], [0.67, 0.37], [0.1, 0.27], [0.92, 0.32], [0.36, 0.52], [0.64, 0.6], [0.1, 0.57], [0.4, 0.74], [0.62, 0.8], [0.2, 0.16], [0.8, 0.2], [0.13, 0.42], [0.87, 0.47], [0.5, 0.26], [0.26, 0.66], [0.75, 0.7], [0.5, 0.52], [0.5, 0.84]];
    for (const [u, v] of spots2) {
      const R = (62 - 12 * v) * (0.9 + r() * 0.2), x = u * SIZE, y = v * SIZE, tone = 0.52 + r() * 0.2, turn = Math.atan2(y - SIZE * 0.05, x - SIZE / 2) + (r() - 0.5) * 0.3;
      s.put(x, y, turn, R, (t, q) => hypot9(t * 0.97, q) - R * (1 - 0.13 * smooth2(-0.6, -1, t / R)), (t, q) => [tone * (0.72 + 0.4 * (t / R * 0.5 + 0.5)) + (q < 0 ? 0.045 : -0.045) + 0.13 * smooth2(0.13, 0, abs6(q / R)) * (t < R * 0.6 ? 1 : 0) + 0.12 * smooth2(0.8, 0.98, hypot9(t, q) / R), t / R * 0.16, q / R * 0.2]);
    }
    return s.done();
  },
  flower() {
    const s = new Spray(), r = randomFrom("blossoms"), spots2 = [[0.35, 0.09, 0.62, 1], [0.66, 0.09, 0.62, 1], [0.1, 0.32, 0.66, 1], [0.9, 0.33, 0.66, 1], [0.36, 0.36, 0.8, 1], [0.65, 0.42, 0.8, 1], [0.5, 0.52, 0.84, 1], [0.1, 0.63, 0.66, 1], [0.9, 0.65, 0.66, 1], [0.36, 0.86, 0.7, 1], [0.66, 0.88, 0.7, 1], [0.5, 0.67, 0.7, 1], [0.5, 0.1, 0.8], [0.22, 0.2, 0.9], [0.77, 0.19, 0.95], [0.5, 0.33, 1.02], [0.14, 0.46, 0.85], [0.86, 0.47, 0.85], [0.33, 0.57, 1.05], [0.68, 0.59, 1.05], [0.5, 0.8, 0.98], [0.2, 0.76, 0.7], [0.82, 0.78, 0.7]];
    for (const [u, v, big, behind] of spots2) {
      const x = u * SIZE, y = v * SIZE, R = 74 * big, turn = r() * 6.28, tone = (behind ? 0.5 : 0.66) + r() * 0.14;
      s.blossom(x, y, R, turn, tone, r);
    }
    return s.done();
  },
  maple() {
    const s = new Spray(), r = randomFrom("maple"), twig = twigOf(-0.05, 0.8);
    s.twig(twig, 4.5);
    const tips = [[-2.2, 0.5], [-1.08, 0.86], [0, 1.06], [1.08, 0.86], [2.2, 0.5]], one = (x, y, turn, R, tone) => {
      const edge = (a) => {
        let m = 0.3;
        for (const [at2, l] of tips) {
          const d = abs6(a - at2);
          m = max9(m, l * (1 - smooth2(0, 0.62, d) ** 0.62 * 0.5) * (d < 0.62 ? 1 : 0));
        }
        return m;
      };
      s.put(x, y, turn, R * 1.08, (t, q) => {
        const a = Math.atan2(q, t), d = hypot9(t, q);
        return (d - R * edge(a)) * 0.6;
      }, (t, q) => {
        const a = Math.atan2(q, t), d = hypot9(t, q) / R;
        let near3 = 9, side = 0;
        for (const [at2] of tips) if (abs6(a - at2) < near3) {
          near3 = abs6(a - at2);
          side = a > at2 ? 1 : -1;
        }
        return [tone * (0.62 + 0.48 * d) + 0.16 * smooth2(0.09, 0, near3 * d) * (1 - d * 0.5) + side * 0.045, t / R * 0.14, q / R * 0.14 + side * 0.08];
      });
    };
    for (const [u, v, R, a] of [[0.5, 0.15, 96, 1.57], [0.1, 0.36, 92, 2.8], [0.9, 0.4, 92, 0.3], [0.5, 0.6, 100, 1.57], [0.27, 0.2, 128, 2.5], [0.74, 0.24, 128, 0.7], [0.2, 0.52, 118, 2.35], [0.8, 0.56, 116, 0.85], [0.5, 0.42, 124, 1.5], [0.4, 0.74, 110, 1.95], [0.62, 0.78, 104, 1.2]]) one(u * SIZE, v * SIZE, a + (r() - 0.5) * 0.3, R * (0.92 + r() * 0.16), 0.55 + r() * 0.2);
    return s.done();
  },
  needle() {
    const s = new Spray(), r = randomFrom("needles");
    s.twig(twigOf(0, 0.94), 7, 0.3);
    for (let i = 0; i < 150; i++) {
      const u = i / 149, y = SIZE * (0.02 + 0.9 * u), reach2 = SIZE * 0.5 * (0.3 + 0.7 * sin6(min9(1, u * 1.5 + 0.12) * PI4 * 0.5)) * (1 - 0.62 * u * u) * (0.84 + 0.2 * r());
      for (const side of [-1, 1]) s.leaf(SIZE / 2, y, PI4 / 2 + side * (1.05 - 0.35 * u + (r() - 0.5) * 0.14), reach2, 10, 0.36 + 0.36 * r() + 0.1 * u, { fat: 0.3, bend: side * -0.12, rib: 0 });
    }
    s.leaf(SIZE / 2, SIZE * 0.86, PI4 / 2, SIZE * 0.14, 12, 0.7, { rib: 0 });
    return s.done();
  },
  strand() {
    const s = new Spray(), r = randomFrom("strand"), list = Array.from({ length: 26 }, (_, i) => i);
    for (const i of list) {
      const side = i % 2 ? 1 : -1, y = i / 26 * SIZE;
      s.leaf(SIZE / 2 + side * 10, y, PI4 / 2 + side * (0.62 + (r() - 0.5) * 0.24), 215 * (0.85 + r() * 0.3), 56, 0.5 + r() * 0.24, { fat: 0.4, bend: side * -0.14, tile: true });
    }
    return s.done();
  },
  water() {
    const n = SIZE, bend = mixed([[4, 1], [9, 0.55]], "water bend"), thick = mixed([[5, 1], [11, 0.6]], "water thick"), a = slabs(7, "water net", { gap: 1, bend, warp: 1.5 }), b = slabs(13, "water fine", { gap: 1, bend, warp: 1.2 }), ripple = mixed([[7, 1], [15, 0.55], [31, 0.25]], "ripple"), foam = mixed([[9, 1], [21, 0.8], [47, 0.45]], "foam"), out = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = y * n + x, w = 0.05 + 0.13 * smooth2(0.35, 0.7, thick[o]), web3 = max9(smooth2(w, w * 0.1, a.edge[o]), 0.32 * smooth2(w * 0.7, 0.01, b.edge[o]) * smooth2(0.4, 0.65, thick[o])), glow = smooth2(0.7, 0, a.edge[o]) * 0.3;
      const gx = ripple[y * n + wrap(x + 2, n)] - ripple[y * n + wrap(x - 2, n)], gy = ripple[wrap(y + 2, n) * n + x] - ripple[wrap(y - 2, n) * n + x];
      out[o * 4] = clamp2(0.5 - gx * 2.6) * 255;
      out[o * 4 + 1] = clamp2(0.5 - gy * 2.6) * 255;
      out[o * 4 + 2] = clamp2(web3 + glow) * 255;
      out[o * 4 + 3] = clamp2(foam[o] * 0.7 + (1 - a.edge[o]) * 0.3) * 255;
    }
    return out;
  },
  paddle() {
    const n = SIZE, out = new Uint8Array(n * n * 4), r = randomFrom("paddle"), tears = Array.from({ length: 15 }, (_, i) => ({ side: i % 2 ? 1 : -1, u: 0.1 + 0.8 * ((i + 0.6 * r()) / 15), deep: 0.25 + 0.6 * r() ** 1.6, wide: 6e-3 + 0.012 * r() })), ridge = 0.62;
    const vein = (u, v) => {
      const f = u * 34 - v * ridge * 13 + 0.35 * sin6(u * 21 + v * 3);
      return f - floor4(f);
    }, shape = (u) => u < 0 || u > 1 ? 0 : 0.455 * sin6(PI4 * clamp2(u * 0.935 + 0.06)) ** 0.5 * (1 - 0.05 * sin6(u * 40));
    const light = (x, y) => {
      const u = y / n, s = (x / n - 0.5) / max9(0.02, shape(u)), v = abs6(s), k = vein(u, v);
      return 0.44 + 0.13 * u + 0.17 * (1 - v) * v * 2 + 0.1 * smooth2(0, 0.35, k) * smooth2(1, 0.7, k) - 0.13 * smooth2(0.12, 0, min9(k, 1 - k)) + 0.3 * smooth2(0.055, 0.02, v) - 0.14 * smooth2(0.05, 0.1, v) * smooth2(0.2, 0.1, v) + 0.12 * smooth2(0.9, 1, v) + (s < 0 ? 0.045 : -0.02);
    };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (y + 0.5) / n, w = shape(u), s = (x + 0.5) / n - 0.5, v = abs6(s) / max9(0.02, w), o = (y * n + x) * 4, a = light(x, y);
      let edge = (abs6(s) - w) * n;
      for (const t of tears) if (s > 0 === t.side > 0 && v > 1 - t.deep) {
        const at2 = t.u + (v - (1 - t.deep)) * ridge * 0.38 * 0.9, half = t.wide * ((v - (1 - t.deep)) / t.deep);
        edge = max9(edge, (half - abs6(u - at2)) * n);
      }
      out[o] = clamp2(0.5 + (light(x - 1, y) - light(x + 1, y)) * 1.5) * 255;
      out[o + 1] = clamp2(0.5 + (light(x, y - 1) - light(x, y + 1)) * 1.5) * 255;
      out[o + 2] = clamp2(a) * 255;
      out[o + 3] = clamp2(0.5 - edge / 14) * 255;
    }
    return out;
  },
  raceme() {
    const s = new Spray(), r = randomFrom("raceme"), n = SIZE, mid = n / 2, rows = 17;
    s.twig(twigOf(0, 0.95), 4);
    const flower = (x, y, R, turn, tone) => {
      const c = cos6(turn), q = sin6(turn);
      for (const w of [-0.5, 0.5]) s.leaf(x - c * R * 0.4, y - q * R * 0.4, turn + w, R * 1.3, R * 0.98, tone, { fat: 0.68, rib: 0.3 });
      s.leaf(x - c * R * 0.2, y - q * R * 0.2, turn, R * 0.86, R * 0.52, tone - 0.28, { fat: 0.6, rib: 0.2 });
      if (R > 26) s.leaf(x - c * R * 0.1, y - q * R * 0.1, turn, R * 0.36, R * 0.2, 0.98, { fat: 0.5, rib: 0 });
    };
    for (const back of [1, 0]) for (let row = rows - 1; row >= 0; row--) {
      const u = (row + 0.5) / rows, y = n * (0.085 + 0.83 * u), half = n * 0.37 * (1 - u ** 2.1) ** 0.95 * lerp(0.82, 1, smooth2(0, 0.2, u)) + 4, R = lerp(62, 24, u ** 0.9) * (back ? 0.95 : 1), wide2 = max9(1, Math.round(half * 2 / (R * 1.35))), many2 = wide2 + ((row + back) % 2 ? 0 : 1);
      for (let i = 0; i < many2; i++) {
        const k = many2 === 1 ? (r() - 0.5) * 0.4 : (i / (many2 - 1) * 2 - 1) * ((row + back) % 2 ? 0.72 : 1);
        flower(mid + k * half + (r() - 0.5) * R * 0.34, y + (r() - 0.5) * R * 0.4, R * (0.88 + r() * 0.24), PI4 / 2 - k * 0.95 + (r() - 0.5) * 0.6, (back ? 0.4 : 0.62) + r() * 0.2);
      }
    }
    return s.done();
  },
  blooms() {
    const s = new Spray(), r = randomFrom("blooms"), n = SIZE, o = { tile: true };
    for (let i = 0; i < 70; i++) s.leaf(r() * n, r() * n, r() * 6.28, 40 + r() * 26, 17, 0.12 + r() * 0.05, { ...o, rib: 0.3 });
    const list = Array.from({ length: 86 }, () => ({ x: r() * n, y: r() * n, R: 15 + 17 * r() ** 1.6 }));
    for (const f of list) s.blossom(f.x, f.y, f.R, r() * 6.28, 0.66 + r() * 0.22, r, { ...o, own: 0.02 + 0.96 * r(), count: r() < 0.3 ? 6 : 5 });
    return s.done();
  },
  frond() {
    const s = new Spray(), r = randomFrom("frond"), twig = twigOf(0, 0.95);
    s.twig(twig, 6, 0.4);
    for (let i = 0; i < 17; i++) {
      const u = i / 17, y = SIZE * (0.04 + 0.88 * u), long = SIZE * 0.47 * (0.55 + 0.45 * sin6(min9(1, u * 2.4 + 0.2) * PI4 * 0.5)) * (1 - 0.9 * u ** 1.7);
      for (const side of [-1, 1]) s.leaf(SIZE / 2, y + side * 3, PI4 / 2 + side * (1.22 - 0.4 * u), long, 30 * (1 - 0.45 * u), 0.5 + 0.2 * r() + 0.08 * u, { fat: 0.3, bend: side * -0.08 });
    }
    s.leaf(SIZE / 2, SIZE * 0.88, PI4 / 2, SIZE * 0.115, 15, 0.7);
    return s.done();
  }
});
Object.assign(makers, {
  fallen() {
    const s = new Spray(), r = randomFrom("fallen"), n = SIZE;
    s.light.fill(0.16);
    const lobes = (count, deep) => (a) => 1 - deep * (0.5 + 0.5 * cos6(a * count)) - 0.1 * (0.5 - 0.5 * cos6(a));
    for (let i = 0; i < 430; i++) {
      const x = r() * n, y = r() * n, turn = r() * 6.283, late = i / 430, id = 0.03 + 0.94 * r(), tone = 0.44 + 0.2 * late + r() * 0.16, o = { tile: true, id, shade: 9 }, kind = r();
      if (kind < 0.56) s.leaf(x, y, turn, 44 + r() * 26, 21 + r() * 11, tone, { ...o, bend: (r() - 0.5) * 0.24, fat: 0.36 + r() * 0.12 });
      else if (kind < 0.8) {
        const R = 26 + r() * 12, tips = [-2.25, -1.1, 0, 1.1, 2.25], long = [0.62, 0.92, 1.08, 0.92, 0.62], edge = (a) => {
          let m = 0.34;
          for (let k = 0; k < 5; k++) {
            const d = abs6(a - tips[k]);
            if (d < 0.6) m = max9(m, long[k] * (1 - 0.52 * smooth2(0, 0.6, d) ** 0.7));
          }
          return m;
        };
        s.put(x, y, turn, R * 1.1, (t, q) => (hypot9(t, q) - R * edge(Math.atan2(q, t))) * 0.62, (t, q) => {
          const a = Math.atan2(q, t), d = hypot9(t, q) / R;
          let near3 = 9, side = 0;
          for (const k of tips) if (abs6(a - k) < near3) {
            near3 = abs6(a - k);
            side = a > k ? 1 : -1;
          }
          return [tone * (0.66 + 0.42 * d) + 0.17 * smooth2(0.1, 0, near3 * d) + side * 0.05, t / R * 0.18 + side * 0.1, q / R * 0.18];
        }, o);
      } else {
        const R = 16 + r() * 9, edge = lobes(7 + r.int(4), 0.07);
        s.put(x, y, turn, R * 1.05, (t, q) => (hypot9(t, q) - R * edge(Math.atan2(q, t))) * 0.8, (t, q) => [tone * (0.74 + 0.34 * (t / R * 0.5 + 0.5)) + 0.15 * smooth2(0.12, 0, abs6(q / R)) + (q < 0 ? 0.04 : -0.04), t / R * 0.2, q / R * 0.24], o);
      }
    }
    return s.done();
  },
  heath() {
    const n = SIZE, bend = mixed([[5, 1], [11, 0.5]], "heath bend"), a = slabs(6, "heath cushions", { tilt: 0.2, gap: 1, bend, warp: 0.8 }), b = slabs(84, "heath bells", { tilt: 0.2, gap: 0.9 }), wild = mixed([[9, 1], [23, 0.8]], "heath wild"), h = new Float32Array(n * n), t = new Float32Array(n * n), l = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      const dome2 = sqrt5(clamp2(a.edge[i])), bell = sqrt5(clamp2(b.edge[i]));
      h[i] = dome2 * 1.35 + bell * (0.05 + 0.1 * b.tone[i]);
      t[i] = clamp2(a.tone[i] * 0.72 + (b.tone[i] - 0.5) * 0.26 + (wild[i] - 0.5) * 0.35 + 0.1);
      l[i] = (dome2 - 0.62) * 0.34 + (bell - 0.7) * 0.16;
    }
    return finish(h, t, { depth: 0.75, sharp: 0.9, light: 0.62, own: l });
  },
  lichen() {
    const n = SIZE, f = facets(5, "lichen stone", { tilt: 1.1, round: 0.5 }), grain = mixed([[60, 1], [120, 0.8]], "lichen grain"), base = finish(f.height.map((v, i) => v * 1.7 + (grain[i] - 0.5) * 0.05), f.tone.map(() => 0), { depth: 1, sharp: 1, light: 1.4 }), s = new Spray(), r = randomFrom("lichen");
    for (let i = 0; i < n * n; i++) {
      s.light[i] = base[i * 4 + 2] / 255;
      s.sx[i] = base[i * 4] / 255 - 0.5;
      s.sy[i] = base[i * 4 + 1] / 255 - 0.5;
    }
    for (let i = 0; i < 96; i++) {
      const R = 11 + 52 * r() ** 2.1, x = r() * n, y = r() * n, id = 0.22 + 0.76 * r(), wavy = (k, deep) => {
        const v = Array.from({ length: k }, () => (r() - 0.5) * 2 * deep);
        return (a) => {
          const u = wrap(a / 6.28318, 1) * k, i0 = floor4(u) % k, f4 = u - floor4(u), e = f4 * f4 * (3 - 2 * f4);
          return v[i0] + (v[(i0 + 1) % k] - v[i0]) * e;
        };
      }, w1 = wavy(7, 0.17), w2 = wavy(9 + floor4(R * 0.45), 0.1), w3 = wavy(24 + floor4(R), 0.5), edge = (a) => 1 + w1(a) + w2(a), hollow = R > 34 && r() < 0.6 ? 0.36 + r() * 0.16 : 0, rings = 2 + r.int(3), p = r() * 6.28;
      s.put(x, y, r() * 6.28, R * 1.15, (t, q) => {
        const d = hypot9(t, q), k = R * edge(Math.atan2(q, t));
        return (hollow ? max9(d - k, k * hollow - d) : d - k) * 0.9;
      }, (t, q) => {
        const d = hypot9(t, q), a = Math.atan2(q, t), u = d / (R * edge(a)), ring = 0.5 + 0.5 * cos6(u * rings * 6.283), ray = clamp2(0.5 + w3(a) + 0.2 * sin6(u * 9 + p)), rim2 = smooth2(0.7, 0.96, u), out = d > 1 ? 1 / d : 0;
        return [0.4 + 0.07 * ring + 0.2 * ray * u + 0.17 * rim2, t * out * (0.26 * rim2 + 0.04 * sin6(u * rings * 6.283)), q * out * (0.26 * rim2 + 0.04 * sin6(u * rings * 6.283))];
      }, { tile: true, id, shade: 5 });
    }
    return s.done();
  },
  crust() {
    const n = SIZE, r = randomFrom("crust"), big = 9, c = Array.from({ length: big * big }, () => ({ x: r(), y: r(), a: r() * 6.28, s: 5 + r.int(2), h: 0.55 + r() * 0.75, w: 0.7 + r() * 0.5, t: r() })), h = new Float32Array(n * n), t = new Float32Array(n * n), own = new Float32Array(n * n), grain = mixed([[8, 1], [30, 0.6]], "crust grain");
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x / n * big, Y = y / n * big, ix = floor4(X), iy = floor4(Y), o = y * n + x;
      let best = -9, win = null, face = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const k = c[wrap(iy + j, big) * big + wrap(ix + i, big)], dx = X - (ix + i + k.x), dy = Y - (iy + j + k.y), d = hypot9(dx, dy), turn = Math.atan2(dy, dx) - k.a, step = 6.2832 / k.s, near3 = Math.round(turn / step), v = k.h - d * cos6(turn - near3 * step) / k.w * 1.15;
        if (v > best) {
          best = v;
          win = k;
          face = wrap(near3, k.s);
        }
      }
      h[o] = max9(best, -0.4) * 0.95;
      t[o] = clamp2(win.t * 0.75 + (face * 0.37 + win.t * 3) % 1 * 0.25);
      own[o] = ((face * 0.61 + win.t * 5) % 1 - 0.5) * 0.3 + (grain[o] - 0.5) * 0.1;
    }
    return finish(h, t, { depth: 1.15, sharp: 1.5, light: 0.75, own });
  }
});
function inflate(b, size) {
  const out = new Uint8Array(size);
  let at2 = 0, bit = 0, o = 0;
  const bits = (n) => {
    let v = 0;
    for (let i = 0; i < n; i++, bit++) v |= (b[bit >> 3] >> (bit & 7) & 1) << i;
    return v;
  };
  const tree = (lengths) => {
    const count = new Uint16Array(16), first = new Uint16Array(16), list = [];
    for (const l of lengths) count[l]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) first[i] = first[i - 1] + count[i - 1];
    lengths.forEach((l, i) => {
      if (l) list[first[l]++] = i;
    });
    return { count, list };
  };
  const read = ({ count, list }) => {
    let code = 0, first = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= b[bit >> 3] >> (bit & 7) & 1;
      bit++;
      const n = count[l];
      if (code - n < first) return list[index + code - first];
      index += n;
      first = first + n << 1;
      code <<= 1;
    }
    throw new Error("A painted surface is damaged");
  };
  const steps = (from, more, add) => {
    const v = [from];
    for (const m of more) v.push(v[v.length - 1] + (1 << m));
    return add ? [...v.slice(0, -2), add] : v;
  };
  const longMore = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], farMore = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], long = steps(3, longMore, 258), far3 = steps(1, farMore);
  for (let last = 0; !last; ) {
    last = bits(1);
    const kind = bits(2);
    let words, ways2;
    if (kind === 0) {
      at2 = bit + 7 >> 3;
      const n = b[at2] | b[at2 + 1] << 8;
      out.set(b.subarray(at2 + 4, at2 + 4 + n), o);
      o += n;
      bit = (at2 + 4 + n) * 8;
      continue;
    }
    if (kind === 1) {
      words = tree([...Array(288)].map((_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8));
      ways2 = tree(Array(30).fill(5));
    } else {
      const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, short2 = Array(19).fill(0), all = [];
      for (let i = 0; i < c; i++) short2[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const t = tree(short2);
      while (all.length < a + d) {
        const s = read(t);
        if (s < 16) all.push(s);
        else {
          const v = s === 16 ? all[all.length - 1] : 0;
          for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n--; ) all.push(v);
        }
      }
      words = tree(all.slice(0, a));
      ways2 = tree(all.slice(a));
    }
    for (; ; ) {
      const s = read(words);
      if (s < 256) out[o++] = s;
      else if (s === 256) break;
      else {
        const n = long[s - 257] + bits(longMore[s - 257]), w = read(ways2), back = far3[w] + bits(farMore[w]);
        for (let i = 0; i < n; i++, o++) out[o] = out[o - back];
      }
    }
  }
  return out;
}
function unpack(text) {
  const n = SIZE, m = n / 8, packed2 = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), k = new Int8Array(inflate(packed2, n * n * 4).buffer), out = new Uint8ClampedArray(n * n * 4), wave = new Float32Array(64), w = new Float32Array(64), h = new Float32Array(64);
  for (let u = 0; u < 8; u++) for (let x = 0; x < 8; x++) wave[u * 8 + x] = Math.sqrt((u ? 2 : 1) / 8) * Math.cos((2 * x + 1) * u * Math.PI / 16);
  for (let ch = 0; ch < 4; ch++) for (let by = 0; by < m; by++) for (let bx = 0; bx < m; bx++) {
    for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) w[v * 8 + u] = k[((ch * 64 + v * 8 + u) * m + by) * m + bx] * (9 + (u + v) * (ch < 3 ? 3.2 : 5));
    for (let v = 0; v < 8; v++) for (let x = 0; x < 8; x++) {
      let s = 0;
      for (let u = 0; u < 8; u++) s += w[v * 8 + u] * wave[u * 8 + x];
      h[v * 8 + x] = s;
    }
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      let s = 128;
      for (let v = 0; v < 8; v++) s += h[v * 8 + x] * wave[v * 8 + y];
      out[((by * 8 + y) * n + bx * 8 + x) * 4 + ch] = s;
    }
  }
  return new Uint8Array(out.buffer);
}
var finished = /* @__PURE__ */ new Map();
function painted(name) {
  if (!finished.has(name)) finished.set(name, art[name] ? unpack(art[name]) : makers[name]());
  return finished.get(name);
}
var FIRST = layers.indexOf("fallen");
function paintedStack() {
  const each = SIZE * SIZE * 4, out = new Uint8Array(each * FIRST);
  layers.slice(0, FIRST).forEach((name, i) => out.set(painted(name), each * i));
  return out;
}

// src/core/mesh.js
var slotOf = Object.fromEntries([...slots, ...airSlots].map((s, i) => [s, i]));
var { hypot: hypot10, cos: cos7, sin: sin7, abs: abs7, PI: PI5, max: max10, min: min10 } = Math;
var Model = class {
  constructor(name) {
    this.name = name;
    this.p = [];
    this.n = [];
    this.tone = [];
    this.life = [];
    this.art = [];
    this.index = [];
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    this.stack = [];
    this.a = 0;
    this.b = 0;
    this.open = 1;
    this.sway = 0;
    this.thin = 0;
    this.glow = 0;
    this.phase = 0;
    this.plain = false;
  }
  // ————— pen —————
  color(a, b = a) {
    this.a = slotOf[a];
    this.b = slotOf[b];
    if (this.a === void 0 || this.b === void 0) throw new Error(`No color ${a} or ${b}`);
    return this;
  }
  feel({ open = 1, sway = 0, thin = 0, glow = 0, phase = 0 } = {}) {
    this.open = open;
    this.sway = sway;
    this.thin = thin;
    this.glow = glow;
    this.phase = phase;
    return this;
  }
  // ————— placing —————
  push() {
    this.stack.push(this.m.slice());
    return this;
  }
  pop() {
    this.m = this.stack.pop();
    return this;
  }
  move(x, y, z) {
    const m = this.m;
    m[9] += m[0] * x + m[3] * y + m[6] * z;
    m[10] += m[1] * x + m[4] * y + m[7] * z;
    m[11] += m[2] * x + m[5] * y + m[8] * z;
    return this;
  }
  #mix(i, j, c, s) {
    const m = this.m;
    for (let k = 0; k < 3; k++) {
      const a = m[i + k], b = m[j + k];
      m[i + k] = a * c + b * s;
      m[j + k] = b * c - a * s;
    }
    return this;
  }
  turnX(a) {
    return this.#mix(3, 6, cos7(a), sin7(a));
  }
  turnY(a) {
    return this.#mix(6, 0, cos7(a), sin7(a));
  }
  turnZ(a) {
    return this.#mix(0, 3, cos7(a), sin7(a));
  }
  scale(x, y = x, z = x) {
    const m = this.m;
    for (let k = 0; k < 3; k++) {
      m[k] *= x;
      m[3 + k] *= y;
      m[6 + k] *= z;
    }
    return this;
  }
  // ————— raw geometry —————
  /** Adds a vertex. `t` blends the pen's two colors. */
  dot(x, y, z, nx, ny, nz, t = 0, more) {
    const m = this.m;
    this.p.push(m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]);
    let X = m[0] * nx + m[3] * ny + m[6] * nz, Y = m[1] * nx + m[4] * ny + m[7] * nz, Z = m[2] * nx + m[5] * ny + m[8] * nz;
    const l = hypot10(X, Y, Z) || 1;
    this.n.push(X / l, Y / l, Z / l);
    const byte2 = (v) => max10(0, min10(255, Math.round(v * 255)));
    this.tone.push(this.a, this.b, byte2(t), byte2(more?.open ?? this.open));
    const art2 = more?.art;
    if (art2) this.art.push(Math.round(art2[0] * 1e3), Math.round(art2[1] * 1e3), layerOf[art2[2]] + 1, 0);
    else this.art.push(0, 0, 0, this.plain === "fur" ? 2 : this.plain === "down" ? 3 : this.plain ? 1 : 0);
    this.life.push(byte2(more?.sway ?? this.sway), byte2(more?.thin ?? this.thin), byte2(more?.glow ?? this.glow), byte2(more?.phase ?? this.phase));
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    this.index.push(a, b, c);
    return this;
  }
  /** Adds a finished model at the pen's place. It keeps its colors, but nothing on it moves by itself. */
  graft(model) {
    const m = this.m, from = this.p.length / 3, { position: P, normal: N, tone, life, art: art2, index } = model;
    for (let i = 0; i < P.length; i += 3) {
      const X = m[0] * N[i] + m[3] * N[i + 1] + m[6] * N[i + 2], Y = m[1] * N[i] + m[4] * N[i + 1] + m[7] * N[i + 2], Z = m[2] * N[i] + m[5] * N[i + 1] + m[8] * N[i + 2], l = hypot10(X, Y, Z) || 1;
      this.p.push(m[0] * P[i] + m[3] * P[i + 1] + m[6] * P[i + 2] + m[9], m[1] * P[i] + m[4] * P[i + 1] + m[7] * P[i + 2] + m[10], m[2] * P[i] + m[5] * P[i + 1] + m[8] * P[i + 2] + m[11]);
      this.n.push(X / l, Y / l, Z / l);
    }
    for (let i = 0; i < tone.length; i += 4) {
      this.tone.push(tone[i], tone[i + 1], tone[i + 2], tone[i + 3]);
      this.life.push(0, life[i + 1], life[i + 2], 0);
      this.art.push(art2[i], art2[i + 1], art2[i + 2], art2[i + 3]);
    }
    for (const i of index) this.index.push(from + i);
    return this;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
    return this;
  }
  /** A flat polygon with its own hard edges. Points run counterclockwise seen from outside. */
  face(points, t = 0, more) {
    const [a, b, c] = points;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[(i + 1) % points.length];
      nx += (p[1] - q[1]) * (p[2] + q[2]);
      ny += (p[2] - q[2]) * (p[0] + q[0]);
      nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const ids2 = points.map((p, i) => this.dot(p[0], p[1], p[2], nx, ny, nz, typeof t === "function" ? t(p, i) : t, more));
    for (let i = 1; i < ids2.length - 1; i++) this.tri(ids2[0], ids2[i], ids2[i + 1]);
    return this;
  }
  /**
   * Turns a profile around the vertical axis. Points are [radius, height, sharp?]; a sharp point keeps a hard edge.
   * `wave(angle, height)` can make it less than round.
   */
  lathe(profile, sides3 = 12, { tone = () => 0, wave = null, from = 0, to: to2 = PI5 * 2, more } = {}) {
    const rows = [], closed = to2 - from > PI5 * 1.999, count = profile.length;
    const normalAt = (i, j) => {
      const dr = profile[j][0] - profile[i][0], dy = profile[j][1] - profile[i][1], l = hypot10(dr, dy) || 1;
      return [dy / l, -dr / l];
    };
    const row = (i, nr, ny) => {
      const [r, y] = profile[i], ids2 = [];
      for (let s = 0; s <= (closed ? sides3 - 1 : sides3); s++) {
        const a = from + (to2 - from) * s / sides3, w = wave ? wave(a, y) : 1, c = cos7(a), q = sin7(a);
        ids2.push(this.dot(c * r * w, y, q * r * w, c * nr, ny, q * nr, tone(y, r, a), typeof more === "function" ? more(y, r, a) : more));
      }
      rows.push(ids2);
    };
    for (let i = 0; i < count; i++) {
      const before = i > 0 ? normalAt(i - 1, i) : null, after = i < count - 1 ? normalAt(i, i + 1) : null;
      if (profile[i][2] && before && after) {
        row(i, before[0], before[1]);
        rows.push(null);
        row(i, after[0], after[1]);
      } else {
        const a = before || after, b = after || before;
        row(i, a[0] + b[0], a[1] + b[1]);
      }
    }
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i + 1];
      if (!a || !b) continue;
      const w = a.length;
      for (let s = 0; s < (closed ? w : w - 1); s++) {
        const t = (s + 1) % w;
        this.quad(a[s], b[s], b[t], a[t]);
      }
    }
    return this;
  }
  /**
   * A painted border on something turned with lathe(): a scalloped rim on a mushroom, a rosette on a dome. It follows the curve, so
   * no edge ever cuts through. line: its profile from the middle outward. from(a) and to(a) say where it begins and ends at every
   * angle, 0 in the middle and 1 at the rim; leave out `from` to begin in the middle.
   */
  inlay(line3, from, to2, { sides: sides3 = 48, wave = null, lift = 0.012, tone = () => 0, more } = {}) {
    const far3 = [0];
    for (let i = 1; i < line3.length; i++) far3.push(far3[i - 1] + hypot10(line3[i][0] - line3[i - 1][0], line3[i][1] - line3[i - 1][1]));
    const all = far3[far3.length - 1], face = line3.map((_, i) => {
      const a = line3[max10(0, i - 1)], b = line3[min10(line3.length - 1, i + 1)], l = hypot10(b[0] - a[0], b[1] - a[1]) || 1;
      return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    });
    const on = (a, u, up, t) => {
      const s = max10(0, min10(1, u)) * all;
      let i = 1;
      while (i < line3.length - 1 && far3[i] < s) i++;
      const f = (s - far3[i - 1]) / (far3[i] - far3[i - 1] || 1), mix3 = (p, q2) => p + (q2 - p) * f, w = wave ? wave(a) : 1, nr = mix3(face[i - 1][0], face[i][0]), ny = mix3(face[i - 1][1], face[i][1]), l = hypot10(nr, ny) || 1, q = mix3(line3[i - 1][0], line3[i][0]) * w + nr / l * up;
      return this.dot(cos7(a) * q, mix3(line3[i - 1][1], line3[i][1]) + ny / l * up, sin7(a) * q, cos7(a) * nr / l, ny / l, sin7(a) * nr / l, t, more);
    };
    const rows = from ? [[0, -0.5, 1], [0.05, 1, 1], [0.34, 1, 0], [0.68, 1, 0], [1, 0.2, 0]] : [[0.36, 1, 0], [0.7, 1, 0], [0.95, 1, 1], [1, -0.5, 1]];
    const middle = from ? null : on(0, 0, lift, tone(0));
    let last = null;
    for (const [f, up, edge] of rows) {
      const now = Array.from({ length: sides3 }, (_, i) => {
        const a = i / sides3 * PI5 * 2, u0 = from ? from(a) : 0;
        return on(a, u0 + (to2(a) - u0) * f, lift * up, tone(edge));
      });
      for (let i = 0; i < sides3; i++) {
        const j = (i + 1) % sides3;
        if (last) this.quad(last[j], now[j], now[i], last[i]);
        else if (middle !== null) this.tri(middle, now[j], now[i]);
      }
      last = now;
    }
    return this;
  }
  /** A tube along points. `radius` and `tone` get 0..1 along the way; `wave(angle, t)` can make it less than round. */
  tube(path, radius, sides3 = 7, { tone = () => 0, cap: cap2 = true, more, flat: flat2 = 1, wave = null } = {}) {
    const count = path.length;
    let ux = 1, uy = 0, uz = 0;
    let last = null;
    for (let i = 0; i < count; i++) {
      const a = path[max10(0, i - 1)], b = path[min10(count - 1, i + 1)], p = path[i], t = i / (count - 1);
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const l = hypot10(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      if (i === 0 && Math.abs(dx) > 0.9) {
        ux = 0;
        uz = 1;
      }
      const k = ux * dx + uy * dy + uz * dz;
      ux -= dx * k;
      uy -= dy * k;
      uz -= dz * k;
      const q = hypot10(ux, uy, uz) || 1;
      ux /= q;
      uy /= q;
      uz /= q;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      const r = radius(t), ids2 = [];
      for (let s = 0; s < sides3; s++) {
        const w = s / sides3 * PI5 * 2, c = cos7(w), g = sin7(w) * flat2;
        const nx = ux * c + vx * g, ny = uy * c + vy * g, nz = uz * c + vz * g, q2 = wave ? r * wave(w, t) : r;
        ids2.push(this.dot(p[0] + nx * q2, p[1] + ny * q2, p[2] + nz * q2, nx, ny, nz, tone(t, w), typeof more === "function" ? more(t, p) : more));
      }
      if (last) for (let s = 0; s < sides3; s++) {
        const e = (s + 1) % sides3;
        this.quad(last[s], last[e], ids2[e], ids2[s]);
      }
      if (cap2 && i === count - 1 && r > 4e-3) {
        const c = this.dot(p[0] + dx * r * 0.5, p[1] + dy * r * 0.5, p[2] + dz * r * 0.5, dx, dy, dz, tone(1, 0), typeof more === "function" ? more(1, p) : more);
        for (let s = 0; s < sides3; s++) this.tri(ids2[s], ids2[(s + 1) % sides3], c);
      }
      last = ids2;
    }
    return this;
  }
  /** A box with cut edges, centered on x and z, standing on y = 0. */
  box(w, h, d, cut = 0.03, { tone = () => 0, more } = {}) {
    const x = w / 2, z = d / 2, c = cut < 7e-3 ? 0 : min10(cut, w / 2.2, h / 2.2, d / 2.2);
    const P = (sx, sy, sz, ix, iy, iz) => [sx * (x - (ix ? c : 0)), sy > 0 ? h - (iy ? c : 0) : iy ? c : 0, sz * (z - (iz ? c : 0))];
    const put = (list) => this.face(list, (p) => tone(p[1] / h, p), more);
    put([P(1, 0, 1, 1, 1, 0), P(1, 1, 1, 1, 1, 0), P(-1, 1, 1, 1, 1, 0), P(-1, 0, 1, 1, 1, 0)]);
    put([P(-1, 0, -1, 1, 1, 0), P(-1, 1, -1, 1, 1, 0), P(1, 1, -1, 1, 1, 0), P(1, 0, -1, 1, 1, 0)]);
    put([P(1, 0, -1, 0, 1, 1), P(1, 1, -1, 0, 1, 1), P(1, 1, 1, 0, 1, 1), P(1, 0, 1, 0, 1, 1)]);
    put([P(-1, 0, 1, 0, 1, 1), P(-1, 1, 1, 0, 1, 1), P(-1, 1, -1, 0, 1, 1), P(-1, 0, -1, 0, 1, 1)]);
    put([P(1, 1, 1, 1, 0, 1), P(1, 1, -1, 1, 0, 1), P(-1, 1, -1, 1, 0, 1), P(-1, 1, 1, 1, 0, 1)]);
    put([P(1, 0, -1, 1, 0, 1), P(1, 0, 1, 1, 0, 1), P(-1, 0, 1, 1, 0, 1), P(-1, 0, -1, 1, 0, 1)]);
    if (cut < 7e-3) return this;
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const e = [P(sx, 0, sz, 1, 1, 0), P(sx, 0, sz, 0, 1, 1), P(sx, 1, sz, 0, 1, 1), P(sx, 1, sz, 1, 1, 0)];
      put(sx * sz > 0 ? e : e.reverse());
    }
    for (const sy of [1, 0]) {
      for (const sz of [1, -1]) {
        const e = [P(1, sy, sz, 1, 1, 0), P(1, sy, sz, 1, 0, 1), P(-1, sy, sz, 1, 0, 1), P(-1, sy, sz, 1, 1, 0)];
        put((sy ? 1 : -1) * sz > 0 ? e : e.reverse());
      }
      for (const sx of [1, -1]) {
        const e = [P(sx, sy, 1, 1, 0, 1), P(sx, sy, 1, 0, 1, 1), P(sx, sy, -1, 0, 1, 1), P(sx, sy, -1, 1, 0, 1)];
        put((sy ? 1 : -1) * sx > 0 ? e : e.reverse());
      }
      for (const sx of [1, -1]) for (const sz of [1, -1]) {
        const e = [P(sx, sy, sz, 1, 0, 1), P(sx, sy, sz, 1, 1, 0), P(sx, sy, sz, 0, 1, 1)];
        put((sy ? 1 : -1) * sx * sz > 0 ? e : e.reverse());
      }
    }
    return this;
  }
  /**
   * One leaf: a pointed blade from a point along `dir`, folded along its middle.
   * `shine` is the direction light should think it faces (usually out of the crown).
   */
  leaf(x, y, z, dir, side, length2, width, { fold = 0.25, droop = 0.2, shine = null, t0 = 0, t1 = 1, more, blunt = 0.42 } = {}) {
    const [dx, dy, dz] = dir, [sx, sy, sz] = side;
    let nx = sy * dz - sz * dy, ny = sz * dx - sx * dz, nz = sx * dy - sy * dx;
    const l = hypot10(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    if (shine && nx * shine[0] + ny * shine[1] + nz * shine[2] < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const mx = shine ? shine[0] * 0.78 + nx * 0.34 : nx, my = shine ? shine[1] * 0.78 + ny * 0.34 : ny, mz = shine ? shine[2] * 0.78 + nz * 0.34 : nz;
    const at2 = (along7, across2, lift, t) => {
      const s = along7 * length2, w = across2 * width, h = lift * width - droop * along7 * along7 * length2;
      const hy = -droop * along7 * along7 * length2;
      return this.dot(
        x + dx * s + sx * w + nx * lift * width,
        y + dy * s + sy * w + ny * lift * width + hy,
        z + dz * s + sz * w + nz * lift * width,
        mx + sx * across2 * 0.25,
        my + sy * across2 * 0.25,
        mz + sz * across2 * 0.25,
        t,
        more
      );
    };
    const a = at2(0, 0, 0, t0), b = at2(blunt, 0.5, fold, t0 + (t1 - t0) * 0.45), c = at2(blunt * 1.12, 0, 0, t0 + (t1 - t0) * 0.5), d = at2(blunt, -0.5, fold, t0 + (t1 - t0) * 0.45), e = at2(1, 0, 0, t1);
    return this.tri(a, b, c).tri(a, c, d).tri(c, b, e).tri(d, c, e);
  }
  /** A soft petal with a round end and a faint furrow. Same directions as leaf(). `cup` lifts its edges. */
  petal(x, y, z, dir, side, length2, width, { cup: cup2 = 0.1, droop = 0.15, shine, t0 = 0, t1 = 1, more, notch = 0, fine = true } = {}) {
    const rows = fine ? [[0.02, 0.07], [0.42, 0.4], [0.78, 0.48], [0.955, 0.28]] : [[0.02, 0.07], [0.5, 0.45], [0.88, 0.4]], [dx, dy, dz] = dir, [sx, sy, sz] = side;
    let nx = sy * dz - sz * dy, ny = sz * dx - sx * dz, nz = sx * dy - sy * dx;
    if (nx * shine[0] + ny * shine[1] + nz * shine[2] < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const at2 = (u, w) => {
      const s = u * length2, a = w * width, l = (cup2 * 4 * w * w - 0.03 * (w === 0)) * width, h = -droop * u * u * length2;
      return this.dot(x + dx * s + sx * a + nx * l, y + dy * s + sy * a + ny * l + h, z + dz * s + sz * a + nz * l, shine[0] * 0.6 + nx * 0.5 + dx * droop * u - sx * w * cup2 * 3, shine[1] * 0.6 + ny * 0.5 + dy * droop * u - sy * w * cup2 * 3, shine[2] * 0.6 + nz * 0.5 + dz * droop * u - sz * w * cup2 * 3, t0 + (t1 - t0) * Math.min(1, u * 0.9 + Math.abs(w) * 0.5 * u), more);
    };
    let before = null;
    if (!fine) {
      for (const [u, w] of rows) {
        const now = [at2(u, -w), at2(u, w)];
        if (before) this.quad(before[0], before[1], now[1], now[0]);
        before = now;
      }
      return this.tri(before[0], before[1], at2(1, 0));
    }
    for (const [u, w] of rows) {
      const now = [at2(u, -w), at2(u, 0), at2(u, w)];
      if (before) this.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
      before = now;
    }
    const tip = at2(1 - notch, 0);
    return this.tri(before[0], before[1], tip).tri(before[1], before[2], tip);
  }
  /**
   * A light card with a painted spray of leaves on it (see paint.js), growing from a point along `dir`.
   * `shine` is the direction light should think it faces, usually out of the crown. `bend` lets the tip hang.
   */
  card(x, y, z, dir, side, length2, width, { art: art2 = "oval", shine, bend = 0.12, t0 = 0, t1 = 1, more, mirror = false, rows = 2 } = {}) {
    const [dx, dy, dz] = dir, [sx, sy, sz] = side, ids2 = [];
    let nx = sy * dz - sz * dy, ny = sz * dx - sx * dz, nz = sx * dy - sy * dx;
    if (nx * shine[0] + ny * shine[1] + nz * shine[2] < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    for (let j = 0; j <= rows; j++) for (const s of [-1, 1]) {
      const v = j / rows, l = v * length2, w = s * width * 0.5, hang = bend * v * v * length2;
      const m = [0, 1, 2].map((k) => shine[k] * 0.86 + [nx, ny, nz][k] * 0.2 + dir[k] * (v - 0.35) * 0.3 + side[k] * s * 0.26);
      ids2.push(this.dot(x + dx * l + sx * w - nx * hang, y + dy * l + sy * w - ny * hang, z + dz * l + sz * w - nz * hang, m[0], m[1], m[2], t0 + (t1 - t0) * v, { ...more, art: [s > 0 !== mirror ? 1 : 0, v, art2] }));
    }
    for (let j = 0; j < rows; j++) this.quad(ids2[j * 2], ids2[j * 2 + 1], ids2[j * 2 + 3], ids2[j * 2 + 2]);
    return this;
  }
  /** Finishes the model as typed arrays. */
  done() {
    let radius = 0, top = 0, wide2 = 0;
    for (let i = 0; i < this.p.length; i += 3) {
      radius = max10(radius, hypot10(this.p[i], this.p[i + 1], this.p[i + 2]));
      top = max10(top, this.p[i + 1]);
      wide2 = max10(wide2, hypot10(this.p[i], this.p[i + 2]));
    }
    return {
      name: this.name,
      position: Float32Array.from(this.p),
      normal: Float32Array.from(this.n),
      tone: Uint8Array.from(this.tone),
      life: Uint8Array.from(this.life),
      art: Uint16Array.from(this.art),
      index: Uint32Array.from(this.index),
      radius,
      top,
      wide: wide2
    };
  }
};
function adorn(m, line3, lobes, turn = 0, more = {}) {
  const petal2 = (a) => abs7(cos7((a - turn) * lobes / 2)) ** 0.7, sides3 = lobes * 6, rest = { sides: sides3, tone: (edge) => 0.2 + 0.45 * edge, ...more };
  m.color("capLight", "stem").inlay(line3, null, (a) => 0.17 + 0.17 * petal2(a), rest);
  return m.inlay(line3, (a) => 0.87 - 0.15 * petal2(a), () => 1, rest);
}
function spots(count, turn = 0) {
  const list = [];
  count = Math.max(1, Math.round(count));
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + 0.5) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996323 + turn;
    list.push([cos7(a) * r, y, sin7(a) * r]);
  }
  return list;
}
function ball(level2) {
  const t = (1 + Math.sqrt(5)) / 2;
  let points = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => {
    const l = hypot10(...p);
    return p.map((v) => v / l);
  });
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < level2; k++) {
    const seen = /* @__PURE__ */ new Map(), next = [];
    const mid = (a, b) => {
      const key = a < b ? `${a} ${b}` : `${b} ${a}`;
      if (!seen.has(key)) {
        const p = [0, 1, 2].map((i) => points[a][i] + points[b][i]), l = hypot10(...p);
        points.push(p.map((v) => v / l));
        seen.set(key, points.length - 1);
      }
      return seen.get(key);
    };
    for (const [a, b, c] of faces) {
      const x = mid(a, b), y = mid(b, c), z = mid(c, a);
      next.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]);
    }
    faces = next;
  }
  return { points, faces };
}

// src/core/grow.js
var { sin: sin8, cos: cos8, PI: PI6, hypot: hypot11, max: max11, min: min11, pow: pow3, sqrt: sqrt6, abs: abs8 } = Math;
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var unit2 = (v) => {
  const l = hypot11(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
var curve = (a, b, c, d, count) => {
  const out = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count, s = 1 - t, w0 = s * s * s, w1 = 3 * s * s * t, w2 = 3 * s * t * t, w3 = t * t * t;
    out.push([0, 1, 2].map((k) => a[k] * w0 + b[k] * w1 + c[k] * w2 + d[k] * w3));
  }
  return out;
};
function crownOf(masses, melt = 0.3, floor20 = -1e9) {
  const distance = (x, y, z) => {
    let d = 1e9;
    for (const [cx, cy, cz, rx, ry = rx, rz = rx] of masses) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, dz = (z - cz) / rz, k = min11(rx, ry, rz);
      const e = (hypot11(dx, dy, dz) - 1) * k, h = max11(melt - abs8(d - e), 0) / melt;
      d = min11(d, e) - h * h * melt * 0.25;
    }
    return max11(d, floor20 - y);
  };
  const normal = (x, y, z) => {
    const e = 0.02;
    return unit2([distance(x + e, y, z) - distance(x - e, y, z), distance(x, y + e, z) - distance(x, y - e, z), distance(x, y, z + e) - distance(x, y, z - e)]);
  };
  const edge = (c, d) => {
    let low = 0, high = 3;
    for (let i = 0; i < 16; i++) {
      const t = (low + high) / 2;
      if (distance(c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t) > 0) high = t;
      else low = t;
    }
    return [c[0] + d[0] * low, c[1] + d[1] * low, c[2] + d[2] * low];
  };
  return { distance, normal, edge };
}
function dress(m, crown2, center, random, { sprays = 170, size = 0.52, narrow = 1, art: art2 = "oval", colors = ["leaf", "leafLight", "leafDeep"], flow = 1, stray = 0.7, out = 0.42, lift = 0, top = 2.4, low = 0.8, sway = 0.5, thin = 0.55, core = 0.84, bend = 0.14, coreLevel = 2, deepBelow = -0.35 }) {
  const [main, light, deep] = colors;
  const { points, faces } = ball(coreLevel);
  m.color(deep, main);
  const ids2 = points.map((d) => {
    const e = crown2.edge(center, d), n = crown2.normal(...e);
    const p = [0, 1, 2].map((k) => center[k] + (e[k] - center[k]) * core);
    const up = smooth(low, top, p[1]);
    return m.dot(p[0], p[1], p[2], n[0], n[1], n[2], 0.1 + up * 0.5, { open: 0.38 + 0.4 * up, sway: sway * (p[1] / top), thin: 0, glow: 0, phase: 0 });
  });
  for (const [a, b, c] of faces) m.tri(ids2[a], ids2[b], ids2[c]);
  const arts = Array.isArray(art2) ? art2 : [art2];
  let turn = 0;
  for (const s of spots(sprays, random() * 6).reverse()) {
    const d = unit2([s[0] + random.bell() * 0.1, s[1] + random.bell() * 0.1, s[2] + random.bell() * 0.1]);
    const e = crown2.edge(center, d), n = crown2.normal(...e);
    let t = [n[0] * n[1], n[1] * n[1] - 1, n[2] * n[1]];
    if (hypot11(...t) < 0.22) {
      const a2 = random() * PI6 * 2;
      t = [cos8(a2), 0, sin8(a2)];
    }
    t = unit2(t);
    const b = cross(n, t), a = flow === 0 ? random() * PI6 * 2 : random.bell() * stray + (flow < 0 ? PI6 : 0);
    const along7 = [0, 1, 2].map((k) => t[k] * cos8(a) + b[k] * sin8(a));
    let steep = 0;
    if (n[1] > 0.6) {
      let drop = 0, far3 = 0;
      for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
        const q = crown2.edge(center, unit2([d[0] + x, d[1], d[2] + z]));
        drop += e[1] - q[1];
        far3 += hypot11(q[0] - e[0], q[2] - e[2]);
      }
      steep = clamp(drop / (far3 || 1), 0, 2);
    }
    const tip = smooth(0.45, 0.95, steep) * smooth(0.6, 0.85, n[1]);
    const dir = unit2([along7[0] + n[0] * out * (1 - tip), along7[1] + n[1] * out * (1 - tip) + lift - tip * steep * 0.85, along7[2] + n[2] * out * (1 - tip)]);
    const side = unit2(cross(dir, n)), len = size * (0.78 + random() * 0.44) * (1 - 0.38 * tip), half = 0.5 - 0.42 * tip, high = smooth(low, top, e[1]);
    const sunny = clamp(0.3 + n[1] * 0.4 + high * 0.35 + random.bell() * 0.2), dark = n[1] < deepBelow;
    m.color(dark ? deep : main, dark ? main : light);
    m.card(
      e[0] - dir[0] * len * half - n[0] * 0.02,
      e[1] - dir[1] * len * half - n[1] * 0.02,
      e[2] - dir[2] * len * half - n[2] * 0.02,
      dir,
      side,
      len,
      len * narrow,
      { art: arts[turn++ % arts.length], shine: n, bend, mirror: random() < 0.5, t0: sunny * 0.5, t1: clamp(sunny * 1.15), more: { open: clamp(0.5 + 0.25 * n[1] + 0.38 * high), sway: sway * (e[1] / top), thin, glow: 0, phase: random() } }
    );
  }
}
function trunk(m, path, thick, end, top, { sides: sides3 = 8, colors = ["trunk", "trunkLight"], sway = 0.5, flare = 0.7 } = {}) {
  m.color(...colors);
  m.tube(path, (t) => lerp(thick, end, t) * (1 + flare * pow3(1 - t, 7)), sides3, {
    tone: (t, w) => clamp(0.35 + 0.35 * cos8(w * 1 + 0.6) + 0.2 * sin8(w * 5 + t * 9)),
    more: (t, p) => ({ open: 0.55 + 0.45 * clamp(p[1] * 2), sway: sway * pow3(clamp(p[1] / top), 1.5), thin: 0, glow: 0, phase: 0 })
  });
}
function cup(m, x, y, z, up, turn, size, { count = 6, open = 0.3, flare = 0, tip = 0.5, tall = 1.12, rows = 3, more, tones = [0, 0.55] }) {
  const U = unit2(up), X = unit2(cross(U, abs8(U[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1])), Z = cross(U, X);
  for (let k = 0; k < count; k++) {
    const inner = k % 2, a0 = turn + k / count * PI6 * 2, q = size * (inner ? 0.87 : 1), high = size * tall * (inner ? 1.03 : 1) * (1 - 0.12 * open), wide3 = PI6 * 2.3 / count;
    const radius = (u) => q * (0.07 + (0.33 + 0.07 * open) * pow3(sin8(PI6 * 0.5 * min11(1, u / 0.52)), 0.8) + (u > 0.45 ? (open * 0.36 - 0.17) * pow3((u - 0.45) / 0.55, 1.4) + flare * 0.42 * pow3((u - 0.45) / 0.55, 3) : 0));
    const half = (u) => wide3 * pow3(max11(0, sin8(PI6 * pow3(0.17 + 0.83 * u, 0.86 + 0.3 * tip))), 0.55 + 0.45 * tip);
    const at2 = (u, w) => {
      const a = a0 + w * half(u), g = radius(u) * (1 + (inner ? -0.05 : 0.075) * w * w * min11(1, u * 2)), h = high * (u - flare * 0.16 * pow3(u, 5));
      return [0, 1, 2].map((e) => [x, y, z][e] + U[e] * h + (X[e] * cos8(a) + Z[e] * sin8(a)) * g);
    };
    const dot2 = (u, w) => {
      const p = at2(u, w), a = at2(min11(1, u + 0.04), w), b = at2(max11(0, u - 0.04), w), t = a.map((c, e) => c - b[e]), s02 = a0 + w * half(u), side = [0, 1, 2].map((e) => Z[e] * cos8(s02) - X[e] * sin8(s02)), n = unit2(cross(t, side)), out = [0, 1, 2].map((e) => X[e] * cos8(s02) + Z[e] * sin8(s02)), sign5 = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1;
      return m.dot(...p, ...unit2(n.map((c, e) => c * sign5 * 0.9 + side[e] * w * 0.34 + U[e] * 0.3)), clamp(lerp(tones[0], tones[1], pow3(u, 1.3)) + (inner ? -0.1 : 0.34 * w * w) * min11(1, u * 1.6)), { ...more, open: (more?.open ?? 1) * (inner ? 0.62 + 0.3 * u : 0.86 + 0.14 * u) });
    };
    if (count < 4) continue;
    let before = null;
    for (let j = 0; j <= rows; j++) {
      const u = pow3(j / rows, 0.92);
      if (j === rows) {
        const top = dot2(1, 0);
        m.tri(before[0], before[1], top).tri(before[1], before[2], top);
        break;
      }
      const now = [-1, 0, 1].map((w) => dot2(u, w));
      if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
      before = now;
    }
  }
  if (count > 3) return;
  const wide2 = (u) => size * (0.4 + 0.07 * open + (u > 0.45 ? (open * 0.36 - 0.17) * pow3((u - 0.45) / 0.55, 1.4) + flare * 0.42 * pow3((u - 0.45) / 0.55, 3) : 0)), put = (u, a, shade) => {
    const g = u ? wide2(u) : 0, c = [0, 1, 2].map((e) => X[e] * cos8(a) + Z[e] * sin8(a));
    return m.dot(...[0, 1, 2].map((e) => [x, y, z][e] + U[e] * size * tall * u + c[e] * g), ...unit2([0, 1, 2].map((e) => c[e] * 0.75 + U[e] * 0.65)), clamp(lerp(tones[0], tones[1], shade)), { ...more, open: (more?.open ?? 1) * (0.7 + 0.3 * u) });
  };
  const foot = put(0, 0, 0), ring = Array.from({ length: 6 }, (_, k) => put(0.6, turn + k * PI6 / 3, 0.45));
  for (let k = 0; k < 6; k++) {
    const a = ring[k], b = ring[(k + 1) % 6];
    m.tri(foot, a, b).tri(a, put(k % 2 ? 1 : 0.95, turn + (k + 0.5) * PI6 / 3, 1), b);
  }
}

// src/core/plants-more.js
var { sin: sin9, cos: cos9, PI: PI7, max: max12, min: min12, pow: pow4, sqrt: sqrt7, abs: abs9, floor: floor5, round: round4 } = Math;
var along = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
function fork(m, r, from, dir, length2, thick, level2, { top, colors, spread = 0.7, rise = 0.25, sides: sides3 = 6, bend = 0.25, flat: flat2 = null, split = 2, shorter = 0.74, tip = null, sway = 0.45, tone = null }) {
  const turn = unit2([dir[0] + r.bell() * bend, dir[1] + r.bell() * bend * 0.6 + rise * 0.4, dir[2] + r.bell() * bend]), mid = along(from, dir, length2 * 0.5), to2 = along(mid, turn, length2 * 0.55), end = level2 ? thick * 0.66 : thick * 0.4;
  m.color(...colors).tube(curve(from, along(from, dir, length2 * 0.3), along(mid, turn, length2 * 0.25), to2, level2 > 1 ? 4 : 3), (t) => lerp(thick, end, t), max12(4, sides3), {
    tone: (t, w) => tone ? tone(level2, t) : clamp(0.35 + 0.3 * cos9(w + 0.6) + 0.12 * t),
    more: (t, p) => ({ open: 0.6 + 0.4 * clamp(p[1] / top), sway: sway * pow4(clamp(p[1] / top), 1.5) })
  });
  if (!level2) {
    tip?.(to2, turn, thick);
    return;
  }
  const n = split + (r() < 0.35 ? 1 : 0), a0 = r() * 6.28, side = unit2(cross(turn, abs9(turn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), other = cross(turn, side);
  for (let i = 0; i < n; i++) {
    const a = flat2 ? (i - (n - 1) / 2) * 1.1 : a0 + i / n * PI7 * 2 + r.bell() * 0.4, s = spread * r.range(0.75, 1.2);
    const out = flat2 ? unit2([0, 1, 2].map((k) => turn[k] * cos9(a * s) + flat2[k] * sin9(a * s) + r.bell() * 0.08)) : [0, 1, 2].map((k) => side[k] * cos9(a) + other[k] * sin9(a));
    fork(m, r, along(to2, turn, -thick * 0.2), flat2 ? out : unit2([0, 1, 2].map((k) => turn[k] + out[k] * s + (k === 1 ? rise : 0))), length2 * shorter * r.range(0.82, 1.12), end * 0.96, level2 - 1, { top, colors, spread, rise, sides: sides3 - 1, bend, flat: flat2, split, shorter, tip, sway, tone });
  }
}
function blade(m, from, a, { length: length2, width, rise, fall, colors, art: art2 = null, rows = 5, fold = 0.18, shape = (u) => pow4(sin9(PI7 * clamp(u * 0.94 + 0.05)), 0.6), phase = 0, sway = [0.3, 0.6], thin = 0.55, open = [0.45, 1], tone = [0.12, 0.85], repeat = 1 }) {
  const c = cos9(a), s = sin9(a), list = [];
  for (let j = 0; j <= rows; j++) {
    const u = j / rows;
    list.push([from[0] + c * length2 * u * (1 - 0.16 * u), from[1] + rise * length2 * u - fall * length2 * pow4(u, 2.2), from[2] + s * length2 * u * (1 - 0.16 * u)]);
  }
  m.color(...colors);
  let before = null;
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, p = list[j], d = unit2([0, 1, 2].map((k) => list[min12(rows, j + 1)][k] - list[max12(0, j - 1)][k])), n = unit2(cross([-s, 0, c], d)), w = width * 0.5 * (art2 ? 1 : max12(0.04, shape(u)));
    const up = n[1] < 0 ? n.map((v) => -v) : n, shine = unit2([up[0] * 0.8 + c * 0.2, up[1] * 0.8 + 0.4, up[2] * 0.8 + s * 0.2]), more = (x) => ({ open: lerp(open[0], open[1], u), sway: lerp(sway[0], sway[1], u * u), thin, glow: 0, phase, ...art2 ? { art: [x, u * repeat, art2] } : {} }), T = lerp(tone[0], tone[1], u);
    const at2 = (side) => [p[0] - s * w * side + up[0] * abs9(side) * w * fold, p[1] + up[1] * abs9(side) * w * fold, p[2] + c * w * side + up[2] * abs9(side) * w * fold];
    const now = [-1, 0, 1].map((x) => m.dot(...at2(x), shine[0] - s * x * 0.35, shine[1], shine[2] + c * x * 0.35, clamp(T + (x ? 0.08 : -0.1)), more((x + 1) / 2)));
    if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
    before = now;
  }
}
function petal(m, at2, a, half, far3, y, { colors, rows = 5, tone = (v) => v, shape = (v) => pow4(sin9(PI7 * clamp(v * 0.8 + 0.2)), 0.7), more = {} }) {
  m.color(...colors);
  let before = null;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, R = far3(v), h = y(v), k = max12(0.02, shape(v)), dr = far3(min12(1, v + 0.05)) - far3(max12(0, v - 0.05)), dy = y(min12(1, v + 0.05)) - y(max12(0, v - 0.05)), now = [];
    for (const x of [-1, -0.5, 0, 0.5, 1]) {
      const b = a + x * half * k / max12(R, 0.03) * 0.5, lift = -abs9(x) * abs9(x) * 0.03 * v, c = cos9(b), s = sin9(b), l = sqrt7(dr * dr + dy * dy) || 1;
      now.push(m.dot(at2[0] + c * (R + lift), at2[1] + h, at2[2] + s * (R + lift), c * dy / l, -dr / l + 0.25, s * dy / l, clamp(tone(v) + (x === 0 ? -0.1 : 0)), { open: 0.6 + 0.4 * v, thin: 0.7, ...more }));
    }
    if (before) for (let i = 0; i < 4; i++) m.quad(before[i], now[i], now[i + 1], before[i + 1]);
    before = now;
  }
}
var giants = [["flowerC", "bloomLight"], ["bloom", "bloomLight"], ["flowerA", "white"], ["flowerB", "white"]];
var moreMakers = {
  // Broad and low, layer over layer of pointed leaves on limbs that fork close to the ground.
  maple(m, r, rich) {
    const top = 2.3, turn = r() * 6.28, base = [r.range(-0.05, 0.05), 0.5, r.range(-0.05, 0.05)], masses = [[0, 1.6, 0, 0.58, 0.34, 0.58], [r.range(-0.12, 0.12), 1.96, r.range(-0.12, 0.12), 0.38, 0.27, 0.38]];
    trunk(m, curve([0, -0.12, 0], [0.04, 0.15, 0], [base[0], 0.32, base[2]], base, 4), 0.135, 0.1, top, { flare: 0.9 });
    for (let i = 0; i < 5; i++) {
      const a = turn + i * 1.257 + r.range(-0.2, 0.2), far3 = r.range(0.44, 0.62), y = [1.18, 1.42, 1.24, 1.5, 1.32][i], tip = [cos9(a) * far3, y, sin9(a) * far3];
      m.color("trunk", "trunkLight").tube(curve(base, [base[0] + cos9(a) * 0.1, 0.78, base[2] + sin9(a) * 0.1], [tip[0] * 0.72, y - 0.24, tip[2] * 0.72], tip, 5), (t) => lerp(0.066, 0.026, t), 6, { more: (t, p) => ({ open: 0.8, sway: 0.5 * pow4(p[1] / top, 1.5) }) });
      masses.push([tip[0] * 1.12, y + 0.06, tip[2] * 1.12, r.range(0.38, 0.46), r.range(0.2, 0.26), r.range(0.38, 0.46)]);
    }
    const crown2 = crownOf(masses, 0.16, 0.98), warm = r() < 0.5;
    dress(m, crown2, [0, 1.46, 0], r, { sprays: 215 * rich, size: 0.5, art: "maple", colors: warm ? ["leaf", "leafLight", "leafDeep"] : ["bloom", "bloomLight", "bloomDeep"], stray: 1.1, out: 0.46, bend: 0.16, top, low: 0.95, core: 0.86, thin: 0.7, deepBelow: -0.7 });
  },
  // Slim white stems under one tall veil of small round leaves, with light coming through and twigs that hang.
  birch(m, r, rich) {
    const top = 3.05, stems = 2 + (r() < 0.5 ? 1 : 0), turn = r() * 6.28, lean = r.range(-0.1, 0.1);
    for (let i = 0; i < stems; i++) {
      const a = turn + i / stems * PI7 * 2, out = r.range(0.12, 0.2), H = [2.5, 2.05, 1.8][i], x = cos9(a), z = sin9(a), path = curve([x * 0.06, -0.12, z * 0.06], [x * 0.09, H * 0.35, z * 0.09], [x * out * 0.8 + lean * 0.5, H * 0.7, z * out * 0.8], [x * out + lean, H, z * out], 14), seed2 = r() * 9;
      m.color("white", "dark").tube(path, (t) => lerp(0.066, 0.014, t) * (1 + 0.6 * pow4(1 - t, 9)), 7, { tone: (t, w) => {
        const k = sin9(t * 61 + seed2 + sin9(w * 2 + seed2) * 1.6);
        return t < 0.05 ? 0.62 : k > 0.86 ? 0.72 : 0.09 + 0.09 * cos9(w);
      }, more: (t, p) => ({ open: 0.7 + 0.3 * t, sway: 0.62 * pow4(clamp(p[1] / top), 1.5) }) });
    }
    const crown2 = crownOf([[lean * 0.5, 1.42, 0, 0.44, 0.42, 0.44], [lean, 1.95, 0, 0.42, 0.5, 0.42], [lean * 1.3, 2.52, 0, 0.21, 0.46, 0.21]], 0.4, 0.98);
    dress(m, { ...crown2, edge: (c, d) => crown2.edge([lean, clamp(1.75 + d[1] * 0.8, 1.15, 2.6), 0], unit2([d[0], d[1] * 0.45, d[2]])) }, [lean, 1.75, 0], r, { sprays: 165 * rich, size: 0.36, art: "coin", stray: 0.9, out: 0.3, bend: 0.3, top, low: 0.95, core: 0.7, thin: 0.8, sway: 0.72, deepBelow: -0.8 });
    const hang = round4(26 * rich);
    for (let i = 0; i < hang; i++) {
      const a = turn + i * 2.4, R = r.range(0.3, 0.46), y = r.range(1.05, 1.5), n = unit2([cos9(a), 0.25, sin9(a)]), d = unit2([cos9(a) * 0.22, -1, sin9(a) * 0.22]), len = r.range(0.34, 0.5);
      m.color("leaf", "leafLight").card(lean * 0.6 + cos9(a) * R, y, sin9(a) * R, d, unit2(cross(d, n)), len, len * 0.62, { art: "coin", shine: n, bend: 0.05, mirror: r() < 0.5, t0: 0.15, t1: 0.75, more: { open: 0.8, sway: 0.6, thin: 0.8, phase: r() } });
    }
  },
  // A wheel of fronds on a shaggy stem, with new ones still rolled up in the middle.
  fern(m, r, rich) {
    const H = r.range(1, 1.65), top = H + 0.8, lean = r.range(-0.16, 0.16), path = curve([0, -0.12, 0], [lean * 0.2, H * 0.4, 0], [lean * 0.7, H * 0.7, 0], [lean, H, 0], 9), head = path[9];
    m.color("trunk", "trunkLight").tube(path, (t) => lerp(0.115, 0.085, t) * (1 + 0.5 * pow4(1 - t, 7)), 9, { wave: (w, t) => 1 + 0.13 * sin9(w * 5 + t * 52), tone: (t, w) => clamp(0.4 + 0.45 * sin9(w * 5 + t * 52)), more: (t, p) => ({ open: 0.5 + 0.2 * t, sway: 0.3 * pow4(clamp(p[1] / top), 1.5) }) });
    const rings = [[8, 1.02, 0.42, 0.98], [8, 1.12, 0.85, 0.98], [5, 0.86, 1.25, 0.78]], turn = r() * 6;
    rings.forEach(([n, len, rise, fall], k) => {
      const many2 = max12(5, round4(n * (rich > 0.8 ? 1 : 0.8)));
      for (let i = 0; i < many2; i++) blade(m, [head[0], head[1] - 0.05 + k * 0.03, head[2]], turn + (i + k * 0.5) / many2 * PI7 * 2 + r.range(-0.12, 0.12), { length: len * r.range(0.9, 1.1), width: 0.5, rise, fall, colors: k ? ["leaf", "leafLight"] : ["leafDeep", "leaf"], art: "frond", rows: 6, fold: 0.22, phase: r(), sway: [0.32, 0.72], tone: k ? [0.15, 0.9] : [0.2, 0.85] });
    });
    for (let i = 0; i < 4; i++) {
      const a = r() * 6.28, c = cos9(a), s = sin9(a), tall = r.range(0.28, 0.42), w = 0.07, line3 = [];
      for (let k = 0; k <= 4; k++) line3.push([head[0] + c * 0.04, head[1] + tall * k / 4, head[2] + s * 0.04]);
      for (let k = 1; k <= 12; k++) {
        const q = PI7 - k / 12 * 1.5 * PI7 * 2, R = w * pow4(1 - k / 12 * 0.9, 1.1);
        line3.push([head[0] + c * (0.04 + w + cos9(q) * R), head[1] + tall + sin9(q) * R, head[2] + s * (0.04 + w + cos9(q) * R)]);
      }
      m.color("leaf", "leafLight").tube(line3, (t) => lerp(0.022, 9e-3, t), 5, { tone: (t) => 0.3 + 0.6 * t, more: { sway: 0.4, open: 0.9, thin: 0.3 } });
    }
  },
  // A stand of jointed canes with leaves in fans.
  bamboo(m, r, rich) {
    const n = 8, top = 3.1, turn = r() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.4, out = i ? 0.08 + 0.36 * sqrt7(i / n) : 0, H = r.range(1.7, 2.9) * (i ? 0.95 : 1.08), x = cos9(a) * out, z = sin9(a) * out, lean = r.range(0.05, 0.3), path = curve([x, -0.1, z], [x, H * 0.4, z], [x + cos9(a) * lean * 0.5, H * 0.75, z + sin9(a) * lean * 0.5], [x + cos9(a) * lean * 1.3, H, z + sin9(a) * lean * 1.3], 16), joints = round4(H / 0.27), phase = r(), young = r() < 0.3;
      m.color(young ? "leaf" : "leafLight", young ? "leafLight" : "leaf").tube(path, (t) => lerp(0.04, 0.014, pow4(t, 1.3)) * (1 + 0.2 * smooth(0.9, 1, abs9(cos9(t * joints * PI7)))), 6, { tone: (t, w) => clamp(0.3 + 0.25 * cos9(w) + 0.5 * smooth(0.93, 1, abs9(cos9(t * joints * PI7)))), more: (t, p) => ({ open: 0.55 + 0.45 * t, sway: 0.75 * pow4(clamp(p[1] / top), 1.7), phase }) });
      const fans = round4((i < 5 ? 6 : 4) * max12(0.7, rich));
      for (let k = 0; k < fans; k++) {
        const u = lerp(0.42, 1, (k + 0.5) / fans), p = path[min12(16, round4(u * 16))], b = a + k * 2.4 + r.bell() * 0.5, d = unit2([cos9(b), r.range(-0.12, 0.4), sin9(b)]), n12 = unit2([d[0] * 0.3, 1, d[2] * 0.3]), len = r.range(0.38, 0.52);
        for (let q = 0; q < 2; q++) {
          const w = (q - 0.5) * 1, dir = unit2([d[0] * cos9(w) - d[2] * sin9(w), d[1] - 0.1 * q, d[2] * cos9(w) + d[0] * sin9(w)]);
          m.color(k < fans * 0.4 ? "leafDeep" : "leaf", "leafLight").card(p[0], p[1], p[2], dir, unit2(cross(dir, n12)), len * 1.1, len * 0.5, { art: "spear", shine: n12, bend: 0.3, mirror: r() < 0.5, t0: 0.15, t1: 0.5 + u * 0.5, more: { open: 0.5 + 0.5 * u, sway: 0.4 + 0.45 * u, thin: 0.65, phase } });
        }
      }
    }
  },
  // A bottle of a trunk that carries a tiny garden.
  baobab(m, r, rich) {
    const top = 2.75, H = r.range(1.45, 1.75), fat = r.range(0.34, 0.42), seed2 = r() * 6;
    m.color("trunk", "trunkLight").tube([-0.12, 0.05, 0.2, 0.42, 0.66, 0.9, 1.12, 1.32, H].map((y, i) => [0.03 * sin9(y * 2 + seed2), y, 0.03 * cos9(y * 2 + seed2)]), (t) => fat * (1.12 - 0.12 * smooth(0, 0.25, t) + 0.08 * sin9(t * PI7) - 0.5 * smooth(0.55, 1, t)), 14, {
      wave: (w, t) => 1 + 0.05 * sin9(w * 4 + seed2) + 0.03 * sin9(w * 9 + t * 4) + 0.12 * pow4(1 - t, 6) * sin9(w * 5),
      tone: (t, w) => clamp(0.35 + 0.3 * sin9(w * 9 + t * 4) + 0.2 * t),
      more: (t) => ({ open: 0.5 + 0.5 * clamp(t * 3), sway: 0.1 * t * t })
    });
    const n = 7, turn = r() * 6, y0 = H + 0.42, masses = [[0, y0 + 0.08, 0, 0.8, 0.2, 0.8], [r.range(-0.15, 0.15), y0 + 0.24, r.range(-0.15, 0.15), 0.5, 0.18, 0.5]];
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * PI7 * 2 + r.range(-0.2, 0.2), far3 = r.range(0.5, 0.74), y = y0 + r.range(0, 0.1), tip = [cos9(a) * far3, y, sin9(a) * far3];
      m.color("trunk", "trunkLight").tube(curve([cos9(a) * 0.08, H - 0.12, sin9(a) * 0.08], [cos9(a) * 0.26, H + 0.02, sin9(a) * 0.26], [tip[0] * 0.8, y - 0.22, tip[2] * 0.8], tip, 5), (t) => lerp(0.085, 0.024, pow4(t, 0.7)), 6, { more: (t, p) => ({ open: 0.85, sway: 0.4 * pow4(p[1] / top, 2) }) });
      if (i % 2) masses.push([tip[0] * 1.02, y + 0.06, tip[2] * 1.02, 0.36, 0.16, 0.36]);
    }
    dress(m, crownOf(masses, 0.26, y0 - 0.03), [0, y0 + 0.1, 0], r, { sprays: 190 * rich, size: 0.32, stray: 0.9, out: 0.42, top, low: H, core: 0.88, coreLevel: 2, bend: 0.1 });
  },
  // A tulip you could sleep in.
  tulip2(m, r) {
    const H = r.range(1.25, 1.85), top = H + 0.75, lean = r.range(-0.14, 0.14), size = r.range(0.5, 0.6), phase = r(), v = r.int(4), path = curve([0, -0.12, 0], [0, H * 0.4, 0], [lean, H * 0.7, 0], [lean, H, 0], 7), at2 = path[7], sway = 0.45;
    m.color("leaf", "leafLight").tube(path, (t) => lerp(0.055, 0.04, t) * (1 + 0.5 * pow4(1 - t, 8)), 8, { tone: (t, w) => clamp(0.3 + 0.3 * cos9(w) + t * 0.3), more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: sway * pow4(clamp(p[1] / top), 1.6), phase, thin: 0.15 }) });
    const more = { sway: sway * 0.95, phase, glow: 0.05 }, turn = r() * 6;
    m.color("leafDeep", "leaf").push().move(...at2).lathe([[0.03, -0.07], [0.12, -0.02], [0.15, 0.06]], 9, { tone: (y) => 0.5 + y * 4, more }).pop();
    for (let i = 0; i < 6; i++) {
      const inner = i % 2, k = inner ? 0.9 : 1;
      petal(m, at2, turn + i / 6 * PI7 * 2, size * 1.05, (q) => size * k * (0.16 + 0.5 * sin9(PI7 * clamp(q * 0.66 + 0.02)) + 0.1 * smooth(0.8, 1, q)), (q) => size * (1.38 + (inner ? 0.07 : 0)) * pow4(q, 0.86) - 0.02, { colors: giants[v], rows: 6, tone: (q) => 0.05 + 0.85 * pow4(q, 1.4), more });
    }
    for (let i = 0; i < 3; i++) blade(m, [0, 0, 0], turn + i * 2.1, { length: r.range(0.75, 1), width: 0.26, rise: 1.15, fall: 0.62, colors: ["leafDeep", "leafLight"], fold: 0.5, phase, sway: [0.05, 0.4], shape: (u) => pow4(sin9(PI7 * clamp(u * 0.86 + 0.12)), 0.8) });
  },
  // A spire of hanging bells. They give a little light at night.
  bells(m, r) {
    const H = r.range(1.9, 2.5), top = H + 0.1, a0 = r() * 6.28, bow = r.range(0.25, 0.45), v = r.int(3), path = curve([0, -0.12, 0], [0, H * 0.45, 0], [cos9(a0) * bow * 0.4, H * 0.82, sin9(a0) * bow * 0.4], [cos9(a0) * bow, H, sin9(a0) * bow], 14), phase = r();
    m.color("leaf", "leafLight").tube(path, (t) => lerp(0.046, 0.012, t) * (1 + 0.5 * pow4(1 - t, 8)), 7, { tone: (t) => 0.2 + 0.6 * t, more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: 0.55 * pow4(clamp(p[1] / top), 1.6), phase }) });
    const n = 13;
    for (let i = 0; i < n; i++) {
      const u = lerp(0.34, 0.97, i / (n - 1)), p = path[round4(u * 14)], a = a0 + (i % 2 ? 0.75 : -0.75) + r.range(-0.3, 0.3), s = lerp(0.2, 0.075, pow4(i / (n - 1), 0.9)), out = s * 1.05, c = cos9(a), z = sin9(a), hang = [p[0] + c * out, p[1] + s * 0.1, p[2] + z * out], sway = 0.55 * pow4(clamp(p[1] / top), 1.6) + 0.03;
      m.color("leaf", "leafLight").tube([[p[0], p[1], p[2]], [p[0] + c * out * 0.6, p[1] + s * 0.35, p[2] + z * out * 0.6], hang], (t) => 0.012 * (1 - 0.3 * t), 4, { tone: () => 0.5, more: { sway, phase, open: 0.9 } });
      m.push().move(...hang).turnY(-a).turnZ(-0.45);
      const more = { sway, phase, thin: 0.7, glow: 0.42, open: 0.9 };
      m.color(...giants[v]).lathe([[0, 0.02], [s * 0.3, -s * 0.02], [s * 0.46, -s * 0.3], [s * 0.5, -s * 0.75], [s * 0.62, -s * 1.12], [s * 0.86, -s * 1.3]], 10, { tone: (y) => clamp(-y / (s * 1.3)), wave: (w, y) => 1 + 0.12 * smooth(-s * 0.9, -s * 1.3, y) * cos9(w * 5), more });
      m.color(giants[v][1], giants[v][1]).lathe([[s * 0.8, -s * 1.27], [s * 0.44, -s * 0.72], [0, -s * 0.3]], 8, { tone: () => 0, more: { ...more, open: 0.45, glow: 0.6 } });
      m.color("flowerA", "white").push().move(0, -s * 1.12, 0).lathe([[0, -s * 0.12], [s * 0.1, 0], [0, s * 0.12]], 5, { more: { ...more, glow: 0.8 } }).pop().pop();
    }
    for (let i = 0; i < 6; i++) blade(m, [0, 0, 0], i * 1.047 + r(), { length: r.range(0.42, 0.6), width: 0.22, rise: 0.62, fall: 0.7, colors: ["leafDeep", "leafLight"], fold: 0.4, phase: r(), sway: [0.03, 0.18] });
  },
  // A fan of coral with pale growing tips.
  coral(m, r, rich) {
    const top = 2.1, turn = r() * PI7, c = r() < 0.5 ? ["bloom", "bloomLight"] : ["cap", "capLight"], n = 3;
    m.color("rock", "rockLight").lathe([[0.3, -0.1], [0.27, 0.05], [0.16, 0.13], [0, 0.16]], 9, { wave: (w) => 1 + 0.12 * sin9(w * 3 + turn), tone: (y) => 0.3 + y * 3, more: { open: 0.6 } });
    for (let i = 0; i < n; i++) {
      const g = turn + i / n * PI7 + r.range(-0.2, 0.2), F = [cos9(g), 0, sin9(g)], k = i % 2 ? 1 : -1, dir = unit2([F[0] * k * 0.42, 1, F[2] * k * 0.42]);
      fork(m, r, [F[0] * k * 0.09, 0.05, F[2] * k * 0.09], dir, r.range(0.42, 0.6), 0.08, rich > 0.7 ? 3 : 2, {
        top,
        colors: c,
        flat: F,
        spread: 0.62,
        rise: 0.12,
        bend: 0.2,
        sides: 7,
        shorter: 0.8,
        sway: 0.12,
        tone: (level2, t) => clamp(0.1 + (3 - level2) * 0.2 + t * 0.22),
        tip: (p, d, s) => {
          m.push().move(...along(p, d, 4e-3));
          m.color(c[1], "white").lathe([[s * 0.36, -s * 0.5], [s * 0.72, 0], [s * 0.6, s * 0.5], [0, s * 0.85]], 6, { tone: () => 0.5, more: { open: 1, sway: 0.12, glow: 0.12, thin: 0.3 } }).pop();
        }
      });
    }
  },
  // Great paddles of leaves, a red bud and a hand of fruit.
  banana(m, r, rich) {
    const H = r.range(1, 1.4), top = H + 1.1, lean = r.range(-0.1, 0.1), path = curve([0, -0.12, 0], [0, H * 0.4, 0], [lean, H * 0.7, 0], [lean, H, 0], 8), head = path[8], turn = r() * 6;
    m.color("leafDeep", "stem").tube(path, (t) => lerp(0.13, 0.075, t) * (1 + 0.35 * pow4(1 - t, 6)), 9, { wave: (w, t) => 1 + 0.06 * sin9(w * 3 + t * 5), tone: (t, w) => clamp(0.32 + 0.22 * sin9(w * 3 + t * 5) + 0.2 * t), more: (t, p) => ({ open: 0.55 + 0.35 * t, sway: 0.24 * pow4(clamp(p[1] / top), 1.4), thin: 0.1 }) });
    const n = round4(9 * max12(0.8, rich));
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), a2 = turn + i * 2.4;
      blade(m, [head[0], head[1] - 0.04 + k * 0.05, head[2]], a2, { length: lerp(1.15, 0.92, k) * r.range(0.92, 1.08), width: lerp(0.5, 0.4, k), art: "paddle", rise: lerp(0.6, 1.5, k), fall: lerp(1, 0.72, k), colors: i < n * 0.35 ? ["leafDeep", "leaf"] : ["leaf", "leafLight"], rows: 7, fold: 0.34, phase: r(), sway: [0.22, 0.6], tone: [0.1, 0.8] });
    }
    const a = turn + 1.2, c = cos9(a), s = sin9(a), stalk = curve([head[0], head[1] + 0.02, head[2]], [head[0] + c * 0.2, head[1] + 0.16, head[2] + s * 0.2], [head[0] + c * 0.36, head[1] - 0.05, head[2] + s * 0.36], [head[0] + c * 0.38, head[1] - 0.42, head[2] + s * 0.38], 6);
    m.color("leaf", "leafLight").tube(stalk, () => 0.018, 5, { more: { sway: 0.25, open: 0.7 } });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) {
      const b = i / 6 * PI7 * 2 + k * 0.5, p = stalk[4 + k * 1 - (k ? 0 : 1)], x = cos9(b), z = sin9(b), y = p[1] + 0.02;
      m.color("flowerA", "leafLight").tube([[p[0] + x * 0.015, y, p[2] + z * 0.015], [p[0] + x * 0.075, y - 0.015, p[2] + z * 0.075], [p[0] + x * 0.105, y + 0.06, p[2] + z * 0.105]], (t) => 0.02 * (1 - 0.55 * t * t), 5, { tone: (t) => 0.15 + 0.4 * t, more: { sway: 0.25, open: 0.75 } });
    }
    m.color("bloomDeep", "bloom").push().move(...stalk[6]).lathe([[0, -0.17], [0.045, -0.1], [0.05, -0.03], [0, 0.03]], 7, { tone: (y) => clamp(0.6 + y * 3), more: { sway: 0.27, open: 0.8 } }).pop();
  },
  // Every branch bare against the sky.
  bare(m, r, rich) {
    const top = 2.5, lean = [r.range(-0.12, 0.12), 1, r.range(-0.12, 0.12)];
    trunk(m, [[0, -0.12, 0], [0.01, 0.12, 0], [0.02, 0.36, 0.01]], 0.135, 0.105, top, { flare: 0.9, sides: 9 });
    fork(m, r, [0.02, 0.3, 0.01], unit2(lean), 0.72, 0.105, rich > 0.7 ? 4 : 3, { top, colors: ["trunk", "trunkLight"], spread: 0.66, rise: 0.2, bend: 0.4, sides: 8, shorter: 0.74, sway: 0.5 });
  },
  // Three tall flowers that turn their faces the same way.
  sunflower(m, r) {
    const turn = r() * 6.28, n = 3, top = 2.4;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.1, out = r.range(0.14, 0.24), H = [2, 1.62, 1.3][i] * r.range(0.93, 1.07), x = cos9(a) * out, z = sin9(a) * out, look = turn + 0.4 + r.range(-0.2, 0.2), c = cos9(look), s = sin9(look), R = [0.27, 0.24, 0.2][i], phase = r();
      const path = curve([x, -0.12, z], [x, H * 0.5, z], [x * 1.3 - c * 0.02, H * 0.86, z * 1.3 - s * 0.02], [x * 1.3 + c * 0.1, H, z * 1.3 + s * 0.1], 9), at2 = path[9], sway = 0.5 * pow4(H / top, 1.4);
      m.color("leaf", "leafLight").tube(path, (t) => lerp(0.034, 0.024, t), 6, { tone: (t, w) => 0.35 + 0.25 * cos9(w), more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: sway * pow4(t, 1.6), phase }) });
      for (let k = 0; k < 4; k++) blade(m, path[2 + k], a + k * 2.2, { length: r.range(0.3, 0.42), width: 0.26, rise: 0.4, fall: 0.62, colors: ["leafDeep", "leafLight"], rows: 4, fold: 0.2, phase, sway: [sway * pow4((2 + k) / 9, 1.6), sway * pow4((2 + k) / 9, 1.6) + 0.14], shape: (u) => pow4(sin9(PI7 * clamp(u * 0.8 + 0.18)), 0.8) });
      m.push().move(...at2).turnY(-look).turnZ(-1.18);
      const more = { sway, phase, open: 1, thin: 0.6 };
      for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 13; k++) {
        const w = (k + ring * 0.5) / 13 * PI7 * 2, d = unit2([cos9(w), 0.12 + ring * 0.22, sin9(w)]);
        m.color("flowerA", ring ? "white" : "flowerA").leaf(cos9(w) * R * 0.42, 0.012 * ring, sin9(w) * R * 0.42, d, [-sin9(w), 0, cos9(w)], R * (0.78 - ring * 0.12), R * 0.3, { fold: 0.12, droop: 0.1, blunt: 0.45, shine: unit2([d[0] * 0.3, 0.95, d[2] * 0.3]), t0: 0.05, t1: ring ? 0.3 : 0.4, more });
      }
      m.color("trunk", "wood").lathe([[R * 0.54, 0], [R * 0.52, 0.035], [R * 0.34, 0.062], [0, 0.05]], 14, { tone: (y, q, w) => clamp(0.35 + 0.35 * sin9(w * 7 + q * 60) * sin9(q * 70)), more: { ...more, thin: 0 } });
      m.color("leafDeep", "leaf").lathe([[0, -0.07], [R * 0.3, -0.05], [R * 0.56, 0]], 9, { tone: () => 0.5, more: { ...more, open: 0.6 } }).pop();
    }
  },
  // A fountain of long blades with silver plumes.
  plume(m, r, rich) {
    const n = round4(30 * max12(0.7, rich)), top = 2.4;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + r.bell() * 0.3, k = i / n;
      blade(m, [cos9(a) * 0.05, -0.04, sin9(a) * 0.05], a, { length: lerp(0.95, 0.6, k) * r.range(0.85, 1.15), width: 0.05, rise: lerp(1, 1.9, k), fall: lerp(1.15, 0.85, k), colors: k < 0.4 ? ["leafDeep", "leaf"] : ["leaf", "leafLight"], rows: 5, fold: 0.3, phase: r(), sway: [0.05, 0.55], shape: (u) => 1 - 0.85 * pow4(u, 2.4) });
    }
    const plumes = 7;
    for (let i = 0; i < plumes; i++) {
      const a = i * 2.4 + 0.6, out = r.range(0.12, 0.42), H = r.range(1.3, 2.05), x = cos9(a), z = sin9(a), path = curve([x * 0.04, 0, z * 0.04], [x * 0.06, H * 0.5, z * 0.06], [x * out * 0.6, H * 0.8, z * out * 0.6], [x * out * 1.3, H, z * out * 1.3], 10), phase = r();
      m.color("stem", "leafLight").tube(path, (t) => lerp(0.015, 6e-3, t), 4, { tone: (t) => 0.8 - 0.6 * t, more: (t, p2) => ({ sway: 0.85 * pow4(clamp(p2[1] / top), 1.6), phase, open: 0.7 + 0.3 * t }) });
      const p = path[6], q = path[8];
      for (let k = 0; k < 3; k++) blade(m, k < 2 ? p : q, a + [0, 1.6, -0.8][k], { length: [0.36, 0.3, 0.28][k], width: [0.2, 0.18, 0.15][k], rise: 1.75, fall: [0.95, 0.5, 0.8][k], colors: ["stem", "white"], art: "frond", rows: 5, fold: 0.12, phase, sway: [0.85 * pow4(clamp(p[1] / top), 1.6), 0.95], tone: [0.2, 1], open: [0.85, 1], thin: 0.85 });
    }
  }
};

// src/core/plants-ground.js
var { sin: sin10, cos: cos10, PI: PI8, max: max13, min: min13, pow: pow5, sqrt: sqrt8, abs: abs10, floor: floor6 } = Math;
function shoot(m, x, z, a, long, wide2, lean, { colors, t0 = 0.05, t1 = 0.8, sway = 0.6, phase = 0, fall = 0.2, y = -0.02, thin = 0.6 }) {
  const c = cos10(a), s = sin10(a), rows = 2;
  m.color(...colors);
  let before = null;
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, k = j === rows ? 0 : j ? 0.85 : 0.6, o = lean * long * pow5(u, 1.5), h = y + long * u * (1 - fall * u * lean), more = { open: 0.5 + 0.5 * u, sway: sway * u * u, thin, phase }, T = lerp(t0, t1, u);
    if (j === rows) {
      const tip = m.dot(x + c * o, h, z + s * o, c * 0.3, 0.92, s * 0.3, T, more);
      m.tri(before[0], before[1], tip);
      break;
    }
    const now = [m.dot(x + c * o - s * wide2 * k, h, z + s * o + c * wide2 * k, c * 0.2 - s * 0.4, 0.85, s * 0.2 + c * 0.4, T, more), m.dot(x + c * o + s * wide2 * k, h, z + s * o - c * wide2 * k, c * 0.2 + s * 0.4, 0.85, s * 0.2 - c * 0.4, T + 0.08, more)];
    if (before) m.quad(before[0], before[1], now[1], now[0]);
    before = now;
  }
}
function dome(m, R, H, sides3, rows, { colors, tone, bump = () => 0, sway = 0, y = -0.02, long = 1, open = [0.35, 1] }) {
  m.color(...colors);
  let before = null;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows, a0 = v * PI8 * 0.5, now = [];
    if (j === rows) {
      const top = m.dot(0, y + H * (1 + bump(0, 1)), 0, 0, 1, 0, tone(0, 1), { open: open[1], sway });
      for (let i = 0; i < sides3; i++) m.tri(before[i], top, before[(i + 1) % sides3]);
      break;
    }
    for (let i = 0; i < sides3; i++) {
      const a = i / sides3 * PI8 * 2, k = 1 + bump(a, v), c = cos10(a), s = sin10(a), r = cos10(a0) * R * k, h = sin10(a0) * H * k;
      now.push(m.dot(c * r * long, y + h, s * r, c * cos10(a0) / long, sin10(a0) * (R / H) + 0.05, s * cos10(a0), tone(a, v), { open: lerp(open[0], open[1], v), sway: sway * v }));
    }
    if (before) for (let i = 0; i < sides3; i++) {
      const e = (i + 1) % sides3;
      m.quad(before[i], now[i], now[e], before[e]);
    }
    before = now;
  }
}
var flowers = [["flowerA", "white"], ["flowerB", "white"], ["flowerC", "white"], ["bloom", "bloomLight"], ["white", "flowerA"]];
var groundMakers = {
  /** Three tulips in a row. The number says which color: 0 to 4, then the same again in another shape. */
  rowflower(m, r, rich, variant) {
    const colors = flowers[variant % 5], lily = variant > 4;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.145 + r.range(-0.03, 0.03), z = r.range(-0.045, 0.045), H = r.range(0.17, 0.25), a = r() * 6.28, lx = cos10(a) * 0.016, lz = sin10(a) * 0.016, L = r.range(0.085, 0.105), wide2 = r.range(0.05, 0.6), phase = r(), more = { sway: 0.35, phase, thin: 0.6, open: 0.95 };
      m.color("leafDeep", "leaf").tube([[x, -0.03, z], [x + lx, H, z + lz]], () => 7e-3, 3, { cap: false, tone: (t) => t * 0.8, more: (t) => ({ sway: 0.35 * t, phase, open: 0.4 + 0.5 * t }) });
      m.color(...colors);
      cup(m, x + lx, H - 4e-3, z + lz, [lx * 5, 1, lz * 5], a, L, { open: wide2, flare: lily ? 0.75 : 0.12, tip: lily ? 1 : 0.35, tall: lily ? 1.26 : 1.06, count: rich > 0.8 ? 6 : rich > 0.6 ? 5 : 3, rows: rich > 0.8 ? 3 : 2, more, tones: [0.02, 0.42] });
      for (const o of rich > 0.6 ? [0, 2.6] : [0]) shoot(m, x, z, a + o + r.range(-0.4, 0.4), H * r.range(0.75, 1), 0.017, 0.5, { colors: ["leaf", "leafLight"], phase, sway: 0.3 });
    }
  },
  /** A piece of a tea hedge, 0.8 meters long. */
  teabush(m, r, rich) {
    const masses = [-0.3, -0.1, 0.1, 0.3].map((x) => [x, 0.1 + r.range(-0.012, 0.012), r.range(-0.014, 0.014), 0.19, r.range(0.205, 0.225), r.range(0.195, 0.215)]), crown2 = crownOf(masses, 0.14, -0.04);
    dress(m, crown2, [0, 0.1, 0], r, { sprays: 62 * rich, size: 0.235, narrow: 0.92, flow: 0, out: 0.5, lift: 0.1, top: 0.34, low: 0.04, sway: 0.04, core: 0.9, coreLevel: 1, bend: 0.08, deepBelow: -0.2, colors: ["leaf", "leafLight", "leafDeep"] });
    for (let i = 0; i < 16; i++) {
      const x = (i / 15 - 0.5) * 0.84 + r.range(-0.03, 0.03), z = r.range(-0.13, 0.13), e = crown2.edge([x * 0.8, 0.1, 0], unit2([x * 0.1, 1, z * 5])), w = r() * 6.28, d = unit2([cos10(w) * 0.5, 1, sin10(w) * 0.5]);
      m.color("leafLight", "grassLight").leaf(e[0], e[1] - 0.02, e[2], d, unit2(cross(d, [cos10(w + 1.4), 0.1, sin10(w + 1.4)])), r.range(0.07, 0.1), 0.036, { fold: 0.12, droop: 0.12, shine: [0, 1, 0], t0: 0.2, t1: 0.95, more: { open: 1, sway: 0.1, thin: 0.6, phase: r() } });
    }
  },
  /** Rice: 0 and 1 young, 2 and 3 tall, 4 and 5 ripe. */
  rice(m, r, rich, variant) {
    const stage = floor6(variant / 2), count = stage ? 9 : 6, H = [0.17, 0.31, 0.33][stage], colors = stage === 2 ? ["grassLight", "sand"] : ["leaf", "grassLight"];
    for (let i = 0; i < count; i++) {
      const a = i / count * 6.28 + r.range(-0.4, 0.4), d = 0.02 + r() * 0.025;
      shoot(m, cos10(a) * d, sin10(a) * d, a, H * r.range(0.8, 1.15), 9e-3, stage ? 0.62 : 0.4, { colors, phase: r(), sway: 0.6, fall: 0.5, y: -0.03 });
    }
    if (stage === 2) for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, L = 0.17, c = cos10(a), s = sin10(a), x = c * 0.09, z = s * 0.09, phase = r();
      m.color("sand", "flowerA");
      for (let k = 0; k < 4; k++) {
        const u = k / 4;
        m.leaf(x + c * L * u * 0.7, H * (1.02 - 0.5 * u * u), z + s * L * u * 0.7, unit2([c, -0.4 - u, s]), [-s, 0, c], 0.055, 0.026, { shine: [0, 1, 0], t0: 0.2, t1: 0.7, more: { sway: 0.6, phase, thin: 0.4 } });
      }
    }
  },
  wheat(m, r, rich) {
    for (let i = 0; i < 8; i++) {
      const x = (i / 7 - 0.5) * 0.32 + r.range(-0.03, 0.03), z = r.range(-0.07, 0.07), H = r.range(0.3, 0.4), a = r() * 6.28, lean = r.range(0.02, 0.07), phase = r(), X = x + cos10(a) * lean, Z = z + sin10(a) * lean, more = { sway: 0.75, phase, thin: 0.35 };
      m.color("grassLight", "sand").tube([[x, -0.03, z], [X, H, Z]], () => 7e-3, 3, { cap: false, tone: (t) => 0.45 + 0.5 * t, more: (t) => ({ sway: 0.75 * t * t, phase, open: 0.35 + 0.6 * t }) });
      const dir = unit2([cos10(a) * 0.34, 1, sin10(a) * 0.34]), side = unit2(cross(dir, [sin10(a), 0, -cos10(a)])), other = unit2(cross(dir, side)), L = r.range(0.15, 0.19), shine = unit2([cos10(a) * 0.4, 0.85, sin10(a) * 0.4]);
      m.color("grassLight", "sand");
      for (const w of [side, other]) m.card(X, H - 0.02, Z, dir, w, L, 0.062, { art: "raceme", shine, bend: 0.1, t0: 0.35, t1: 0.95, rows: 1, more: { ...more, open: 0.95 } });
      if (rich > 0.6) for (const o of [-0.5, 0, 0.5]) {
        const x0 = X + dir[0] * L * 0.55, y0 = H + L * 0.5, z0 = Z + dir[2] * L * 0.55, w = unit2([dir[0] + side[0] * o * 0.5, 1, dir[2] + side[2] * o * 0.5]);
        m.tri(m.dot(x0 - other[0] * 22e-4, y0, z0 - other[2] * 22e-4, ...shine, 0.6, more), m.dot(x0 + other[0] * 22e-4, y0, z0 + other[2] * 22e-4, ...shine, 0.6, more), m.dot(x0 + w[0] * L * 0.75, y0 + w[1] * L * 0.75, z0 + w[2] * L * 0.75, ...shine, 1, more));
      }
      if (i % 2 === 0) shoot(m, x, z, r() * 6.28, H * 0.75, 0.014, 0.7, { colors: ["grassAlt", "grassLight"], phase, sway: 0.5 });
    }
  },
  cabbage(m, r, rich) {
    const turn = r() * 6.28, fine = rich > 0.8, rows = fine ? 4 : 3, cols = fine ? 4 : 2;
    const leaf = (a, long, wide2, rise, curl, y, tones, open) => {
      const c = cos10(a), s = sin10(a), wave = r() * 6, more = { sway: 0.05, thin: 0.4 }, at2 = (u, w) => {
        const e = rise + curl * u, half = wide2 * pow5(sin10(PI8 * pow5(0.1 + 0.8 * u, 0.85)), 0.7), out = long * (rise < 1 ? sin10(min13(1.5, u * 1.25)) * 0.86 : 0.55 * sin10(PI8 * min13(1, u * 0.92))), h = y + long * (rise < 1 ? 0.62 * e * u : 1.05 * u * (1 - 0.18 * u)) + 0.42 * w * w * half * (rise < 1 ? 1 : 0.2) + 0.013 * sin10(w * 7 + u * 9 + wave) * u * abs10(w), b = w * half / (0.045 + out), k = rise < 1 ? 1 : 1 - 0.1 * w * w;
        return [cos10(a + b) * (out * k + 0.012), h, sin10(a + b) * (out * k + 0.012)];
      };
      const dot2 = (u, w) => {
        const p = at2(u, w), g = [0, 1, 2].map((e) => at2(min13(1, u + 0.05), w)[e] - at2(max13(0, u - 0.05), w)[e]), q = [0, 1, 2].map((e) => at2(u, min13(1, w + 0.1))[e] - at2(u, max13(-1, w - 0.1))[e]);
        let n = unit2(cross(q, g));
        if (n[1] * 0.8 + (c * n[0] + s * n[2]) * (rise < 1 ? -0.2 : 1) < 0) n = n.map((v) => -v);
        const rib = max13(0, 1 - abs10(w) * 5) * (1 - 0.6 * u);
        return m.dot(...p, ...unit2([n[0] * 0.8, n[1] * 0.8 + 0.35, n[2] * 0.8]), clamp(lerp(tones[0], tones[1], u) + 0.55 * rib + 0.22 * abs10(w) * u), { ...more, open: open * (0.55 + 0.45 * u) });
      };
      let before = null;
      for (let j = 0; j <= rows; j++) {
        const now = Array.from({ length: cols + 1 }, (_, i) => dot2(j / rows, i / cols * 2 - 1));
        if (before) for (let i = 0; i < cols; i++) m.quad(before[i], before[i + 1], now[i + 1], now[i]);
        before = now;
      }
    };
    m.color("leaf", "leafLight");
    for (let i = 0; i < 6; i++) leaf(turn + i / 6 * PI8 * 2, 0.165 * r.range(0.92, 1.08), 0.088, 0.22, 0.3, 0, [0.12, 0.5], 0.7);
    for (let i = 0; i < 5; i++) leaf(turn + 0.5 + i / 5 * PI8 * 2, 0.13 * r.range(0.94, 1.06), 0.078, 0.62, 0.55, 0.012, [0.3, 0.72], 0.85);
    m.color("leafLight", "grassLight");
    for (let i = 0; i < 4; i++) leaf(turn + 1 + i / 4 * PI8 * 2, 0.108 * r.range(0.96, 1.05), 0.082, 1, 0, 0.018, [0.2, 0.75], 1);
    dome(m, 0.052, 0.112, fine ? 9 : 6, 3, { colors: ["leafLight", "grassLight"], tone: (a, v) => 0.35 + 0.5 * v + 0.14 * sin10(a * 2 + turn + v * 3), bump: (a, v) => 0.05 * sin10(a * 2 + v * 4 + turn), y: 0.01 });
  },
  lavender(m, r) {
    for (let i = 0; i < 7; i++) shoot(m, r.range(-0.05, 0.05), r.range(-0.04, 0.04), r() * 6.28, r.range(0.13, 0.19), 9e-3, 0.75, { colors: ["leaf", "leafLight"], phase: r(), sway: 0.35 });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.28 + r.range(-0.3, 0.3), out = i < 2 ? 0.02 : 0.1, H = r.range(0.24, 0.32), x = cos10(a) * out * 0.3, z = sin10(a) * out * 0.3, X = cos10(a) * out, Z = sin10(a) * out, phase = r(), more = { sway: 0.55, phase, thin: 0.4 };
      m.color("leaf", "leafLight").tube([[x, 0, z], [X, H * 0.72, Z]], () => 4e-3, 3, { cap: false, tone: (t) => t, more: (t) => ({ sway: 0.55 * t * t, phase }) });
      const dir = unit2([X - x, H * 0.9, Z - z]), side = unit2(cross(dir, [sin10(a), 0.1, cos10(a)])), other = unit2(cross(dir, side)), L = r.range(0.105, 0.14);
      m.color("bloom", "bloomLight");
      for (const w of [side, other]) m.card(X, H * 0.66, Z, dir, w, L, 0.056, { art: "raceme", shine: unit2([cos10(a) * 0.5, 0.8, sin10(a) * 0.5]), bend: 0.05, t0: 0.05, t1: 0.95, rows: 1, more: { ...more, open: 0.95 } });
    }
  },
  /** A cushion of heather with its small spikes. */
  heather(m, r, rich, variant) {
    const R = r.range(0.13, 0.19), H = R * r.range(0.55, 0.78), p = r() * 6, colors = [["bloom", "bloomLight"], ["bloomDeep", "bloom"], ["bloomLight", "white"], ["bloom", "white"]][variant % 4], bump = (a, v) => 0.09 * sin10(a * 3 + p) + 0.05 * sin10(a * 5 + v * 6);
    dome(m, R * 0.94, H * 0.94, 9, 3, { colors: ["leafDeep", "leaf"], bump, tone: (a, v) => 0.1 + 0.6 * v, open: [0.3, 0.7] });
    const count = rich > 0.8 ? 34 : rich > 0.6 ? 26 : 20;
    for (let i = 0; i < count; i++) {
      const v = 1 - pow5((i + 0.5) / count, 0.8), a = i * 2.39996 + r.range(-0.2, 0.2), e = max13(0.06, v) * PI8 * 0.5, k = 1 + bump(a, v), x = cos10(a) * cos10(e) * R * k, y = sin10(e) * H * k - 0.045, z = sin10(a) * cos10(e) * R * k, n = unit2([cos10(a) * cos10(e) * 0.75 + r.range(-0.14, 0.14), 0.9, sin10(a) * cos10(e) * 0.75 + r.range(-0.14, 0.14)]), L = r.range(0.115, 0.165), side = unit2(cross(n, [cos10(a + 1.1), 0.1, sin10(a + 1.1)])), phase = r(), shine = unit2([n[0] * 0.75, 0.75, n[2] * 0.75]), more = { sway: 0.2, phase, thin: 0.5, open: 0.62 + 0.38 * v };
      m.color("leaf", "leafLight").card(x * 0.96, y - 0.01, z * 0.96, n, side, L * 0.62, 0.062, { art: "needle", shine, bend: 0.03, t0: 0.1, t1: 0.7, rows: 1, more: { ...more, open: 0.5 + 0.3 * v } });
      for (const w of i % 2 || rich < 0.6 ? [side] : [side, unit2(cross(n, side))]) m.color(...colors).card(x, y + L * 0.16, z, n, w, L, 0.058, { art: "raceme", shine, bend: 0.06, rows: 1, t0: 0.05, t1: 0.75 + 0.25 * r(), more });
    }
  },
  /** Three leaves that curled up as they dried. */
  fallen(m, r) {
    const colors = [["bloomDeep", "bloom"], ["bloom", "bloomLight"], ["leaf", "leafLight"], ["bloomLight", "flowerA"]];
    for (let i = 0; i < 3; i++) {
      const w = i * 2.1 + r() * 1.2, d = i ? r.range(0.07, 0.15) : 0.02, a = r() * 6.28, c = cos10(a), s = sin10(a), L = r.range(0.085, 0.125), W = L * r.range(0.46, 0.62), curl = r.range(0.18, 0.4), roll = r.range(0.1, 0.35), phase = r(), rows = 4, x0 = cos10(w) * d, z0 = sin10(w) * d;
      let before = null;
      m.color(...colors[r.int(4)]);
      for (let j = 0; j <= rows; j++) {
        const u = j / rows - 0.5, k = pow5(cos10(u * PI8 * 0.96), 0.75) * W * 0.5, y = 0.012 + curl * L * u * u * 4 * 0.5, x = x0 + c * L * u, z = z0 + s * L * u, more = { open: 0.9, sway: 0.03, thin: 0.55, phase }, T = 0.35 + 0.5 * (u + 0.5), q = u * curl * 2.4;
        const at2 = (e) => m.dot(x - s * k * e, y + abs10(e) * k * roll * 2, z + c * k * e, -c * q + s * e * roll * 1.6, 1, -s * q - c * e * roll * 1.6, clamp(T + (e ? 0.1 : -0.2)), more), now = [at2(-1), at2(0), at2(1)];
        if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
        before = now;
      }
    }
  },
  /** Four petals. */
  petal(m, r) {
    for (let i = 0; i < 4; i++) {
      const w = i * 1.6 + r(), d = r.range(0.03, 0.16), a = r() * 6.28, c = cos10(a), s = sin10(a), L = r.range(0.035, 0.05), lift = r.range(0.2, 0.55);
      m.color("bloom", i % 2 ? "bloomLight" : "white").leaf(cos10(w) * d, 6e-3, sin10(w) * d, unit2([c, lift, s]), [-s, 0, c], L, L * 0.8, { fold: 0.25, droop: 0.3, blunt: 0.6, shine: unit2([c * 0.2, 1, s * 0.2]), t0: 0.25, t1: 0.95, more: { open: 1, sway: 0.04, thin: 0.7, phase: r() } });
    }
  },
  /** Cubes of salt that grew into each other. */
  saltstone(m, r) {
    m.color("snow", "white").plain = true;
    for (let i = 0; i < 4; i++) {
      const w = i * 1.9 + r(), d = i ? r.range(0.035, 0.075) : 0, e = i ? r.range(0.025, 0.05) : r.range(0.055, 0.085);
      m.push().move(cos10(w) * d, e * 0.28, sin10(w) * d).turnY(r() * 1.5).turnX(r.range(-0.35, 0.35)).turnZ(r.range(-0.35, 0.35)).color(i % 2 ? "snow" : "crystalLight", "white").box(e, e, e, e * 0.1, { tone: (y, n) => clamp(0.45 + 0.5 * n[1]) }).pop();
    }
    m.plain = false;
  },
  /** A cushion of moss with a few stalks. From number 4 on: the pale kind that grows on stone. */
  moss(m, r, rich, variant) {
    const R = r.range(0.09, 0.15), p = r() * 6;
    const fine = rich > 0.8;
    m.plain = "fur";
    dome(m, R, R * 0.6, fine ? 13 : 9, fine ? 4 : 3, { colors: variant > 3 ? ["leafLight", "white"] : ["grassDeep", "grassLight"], bump: (a, v) => 0.08 * sin10(a * 3 + p) + 0.04 * sin10(a * 7 + v * 5), tone: (a, v) => 0.25 + 0.6 * v });
    m.plain = false;
    for (let i = 0; i < (fine ? 5 : 3); i++) {
      const a = r() * 6.28, d = R * 0.6 * sqrt8(r()), x = cos10(a) * d, z = sin10(a) * d, H = R * 0.55 + r.range(0.03, 0.06), phase = r();
      m.color("bloomDeep", "bloom").tube([[x, R * 0.3, z], [x + 8e-3, H, z]], () => 35e-4, 3, { cap: false, more: { sway: 0.2, phase } });
      m.push().move(x + 8e-3, H, z).color("flowerA", "bloomLight").lathe([[0, -9e-3], [88e-4, -1e-3], [64e-4, 0.013], [0, 0.02]], fine ? 6 : 4, { more: { sway: 0.2, phase } }).pop();
    }
  },
  /** Small crystals that lean away from each other. */
  shard(m, r) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const a = i / count * 6.28 + r.range(-0.4, 0.4), lean = i ? r.range(0.3, 0.75) : r.range(0, 0.12), H = i ? r.range(0.07, 0.17) : r.range(0.16, 0.27), R = H * r.range(0.13, 0.19), d = i ? r.range(0.02, 0.06) : 0;
      m.push().move(cos10(a) * d, -0.03, sin10(a) * d).turnY(-a).turnZ(-lean).color("crystal", "crystalLight");
      const sides3 = 5, off = r() * 6, tip = R * 0.35, ring = (y, k) => Array.from({ length: sides3 }, (_, e) => {
        const w = off + e / sides3 * PI8 * 2;
        return [cos10(w) * R * k, y, sin10(w) * R * k];
      }), low = ring(0, 0.8), high = ring(H * 0.72, 1), top = [tip * cos10(off), H, tip * sin10(off)];
      for (let e = 0; e < sides3; e++) {
        const f = (e + 1) % sides3, w = off + (e + 0.5) / sides3 * PI8 * 2, n = [cos10(w), 0.05, sin10(w)], up = unit2([cos10(w), 0.85, sin10(w)]), t = 0.25 + 0.4 * ((e * 0.618 + i * 0.37) % 1), more = (y) => ({ open: 0.45 + 0.55 * y, thin: 0.5 });
        m.quad(m.dot(...low[e], ...n, t * 0.6, more(0)), m.dot(...high[e], ...n, t + 0.1, more(0.7)), m.dot(...high[f], ...n, t + 0.1, more(0.7)), m.dot(...low[f], ...n, t * 0.6, more(0)));
        m.tri(m.dot(...high[e], ...up, t + 0.25, more(0.8)), m.dot(...top, ...up, min13(1, t + 0.45), more(1)), m.dot(...high[f], ...up, t + 0.25, more(0.8)));
      }
      m.pop();
    }
  }
};

// src/core/plants-rare.js
var { sin: sin11, cos: cos11, PI: PI9, max: max14, min: min14, pow: pow6, sqrt: sqrt9, abs: abs11, floor: floor7, round: round5, hypot: hypot12 } = Math;
var TAU2 = PI9 * 2;
var mixed2 = [["bloom", "bloomLight"], ["flowerA", "white"], ["flowerB", "white"], ["flowerC", "bloomLight"]];
function broad(m, from, dir, side, length2, width, { colors, rows = 6, fold = 0.16, fall = 0.25, wave = 0.05, phase = 0, sway = [0.2, 0.5], shape = (u) => pow6(sin11(PI9 * clamp(u * 0.93 + 0.05)), 0.62), t0 = 0.2, t1 = 0.85, thin = 0.6, face = null, art: art2 = null }) {
  let before = null;
  const n = unit2(cross(side, dir)), up = face ? n[0] * face[0] + n[1] * face[1] + n[2] * face[2] < 0 ? n.map((v) => -v) : n : n[1] < 0 ? n.map((v) => -v) : n;
  m.color(...colors);
  for (let j = 0; j <= rows; j++) {
    const u = j / rows, w = width * 0.5 * (art2 ? 1 : max14(0.05, shape(u))), hang = fall * length2 * u * u, more = { open: lerp(0.5, 1, u), sway: lerp(sway[0], sway[1], u * u), thin, phase }, T = lerp(t0, t1, u);
    const at2 = (s) => {
      const e = wave * width * sin11(u * 17 + s * 2 + phase * 6) * abs11(s);
      return [0, 1, 2].map((k) => from[k] + dir[k] * length2 * u + side[k] * w * s + up[k] * (abs11(s) * w * fold * 2 + e) - (k === 1 ? hang : 0));
    };
    const now = [-1, 0, 1].map((s) => m.dot(...at2(s), up[0] * 0.85 - side[0] * s * 0.3, up[1] * 0.85 - side[1] * s * 0.3 + 0.25, up[2] * 0.85 - side[2] * s * 0.3, clamp(T + (art2 ? 0 : s ? 0.06 : -0.14)), art2 ? { ...more, art: [s * 0.5 + 0.5, u, art2] } : more));
    if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
    before = now;
  }
}
var orb = (m, p, R, { sides: sides3 = 6, long = 1, more, tone = (v) => 0.25 + 0.65 * v } = {}) => m.push().move(...p).lathe([[0, -R * long], [R * 0.82, -R * 0.5 * long], [R, R * 0.12 * long], [R * 0.6, R * 0.8 * long], [0, R * 0.86 * long]], sides3, { tone: (y) => clamp(tone(0.5 + y / (2 * R * long))), more }).pop();
var rareMakers = {
  // Two stems wound around each other, a low wide roof of leaves, and long clusters of flowers that hang from it like rain.
  wisteria(m, r, rich) {
    const top = 2.35, turn = r() * TAU2, H = 1.12, way = r() < 0.5 ? 1 : -1;
    for (let k = 0; k < 2; k++) m.color("trunk", "trunkLight").tube(Array.from({ length: 12 }, (_, i) => {
      const t = i / 11, a = turn + k * PI9 + way * t * 5.2, d = 0.075 * (1 + 0.9 * pow6(1 - t, 5));
      return [cos11(a) * d, -0.12 + (H + 0.12) * t, sin11(a) * d];
    }), (t) => lerp(0.082, 0.06, t) * (1 + 0.4 * pow6(1 - t, 8)), 7, { tone: (t, w) => clamp(0.35 + 0.35 * sin11(w * 3 + t * 8)), more: (t, p) => ({ open: 0.55 + 0.4 * t, sway: 0.3 * pow6(clamp(p[1] / top), 1.5) }) });
    const masses = [[0, 1.98, 0, 0.5, 0.26, 0.5]];
    for (let i = 0; i < 7; i++) {
      const a = turn + i / 7 * TAU2 + r.range(-0.22, 0.22), far3 = r.range(0.48, 0.86), y = lerp(1.98, 1.62, (far3 - 0.48) / 0.38) + r.range(-0.07, 0.07), tip = [cos11(a) * far3, y, sin11(a) * far3];
      m.color("trunk", "trunkLight").tube(curve([0, H - 0.08, 0], [cos11(a) * 0.12, 1.55, sin11(a) * 0.12], [cos11(a) * far3 * 0.6, y + 0.1, sin11(a) * far3 * 0.6], tip, 6), (t) => lerp(0.055, 0.02, t), 5, { more: (t, p) => ({ open: 0.8, sway: 0.5 * pow6(p[1] / top, 1.5) }) });
      masses.push([tip[0], y + 0.06, tip[2], r.range(0.25, 0.36), r.range(0.15, 0.21), r.range(0.25, 0.36)]);
    }
    const crown2 = crownOf(masses, 0.12, 1.3), center = [0, 1.84, 0];
    dress(m, crown2, center, r, { sprays: 96 * rich, size: 0.31, stray: 1.2, out: 0.5, top, low: 1.5, core: 0.76, bend: 0.12, deepBelow: -0.6, colors: ["leaf", "leafLight", "leafDeep"] });
    const many2 = round5(104 * rich), colors = [["bloom", "bloomLight"], ["bloomDeep", "bloomLight"], ["bloomLight", "white"]][r.int(3)];
    for (let i = 0; i < many2; i++) {
      const v = (i + 0.5) / many2, h = lerp(0.8, -0.72, v), k = sqrt9(max14(0, 1 - h * h)), a = i * 2.39996 + turn, c = cos11(a), s = sin11(a), e = crown2.edge(center, [c * k, h, s * k]), under2 = smooth(0.2, -0.5, h), L = r.range(0.3, 0.44) + under2 * r.range(0.08, 0.42), push = lerp(0.07, 0.02, under2), out = unit2([c * lerp(0.42, 0.06, under2), -1, s * lerp(0.42, 0.06, under2)]), b = r() * TAU2, phase = r(), pale = r.range(-0.12, 0.12);
      m.color(...colors);
      for (const q of under2 > 0.5 ? [0, PI9 / 2] : [0]) {
        const side = under2 > 0.5 ? unit2(cross(out, [cos11(b + q), 0, sin11(b + q)])) : unit2([-s, 0, c]), n = unit2([c * 0.7 + (under2 > 0.5 ? cos11(b + q) * 0.3 : 0), 0.5, s * 0.7 + (under2 > 0.5 ? sin11(b + q) * 0.3 : 0)]);
        m.card(e[0] + c * push, e[1] + 0.05, e[2] + s * push, out, side, L, L * lerp(0.42, 0.33, under2), { art: "raceme", shine: n, bend: 0, rows: 2, mirror: r() < 0.5, t0: clamp(0.86 + pale), t1: clamp(0.3 + pale), more: { open: lerp(1, 0.7, under2), sway: 0.5, thin: 0.75, phase } });
      }
    }
  },
  // An umbrella turned inside out: limbs that fork and fork again and carry one flat, spiky roof.
  dragontree(m, r, rich) {
    const top = 2.75, turn = r() * TAU2, H = r.range(0.95, 1.15), foot = [r.range(-0.05, 0.05), H, r.range(-0.05, 0.05)];
    m.color("trunk", "trunkLight").tube(curve([0, -0.14, 0], [0.03, H * 0.35, 0], [foot[0], H * 0.7, foot[2]], foot, 8), (t) => lerp(0.2, 0.17, t) * (1 + 0.55 * pow6(1 - t, 7) + 0.12 * pow6(t, 6)), 10, { wave: (w, t) => 1 + 0.05 * sin11(w * 5 + t * 3), tone: (t, w) => clamp(0.4 + 0.25 * sin11(w * 5 + t * 3) + 0.25 * smooth(0.8, 1, abs11(cos11(t * 21)))), more: (t) => ({ open: 0.5 + 0.4 * t, sway: 0.08 * t }) });
    const limb3 = (a, b, w0, w1) => m.color("trunk", "trunkLight").tube(curve(a, [lerp(a[0], b[0], 0.2), lerp(a[1], b[1], 0.5), lerp(a[2], b[2], 0.2)], [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75), lerp(a[2], b[2], 0.75)], b, 3), (t) => lerp(w0, w1, t), 6, { tone: (t, w) => clamp(0.45 + 0.3 * cos11(w)), more: (t, p) => ({ open: 0.75, sway: 0.25 * pow6(p[1] / top, 2) }) });
    for (let i = 0; i < 6; i++) {
      const a = turn + i / 6 * TAU2 + r.range(-0.12, 0.12), d1 = r.range(0.26, 0.34), one = [cos11(a) * d1, H + r.range(0.42, 0.52), sin11(a) * d1];
      limb3([foot[0] + cos11(a) * 0.05, H - 0.07, foot[2] + sin11(a) * 0.05], one, 0.1, 0.075);
      for (let k = 0; k < 2; k++) {
        const b = a + (k - 0.5) * 0.56, d2 = r.range(0.52, 0.64), two = [cos11(b) * d2, H + r.range(0.82, 0.92), sin11(b) * d2];
        limb3(one, two, 0.066, 0.05);
        for (let q = 0; q < 2; q++) {
          const e = b + (q - 0.5) * 0.34, d3 = q ? r.range(0.84, 0.94) : r.range(0.62, 0.74);
          limb3(two, [cos11(e) * d3, H + r.range(1.1, 1.18), sin11(e) * d3], 0.044, 0.034);
        }
      }
    }
    const y = H + 1.2, crown2 = crownOf([[0, y + 0.1, 0, 0.86, 0.24, 0.86], ...Array.from({ length: 7 }, (_, i) => {
      const a = turn + i * 0.9;
      return [cos11(a) * 0.72, y + 0.02, sin11(a) * 0.72, 0.34, 0.16, 0.34];
    })], 0.16, y - 0.1);
    dress(m, crown2, [0, y, 0], r, { sprays: 208 * rich, size: 0.36, narrow: 0.9, art: "spear", flow: -1, stray: 0.6, out: 1.15, lift: 0.75, top: y + 0.4, low: y - 0.1, sway: 0.16, core: 0.9, bend: 0.02, deepBelow: -0.5, thin: 0.4 });
  },
  // As tall as it gets: a red, furrowed column, and high up one long, narrow crown of boughs that hang and turn up again at their ends.
  sequoia(m, r, rich) {
    const top = 5.15, lean = r.range(-0.1, 0.1), H = 5, seed2 = r() * 6, tiers2 = 17, low = 1.86, bow = (y) => lean * pow6(y / H, 2);
    m.color("trunk", "trunkLight").tube(curve([0, -0.18, 0], [0, H * 0.35, 0], [lean * 0.4, H * 0.7, 0], [lean, H, 0], 16), (t) => lerp(0.27, 0.03, pow6(t, 0.92)) * (1 + 0.75 * pow6(1 - t, 13)), 14, { wave: (w, t) => 1 + 0.075 * sin11(w * 7 + seed2 + sin11(t * 5)) + 0.13 * pow6(1 - t, 14) * sin11(w * 4 + seed2), tone: (t, w) => clamp(0.55 + 0.42 * sin11(w * 7 + seed2 + sin11(t * 5)) + 0.12 * sin11(t * 40 + w * 2)), more: (t, p) => ({ open: 0.7 + 0.3 * clamp(t * 4), sway: 0.3 * pow6(clamp(p[1] / top), 2) }) });
    m.push().move(lean * 0.45, 0, 0).color("leafDeep", "leaf").lathe([[0.05, low + 0.12], [0.24, low + 0.3], [0.33, low + 0.8], [0.25, low + 1.7], [0.14, low + 2.6], [0, H - 0.02]], 9, { tone: (y) => clamp((y - low) / 9), more: (y) => ({ open: 0.35, sway: 0.3 * pow6(y / top, 2) }) }).pop();
    for (let k = 0; k < tiers2; k++) {
      const t = k / (tiers2 - 1), y = lerp(low, H - 0.03, pow6(t, 0.94)), reach2 = lerp(0.74, 0.17, pow6(t, 1.15)) * (k === 0 ? 0.72 : k === 1 ? 0.9 : 1), count = max14(5, round5(lerp(11, 6, t) * (rich > 0.8 ? 1 : 0.8) * (k === 0 ? 0.6 : 1))), turn = k * 0.9 + r() * 0.5;
      for (let i = 0; i < count; i++) {
        const a = turn + i / count * TAU2 + r.range(-0.16, 0.16), c = cos11(a), s = sin11(a), len = reach2 * r.range(0.74, 1.14), wide2 = len * 0.3 + 0.075, phase = r(), drop = lerp(0.36, 0.1, t) * r.range(0.8, 1.2), pale = r.bell() * 0.08;
        let before = null;
        m.color("leafDeep", "leafLight");
        for (let j = 0; j <= 4; j++) {
          const u = j / 4, o = 0.03 + u * len, h = y + 0.1 * (1 - t) - drop * pow6(u, 1.25) + 0.13 * drop * 2 * pow6(u, 4), w = wide2 * (0.7 + 0.5 * sin11(PI9 * min14(1, u * 0.9 + 0.1))), n = unit2([c * 0.6, 0.8, s * 0.6]), T = clamp(0.06 + 0.24 * t + u * 0.52 + pale);
          const more = (across2) => ({ open: 0.38 + 0.62 * u, sway: 0.34 * pow6(h / top, 2) + 0.06 * u, thin: 0.35, phase, art: [across2, u, "needle"] }), x = bow(h);
          const now = [m.dot(x + c * o - s * w, h - w * 0.34, s * o + c * w, n[0] - s * 0.45, n[1], n[2] + c * 0.45, T, more(0)), m.dot(x + c * o, h + 0.014, s * o, n[0], n[1], n[2], clamp(T + 0.1), more(0.5)), m.dot(x + c * o + s * w, h - w * 0.34, s * o - c * w, n[0] + s * 0.45, n[1], n[2] - c * 0.45, T, more(1))];
          if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
          before = now;
        }
      }
    }
  },
  // Stands on its own roots, above the tide.
  mangrove(m, r, rich) {
    const top = 2.15, turn = r() * TAU2, n = 9, knee = 0.62;
    trunk(m, curve([0, knee - 0.12, 0], [0.03, 0.85, 0], [0.02, 1, 0.02], [0.02, 1.24, 0.02], 4), 0.085, 0.07, top, { flare: 0.1 });
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * TAU2 + r.range(-0.2, 0.2), d = r.range(0.4, 0.74), y0 = r.range(0.5, 0.86), c = cos11(a), s = sin11(a);
      m.color("trunk", "trunkLight").tube(curve([c * 0.03, y0, s * 0.03], [c * d * 0.55, y0 + 0.08, s * d * 0.55], [c * d * 0.98, y0 * 0.62, s * d * 0.98], [c * d * 1.04, -0.5, s * d * 1.04], 6), (t) => lerp(0.04, 0.026, t), 4, { tone: (t, w) => clamp(0.35 + 0.3 * cos11(w) + 0.2 * t), more: (t, p) => ({ open: 0.4 + 0.5 * clamp(p[1]), sway: 0 }) });
      if (i % 3 === 0) {
        const e = a + 0.5, d2 = d * 0.72;
        m.tube(curve([c * d * 0.6, y0 * 0.98, s * d * 0.6], [cos11(e) * d2, y0 * 0.95, sin11(e) * d2], [cos11(e) * d2 * 1.15, y0 * 0.5, sin11(e) * d2 * 1.15], [cos11(e) * d2 * 1.2, -0.5, sin11(e) * d2 * 1.2], 6), () => 0.024, 5, { more: { open: 0.6, sway: 0 } });
      }
    }
    const masses = [[0, 1.62, 0, 0.5, 0.33, 0.5]];
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 1.57 + 0.4, far3 = r.range(0.4, 0.52), y = r.range(1.42, 1.66), tip = [cos11(a) * far3, y, sin11(a) * far3];
      m.color("trunk", "trunkLight").tube(curve([0.02, 1.16, 0.02], [cos11(a) * 0.1, 1.3, sin11(a) * 0.1], [tip[0] * 0.7, y - 0.12, tip[2] * 0.7], tip, 4), (t) => lerp(0.05, 0.02, t), 5, { more: { open: 0.75, sway: 0.25 } });
      masses.push([tip[0], y + 0.05, tip[2], r.range(0.32, 0.4), r.range(0.22, 0.27), r.range(0.32, 0.4)]);
    }
    const crown2 = crownOf(masses, 0.2, 1.2);
    dress(m, crown2, [0, 1.56, 0], r, { sprays: 172 * rich, size: 0.36, flow: -1, stray: 0.9, out: 0.6, lift: 0.2, top, low: 1.2, core: 0.86, bend: 0.06, deepBelow: -0.55 });
    for (let i = 0; i < 9; i++) {
      const a = turn + i * 2.4, d = r.range(0.35, 0.72), e = crown2.edge([cos11(a) * d * 0.7, 1.55, sin11(a) * d * 0.7], unit2([cos11(a) * 0.4, -1, sin11(a) * 0.4])), L = r.range(0.16, 0.26);
      m.color("leafLight", "bloomDeep").tube([[e[0], e[1] + 0.02, e[2]], [e[0], e[1] - L * 0.5, e[2]], [e[0], e[1] - L, e[2]]], (t) => 0.016 * (0.7 + 0.6 * sin11(t * PI9)), 5, { tone: (t) => t * 0.8, more: { sway: 0.35, open: 0.8, phase: r() } });
    }
  },
  // A short trunk, a broad head, and fruit that shines out of it. Some has already dropped.
  apple(m, r, rich) {
    const top = 2.25, turn = r() * TAU2, base = [r.range(-0.06, 0.06), 0.62, r.range(-0.06, 0.06)], masses = [[base[0], 1.62, base[2], 0.52, 0.46, 0.52]];
    trunk(m, curve([0, -0.12, 0], [0.05, 0.2, 0.02], [base[0] * 0.5, 0.42, base[2]], base, 5), 0.12, 0.095, top, { flare: 0.8 });
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 1.57 + r.range(-0.25, 0.25), far3 = r.range(0.38, 0.52), y = r.range(1.28, 1.6), tip = [cos11(a) * far3, y, sin11(a) * far3];
      m.color("trunk", "trunkLight").tube(curve([base[0], base[1] - 0.05, base[2]], [cos11(a) * 0.14, 0.85, sin11(a) * 0.14], [tip[0] * 0.85, y - 0.26, tip[2] * 0.85], tip, 5), (t) => lerp(0.066, 0.025, t), 6, { more: (t, p) => ({ open: 0.75, sway: 0.4 * pow6(p[1] / top, 1.5) }) });
      masses.push([tip[0] * 1.05, y, tip[2] * 1.05, r.range(0.36, 0.44), r.range(0.3, 0.37), r.range(0.36, 0.44)]);
    }
    const crown2 = crownOf(masses, 0.22, 0.86), center = [base[0], 1.48, base[2]];
    dress(m, crown2, center, r, { sprays: 186 * rich, size: 0.42, stray: 0.9, out: 0.4, top, low: 0.9, core: 0.86, bend: 0.12 });
    m.color("flowerA", "bloomLight");
    for (let i = 0; i < 19; i++) {
      const a = i * 2.39996 + turn, y = lerp(-0.6, 0.55, (i + 0.5) / 19), k = sqrt9(1 - y * y), e = crown2.edge(center, [cos11(a) * k, y, sin11(a) * k]), R = r.range(0.052, 0.066);
      orb(m, [e[0] * 1.03 - center[0] * 0.03, e[1] - 0.02, e[2] * 1.03 - center[2] * 0.03], R, { long: 0.94, tone: (v) => 0.02 + 0.72 * v * v, more: { sway: 0.5 * (e[1] / top), open: 0.95 } });
    }
    for (let i = 0; i < 4; i++) {
      const a = turn + i * 1.9, d = r.range(0.4, 0.85);
      orb(m, [cos11(a) * d, 0.045, sin11(a) * d], 0.055, { long: 0.94, tone: (v) => 0.02 + 0.7 * v * v, more: { open: 0.7 } });
    }
  },
  // Shaggy arms with a burst of daggers at every end.
  yucca(m, r, rich) {
    const top = 2.5, count = rich > 0.8 ? 30 : 20;
    const burst = (at2, d, size) => {
      const side = unit2(cross(d, abs11(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), other = cross(d, side), sway = 0.22 * pow6(at2[1] / top, 1.5);
      for (let i = 0; i < count; i++) {
        const v = (i + 0.5) / count, k = lerp(-0.45, 1, pow6(v, 0.8)), a = i * 2.39996, q = sqrt9(max14(0, 1 - k * k)), n = [0, 1, 2].map((e) => d[e] * k + (side[e] * cos11(a) + other[e] * sin11(a)) * q), w = unit2(cross(n, d)), dry = v < 0.24;
        m.color(...dry ? ["trunk", "trunkLight"] : ["leaf", "leafLight"]).leaf(at2[0] + n[0] * 0.03, at2[1] + n[1] * 0.03, at2[2] + n[2] * 0.03, n, hypot12(...w) > 0.5 ? w : side, size * (dry ? 0.72 : r.range(0.9, 1.12)), size * 0.17, { fold: 0.3, droop: dry ? 0.16 : 0.02, shine: unit2([n[0], n[1] + 0.35, n[2]]), t0: dry ? 0.4 : 0.1, t1: dry ? 0.9 : 1, more: { sway, thin: 0.35, open: 0.6 + 0.4 * v } });
      }
    };
    fork(m, r, [0, -0.12, 0], unit2([r.range(-0.1, 0.1), 1, r.range(-0.1, 0.1)]), 0.92, 0.125, 2, { top, colors: ["trunk", "trunkLight"], spread: 0.72, rise: 0.42, bend: 0.16, sides: 8, split: 2, shorter: 0.62, sway: 0.18, tone: (level2, t) => clamp(0.45 + 0.4 * sin11(t * 26 + level2 * 3)), tip: (p, d) => burst(p, d, r.range(0.3, 0.36)) });
  },
  // A tall stem that bows under paper lamps. They glow when it gets dark.
  lampion(m, r) {
    const turn = r() * TAU2, stems = 3, top = 2.3;
    for (let q = 0; q < stems; q++) {
      const a = turn + q / stems * TAU2, H = [2.1, 1.7, 1.35][q], bow = r.range(0.42, 0.6), c = cos11(a), s = sin11(a), phase = r(), path = curve([c * 0.05, -0.1, s * 0.05], [c * 0.1, H * 0.55, s * 0.1], [c * bow * 0.35, H * 1.02, s * bow * 0.35], [c * bow, H * 0.94, s * bow], 14), swing = (y) => 0.5 * pow6(clamp(y / top), 1.5);
      m.color("leafDeep", "leafLight").tube(path, (t) => lerp(0.034, 0.012, t), 5, { tone: (t, w) => clamp(0.3 + 0.3 * cos11(w) + 0.3 * t), more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: swing(p[1]), phase }) });
      const n = [6, 5, 4][q];
      for (let i = 0; i < n; i++) {
        const u = lerp(0.36, 0.99, i / (n - 1)), p = path[round5(u * 14)], b = a + (i % 2 ? 1.25 : -1.25) + r.range(-0.3, 0.3), S = lerp(0.185, 0.11, i / (n - 1)), out = S * 0.62, X = p[0] + cos11(b) * out, Z = p[2] + sin11(b) * out, Y = p[1] - S * 0.42, sway = swing(p[1]) + 0.05, more = { sway, phase, glow: 0.5, thin: 0.85, open: 0.95 };
        m.color("leaf", "leafLight").tube([p, [lerp(p[0], X, 0.7), p[1] + S * 0.1, lerp(p[2], Z, 0.7)], [X, Y, Z]], () => 8e-3, 4, { cap: false, more: { sway, phase, open: 0.9 } });
        m.color("flowerA", "bloomLight").push().move(X, Y, Z).turnY(r() * 3).lathe([[0.012, 0.01], [S * 0.36, -S * 0.1], [S * 0.6, -S * 0.42], [S * 0.56, -S * 0.78], [S * 0.27, -S * 1.12], [0, -S * 1.34]], 10, { wave: (w) => 1 + 0.12 * cos11(w * 5), tone: (y, R, w) => clamp(0.35 + 0.35 * cos11(w * 5) + 0.25 * (-y / S)), more }).pop();
        const d = unit2([cos11(b + PI9) * 0.9, 0.12, sin11(b + PI9) * 0.9]), L = lerp(0.36, 0.2, u);
        broad(m, p, d, [-d[2], 0, d[0]], L, L * 0.8, { art: "paddle", colors: ["leaf", "leafLight"], rows: 4, fall: 0.42, wave: 0.06, phase, sway: [sway, sway + 0.12], shape: (v) => pow6(sin11(PI9 * clamp(v * 0.8 + 0.16)), 0.8) });
      }
      for (let i = 0; i < 2; i++) {
        const b = a + 2 + i * 1.7, d = unit2([cos11(b), 0.55, sin11(b)]);
        broad(m, [c * 0.06, 0.08 + i * 0.12, s * 0.06], d, [-d[2], 0, d[0]], 0.42, 0.28, { colors: ["leafDeep", "leafLight"], rows: 4, fall: 0.4, phase, sway: [0.03, 0.2] });
      }
    }
  },
  // Tall candles of small flowers over leaves like hands.
  lupin(m, r, rich) {
    const turn = r() * TAU2, spires = 5, pick = r.int(4);
    for (let q = 0; q < spires; q++) {
      const a = turn + q * 2.4, out = q ? r.range(0.14, 0.3) : 0.02, H = [1.95, 1.62, 1.42, 1.2, 1][q], x = cos11(a) * out, z = sin11(a) * out, phase = r(), lean = r.range(0.02, 0.09), top = [x * 1.3 + cos11(a) * lean, H, z * 1.3 + sin11(a) * lean], path = curve([x * 0.5, -0.1, z * 0.5], [x, H * 0.35, z], [x * 1.2, H * 0.7, z * 1.2], top, 10), sway = (y) => 0.55 * pow6(clamp(y / 2), 1.5), colors = mixed2[(pick + (q % 3 === 2 ? 1 : 0)) % 4], from = 0.36;
      m.color("leaf", "leafLight").tube(path, (t) => lerp(0.026, 0.01, t), 5, { tone: (t) => 0.2 + 0.6 * t, more: (t, p) => ({ open: 0.55 + 0.45 * t, sway: sway(p[1]), phase }) });
      const at2 = (u) => {
        const k = min14(9.999, u * 10), i = floor7(k), f = k - i;
        return [0, 1, 2].map((e) => lerp(path[i][e], path[i + 1][e], f));
      }, thick = (u) => lerp(0.105, 0.022, pow6(u, 1.15)) * (0.72 + 0.17 * H);
      m.color(...colors).tube(Array.from({ length: 6 }, (_, i) => at2(lerp(from, 0.99, i / 5))), (t) => thick(t) * 0.62, 6, { tone: () => 0.04, more: (t, p) => ({ sway: sway(p[1]), phase, open: 0.55 }) });
      const p0 = at2(from), p1 = at2(0.995), axis = unit2([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]), L = hypot12(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) * 1.06, R = thick(0);
      for (let i = 0; i < 7; i++) {
        const b = i / 7 * TAU2 + phase * 6, c = cos11(b), s = sin11(b), out2 = [c, 0, s], dir = unit2([axis[0] - c * R * 0.62 / L, axis[1], axis[2] - s * R * 0.62 / L]);
        m.color(...colors).card(p0[0] + c * R * 0.72, p0[1] - 0.05, p0[2] + s * R * 0.72, dir, [-s, 0, c], L * 1.05, R * 1.9, { art: "raceme", shine: unit2([c, 0.35, s]), bend: -0.02, rows: 3, mirror: i % 2 > 0, t0: 0.78, t1: 0.08, more: { sway: sway(p0[1] + L * 0.5), phase, thin: 0.6, open: 0.95 } });
      }
      for (let k = 0; k < (q < 3 ? 3 : 2); k++) {
        const b = a + k * 2.1 + r.range(-0.3, 0.3), L2 = r.range(0.24, 0.4), y = lerp(0.12, 0.5, k / 3) * (0.6 + 0.4 * H), p = [x + cos11(b) * L2 * 0.8, y + L2 * 0.35, z + sin11(b) * L2 * 0.8];
        m.color("leafDeep", "leaf").tube([[x * 0.8, y * 0.6, z * 0.8], [lerp(x, p[0], 0.6), y + L2 * 0.2, lerp(z, p[2], 0.6)], p], () => 8e-3, 3, { cap: false, more: { sway: 0.08, phase, open: 0.6 } });
        for (let i = 0; i < 7; i++) {
          const e = b + (i - 3) / 7 * 5.2, d = unit2([cos11(e), 0.3, sin11(e)]), l = L2 * (0.72 - 0.05 * abs11(i - 3));
          m.color("leaf", "leafLight").leaf(...p, d, [-d[2], 0, d[0]], l, l * 0.3, { fold: 0.2, droop: 0.12, shine: [0, 1, 0], t0: 0.1, t1: 0.8, more: { sway: 0.14, thin: 0.5, phase, open: 0.75 } });
        }
      }
    }
  },
  // A rosette of thick blades with thorny tips. Once in its life it sends up a mast of flowers.
  agave(m, r, rich, variant) {
    const turn = r() * TAU2, rings = [[9, 0.78, 0.35, 0.3], [8, 0.72, 0.85, 0.2], [6, 0.58, 1.9, 0.08], [3, 0.4, 5, 0]];
    rings.forEach(([n, L, up, fall], k) => {
      for (let i = 0; i < n; i++) {
        const a = turn + (i + k % 2 * 0.5) / n * TAU2 + r.range(-0.08, 0.08), c = cos11(a), s = sin11(a), d = unit2([c, up, s]), l = L * r.range(0.92, 1.08), w = l * 0.27, side = [-s, 0, c], n12 = unit2(cross(side, d)), nn = n12[1] < 0 ? n12.map((v) => -v) : n12, rows = 5;
        let before = null;
        m.color("leaf", "leafLight");
        for (let j = 0; j <= rows; j++) {
          const u = j / rows, W = w * 0.5 * (u < 0.3 ? lerp(0.72, 1, u / 0.3) : pow6(1 - (u - 0.3) / 0.7, 0.72)), drop = fall * l * u * u, p = [0, 1, 2].map((e) => d[e] * l * u + nn[e] * 0.02 - (e === 1 ? drop - 0.02 : 0)), more = { open: lerp(0.35, 1, u), sway: 0.03 * u, thin: 0.12 }, dot2 = (sx, h, T) => m.dot(p[0] + side[0] * W * sx + nn[0] * h, p[1] + nn[1] * h, p[2] + side[2] * W * sx + nn[2] * h, nn[0] - side[0] * sx * 0.45, nn[1], nn[2] - side[2] * sx * 0.45, T, more);
          const now = [dot2(-1, W * 0.42, 0.92), dot2(-0.55, W * 0.1, 0.42 + 0.2 * u), dot2(0, 0, 0.18 + 0.25 * u), dot2(0.55, W * 0.1, 0.42 + 0.2 * u), dot2(1, W * 0.42, 0.92)];
          if (before) for (let e = 0; e < 4; e++) m.quad(before[e], before[e + 1], now[e + 1], now[e]);
          before = now;
        }
        const tip = [0, 1, 2].map((e) => d[e] * l + nn[e] * 0.02 - (e === 1 ? fall * l - 0.02 : 0));
        m.color("trunk", "dark").tube([tip, [0, 1, 2].map((e) => tip[e] + d[e] * 0.055 - (e === 1 ? fall * 0.08 : 0))], (t) => 9e-3 * (1 - t) + 1e-3, 4, { cap: false, more: { open: 1 } });
      }
    });
    if (variant % 2 === 0) {
      const H = r.range(2.1, 2.6), lean = r.range(-0.1, 0.1), path = curve([0, 0, 0], [0, H * 0.4, 0], [lean * 0.5, H * 0.75, 0], [lean, H, 0], 10), n = 9;
      m.color("leaf", "trunkLight").tube(path, (t) => lerp(0.05, 0.016, t), 7, { tone: (t) => 0.2 + 0.5 * t, more: (t, p) => ({ open: 0.8, sway: 0.24 * pow6(t, 2) }) });
      for (let i = 0; i < n; i++) {
        const u = lerp(0.56, 0.98, i / (n - 1)), p = path[round5(u * 10)], y = lerp(H * 0.56, H * 0.985, i / (n - 1)), a = turn + i * 2.4, L = lerp(0.34, 0.07, i / (n - 1)), e = [p[0] + cos11(a) * L, y + L * 0.42, p[2] + sin11(a) * L], R = lerp(0.115, 0.06, i / (n - 1)), sway = 0.24 * u * u;
        m.color("leaf", "trunkLight").tube([[p[0], y, p[2]], [lerp(p[0], e[0], 0.6), y + L * 0.12, lerp(p[2], e[2], 0.6)], e], (t) => 0.014 - 4e-3 * t, 4, { more: { sway, open: 0.85 } });
        for (let k = 0; k < 9; k++) {
          const b = k * 2.4 + i, d = k ? sqrt9(k / 9) * R : 0, n12 = unit2([cos11(b) * d * 7, 1, sin11(b) * d * 7]);
          m.color("flowerB", "bloomLight").leaf(e[0] + cos11(b) * d * 0.8, e[1] - 0.01, e[2] + sin11(b) * d * 0.8, n12, unit2(cross(n12, [sin11(b), 0.2, -cos11(b)])), 0.085, 0.06, { fold: -0.2, blunt: 0.5, shine: unit2([n12[0], 1, n12[2]]), t0: 0.05, t1: 0.9, more: { sway, open: 1, thin: 0.5, phase: r() } });
        }
      }
    }
  },
  // Somebody comes by every spring with shears.
  spiral(m, r, rich) {
    const turn = r() * TAU2, way = r() < 0.5 ? 1 : -1, H = r.range(1.72, 2.05), rounds = 3.6, foot = 0.26, line3 = (t) => {
      const a = turn + way * t * rounds * TAU2, d = 0.25 * pow6(1 - t, 0.9);
      return [cos11(a) * d, foot + 0.12 + (H - foot - 0.12) * pow6(t, 0.94), sin11(a) * d];
    }, thick = (t) => lerp(0.185, 0.045, pow6(t, 0.9)), steps = 54;
    trunk(m, [[0, -0.1, 0], [0, 0.12, 0], [0, H * 0.55, 0]], 0.05, 0.04, H, { flare: 0.6, sides: 6 });
    m.color("leafDeep", "leaf").tube(Array.from({ length: steps + 1 }, (_, i) => line3(i / steps)), (t) => thick(t) * 0.86, 7, { tone: (t, w) => 0.35 + 0.2 * sin11(w), more: (t, p) => ({ open: 0.45 + 0.4 * t, sway: 0.12 * pow6(p[1] / H, 2) }) });
    const many2 = round5(310 * rich);
    for (let i = 0; i < many2; i++) {
      const t = pow6((i + 0.5) / many2, 1.25), p = line3(t), q = line3(min14(1, t + 0.01)), d = unit2([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), out = unit2([p[0], 1e-4, p[2]]), up = unit2(cross(d, cross([0, 1, 0], d))), side = unit2(cross(d, up)), b = i * 2.39996, n = [0, 1, 2].map((k) => side[k] * cos11(b) + up[k] * sin11(b));
      if (n[0] * out[0] + n[2] * out[2] < -0.35 && n[1] < 0.5) continue;
      const R = thick(t), a = r() * TAU2, e = cross(n, d), dir = unit2([0, 1, 2].map((k) => d[k] * cos11(a) + e[k] * sin11(a) + n[k] * 0.32)), s12 = unit2(cross(dir, n)), len = lerp(0.2, 0.1, t) * r.range(0.85, 1.15), light = clamp(0.42 + 0.4 * n[1] + 0.15 * r.bell());
      m.color("leaf", "leafLight").card(p[0] + n[0] * R - dir[0] * len * 0.5, p[1] + n[1] * R - dir[1] * len * 0.5, p[2] + n[2] * R - dir[2] * len * 0.5, dir, s12, len, len, { art: "oval", rows: 1, shine: n, bend: 0.1, mirror: r() < 0.5, t0: light * 0.6, t1: light, more: { open: clamp(0.6 + 0.35 * n[1]), sway: 0.12 * pow6(p[1] / H, 2), thin: 0.4, phase: r() } });
    }
  },
  // One great fan of paddles, all in a plane, like a peacock.
  fanpalm(m, r, rich) {
    const H = r.range(0.95, 1.35), top = H + 1.75, turn = r() * PI9, ax = [cos11(turn), 0, sin11(turn)], face = [-sin11(turn), 0, cos11(turn)], n = 13;
    m.color("trunk", "trunkLight").tube(curve([0, -0.12, 0], [0, H * 0.4, 0], [0, H * 0.7, 0], [0, H, 0], 12), (t) => lerp(0.12, 0.095, t) * (1 + 0.5 * pow6(1 - t, 8)), 9, { wave: (w, t) => 1 + 0.05 * pow6(abs11(sin11(t * 24)), 6), tone: (t) => clamp(0.35 + 0.5 * pow6(abs11(sin11(t * 24)), 6)), more: (t, p) => ({ open: 0.5 + 0.3 * t, sway: 0.1 * t }) });
    for (let k = 0; k < n; k++) {
      const i = k % 2 ? k >> 1 : n - 1 - (k >> 1), f = i / (n - 1) * 2 - 1, a = f * 1.32, s = sin11(a), c = cos11(a), dir = [ax[0] * s, c, ax[2] * s], side = [ax[0] * c, -s, ax[2] * c], y0 = H - 0.1 + (1 - abs11(f)) * 0.22, from = [ax[0] * f * 0.1 + face[0] * (k % 2 ? 0.02 : -0.02), y0, ax[2] * f * 0.1 + face[2] * (k % 2 ? 0.02 : -0.02)], stalk = lerp(0.72, 0.58, abs11(f)) * r.range(0.94, 1.06), L = r.range(0.86, 1), phase = r(), lean = r.range(-0.1, 0.1), knee = [0, 1, 2].map((e) => from[e] + dir[e] * stalk + face[e] * lean * 0.3), sway = 0.3;
      m.color("leaf", "leafLight").tube([from, [0, 1, 2].map((e) => lerp(from[e], knee[e], 0.5)), knee], (t) => lerp(0.036, 0.02, pow6(t, 0.5)), 5, { cap: false, tone: (t) => 0.55 + 0.35 * t, more: (t) => ({ open: 0.6 + 0.3 * t, sway: sway * t * 0.6, phase }) });
      const d2 = unit2([0, 1, 2].map((e) => dir[e] + face[e] * lean));
      broad(m, knee, d2, side, L, 0.4, { art: "paddle", colors: ["leaf", "leafLight"], rows: rich > 0.8 ? 7 : 5, fold: 0.22, fall: 0.1 + 0.24 * abs11(f), wave: 0.09, phase, sway: [sway * 0.6, sway * 1.7], t0: 0.1, t1: 0.95, face });
    }
  },
  // One white sail, rolled around a golden rod.
  calla(m, r, rich) {
    const turn = r() * TAU2, stems = 3, v = r.int(4), colors = [["bloomLight", "white"], ["snow", "white"], ["bloom", "bloomLight"], ["flowerC", "white"]][v];
    for (let q = 0; q < stems; q++) {
      const a = turn + q / stems * TAU2, H = [1.62, 1.28, 0.98][q], S = [0.5, 0.42, 0.34][q], out = 0.12, x = cos11(a) * out, z = sin11(a) * out, phase = r(), lean = 0.16, path = curve([x * 0.4, -0.1, z * 0.4], [x, H * 0.4, z], [x * 1.5, H * 0.75, z * 1.5], [x + cos11(a) * lean, H, z + sin11(a) * lean], 8), at2 = path[8], sway = 0.42 * (H / 1.7), turnTo = a + r.range(-0.5, 0.5), rows = 8, around2 = 16;
      let before = null;
      m.color("leaf", "leafLight").tube(path, (t) => lerp(0.042, 0.03, t), 7, { tone: (t, w) => clamp(0.35 + 0.3 * cos11(w) + 0.25 * t), more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: sway * pow6(t, 1.6), phase, thin: 0.15 }) });
      m.color(...colors);
      for (let j = 0; j <= rows; j++) {
        const u = j / rows, now = [];
        for (let i = 0; i <= around2; i++) {
          const w = i / around2 * TAU2 * 1.07 - PI9 * 1.07, k = pow6(0.5 + 0.5 * cos11(w), 2.2), roll = i / around2, R = S * (0.09 + 0.12 * u + 0.36 * pow6(u, 2.6) * (0.62 + 0.75 * k)) + 0.012 * roll, y = S * (1.25 * u - 0.2 * pow6(u, 5) * (1 - k) + 0.62 * pow6(u, 3) * k - 0.24 * pow6(u, 7)), b = turnTo + w, c = cos11(b), s = sin11(b), flare = smooth(0.35, 1, u);
          now.push(m.dot(at2[0] + c * R, at2[1] - 0.03 + y, at2[2] + s * R, c * lerp(1, -0.15, flare), lerp(-0.1, 1, flare), s * lerp(1, -0.15, flare), clamp(0.12 + 0.86 * pow6(u, 0.7) - 0.16 * smooth(0.12, 0, abs11(w)) * (1 - u)), { sway, phase, thin: 0.75, open: 0.6 + 0.4 * u, glow: 0.03 }));
        }
        if (before) for (let i = 0; i < around2; i++) m.quad(before[i], now[i], now[i + 1], before[i + 1]);
        before = now;
      }
      m.color("flowerB", "glow").tube([[at2[0], at2[1], at2[2]], [at2[0], at2[1] + S * 0.6, at2[2]], [at2[0] + cos11(turnTo) * S * 0.03, at2[1] + S * 1.12, at2[2] + sin11(turnTo) * S * 0.03]], (t) => S * 0.062 * (1 - 0.35 * t), 6, { tone: (t, w) => clamp(0.2 + 0.2 * sin11(t * 40 + w * 3)), more: { sway, phase, glow: 0.3, open: 0.8 } });
      for (let k = 0; k < 2; k++) {
        const b = a + 0.8 + k * 2.3, d = unit2([cos11(b), 1.05 - k * 0.3, sin11(b)]), L = S * r.range(1.5, 1.9);
        m.color("leafDeep", "leaf").tube([[x * 0.5, -0.05, z * 0.5], [x * 0.5 + d[0] * L * 0.3, d[1] * L * 0.3 - 0.03, z * 0.5 + d[2] * L * 0.3]], () => 0.016, 4, { cap: false, more: { open: 0.5, sway: 0.03, phase } });
        broad(m, [x * 0.5 + d[0] * L * 0.24, d[1] * L * 0.24 - 0.02, z * 0.5 + d[2] * L * 0.24], d, [-sin11(b), 0, cos11(b)], L * 0.8, L * 0.42, { art: "paddle", colors: ["leafDeep", "leafLight"], rows: 7, fold: 0.24, fall: 0.42, wave: 0.07, phase, sway: [0.02, 0.3] });
      }
    }
  },
  // ————— what lies about —————
  /** A trunk that came down long ago: moss on top, small shelves of mushrooms on its side. */
  log(m, r) {
    const L = r.range(1.2, 1.7), R = r.range(0.13, 0.18), bow = r.range(-0.05, 0.05), seed2 = r() * 6, path = [-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x * L, R * 0.72 + bow * (1 - 4 * x * x), 0]);
    m.color("trunk", "trunkLight").tube(path, (t) => R * (1.04 - 0.16 * t), 10, { cap: false, wave: (w, t) => 1 + 0.05 * sin11(w * 5 + seed2 + t * 3), tone: (t, w) => clamp(0.4 + 0.3 * sin11(w * 5 + seed2 + t * 3)), more: { open: 0.7, sway: 0 } });
    for (const e of [0, 1]) {
      const p = path[e * 4], k = R * (e ? 0.88 : 1.04);
      m.push().move(p[0], p[1], 0).turnZ(e ? -PI9 / 2 : PI9 / 2).color("woodLight", "trunkLight").lathe([[k * 0.98, 0], [k * 0.86, 0.012], [k * 0.5, 4e-3], [0, 0.01]], 10, { tone: (y, q) => clamp(0.15 + 0.6 * abs11(sin11(q * 60))), more: { open: 0.8 } }).pop();
    }
    m.color("grassDeep", "grassLight");
    let before = null;
    for (let j = 0; j <= 7; j++) {
      const u = lerp(0.06, 0.9, j / 7), k = R * (1.04 - 0.16 * u) + 0.012, y0 = R * 0.72 + bow * (1 - 4 * (u - 0.5) ** 2), W = (0.75 + 0.35 * sin11(u * 11 + seed2)) * smooth(0, 0.15, j / 7) * smooth(1, 0.85, j / 7) + 0.02, now = [-1, -0.4, 0.3, 1].map((s) => {
        const w = s * W;
        return m.dot((u - 0.5) * L, y0 + cos11(w) * k * (abs11(s) === 1 ? 0.985 : 1.06), sin11(w) * k * (abs11(s) === 1 ? 0.985 : 1.06), 0, cos11(w), sin11(w), 0.35 + 0.5 * cos11(w) + 0.15 * sin11(u * 30), { open: 0.9 });
      });
      if (before) for (let i = 0; i < 3; i++) m.quad(before[i], now[i], now[i + 1], before[i + 1]);
      before = now;
    }
    const side = r() < 0.5 ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const x = r.range(-0.36, 0.3) * L, w = side * r.range(0.95, 1.7), k = R * (1.04 - 0.16 * (x / L + 0.5)), S = r.range(0.045, 0.085), y = R * 0.72 + bow * (1 - 4 * (x / L) ** 2);
      m.push().move(x, y + cos11(w) * k, sin11(w) * k).color("capLight", "cap").lathe([[0, -S * 0.12], [S * 0.96, S * 0.04], [S, S * 0.16], [S * 0.6, S * 0.36], [0, S * 0.42]], 8, { tone: (q, e) => clamp(0.15 + (1 - e / S) * 0.9), more: { open: 0.9 } }).pop();
    }
    m.color("trunk", "trunkLight").tube([[L * 0.16, R * 1.3, 0], [L * 0.2, R * 2.1, side * -0.05], [L * 0.24, R * 2.6, side * -0.12]], (t) => 0.034 * (1 - 0.6 * t), 5, { more: { open: 0.9 } });
  },
  /** Leaves that lie on the water, one of them in flower. */
  lilypad(m, r, rich, variant) {
    const n = 4, turn = r() * TAU2;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.4, d = i ? r.range(0.24, 0.36) : 0.05, x = cos11(a) * d, z = sin11(a) * d, R = r.range(0.1, 0.17), cut = r() * TAU2, y = 0.012 + i * 4e-3, sides3 = 11, mid = m.color("leaf", "leafLight").dot(x, y - 4e-3, z, 0, 1, 0, 0.95, { open: 0.9, thin: 0.3 }), rim2 = [];
      for (let k = 0; k <= sides3; k++) {
        const w = cut + 0.16 + k / sides3 * (TAU2 - 0.32), q = R * (1 + 0.03 * sin11(k * 2.7));
        rim2.push(m.dot(x + cos11(w) * q, y + 0.012, z + sin11(w) * q, cos11(w) * -0.2, 1, sin11(w) * -0.2, 0.25 + 0.2 * (k % 2), { open: 0.95, thin: 0.4 }));
        if (k) m.tri(mid, rim2[k], rim2[k - 1]);
      }
    }
    if (variant % 3 !== 2) {
      const S = 0.1, x = cos11(turn) * 0.05 + 0.03, z = sin11(turn) * 0.05, col = variant % 2 ? ["bloom", "white"] : ["bloomLight", "white"];
      for (let k = 0; k < 3; k++) for (let i = 0; i < 7 - k; i++) {
        const b = (i + k * 0.5) / (7 - k) * TAU2, d = unit2([cos11(b), 0.35 + k * 0.7, sin11(b)]);
        m.color(...col).leaf(x + cos11(b) * 0.012, 0.03, z + sin11(b) * 0.012, d, [-sin11(b), 0, cos11(b)], S * (1.05 - k * 0.14), S * 0.46, { fold: -0.22, droop: -0.12, shine: unit2([cos11(b) * 0.4, 1, sin11(b) * 0.4]), t0: 0.1, t1: 0.95, more: { open: 1, thin: 0.7 } });
      }
      m.color("flowerB", "glow");
      orb(m, [x, 0.06, z], 0.022, { sides: 6, more: { glow: 0.15 } });
    }
  },
  /** Bleached branches the sea has brought. */
  driftwood(m, r) {
    const L = r.range(0.42, 0.55), seed2 = r() * 6, bow = r.range(0.06, 0.13) * (r() < 0.5 ? -1 : 1), one = curve([-L, 0.052, 0], [-L * 0.3, 0.055, bow], [L * 0.35, 0.03, -bow * 0.4], [L * 1.05, 0.085, bow * 0.9], 11);
    const fiber = (k) => ({ wave: (w, t) => 1 + 0.13 * sin11(w * 4 + seed2 + t * 4) + 0.06 * sin11(w * 9 - t * 6 + k), tone: (t, w) => clamp(0.5 + 0.42 * sin11(w * 4 + seed2 + t * 4) + 0.12 * sin11(w * 9 - t * 6 + k)), more: { open: 0.85 } });
    m.plain = true;
    m.color("stone", "white").tube(one, (t) => lerp(0.062, 0.02, pow6(t, 0.8)), 11, fiber(0));
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU2 + seed2, y = max14(-0.02, 0.05 + sin11(a) * 0.1), z = cos11(a) * r.range(0.1, 0.17), x = -L - r.range(0.05, 0.13);
      m.tube(curve([-L + 0.05, 0.05, 0], [-L - 0.01, 0.05 + sin11(a) * 0.03, cos11(a) * 0.04], [x + 0.03, lerp(0.05, y, 0.7), z * 0.7], [x, y, z], 5), (t) => lerp(0.04, 9e-3, t), 7, fiber(i + 1));
    }
    for (const [t, a, l, up] of [[0.46, 0.85, 0.27, 0.11], [0.66, -0.95, 0.21, 0.03], [0.82, 0.6, 0.13, 0.07]]) {
      const p = one[round5(t * (one.length - 1))], c = cos11(a), z = sin11(a);
      m.tube(curve(p, [p[0] + c * l * 0.3, p[1] + up * 0.35, p[2] + z * l * 0.35], [p[0] + c * l * 0.62, p[1] + up * 0.9, p[2] + z * l * 0.7], [p[0] + c * l * 1.02, p[1] + up, p[2] + z * l * 0.95], 5), (q) => lerp(0.024, 6e-3, q), 7, fiber(t * 9));
    }
    m.plain = false;
  },
  /** Straw, rolled up for the winter. */
  haybale(m, r) {
    const R = 0.33, W = 0.5, sides3 = 26, y0 = R * 0.965;
    m.plain = true;
    m.push().move(0, y0, 0).turnX(PI9 / 2);
    m.color("sandWet", "sand").lathe([[R * 0.93, -W / 2], [R * 0.985, -W * 0.46], [R, -W * 0.38], [R * 0.985, -W * 0.16], [R, -W * 0.05], [R * 0.985, W * 0.12], [R, W * 0.3], [R * 0.985, W * 0.46], [R * 0.93, W / 2]], sides3, { wave: (a, y) => 1 + 0.012 * sin11(a * 7 + y * 40), tone: (y, q, a) => clamp(0.45 + 0.25 * sin11(y * 47) + 0.12 * sin11(a * 5 - y * 30)), more: { open: 0.85 } });
    for (const e of [-1, 1]) {
      const turns = 4.5, n = 88, inner = [];
      const disc = [];
      for (let i = 0; i < sides3; i++) {
        const a = i / sides3 * TAU2;
        disc.push(m.dot(cos11(a) * R * 0.94, e * W * 0.497, sin11(a) * R * 0.94, 0, e, 0, 0.25, { open: 0.75 }));
      }
      const hub = m.dot(0, e * W * 0.497, 0, 0, e, 0, 0.1, { open: 0.75 });
      for (let i = 0; i < sides3; i++) {
        const j = (i + 1) % sides3;
        e > 0 ? m.tri(hub, disc[j], disc[i]) : m.tri(hub, disc[i], disc[j]);
      }
      m.tube(Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1), a = u * turns * TAU2, q = lerp(0.02, R * 0.915, u);
        return [cos11(a) * q, e * (W * 0.5 + 3e-3), sin11(a) * q];
      }), () => R * 0.088, 5, { flat: 0.4, tone: (t, w) => clamp(0.55 + 0.4 * sin11(t * 160) * 0.5 + 0.25 * sin11(w)), more: { open: 0.85 } });
    }
    m.pop();
    for (let i = 0; i < 120; i++) {
      const loose = i % 9 === 0, a = r() * TAU2, y = r.range(-0.47, 0.47) * W, c = cos11(a), s = sin11(a), wild = loose ? 0.5 : 0.09, d = unit2([-s + r.bell() * wild + c * (loose ? 0.4 : 0.02), c + r.bell() * wild + s * (loose ? 0.4 : 0.02), r.bell() * wild * 1.6]), N = [c, s, 0], len = r.range(0.11, 0.21);
      const p = [c * (R + 4e-3), y0 + s * (R + 4e-3), y], w = unit2(cross(d, N)), steps = 3, bend = loose ? 0 : len * len / (2 * R), ids2 = [];
      m.color(i % 3 ? "sand" : "sandWet", i % 2 ? "sandWet" : "white");
      for (let k = 0; k <= steps; k++) {
        const u = k / steps, q = p.map((v, e) => v + d[e] * len * u - N[e] * bend * u * u), h = 55e-4 * (1 - 0.6 * abs11(u * 2 - 1));
        for (const e of [-1, 1]) ids2.push(m.dot(q[0] + w[0] * h * e, q[1] + w[1] * h * e, q[2] + w[2] * h * e, ...unit2([N[0] - s * u * len / R, N[1] + c * u * len / R, 0]), clamp(0.3 + 0.3 * u), { open: 0.9 }));
      }
      for (let k = 0; k < steps; k++) m.quad(ids2[k * 2], ids2[k * 2 + 1], ids2[k * 2 + 3], ids2[k * 2 + 2]);
    }
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU2, d = r.range(0.24, 0.46), c = cos11(a), s = sin11(a);
      m.color("sand", "grassLight").leaf(c * d, 5e-3, s * d, unit2([c, 0.5, s]), [-s, 0, c], 0.12, 0.012, { droop: 0.3, shine: [0, 1, 0], more: { open: 0.8, sway: 0.1 } });
    }
    m.plain = false;
  }
};

// src/core/plants.js
var { sin: sin12, cos: cos12, PI: PI10, hypot: hypot13, max: max15, min: min15, pow: pow7, sqrt: sqrt10, abs: abs12 } = Math;
var makers2 = {
  ...moreMakers,
  ...groundMakers,
  ...rareMakers,
  // A generous teardrop with a leaning tip.
  leafy(m, r, rich) {
    const lean = r.range(-0.12, 0.12), lx = r.range(-0.1, 0.1), top = 2.5;
    trunk(m, curve([0, -0.12, 0], [lx, 0.35, 0], [lean * 1.5, 0.75, lx], [lean, 1.25, 0], 5), 0.115, 0.06, top);
    const turn = r() * 6.28;
    for (let i = 0; i < 3; i++) {
      const a2 = turn + i * 2.1, y = 0.56 + 0.1 * i;
      m.color("trunk", "trunkLight").tube(curve([lean * 0.8, y, 0], [cos12(a2) * 0.12, y + 0.14, sin12(a2) * 0.12], [cos12(a2) * 0.28, y + 0.26, sin12(a2) * 0.28], [cos12(a2) * 0.36, y + 0.44, sin12(a2) * 0.36], 4), (t) => lerp(0.052, 0.025, t), 5, { more: { sway: 0.15, open: 0.8 } });
    }
    const a = turn + 1, b = a + 2.1 + r() * 0.6, c = b + 2 + r() * 0.5, wide2 = r.range(0.94, 1.08);
    const crown2 = crownOf([
      [lean, 1.27, 0, 0.6 * wide2, 0.4, 0.6 * wide2],
      [lean * 1.3, 1.62, 0, 0.45 * wide2, 0.42, 0.45 * wide2],
      [lean * 2.2, 2.05, lx, 0.21, 0.4, 0.21],
      [cos12(a) * 0.36, 1.2, sin12(a) * 0.36, 0.34, 0.28, 0.34],
      [cos12(b) * 0.33, 1.32, sin12(b) * 0.33, 0.33, 0.28, 0.33],
      [cos12(c) * 0.27, 1.55, sin12(c) * 0.27, 0.27, 0.25, 0.27]
    ], 0.34, 0.92);
    dress(m, crown2, [lean, 1.38, 0], r, { sprays: 190 * rich, size: 0.5, stray: 0.75, out: 0.4, top, low: 0.9 });
  },
  // Wide and airy, full of flowers, on a crooked trunk.
  blossom(m, r, rich) {
    const lean = r.range(0.12, 0.26) * (r() < 0.5 ? -1 : 1), top = 2.05;
    const forks = 4, start = [lean * 0.7, 0.6, 0];
    trunk(m, curve([0, -0.12, 0], [-lean * 0.8, 0.25, 0.05], [lean * 1.2, 0.42, -0.04], start, 5), 0.12, 0.075, top);
    const masses = [[lean * 0.6, 1.42, 0, 0.56, 0.3, 0.54]];
    const turn = r() * 6.28;
    for (let i = 0; i < forks; i++) {
      const a = turn + i * 6.283 / forks + r.range(-0.3, 0.3), far3 = r.range(0.42, 0.55), y = r.range(1.18, 1.42);
      const tip = [start[0] * 0.5 + cos12(a) * far3, y, sin12(a) * far3];
      m.color("trunk", "trunkLight").tube(curve(start, [start[0] + cos12(a) * 0.1, 0.85, sin12(a) * 0.1], [tip[0] * 0.7, y - 0.2, tip[2] * 0.7], tip, 5), (t) => lerp(0.06, 0.025, t), 6, { more: (t, p) => ({ open: 0.85, sway: 0.5 * pow7(p[1] / top, 1.5) }) });
      masses.push([tip[0] * 1.1, y + 0.08, tip[2] * 1.1, r.range(0.36, 0.44), r.range(0.24, 0.29), r.range(0.36, 0.44)]);
    }
    masses.push([lean * 0.5 + r.range(-0.15, 0.15), 1.72, r.range(-0.15, 0.15), 0.32, 0.22, 0.32]);
    const crown2 = crownOf(masses, 0.24, 0.98);
    dress(m, crown2, [lean * 0.6, 1.38, 0], r, { sprays: 230 * rich, size: 0.42, art: "flower", colors: ["bloomDeep", "bloomLight", "bloomDeep"], stray: 1.1, out: 0.42, bend: 0.16, top, low: 0.95, core: 0.87, thin: 0.75, deepBelow: -0.75 });
  },
  // Drooping boughs in tiers, every one a single pointed stroke.
  pine(m, r, rich) {
    const top = 2.65, tiers2 = 8;
    trunk(m, [[0, -0.12, 0], [0, 0.5, 0], [0.01, 1.4, 0], [0, 2.3, 0]], 0.1, 0.03, top, { flare: 0.5 });
    m.color("pineDeep", "pine").lathe([[0.02, 0.42], [0.36, 0.5], [0.24, 1.15], [0.13, 1.8], [0, 2.45]], 9, { tone: (y) => y / 5, more: (y) => ({ open: 0.4, sway: 0.4 * pow7(y / top, 1.5) }) });
    for (let k = 0; k < tiers2; k++) {
      const t = k / (tiers2 - 1), y = lerp(0.52, 2.32, pow7(t, 0.92)), reach2 = lerp(0.86, 0.17, pow7(t, 0.85)) * r.range(0.94, 1.06), count = Math.round(lerp(13, 6, t) * (rich > 0.8 ? 1 : 0.8));
      const turn = r() * 6.28;
      for (let i = 0; i < count; i++) {
        const a = turn + i / count * PI10 * 2 + r.range(-0.12, 0.12), c = cos12(a), s = sin12(a), len = reach2 * r.range(0.86, 1.1), wide2 = len * 0.36 + 0.045, phase = r();
        const drop = lerp(0.34, 0.14, t), rows = [];
        m.color("pineDeep", "pineLight");
        for (let j = 0; j <= 4; j++) {
          const u = j / 4, o = u * len, h = y + 0.09 * (1 - t) - drop * pow7(u, 1.6) + (u > 0.8 ? 0.02 : 0), w = wide2 * 0.66, T = clamp(0.1 + u * 0.5 + r.bell() * 0.06), n = unit2([c * 0.55, 0.85, s * 0.55]);
          const more = (across2) => ({ open: 0.4 + 0.6 * u, sway: 0.5 * pow7(h / top, 1.5) + 0.07 * u, thin: 0.3, glow: 0, phase, art: [across2, u, "needle"] });
          rows.push([
            m.dot(c * o - s * w, h - w * 0.4, s * o + c * w, n[0] - s * 0.4, n[1], n[2] + c * 0.4, T, more(0)),
            m.dot(c * o, h + 0.012, s * o, n[0], n[1], n[2], clamp(T + 0.1), more(0.5)),
            m.dot(c * o + s * w, h - w * 0.4, s * o - c * w, n[0] + s * 0.4, n[1], n[2] - c * 0.4, T, more(1))
          ]);
        }
        for (let j = 0; j < 4; j++) {
          const p = rows[j], q = rows[j + 1];
          m.quad(p[0], p[1], q[1], q[0]).quad(p[1], p[2], q[2], q[1]);
        }
      }
    }
    m.color("pine", "pineLight").lathe([[0.075, 2.26], [0.05, 2.42], [0, 2.66]], 6, { tone: () => 0.6, more: { sway: 0.5, open: 1 } });
  },
  // A tall flame.
  poplar(m, r, rich) {
    const top = 3.05, lean = r.range(-0.05, 0.05);
    trunk(m, [[0, -0.12, 0], [0, 0.3, 0], [lean, 0.9, 0], [lean, 1.5, 0]], 0.085, 0.04, top, { flare: 0.6 });
    const crown2 = crownOf([[0, 1, 0, 0.3, 0.5, 0.3], [lean, 1.6, 0, 0.32, 0.6, 0.32], [lean, 2.25, 0, 0.22, 0.52, 0.22], [lean, 2.75, 0, 0.1, 0.3, 0.1]], 0.2, 0.42);
    const center = [lean, 1.55, 0];
    dress(
      m,
      { ...crown2, edge: (c, d) => crown2.edge([lean, clamp(1.55 + d[1] * 1.05, 0.62, 2.62), 0], unit2([d[0], d[1] * 0.35, d[2]])) },
      center,
      r,
      { sprays: 190 * rich, size: 0.5, narrow: 0.72, art: "spear", flow: -1, stray: 0.34, out: 0.36, top, low: 0.5, core: 0.86, bend: 0.04 }
    );
  },
  palm(m, r, rich) {
    const top = 2.7, a = r() * 6.28, out = r.range(0.35, 0.6), c = cos12(a) * out, s = sin12(a) * out, H = r.range(1.85, 2.2);
    const path = curve([0, -0.12, 0], [c * 0.15, H * 0.35, s * 0.15], [c * 0.55, H * 0.75, s * 0.55], [c, H, s], 11);
    m.color("trunk", "trunkLight").tube(path, (t) => lerp(0.1, 0.052, t) * (1 + 0.55 * pow7(1 - t, 8)) * (1 + 0.1 * sin12(t * 70)), 8, { tone: (t) => 0.5 + 0.5 * sin12(t * 70), more: (t, p) => ({ open: 0.6 + 0.4 * t, sway: 0.6 * pow7(clamp(p[1] / top), 1.6) }) });
    const head = [c, H, s], count = 10;
    for (let i = 0; i < count; i++) {
      const w = i / count * PI10 * 2 + r.range(-0.15, 0.15), up = i % 2 ? r.range(0.3, 0.5) : r.range(0.02, 0.2), len = r.range(0.88, 1.12), x = cos12(w), z = sin12(w), phase = r();
      const spine = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8;
        spine.push([head[0] + x * len * u * (1 - 0.14 * u), head[1] + up * len * u * 1.6 - 0.98 * len * pow7(u, 2.3) * (0.62 + up * 0.5) + 0.03, head[2] + z * len * u * (1 - 0.14 * u)]);
      }
      m.color("leaf", "leafLight").tube(spine, (t) => lerp(0.02, 4e-3, t), 4, { tone: () => 0.7, cap: false, more: (t) => ({ sway: 0.6 + 0.3 * t, phase, thin: 0.2 }) });
      const pairs2 = Math.round(15 * rich);
      for (let j = 1; j <= pairs2; j++) {
        const u = 0.1 + 0.88 * j / pairs2, k = min15(7.999, u * 8), i0 = Math.floor(k), f = k - i0, p = [0, 1, 2].map((q) => lerp(spine[i0][q], spine[i0 + 1][q], f)), dir = unit2([0, 1, 2].map((q) => spine[i0 + 1][q] - spine[i0][q]));
        const wide2 = 0.36 * pow7(sin12(PI10 * clamp(u * 0.86 + 0.13)), 0.7) * len;
        for (const side of [-1, 1]) {
          const sx = [-z * side, 0, x * side], d = unit2([sx[0] * 0.86 + dir[0] * 0.62, sx[1] + dir[1] * 0.62 - 0.32, sx[2] * 0.86 + dir[2] * 0.62]);
          m.color(u < 0.35 ? "leafDeep" : "leaf", "leafLight");
          m.leaf(p[0], p[1], p[2], d, unit2(dir), wide2, 0.066, { fold: 0.12, droop: 0.28, shine: unit2([x * 0.35, 0.9, z * 0.35]), t0: 0.15 + u * 0.4, t1: 0.5 + u * 0.5, blunt: 0.35, more: { open: 0.55 + 0.45 * u, sway: 0.62 + 0.36 * u, thin: 0.6, phase } });
        }
      }
    }
    m.color("trunk", "trunkLight");
    for (let i = 0; i < 3; i++) {
      const w = a + i * 2.1;
      m.push().move(head[0] + cos12(w) * 0.075, head[1] - 0.085, head[2] + sin12(w) * 0.075).lathe([[0, -0.055], [0.05, -0.03], [0.058, 0.01], [0.035, 0.05], [0, 0.06]], 7, { tone: (y) => 0.4 + y * 5, more: { sway: 0.6, open: 0.55 } }).pop();
    }
  },
  // Nothing but strands: they rise from the middle, fall over the edge and hang almost to the ground.
  willow(m, r, rich) {
    const top = 2.35, lean = r.range(-0.12, 0.12);
    trunk(m, curve([0, -0.12, 0], [lean, 0.4, 0], [-lean, 0.95, 0.05], [0, 1.7, 0], 6), 0.14, 0.06, top, { flare: 0.9 });
    const { points, faces } = ball(1);
    m.color("leafDeep", "leaf");
    const hull = points.map((d) => m.dot(d[0] * 0.5, 1.68 + d[1] * 0.36, d[2] * 0.5, ...d, 0.2 + 0.3 * d[1], { open: 0.4 + 0.3 * d[1], sway: 0.3 }));
    for (const f of faces) m.tri(...f.map((i) => hull[i]));
    const count = Math.round(104 * rich), steps = 8;
    for (let i = 0; i < count; i++) {
      const layer = i / count, a = i * 2.39996 + r.bell() * 0.12, c = cos12(a), s = sin12(a), phase = r();
      const wide2 = lerp(0.9, 0.42, pow7(layer, 1.3)) * r.range(0.92, 1.08), y0 = lerp(1.72, 2.12, layer), peak = y0 + 0.12, fall = lerp(1.45, 0.62, layer) * r.range(0.82, 1.12), w = lerp(0.13, 0.11, layer), many2 = 2 + Math.floor(fall * 1.6);
      let before = null;
      for (let j = 0; j <= steps; j++) {
        const u = j / steps, o = wide2 * sin12(min15(1, u * 1.75) * PI10 * 0.5) * (1 + 0.03 * sin12(u * 9 + i)), y = max15(0.14, peak - fall * pow7(u, 1.75) - 0.12 * (1 - u) * (1 - u));
        const q = w * (u < 0.12 ? 0.7 : 1 - 0.4 * pow7(u, 3));
        const n = unit2([c * (0.25 + u), 1.05 - u * 0.75, s * (0.25 + u)]), t = clamp(0.12 + layer * 0.3 + u * 0.5 + r.bell() * 0.05);
        const more = { open: clamp(0.5 + 0.3 * layer + 0.3 * u), sway: 0.3 + 0.62 * u * u, thin: 0.55, phase }, on = (across2) => ({ ...more, art: [across2, many2 * (1 - u), "strand"] });
        m.color(layer < 0.35 ? "leafDeep" : "leaf", layer < 0.35 ? "leaf" : "leafLight");
        const now = [m.dot(c * o + s * q, y, s * o - c * q, n[0] + s * 0.35, n[1], n[2] - c * 0.35, t, on(0)), m.dot(c * o * 1.02, y + 0.012, s * o * 1.02, ...n, clamp(t + 0.14), on(0.5)), m.dot(c * o - s * q, y, s * o + c * q, n[0] - s * 0.35, n[1], n[2] + c * 0.35, t, on(1))];
        if (before) m.quad(before[0], before[1], now[1], now[0]).quad(before[1], before[2], now[2], now[1]);
        before = now;
      }
    }
  },
  // Flat plates of green on a forked trunk.
  umbrella(m, r, rich) {
    const top = 2.15, turn = r() * 6.28, base = [r.range(-0.08, 0.08), 0.55, r.range(-0.08, 0.08)];
    trunk(m, curve([0, -0.12, 0], [0.05, 0.2, 0], [base[0] * 1.6, 0.4, 0], base, 4), 0.105, 0.075, top, { flare: 0.8 });
    const plates = [];
    for (let i = 0; i < 3; i++) {
      const a = turn + i * 2.094 + r.range(-0.3, 0.3), out = [0.5, 0.42, 0.18][i], y = [1.42, 1.66, 1.95][i], tip = [cos12(a) * out, y - 0.05, sin12(a) * out];
      m.color("trunk", "trunkLight").tube(curve(base, [base[0], 0.95, base[2]], [tip[0] * 0.8, y - 0.45, tip[2] * 0.8], tip, 6), (t) => lerp(0.06, 0.028, t), 6, { more: (t, p) => ({ sway: 0.5 * pow7(p[1] / top, 1.5) }) });
      plates.push([tip, [0.62, 0.56, 0.44][i]]);
    }
    for (const [tip, wide2] of plates) {
      const crown2 = crownOf([[tip[0], tip[1] + 0.02, tip[2], wide2, 0.15, wide2], [tip[0] + r.range(-0.12, 0.12), tip[1] + 0.09, tip[2] + r.range(-0.12, 0.12), wide2 * 0.55, 0.14, wide2 * 0.55]], 0.14, tip[1] - 0.06);
      dress(m, crown2, [tip[0], tip[1] + 0.03, tip[2]], r, { sprays: 84 * rich * (wide2 / 0.55), size: 0.36, art: "spear", stray: 0.8, out: 0.42, top, low: tip[1] - 0.2, core: 0.87, coreLevel: 1, bend: 0.06 });
    }
  },
  mushroom(m, r) {
    const tall = r.range(0.85, 1.5), wide2 = r.range(0.5, 0.74), lean = r.range(-0.14, 0.14), top = tall + wide2 * 0.6;
    const path = curve([0, -0.12, 0], [lean * 0.2, tall * 0.4, 0], [lean, tall * 0.7, lean * 0.4], [lean, tall, lean * 0.4], 7);
    m.color("stem", "wallDeep").tube(path, (t) => wide2 * (0.24 - 0.09 * t) * (1 + 0.35 * pow7(1 - t, 5)), 11, { tone: (t, w) => clamp(0.55 - t * 0.5 + 0.12 * sin12(w * 6)), more: (t, p) => ({ open: 0.55 + 0.45 * (1 - t), sway: 0.16 * pow7(p[1] / top, 1.4), thin: 0.15 }) });
    m.push().move(lean, tall, lean * 0.4).turnZ(-lean * 0.7).turnX(lean * 0.25);
    m.color("stem", "capLight").lathe([[wide2 * 0.15, -0.05], [wide2 * 0.27, -0.075, 1], [wide2 * 0.17, 0.01]], 14, { tone: () => 0.15, wave: (a) => 1 + 0.08 * sin12(a * 6), more: { open: 0.7, sway: 0.16 } });
    m.color("stem", "capLight").lathe([[wide2 * 0.1, 0.07], [wide2 * 0.55, 0.05], [wide2 * 0.95, -0.055, 1]], 30, { tone: (y, q, a) => clamp(0.35 + 0.3 * sin12(a * 30)), more: { open: 0.42, sway: 0.16, glow: 0.16 } });
    m.color("cap", "capLight").lathe([[wide2 * 0.95, -0.055, 1], [wide2, 0], [wide2 * 0.97, wide2 * 0.14], [wide2 * 0.82, wide2 * 0.34], [wide2 * 0.55, wide2 * 0.5], [wide2 * 0.26, wide2 * 0.585], [0, wide2 * 0.61]], 24, { tone: (y) => clamp(y / (wide2 * 0.62)) * 0.75, wave: (a) => 1 + 0.02 * sin12(a * 5 + 1), more: (y) => ({ open: 0.8 + 0.2 * clamp(y * 3), sway: 0.16, thin: 0.12 }) });
    adorn(m, [[0, 0.61], [0.26, 0.585], [0.55, 0.5], [0.82, 0.34], [0.97, 0.14], [1, 0]].map(([q, y]) => [q * wide2, y * wide2]), 6 + Math.floor(r() * 3), 0, { wave: (a) => 1 + 0.02 * sin12(a * 5 + 1), lift: 0.014 * min15(1, wide2 * 1.4), more: { sway: 0.16, open: 1 } });
    m.pop();
  },
  cactus(m, r) {
    const H = r.range(1.3, 1.9), top = H + 0.1;
    const ribs = 9, sides3 = ribs * 2;
    const column2 = (path, radius, cap2) => {
      m.color("leafDeep", "leaf");
      m.tube(path, radius, sides3, { cap: cap2, wave: (w) => 0.93 + 0.09 * cos12(w * ribs), tone: (t, w) => 0.5 + 0.5 * cos12(w * ribs), more: (t, p) => ({ open: 0.6 + 0.4 * clamp(p[1]), sway: 0.1 * pow7(clamp(p[1] / top), 1.5) }) });
    };
    const dome2 = (R2, y0, y1) => (t) => {
      const y = lerp(y0, y1, t), d = clamp((y1 - y) / R2);
      return R2 * (d >= 1 ? 1 : sqrt10(max15(0, 1 - (1 - d) * (1 - d))));
    };
    const R = r.range(0.16, 0.2), line3 = [];
    for (let i = 0; i <= 14; i++) line3.push([0, lerp(-0.12, H, 1 - pow7(1 - i / 14, 1.7)), 0]);
    m.color("leafDeep", "leaf");
    column2(line3, (t) => dome2(R, -0.12, H)(1 - pow7(1 - t, 1.7)) * (0.86 + 0.14 * clamp(t * 4)), false);
    const arms = r() < 0.75 ? 2 : 1, turn = r() * 6.28;
    for (let i = 0; i < arms; i++) {
      const a = turn + i * (PI10 + r.range(-0.4, 0.4)), y = r.range(0.45, 0.75), out = R + r.range(0.2, 0.28), tip = min15(H * 0.92, y + r.range(0.5, 0.85)), s = R * 0.62, path = [];
      for (let k = 0; k <= 5; k++) {
        const w = k / 5 * PI10 * 0.5;
        path.push([cos12(a) * (R * 0.5 + (out - R * 0.5) * sin12(w)), y + 0.17 * (1 - cos12(w)), sin12(a) * (R * 0.5 + (out - R * 0.5) * sin12(w))]);
      }
      for (let k = 1; k <= 7; k++) path.push([cos12(a) * out, lerp(y + 0.17, tip, 1 - pow7(1 - k / 7, 1.7)), sin12(a) * out]);
      column2(path, (t) => {
        const k = t * 12;
        if (k <= 5) return s;
        const q = 1 - pow7(1 - (k - 5) / 7, 1.7), h = (1 - q) * (tip - y - 0.17);
        return h >= s ? s : s * sqrt10(max15(0, 1 - pow7(1 - h / s, 2)));
      }, false);
      if (r() < 0.6) bloomOn(m, cos12(a) * out, tip - 0.015, sin12(a) * out, 0.085, r);
    }
    bloomOn(m, 0, H - 0.015, 0, 0.12, r);
  },
  // A fern shoot as tall as a tree.
  curl(m, r, rich) {
    const H = r.range(1.5, 2.1), top = H + 0.55, a = r() * 6.28, c = cos12(a), s = sin12(a), path = [], big = r.range(0.34, 0.44);
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      path.push([-c * 0.2 * sin12(t * PI10 * 0.5) * t, -0.12 + t * (H + 0.12), -s * 0.2 * sin12(t * PI10 * 0.5) * t]);
    }
    const last = path[path.length - 1], turns = 1.85, steps = Math.round(30 * max15(0.7, rich));
    const center = [last[0] + c * big, last[1], last[2] + s * big];
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, w = PI10 - t * turns * PI10 * 2, q = big * pow7(1 - t * 0.93, 1.25);
      path.push([center[0] + c * cos12(w) * q, center[1] + sin12(w) * q, center[2] + s * cos12(w) * q]);
    }
    const n = path.length - 1, thick = (t) => lerp(0.066, 0.018, pow7(t, 0.8)) * (1 + 0.8 * pow7(1 - t, 10));
    m.color("leaf", "leafLight").tube(path, thick, 8, { tone: (t, w) => clamp(t * 0.8 + 0.25 * cos12(w)), more: (t, p) => ({ open: 0.7 + 0.3 * t, sway: 0.42 * pow7(clamp(p[1] / top), 1.6), thin: 0.25 }) });
    const count = Math.round(34 * rich);
    for (let i = 0; i < count; i++) {
      const u = lerp(0.16, 0.93, i / count), k = u * n, i0 = min15(n - 1, Math.floor(k)), f = k - i0, p = [0, 1, 2].map((q) => lerp(path[i0][q], path[i0 + 1][q], f)), d = unit2([0, 1, 2].map((q) => path[i0 + 1][q] - path[i0][q]));
      const flat2 = [-s, 0, c], out = unit2(cross(d, flat2)), size = lerp(0.46, 0.1, pow7(u, 0.75)) * r.range(0.88, 1.1) * smooth(0.05, 0.3, u);
      for (const side of [-1, 1]) {
        const dir = unit2([0, 1, 2].map((q) => flat2[q] * side * 0.85 + out[q] * -0.35 + d[q] * 0.5));
        m.color(i % 3 ? "leaf" : "bloom", i % 3 ? "leafLight" : "bloomLight");
        m.leaf(p[0], p[1], p[2], dir, d, size, size * 0.42, { shine: unit2([0, 1, 2].map((q) => flat2[q] * side * 0.5 + (q === 1 ? 0.7 : 0) - out[q] * 0.3)), droop: 0.22, t0: 0.3, t1: 0.95, more: { sway: 0.42 * pow7(clamp(p[1] / top), 1.6) + 0.05, thin: 0.6, phase: r(), open: 0.9 } });
      }
    }
  },
  // A seed head of fine spokes, each with its own parasol.
  puff(m, r, rich) {
    const H = r.range(1.5, 2.2), R = r.range(0.4, 0.52), top = H + R, lean = r.range(-0.2, 0.2);
    const path = curve([0, -0.12, 0], [0, H * 0.4, 0], [lean, H * 0.7, 0], [lean * 1.2, H, 0], 7), head = path[7];
    m.color("leaf", "leafLight").tube(path, (t) => lerp(0.036, 0.022, t), 6, { tone: (t) => t, more: (t, p) => ({ sway: 0.7 * pow7(clamp(p[1] / top), 1.7), thin: 0.2 }) });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r();
      m.color("leaf", "leafLight").leaf(0, 0, 0, unit2([cos12(a), 0.55, sin12(a)]), [-sin12(a), 0, cos12(a)], r.range(0.45, 0.65), 0.14, { droop: 0.55, shine: [0, 1, 0], t0: 0.1, t1: 0.8, more: { sway: 0.06, thin: 0.5, phase: r() } });
    }
    m.color("wallDeep", "stem").push().move(...head).lathe([[0, -0.06], [0.05, -0.03], [0.055, 0.02], [0, 0.06]], 8, { tone: () => 0.5, more: { sway: 0.7 } }).pop();
    for (const d of spots(Math.round(78 * rich), r() * 6)) {
      if (d[1] < -0.86) continue;
      const len = R * r.range(0.9, 1.03), t = unit2(cross(d, abs12(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(d, t), phase = r();
      const tip = [0, 1, 2].map((q) => head[q] + d[q] * len), more = { sway: 0.75, thin: 0.8, glow: 0.25, phase, open: 1 };
      m.color("stem", "white");
      const w = 45e-4, base = [0, 1, 2].map((q) => head[q] + d[q] * 0.05);
      const ids2 = [m.dot(base[0] - t[0] * w, base[1] - t[1] * w, base[2] - t[2] * w, ...d, 0, more), m.dot(base[0] + t[0] * w, base[1] + t[1] * w, base[2] + t[2] * w, ...d, 0, more), m.dot(tip[0], tip[1], tip[2], ...d, 1, more)];
      m.tri(...ids2);
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * PI10 * 2, g = 0.085, e = [0, 1, 2].map((q) => tip[q] + (t[q] * cos12(a) + b[q] * sin12(a)) * g + d[q] * g * 0.5), s = [0, 1, 2].map((q) => (-t[q] * sin12(a) + b[q] * cos12(a)) * 0.011);
        m.tri(m.dot(tip[0], tip[1], tip[2], ...d, 0.5, more), m.dot(e[0] - s[0], e[1] - s[1], e[2] - s[2], ...d, 1, more), m.dot(e[0] + s[0], e[1] + s[1], e[2] + s[2], ...d, 1, more));
      }
    }
  },
  crystal(m, r) {
    const count = 6, turn = r() * 6.28;
    for (let i = 0; i < count; i++) {
      const main = i === 0, H = main ? r.range(1.5, 2.2) : r.range(0.55, 1.25), w = main ? r.range(0.2, 0.27) : r.range(0.1, 0.17), a = turn + i * 1.257, out = main ? 0 : r.range(0.2, 0.3), tilt = main ? r.range(-0.06, 0.06) : r.range(0.2, 0.5);
      m.push().move(cos12(a) * out, -0.14, sin12(a) * out).turnY(-a).turnZ(-tilt).turnY(r() * 3);
      m.color("crystal", "crystalLight");
      const six = (R, y, twist = 0) => Array.from({ length: 6 }, (_, k) => {
        const q = k / 6 * PI10 * 2 + twist;
        return [cos12(q) * R * (k % 2 ? 1 : 0.86), y, -sin12(q) * R * (k % 2 ? 1 : 0.86)];
      });
      const low = six(w * 0.72, 0), mid = six(w, H * 0.74), tip = [r.range(-0.3, 0.3) * w, H, r.range(-0.3, 0.3) * w];
      for (let k = 0; k < 6; k++) {
        const e = (k + 1) % 6, shade = 0.15 + 0.6 * (k * 5 % 6) / 6, more = (g) => ({ open: 0.5 + 0.5 * g, thin: 0.5, glow: 0.2 + 0.5 * (1 - g), sway: 0 });
        const ids2 = [low[k], low[e], mid[e], mid[k]].map((p) => {
          const nx = cos12((k + 0.5) / 6 * PI10 * 2), nz = -sin12((k + 0.5) / 6 * PI10 * 2);
          return m.dot(p[0], p[1], p[2], nx, 0.05, nz, shade * (p[1] > 0.1 ? 1 : 0.4), more(p[1] / H));
        });
        m.quad(...ids2);
        m.face([mid[k], mid[e], tip], clamp(shade + 0.35), more(1));
      }
      m.pop();
    }
  },
  // ————— small things —————
  bush(m, r, rich) {
    const n = 3, turn = r() * 6.28, masses = [[0, 0.16, 0, 0.36, 0.3, 0.36]];
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2.1;
      masses.push([cos12(a) * 0.26, 0.12, sin12(a) * 0.26, r.range(0.18, 0.26), r.range(0.16, 0.24), r.range(0.18, 0.26)]);
    }
    const crown2 = crownOf(masses, 0.16, -0.1);
    dress(m, crown2, [0, 0.12, 0], r, { sprays: 74 * rich, size: 0.33, flow: -1, stray: 0.7, out: 0.55, lift: 0.2, top: 0.5, low: 0, sway: 0.12, core: 0.82, coreLevel: 1, bend: 0.1 });
  },
  // Rock cut by flat planes, like a stone that has split.
  rock(m, r) {
    const planes = [];
    for (const d of spots(15, r() * 6)) planes.push([unit2([d[0] + r.bell() * 0.4, d[1] * 0.9 + r.bell() * 0.3, d[2] + r.bell() * 0.4]), r.range(0.6, 0.96)]);
    planes.push([unit2([r.bell() * 0.3, 1, r.bell() * 0.3]), r.range(0.52, 0.72)]);
    const { points, faces } = ball(2), sx = r.range(0.85, 1.25), sy = r.range(0.62, 1.05), sz = r.range(0.85, 1.15);
    const where = points.map((d) => {
      let t = 1, which = -1;
      planes.forEach(([n, h], i) => {
        const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
        if (k > 0.05 && h / k < t) {
          t = h / k;
          which = i;
        }
      });
      return { p: [d[0] * t * sx * 0.42, (d[1] * t * sy + 0.42) * 0.42, d[2] * t * sz * 0.42], n: which < 0 ? d : planes[which][0], w: which };
    });
    m.color("rock", "rockLight");
    for (const f of faces) {
      const [a, b, c] = f.map((i) => where[i]);
      const e1 = [0, 1, 2].map((k) => b.p[k] - a.p[k]), e2 = [0, 1, 2].map((k) => c.p[k] - a.p[k]), g = unit2(cross(e1, e2));
      const ids2 = [a, b, c].map((v) => {
        const n = unit2([0, 1, 2].map((k) => g[k] * 0.72 + v.n[k] * 0.28));
        return m.dot(...v.p, ...n, clamp(0.28 + g[1] * 0.42 + v.w * 37 % 10 * 0.028), { open: clamp(0.42 + v.p[1] * 1.7), sway: 0 });
      });
      m.tri(...ids2);
    }
  },
  // Daisy, tulip and bell. Each is a small clump, so a few hundred fill a meadow.
  daisy(m, r, rich) {
    clump(m, r, 3, "flowerA", "white", (m2, x, y, z, s, r2, c) => petals(m2, x, y, z, s, rich > 0.6 ? 8 : 6, 0.12, c, "flowerA", r2, 0.5, rich > 0.8));
  },
  tulip(m, r, rich) {
    clump(m, r, 3, "flowerC", "flowerC", (m2, x, y, z, s, r2, c) => cupOf(m2, x, y, z, s, c, r2, rich));
  },
  bell(m, r, rich) {
    clump(m, r, 3, "flowerB", "flowerB", (m2, x, y, z, s, r2) => petals(m2, x, y, z, s * 0.9, 5, 0.42, ["bloom", "bloomLight"], "flowerA", r2, 0.5, rich > 0.8));
  },
  reed(m, r) {
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28, d = r() * 0.14, x = cos12(a) * d, z = sin12(a) * d, H = r.range(0.42, 0.8), lean = r.range(0.05, 0.2), phase = r();
      m.color("leaf", "leafLight").leaf(x, -0.05, z, unit2([cos12(a) * lean, 1, sin12(a) * lean]), [-sin12(a), 0, cos12(a)], H, 0.035, { droop: 0.05, blunt: 0.3, shine: [cos12(a) * 0.4, 0.8, sin12(a) * 0.4], t0: 0.05, t1: 0.7, more: { sway: 0.5, thin: 0.6, phase } });
      if (i % 3 === 0) m.color("trunk", "wood").push().move(x + cos12(a) * lean * H * 0.8, H * 0.86, z + sin12(a) * lean * H * 0.8).lathe([[0, -0.072], [0.013, -0.068], [0.021, -0.052], [0.0225, 0], [0.021, 0.042], [0.013, 0.058], [4e-3, 0.064], [2e-3, 0.12]], 10, { tone: () => 0.4, more: { sway: 0.5, phase } }).pop();
    }
  },
  shell(m, r) {
    const a = r() * 6.28;
    m.color("bloomLight", "white");
    const mid = m.dot(0, 0.035, 0, 0, 1, 0, 0.8), rim2 = [];
    for (let k = 0; k < 10; k++) {
      const w = a + k / 10 * PI10 * 2, R = k % 2 ? 0.045 : 0.115;
      rim2.push(m.dot(cos12(w) * R, 0.012 + (k % 2 ? 0.012 : 0), sin12(w) * R, cos12(w) * 0.4, 0.9, sin12(w) * 0.4, k % 2 ? 0.6 : 0));
    }
    for (let k = 0; k < 10; k++) m.tri(mid, rim2[(k + 1) % 10], rim2[k]);
  },
  // A tuft of grass: a handful of broad bending blades, like brush strokes.
  tuft(m, r, rich) {
    const blades = rich > 0.8 ? 8 : 5;
    for (let i = 0; i < blades; i++) {
      const a = i / blades * PI10 * 2 + r.range(-0.5, 0.5), d = r.range(0.03, 0.3), x = cos12(a) * d, z = sin12(a) * d, H = r.range(0.62, 1.1), bend = r.range(0.25, 0.75), w = r.range(0.055, 0.085), turn = a + r.range(-0.6, 0.6), c = cos12(turn), s = sin12(turn);
      const rows = 3, tone = r();
      let before = null;
      m.color("grass", "grassLight");
      for (let j = 0; j <= rows; j++) {
        const u = j / rows, k = j === rows ? 0 : j === 0 ? 0.7 : 1 - u * 0.35, off = bend * u * u * 0.5, y = u * H * (1 - 0.18 * bend * u);
        const more = { open: 0.5 + 0.5 * u, sway: u * u * 0.9, thin: 0.6, phase: tone };
        if (j === rows) {
          const tip = m.dot(x + c * off, y, z + s * off, c * 0.25, 0.95, s * 0.25, 0.75, more);
          m.tri(before[0], before[1], tip);
          break;
        }
        const now = [m.dot(x + c * off + s * w * k, y, z + s * off - c * w * k, s * 0.25 + c * 0.15, 0.95, -c * 0.25 + s * 0.15, u * 0.75, more), m.dot(x + c * off - s * w * k, y, z + s * off + c * w * k, -s * 0.25 + c * 0.15, 0.95, c * 0.25 + s * 0.15, u * 0.75, more)];
        if (before) m.quad(before[0], before[1], now[1], now[0]);
        before = now;
      }
    }
  }
};
function bloomOn(m, x, y, z, size, r) {
  petals(m, x, y, z, size, 7, 0.7, ["bloom", "bloomLight"], "flowerA", r, 0.1);
}
function petals(m, x, y, z, size, count, lift, colors, middle, r, sway = 0.5, fine = false) {
  const turn = r() * 6.28, phase = r();
  for (let i = 0; i < count; i++) {
    const a = turn + i / count * PI10 * 2, dir = unit2([cos12(a), lift, sin12(a)]);
    m.color(colors[0], colors[1]).petal(x + cos12(a) * size * 0.1, y, z + sin12(a) * size * 0.1, dir, [-sin12(a), 0, cos12(a)], size * (0.94 + 0.12 * r()), size * min15(0.66, 4.4 / count), { fine, cup: 0.07, droop: 0.12 + 0.1 * r(), shine: [cos12(a) * 0.3, 0.9, sin12(a) * 0.3], t0: 0, t1: 0.9, more: { open: 1, sway, thin: 0.75, phase } });
  }
  m.color(middle, middle).push().move(x, y - size * 0.02, z).lathe(fine ? [[size * 0.25, 0], [size * 0.23, size * 0.09], [size * 0.13, size * 0.165], [0, size * 0.185]] : [[size * 0.25, 0], [size * 0.2, size * 0.13], [0, size * 0.18]], fine ? 9 : 6, { more: { sway, phase, open: 0.95 } }).pop();
}
function cupOf(m, x, y, z, size, colors, r, rich = 1) {
  const turn = r() * 6.28, phase = r();
  m.color(colors[0], colors[1]);
  cup(m, x, y - size * 0.06, z, [x, 1, z], turn, size * 1.06, { count: rich > 0.8 ? 6 : rich > 0.6 ? 5 : 3, rows: rich > 0.8 ? 3 : 2, open: r.range(0.1, 0.7), flare: r.range(0, 0.4), tip: 0.5, more: { open: 1, sway: 0.5, thin: 0.7, phase }, tones: [0, 0.8] });
}
function clump(m, r, count, a, b, head) {
  const palettes = [[a, b === "white" ? "white" : b], ["flowerB", "white"], ["flowerA", "white"], ["flowerC", "bloomLight"]];
  const colors = b === "white" ? ["flowerB", "white"] : palettes[r.int(palettes.length)];
  for (let i = 0; i < count; i++) {
    const w = i / count * PI10 * 2 + r(), d = i ? r.range(0.07, 0.13) : 0.02, x = cos12(w) * d, z = sin12(w) * d, H = r.range(0.16, 0.34), size = r.range(0.075, 0.105), tx = x * 1.5, tz = z * 1.5, phase = r();
    m.color("leafDeep", "leaf").tube([[x, -0.04, z], [lerp(x, tx, 0.4), H * 0.5, lerp(z, tz, 0.4)], [tx, H, tz]], () => 7e-3, 3, { cap: false, tone: (t) => t, more: (t) => ({ sway: 0.5 * t * t, phase, open: 0.6 + 0.4 * t }) });
    m.color("leaf", "leafLight").leaf(x, 0, z, unit2([cos12(w + 1), 0.9, sin12(w + 1)]), [-sin12(w + 1), 0, cos12(w + 1)], H * 0.75, 0.045, { droop: 0.25, shine: [0, 1, 0], t0: 0, t1: 0.7, more: { sway: 0.12, thin: 0.5, phase } });
    head(m, tx, H, tz, size, r, colors);
  }
}
var finished2 = /* @__PURE__ */ new Map();
function plant(kind, variant = 0, rich = 1) {
  const key = `${kind} ${variant} ${rich}`;
  if (!finished2.has(key)) {
    const m = new Model(`${kind}-${variant + 1}`);
    makers2[kind](m, randomFrom(`plant ${kind} ${variant}`), rich, variant);
    finished2.set(key, m.done());
  }
  return finished2.get(key);
}
var plantKinds = Object.keys(makers2);

// src/core/carpentry.js
var { sin: sin13, cos: cos13, PI: PI11, hypot: hypot14, max: max16, min: min16, pow: pow8, abs: abs13 } = Math;
var sub2 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var cross2 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function sheet(m, points, out, tone = 0, more) {
  const n = cross2(sub2(points[1], points[0]), sub2(points[2], points[0]));
  return m.face(n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? points.slice().reverse() : points, tone, more);
}
function slab2(m, outline, z0, z1, { front = 0.5, side = 0.2, more } = {}) {
  sheet(m, outline.map(([x, y]) => [x, y, z1]), [0, 0, 1], front, more);
  const cx = outline.reduce((s, p) => s + p[0], 0) / outline.length, cy = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length], mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
    let nx = q[1] - p[1], ny = p[0] - q[0];
    if (nx * mx + ny * my < 0) {
      nx = -nx;
      ny = -ny;
    }
    sheet(m, [[p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0]], [nx, ny, 0], side, more);
  });
  return m;
}
var arch = (w, h, steps = 7, y = 0) => {
  const r = w / 2, out = [[-r, y], [r, y]];
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * PI11;
    out.push([cos13(a) * r, y + h - r + sin13(a) * r]);
  }
  return out;
};
function door(m, x, y, z, { w = 0.25, h = 0.44, face = 0, color = "roofAlt", frame = "stone" } = {}) {
  m.push().move(x, y, z).turnY(face);
  m.color(frame, `${frame === "stone" ? "stoneLight" : frame === "wood" ? "woodLight" : "wallDeep"}`);
  const r = w / 2 + 0.028, n = 9;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * PI11, a1 = (i + 0.86) / n * PI11, o = r + 0.032, c = h - w / 2;
    slab2(m, [[cos13(a0) * r, c + sin13(a0) * r], [cos13(a0) * o, c + sin13(a0) * o], [cos13(a1) * o, c + sin13(a1) * o], [cos13(a1) * r, c + sin13(a1) * r]], -0.01, 0.032, { front: i * 0.37 % 1, side: 0 });
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const y0 = k * (h - w / 2) / 3, y1 = (k + 0.9) * (h - w / 2) / 3;
    slab2(m, [[s * r, y0], [s * (r + 0.032), y0], [s * (r + 0.032), y1], [s * r, y1]], -0.01, 0.032, { front: (k * 0.31 + 0.2) % 1, side: 0 });
  }
  m.color(color, color === "roofAlt" ? "roofAlt" : "woodLight");
  slab2(m, arch(w, h), -0.01, 0.014, { front: 0.2, side: 0 });
  m.color(color, "dark");
  for (const q of [-0.055, 0, 0.055]) slab2(m, [[q - 3e-3, 0.02], [q + 3e-3, 0.02], [q + 3e-3, h - 0.07 - abs13(q) * 0.5], [q - 3e-3, h - 0.07 - abs13(q) * 0.5]], 0.012, 0.0165, { front: 0.4, side: 0.4 });
  m.color("glow", "metal").push().move(w * 0.3, h * 0.42, 0.018).lathe([[0, -0.012], [0.012, 0], [0, 0.012]], 6, { tone: () => 0.6 }).pop();
  m.color("stone", "stoneLight").push().move(0, -0.07, 0.07).box(w + 0.14, 0.085, 0.15, 0.02, { tone: (y2) => y2 }).pop();
  m.pop();
}
function pane(m, x, y, z, { w = 0.17, h = 0.2, face = 0, shutters = true, sill = true, round: round16 = false, color = "roofAlt" } = {}) {
  m.push().move(x, y, z).turnY(face);
  const outline = round16 ? Array.from({ length: 12 }, (_, i) => [cos13(i / 12 * PI11 * 2) * w * 0.5, h / 2 + sin13(i / 12 * PI11 * 2) * w * 0.5]) : arch(w, h, 6);
  m.color("glow");
  slab2(m, outline, -0.01, 6e-3, { front: 0, side: 0, more: { glow: 0.55, open: 1 } });
  m.color("wood", "woodLight");
  const bar = (x0, y0, x1, y1, d = 0.022) => slab2(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], -5e-3, d, { front: 0.55, side: 0.1 });
  bar(-7e-3, 0, 7e-3, h - 4e-3, 0.016);
  bar(-w / 2, h * 0.5 - 7e-3, w / 2, h * 0.5 + 7e-3, 0.016);
  const edge = outline.length;
  for (let i = 0; i < edge; i++) {
    const p = outline[i], q = outline[(i + 1) % edge], l = hypot14(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l * 0.018, ny = -(q[0] - p[0]) / l * 0.018;
    slab2(m, [[p[0], p[1]], [p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0], q[1]]], -5e-3, 0.024, { front: 0.6, side: 0.15 });
  }
  if (sill) m.push().move(0, -0.035, 0.02).box(w + 0.07, 0.03, 0.06, 8e-3, { tone: () => 0.7 }).pop();
  if (shutters) for (const s of [-1, 1]) {
    m.color(color, color).push().move(s * (w * 0.5 + 0.052), 0, 0.012).turnY(s * 0.22).box(0.072, h * 0.92, 0.014, 4e-3).pop();
    m.color(color, "dark");
    for (let k = 0; k < 4; k++) m.push().move(s * (w * 0.5 + 0.052), h * (0.12 + k * 0.2), 0.022).turnY(s * 0.22).box(0.05, 8e-3, 8e-3, 1e-3, { tone: () => 0.35 }).pop();
  }
  m.pop();
}
function flowerBox(m, x, y, z, face, w, r) {
  m.push().move(x, y, z).turnY(face);
  m.color("wood", "woodLight").push().move(0, -0.1, 0.05).box(w, 0.055, 0.07, 0.01, { tone: (q) => q }).pop();
  for (let i = 0; i < 6; i++) {
    const px = lerp(-w * 0.42, w * 0.42, i / 5), py = -0.04 + r() * 0.02, pz = 0.05 + r() * 0.03, s = r.range(0.022, 0.034);
    m.color("leaf", "leafLight").leaf(px, py - 0.02, pz, [r.bell() * 0.5, 0.5, 0.7], [1, 0, 0], 0.07, 0.03, { t0: 0.2, t1: 0.8, shine: [0, 0.8, 0.6] });
    m.color(i % 2 ? "flowerC" : "flowerA", i % 2 ? "bloomLight" : "white").push().move(px, py + 0.01, pz).lathe([[s * 0.4, -s * 0.5], [s, 0], [s * 0.5, s * 0.6], [0, s * 0.7]], 6, { tone: (q) => q * 12, more: { thin: 0.4 } }).pop();
  }
  m.pop();
}
function gable(m, { w, d, y, high, overX = 0.12, overZ = 0.14, rows = 5, cols = 6, colors = ["roof", "roofLight"], swing = 0.07, random, trim = "woodLight", curve: curve2 = 1.18 }) {
  const X = w / 2 + overX, Z = d / 2 + overZ, drop = high * overZ / (d / 2) * 0.72;
  const S = (u, v, side, lift = 0) => {
    const rise = lerp(-drop, high, v < 0 ? v * 0.6 : pow8(v, curve2)), yy = y + rise + swing * u * u * (0.35 + 0.65 * v);
    const n = [0, 0.75, side * 0.66];
    return [u * X * (1 + 0.03 * v), yy + n[1] * lift, side * Z * (1 - v) + n[2] * lift];
  };
  for (const side of [1, -1]) {
    m.color(...colors);
    for (let k = 0; k < rows; k++) {
      const v0 = k / rows, v1 = min16(1, (k + 1.12) / rows), shift2 = k % 2 ? 0.5 : 0;
      for (let c = 0; c < cols + (shift2 ? 1 : 0); c++) {
        const u0 = max16(-1, (c - shift2) / cols * 2 - 1), u1 = min16(1, (c + 1 - shift2) / cols * 2 - 1);
        if (u1 - u0 < 0.02) continue;
        const t = clamp(0.16 + random() * 0.55 + v0 * 0.15), sag = random() * 0.012, q = 0.012;
        const a = S(u0 + q, v0 - 0.012 * random(), side, 0.036 + sag), b = S(u1 - q, v0 - 0.012 * random(), side, 0.036 + sag), e = S(u1 - q, v1, side, 0.012), f = S(u0 + q, v1, side, 0.012);
        sheet(m, [a, b, e, f], [0, 0.75, side * 0.66], (p, i) => clamp(t + (i < 2 ? 0.12 : -0.12)), { open: 1 });
        const a2 = S(u0 + q, v0, side, -4e-3), b2 = S(u1 - q, v0, side, -4e-3);
        sheet(m, [a2, b2, b, a], [0, -0.3, side], 0, { open: 0.7 });
      }
    }
    m.color("wood", "trunk");
    for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) {
      const u0 = e / 2 - 1, u1 = u0 + 0.5;
      sheet(m, [S(u0, k / 3, side, -0.022), S(u1, k / 3, side, -0.022), S(u1, (k + 1) / 3, side, -0.022), S(u0, (k + 1) / 3, side, -0.022)], [0, -0.7, -side * 0.6], 0.5, { open: 0.5 });
    }
    m.color(trim, "wall");
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) {
      const v0 = k / 4, v1 = (k + 1) / 4, p = S(e, v0, side, 0.045), q = S(e, v1, side, 0.045), g = 0.075, o = e * 0.026;
      const P = [p[0] + o, p[1], p[2]], Q = [q[0] + o, q[1], q[2]];
      sheet(m, [P, Q, [Q[0], Q[1] - g, Q[2]], [P[0], P[1] - g, P[2]]], [e, 0, 0], 0.35);
      sheet(m, [P, Q, [Q[0] - o * 2, Q[1], Q[2]], [P[0] - o * 2, P[1], P[2]]], [0, 1, side * 0.6], 0.6);
      if (k === 0) sheet(m, [P, [P[0], P[1] - g, P[2]], [P[0] - o * 2, P[1] - g, P[2]], [P[0] - o * 2, P[1], P[2]]], [0, 0, side], 0.2);
    }
  }
  const ridge = [];
  for (let i = 0; i <= 6; i++) {
    const u = i / 6 * 2 - 1, p = S(u, 1, 1, 0);
    ridge.push([p[0] * 1.02, p[1] + 0.022, 0]);
  }
  m.color(colors[0], colors[1]).tube(ridge, () => 0.034, 6, { tone: (t, a) => 0.35 + 0.3 * sin13(a) });
  return S;
}
function walls(m, w, d, h, high, { colors = ["wall", "wallDeep"], foot = 0.03 } = {}) {
  m.color(...colors);
  const X = w / 2, Z = d / 2, f = foot, tone = (p) => clamp(0.62 - p[1] / h * 0.75) * 0.8 + (p[1] > h * 0.92 ? 0.12 : 0), more = { open: 0.92 };
  for (const s of [1, -1]) {
    sheet(m, [[-X - f, 0, s * (Z + f)], [X + f, 0, s * (Z + f)], [X, h, s * Z], [-X, h, s * Z]], [0, 0, s], tone, more);
    sheet(m, [[s * (X + f), 0, -Z - f], [s * (X + f), 0, Z + f], [s * X, h, Z], [s * X, h + high * 0.96, 0], [s * X, h, -Z]], [s, 0, 0], tone, more);
  }
}
function stones(m, w, d, random, y = 0.1, deep = 0.45) {
  m.color("stone", "stoneLight").push().move(0, -deep, 0).box(w, deep + y, d, 0.035, { tone: (q, p) => clamp(q * 0.7 + 0.1 * sin13(p[0] * 19 + p[2] * 23)) }).pop();
}

// src/core/props-more.js
var { sin: sin14, cos: cos14, PI: PI12, hypot: hypot15, max: max17, min: min17, pow: pow9, abs: abs14, floor: floor8, round: round6, sqrt: sqrt11 } = Math;
var TAU3 = PI12 * 2;
var rim = (n, f, turn = 0) => {
  for (let i = 0; i < n; i++) f(turn + i / n * TAU3, i);
};
function swept(m, eave, inner, y0, y1, { swing = 0.09, colors = ["roof", "roofLight"], rows = 6, across: across2 = 12, trim = "woodLight", thick = 0.035 } = {}) {
  const at2 = (u, v, drop = 0) => {
    const h = lerp(eave, inner, v), out = 1 + 0.05 * pow9(abs14(u), 4) * (1 - v);
    return [u * h * out, y0 + (y1 - y0) * pow9(v, 1.55) + swing * pow9(abs14(u), 3.2) * pow9(1 - v, 1.6) - drop, h * out];
  };
  for (let side = 0; side < 4; side++) {
    m.push().turnY(side * PI12 / 2);
    const grid3 = (drop, flip, tone, more) => {
      const ids2 = [];
      for (let j = 0; j <= rows; j++) {
        const v = j / rows, row = [];
        for (let i = 0; i <= across2; i++) {
          const u = i / across2 * 2 - 1, p = at2(u, v, drop), a = at2(u, min17(1, v + 0.05), drop), b = at2(u, max17(0, v - 0.05), drop), dy = a[1] - b[1], dz = a[2] - b[2], l = hypot15(dy, dz) || 1, s = flip ? -1 : 1;
          row.push(m.dot(p[0], p[1], p[2], 0, -dz / l * s, dy / l * s, tone(u, v, i), more));
        }
        ids2.push(row);
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < across2; i++) flip ? m.quad(ids2[j][i], ids2[j + 1][i], ids2[j + 1][i + 1], ids2[j][i + 1]) : m.quad(ids2[j][i], ids2[j][i + 1], ids2[j + 1][i + 1], ids2[j + 1][i]);
    };
    m.color(...colors);
    grid3(0, false, (u, v, i) => clamp(0.22 + v * 0.3 + i % 2 * 0.3), { open: 1 });
    m.color("wood", "trunk");
    grid3(thick, true, (u, v) => 0.3 + 0.4 * v, { open: 0.45 });
    m.color(trim, "wall");
    for (let i = 0; i < across2; i++) {
      const a = at2(i / across2 * 2 - 1, 0), b = at2((i + 1) / across2 * 2 - 1, 0), k = thick;
      sheet(m, [a, b, [b[0], b[1] - k, b[2]], [a[0], a[1] - k, a[2]]], [0, 0, 1], 0.4);
    }
    m.color(colors[0], colors[1]).tube(Array.from({ length: rows + 1 }, (_, j) => {
      const p = at2(1, j / rows);
      return [p[0], p[1] + 0.012, p[2]];
    }), (t) => lerp(0.028, 0.02, t), 5, { tone: () => 0.75 });
    m.pop();
  }
}
var hood = (m, r, y, h, { colors = ["roofAlt", "roofAlt"], sides: sides3 = 14, bell = 0.5 } = {}) => {
  m.color(...colors).lathe([[r * 0.72, y + 0.01], [r, y - 0.02, 1], [r * lerp(0.86, 0.72, bell), y + h * 0.12], [r * lerp(0.6, 0.42, bell), y + h * 0.42], [r * lerp(0.3, 0.17, bell), y + h * 0.75], [r * 0.05, y + h * 0.97], [0, y + h]], sides3, { tone: (q) => clamp(0.15 + (q - y) / h * 0.7), wave: (a) => 1 + 0.018 * cos14(a * sides3 * 0.5) });
};
var post = (m, x, z, y0, y1, r, tone = 0.4, sides3 = 7) => m.push().move(x, 0, z).lathe([[r, y0], [r, y1 - r * 0.6], [r * 0.6, y1], [0, y1 + r * 0.2]], sides3, { tone: () => tone }).pop();
var green = (m, x, y, z, s, r, out = [0, 1, 0], bloom = 0.35, n = 12) => {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU3, e = r.range(-0.2, 1), d = [cos14(a) * 0.8 + out[0] * 0.7, e * 0.7 + out[1] * 0.6, sin14(a) * 0.8 + out[2] * 0.7], l = hypot15(...d) || 1, D = d.map((v) => v / l), side = [-D[2], 0, D[0]], q = hypot15(...side) || 1, flower = r() < bloom;
    m.color(flower ? "bloom" : "leaf", flower ? "bloomLight" : "leafLight").leaf(x + D[0] * s * 0.25, y + D[1] * s * 0.25, z + D[2] * s * 0.25, D, side.map((v) => v / q), s * r.range(0.6, 1), s * (flower ? 0.6 : 0.42), { fold: 0.12, droop: 0.25, blunt: flower ? 0.6 : 0.42, shine: [D[0] * 0.5, 0.8, D[2] * 0.5], t0: 0.1, t1: 0.9, more: { sway: 0.12, thin: 0.5, phase: r() } });
  }
};
var moreProps = {
  observatory(m) {
    const sides3 = 20, R = 0.56, H = 0.82;
    m.color("stone", "stoneLight").lathe([[0.74, -0.5], [0.74, 0.05, 1], [0.66, 0.1, 1], [0.5, 0.1]], sides3, { tone: (y, q, a) => clamp(0.35 + 0.4 * sin14(a * 9)) });
    m.color("wall", "wallDeep").lathe([[R + 0.03, 0.08], [R, 0.3], [R - 0.02, H]], sides3, { tone: (y) => clamp(0.5 - y * 0.5), more: { open: 0.95 } });
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU3 + 0.314;
      m.color("wallDeep", "wall").push().turnY(-a).move(R - 5e-3, 0.1, 0).box(0.05, H - 0.1, 0.07, 0.012, { tone: (y) => 0.3 + 0.5 * y }).pop();
    }
    m.color("wood", "woodLight").lathe([[0.5, H - 0.04], [0.7, H + 0.01, 1], [0.7, H + 0.05, 1], [0.48, H + 0.05]], sides3, { tone: (y) => y > H + 0.04 ? 0.7 : 0.15 });
    m.color("metal", "dark");
    rim(20, (a) => post(m, cos14(a) * 0.67, sin14(a) * 0.67, H + 0.05, H + 0.19, 9e-3, 0.5, 4));
    m.tube(Array.from({ length: 25 }, (_, i) => [cos14(i / 24 * TAU3) * 0.67, H + 0.19, sin14(i / 24 * TAU3) * 0.67]), () => 0.011, 5, { tone: () => 0.4, cap: false });
    const D = 0.52, y0 = H + 0.05, gap = 0.3, prof = Array.from({ length: 9 }, (_, i) => {
      const a = i / 8 * PI12 * 0.5;
      return [cos14(a) * D + (i === 8 ? 0.012 : 0), y0 + 0.07 + sin14(a) * D];
    });
    m.color("metal", "stoneLight").lathe([[D + 0.02, y0], [D + 0.02, y0 + 0.07, 1], [D - 0.05, y0 + 0.07]], sides3, { tone: () => 0.5 });
    m.color("dark", "deep").lathe(prof.map(([q, y]) => [q * 0.93, lerp(y0 + 0.07, y, 0.93)]), 16, { tone: (y) => clamp((y - y0) * 0.9), more: { open: 0.6 } });
    m.color("roofAlt", "roofAlt").lathe(prof, 22, { from: PI12 / 2 + gap, to: PI12 / 2 - gap + TAU3, tone: (y, q, a) => clamp(0.3 + 0.12 * cos14(a * 11)) });
    m.color("woodLight", "wall");
    for (const s of [-1, 1]) m.tube(prof.slice(0, 8).map(([q, y]) => [cos14(PI12 / 2 + s * gap) * q * 1.01, y, sin14(PI12 / 2 + s * gap) * q * 1.01]), () => 0.022, 6, { tone: () => 0.4 });
    m.push().move(0, y0 + 0.2, 0.1).turnX(PI12 / 2 - 0.78);
    m.color("metal", "stoneLight").lathe([[0, -0.16], [0.085, -0.16, 1], [0.085, 0.3, 1], [0.105, 0.3, 1], [0.105, 0.36, 1], [0.11, 0.7], [0.128, 0.72, 1], [0.128, 0.78, 1], [0.1, 0.78, 1], [0.1, 0.72], [0, 0.72]], 14, { tone: (y) => y > 0.71 ? 0.9 : 0.35 });
    m.color("roof", "roofLight").lathe([[0.112, 0.5], [0.117, 0.51, 1], [0.12, 0.57, 1], [0.115, 0.58]], 14, { tone: () => 0.4 });
    m.color("shallow", "white").lathe([[0.098, 0.735], [0, 0.755]], 12, { tone: () => 0.5, more: { glow: 0.3 } }).pop();
    door(m, 0, 0.1, R + 5e-3, { w: 0.24, h: 0.44, color: "roofAlt" });
    for (const a of [1.2, -1.2, 2.5, -2.5]) pane(m, sin14(a) * (R - 0.022), 0.34, cos14(a) * (R - 0.022), { face: a, w: 0.15, h: 0.24, shutters: false });
    m.color("stone", "stoneLight");
    for (let i = 0; i < 2; i++) m.push().move(0, -0.12 - i * 0.05, R + 0.2 + i * 0.1).box(0.44, 0.17, 0.12, 0.015, { tone: (y) => y }).pop();
  },
  pagoda(m, r) {
    m.color("stone", "stoneLight").push().move(0, -0.5, 0).box(1.5, 0.62, 1.5, 0.04, { tone: (y2, p) => clamp(0.3 + y2 * 0.5 + 0.1 * sin14(p[0] * 9)) }).pop();
    for (let i = 0; i < 2; i++) m.push().move(0, -0.2, 0.78 + i * 0.11).box(0.5, 0.26 - i * 0.07, 0.13, 0.015, { tone: (y2) => 0.3 + y2 * 0.6 }).pop();
    let y = 0.12;
    const tiers2 = [[0.44, 0.52, 0.84, 0.25], [0.35, 0.4, 0.68, 0.22], [0.26, 0.36, 0.54, 0.4]];
    tiers2.forEach(([w, h, eave, rise], k) => {
      m.push().move(0, y, 0);
      m.color("wall", "wallDeep").box(w * 2 - 0.04, h + 0.04, w * 2 - 0.04, 6e-3, { tone: (q) => 0.55 - q * 0.5 });
      m.color("roof", "roofLight");
      for (const x of [-1, 1]) for (const z of [-1, 1]) post(m, x * w, z * w, 0, h + 0.02, 0.034, 0.25, 8);
      for (let q = 0; q < 4; q++) {
        m.push().turnY(q * PI12 / 2);
        for (const v of [0.02, h - 0.05]) m.push().move(0, v, w - 0.01).box(w * 2, 0.045, 0.045, 8e-3, { tone: () => 0.35 }).pop();
        m.pop();
      }
      if (k) {
        m.color("wood", "woodLight");
        for (let q = 0; q < 4; q++) {
          m.push().turnY(q * PI12 / 2).move(0, 0.13, w + 0.09).box(w * 2 + 0.2, 0.02, 0.02, 3e-3, { tone: () => 0.6 });
          for (let i = -2; i <= 2; i++) m.push().move(i / 2 * (w + 0.09), -0.13, 0).box(0.018, 0.14, 0.018, 3e-3, { tone: () => 0.4 }).pop();
          m.pop();
        }
        m.push().move(0, -0.01, 0).box(w * 2 + 0.24, 0.025, w * 2 + 0.24, 6e-3, { tone: () => 0.7 }).pop();
      }
      if (k) {
        for (let q = 0; q < 4; q++) pane(m, [0, w - 0.02, 0, -w + 0.02][q], 0.1, [w - 0.02, 0, -w + 0.02, 0][q], { face: q * PI12 / 2, w: 0.2 - k * 0.03, h: h * 0.52, shutters: false, sill: false });
      } else {
        door(m, 0, 0, w - 0.018, { w: 0.24, h: 0.42, color: "wood", frame: "wood" });
        for (let q = 1; q < 4; q++) pane(m, [0, w - 0.02, 0, -w + 0.02][q], 0.15, [w - 0.02, 0, -w + 0.02, 0][q], { face: q * PI12 / 2, w: 0.24, h: 0.24, shutters: false });
        for (const s of [-1, 1]) pane(m, s * 0.29, 0.17, w - 0.02, { w: 0.13, h: 0.2, shutters: false, sill: false });
      }
      swept(m, eave, k < 2 ? tiers2[k + 1][0] * 0.98 : 0.03, h, h + rise, { swing: 0.11, colors: ["roofAlt", "roofAlt"], rows: k < 2 ? 5 : 7 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.color("metal", "dark").tube([[x * eave * 0.985, h + 0.075, z * eave * 0.985], [x * eave * 0.98, h - 0.02, z * eave * 0.98]], () => 75e-4, 4, { cap: false, tone: () => 0.3 });
      m.color("glow", "glow");
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.push().move(x * eave * 0.98, h - 0.02, z * eave * 0.98).lathe([[0, -0.1], [0.032, -0.08], [0.036, -0.03], [0.012, 0], [0, 5e-3]], 7, { more: { glow: 0.7, sway: 0.1 } }).pop();
      m.pop();
      y += h + rise;
    });
    m.color("metal", "glow").push().move(0, y - 0.03, 0).lathe([[0.05, 0], [0.03, 0.05], [0.055, 0.08], [0.02, 0.11], [0.045, 0.14], [0.016, 0.17], [0.036, 0.2], [0.012, 0.23], [0.01, 0.34], [0, 0.38]], 8, { tone: () => 0.35 }).pop();
  },
  carousel(m) {
    const n = 24;
    m.color("stone", "stoneLight").lathe([[0.92, -0.4], [0.92, 0.04, 1], [0.84, 0.08, 1], [0, 0.08]], n, { tone: (y, q, a) => q > 0.8 ? clamp(0.4 + 0.3 * sin14(a * 12)) : 0.7 });
    m.color("wood", "woodLight").push().move(0, -0.06, 0.95).box(0.42, 0.09, 0.14, 0.015, { tone: (y) => y }).pop();
  },
  // The part of the carousel that turns, around y.
  ride(m) {
    const n = 24, R = 0.76, top = 1.02;
    m.color("wood", "woodLight").lathe([[0.2, 0], [R, 0, 1], [R, 0.05, 1], [0, 0.05]], n, { tone: (y, q, a) => q > R - 0.01 && y < 0.05 ? 0.2 : 0.55 + 0.12 * sin14(a * 24) });
    m.color("wall", "white").lathe([[0.2, 0.05], [0.15, 0.12], [0.13, 0.5], [0.15, 0.86], [0.24, top]], 12, { tone: (y) => 0.2 + y * 0.4 });
    rim(6, (a) => pane(m, cos14(a) * 0.125, 0.32, sin14(a) * 0.125, { face: PI12 / 2 - a, w: 0.09, h: 0.2, shutters: false, sill: false }));
    const S = 16;
    for (let i = 0; i < S; i++) {
      const a = i / S * TAU3, b = (i + 1) / S * TAU3, c = i % 2;
      m.color(c ? "white" : "roof", c ? "wall" : "roofLight").lathe([[R + 0.09, top], [R * 0.72, top + 0.13], [R * 0.36, top + 0.25], [0.05, top + 0.42]], 2, { from: a, to: b, tone: (y) => clamp((y - top) * 1.6) });
      const mid = (a + b) / 2, q = R + 0.09, P = (w, y) => [cos14(w) * q, y, sin14(w) * q];
      sheet(m, [P(a, top + 4e-3), P(b, top + 4e-3), P(lerp(mid, b, 0.86), top - 0.06), P(lerp(mid, b, 0.45), top - 0.1), P(lerp(mid, a, 0.45), top - 0.1), P(lerp(mid, a, 0.86), top - 0.06)], [cos14(mid), 0, sin14(mid)], 0.2);
      sheet(m, [P(a, top + 4e-3), P(b, top + 4e-3), P(lerp(mid, b, 0.86), top - 0.06), P(lerp(mid, b, 0.45), top - 0.1), P(lerp(mid, a, 0.45), top - 0.1), P(lerp(mid, a, 0.86), top - 0.06)].map(([x, y, z]) => [x * 0.99, y, z * 0.99]), [-cos14(mid), 0, -sin14(mid)], 0.6, { open: 0.6 });
      m.color("glow").push().move(cos14(a) * (R + 0.1), top + 0, sin14(a) * (R + 0.1)).lathe([[0, -0.022], [0.02, 0], [0, 0.022]], 6, { more: { glow: 1 } }).pop();
    }
    m.color("wood", "trunk").lathe([[0.1, top + 0.36], [R + 0.07, top - 0.012]], n, { tone: () => 0.6, more: { open: 0.5 } });
    m.color("metal", "glow").push().move(0, top + 0.4, 0).lathe([[0.045, 0], [0.018, 0.05], [0.05, 0.1], [0, 0.17]], 8, { tone: () => 0.6 }).pop();
    const moon = (() => {
      const out = [], k = 9;
      for (let i = 0; i <= k; i++) {
        const w = PI12 * 1.12 + i / k * PI12 * 0.94;
        out.push([cos14(w) * 0.15, sin14(w) * 0.15 + 0.03]);
      }
      for (let i = k; i >= 0; i--) {
        const w = PI12 * 1.12 + i / k * PI12 * 0.94;
        out.push([cos14(w) * 0.115, sin14(w) * 0.085 + 0.055]);
      }
      return out;
    })();
    rim(8, (a, i) => {
      const y = i % 2 ? 0.34 : 0.42, q = 0.56, x = cos14(a) * q, z = sin14(a) * q;
      m.color("metal", "stoneLight");
      post(m, x, z, 0.05, top + 0.05, 0.011, 0.7, 6);
      m.push().move(x, y, z).turnY(-a + PI12 / 2);
      m.color(["roof", "flowerA", "roofAlt", "bloom"][i % 4], ["roofLight", "white", "roofAlt", "bloomLight"][i % 4]);
      if (i % 2) {
        const pts = [];
        for (let k = 0; k < 10; k++) {
          const w = PI12 / 2 + k / 10 * TAU3, s = k % 2 ? 0.066 : 0.135;
          pts.push([cos14(w) * s, sin14(w) * s]);
        }
        for (const s of [1, -1]) for (let k = 0; k < 10; k++) {
          const p = pts[k], g = pts[(k + 1) % 10];
          sheet(m, [[0, 0, s * 0.05], [p[0], p[1], 0], [g[0], g[1], 0]], [p[0] + g[0], p[1] + g[1], s * 0.5], 0.3 + k % 2 * 0.3);
        }
      } else for (let k = 0; k < 9; k++) {
        const A = moon[k], B = moon[k + 1], C = moon[19 - k - 1], E = moon[19 - k], t = 0.035 * sin14((k + 0.5) / 9 * PI12) + 0.018;
        slabQuad(m, A, B, C, E, t);
      }
      m.pop();
    });
  },
  mushroomhouse(m, r) {
    const n = 18;
    m.color("stone", "stoneLight").lathe([[0.62, -0.5], [0.6, 0], [0.54, 0.04]], n, { wave: (a) => 1 + 0.05 * sin14(a * 7), tone: (y, q, a) => clamp(0.4 + 0.4 * sin14(a * 7)) });
    m.color("stem", "wallDeep").lathe([[0.55, 0], [0.56, 0.14], [0.5, 0.36], [0.41, 0.6], [0.36, 0.8]], n, { wave: (a, y) => 1 + 0.02 * sin14(a * 5 + y * 3), tone: (y, q, a) => clamp(0.4 - y * 0.35 + 0.08 * sin14(a * 11)), more: { open: 0.92 } });
    cap(m, 0, 0.72, 0, 0.96, 0.74, r, 0.06);
    m.color("stem", "capLight").lathe([[0.36, 0.62], [0.5, 0.575, 1], [0.38, 0.67]], n, { wave: (a) => 1 + 0.07 * sin14(a * 9), tone: () => 0.2, more: { open: 0.75 } });
    door(m, 0, 0.03, 0.535, { w: 0.25, h: 0.43, color: "roofAlt", frame: "wood" });
    for (const [a, y] of [[0.95, 0.3], [-0.95, 0.3], [2.4, 0.34], [-2.4, 0.34]]) {
      const q = lerp(0.56, 0.41, clamp((y + 0.05) / 0.6));
      pane(m, sin14(a) * q * 0.985, y, cos14(a) * q * 0.985, { face: a, w: 0.17, h: 0.17, round: true, shutters: false, sill: false });
    }
    m.push().move(0, 1.15, 0.5).turnX(PI12 / 2);
    m.color("stem", "wallDeep").lathe([[0.135, -0.1], [0.135, 0.335], [0.12, 0.355, 1], [0, 0.355]], 16, { tone: (y) => 0.35 - 0.6 * y });
    m.color("cap", "capLight").lathe([[0.146, -0.1], [0.15, 0.1], [0.168, 0.385, 1], [0.148, 0.395, 1], [0.14, 0.3]], 14, { from: PI12 * 0.96, to: PI12 * 2.04, tone: (y) => clamp(y * 2.4 - 0.2) });
    m.pop();
    pane(m, 0, 1.15, 0.858, { w: 0.18, h: 0.18, round: true, shutters: false, sill: false });
    m.color("stone", "stoneLight").push().move(-0.42, 1.14, -0.24).turnZ(0.12).lathe([[0.085, -0.3], [0.078, 0.3], [0.108, 0.31, 1], [0.108, 0.37, 1], [0.06, 0.37]], 10, { tone: (y, q, a) => clamp(0.4 + 0.4 * sin14(a * 3 + y * 40)) }).pop();
    m.push().move(0.72, 0, 0.32);
    m.color("stem", "wallDeep").lathe([[0.1, -0.2], [0.09, 0.1], [0.065, 0.32]], 9, { tone: (y) => 0.3 - y * 0.4 });
    cap(m, 0, 0.3, 0, 0.24, 0.2, r, 0.02, 5);
    m.pop();
    green(m, -0.52, 0.02, 0.36, 0.16, r, [0, 1, 0.3], 0.5);
    green(m, 0.36, 0, 0.5, 0.12, r, [0, 1, 0.3], 0.6, 9);
  },
  igloo(m) {
    const R = 0.66, courses = 6;
    m.color("white", "shallow").lathe(Array.from({ length: 8 }, (_, i) => {
      const a = i / 7 * PI12 * 0.5;
      return [cos14(a) * R * 0.965 + (i === 7 ? 1e-3 : 0), -0.02 + sin14(a) * R * 0.93];
    }), 20, { tone: () => 0.62, more: { open: 0.75 } });
    m.lathe([[R * 0.98, -0.4], [R * 0.98, 0]], 20, { tone: () => 0.3 });
    for (let k = 0; k < courses; k++) {
      const a0 = k / courses * PI12 * 0.5, a1 = (k + 0.94) / courses * PI12 * 0.5, n = max17(3, round6(15 * cos14((a0 + a1) / 2))), q = [cos14(a0) * R, sin14(a0) * R * 0.965, cos14(a1) * R, sin14(a1) * R * 0.965];
      for (let i = 0; i < n; i++) {
        const w0 = (i + k % 2 * 0.5) / n * TAU3, w1 = w0 + TAU3 / n * 0.955;
        if (k < 3 && abs14(((w0 + w1) / 2 + PI12 * 4) % TAU3 - PI12 / 2) < 0.36) continue;
        m.color("white", "shallow").lathe([[q[0], q[1]], [(q[0] + q[2]) / 2 * 1.012, (q[1] + q[3]) / 2 * 1.012], [max17(0.02, q[2]), q[3]]], 3, { from: w0, to: w1, tone: () => 0.02 + (i * 7 + k * 3) % 5 * 0.045 });
      }
    }
    const T = 0.27;
    for (let k = 0; k < 3; k++) {
      const z0 = 0.5 + k * 0.135, z1 = z0 + 0.128, N = 7;
      for (let i = 0; i < N; i++) {
        const a = i / N * PI12, b = (i + 0.95) / N * PI12, o = T + 0.075, y = 0.13;
        m.color("white", "shallow");
        slab2(m.push(), [[cos14(a) * T, y + sin14(a) * T], [cos14(a) * o, y + sin14(a) * o], [cos14(b) * o, y + sin14(b) * o], [cos14(b) * T, y + sin14(b) * T]], z0, z1, { front: 0.12, side: 0.05 + (i + k) % 3 * 0.05 }).pop();
      }
      for (const s of [-1, 1]) m.push().move(s * (T + 0.0375), -0.2, (z0 + z1) / 2).box(0.076, 0.335, z1 - z0, 0.01, { tone: () => 0.08 }).pop();
    }
    m.color("dark", "deep").push().move(0, 0, 0.52);
    slab2(m, arch(T * 2, T + 0.13, 8), -0.02, 0, { front: 0.4, side: 0.4, more: { open: 0.4 } });
    m.pop();
    m.color("glow").push().move(0, 0, 0.528);
    slab2(m, arch(T * 1.3, T + 0.02, 8), -4e-3, 2e-3, { front: 0, side: 0, more: { glow: 0.5 } });
    m.pop();
    m.color("metal", "dark").push().move(-0.26, 0.5, -0.24).lathe([[0.045, -0.12], [0.045, 0.2], [0.07, 0.2, 1], [0.07, 0.23, 1], [0, 0.26]], 8, { tone: () => 0.45 }).pop();
    for (const s of [-1, 1]) {
      m.color(s < 0 ? "roof" : "roofAlt", s < 0 ? "roofLight" : "roofAlt").push().move(0.66 + s * 0.05, -0.08, 0.44).turnZ(-0.16 + s * 0.13).turnY(0.5).box(0.05, 0.7, 0.014, 4e-3, { tone: (y) => 0.3 + y * 0.4 }).pop();
    }
    m.color("wood", "woodLight").push().move(-0.62, 0.02, 0.56).turnY(0.7);
    for (const s of [-1, 1]) m.tube([[s * 0.09, 0.09, 0.27], [s * 0.09, 0.02, 0.22], [s * 0.09, 0, 0.1], [s * 0.09, 0, -0.24]], () => 0.012, 5, { tone: () => 0.4 });
    for (let i = 0; i < 5; i++) m.push().move(0, 0.06, -0.18 + i * 0.08).box(0.22, 0.018, 0.055, 4e-3, { tone: () => 0.5 + i % 2 * 0.2 }).pop();
    m.pop();
  },
  villa(m, r) {
    const cube2 = (x, y, z, w, h, d, tone = 0) => m.color("white", "wall").push().move(x, y, z).box(w, h, d, 0.045, { tone: (q) => clamp(tone + 0.42 - q * 0.42), more: { open: 0.95 } }).pop();
    m.color("stone", "stoneLight").push().move(0, -0.5, 0).box(1.62, 0.54, 1.36, 0.05, { tone: (q, p) => clamp(q * 0.8 + 0.1 * sin14(p[0] * 17)) }).pop();
    cube2(-0.12, 0.03, -0.16, 1, 0.56, 0.78);
    cube2(0.52, 0.03, 0.04, 0.44, 0.4, 0.72, 0.05);
    cube2(-0.26, 0.55, -0.24, 0.62, 0.46, 0.56);
    m.color("white", "wall");
    for (const [x, y, z, w, d] of [[-0.12, 0.59, 0.21, 1, 0.05], [0.36, 0.59, -0.16, 0.05, 0.78], [0.52, 0.43, 0.38, 0.44, 0.05], [0.72, 0.43, 0.04, 0.05, 0.72]]) m.push().move(x, y - 0.04, z).box(w, 0.12, d, 0.018, { tone: () => 0.06 }).pop();
    m.push().move(-0.26, 1, -0.24);
    m.color("white", "wall").lathe([[0.25, 0], [0.25, 0.1, 1], [0.27, 0.1, 1], [0.27, 0.13, 1], [0.22, 0.13]], 18, { tone: () => 0.15 });
    m.color("roofAlt", "roofAlt").lathe(Array.from({ length: 8 }, (_, i) => {
      const a = i / 7 * PI12 * 0.5;
      return [cos14(a) * 0.245 + (i === 7 ? 1e-3 : 0), 0.13 + sin14(a) * 0.25];
    }), 18, { tone: (y) => y });
    m.color("white", "wall").lathe([[0.02, 0.37], [0.03, 0.4], [0.012, 0.43], [0, 0.47]], 7, { tone: () => 0.1 }).pop();
    door(m, 0.02, 0.03, 0.232, { w: 0.25, h: 0.42, color: "roofAlt" });
    pane(m, -0.4, 0.2, 0.232, { w: 0.14, h: 0.19 });
    pane(m, 0.52, 0.13, 0.402, { w: 0.15, h: 0.17 });
    pane(m, -0.26, 0.7, 0.042, { w: 0.13, h: 0.18 });
    pane(m, 0.742, 0.14, 0, { face: PI12 / 2, w: 0.14, h: 0.17 });
    pane(m, -0.622, 0.2, -0.16, { face: -PI12 / 2, w: 0.14, h: 0.19 });
    pane(m, -0.572, 0.7, -0.24, { face: -PI12 / 2, w: 0.13, h: 0.18 });
    pane(m, -0.1, 0.2, -0.552, { face: PI12, w: 0.14, h: 0.19 });
    pane(m, -0.26, 0.7, -0.522, { face: PI12, w: 0.13, h: 0.18 });
    for (let i = 0; i < 6; i++) m.color("white", "wall").push().move(-0.74, -0.1, 0.36 - i * 0.105).box(0.22, 0.2 + i * 0.095, 0.112, 0.012, { tone: () => 0.08 + i % 2 * 0.05 }).pop();
    for (let i = 0; i < 7; i++) green(m, 0.3 + r.bell() * 0.07, 0.6 - i * 0.07, 0.24 + r() * 0.03, 0.12, r, [0, 0.2, 1], 0.72, 9);
    for (const [x, z] of [[-0.18, 0.42], [0.24, 0.42]]) {
      m.color("roof", "roofLight").push().move(x, 0.03, z).lathe([[0.045, 0], [0.065, 0.09], [0.075, 0.1, 1], [0.075, 0.12, 1], [0.05, 0.12]], 9, { tone: (y) => y * 4 }).pop();
      green(m, x, 0.16, z, 0.1, r, [0, 1, 0], 0.35, 9);
    }
  },
  wheel(m) {
    m.color("stone", "stoneLight").push().move(0, -0.4, 0).box(1.5, 0.48, 0.86, 0.04, { tone: (y) => y * 0.7 }).pop();
    m.color("wood", "woodLight").push().move(0, 0.05, 0).box(1.3, 0.05, 0.7, 0.01, { tone: (y, p) => clamp(0.4 + 0.3 * sin14(p[0] * 40)) }).pop();
    m.color("white", "metal");
    for (const z of [-0.27, 0.27]) for (const x of [-0.56, 0.56]) m.tube([[x, 0.06, z * 1.15], [x * 0.5, 0.86, z * 1.05], [0, 1.66, z]], (t) => lerp(0.045, 0.032, t), 7, { tone: () => 0.2 });
    for (const z of [-0.29, 0.29]) m.tube([[-0.36, 0.62, z], [0.36, 0.62, z]], () => 0.018, 5, { tone: () => 0.3 });
    m.color("metal", "stoneLight").push().move(0, 1.66, 0).turnX(PI12 / 2).lathe([[0, -0.34], [0.05, -0.34, 1], [0.05, 0.34, 1], [0, 0.34]], 9, { tone: () => 0.5 }).pop();
    m.push().move(0.42, 0.1, 0.62).turnY(-0.2);
    m.color("roof", "roofLight").push().move(0, -0.4, 0).box(0.26, 0.72, 0.22, 0.02, { tone: (y) => 0.6 - y * 0.4 }).pop();
    pane(m, 0, 0.12, 0.112, { w: 0.13, h: 0.13, shutters: false });
    m.color("white", "wall").push().move(0, 0.32, 0).box(0.34, 0.035, 0.3, 0.01, { tone: () => 0.2 }).pop();
    m.pop();
  },
  // The part of the big wheel that turns, around z.
  rim(m) {
    const R = 1.2, n = 10;
    m.color("white", "metal");
    for (const z of [-0.13, 0.13]) for (const [q, w] of [[R, 0.024], [R * 0.72, 0.013]]) m.tube(Array.from({ length: 41 }, (_, i) => [cos14(i / 40 * TAU3) * q, sin14(i / 40 * TAU3) * q, z]), () => w, 5, { tone: () => 0.12, cap: false });
    rim(n * 2, (a, i) => {
      for (const z of [-0.13, 0.13]) m.tube([[cos14(a) * 0.05, sin14(a) * 0.05, z * 1.15], [cos14(a) * R, sin14(a) * R, z]], () => 9e-3, 4, { tone: () => 0.35, cap: false });
      if (i % 2) m.tube([[cos14(a) * R, sin14(a) * R, -0.13], [cos14(a) * R, sin14(a) * R, 0.13]], () => 0.012, 4, { tone: () => 0.3 });
    });
    m.color("roof", "roofLight").push().turnX(PI12 / 2).lathe([[0, -0.18], [0.09, -0.17], [0.11, 0], [0.09, 0.17], [0, 0.18]], 12, { tone: () => 0.4 }).pop();
    rim(n, (a, i) => {
      const c = [["roof", "roofLight"], ["flowerA", "white"], ["roofAlt", "roofAlt"], ["bloom", "bloomLight"], ["leaf", "leafLight"]][i % 5];
      m.push().move(cos14(a) * R, sin14(a) * R, 0).turnX(PI12 / 2);
      m.color(...c).lathe([[0, -0.125], [0.12, -0.12], [0.155, -0.085], [0.16, -0.05, 1], [0.15, -0.05]], 14, { tone: (y) => 0.5 - y * 2 }).lathe([[0.15, 0.05], [0.16, 0.05, 1], [0.155, 0.085], [0.12, 0.12], [0, 0.125]], 14, { tone: (y) => 0.5 + y });
      m.color("glow").lathe([[0.15, -0.05], [0.15, 0.05]], 14, { more: { glow: 0.6 } });
      for (const s of [-1, 1]) m.color("white", "white").push().move(0, s * 0.124, 0).lathe(s > 0 ? [[0.045, -4e-3], [0.03, 6e-3], [0, 8e-3]] : [[0, -8e-3], [0.03, -6e-3], [0.045, 4e-3]], 9, { tone: () => 0.2 }).pop();
      m.pop();
    });
  },
  // Tall stones that somebody set up long ago.
  henge(m, r) {
    const n = 9, R = 1.12, tone = (y, p) => clamp(0.22 + 0.45 * y + 0.12 * sin14(p[0] * 15 + p[1] * 11)), tall = [];
    rim(n, (a, i) => {
      const h = r.range(0.92, 1.12), low = i === 4 || i === 7, H = low ? h * 0.52 : h;
      tall.push(low ? 0 : h);
      m.color("stone", "stoneLight").push().move(cos14(a) * R, -0.4, sin14(a) * R).turnY(-a + r.bell() * 0.12).turnZ(r.bell() * 0.04);
      m.scale(1, 1, 1).box(0.24, H + 0.4, 0.4, 0.045, { tone });
      m.pop();
      if (i % 2 === 0) green(m, cos14(a + 0.2) * (R + 0.2), -0.02, sin14(a + 0.2) * (R + 0.2), 0.14, r, [0, 1, 0], 0.4, 9);
    }, PI12 / 2 + PI12 / n);
    rim(n, (a, i) => {
      const j = (i + 1) % n;
      if (!tall[i] || !tall[j] || i === 2) return;
      const b = a + TAU3 / n, x0 = cos14(a) * R, z0 = sin14(a) * R, x1 = cos14(b) * R, z1 = sin14(b) * R, y = max17(tall[i], tall[j]) - 0.015;
      m.color("stone", "stoneLight").push().move((x0 + x1) / 2, y, (z0 + z1) / 2).turnY(-(a + b) / 2).turnX((tall[j] - tall[i]) / hypot15(x1 - x0, z1 - z0) * 0.3).box(0.3, 0.17, hypot15(x1 - x0, z1 - z0) * 0.98, 0.04, { tone }).pop();
    }, PI12 / 2 + PI12 / n);
    m.color("stone", "stoneLight").push().move(0, -0.2, 0).lathe([[0.4, 0], [0.38, 0.34], [0.34, 0.37, 1], [0, 0.37]], 11, { wave: (a) => 1 + 0.05 * sin14(a * 3), tone: (y, q, a) => clamp(0.35 + 0.25 * sin14(a * 5) + (q < 0.35 ? 0.25 : 0)) }).pop();
    const spiral = Array.from({ length: 34 }, (_, i) => {
      const t = i / 33, a = t * TAU3 * 2.4, q = 0.02 + t * 0.26;
      return [cos14(a) * q, 0.176, sin14(a) * q];
    });
    m.color("crystalLight", "crystal").tube(spiral, () => 0.012, 4, { tone: () => 0.5, more: { glow: 0.8 } });
    for (const [x, z, a] of [[1.42, 0.3, 0.6], [-0.55, 0.56, 2]]) m.color("stone", "stoneLight").push().move(x, -0.06, z).turnY(a).turnX(0.14).box(0.36, 0.18, 0.24, 0.04, { tone }).pop();
  },
  // A birdcage of white ribs with a garden inside.
  dome(m, r) {
    const n = 12, R = 0.76, H = 1.08, at2 = (a, t) => {
      const w = t * PI12 * 0.5, q = R * pow9(cos14(w), 0.8) * (1 + 0.1 * sin14(t * PI12));
      return [cos14(a) * q, 0.1 + H * sin14(w), sin14(a) * q];
    };
    m.color("stone", "stoneLight").lathe([[0.92, -0.45], [0.92, 0.03, 1], [0.86, 0.09, 1], [0.7, 0.09, 1], [0.7, 0.03, 1], [0, 0.03]], 24, { tone: (y, q, a) => clamp((q > 0.69 ? 0.35 : 0.1) + 0.3 * sin14(a * 12)) });
    m.color("white", "wall");
    rim(n, (a) => m.tube(Array.from({ length: 11 }, (_, i) => at2(a, i / 10)), (t) => lerp(0.022, 0.012, t), 5, { tone: () => 0.15 }), PI12 / 12);
    for (const [t, w] of [[0.28, 0.014], [0.5, 0.012], [0.72, 0.011]]) m.tube(Array.from({ length: 37 }, (_, i) => {
      const from = t < 0.35 ? PI12 / 2 + 0.262 : 0, to2 = t < 0.35 ? PI12 / 2 - 0.262 + TAU3 : TAU3;
      return at2(lerp(from, to2, i / 36), t);
    }), () => w, 5, { tone: () => 0.2, cap: false });
    rim(n, (a) => {
      for (const [t0, t1] of [[0.5, 0.72]]) {
        const b = a + PI12 / n;
        m.tube([at2(a, t0), at2(b, (t0 + t1) / 2), at2(a + TAU3 / n, t1)], () => 7e-3, 4, { tone: () => 0.25, cap: false });
        m.tube([at2(a, t1), at2(b, (t0 + t1) / 2), at2(a + TAU3 / n, t0)], () => 7e-3, 4, { tone: () => 0.25, cap: false });
      }
    }, PI12 / 12);
    m.push().move(0, 0.1 + H, 0).lathe([[0.06, -0.02], [0.03, 0.03], [0.05, 0.07], [0.015, 0.12], [0, 0.22]], 8, { tone: () => 0.2 }).pop();
    m.color("trunk", "trunkLight").tube([[0, 0, 0], [0.03, 0.25, 0.01], [0, 0.5, 0]], (t) => lerp(0.035, 0.018, t), 6, { tone: () => 0.5 });
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, e = 1 - 2 * (i + 0.5) / 46, q = sqrt11(1 - e * e), c = [cos14(a) * q, e, sin14(a) * q], s = [-sin14(a), 0, cos14(a)], b = i % 5 === 0;
      m.color(b ? "bloom" : "leaf", b ? "bloomLight" : "leafLight").leaf(c[0] * 0.13, 0.62 + e * 0.16, c[2] * 0.13, [c[0] * 0.8, c[1] * 0.7 - 0.25, c[2] * 0.8], s, 0.15, 0.085, { droop: 0.2, shine: c, t0: 0.1, t1: 0.4 + e * 0.4, more: { thin: 0.5, sway: 0.15, phase: r() } });
    }
    rim(9, (a, i) => {
      if (abs14((a + PI12 * 4) % TAU3 - PI12 / 2) < 0.4) return;
      const q = i % 2 ? 0.42 : 0.54;
      green(m, cos14(a) * q, 0.05, sin14(a) * q, 0.24, r, [0, 1, 0], i % 2 ? 0.7 : 0.15, 14);
    });
    m.color("path", "stoneLight").push().move(0, 0.034, 0.5).box(0.26, 0.012, 0.5, 3e-3, { tone: () => 0.5 }).pop();
    m.color("stone", "stoneLight").push().move(0, -0.1, 0.96).box(0.4, 0.14, 0.14, 0.015, { tone: (y) => y }).pop();
  },
  // Two white pods, a dish and a row of blue panels.
  base(m) {
    const n = 20;
    m.color("stone", "stoneLight").lathe([[0.72, -0.5], [0.72, 0.04, 1], [0.66, 0.08, 1], [0.4, 0.08]], n, { tone: () => 0.5 });
    m.color("wall", "white").lathe([[0.56, 0.06], [0.6, 0.2], [0.6, 0.36, 1], [0.575, 0.36]], n, { tone: (y) => 0.4 + y, more: { open: 0.95 } });
    m.color("glow").lathe([[0.575, 0.36], [0.57, 0.5]], n, { more: { glow: 0.55 } });
    m.color("metal", "dark");
    rim(10, (a) => m.push().turnY(-a).move(0.578, 0.35, 0).box(0.03, 0.16, 0.05, 4e-3, { tone: () => 0.35 }).pop());
    m.color("wall", "white").lathe([[0.57, 0.5], [0.6, 0.5, 1], [0.585, 0.58], [0.48, 0.76], [0.3, 0.88], [0, 0.93]], n, { tone: (y, q, a) => clamp(0.55 + 0.25 * sin14(a * 5)) });
    m.color("roof", "roofLight").lathe([[0.601, 0.24], [0.612, 0.25, 1], [0.612, 0.3, 1], [0.601, 0.31]], n, { tone: () => 0.35 });
    door(m, 0, 0.08, 0.6, { w: 0.24, h: 0.42, color: "roofAlt", frame: "stone" });
    m.push().move(-0.86, 0, -0.12);
    m.color("stone", "stoneLight").lathe([[0.42, -0.5], [0.42, 0.03, 1], [0.34, 0.05]], 14, { tone: () => 0.5 });
    m.color("wall", "white").lathe([[0.35, 0.03], [0.375, 0.14], [0.36, 0.34], [0.26, 0.5], [0.12, 0.57], [0, 0.58]], 16, { tone: (y) => clamp(0.4 + y * 0.6) });
    pane(m, 0, 0.17, 0.364, { w: 0.15, h: 0.15, round: true, shutters: false, sill: false });
    pane(m, -0.364, 0.17, 0, { face: -PI12 / 2, w: 0.15, h: 0.15, round: true, shutters: false, sill: false });
    m.color("metal", "stoneLight").push().move(0, 0.56, 0).lathe([[0.05, 0], [0.03, 0.04], [0.025, 0.2], [0.05, 0.22], [0, 0.26]], 8, { tone: () => 0.5 }).move(0, 0.24, 0).turnZ(0.35).turnX(0.5);
    m.color("white", "wall").lathe([[0, 0.02], [0.13, 0.05], [0.25, 0.14], [0.27, 0.165, 1], [0.24, 0.155], [0.12, 0.075], [0, 0.05]], 16, { tone: (y) => 0.2 + y });
    m.color("metal", "dark");
    rim(3, (a) => m.tube([[cos14(a) * 0.2, 0.12, sin14(a) * 0.2], [0, 0.29, 0]], () => 6e-3, 4, { tone: () => 0.3 }));
    m.color("glow").push().move(0, 0.29, 0).lathe([[0, -0.025], [0.022, 0], [0, 0.025]], 6, { more: { glow: 1 } }).pop().pop().pop();
    m.color("metal", "stoneLight").tube([[-0.36, 0.2, -0.06], [-0.6, 0.2, -0.09]], () => 0.17, 12, { tone: () => 0.6, cap: false });
    for (let i = 0; i < 3; i++) m.color("dark", "metal").push().move(-0.6 + i * 0.045 - 0.02, 0.2, -0.085).turnZ(PI12 / 2).lathe([[0.165, -0.012], [0.182, 0], [0.165, 0.012]], 12, { tone: () => 0.5 }).pop();
    m.push().move(0.92, 0, -0.1).turnY(0.35);
    m.color("metal", "stoneLight");
    post(m, 0, 0, -0.2, 0.4, 0.025, 0.5);
    m.push().move(0, 0.42, 0).turnX(0.7);
    m.color("metal", "stoneLight").box(0.4, 0.018, 0.62, 4e-3, { tone: () => 0.6 });
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) m.color("deep", "roofAlt").push().move(-0.095 + i * 0.19, 0.018, -0.2 + k * 0.2).box(0.17, 8e-3, 0.18, 2e-3, { tone: () => 0.35 + (i + k) % 2 * 0.25 }).pop();
    m.pop().pop();
  },
  // A round opening in a garden wall. You walk through it.
  gate(m, r) {
    const R = 0.52, y = 0.56, n = 22, tone = (q, p) => clamp(0.25 + 0.5 * q + 0.12 * sin14(p[0] * 17 + p[1] * 13));
    m.color("stone", "stoneLight").push().move(0, -0.4, 0).box(1.96, 0.44, 0.4, 0.04, { tone }).pop();
    rim(n, (a, i) => {
      const b = a + TAU3 / n * 0.955, o = R + 0.15;
      if (sin14((a + b) / 2) * R + y < 0.03) return;
      m.color("stone", "stoneLight");
      slab2(m, [[cos14(a) * R, y + sin14(a) * R], [cos14(a) * o, y + sin14(a) * o], [cos14(b) * o, y + sin14(b) * o], [cos14(b) * R, y + sin14(b) * R]], -0.17, 0.17, { front: 0.35 + i * 7 % 5 * 0.1, side: 0.2 });
      sheet(m, [[cos14(a) * R, y + sin14(a) * R, -0.17], [cos14(a) * o, y + sin14(a) * o, -0.17], [cos14(b) * o, y + sin14(b) * o, -0.17], [cos14(b) * R, y + sin14(b) * R, -0.17]], [0, 0, -1], 0.35 + i * 7 % 5 * 0.1);
    });
    for (const s of [-1, 1]) {
      const x = (t) => s * lerp(sqrt11(max17(0, (R + 0.15) ** 2 - (0.36 - y) ** 2)) * 0.97, 0.97, t);
      m.color("wall", "wallDeep");
      const w = abs14(x(1) - x(0));
      m.push().move((x(0) + x(1)) / 2, 0, 0).box(w + 0.05, 0.62, 0.2, 0.01, { tone: (q) => 0.55 - q * 0.5 }).pop();
      m.color("roofAlt", "roofAlt");
      for (const f of [1, -1]) sheet(m, [[x(0) - s * 0.03, 0.6, f * 0.17], [x(1) + s * 0.04, 0.6, f * 0.17], [x(1) + s * 0.04, 0.72, 0], [x(0) - s * 0.03, 0.72, 0]], [0, 0.8, f], 0.35);
      m.color("roofAlt", "roofLight").tube([[x(0) - s * 0.03, 0.725, 0], [x(1) + s * 0.05, 0.725, 0]], () => 0.022, 6, { tone: () => 0.2 });
      m.color("wood", "woodLight");
      sheet(m, [[x(1) + s * 0.04, 0.6, 0.17], [x(1) + s * 0.04, 0.6, -0.17], [x(1) + s * 0.04, 0.72, 0]], [s, 0, 0], 0.5);
      sheet(m, [[x(0), 0.6, 0.17], [x(1) + s * 0.04, 0.6, 0.17], [x(1) + s * 0.04, 0.6, -0.17], [x(0), 0.6, -0.17]], [0, -1, 0], 0.5, { open: 0.5 });
    }
    for (let i = 0; i < 15; i++) {
      const a = lerp(0.35, 2.3, i / 14) + r.bell() * 0.05, f = i % 2 ? 1 : -1;
      green(m, cos14(a) * (R + 0.12), y + sin14(a) * (R + 0.13), f * 0.14, 0.11, r, [cos14(a) * 0.5, sin14(a) * 0.6, f * 0.7], 0.45, 7);
    }
  }
};
function slabQuad(m, a, b, c, d, t) {
  for (const s of [1, -1]) sheet(m, [[a[0], a[1], s * t], [b[0], b[1], s * t], [c[0], c[1], s * t], [d[0], d[1], s * t]], [0, 0, s], 0.4);
  sheet(m, [[a[0], a[1], t], [b[0], b[1], t], [b[0], b[1], -t], [a[0], a[1], -t]], [a[0] + b[0], a[1] + b[1] - 0.1, 0], 0.15);
  sheet(m, [[c[0], c[1], t], [d[0], d[1], t], [d[0], d[1], -t], [c[0], c[1], -t]], [0, 1, 0], 0.7);
}
function cap(m, x, y, z, R, H, r, dip = 0.05, lobes = 9) {
  const prof = [[R * 0.97, -dip, 1], [R, 0.02], [R * 0.95, H * 0.24], [R * 0.79, H * 0.55], [R * 0.52, H * 0.82], [R * 0.25, H * 0.96], [0, H]];
  m.push().move(x, y, z);
  m.color("stem", "capLight").lathe([[R * 0.3, 0.05], [R * 0.6, 0.02], [R * 0.97, -dip, 1]], 30, { tone: (q, e, a) => clamp(0.35 + 0.3 * sin14(a * 30)), more: { open: 0.45, glow: 0.12 } });
  m.color("cap", "capLight").lathe(prof, 26, { tone: (q) => clamp(q / H) * 0.7, more: { open: 1, thin: 0.15 } });
  adorn(m, prof.slice(1).reverse(), lobes, r() * 6.28, { lift: 0.014 * min17(1, R * 1.5), more: { open: 1 } });
  m.pop();
}

// src/core/props-homes.js
var { sin: sin15, cos: cos15, PI: PI13, hypot: hypot16, max: max18, min: min18, pow: pow10, abs: abs15, sqrt: sqrt12, floor: floor9 } = Math;
var TAU4 = PI13 * 2;
var at3 = (m, x, y, z, w, h, d, cut, tone, more) => m.push().move(x, y, z).box(w, h, d, cut, { tone: typeof tone === "function" ? tone : () => tone, more }).pop();
var bead = (m, x, y, z, s, sides3 = 8, more) => m.push().move(x, y, z).lathe([[0, -s], [s * 0.72, -s * 0.7], [s, 0], [s * 0.72, s * 0.7], [0, s]], sides3, { tone: (q) => clamp(0.5 + q / s * 0.45), more }).pop();
var barrel = (m, x, z, s = 1) => {
  m.color("wood", "woodLight").push().move(x, 0, z).lathe([[0, -0.1], [0.075 * s, -0.1, 1], [0.075 * s, 0], [0.095 * s, 0.1 * s], [0.078 * s, 0.2 * s, 1], [0.066 * s, 0.2 * s, 1], [0.066 * s, 0.185 * s], [0, 0.185 * s]], 10, { tone: (y, q, a) => clamp(0.35 + 0.25 * sin15(a * 10)) });
  for (const y of [0.045, 0.15]) m.color("dark", "metal").lathe([[0.087 * s, y * s], [0.0965 * s, y * s, 1], [0.0965 * s, (y + 0.02) * s, 1], [0.087 * s, (y + 0.02) * s]], 10, { tone: () => 0.25 });
  m.pop();
};
function slope(m, x0, y0, x1, y1, z0, z1, rows, cols, r, colors, base = 0.2) {
  const l = hypot16(x1 - x0, y1 - y0), nx = (y1 - y0) / l, ny = -(x1 - x0) / l, s = ny < 0 ? -1 : 1, N = [nx * s, ny * s, 0];
  m.color(...colors);
  for (let k = 0; k < rows; k++) for (let c = 0; c <= cols; c++) {
    const v0 = k / rows, v1 = min18(1, (k + 1.12) / rows), shift2 = k % 2 ? 0.5 : 0, a = lerp(z0, z1, clamp((c - shift2) / cols)), b = lerp(z0, z1, clamp((c + 1 - shift2) / cols));
    if (b - a < 0.02) continue;
    const t = clamp(base + r() * 0.5), low = 0.034 + r() * 0.012, P = (v, z, h) => [lerp(x0, x1, v) + N[0] * h, lerp(y0, y1, v) + N[1] * h, z];
    sheet(m, [P(v0, a + 6e-3, low), P(v0, b - 6e-3, low), P(v1, b - 6e-3, 0.012), P(v1, a + 6e-3, 0.012)], N, (p, i) => clamp(t + (i < 2 ? 0.12 : -0.12)));
    sheet(m, [P(v0, a + 6e-3, 0), P(v0, b - 6e-3, 0), P(v0, b - 6e-3, low), P(v0, a + 6e-3, low)], [x0 - x1, y0 - y1, 0], 0, { open: 0.7 });
  }
}
var strip = (m, A, B, tone, more, flip) => {
  const ids2 = A.map((p, i) => {
    const q = A[min18(A.length - 1, i + 1)], o = A[max18(0, i - 1)], n = unit2(cross([q[0] - o[0], q[1] - o[1], q[2] - o[2]], [B[i][0] - p[0], B[i][1] - p[1], B[i][2] - p[2]])).map((v) => flip ? -v : v), M = (k) => typeof more === "function" ? more(i / (A.length - 1), k) : more;
    return [m.dot(...p, ...n, clamp(tone(i / (A.length - 1), 0)), M(0)), m.dot(...B[i], ...n, clamp(tone(i / (A.length - 1), 1)), M(1))];
  });
  for (let i = 0; i < A.length - 1; i++) flip ? m.quad(ids2[i][0], ids2[i][1], ids2[i + 1][1], ids2[i + 1][0]) : m.quad(ids2[i][0], ids2[i + 1][0], ids2[i + 1][1], ids2[i][1]);
};
var homeProps = {
  // Whitewashed rooms under cones of stacked stone.
  trullo(m, r, v) {
    const rooms = v % 2 ? [[0.02, -0.1, 0.44, 0.46, 0.86], [-0.52, 0.12, 0.29, 0.37, 0.48], [0.54, 0.1, 0.27, 0.36, 0.44]] : [[-0.2, -0.06, 0.46, 0.45, 0.88], [0.44, 0.08, 0.33, 0.39, 0.56]];
    rooms.forEach(([x2, z2, R2, h, cone], e) => {
      m.push().move(x2, 0, z2);
      const wob = (a) => 1 + 0.012 * sin15(a * 3 + e) + 7e-3 * sin15(a * 8 + e * 2);
      m.color("white", "wall").lathe([[R2 + 0.06, -0.5], [R2 + 0.05, 0.02], [R2 + 0.015, 0.1], [R2, h]], 26, { tone: (y) => clamp(0.5 - y * 0.75), wave: wob, more: { open: 0.94 } });
      const rings = Math.round(cone * 19), line3 = [[R2 - 0.04, h - 0.015], [R2 + 0.085, h - 0.015, 1]], w = (k) => (R2 + 0.085) * pow10(1 - k / rings, 0.94) + 0.035;
      for (let k = 0; k < rings; k++) {
        const y = h + cone * k / rings, d = cone / rings;
        line3.push([w(k) - 4e-3, y + d * 0.1], [w(k), y + d * 0.55], [w(k) - 8e-3, y + d * 0.86, 1], [w(k + 1) - 4e-3, y + d, 1]);
      }
      m.color("stone", "stoneLight").lathe(line3, 26, { tone: (y, q, a) => {
        const k = floor9((y - h) / cone * rings + 0.01);
        return clamp(0.36 + 0.34 * sin15(a * (11 - k * 0.5) + k * 2.4) * sin15(k * 1.7 + 1) + 0.2 * (k * 0.37 % 1));
      }, wave: (a, y) => 1 + 0.02 * sin15(a * 7 + floor9((y - h) / cone * rings) * 1.9) });
      const top = h + cone;
      m.color("white", "wall").lathe([[0.085, top - 0.05], [0.075, top + 0.015], [0.034, top + 0.05], [0.03, top + 0.075], [0.058, top + 0.1], [0.066, top + 0.13], [0.05, top + 0.165], [0, top + 0.185]], 12, { tone: () => 0.12 });
      if (e) pane(m, 0, 0.13, R2 * 1.005 + 0.012, { w: 0.13, h: 0.16, shutters: false });
      else pane(m, sin15(-2.2) * R2, 0.17, cos15(-2.2) * R2, { face: -2.2, w: 0.14, h: 0.17, shutters: false });
      if (!e) for (const a of v % 2 ? [PI13] : [-1.35, 2.7]) pane(m, sin15(a) * (R2 + 6e-3), 0.17, cos15(a) * (R2 + 6e-3), { face: a, w: 0.13, h: 0.17, shutters: false });
      m.pop();
    });
    const [x, z, R] = rooms[0], F = z + R;
    m.color("white", "wall");
    slab2(m, [[x - 0.23, -0.3], [x + 0.23, -0.3], [x + 0.23, 0.5], [x, 0.74], [x - 0.23, 0.5]], F - 0.2, F + 0.075, { front: (p) => clamp(0.4 - p[1] * 0.5), side: 0.2 });
    m.color("stone", "stoneLight");
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
      const u = k / 4, w = (k + 0.92) / 4, P = (t, h) => [x + s * lerp(0.27, 0, t) + s * h * 0.64, lerp(0.47, 0.755, t) + h * 0.77];
      const [a, b, c, d] = [P(u, 0), P(w, 0), P(w, 0.04), P(u, 0.04)];
      slab2(m, s > 0 ? [a, b, c, d] : [d, c, b, a], F - 0.17, F + 0.11, { front: 0.3 + 0.12 * (k % 3), side: 0.45 });
    }
    door(m, x, 0.02, F + 0.082, { w: 0.23, h: 0.42, color: "roofAlt", frame: "stone" });
    at3(m, x + 0.41, 0, F - 0.06, 0.26, 0.11, 0.12, 0.02, (y) => 0.35 - y * 2);
    for (const [px, pz] of [[x - 0.33, F + 0.05]]) {
      m.color("roof", "roofLight").push().move(px, 0, pz).lathe([[0.05, -0.05], [0.07, 0.1], [0.082, 0.11, 1], [0.082, 0.135, 1], [0.055, 0.135]], 10, { tone: (y) => y * 4 }).pop();
      green(m, px, 0.17, pz, 0.13, r, [0, 1, 0], 0.5, 12);
    }
    for (let i = 0; i < 9; i++) green(m, x - 0.25 + r.bell() * 0.03, 0.08 + i * 0.055, F + 0.085 - i * 4e-3, 0.1, r, [-0.2, 0.2, 1], 0.45, 6);
  },
  // Two tall narrow houses, wall to wall. No two gables are alike.
  townhouse(m, r, v) {
    const looks3 = { step: { h: 1.16, gable: "step" }, bell: { h: 1.02, gable: "bell" }, spout: { h: 1.3, gable: "spout" } }, sets = [[["step", "roof", 0.22], ["bell", "roofAlt", 0.46]], [["spout", "wall", 0.3], ["step", "roofAlt", 0.34]], [["bell", "roof", 0.42], ["spout", "flowerA", 0.52]]][v % 3], W = 0.72, D = 0.92, F = D / 2;
    stones(m, W * 2 + 0.1, D + 0.1, r, 0.07);
    sets.forEach(([name, paint, pale], e) => {
      const { h, gable: g } = looks3[name], other = paint === "wall" ? "white" : "wall", x = (e ? 1 : -1) * W * 0.5;
      m.push().move(x, 0.05, 0);
      m.color(paint, other);
      const body = (y) => clamp(pale + 0.12 - y * 0.14);
      at3(m, 0, 0, 0, W - 0.012, h, D - 0.02, 0.012, (q) => body(q), { open: 0.92 });
      const high = { step: 0.5, bell: 0.5, spout: 0.46 }[g], w = W / 2, line3 = [[-w, h - 0.03], [w, h - 0.03]];
      if (g === "step") {
        const n = 4;
        for (let k = 0; k < n; k++) {
          const q = lerp(w, 0.085, k / (n - 1)), y = h + (k + 1) / n * (high + 0.1) - 0.05;
          line3.push([q, y]);
          if (k < n - 1) line3.push([lerp(w, 0.085, (k + 1) / (n - 1)), y]);
        }
        for (let k = n - 1; k >= 0; k--) {
          const q = lerp(w, 0.085, k / (n - 1)), y = h + (k + 1) / n * (high + 0.1) - 0.05;
          if (k < n - 1) line3.push([-lerp(w, 0.085, (k + 1) / (n - 1)), y]);
          line3.push([-q, y]);
        }
      }
      const curveOf = (u) => g === "bell" ? [lerp(w, 0.12, smooth(0, 0.72, u)) * (1 - 0.1 * sin15(u * PI13)), h + (high + 0.06) * u + 0.02] : [lerp(w, 0.1, min18(1, u * 1.16)), h + (high + 0.07) * u], rowsOf = g === "step" ? 0 : 14;
      for (const [z0, z1, s] of [[F - 0.03, F + 0.04, 1], [-F - 0.02, -F + 0.04, -1]]) {
        m.color(paint, other);
        if (g === "step") for (let k = 0; k < 4; k++) {
          const q = lerp(w, 0.085, k / 3), y0 = k ? h + k / 4 * (high + 0.1) - 0.05 : h - 0.03, y1 = h + (k + 1) / 4 * (high + 0.1) - 0.05;
          slab2(m, [[-q, y0], [q, y0], [q, y1], [-q, y1]], z0, z1, { front: body(y0) + 0.05, side: pale });
          m.color("white", "wall");
          at3(m, 0, y1, (z0 + z1) / 2, q * 2 + 0.03, 0.03, 0.1, 7e-3, 0.1);
          m.color(paint, other);
        }
        else for (let k = 0; k < rowsOf; k++) {
          const [a, y0] = curveOf(k / rowsOf), [b, y1] = curveOf((k + 1) / rowsOf);
          slab2(m, [[-a, y0 - (k ? 0 : 0.05)], [a, y0 - (k ? 0 : 0.05)], [b, y1], [-b, y1]], z0, z1, { front: body(y0) + 0.05, side: pale });
          m.color("white", "wall");
          for (const q of [1, -1]) sheet(m, [[q * (a + 0.012), y0 + 6e-3, z1 + 0.012], [q * (b + 0.012), y1 + 6e-3, z1 + 0.012], [q * (b + 0.012), y1 + 6e-3, z0 - 0.012], [q * (a + 0.012), y0 + 6e-3, z0 - 0.012]], [q, 0.5, 0], 0.1), sheet(m, [[q * (a + 0.012), y0, s > 0 ? z1 + 0.012 : z0 - 0.012], [q * (b + 0.012), y1, s > 0 ? z1 + 0.012 : z0 - 0.012], [q * (b - 0.035), y1, s > 0 ? z1 + 0.012 : z0 - 0.012], [q * (a - 0.035), y0, s > 0 ? z1 + 0.012 : z0 - 0.012]], [0, 0, s], 0.08);
          m.color(paint, other);
        }
        if (g !== "step") {
          const [a, y] = curveOf(1);
          m.color("white", "wall");
          at3(m, 0, y - 0.01, (z0 + z1) / 2, a * 2 + 0.06, 0.05, 0.13, 0.012, 0.1);
          if (g === "bell") m.push().move(0, y + 0.03, (z0 + z1) / 2).lathe([[0.05, 0], [0.03, 0.03], [0.045, 0.06], [0.03, 0.1], [0, 0.115]], 9, { tone: () => 0.1 }).pop();
        }
      }
      m.push().turnY(PI13 / 2);
      gable(m, { w: D - 0.08, d: W - 0.03, y: h - 0.02, high: high - 0.06, overX: 0, overZ: 0.02, rows: 6, cols: 7, random: r, colors: e ? ["roof", "roofLight"] : ["roofAlt", "roofAlt"], swing: 0, curve: 1 });
      m.pop();
      m.color("white", "wall");
      for (const y of [0.5, 0.89, h - 0.045]) if (y < h) at3(m, 0, y, F, W - 0.03, 0.028, 0.05, 8e-3, 0.12);
      const dx = e ? 0.17 : -0.17, tint = paint === "roofAlt" ? "roof" : "roofAlt";
      door(m, dx, 0.03, F + 0.012, { w: 0.2, h: 0.4, color: tint });
      m.color("stone", "stoneLight");
      at3(m, dx, -0.08, F + 0.13, 0.3, 0.07, 0.13, 0.014, 0.7);
      for (const wx2 of [-0.18, 0.18]) for (const y of [0.13, 0.555, 0.935]) {
        if (y > 0.9 && h < 1.1) continue;
        if (y < 0.2 && Math.sign(wx2) === Math.sign(dx)) continue;
        pane(m, wx2, y, F + 0.012, { w: 0.145, h: y < 0.2 ? 0.27 : 0.23, shutters: name === "spout", color: tint });
        if (y > 0.5 && y < 0.6 && r() < 0.6) flowerBox(m, wx2, y, F + 0.028, 0, 0.2, r);
      }
      pane(m, 0, h + (g === "bell" ? 0.1 : 0.07), F + 0.045, { w: 0.13, h: 0.19, shutters: false });
      for (const [wx2, y] of [[-0.17, 0.2], [0.17, 0.2], [-0.17, 0.62], [0.17, 0.62]]) pane(m, wx2, y, -F - 4e-3, { face: PI13, w: 0.13, h: 0.2, shutters: false });
      {
        const s = e ? 1 : -1, wall = s * (w + 4e-3);
        for (const [z, y] of [[-0.2, 0.62], [0.16, 0.62], [0.16, 0.2]]) pane(m, wall, y, z, { face: s * PI13 / 2, w: 0.13, h: 0.2, shutters: false, sill: true });
        for (let i = 0; i < 26; i++) {
          const u = i / 26, z = -0.36 + 0.16 * u * sin15(i * 1.7) + r.bell() * 0.05, y = 0.04 + u * h * 0.96;
          green(m, wall + s * 0.012, y, z, 0.12 * (1.1 - 0.5 * u), r, [s, 0.25, 0], 0.1, 5);
        }
      }
      m.color("wood", "woodLight");
      at3(m, 0, h + high * 0.76, F + 0.13, 0.03, 0.03, 0.2, 5e-3, 0.5);
      m.color("stem", "wall").tube([[0, h + high * 0.76, F + 0.21], [0, h + high * 0.76 - 0.13, F + 0.21]], () => 5e-3, 4, { cap: false });
      m.color("dark", "metal");
      bead(m, 0, h + high * 0.76 - 0.14, F + 0.21, 0.014, 6);
      m.color("stone", "stoneLight");
      at3(m, e ? 0.2 : -0.2, h + 0.12, -0.16, 0.12, 0.36, 0.12, 0.016, (y) => clamp(0.3 + 0.4 * sin15(y * 40)));
      m.color("roof", "roofLight").push().move(e ? 0.2 : -0.2, h + 0.48, -0.16).lathe([[0.04, 0], [0.034, 0.07], [0.026, 0.065], [0.026, 0]], 8, { tone: () => 0.4 }).pop();
      m.pop();
    });
  },
  // Board fronts under one thick roof of grass that comes down to the ground.
  turf(m, r, v) {
    const bays = v % 2 ? 3 : 2, B = 0.6, D = 1.02, half = bays * B / 2, xs = Array.from({ length: bays }, (_, i) => -half + B * (i + 0.5)), big = bays === 3 ? 1 : v % 4 < 2 ? 0 : 1;
    const bay2 = (x, i) => {
      const q = abs15(x - xs[i]) / (B / 2), top2 = i === big ? 0.98 : 0.86;
      return top2 - 0.52 * pow10(q, 1.12) + 0.02 * cos15(q * PI13);
    }, H = (x) => {
      let h = -9;
      for (let i = 0; i < bays; i++) h = max18(h, bay2(x, i));
      const e = abs15(x) - half + 0.06;
      return e > 0 ? min18(h, bay2(half - 0.06, bays - 1)) - 2 * pow10(e, 1.15) : h;
    }, X = half + 0.3, n = bays * 18 + 12, nz = 12, z0 = -D / 2 - 0.05, z1 = D / 2 + 0.05;
    const lump = (x, z) => 0.014 * sin15(x * 13 + z * 5) + 0.012 * sin15(z * 11 - x * 7), top = (x, z) => H(x) + lump(x, z) + 0.035 - 0.05 * smooth(0.42, 0.56, abs15(z)), xOf = (i) => lerp(-X, X, i / n), zOf = (j) => lerp(z0, z1, j / nz);
    m.color("grass", "grassLight");
    const id = [];
    for (let i = 0; i <= n; i++) {
      id.push([]);
      for (let j = 0; j <= nz; j++) {
        const x = xOf(i), z = zOf(j), e = 0.012, N = unit2([-(top(x + e, z) - top(x - e, z)) / (2 * e), 1, -(top(x, z + e) - top(x, z - e)) / (2 * e)]);
        id[i].push(m.dot(x, top(x, z), z, ...N, clamp(0.15 + 0.7 * smooth(0.2, 0.95, top(x, z)) + 0.2 * sin15(x * 17 + z * 9))));
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < nz; j++) m.quad(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]);
    m.color("trunk", "trunkLight");
    const line3 = (z, d) => Array.from({ length: n + 1 }, (_, i) => [xOf(i), top(xOf(i), z) - d, z]);
    strip(m, line3(z1, 0), line3(z1 - 0.01, 0.085), (u, k) => 0.75 - 0.5 * k + 0.15 * sin15(u * 90));
    strip(m, line3(z0, 0), line3(z0 + 0.01, 0.085), (u, k) => 0.75 - 0.5 * k, void 0, true);
    strip(m, line3(z1 - 0.01, 0.085), line3(z1 - 0.13, 0.07), () => 0.1, { open: 0.4 });
    m.color("stone", "stoneLight");
    const back = Array.from({ length: n + 1 }, (_, i) => [xOf(i) * 0.965, max18(-0.4, H(xOf(i)) - 0.03), -D / 2 + 0.01]);
    strip(m, back, back.map((p) => [p[0], -0.5, p[2] - 0.03]), (u, k) => clamp(0.4 + 0.35 * sin15(u * 60) * sin15(k * 9 + u * 22)), void 0, true);
    xs.forEach((x, i) => {
      const w = B / 2 - 0.045, Z = D / 2 - 0.04, boards = 7, tall = (q) => bay2(x + q, i) - 0.06;
      m.color("wood", "woodLight");
      for (let k = 0; k < boards; k++) {
        const a = lerp(-w, w, k / boards) + 3e-3, b = lerp(-w, w, (k + 1) / boards) - 3e-3;
        slab2(m, [[x + a, -0.3], [x + b, -0.3], [x + b, tall(b)], [x + a, tall(a)]], Z - 0.05, Z + (k % 2 ? 0 : 0.012), { front: 0.12 + 0.13 * (k * 5 % 3), side: 0.05 });
      }
      m.color("white", "wall");
      for (const s of [1, -1]) {
        const rows = 7, P = (u) => {
          const q = s * w * 1.12 * (1 - u);
          return [x + q, tall(q) + 0.012];
        };
        for (let k = 0; k < rows; k++) {
          const [a, b] = [P(k / rows), P((k + 1) / rows)];
          slab2(m, s > 0 ? [[a[0], a[1] - 0.075], [a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 0.075]] : [[b[0], b[1] - 0.075], [b[0], b[1]], [a[0], a[1]], [a[0], a[1] - 0.075]], Z - 0.02, Z + 0.045, { front: 0.12, side: 0.2 });
        }
      }
      if (i === big) {
        door(m, x, 0.02, Z + 0.02, { w: 0.23, h: 0.42, color: "roof", frame: "wood" });
        pane(m, x, 0.58, Z + 0.016, { w: 0.13, h: 0.14, shutters: false });
      } else {
        pane(m, x, 0.22, Z + 0.016, { w: 0.18, h: 0.2, shutters: false });
        flowerBox(m, x, 0.22, Z + 0.03, 0, 0.24, r);
      }
      if (i) for (let k = 0; k < 4; k++) {
        m.color("stone", "stoneLight");
        at3(m, x - B / 2 + r.bell() * 8e-3, -0.12 + k * 0.105, Z + 0, 0.12 - k * 0.012, 0.1, 0.14, 0.03, (y) => clamp(0.3 + 0.12 * k + y * 2));
      }
    });
    for (let i = 0; i < 460; i++) {
      const x = r.range(-X * 0.93, X * 0.93), z = r.range(z0 + 0.03, z1 - 0.02), a = r() * TAU4, e = 0.012, s = -(top(x + e, z) - top(x - e, z)) / (2 * e), d = unit2([s * 0.5 + cos15(a) * 0.3, 1, sin15(a) * 0.3 + (z > 0.4 ? 0.5 : 0)]);
      if (H(x) < 0.05) continue;
      m.color("grass", "grassLight").leaf(x, top(x, z) - 0.012, z, d, [sin15(a), 0, -cos15(a)], r.range(0.08, 0.15), 0.034, { fold: 0.12, droop: 0.42, t0: 0.05, t1: 1, more: { sway: 0.2, phase: r() } });
      if (i % 23 === 0) m.color(["flowerA", "flowerB", "white"][i % 3], "white").push().move(x, top(x, z) + 0.035, z).lathe([[6e-3, -0.03], [0.02, 0], [0.012, 0.012], [0, 0.014]], 7, { tone: (y) => clamp(0.5 - y * 30), more: { sway: 0.15 } }).pop();
    }
    const cx = xs[big] + 0.03;
    m.color("wood", "woodLight");
    at3(m, cx, H(cx) - 0.1, -0.2, 0.13, 0.3, 0.13, 0.012, (y) => 0.3 + y);
    at3(m, cx, H(cx) + 0.2, -0.2, 0.17, 0.028, 0.17, 8e-3, 0.7);
    m.color("dark");
    at3(m, cx, H(cx) + 0.228, -0.2, 0.08, 0.012, 0.08, 3e-3, 0);
  },
  // Half a boat, turned over: the best roof on any beach.
  boathouse(m, r, v) {
    const F = 0.5, B = -1, W = 0.55, low = 0.3, S = (z) => pow10(max18(0, 1 - pow10((F - z) / (F - B), 2.5)), 0.62), tall = (z) => 0.74 - 0.16 * pow10((F - z) / (F - B), 2), P = (z, a, out = 0) => {
      const s = S(z), c = cos15(a), k = sin15(a), x = Math.sign(c) * pow10(abs15(c), 0.78) * (W * s + out), y = low + pow10(max18(0, k), 0.86) * (tall(z) + out) + 0.1 * pow10((F - z) / (F - B), 3) * (1 - k);
      return [x, y, z - out * 0.4 * (1 - s)];
    };
    const planks = 9, zs = Array.from({ length: 17 }, (_, i) => lerp(F, B, pow10(i / 16, 0.86))), white = 3;
    for (const s of [1, -1]) for (let k = 0; k < planks; k++) {
      const a0 = k / planks * (PI13 / 2), a1 = (k + 1.06) / planks * (PI13 / 2), A = (a) => s > 0 ? a : PI13 - a;
      m.color(...k < white ? ["wood", "woodLight"] : k === white ? ["white", "wall"] : v % 2 ? ["roof", "roofLight"] : ["roofAlt", "roofAlt"]);
      const t = 0.18 + 0.5 * ((k * 0.62 + (s > 0 ? 0 : 0.3)) % 1);
      strip(m, zs.map((z) => P(z, A(a0), 0.02)), zs.map((z) => P(z, A(min18(PI13 / 2, a1)), 2e-3)), (u, e) => k === white ? 0.12 : t + 0.12 * (1 - e) + 0.08 * sin15(u * 40 + k), void 0, s < 0);
      m.color("wood", "trunk");
      strip(m, zs.map((z) => P(z, A(a0), -0.014)), zs.map((z) => P(z, A(a0), 0.02)), () => 0.1, { open: 0.6 }, s < 0);
    }
    m.color("wood", "woodLight").tube(zs.map((z) => {
      const p = P(z, PI13 / 2, 0.02);
      return [0, p[1], p[2]];
    }).concat([[0, low + 0.14, B - 0.05], [0, low - 0.03, B - 0.055]]), () => 0.034, 6, { tone: () => 0.55 });
    m.color("stone", "stoneLight");
    for (const s of [1, -1]) {
      const g = zs.map((z) => {
        const q = max18(0.02, W * S(z) - 0.035);
        return [s * q, z];
      });
      strip(m, g.map(([x, z]) => [x, low + 0.03 + 0.1 * pow10((F - z) / (F - B), 3), z]), g.map(([x, z]) => [x + s * 0.03, -0.45, z]), (u, k) => clamp(0.4 + 0.4 * sin15(u * 46 + k * 7) * sin15(k * 11 + u * 17)), { open: 0.85 }, s > 0);
    }
    const boards = 11, edge = (x) => low + pow10(sqrt12(max18(0, 1 - pow10(min18(1, abs15(x) / W), 2 / 0.78))), 0.86) * 0.74 - 0.02;
    m.color("wood", "woodLight");
    for (let k = 0; k < boards; k++) {
      const a = lerp(-W + 0.03, W - 0.03, k / boards) + 3e-3, b = lerp(-W + 0.03, W - 0.03, (k + 1) / boards) - 3e-3;
      slab2(m, [[a, -0.3], [b, -0.3], [b, max18(0.05, edge(b))], [a, max18(0.05, edge(a))]], F - 0.08, F - 0.03 + (k % 2 ? 0 : 0.01), { front: 0.3 + 0.16 * (k * 5 % 4), side: 0.1 });
    }
    m.color("white", "wall").tube(Array.from({ length: 25 }, (_, i) => {
      const p = P(F, i / 24 * PI13, 0.012);
      return [p[0], p[1], F + 2e-3];
    }), () => 0.026, 6, { tone: () => 0.15 });
    door(m, -0.04, 0.02, F - 0.012, { w: 0.25, h: 0.43, color: v % 2 ? "roofAlt" : "roof", frame: "wood" });
    pane(m, -0.04, 0.62, F - 0.014, { w: 0.2, h: 0.2, round: true, shutters: false, sill: false });
    pane(m, 0.3, 0.2, F - 0.014, { w: 0.13, h: 0.16, shutters: false });
    for (const s of [1, -1]) pane(m, s * (W * S(0) - 8e-3), 0.1, 0.02, { face: s * PI13 / 2, w: 0.14, h: 0.14, shutters: false, sill: false });
    m.color("woodLight", "white").tube([[0.47, -0.03, F + 0.12], [0.44, 0.5, F + 0.06], [0.42, 0.78, F + 0.035]], () => 0.013, 6, { tone: () => 0.3 });
    m.push().move(0.417, 0.88, F + 0.026).box(0.06, 0.2, 0.012, 5e-3, { tone: () => 0.6 }).pop();
    for (let i = 0; i < 5; i++) {
      m.color(...[["flowerA", "white"], ["shallow", "white"], ["roof", "white"], ["shallow", "white"], ["flowerC", "white"]][i]);
      bead(m, -0.36 - i % 2 * 0.05, 0.42 - i * 0.07, F + 0.02, 0.034 - i % 3 * 4e-3, 9);
    }
    m.color("stem", "wall").tube([[-0.38, 0.5, F + 0], [-0.385, 0.3, F + 0.025], [-0.38, 0.1, F + 0.02]], () => 5e-3, 4, { cap: false });
    barrel(m, -0.44, F + 0.14, 0.9);
    const pz = -0.3, pq = P(pz, 1.15);
    m.color("dark", "metal").push().move(pq[0], pq[1] - 0.05, pz).lathe([[0.028, 0], [0.028, 0.26, 1], [0.05, 0.27, 1], [0, 0.32]], 8, { tone: () => 0.35 }).pop();
  },
  // A mat house high on posts, with a porch all around and a roof of straw.
  stilthouse(m, r, v) {
    const Y = 0.56, X = 0.7, Z = 0.62;
    m.color("trunk", "trunkLight");
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) m.push().move(x * (X - 0.07), 0, z * (Z - 0.07)).turnZ(x * -0.035).turnX(z * 0.035).lathe([[0.042, -1], [0.034, Y]], 7, { tone: (y, q, a) => clamp(0.4 + 0.3 * sin15(a * 3 + y * 9)) }).pop();
    for (const z of [-1, 1]) for (const s of [1, -1]) m.color("wood", "woodLight").tube([[s * (X - 0.1), 0.06, z * (Z - 0.075)], [0.02 * s, Y - 0.05, z * (Z - 0.075)]], () => 0.014, 5, { tone: () => 0.4 });
    const n = 13;
    for (let i = 0; i < n; i++) {
      m.color("wood", "woodLight");
      at3(m, r.bell() * 0.01, Y, lerp(-Z, Z, (i + 0.5) / n), X * 2 + r.bell() * 0.03, 0.03, Z * 2 / n * 0.9, 6e-3, 0.3 + i * 7 % 5 * 0.12);
    }
    for (const x of [-0.45, 0, 0.45]) {
      m.color("trunk", "wood");
      at3(m, x, Y - 0.05, 0, 0.05, 0.05, Z * 2 - 0.05, 8e-3, 0.4);
    }
    const w = 0.88, d = 0.72, h = 0.46, y0 = Y + 0.03;
    m.color("sand", "woodLight");
    at3(m, 0, y0, -0.06, w, h, d, 0.02, (q, p) => clamp(0.32 + 0.3 * (floor9(q * 26) % 2) * (floor9((p[0] + p[2]) * 22) % 2 ? 1 : -1) + 0.2), { open: 0.9 });
    m.color("wood", "woodLight");
    for (const x of [-1, 1]) for (const z of [-1, 1]) at3(m, x * (w / 2), y0, -0.06 + z * (d / 2), 0.05, h, 0.05, 0.01, 0.4);
    at3(m, 0, y0 + 0.19, -0.06, w + 0.02, 0.025, d + 0.02, 6e-3, 0.35);
    door(m, 0.12, y0, d / 2 - 0.045, { w: 0.23, h: 0.38, color: "roofAlt", frame: "wood" });
    pane(m, -0.24, y0 + 0.17, d / 2 - 0.048, { w: 0.17, h: 0.17, shutters: true });
    for (const s of [1, -1]) pane(m, s * (w / 2 + 0.012), y0 + 0.17, -0.06, { face: s * PI13 / 2, w: 0.17, h: 0.17, shutters: false });
    pane(m, 0, y0 + 0.17, -d / 2 - 0.072, { face: PI13, w: 0.17, h: 0.17 });
    const box = (a) => pow10(pow10(abs15(cos15(a)), 4.2) + pow10(abs15(sin15(a)), 4.2), -1 / 4.2), base = y0 + h - 0.06, tiers2 = 5, E = 0.66, top = 0.72, wide2 = (u) => E * (1 - pow10(u, 1.25)) + 0.05;
    m.push().move(0, 0, -0.06);
    for (let k = tiers2 - 1; k >= 0; k--) {
      const u0 = k / tiers2, u1 = min18(1, (k + 1.25) / tiers2), a0 = wide2(u0), a1 = wide2(u1);
      m.color("sand", "sandWet").push().scale(1, 1, 0.9).lathe([[a0 - 0.06, base + top * u0 - 0.035], [a0, base + top * u0 - 0.045, 1], [a0 - 4e-3, base + top * u0 - 8e-3], [lerp(a0, a1, 0.5) + 0.02, base + top * lerp(u0, u1, 0.5)], [a1, base + top * u1]], 40, { wave: (a) => box(a) * (1 + 0.014 * sin15(a * 23 + k)), tone: (y, q, a) => clamp(0.3 + 0.35 * sin15(a * 31 + k * 2) * sin15(a * 13 + k) - 0.2 * ((y - base) / top - u0)) }).pop();
      for (let i = 0; i < 46 - k * 7; i++) {
        const a = (i + r() * 0.7) / (46 - k * 7) * TAU4, q = (a0 - 0.012) * box(a), o = unit2([cos15(a), 0, sin15(a)]);
        m.color("sand", "sandWet").leaf(cos15(a) * q, base + top * u0 + 0.012, sin15(a) * q * 0.9, unit2([o[0] * 0.5, -1, o[2] * 0.5]), [-o[2], 0, o[0]], r.range(0.07, 0.12), 0.034, { fold: 0.05, droop: 0.05, t0: 0.55, t1: 0.1, shine: [o[0], 0.35, o[2]], more: { sway: 0.05 } });
      }
    }
    m.color("sandWet", "woodLight").lathe([[0.085, base + top - 0.05], [0.05, base + top + 0.02], [0.075, base + top + 0.06], [0.03, base + top + 0.12], [0, base + top + 0.17]], 10, { tone: (y, q, a) => 0.4 + 0.3 * sin15(a * 5) }).pop();
    m.color("wood", "woodLight");
    const gap = [0, 0.34], posts = [];
    for (let i = 0; i <= 5; i++) for (const s of [1, -1]) posts.push([lerp(-X, X, i / 5) * 0.96, s * Z * 0.95]);
    for (let i = 1; i < 4; i++) for (const s of [1, -1]) posts.push([s * X * 0.96, lerp(-Z, Z, i / 4) * 0.95]);
    for (const [x, z] of posts) if (!(z > 0.5 && x > gap[0] - 0.02 && x < gap[1] - 0.05)) at3(m, x, Y, z, 0.026, 0.25, 0.026, 5e-3, 0.5);
    for (const y of [0.13, 0.245]) {
      const bar = (a, b) => m.tube([a, b], () => 0.011, 5, { tone: () => 0.65 });
      bar([-X * 0.96, Y + y, -Z * 0.95], [X * 0.96, Y + y, -Z * 0.95]);
      for (const s of [1, -1]) bar([s * X * 0.96, Y + y, -Z * 0.95], [s * X * 0.96, Y + y, Z * 0.95]);
      bar([-X * 0.96, Y + y, Z * 0.95], [-0.134, Y + y, Z * 0.95]);
      bar([0.403, Y + y, Z * 0.95], [X * 0.96, Y + y, Z * 0.95]);
    }
    for (const x of [0.01, 0.27]) m.tube([[x, -0.12, Z + 0.36], [x, Y + 0.02, Z + 0.015]], () => 0.017, 6, { tone: () => 0.5 });
    for (let i = 0; i < 5; i++) {
      const u = (i + 0.9) / 6;
      at3(m, 0.14, lerp(-0.12, Y + 0.02, u), lerp(Z + 0.36, Z + 0.015, u), 0.28, 0.022, 0.06, 5e-3, 0.65);
    }
    m.color("stem", "wall").tube([[-0.5, base - 0.03, 0.5], [-0.5, base - 0.14, 0.5]], () => 4e-3, 3, { cap: false });
    m.color("glow").push().move(-0.5, base - 0.2, 0.5).lathe([[0, -0.055], [0.034, -0.045], [0.044, 0], [0.034, 0.045], [0, 0.055]], 8, { more: { glow: 1 } }).pop();
    m.color("roof", "roofLight").push().move(-0.55, Y + 0.03, 0.42).lathe([[0.045, 0], [0.065, 0.09], [0.07, 0.11, 1], [0.05, 0.11]], 9, { tone: (y) => y * 5 }).pop();
    green(m, -0.55, Y + 0.17, 0.42, 0.12, r, [0, 1, 0], 0.4, 11);
  },
  // A round room high up in a tree, with a swing below it.
  treehouse(m, r, v) {
    const Y = 1.06, tx = 0, tz = -0.2, spine = Array.from({ length: 14 }, (_, i) => {
      const u = i / 13;
      return [tx + 0.05 * sin15(u * 4), lerp(-0.4, 2.35, u), tz - 0.05 * sin15(u * 3.2)];
    }), R = (t) => lerp(0.2, 0.1, t) * (1 + 0.9 * pow10(1 - t, 9));
    m.color("trunk", "trunkLight").tube(spine, R, 14, { wave: (w, t) => 1 + 0.1 * sin15(w * 4 + t * 3) + 0.04 * sin15(w * 9 - t * 5), tone: (t, w) => clamp(0.4 + 0.3 * sin15(w * 4 + t * 3)), more: { open: 0.8 } });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU4 + 0.5, far3 = r.range(0.42, 0.58);
      m.tube(curve([tx + cos15(a) * 0.12, 0.3, tz + sin15(a) * 0.12], [tx + cos15(a) * 0.3, 0.12, tz + sin15(a) * 0.3], [tx + cos15(a) * far3 * 0.8, 0.04, tz + sin15(a) * far3 * 0.8], [tx + cos15(a) * far3, -0.2, tz + sin15(a) * far3], 7), (t) => lerp(0.085, 0.03, t), 7, { tone: (t, w) => clamp(0.4 + 0.3 * cos15(w + i)), more: { open: 0.7 } });
    }
    m.color("wood", "woodLight").push().move(0, Y, 0.06).lathe([[0.02, -0.04], [0.66, -0.04, 1], [0.66, 0, 1], [0.02, 0]], 24, { tone: (y, q, a) => y > -0.01 ? clamp(0.5 + 0.3 * sin15(a * 24)) : 0.15 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU4 + 0.3;
      m.tube([[cos15(a) * 0.55, -0.04, sin15(a) * 0.55], [tx + cos15(a) * 0.12, -0.48, tz - 0.06 + sin15(a) * 0.12]], () => 0.024, 6, { tone: () => 0.35 });
    }
    m.pop();
    m.push().move(0, Y, 0.1);
    m.color("wood", "woodLight").lathe([[0.42, 0], [0.42, 0.5]], 22, { tone: (y, q, a) => clamp(0.4 + 0.35 * sin15(a * 11) + 0.1 * y), wave: (a) => 1 + 8e-3 * sin15(a * 22), more: { open: 0.9 } });
    m.color("white", "wall");
    for (const y of [0, 0.46]) m.lathe([[0.42, y], [0.436, y, 1], [0.436, y + 0.035, 1], [0.42, y + 0.035]], 22, { tone: () => 0.2 });
    door(m, 0, 0.01, 0.428, { w: 0.22, h: 0.37, color: v % 2 ? "roof" : "roofAlt", frame: "wood" });
    for (const a of [1, -1, 2.2, -2.2]) pane(m, sin15(a) * 0.424, 0.17, cos15(a) * 0.424, { face: a, w: 0.15, h: 0.17, round: a > 2 || a < -2, shutters: false });
    hood(m, 0.6, 0.5, 0.44, { colors: v % 2 ? ["roofAlt", "roofAlt"] : ["roof", "roofLight"], sides: 16, bell: 0.35 });
    m.pop();
    m.color("wood", "woodLight");
    const open = 0.36;
    for (let i = 0; i <= 13; i++) {
      const a = PI13 / 2 + open + (TAU4 - open * 2) * i / 13;
      at3(m, cos15(a) * 0.625, Y, 0.06 + sin15(a) * 0.625, 0.022, 0.24, 0.022, 4e-3, 0.5);
    }
    for (const y of [0.12, 0.235]) m.tube(Array.from({ length: 30 }, (_, i) => {
      const a = PI13 / 2 + open + (TAU4 - open * 2) * i / 29;
      return [cos15(a) * 0.625, Y + y, 0.06 + sin15(a) * 0.625];
    }), () => 0.011, 5, { tone: () => 0.65 });
    for (const x of [-0.09, 0.09]) m.tube([[x, -0.1, 0.96], [x, Y + 0.02, 0.72]], () => 0.015, 6, { tone: () => 0.5 });
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.8) / 9.6;
      m.tube([[-0.1, lerp(-0.1, Y, u), lerp(0.96, 0.72, u)], [0.1, lerp(-0.1, Y, u), lerp(0.96, 0.72, u)]], () => 0.012, 5, { tone: () => 0.7 });
    }
    m.color("stem", "wall");
    for (const z of [-0.08, 0.14]) m.tube([[-0.56, Y - 0.03, z + 0.05], [-0.56, 0.3, z + 0.05]], () => 6e-3, 4, { cap: false, more: { sway: 0.05 } });
    m.color("wood", "woodLight");
    at3(m, -0.56, 0.28, 0.08, 0.1, 0.022, 0.28, 5e-3, 0.7);
    const crown2 = crownOf([[0, 2.66, -0.18, 0.7, 0.46, 0.68], [0.66, 2.5, 0.02, 0.46, 0.33, 0.44], [-0.62, 2.54, -0.06, 0.48, 0.34, 0.46], [0.08, 2.5, -0.78, 0.48, 0.34, 0.42], [-0.05, 2.52, 0.4, 0.42, 0.3, 0.38], [0.1, 3.02, -0.24, 0.44, 0.33, 0.44]], 0.2, 2.16);
    m.color("trunk", "trunkLight");
    for (const [x, y, z] of [[0.45, 2.42, -0.05], [-0.44, 2.44, -0.12], [0.05, 2.42, -0.55]]) m.tube(curve([tx, 1.82, tz - 0.03], [x * 0.3, 2.05, tz + z * 0.2], [x * 0.7, 2.2, z * 0.8], [x, y, z], 6), (t) => lerp(0.075, 0.03, t), 7, { tone: () => 0.4 });
    dress(m, crown2, [0, 2.65, -0.18], r, { sprays: 400, size: 0.42, stray: 0.75, top: 3.35, low: 2.1, sway: 0.4, core: 0.9, coreLevel: 2 });
    m.color("glow").push().move(0.4, Y + 0.42, 0.5).lathe([[0, -0.05], [0.03, -0.04], [0.04, 0], [0.03, 0.04], [0, 0.05]], 8, { more: { glow: 1 } }).pop();
    m.color("stem", "wall").tube([[0.4, Y + 0.47, 0.5], [0.385, Y + 0.535, 0.46]], () => 4e-3, 3, { cap: false });
  },
  // Wide doors, a loft full of hay and a silo.
  barn(m, r) {
    const W = 1.36, D = 1.14, h = 0.52, k = [W * 0.36, h + 0.33], top = h + 0.55, F = D / 2, X = W / 2;
    stones(m, W + 0.08, D + 0.08, r, 0.06);
    m.push().move(0, 0.05, 0);
    const line3 = (x) => abs15(x) > k[0] ? lerp(k[1], h, (abs15(x) - k[0]) / (X - k[0])) : lerp(top, k[1], abs15(x) / k[0]);
    for (const s of [1, -1]) {
      m.color("roof", "roofLight");
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = lerp(-X, X, i / n) + 3e-3, b = lerp(-X, X, (i + 1) / n) - 3e-3, z = F + (i % 2 ? 0 : 0.01), P = [[a, 0], [b, 0], [b, line3(b)], [a, line3(a)]];
        slab2(m, P, s > 0 ? F - 0.05 : -z, s > 0 ? z : -F + 0.05, { front: 0.14 + 0.12 * (i * 5 % 3), side: 0.1 });
        if (s < 0) sheet(m, P.map(([x, y]) => [x, y, -z]), [0, 0, -1], 0.14 + 0.12 * (i * 5 % 3));
      }
      m.color("roof", "roofLight");
      at3(m, s * (X - 0.03), 0, 0, 0.06, h + 0.01, D - 0.04, 8e-3, (y, p) => clamp(0.2 + 0.2 * (floor9((p[2] + 9) * 9) % 2)));
      m.color("white", "wall");
      for (const z of [-1, 1]) at3(m, s * X, 0, z * F, 0.05, h, 0.05, 8e-3, 0.12);
      pane(m, s * (X + 0.012), 0.2, -0.2, { face: s * PI13 / 2, w: 0.16, h: 0.17, shutters: false });
      pane(m, s * (X + 0.012), 0.2, 0.22, { face: s * PI13 / 2, w: 0.16, h: 0.17, shutters: false });
      const over = 0.05;
      slope(m, s * (X + over), h - over * 1.1, s * k[0], k[1] + 0.012, -F - 0.09, F + 0.09, 4, 8, r, ["roofAlt", "roofAlt"], 0.15);
      slope(m, s * (k[0] + 0.03), k[1] - 4e-3, 0, top + 0.014, -F - 0.09, F + 0.09, 4, 8, r, ["roofAlt", "roofAlt"], 0.3);
      m.color("wood", "trunk");
      sheet(m, [[s * (X + over), h - over * 1.1, -F - 0.09], [s * (X + over), h - over * 1.1, F + 0.09], [s * k[0], k[1], F + 0.09], [s * k[0], k[1], -F - 0.09]], [-s, -0.6, 0], 0.3, { open: 0.5 });
      sheet(m, [[s * k[0], k[1] - 0.012, -F - 0.09], [s * k[0], k[1] - 0.012, F + 0.09], [0, top, F + 0.09], [0, top, -F - 0.09]], [-s, -1, 0], 0.3, { open: 0.5 });
      m.color("white", "wall");
      for (const z of [F + 0.088, -F - 0.088]) for (const [a, b] of [[[s * (X + over), h - over * 1.1], [s * k[0], k[1]]], [[s * k[0], k[1]], [0, top]]]) {
        const P = [[a[0], a[1] - 0.05], [b[0], b[1] - 0.05], [b[0], b[1] + 0.035], [a[0], a[1] + 0.035]];
        slab2(m, s > 0 ? P : P.slice().reverse(), z - 0.014, z + 0.014, { front: 0.1, side: 0.2 });
        if (z < 0) sheet(m, P.map(([x, y]) => [x, y, z - 0.014]), [0, 0, -1], 0.1);
      }
    }
    m.color("roofAlt", "roofAlt");
    at3(m, 0, top - 5e-3, 0, 0.07, 0.045, D + 0.17, 0.012, 0.6);
    m.color("white", "wall");
    slab2(m, [[-0.33, 0], [0.33, 0], [0.33, 0.5], [-0.33, 0.5]], F, F + 0.022, { front: 0.15, side: 0.1 });
    for (const s of [1, -1]) {
      m.color("roof", "roofLight");
      slab2(m, s > 0 ? [[8e-3, 0.01], [0.3, 0.01], [0.3, 0.47], [8e-3, 0.47]] : [[-0.3, 0.01], [-8e-3, 0.01], [-8e-3, 0.47], [-0.3, 0.47]], F + 0.02, F + 0.032, { front: 0.3, side: 0.1 });
      m.color("white", "wall");
      for (const [a, b] of [[[0.012, 0.03], [0.296, 0.45]], [[0.296, 0.03], [0.012, 0.45]]]) m.tube([[s * a[0], a[1], F + 0.036], [s * b[0], b[1], F + 0.036]], () => 0.014, 4, { tone: () => 0.12 });
    }
    m.color("white", "wall");
    slab2(m, arch(0.3, 0.27, 8, 0.6), F, F + 0.03, { front: 0.12, side: 0.1 });
    m.color("dark", "wood");
    slab2(m, arch(0.24, 0.23, 8, 0.615), F + 0.028, F + 0.034, { front: 0.1, side: 0.1 });
    for (let i = 0; i < 26; i++) {
      const x = r.range(-0.1, 0.1), a = r.range(-0.9, 0.9);
      m.color("sand", "sandWet").leaf(x, 0.62 + r() * 0.07, F + 0.03, unit2([sin15(a), 0.4 - r() * 0.7, 0.8]), [cos15(a), 0, -sin15(a)], r.range(0.06, 0.12), 0.013, { t0: 0.1, t1: 0.7, fold: 0.05 });
    }
    m.color("wood", "woodLight");
    at3(m, 0, 0.93, F + 0.1, 0.035, 0.035, 0.24, 6e-3, 0.4);
    m.color("stem", "wall").tube([[0, 0.93, F + 0.2], [0, 0.76, F + 0.2]], () => 5e-3, 4, { cap: false });
    m.pop();
    m.push().move(1, 0, -0.16);
    m.color("stoneLight", "white").lathe([[0.27, -0.5], [0.27, 1.26]], 20, { tone: (y, q, a) => clamp(0.45 + 0.2 * sin15(a * 10) + 0.12 * y) });
    for (let i = 0; i < 6; i++) m.color("metal", "dark").lathe([[0.27, 0.12 + i * 0.2], [0.281, 0.12 + i * 0.2, 1], [0.281, 0.14 + i * 0.2, 1], [0.27, 0.14 + i * 0.2]], 20, { tone: () => 0.35 });
    m.color("roofAlt", "roofAlt").lathe([[0.26, 1.24], [0.3, 1.24, 1], [0.27, 1.33], [0.18, 1.45], [0.06, 1.52], [0, 1.53]], 20, { tone: (y) => clamp((y - 1.2) * 2) });
    m.color("white", "wall").lathe([[0.02, 1.52], [0.035, 1.55], [0, 1.6]], 8, { tone: () => 0.2 });
    for (let i = 0; i < 9; i++) m.color("dark", "metal").push().move(0, 0.1 + i * 0.12, 0.29).box(0.09, 0.012, 0.012, 3e-3, { tone: () => 0.4 }).pop();
    m.pop();
    barrel(m, 0.52, F + 0.15);
    barrel(m, 0.72, F + 0.1, 0.85);
  },
  // Four faces, one for every side of the village. The hands in front go round.
  clocktower(m, r) {
    const quoin = (w, y0, y1) => {
      m.color("stoneLight", "white");
      for (let k = 0, y = y0; y < y1 - 0.06; k++, y += 0.1) for (const x of [-1, 1]) for (const z of [-1, 1]) at3(m, x * (w / 2 - 0.02), y, z * (w / 2 - 0.02), k % 2 ? 0.1 : 0.075, 0.088, k % 2 ? 0.075 : 0.1, 0.01, 0.3 + 0.3 * (k * 0.37 % 1));
    };
    m.color("stone", "stoneLight");
    at3(m, 0, -0.5, 0, 0.94, 0.62, 0.94, 0.04, (y, p) => clamp(0.3 + 0.3 * y + 0.12 * sin15(p[0] * 17)));
    m.color("wall", "wallDeep");
    at3(m, 0, 0.1, 0, 0.74, 0.62, 0.74, 0.01, (y) => clamp(0.6 - y * 0.6));
    quoin(0.76, 0.12, 0.72);
    m.color("stoneLight", "white");
    at3(m, 0, 0.71, 0, 0.84, 0.05, 0.84, 0.014, 0.5);
    m.color("wall", "wallDeep");
    at3(m, 0, 0.75, 0, 0.62, 0.95, 0.62, 0.01, (y) => clamp(0.45 - y * 0.3));
    quoin(0.64, 0.76, 1.68);
    m.color("stoneLight", "white");
    at3(m, 0, 1.69, 0, 0.7, 0.04, 0.7, 0.01, 0.4);
    at3(m, 0, 1.73, 0, 0.78, 0.05, 0.78, 0.014, 0.55);
    m.color("wall", "wallDeep");
    at3(m, 0, 1.78, 0, 0.7, 0.6, 0.7, 0.012, (y) => clamp(0.3 - y * 0.2));
    m.color("stoneLight", "white");
    at3(m, 0, 2.37, 0, 0.8, 0.05, 0.8, 0.014, 0.55);
    for (let s = 0; s < 4; s++) {
      m.push().turnY(s * PI13 / 2).move(0, 2.08, 0.352).turnX(PI13 / 2);
      m.color("brass", "brassLight").lathe([[0.262, -0.01], [0.292, 0, 1], [0.292, 0.024, 1], [0.254, 0.03, 1], [0.25, 0.01]], 30, { tone: () => 0.35 });
      m.color("white", "wall").lathe([[0.254, 8e-3], [0.17, 8e-3], [0, 8e-3]], 30, { tone: (y, q) => 0.1 + q * 1.6, more: { glow: 0.55 } });
      m.color("dark");
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU4, long = i % 3 ? 0.03 : 0.055;
        m.push().turnY(a).move(0, 6e-3, 0.215 - long * 0.2).box(i % 3 ? 0.01 : 0.017, 6e-3, long, 1e-3).pop();
      }
      if (s) {
        m.push().turnY([0, 0.9, 2.2, 4][s]).move(0, 0.014, 0.06).box(0.018, 6e-3, 0.16, 2e-3).pop();
        m.push().turnY([0, 3.6, 0.4, 1.7][s]).move(0, 0.02, 0.085).box(0.012, 6e-3, 0.22, 2e-3).pop();
      }
      m.pop();
      pane(m, sin15(s * PI13 / 2) * 0.316, 1.16, cos15(s * PI13 / 2) * 0.316, { face: s * PI13 / 2, w: 0.14, h: 0.3, shutters: false });
    }
    door(m, 0, 0.12, 0.385, { w: 0.28, h: 0.48, color: "roofAlt", frame: "stone" });
    m.color("stone", "stoneLight");
    at3(m, 0, -0.02, 0.56, 0.5, 0.1, 0.2, 0.02, 0.7);
    m.color("stoneLight", "white");
    for (const x of [-1, 1]) for (const z of [-1, 1]) at3(m, x * 0.3, 2.42, z * 0.3, 0.085, 0.36, 0.085, 0.012, 0.4);
    m.color("brass", "brassLight").push().move(0, 2.44, 0).lathe([[0, 0.03], [0.09, 0.04], [0.155, 0.045, 1], [0.15, 0.07], [0.1, 0.13], [0.085, 0.22], [0.05, 0.265], [0, 0.275]], 16, { tone: (y) => clamp(0.15 + y * 1.2) }).pop();
    m.color("dark").tube([[0, 2.7, 0], [0, 2.82, 0]], () => 0.014, 5);
    m.color("wood", "trunk");
    at3(m, 0, 2.77, 0, 0.7, 0.045, 0.06, 8e-3, 0.3);
    m.color("stoneLight", "white");
    at3(m, 0, 2.78, 0, 0.74, 0.05, 0.74, 0.014, 0.5);
    swept(m, 0.47, 0.03, 2.82, 3.62, { swing: 0.05, colors: ["roof", "roofLight"], rows: 8, across: 10, trim: "white" });
    m.color("brass", "brassLight");
    bead(m, 0, 3.63, 0, 0.045, 10);
    m.tube([[0, 3.66, 0], [0, 3.92, 0]], () => 9e-3, 6, { tone: () => 0.4 });
    m.tube([[-0.13, 3.79, 0], [0.12, 3.79, 0]], () => 7e-3, 5, { tone: () => 0.4 });
    sheet(m, [[0.12, 3.83, 4e-3], [0.12, 3.75, 4e-3], [0.19, 3.79, 4e-3]], [0, 0, 1], 0.5);
    sheet(m, [[0.12, 3.83, -4e-3], [0.12, 3.75, -4e-3], [0.19, 3.79, -4e-3]], [0, 0, -1], 0.5);
  },
  hands(m, r, v) {
    m.color("dark");
    const long = v ? 0.14 : 0.2, wide2 = v ? 0.02 : 0.013;
    slab2(m, [[-wide2 / 2, -0.035], [wide2 / 2, -0.035], [wide2 * 0.8, long * 0.7], [0, long], [-wide2 * 0.8, long * 0.7]], v ? 0 : 8e-3, v ? 6e-3 : 0.014, { front: 0, side: 0 });
    m.push().move(0, 0, v ? 0 : 8e-3).turnX(PI13 / 2).lathe([[0, -2e-3], [0.02, 0], [0.018, 0.01], [0, 0.012]], 9).pop();
  },
  // A small white hall. Its front wall is taller than the house, and that is where the bells hang.
  bellhouse(m, r) {
    const W = 0.82, D = 1.06, h = 0.62, F = D / 2;
    m.color("stone", "stoneLight").push().move(0, -0.5, 0).box(W + 0.12, 0.54, D + 0.14, 0.04, { tone: (y) => clamp(y * 0.9) }).pop();
    m.color("white", "wall");
    at3(m, 0, 0.03, 0, W, h, D, 0.018, (y) => clamp(0.42 - y * 0.5), { open: 0.94 });
    sheet(m, [[-W / 2, h + 0.03, -F], [W / 2, h + 0.03, -F], [0, h + 0.33, -F]], [0, 0, -1], 0.1);
    m.push().turnY(PI13 / 2);
    gable(m, { w: D - 0.12, d: W, y: h + 0.02, high: 0.32, overX: 0.03, overZ: 0.07, rows: 5, cols: 9, random: r, colors: ["roof", "roofLight"], swing: 0, curve: 1, trim: "white" });
    m.pop();
    const Z0 = F - 0.05, Z1 = F + 0.07, wall = (P, t = 0.14) => slab2(m, P, Z0, Z1, { front: t, side: 0.2 }), box2 = (x0, x1, y0, y1) => {
      wall([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
      sheet(m, [[x0, y0, Z0], [x1, y0, Z0], [x1, y1, Z0], [x0, y1, Z0]], [0, 0, -1], 0.2);
    };
    m.color("white", "wall");
    box2(-W / 2 - 0.03, W / 2 + 0.03, -0.1, 0.98);
    const bow = (cx, y, w) => {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * PI13, a1 = (i + 1) / n * PI13, q = w / 2;
        const P = [[cx + cos15(a0) * q, y + sin15(a0) * q], [cx + cos15(a0) * q, y + q + 0.035], [cx + cos15(a1) * q, y + q + 0.035], [cx + cos15(a1) * q, y + sin15(a1) * q]];
        wall(P);
        sheet(m, P.map(([x, y2]) => [x, y2, Z0]), [0, 0, -1], 0.2);
      }
    };
    for (const [a, b] of [[-0.44, -0.33], [-0.055, 0.055], [0.33, 0.44]]) box2(a, b, 0.98, 1.372);
    bow(-0.1925, 1.2, 0.275);
    bow(0.1925, 1.2, 0.275);
    box2(-0.44, 0.44, 1.37, 1.43);
    for (const [a, b] of [[-0.215, -0.12], [0.12, 0.215]]) box2(a, b, 1.43, 1.752);
    bow(0, 1.6, 0.24);
    box2(-0.215, 0.215, 1.75, 1.78);
    for (let k = 0; k < 6; k++) {
      const q = lerp(0.235, 0.03, k / 6), e = lerp(0.235, 0.03, (k + 1) / 6);
      wall([[-q, 1.78 + k * 0.024], [q, 1.78 + k * 0.024], [e, 1.78 + (k + 1) * 0.024], [-e, 1.78 + (k + 1) * 0.024]]);
      sheet(m, [[-q, 1.78 + k * 0.024, Z0], [q, 1.78 + k * 0.024, Z0], [e, 1.78 + (k + 1) * 0.024, Z0], [-e, 1.78 + (k + 1) * 0.024, Z0]], [0, 0, -1], 0.2);
    }
    for (const [x, y] of [[0, 1.94], [-0.38, 1.44], [0.38, 1.44]]) m.push().move(x, y - 0.01, F + 0.01).lathe([[0.03, 0], [0.018, 0.03], [0.038, 0.065], [0.026, 0.1], [0, 0.115]], 9, { tone: () => 0.12 }).pop();
    m.color("roof", "roofLight");
    for (const [x0, x1, y] of [[-0.48, -0.225, 1.432], [0.225, 0.48, 1.432], [-0.48, -0.3, 0.982]]) if (y > 1) at3(m, (x0 + x1) / 2, y, F + 0.01, x1 - x0, 0.024, 0.17, 6e-3, 0.5);
    for (const [x, y, s] of [[-0.1925, 1.27, 1], [0.1925, 1.27, 1], [0, 1.68, 0.9]]) {
      m.color("wood", "trunk");
      at3(m, x, y - 0.012, F + 0.01, 0.23 * s, 0.028, 0.035, 6e-3, 0.3);
      m.color("brass", "brassLight").push().move(x, y - 0.2 * s, F + 0.01).scale(s).lathe([[0, 0.02], [0.05, 0.025], [0.092, 0.018, 1], [0.088, 0.04], [0.06, 0.09], [0.05, 0.145], [0.028, 0.18], [0, 0.19]], 14, { tone: (q) => clamp(0.15 + q * 2) }).pop();
      m.color("dark");
      bead(m, x, y - 0.2 * s + 6e-3, F + 0.01, 0.018, 7);
    }
    door(m, 0, 0.03, Z1 + 0.012, { w: 0.28, h: 0.5, color: "roofAlt", frame: "stone" });
    pane(m, 0, 0.68, Z1 + 6e-3, { w: 0.2, h: 0.2, round: true, shutters: false, sill: false });
    for (const s of [1, -1]) for (const z of [-0.3, 0.02]) pane(m, s * (W / 2 + 0.01), 0.2, z, { face: s * PI13 / 2, w: 0.12, h: 0.26, shutters: false });
    m.color("stone", "stoneLight");
    for (let i = 0; i < 2; i++) at3(m, 0, -0.1 - i * 0.045, F + 0.17 + i * 0.1, 0.56 + i * 0.14, 0.1, 0.14, 0.018, 0.65);
    for (const s of [1, -1]) {
      m.color("roof", "roofLight").push().move(s * 0.35, 0, F + 0.17).lathe([[0.05, -0.05], [0.07, 0.1], [0.08, 0.13, 1], [0.055, 0.13]], 10, { tone: (y) => y * 4 }).pop();
      green(m, s * 0.35, 0.18, F + 0.17, 0.13, r, [0, 1, 0], 0.45, 12);
    }
  },
  // Three stalls around a small square, with everything that grows here.
  market(m, r) {
    const fruit = [["flowerA", "white"], ["bloom", "bloomLight"], ["leafLight", "white"], ["roof", "roofLight"], ["flowerB", "white"], ["flowerC", "white"]];
    const stall = (x, z, turn, cloth, e) => {
      m.push().move(x, 0, z).turnY(turn);
      const W = 0.72, D = 0.4;
      m.color("wood", "woodLight");
      for (const px of [-1, 1]) {
        at3(m, px * W * 0.48, -0.2, D * 0.42, 0.034, 0.86, 0.034, 6e-3, 0.4);
        at3(m, px * W * 0.48, -0.2, -D * 0.42, 0.034, 1.08, 0.034, 6e-3, 0.4);
      }
      for (let k = 0; k < 7; k++) at3(m, lerp(-W, W, (k + 0.5) / 7) * 0.47, -0.05, D * 0.3, W / 7 * 0.88, 0.32, 0.022, 4e-3, 0.3 + k * 5 % 4 * 0.12);
      at3(m, 0, 0.27, D * 0.12, W * 0.98, 0.026, D * 0.6, 6e-3, 0.7);
      const n = 10, row = 6, P = (u, w) => {
        const zz = lerp(-D * 0.5, D * 0.86, w);
        return [lerp(-W, W, u) * 0.56, lerp(0.9, 0.67, w) - 0.035 * sin15(w * PI13), zz];
      };
      for (let i = 0; i < n; i++) {
        const pair = i % 2 ? ["white", "wall"] : cloth;
        m.color(...pair);
        for (const s of [1, -1]) {
          const ids2 = Array.from({ length: row + 1 }, (_, k) => [i / n, (i + 1) / n].map((u) => {
            const p = P(u, k / row);
            return m.dot(p[0], p[1] + s * 4e-3, p[2], 0, s * 0.96, s * 0.26, i % 2 ? 0.12 : 0.25 + 0.2 * (k / row), { thin: 0.5, open: s > 0 ? 1 : 0.7 });
          }));
          for (let k = 0; k < row; k++) s > 0 ? m.quad(ids2[k][0], ids2[k + 1][0], ids2[k + 1][1], ids2[k][1]) : m.quad(ids2[k][0], ids2[k][1], ids2[k + 1][1], ids2[k + 1][0]);
        }
        const [a, b] = [P(i / n, 1), P((i + 1) / n, 1)], tongue = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 0.05], [a[0] * 0.25 + b[0] * 0.75, b[1] - 0.075], [(a[0] + b[0]) / 2, b[1] - 0.085], [a[0] * 0.75 + b[0] * 0.25, b[1] - 0.075], [a[0], a[1] - 0.05]];
        for (const s of [1, -1]) sheet(m, tongue.map(([x2, y]) => [x2, y, a[2] + s * 4e-3]), [0, 0, s], i % 2 ? 0.12 : 0.4, { thin: 0.5, sway: 0.03 });
      }
      for (let c = 0; c < 3; c++) {
        const cx = lerp(-0.22, 0.22, c / 2), cz = D * 0.16, pair = fruit[(c + e * 2) % 6];
        m.push().move(cx, 0.296, cz).turnX(0.18);
        m.color("wood", "woodLight");
        at3(m, 0, 0, 0, 0.2, 0.02, 0.2, 4e-3, 0.4);
        for (const [qx, qz, w, d] of [[0, 0.1, 0.2, 0.014], [0, -0.1, 0.2, 0.014], [0.1, 0, 0.014, 0.2], [-0.1, 0, 0.014, 0.2]]) at3(m, qx, 0, qz, w, 0.06, d, 3e-3, 0.65);
        for (let k = 0; k < 11; k++) {
          const s = r.range(0.024, 0.033);
          m.color(...pair);
          bead(m, lerp(-0.066, 0.066, k % 4 / 3) + r.bell() * 4e-3, 0.05 + (k > 7 ? 0.034 : 0), lerp(-0.06, 0.06, floor9(k / 4) % 3 / 2) + (k > 7 ? -0.05 : 0), s, 7);
        }
        m.pop();
      }
      m.pop();
    };
    stall(0, -0.62, 0, ["roof", "roofLight"], 0);
    stall(-0.86, 0.02, 0.96, ["roofAlt", "roofAlt"], 1);
    stall(0.86, 0.02, -0.96, ["flowerA", "white"], 2);
    barrel(m, -0.47, -0.52);
    barrel(m, 0.5, -0.5, 0.9);
    for (const [x, z, s] of [[-0.46, 0.78, 1], [-0.62, 0.72, 0.8]]) {
      m.color("sand", "woodLight").push().move(x, 0, z).lathe([[0.05 * s, -0.04], [0.085 * s, 0.03], [0.09 * s, 0.1 * s], [0.06 * s, 0.15 * s], [0.075 * s, 0.18 * s, 1], [0.05 * s, 0.17 * s]], 10, { tone: (y, q, a) => 0.35 + 0.2 * sin15(a * 4), wave: (a) => 1 + 0.06 * sin15(a * 3) }).pop();
      m.color(...fruit[2]);
      for (let k = 0; k < 5; k++) bead(m, x + cos15(k * 1.26) * 0.035 * s, 0.175 * s, z + sin15(k * 1.26) * 0.035 * s, 0.026 * s, 7);
    }
    for (const [x, z, s] of [[0.44, 0.74, 0.11], [0.62, 0.68, 0.085], [0.53, 0.86, 0.07]]) {
      m.color("roof", "roofLight").push().move(x, s * 0.7, z).lathe([[0.02 * s, -0.7 * s], [s * 0.7, -s * 0.62], [s, 0], [s * 0.72, s * 0.56], [s * 0.15, s * 0.5]], 20, { wave: (a) => 1 + 0.09 * pow10(abs15(cos15(a * 4)), 0.6) - 0.05, tone: (y, q, a) => clamp(0.25 + 0.45 * abs15(cos15(a * 4))) });
      m.color("stem", "leaf").tube([[0, s * 0.45, 0], [0.01, s * 0.8, 0], [0.03, s * 0.95, 0]], () => s * 0.09, 5);
      m.pop();
    }
    m.color("wood", "woodLight");
    const poles = [[-1.12, 0.62], [0, -0.98], [1.12, 0.62]];
    for (const [x, z] of poles) post(m, x, z, -0.2, 1.22, 0.018, 0.5, 6);
    [[0, 1], [1, 2]].forEach(([a, b], e) => {
      const [A, B] = [poles[a], poles[b]], n = 9, Q = (u) => [lerp(A[0], B[0], u), 1.2 - 0.17 * sin15(u * PI13), lerp(A[1], B[1], u)];
      m.color("stem", "wall").tube(Array.from({ length: 12 }, (_, i) => Q(i / 11)), () => 4e-3, 3, { cap: false });
      for (let i = 0; i < n; i++) {
        const p = Q((i + 0.3) / n), q = Q((i + 0.75) / n), low = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.09, (p[2] + q[2]) / 2], o = unit2([-(B[1] - A[1]), 0, B[0] - A[0]]);
        m.color(["roof", "white", "roofAlt", "flowerA"][(i + e) % 4], "white");
        for (const s of [1, -1]) sheet(m, [p, q, low].map((c) => c.map((v, k) => v + o[k] * 2e-3 * s)), o.map((v) => v * s), 0.2, { thin: 0.5, sway: 0.12, phase: i * 0.37 % 1 });
      }
    });
  },
  // Water falls from bowl to bowl.
  fountain(m, r) {
    const wet = (R, y, k) => {
      m.color("shallow", "foam").lathe([[R, y], [R * 0.8, y + 2e-3], [R * 0.55, y], [R * 0.3, y + 2e-3], [0, y + 1e-3]], 32, { tone: (h, q, a) => clamp(0.18 + 0.32 * pow10(abs15(sin15(q * 26 + k)), 5) + 0.12 * sin15(a * 5 + q * 9)) });
    };
    m.color("stone", "stoneLight").lathe([[0.9, -0.5], [0.9, 0.05, 1], [0.84, 0.06, 1], [0.84, 0.19, 1], [0.9, 0.2, 1], [0.91, 0.26, 1], [0.74, 0.265, 1], [0.74, 0.02]], 32, { tone: (y, q, a) => clamp(0.4 + 0.22 * sin15(a * 16) + y * 0.8) });
    wet(0.75, 0.185, 0);
    m.color("stoneLight", "white").lathe([[0.2, 0.02], [0.2, 0.22], [0.12, 0.28], [0.09, 0.42], [0.13, 0.5], [0.28, 0.545], [0.4, 0.6, 1], [0.42, 0.635, 1], [0.36, 0.64, 1], [0.3, 0.605]], 28, { tone: (y, q, a) => clamp(0.35 + 0.3 * abs15(cos15(a * 7)) * (q > 0.2 ? 1 : 0.4)), wave: (a, y) => y > 0.5 ? 1 + 0.03 * abs15(cos15(a * 7)) : 1 });
    wet(0.355, 0.625, 1);
    m.color("stoneLight", "white").lathe([[0.1, 0.6], [0.07, 0.68], [0.055, 0.8], [0.09, 0.86], [0.18, 0.905], [0.225, 0.94, 1], [0.2, 0.95, 1], [0.15, 0.93]], 24, { tone: (y, q, a) => clamp(0.35 + 0.3 * abs15(cos15(a * 6))) });
    wet(0.195, 0.942, 2);
    m.color("brass", "brassLight").lathe([[0.045, 0.93], [0.03, 1], [0.05, 1.05], [0.055, 1.09], [0.03, 1.14], [0, 1.16]], 12, { tone: (y) => clamp((y - 0.9) * 3) });
    const fall = (R, y0, y1, out, n, wide2, turn) => {
      m.color("shallow", "foam");
      for (let i = 0; i < n; i++) {
        const a = turn + i / n * TAU4, o = [cos15(a), 0, sin15(a)], s = [-sin15(a), 0, cos15(a)], line3 = Array.from({ length: 8 }, (_, k) => {
          const u = k / 7, q = R + out * u, y = y0 + 0.02 * sin15(u * 3) - (y0 - y1) * u * u;
          return [q, y, wide2 * (1 - 0.35 * u)];
        }), A = line3.map(([q, y, w]) => [o[0] * q + s[0] * w, y, o[2] * q + s[2] * w]), B = line3.map(([q, y, w]) => [o[0] * q - s[0] * w, y, o[2] * q - s[2] * w]);
        strip(m, A, B, (u, k) => 0.45 + 0.4 * u + 0.15 * k, (u) => ({ thin: 0.7, open: 1, sway: 0.03 * u, phase: i * 0.31 % 1 }));
      }
    };
    fall(0.41, 0.64, 0.19, 0.17, 14, 0.055, 0.1);
    fall(0.215, 0.95, 0.63, 0.08, 10, 0.045, 0.3);
    m.color("foam", "white");
    for (let i = 0; i < 28; i++) {
      const a = r() * TAU4, q = r.range(0.54, 0.62);
      m.push().move(cos15(a) * q, 0.19, sin15(a) * q).scale(1, 0.4, 1);
      bead(m, 0, 0, 0, r.range(0.012, 0.026), 6);
      m.pop();
    }
  },
  spray(m, r) {
    m.color("foam", "white");
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU4, u = r(), q = 0.02 + 0.13 * u, y = 0.22 * (1 - pow10(2 * u - 0.75, 2)) + r.bell() * 0.01;
      bead(m, cos15(a) * q, y, sin15(a) * q, r.range(6e-3, 0.013), 5, { thin: 0.6 });
    }
  },
  // It turns slowly and listens.
  dish(m, r) {
    m.color("stone", "stoneLight").lathe([[0.5, -0.5], [0.5, 0.05, 1], [0.44, 0.09, 1], [0, 0.09]], 24, { tone: (y) => clamp(y * 3 + 0.3) });
    m.color("white", "wall").lathe([[0.34, 0.08], [0.32, 0.5], [0.27, 0.6, 1], [0.27, 0.66, 1], [0, 0.66]], 24, { tone: (y) => clamp(0.4 - y * 0.4) });
    m.color("roof", "roofLight").lathe([[0.324, 0.4], [0.33, 0.4, 1], [0.327, 0.45, 1], [0.32, 0.45]], 24, { tone: () => 0.4 });
    door(m, 0, 0.09, 0.336, { w: 0.2, h: 0.36, color: "roofAlt", frame: "stone" });
    for (const a of [1.4, -1.4, PI13]) pane(m, sin15(a) * 0.325, 0.22, cos15(a) * 0.325, { face: a, w: 0.12, h: 0.12, round: true, shutters: false, sill: false });
    m.push().move(0.52, 0, 0.32);
    m.color("metal", "white");
    at3(m, 0, -0.1, 0, 0.2, 0.3, 0.16, 0.02, 0.5);
    m.color("glow");
    at3(m, 0, 0.12, 0.081, 0.12, 0.04, 6e-3, 2e-3, 0, { glow: 0.8 });
    m.pop();
  },
  listener(m) {
    m.color("metal", "white").lathe([[0.25, 0], [0.25, 0.05, 1], [0.18, 0.07, 1], [0, 0.07]], 22, { tone: () => 0.4 });
    for (const s of [1, -1]) {
      m.color("white", "wall");
      slab2(m, [[-0.13, 0.06], [0.13, 0.06], [0.06, 0.52], [-0.06, 0.52]].map(([x, y]) => [x, y]), 0, 1e-3, { front: 0.2 });
      m.push().turnY(PI13 / 2).move(0, 0, s * 0.2 - 0.025);
      slab2(m, [[-0.13, 0.05], [0.13, 0.05], [0.07, 0.55], [-0.07, 0.55]], 0, 0.05, { front: 0.25, side: 0.15 });
      sheet(m, [[-0.13, 0.05, 0], [0.13, 0.05, 0], [0.07, 0.55, 0], [-0.07, 0.55, 0]], [0, 0, -1], 0.25);
      m.pop();
    }
    m.push().move(0, 0.5, 0).turnX(0.86);
    const R = 0.86, deep = 0.27, bowl = (q) => deep * pow10(q / R, 2) + 0.12, n = 9;
    m.color("white", "wall").lathe(Array.from({ length: n + 1 }, (_, i) => {
      const q = i / n * R;
      return [max18(1e-4, R - q), bowl(R - q)];
    }).reverse().map(([q, y]) => [q, y]).reverse(), 40, { tone: (y, q, a) => clamp(0.1 + 0.22 * (abs15(sin15(a * 8)) < 0.12 ? 1 : 0) + 0.2 * (1 - q / R)), more: { open: 0.95 } });
    m.color("white", "wall").lathe(Array.from({ length: n + 1 }, (_, i) => {
      const q = i / n * R;
      return [max18(1e-4, q), bowl(q) - 0.022];
    }), 40, { tone: () => 0.35, more: { open: 0.85 } });
    m.color("metal", "white").lathe([[R - 0.012, bowl(R) - 0.03], [R + 0.016, bowl(R) - 0.012, 1], [R + 0.016, bowl(R) + 8e-3, 1], [R - 0.012, bowl(R) + 8e-3]], 40, { tone: () => 0.5 });
    {
      const on = (q, a) => [cos15(a) * q, bowl(q) + 4e-3, sin15(a) * q];
      m.color("wallDeep", "wall");
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU4, k = 8, at2 = (e) => Array.from({ length: k + 1 }, (_, j) => {
          const q = lerp(0.14, R * 0.985, j / k);
          return on(q, a + e / q);
        });
        strip(m, at2(-35e-4), at2(35e-4), () => 0.45, void 0, true);
      }
      for (const q of [0.3, 0.58]) {
        const k = 40, at2 = (e) => Array.from({ length: k + 1 }, (_, j) => on(q + e, j / k * TAU4));
        strip(m, at2(-35e-4), at2(35e-4), () => 0.45);
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU4 + 0.2;
      m.color("metal", "white").tube(Array.from({ length: 6 }, (_, k) => {
        const q = lerp(0.1, R * 0.95, k / 5);
        return [cos15(a) * q, bowl(q) - 0.045 - 0.05 * (1 - k / 5), sin15(a) * q];
      }), () => 0.012, 5, { tone: () => 0.35 });
    }
    m.color("metal", "white").lathe([[0.13, -0.08], [0.13, 0.08, 1], [0, 0.1]], 14, { tone: () => 0.4 });
    m.push().turnZ(PI13 / 2).lathe([[0, -0.23], [0.05, -0.23, 1], [0.05, 0.23, 1], [0, 0.23]], 12, { tone: () => 0.4 }).pop();
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU4 + 0.5;
      m.color("metal", "white").tube([[cos15(a) * R * 0.72, bowl(R * 0.72), sin15(a) * R * 0.72], [cos15(a) * 0.035, 0.79, sin15(a) * 0.035]], () => 0.01, 5, { tone: () => 0.5 });
    }
    m.color("roof", "roofLight").push().move(0, 0.74, 0).lathe([[0, 0], [0.05, 0.01], [0.065, 0.05], [0.05, 0.11], [0, 0.13]], 12, { tone: (y) => y * 6 }).pop();
    m.color("glow");
    bead(m, 0, 0.9, 0, 0.02, 8, { glow: 1 });
    m.pop();
  }
};

// src/core/wonders.js
var { sin: sin16, cos: cos16, PI: PI14, hypot: hypot17, max: max19, min: min19, pow: pow11, abs: abs16, round: round7, sqrt: sqrt13, exp: exp4 } = Math;
var TAU5 = PI14 * 2;
function crust(m, rows, { pick, tone, more = () => ({}), closed = true, soft: soft3 = 0.4 }) {
  const n = rows.length, w = rows[0].length, sub5 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const normal = rows.map((row, i) => row.map((p, j) => {
    const a = rows[max19(0, i - 1)][j], b = rows[min19(n - 1, i + 1)][j], c = closed ? row[(j + w - 1) % w] : row[max19(0, j - 1)], d = closed ? row[(j + 1) % w] : row[min19(w - 1, j + 1)];
    return unit2(cross(sub5(d, c), sub5(b, a)));
  }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < (closed ? w : w - 1); j++) {
    const k = (j + 1) % w, P = [rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]], N = [normal[i][j], normal[i][k], normal[i + 1][k], normal[i + 1][j]];
    const g = unit2(cross(sub5(P[2], P[0]), sub5(P[3], P[1]))), c = pick(g, P[0], i, j);
    m.color(...c);
    const ids2 = P.map((p, q) => m.dot(...p, ...unit2([0, 1, 2].map((e) => g[e] * (1 - soft3) + N[q][e] * soft3)), clamp(tone(p, g, q)), more(p, g)));
    m.quad(...ids2);
  }
}
function tuft(m, r, x, y, z, s = 1, out = [0, 1, 0], n = 4) {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU5, d = unit2([cos16(a) * 0.5 + out[0] * 0.8, 1 + out[1] * 0.4, sin16(a) * 0.5 + out[2] * 0.8]);
    m.color("grass", "grassLight").leaf(x + cos16(a) * 0.04 * s, y - 0.02, z + sin16(a) * 0.04 * s, d, [-sin16(a), 0, cos16(a)], r.range(0.13, 0.24) * s, 0.045 * s, { droop: 0.35, blunt: 0.3, shine: [0, 1, 0], t0: 0.1, t1: 0.9, more: { sway: 0.22, thin: 0.5, phase: r() } });
  }
}
function littleTree(m, r, x, y, z, s, { bloom = false, lean = 0, turn = r() * TAU5 } = {}) {
  const c = cos16(turn) * lean, q = sin16(turn) * lean, at2 = (a) => [x + a[0] * s, y + a[1] * s, z + a[2] * s];
  m.color("trunk", "trunkLight").tube(curve(at2([0, -0.08, 0]), at2([c * 0.1, 0.3, q * 0.1]), at2([c * 0.6, 0.55, q * 0.6]), at2([c, 0.86, q]), 6), (t) => lerp(0.075, 0.035, t) * s * (1 + 0.6 * pow11(1 - t, 6)), 7, { tone: (t, w) => clamp(0.4 + 0.3 * cos16(w)), more: { sway: 0.1, open: 0.8 } });
  const o = at2([c * 1.15, 1.12, q * 1.15]), crown2 = crownOf([[...o, 0.52 * s, 0.32 * s, 0.52 * s], [o[0] - c * 0.35 * s, o[1] + 0.22 * s, o[2] - q * 0.35 * s, 0.34 * s, 0.27 * s, 0.34 * s], [o[0] + 0.24 * s, o[1] - 0.06 * s, o[2] + 0.12 * s, 0.32 * s, 0.22 * s, 0.32 * s]], 0.2 * s, o[1] - 0.22 * s);
  dress(m, crown2, o, r, { sprays: 90, size: 0.34 * s, art: bloom ? "flower" : "oval", colors: bloom ? ["bloomDeep", "bloomLight", "bloomDeep"] : ["leaf", "leafLight", "leafDeep"], top: o[1] + 0.5 * s, low: o[1] - 0.3 * s, sway: 0.35, core: 0.85, coreLevel: 1 });
}
function vine(m, r, x, y, z, len, { size = 0.13, lean = 0.08, colors = ["leaf", "leafLight"], sway = 0.45 } = {}) {
  const a0 = r() * TAU5, bx = cos16(a0) * lean * len, bz = sin16(a0) * lean * len, n = max19(3, round7(len / (size * 0.62))), at2 = (t) => [x + bx * t * t, y - len * t, z + bz * t * t];
  m.color("leafDeep", "leaf").tube([at2(0), at2(0.35), at2(0.7), at2(1)], (t) => lerp(0.012, 4e-3, t), 3, { cap: false, tone: () => 0.5, more: { sway: sway * 0.6, open: 0.7 } });
  m.color(...colors);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.4) / n, p = at2(t), a = a0 + i * 2.4 + r.bell() * 0.3, c = cos16(a), q = sin16(a), s = size * lerp(1.1, 0.6, t) * r.range(0.85, 1.12);
    m.leaf(p[0], p[1], p[2], unit2([c * 0.8, -0.72, q * 0.8]), [-q, 0, c], s * 1.35, s * 0.86, { fold: 0.16, droop: 0.18, shine: unit2([c * 0.8, 0.7, q * 0.8]), t0: 0.12 + 0.2 * r(), t1: 0.85, blunt: 0.4, more: { open: 0.75 + 0.2 * t, sway: sway * (0.45 + 0.55 * t), thin: 0.7, phase: r() } });
  }
}
function prism(m, r, w, H, glow = 0.5) {
  const six = (R, y) => Array.from({ length: 6 }, (_, k) => {
    const q = k / 6 * TAU5;
    return [cos16(q) * R * (k % 2 ? 1 : 0.86), y, -sin16(q) * R * (k % 2 ? 1 : 0.86)];
  });
  const low = six(w * 0.76, 0), mid = six(w, H * r.range(0.68, 0.78)), tip = [r.range(-0.3, 0.3) * w, H, r.range(-0.3, 0.3) * w];
  m.color("crystal", "crystalLight");
  for (let k = 0; k < 6; k++) {
    const e = (k + 1) % 6, shade = 0.12 + 0.6 * (k * 5 % 6) / 6, more = (g) => ({ open: 0.45 + 0.55 * g, thin: 0.5, glow: glow * (0.25 + 0.75 * (1 - g)) }), nx = cos16((k + 0.5) / 6 * TAU5), nz = -sin16((k + 0.5) / 6 * TAU5);
    const rings = [0, 0.3, 0.65, 1].map((f) => [0, 1, 2].map((c) => lerp(low[k][c], mid[k][c], f)).concat([0, 1, 2].map((c) => lerp(low[e][c], mid[e][c], f)), f));
    for (let b = 0; b < 3; b++) {
      const A = rings[b], B = rings[b + 1], t = (f) => shade * lerp(0.45, 1, f);
      m.quad(m.dot(A[0], A[1], A[2], nx, 0.05, nz, t(A[6]), more(A[6])), m.dot(A[3], A[4], A[5], nx, 0.05, nz, t(A[6]), more(A[6])), m.dot(B[3], B[4], B[5], nx, 0.05, nz, t(B[6]), more(B[6])), m.dot(B[0], B[1], B[2], nx, 0.05, nz, t(B[6]), more(B[6])));
    }
    m.face([mid[k], mid[e], tip], clamp(shade + 0.34), more(1));
  }
}
var wonders2 = {
  // A tree with a whole house in it: stairs around the trunk, windows, a balcony and lights among the leaves.
  greattree(m, r) {
    const top = 6.4, spine = [[0, -0.5, 0], [0.02, 0.3, 0.02], [0.1, 1.1, 0.04], [0.02, 1.9, 0.02], [-0.08, 2.6, -0.04], [-0.02, 3.3, -0.02]];
    const path = Array.from({ length: 19 }, (_, i) => {
      const u = i / 18 * 5, k = min19(4, Math.floor(u)), f = u - k, e = f * f * (3 - 2 * f);
      return [0, 1, 2].map((c) => c === 1 ? lerp(spine[k][c], spine[k + 1][c], f) : lerp(spine[k][c], spine[k + 1][c], e));
    });
    const R = (t) => lerp(0.6, 0.36, pow11(t, 0.8)) * (1 + 0.95 * pow11(1 - t, 6)) * (1 + 0.32 * smooth(0.82, 1, t)), at2 = (y) => {
      const t = clamp((y + 0.5) / 3.8), p = path[round7(t * 18)];
      return [p[0], p[2], R(t)];
    };
    m.color("trunk", "trunkLight").tube(path, R, 20, { wave: (w, t) => 1 + (0.11 * sin16(w * 5 + t * 3.2) + 0.045 * sin16(w * 11 - t * 6)) * (1 - 0.45 * t), tone: (t, w) => clamp(0.4 + 0.3 * sin16(w * 5 + t * 3.2) + 0.16 * sin16(w * 11 - t * 6)), more: (t) => ({ open: 0.5 + 0.4 * clamp(t * 3) * (1 - 0.4 * t) }) });
    rim(9, (a, i) => {
      if (abs16((a + PI14 * 4) % TAU5 - PI14 / 2) < 0.3) return;
      const far3 = r.range(1.45, 1.95), b = a + r.range(-0.25, 0.25);
      m.color("trunk", "trunkLight").tube(curve([cos16(a) * 0.5, 0.95, sin16(a) * 0.5], [cos16(a) * 0.95, 0.42, sin16(a) * 0.95], [cos16(b) * far3 * 0.74, 0.12, sin16(b) * far3 * 0.74], [cos16(b) * far3 * 1.05, -0.5, sin16(b) * far3 * 1.05], 11), (t) => lerp(0.22, 0.085, t), 8, { tone: (t, w) => clamp(0.4 + 0.35 * cos16(w * 2 + i)), more: { open: 0.7 } });
    }, 0.35);
    const turn = r() * TAU5, masses = [[0, 4.75, 0, 1.55, 0.95, 1.55], [0.15, 5.5, -0.1, 0.95, 0.68, 0.95]];
    for (let i = 0; i < 7; i++) {
      const a = turn + i / 7 * TAU5 + r.range(-0.2, 0.2), far3 = r.range(1.2, 1.62), y = r.range(3.95, 4.5), s = [cos16(a) * 0.16, 2.95, sin16(a) * 0.16], e = [cos16(a) * far3, y, sin16(a) * far3], line3 = curve(s, [cos16(a) * 0.4, 3.35, sin16(a) * 0.4], [cos16(a) * far3 * 0.75, y - 0.42, sin16(a) * far3 * 0.75], e, 8);
      m.color("trunk", "trunkLight").tube(line3, (t) => lerp(0.2, 0.07, t), 8, { tone: (t, w) => clamp(0.35 + 0.3 * cos16(w + i)), more: { open: 0.6 } });
      masses.push([cos16(a) * far3 * 1.02, y + 0.16, sin16(a) * far3 * 1.02, r.range(0.78, 0.98), r.range(0.46, 0.6), r.range(0.78, 0.98)]);
    }
    const crown2 = crownOf(masses, 0.42, 3.72);
    dress(m, crown2, [0, 4.6, 0], r, { sprays: 880, size: 0.62, stray: 0.75, out: 0.42, top, low: 3.5, sway: 0.4, core: 0.92, coreLevel: 3, bend: 0.14 });
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4 + 0.3, q = r.range(0.95, 1.95), len = r.range(0.45, 1.3);
      if (crown2.distance(cos16(a) * q, 3.98, sin16(a) * q) > 0.03) continue;
      vine(m, r, cos16(a) * q, 4.02, sin16(a) * q, len, { size: 0.14 });
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + 1.1, q = 0.75 + i % 4 * 0.26, y = 3.05 + i * 7 % 5 * 0.16;
      m.color("stem", "wall").tube([[cos16(a) * q, 3.95, sin16(a) * q], [cos16(a) * q, y + 0.05, sin16(a) * q]], () => 7e-3, 3, { cap: false, more: { sway: 0.12 } });
      m.color("glow").push().move(cos16(a) * q, y, sin16(a) * q).lathe([[0, -0.075], [0.05, -0.05], [0.062, 0], [0.04, 0.05], [0, 0.065]], 8, { more: { glow: 1, sway: 0.12 } }).pop();
    }
    const steps = 24, from = PI14 / 2 + 0.72, turnBy = TAU5 * 0.78;
    for (let i = 0; i < steps; i++) {
      const u = i / (steps - 1), a = from + u * turnBy, y = 0.02 + u * 2.02, [x, z, q] = at2(y);
      m.color("wood", "woodLight").push().move(x + cos16(a) * (q + 0.13), y, z + sin16(a) * (q + 0.13)).turnY(-a).box(0.42, 0.045, 0.2, 0.01, { tone: () => 0.35 + i * 7 % 5 * 0.12 }).pop();
      if (i % 3 === 0) {
        m.color("wood", "woodLight");
        m.push().move(x + cos16(a) * (q + 0.3), y + 0.03, z + sin16(a) * (q + 0.3)).box(0.026, 0.3, 0.026, 5e-3, { tone: () => 0.5 }).pop();
      }
    }
    m.color("wood", "woodLight").tube(Array.from({ length: 22 }, (_, i) => {
      const u = i / 21, a = from + u * turnBy, y = 0.02 + u * 2.02, [x, z, q] = at2(y);
      return [x + cos16(a) * (q + 0.3), y + 0.32, z + sin16(a) * (q + 0.3)];
    }), () => 0.015, 5, { tone: () => 0.6 });
    const [bx, bz, bq] = at2(2.1), a0 = from + turnBy + 0.12, a1 = a0 + 2.7;
    m.push().move(bx, 2.08, bz);
    m.color("wood", "woodLight").lathe([[bq - 0.08, -0.03], [bq + 0.44, -0.03, 1], [bq + 0.44, 0.03, 1], [bq - 0.08, 0.03]], 18, { from: a0 - TAU5, to: a1 - TAU5, tone: (y, q, a) => y > 0 ? 0.55 + 0.2 * sin16(a * 26) : 0.2 });
    m.tube(Array.from({ length: 13 }, (_, i) => {
      const a = lerp(a0, a1, i / 12);
      return [cos16(a) * (bq + 0.41), 0.31, sin16(a) * (bq + 0.41)];
    }), () => 0.018, 5, { tone: () => 0.6 });
    for (let i = 0; i <= 9; i++) {
      const a = lerp(a0 + 0.03, a1 - 0.03, i / 9);
      m.push().move(cos16(a) * (bq + 0.41), 0.02, sin16(a) * (bq + 0.41)).box(0.028, 0.3, 0.028, 5e-3, { tone: () => 0.5 }).pop();
      if (i % 3 === 1) m.color("trunk", "wood").tube([[cos16(a) * (bq + 0.36), -0.03, sin16(a) * (bq + 0.36)], [cos16(a) * (bq - 0.04), -0.42, sin16(a) * (bq - 0.04)]], () => 0.026, 5, { tone: () => 0.4 }).color("wood", "woodLight");
    }
    m.pop();
    const eye2 = (a, y, w, h, isDoor) => {
      const [x, z, q] = at2(y + 0.1);
      m.push().move(x + sin16(a) * (q - 0.02), y, z + cos16(a) * (q - 0.02)).turnY(a);
      m.color("wood", "woodLight");
      slab2(m, arch(w + 0.13, h + 0.1, 8, -0.035), -0.3, 0.075, { front: 0.35, side: 0.2 });
      if (isDoor) door(m, 0, 0, 0.08, { w, h, color: "roof", frame: "wood" });
      else pane(m, 0, 0, 0.08, { w, h, shutters: false });
      m.pop();
    };
    eye2(PI14 / 2 - (a0 + a1) / 2, 2.11, 0.24, 0.42, true);
    eye2(0, 1.2, 0.19, 0.24);
    eye2(PI14 / 2 - a0 - 0.5, 2.3, 0.15, 0.2);
    eye2(-2.2, 1.35, 0.17, 0.22);
    m.push().move(0, -0.02, 0.98);
    m.color("wood", "woodLight").push().move(0, -0.3, -0.18).box(0.52, 0.84, 0.42, 0.02, { tone: (y) => 0.4 + 0.2 * y }).pop();
    gable(m, { w: 0.52, d: 0.42, y: 0.52, high: 0.26, overX: 0.08, overZ: 0.08, rows: 3, cols: 4, random: r, swing: 0.03, colors: ["roof", "roofLight"] });
    door(m, 0, 0.02, 0.045, { w: 0.25, h: 0.42, color: "roofAlt", frame: "stone" });
    m.pop();
  },
  // Towers of every height behind one wall.
  castle(m, r) {
    const course = (y, q, a) => clamp(0.35 + 0.28 * sin16(a * 8 + Math.floor(y * 7) * 1.7) * sin16(y * 44)), blocks = (y, p) => clamp(0.3 + 0.25 * y + 0.14 * sin16(p[0] * 21 + p[2] * 17 + p[1] * 9));
    const teeth = (n4, R, y, s = 0.11) => rim(n4, (a) => m.push().turnY(-a).move(R, y, 0).box(s * 0.8, s * 1.3, s * 1.35, 0.014, { tone: (q) => 0.35 + 0.4 * q }).pop());
    const tower = (x, z, R, h, roof, { colors = ["roofAlt", "roofAlt"], plaster = false, look = [0], flag = true, neck = 0.24 } = {}) => {
      m.push().move(x, 0, z);
      m.color(plaster ? "wall" : "stone", plaster ? "wallDeep" : "stoneLight").lathe([[R * 1.2, -0.6], [R * 1.14, 0.05], [R, 0.32], [R * 0.97, h - 0.2], [R * 1.2, h - 0.03, 1], [R * 1.2, h + 0.07, 1], [R * 0.98, h + 0.07, 1], [R * 0.98, h], [0, h]], 16, { tone: plaster ? (y) => clamp(0.5 - y * 0.16) : course });
      m.color("stone", "stoneLight");
      teeth(max19(7, round7(R * 26)), R * 1.1, h + 0.05, 0.1);
      m.color("wall", "wallDeep").lathe([[R * 0.8, h], [R * 0.8, h + neck + 0.06]], 14, { tone: (y) => clamp(0.6 - (y - h) * 2) });
      for (const a of look) {
        pane(m, sin16(a) * R * 0.795, h + 0.07, cos16(a) * R * 0.795, { face: a, w: 0.09, h: 0.13, shutters: false, sill: false });
        for (let y = 0.8; y < h - 0.5; y += 0.72) pane(m, sin16(a + y) * R * 0.985, y, cos16(a + y) * R * 0.985, { face: a + y, w: 0.1, h: 0.19, shutters: false, sill: false });
      }
      hood(m, R * 1.12, h + neck, roof, { colors, bell: 0.55 });
      m.color("metal", "glow").push().move(0, h + neck + roof - 0.03, 0).lathe([[0.02, 0], [0.034, 0.035], [8e-3, 0.07], [8e-3, 0.36], [0, 0.37]], 6, { tone: () => 0.5 });
      if (flag) {
        m.color("roof", "roofLight");
        let last = null;
        for (let i = 0; i <= 5; i++) {
          const u = i / 5, p = [0.01 + u * 0.3, 0.27 - u * 0.03, 0.03 * sin16(u * 5)], w = 0.13 * (1 - u * 0.75), more = { sway: 0.4 * u, thin: 0.4, phase: x };
          const now = [m.dot(p[0], p[1] - w / 2, p[2], 0.2, 0.1, 1, 0.3 + 0.3 * sin16(u * 5), more), m.dot(p[0], p[1] + w / 2, p[2], 0.2, 0.1, 1, 0.5, more)];
          if (last) m.quad(last[0], now[0], now[1], last[1]);
          last = now;
        }
      }
      m.pop().pop();
    };
    m.color("stone", "stoneLight").lathe([[1.86, -0.6], [1.8, 0.02, 1], [1.72, 0.07, 1], [0, 0.07]], 28, { tone: (y, q, a) => q > 1.71 ? clamp(0.35 + 0.35 * sin16(a * 14)) : 0.6 });
    const n = 7, W = 1.42, P = Array.from({ length: n }, (_, i) => {
      const a = PI14 / 2 + (i + 0.5) / n * TAU5;
      return [cos16(a) * W, sin16(a) * W, a];
    });
    P.forEach(([x, z, a], i) => {
      const [u, w] = P[(i + 1) % n], L = hypot17(u - x, w - z), front = i === n - 1;
      const gap = front ? 0.42 : 0, mid = [(x + u) / 2, (z + w) / 2], ang = Math.atan2(w - z, u - x);
      for (const s of gap ? [-1, 1] : [0]) {
        const len = gap ? (L - gap) / 2 : L, off = gap ? s * (gap + len) / 2 : 0;
        m.push().move(mid[0] + cos16(ang) * off, -0.1, mid[1] + sin16(ang) * off).turnY(-ang);
        m.color("stone", "stoneLight").box(len, 0.72, 0.15, 0.012, { tone: blocks });
        const k = max19(1, round7(len / 0.19));
        for (let j = 0; j < k; j++) m.push().move(((j + 0.5) / k - 0.5) * len, 0.7, 0).box(0.1, 0.12, 0.15, 0.012, { tone: (q) => 0.4 + 0.3 * q }).pop();
        m.pop();
      }
      tower(x, z, 0.2, front || i === 0 ? 0.98 : [0.82, 1, 0.9, 1.05, 0.84, 1, 0.98][i], 0.5, { look: [PI14 / 2 - a], flag: i % 3 === 0, colors: i % 2 ? ["roof", "roofLight"] : ["roofAlt", "roofAlt"], neck: 0.16 });
    });
    m.push().move(0, 0, W * cos16(PI14 / n) + 0);
    m.color("stone", "stoneLight");
    for (const s of [-1, 1]) m.push().move(s * 0.24, -0.1, 0).box(0.17, 1, 0.27, 0.016, { tone: blocks }).pop();
    m.push().move(0, 0.55, 0).box(0.4, 0.35, 0.23, 0.014, { tone: blocks }).pop();
    for (const x of [-0.24, -0.08, 0.08, 0.24]) m.push().move(x, 0.89, 0.05).box(0.1, 0.12, 0.14, 0.012, { tone: () => 0.6 }).pop();
    door(m, 0, 0.05, 0.03, { w: 0.29, h: 0.48, color: "wood" });
    m.color("roof", "roofLight");
    sheet(m, [[-0.07, 0.86, 0.122], [0.07, 0.86, 0.122], [0.07, 0.68, 0.122], [0, 0.62, 0.122], [-0.07, 0.68, 0.122]], [0, 0, 1], 0.3);
    m.pop();
    m.push().move(0.05, 0.05, -0.12);
    m.color("wall", "wallDeep").push().move(0, 0, 0).box(1.08, 1.5, 0.9, 0.03, { tone: (y) => clamp(0.58 - y * 0.5) }).pop();
    for (const x of [-0.54, 0.54]) for (const z of [-0.45, 0.45]) {
      m.color("stone", "stoneLight").push().move(x, 0, z).box(0.16, 1.56, 0.16, 0.02, { tone: blocks }).pop();
    }
    gable(m, { w: 1.02, d: 0.86, y: 1.5, high: 0.62, overX: 0.06, overZ: 0.1, rows: 6, cols: 8, random: r, colors: ["roof", "roofLight"], swing: 0.05 });
    m.color("wall", "wallDeep");
    for (const s of [-1, 1]) sheet(m, [[s * 0.51, 1.46, -0.43], [s * 0.51, 1.46, 0.43], [s * 0.51, 2.08, 0]], [s, 0, 0], 0.2);
    for (const x of [-0.3, 0, 0.3]) pane(m, x, 0.92, 0.455, { w: 0.13, h: 0.3, shutters: false });
    door(m, 0, 0.02, 0.458, { w: 0.26, h: 0.46, color: "roofAlt" });
    for (const s of [-1, 1]) {
      pane(m, s * 0.3, 0.35, 0.455, { w: 0.12, h: 0.22, shutters: false });
      for (const y of [0.4, 0.95]) pane(m, s * 0.545, y, 0, { face: s * PI14 / 2, w: 0.13, h: 0.26, shutters: false });
      pane(m, s * 0.25, 0.7, -0.455, { face: PI14, w: 0.13, h: 0.28, shutters: false });
    }
    m.pop();
    tower(-0.62, -0.6, 0.3, 2.75, 1.15, { look: [0, 2.1, 4.2], plaster: true });
    tower(0.68, -0.52, 0.24, 2.1, 0.95, { look: [0, 2.1, 4.2], colors: ["roof", "roofLight"], plaster: true });
    tower(0.02, -0.86, 0.21, 3.45, 1.05, { look: [0, 2.1, 4.2] });
    tower(0.62, 0.34, 0.17, 1.62, 0.72, { look: [0, PI14 / 2], plaster: true });
    for (const [x, z] of [[-0.72, 0.52], [-0.35, 0.86], [0.42, 0.9]]) green(m, x, 0.1, z, 0.24, r, [0, 1, 0], 0.4, 16);
  },
  // A bridge that nobody built, with a wind-bent tree on top.
  arch(m, r) {
    const n = 34, w = 18, seed2 = r() * 9, rows = [], wide2 = 1.5, tall = 2.5;
    const wob = (x, y, z) => sin16(x * 2.3 + seed2) * sin16(y * 2.9 + seed2 * 2) * sin16(z * 2.6 + 1 + seed2), F = (t) => {
      const a = PI14 * lerp(-0.1, 1.1, t);
      return [-cos16(a) * wide2 * (1 + 0.12 * sin16(a * 2 + seed2)), sin16(a) * tall - 0.1, 0.16 * sin16(a * 2 + seed2)];
    };
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = F(t), q = F(min19(1, t + 0.02)), o = F(max19(0, t - 0.02)), T = unit2([q[0] - o[0], q[1] - o[1], q[2] - o[2]]), N = unit2(cross(T, [0, 0, 1])), B = cross(T, N), thick = lerp(0.78, 0.4, pow11(sin16(PI14 * t), 0.7)), row = [];
      for (let j = 0; j < w; j++) {
        const a = j / w * TAU5, c = cos16(a), s = sin16(a) * 0.86, e = [0, 1, 2].map((k2) => N[k2] * c + B[k2] * s), x = [0, 1, 2].map((k2) => p[k2] + e[k2] * thick);
        const ledge = 0.075 * smooth(-0.4, 0.6, sin16(x[1] * 7.5 + wob(...x) * 2.4)), k = thick * (1 + 0.24 * wob(...x) + 0.08 * sin16(a * 3 + i * 0.5)) + ledge * (1 - abs16(e[1]));
        row.push([0, 1, 2].map((d) => p[d] + e[d] * k));
      }
      rows.push(row);
    }
    crust(m, rows, { pick: (g, p) => g[1] > 0.55 && p[1] > 1.5 ? ["grass", "grassLight"] : ["rock", "rockLight"], tone: (p, g) => g[1] > 0.55 && p[1] > 1.5 ? 0.35 : 0.3 + 0.3 * g[1] + 0.26 * smooth(-0.3, 0.7, sin16(p[1] * 7.5 + wob(...p) * 2.4)), more: (p, g) => ({ open: clamp(0.5 + 0.35 * g[1] + p[1] * 0.12) }), soft: 0.45 });
    for (let i = 4; i < n - 3; i++) for (let j = 0; j < w; j++) {
      const p = rows[i][j], a = rows[i - 1][j], b = rows[i + 1][j], c = rows[i][(j + w - 1) % w], d = rows[i][(j + 1) % w], g = unit2(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
      if (g[1] < 0.42 || p[1] < 1.5) continue;
      for (let k = 0; k < (g[1] < 0.7 ? 5 : 2); k++) tuft(m, r, p[0] + r.bell() * 0.07, p[1] + 0.01, p[2] + r.bell() * 0.07, g[1] < 0.7 ? 1.25 : 1, g[1] < 0.7 ? [g[0], -0.6, g[2]] : [0, 1, 0], 3);
    }
    let peak = [0, 0, 0];
    for (const row of rows) for (const p of row) if (p[1] > peak[1]) peak = p;
    littleTree(m, r, peak[0] + 0.1, peak[1] - 0.03, peak[2] * 0.4, 1.15, { lean: 0.42, turn: 0.2, bloom: true });
    for (let i = 0; i < 22; i++) {
      const t = lerp(0.18, 0.82, (i + 0.5) / 22), row = rows[round7(t * n)], p = row.reduce((a, b) => b[1] < a[1] ? b : a), z = p[2] + r.range(-0.3, 0.3);
      vine(m, r, p[0] + r.bell() * 0.05, p[1] + 0.07, z, r.range(0.25, 0.95) * (0.65 + 0.5 * sin16(PI14 * t)), { size: 0.12 });
    }
  },
  // A crown of crystals as tall as houses.
  crystals(m, r) {
    const list = [[0, 0, 0.5, 4.3, 0, 0.03]];
    for (let i = 0; i < 6; i++) list.push([i * 1.047 + r.range(-0.2, 0.2), r.range(0.52, 0.68), r.range(0.28, 0.38), r.range(2.2, 3.2), 0, r.range(0.16, 0.3)]);
    for (let i = 0; i < 9; i++) list.push([i * 0.698 + r.range(-0.2, 0.2), r.range(0.95, 1.2), r.range(0.15, 0.24), r.range(0.9, 1.6), 0, r.range(0.38, 0.62)]);
    for (const [a, out, w, H, , tilt] of list) {
      m.push().move(cos16(a) * out, -0.3, sin16(a) * out).turnY(-a).turnZ(-tilt).turnY(r() * 3);
      prism(m, r, w, H + 0.3, 0.55);
      m.pop();
    }
    rim(16, (a, i) => {
      const q = r.range(1.28, 1.5), s = r.range(0.14, 0.26);
      m.color("rock", "rockLight").push().move(cos16(a) * q, -0.1, sin16(a) * q).turnY(-a + r.bell() * 0.4).turnZ(r.range(0.2, 0.6)).box(s * 1.6, s * 1.7, s * 1.5, s * 0.28, { tone: (y) => 0.2 + 0.5 * y + i % 3 * 0.1 }).pop();
    });
  },
  // A snail's shell that somebody moved into.
  shellhouse(m, r) {
    const turns = 4.6, growth = 2.75, steps = 132, sides3 = 26, H = 1.9, A = 0.66, C = 0.72, mouth = 0.32, tilt = 0.5;
    const lay2 = ([x, y, z]) => [x * cos16(tilt) - y * sin16(tilt), x * sin16(tilt) + y * cos16(tilt), z];
    const K = (s) => exp4((s - 1) * growth), raw = (s) => {
      const k = K(s), a = mouth + (s - 1) * turns * TAU5;
      return lay2([cos16(a) * C * k, (1 - k) * H, sin16(a) * C * k]);
    }, away = (s) => {
      const a = mouth + (s - 1) * turns * TAU5;
      return lay2([cos16(a), 0, sin16(a)]);
    };
    let lowest = 9;
    for (let i = 0; i <= 40; i++) {
      const s = 0.78 + 0.22 * (i / 40);
      lowest = min19(lowest, raw(s)[1] - A * K(s));
    }
    const shift2 = [0.1, -lowest - 0.13, -0.32], at2 = (s) => raw(s).map((v, e2) => v + shift2[e2]);
    const rows = [], tones = [];
    for (let i = 0; i <= steps; i++) {
      const s = i / steps, p = at2(s), q2 = at2(min19(1.02, s + 4e-3)), o = at2(s - 4e-3), T2 = unit2([q2[0] - o[0], q2[1] - o[1], q2[2] - o[2]]), k = K(s), out = away(s), N = unit2([0, 1, 2].map((e2) => out[e2] - T2[e2] * (out[0] * T2[0] + out[1] * T2[1] + out[2] * T2[2]))), B = cross(T2, N), row = [], tr = [];
      for (let j = 0; j < sides3; j++) {
        const a = j / sides3 * TAU5, rib = 1 + 0.03 * sin16(s * turns * TAU5 * 3.5) + 0.05 * pow11(max19(0, cos16(a - 0.9)), 6), f = A * k * rib * (1 + 0.1 * smooth(0.965, 1, s));
        row.push([0, 1, 2].map((e2) => p[e2] + (N[e2] * cos16(a) + B[e2] * sin16(a)) * f));
        tr.push(clamp(0.12 + 0.5 * smooth(0.35, 0.75, sin16(a * 3 + 0.6)) + 0.16 * sin16(s * turns * TAU5 * 3.5) + 0.2 * smooth(0.5, 0, s)));
      }
      rows.push(row);
      tones.push(tr);
    }
    m.color("white", "bloom");
    const ids2 = rows.map((row, i) => row.map((p, j) => {
      const a = rows[max19(0, i - 1)][j], b = rows[min19(steps, i + 1)][j], c = row[(j + sides3 - 1) % sides3], d = row[(j + 1) % sides3];
      const g = unit2(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
      return m.dot(...p, ...g, tones[i][j], { open: clamp(0.55 + 0.25 * g[1] + p[1] * 0.1), thin: 0.2 });
    }));
    for (let i = 0; i < steps; i++) for (let j = 0; j < sides3; j++) {
      const k = (j + 1) % sides3;
      m.quad(ids2[i][j], ids2[i][k], ids2[i + 1][k], ids2[i + 1][j]);
    }
    const e = at2(1), q = at2(1.004), T = unit2([q[0] - e[0], q[1] - e[1], q[2] - e[2]]), face = Math.atan2(T[0], T[2]), lip = rows[steps];
    m.color("bloomLight", "white").tube([...lip, lip[0], lip[1]], () => 0.085, 8, { tone: (t, w) => 0.4 + 0.3 * cos16(w), cap: false });
    m.push().move(e[0], e[1], e[2]).turnY(face).turnX(-Math.asin(T[1]));
    m.color("wood", "woodLight");
    const disc = Array.from({ length: 20 }, (_, i) => [cos16(i / 20 * TAU5) * A * 1.06, sin16(i / 20 * TAU5) * A * 1.06, -0.03]);
    sheet(m, disc, [0, 0, 1], (p) => clamp(0.42 + 0.22 * sin16(p[0] * 34)));
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.14, h = sqrt13(max19(0, (A * 0.97) ** 2 - x * x));
      m.color("wood", "trunk").push().move(x, -h, -0.024).box(0.012, h * 2, 8e-3, 1e-3, { tone: () => 0.6 }).pop();
    }
    door(m, 0, -0.52, -0.02, { w: 0.3, h: 0.5, color: "roofAlt", frame: "stone" });
    pane(m, 0, 0.14, -0.022, { w: 0.24, h: 0.24, round: true, shutters: false, sill: false });
    for (const s of [-1, 1]) pane(m, s * 0.37, -0.2, -0.022, { w: 0.14, h: 0.18, shutters: false });
    m.pop();
    for (const [s, a] of [[0.93, 0.5], [0.905, 0.35], [0.86, 0.25], [0.83, 0.45], [0.8, 0], [0.7, 0.1]]) {
      const p = at2(s), k = K(s) * A, o = away(s), u = lay2([0, 1, 0]), n = unit2([0, 1, 2].map((e2) => o[e2] * cos16(a) + u[e2] * sin16(a)));
      if (p[1] + n[1] * k < 0.42 || n[1] < -0.35 || n[1] > 0.7) continue;
      m.push().move(p[0] + n[0] * k * 1, p[1] + n[1] * k * 1, p[2] + n[2] * k * 1).turnY(Math.atan2(n[0], n[2])).turnX(-Math.asin(clamp(n[1], -1, 1)));
      const w = 0.26 * K(s);
      m.color("bloomLight", "white").push().turnX(PI14 / 2).lathe([[w * 0.62, -0.05], [w * 0.74, 0.02], [w * 0.6, 0.05, 1], [w * 0.5, 0.03]], 12, { tone: () => 0.6 }).pop();
      m.color("glow").push().turnX(PI14 / 2).lathe([[w * 0.56, 0.03], [0, 0.034]], 12, { more: { glow: 0.6 } }).pop();
      m.pop();
    }
    const foot = [e[0] + T[0] * 0.3, 0, e[2] + T[2] * 0.3];
    m.color("stone", "stoneLight");
    for (let i = 0; i < 3; i++) m.push().move(foot[0] + T[0] * i * 0.27 + 0.03 * (i % 2), -0.06 - i * 0.012, foot[2] + T[2] * i * 0.27).turnY(0.3 * i).lathe([[0.17, -0.12], [0.16, 0.06], [0.12, 0.08, 1], [0, 0.08]], 9, { wave: (a) => 1 + 0.08 * sin16(a * 3 + i), tone: () => 0.6 }).pop();
    green(m, -0.95, 0, 0.42, 0.3, r, [0, 1, 0], 0.4, 18);
    green(m, 1, 0, 0.1, 0.24, r, [0, 1, 0], 0.55, 16);
  },
  // Small islands in the air, chained up so they don't drift away.
  islets(m, r) {
    const list = [[0.35, 1.75, 0.2, 1.05], [-0.75, 3, -0.35, 0.82], [0.5, 4.15, -0.4, 0.66], [-0.25, 5.2, 0.35, 0.5]], turn = r() * TAU5;
    const spin = (x, z) => [x * cos16(turn) - z * sin16(turn), x * sin16(turn) + z * cos16(turn)];
    const isle = (x, y, z, q, i) => {
      const s12 = r() * 9, out = (a) => 1 + 0.1 * sin16(a * 3 + s12) + 0.06 * sin16(a * 5 + s12 * 2), n = 24, rows = [], prof = [[1, -0.05], [0.97, -0.13], [0.86, -0.24], [0.8, -0.33], [0.62, -0.46], [0.5, -0.58], [0.3, -0.7], [0.04, -0.78]];
      const stone = { pick: () => ["rock", "rockLight"], tone: (p, g) => 0.36 + 0.3 * smooth(-0.3, 0.7, sin16((p[1] - y) * 17 + sin16(p[0] * 5 + p[2] * 4))) - 0.22 * max19(0, -g[1]), more: (p) => ({ open: clamp(0.88 + (p[1] - y) * 0.35) }), soft: 0.3 };
      const crag = (a, k) => 1 - (k ? 0.24 : 0.04) * pow11(abs16(sin16(a * 3.5 + s12 + k * 0.35)), 0.7) + (k ? 0.07 * sin16(a * 9 + k * 2.3 + s12) : 0);
      prof.forEach(([R, h], k) => rows.push(Array.from({ length: n }, (_, j) => {
        const a = j / n * TAU5;
        return [x + cos16(a) * q * R * out(a) * crag(a, k), y + h * q * (1 + 0.16 * sin16(a * 2 + s12)), z + sin16(a) * q * R * out(a) * crag(a, k)];
      })));
      crust(m, rows.reverse(), stone);
      for (let k = 0; k < 7; k++) {
        const far3 = k ? r.range(0.3, 0.68) : 0.1, a = k * 2.4 + s12, w = (k ? r.range(0.16, 0.26) : 0.4) * q, L = (k ? lerp(1, 0.5, far3) * r.range(0.8, 1.1) : 1.24) * q, cx = x + cos16(a) * far3 * q, cz = z + sin16(a) * far3 * q, h0 = y - q * lerp(0.42, 0.12, far3), side = 8, spike = [];
        for (const [f, d] of [[0.06, 1], [0.34, 0.76], [0.62, 0.5], [0.86, 0.26], [1, 0]]) spike.push(Array.from({ length: side }, (_, j) => {
          const b = j / side * TAU5, g = 1 + 0.2 * sin16(b * 3 + k + d * 4);
          return [cx + cos16(b) * w * f * g + 0.04 * q * sin16(d * 5 + k), h0 - L * d, cz + sin16(b) * w * f * g + 0.04 * q * cos16(d * 4 + k)];
        }));
        crust(m, spike, stone);
      }
      m.color("grass", "grassLight").push().move(x, y, z).lathe([[q * 1, -0.055], [q * 1.03, -0.01], [q * 0.9, 0.05], [q * 0.5, 0.085], [0, 0.09]], n, { wave: (a) => out(a), tone: () => 0.35, more: { open: 1 } }).pop();
      for (let k = 0; k < 46 * q; k++) {
        const a = r() * TAU5, d = sqrt13(r()) * q * 0.95;
        tuft(m, r, x + cos16(a) * d * out(a), y + 0.06, z + sin16(a) * d * out(a), 0.9, [0, 1, 0], 3);
      }
      for (let k = 0; k < 26 * q; k++) {
        const a = k / (26 * q) * TAU5 + r.bell() * 0.05, d = q * out(a);
        tuft(m, r, x + cos16(a) * d, y - 0.01, z + sin16(a) * d, 1.2, [cos16(a) * 1.4, -1.2, sin16(a) * 1.4], 3);
      }
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + s12, d = q * r.range(0.86, 0.98) * out(a);
        vine(m, r, x + cos16(a) * d, y - 0.05, z + sin16(a) * d, r.range(0.3, 0.8) * q, { size: 0.1, sway: 0.35 });
      }
      if (i === 0) {
        littleTree(m, r, x - q * 0.4, y + 0.06, z - q * 0.2, 0.95, { lean: 0.15 });
        littleTree(m, r, x + q * 0.45, y + 0.05, z + q * 0.32, 0.6, { bloom: true });
      }
      if (i === 1) {
        m.push().move(x + 0.12, y + 0.05, z).turnY(-0.4);
        m.color("stone", "stoneLight").push().move(0, -0.05, 0).box(0.56, 0.12, 0.46, 0.02, { tone: () => 0.5 }).pop();
        m.color("wall", "wallDeep").push().move(0, 0.05, 0).box(0.5, 0.36, 0.4, 0.01, { tone: (h) => 0.55 - h * 0.4 }).pop();
        m.color("wall", "wallDeep");
        for (const s of [-1, 1]) sheet(m, [[s * 0.25, 0.4, -0.2], [s * 0.25, 0.4, 0.2], [s * 0.25, 0.68, 0]], [s, 0, 0], 0.2);
        gable(m, { w: 0.5, d: 0.4, y: 0.4, high: 0.3, overX: 0.06, overZ: 0.07, rows: 3, cols: 5, random: r, swing: 0.03 });
        door(m, 0, 0.05, 0.202, { w: 0.15, h: 0.27 });
        pane(m, 0.16, 0.16, 0.2, { w: 0.09, h: 0.12, shutters: false });
        pane(m, -0.252, 0.16, 0, { face: -PI14 / 2, w: 0.1, h: 0.13, shutters: false });
        pane(m, 0.252, 0.16, 0, { face: PI14 / 2, w: 0.1, h: 0.13, shutters: false });
        m.pop();
        littleTree(m, r, x - q * 0.55, y + 0.05, z + q * 0.2, 0.55, {});
      }
      if (i === 2) {
        littleTree(m, r, x, y + 0.06, z, 0.85, { bloom: true, lean: 0.2 });
      }
      if (i === 3) {
        m.push().move(x, y + 0.06, z);
        prism(m, r, 0.12, 0.7, 0.9);
        m.pop();
        for (const [a, h] of [[0.6, 0.4], [2.7, 0.34], [4.6, 0.45]]) {
          m.push().move(x + cos16(a) * 0.17, y + 0.04, z + sin16(a) * 0.17).turnY(-a).turnZ(-0.35);
          prism(m, r, 0.07, h, 0.9);
          m.pop();
        }
      }
    };
    const P = list.map(([x, y, z, q]) => [...spin(x, z), y, q]);
    P.forEach(([x, z, y, q], i) => isle(x, y, z, q, i));
    const chain = (a, b) => {
      const L = hypot17(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = max19(3, round7(L / 0.115)), D = unit2([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), X = unit2(cross(D, abs16(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), Y = cross(D, X);
      for (let i = 0; i < n; i++) {
        const c = [0, 1, 2].map((k) => lerp(a[k], b[k], (i + 0.5) / n)), S = i % 2 ? X : Y, ring = Array.from({ length: 9 }, (_, k) => {
          const w = k / 8 * TAU5;
          return [0, 1, 2].map((e) => c[e] + D[e] * cos16(w) * 0.082 + S[e] * sin16(w) * 0.042);
        });
        m.color("metal", "dark").tube(ring, () => 0.014, 4, { tone: () => 0.4, cap: false });
      }
    };
    for (let i = 0; i < 3; i++) {
      const [x0, z0, y0, q0] = P[i], [x1, z1, y1, q1] = P[i + 1], d = unit2([x1 - x0, 0, z1 - z0]);
      chain([x0 + d[0] * q0 * 0.72, y0 + 0.02, z0 + d[2] * q0 * 0.72], [x1 - d[0] * q1 * 0.42, y1 - 0.5 * q1, z1 - d[2] * q1 * 0.42]);
    }
    m.color("stone", "stoneLight").lathe([[0.52, -0.5], [0.5, 0.08], [0.4, 0.14, 1], [0.3, 0.14, 1], [0.24, 0.26, 1], [0, 0.26]], 12, { wave: (a) => 1 + 0.03 * sin16(a * 6), tone: (y, q, a) => clamp(0.4 + 0.3 * sin16(a * 6)) });
    m.color("metal", "dark").tube(Array.from({ length: 11 }, (_, k) => [cos16(k / 10 * TAU5) * 0.11, 0.33 + sin16(k / 10 * TAU5) * 0.11, 0]), () => 0.026, 6, { tone: () => 0.4, cap: false });
    chain([0, 0.42, 0], [P[0][0], P[0][2] - 1.08 * P[0][3], P[0][1]]);
  },
  // Three vines wound around each other, up and up.
  beanstalk(m, r) {
    const H = 6.2, top = H, twist = 1.75, lean = (y) => [0.16 * sin16(y * 0.7), 0.14 * sin16(y * 0.55 + 1)], vine2 = (k, t) => {
      const y = -0.4 + t * (H + 0.4), a = t * TAU5 * twist + k * TAU5 / 3, q = lerp(0.3, 0.05, pow11(t, 0.8)) + 0.5 * pow11(1 - t, 12), [x, z] = lean(max19(0, y));
      return [x + cos16(a) * q, y, z + sin16(a) * q];
    };
    for (let k = 0; k < 3; k++) m.color(k === 1 ? "leafDeep" : "leaf", k === 1 ? "leaf" : "leafLight").tube(Array.from({ length: 47 }, (_, i) => vine2(k, i / 46)), (t) => lerp(0.17, 0.04, pow11(t, 0.9)), 9, { tone: (t, w) => clamp(0.3 + 0.35 * cos16(w * 2) + 0.2 * t), more: (t) => ({ open: 0.55 + 0.45 * t, sway: 0.3 * pow11(t, 1.6), thin: 0.12 }) });
    const n = 30;
    for (let i = 0; i < n; i++) {
      const t = lerp(0.1, 0.97, i / (n - 1)), k = i % 3, p = vine2(k, t), a = i * 2.4 + 0.5, L = lerp(1.05, 0.42, pow11(t, 0.9)) * r.range(0.85, 1.12), sw = 0.3 * pow11(t, 1.6);
      blade(m, p, a, { length: L, width: L * 0.72, rise: 0.62, fall: 0.86, colors: i % 4 ? ["leaf", "leafLight"] : ["leafDeep", "leaf"], rows: 7, fold: 0.26, phase: r(), sway: [sw, sw + 0.22], tone: [0.1, 0.85], shape: (u) => u < 0.18 ? 0.09 : pow11(sin16(PI14 * clamp((u - 0.16) / 0.84 * 0.8 + 0.2)), 0.75) });
    }
    for (let i = 0; i < 9; i++) {
      const t = lerp(0.18, 0.92, i / 8), p = vine2((i + 1) % 3, t), a = i * 2.4 + 1.9, c = cos16(a), s = sin16(a), w = lerp(0.2, 0.1, t), line3 = [p, [p[0] + c * w, p[1] + w * 0.7, p[2] + s * w]];
      for (let k = 1; k <= 18; k++) {
        const u = k / 18, q = w * pow11(1 - u, 0.8), b = PI14 + u * TAU5 * 1.7;
        line3.push([p[0] + c * (w * 2 + cos16(b) * q), p[1] + w * 0.7 + sin16(b) * q * -1, p[2] + s * (w * 2 + cos16(b) * q)]);
      }
      m.color("leaf", "leafLight").tube(line3, (u) => lerp(0.03, 0.01, u), 5, { tone: () => 0.6, more: { open: 0.9, sway: 0.3 * pow11(t, 1.6) + 0.04 } });
    }
    for (let i = 0; i < 7; i++) {
      const t = lerp(0.22, 0.85, i / 6), p = vine2(i * 2 % 3, t), a = i * 2.4 + 3.4, c = cos16(a), s = sin16(a), L = r.range(0.5, 0.72), q = lerp(0.24, 0.14, t), line3 = curve(p, [p[0] + c * q, p[1] + 0.08, p[2] + s * q], [p[0] + c * q * 1.6, p[1] - L * 0.5, p[2] + s * q * 1.6], [p[0] + c * q * 1.1, p[1] - L, p[2] + s * q * 1.1], 14);
      m.color("leafLight", "grassLight").tube(line3, (u) => u < 0.16 ? 0.014 : 0.062 * pow11(sin16(PI14 * clamp((u - 0.12) / 0.88)), 0.5) * (1 + 0.16 * sin16(u * 42)) + 6e-3, 7, { tone: (u) => 0.3 + 0.4 * u, more: { open: 0.85, sway: 0.3 * pow11(t, 1.6) + 0.05 } });
    }
    const [tx, tz] = lean(H);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) petal(m, [tx, H - 0.06, tz], (i + ring * 0.5) / 7 * TAU5, 0.5 - ring * 0.08, (v) => 0.05 + (0.62 - ring * 0.16) * v, (v) => (0.3 + ring * 0.26) * pow11(v, 0.7) - 0.14 * v * v, { colors: ["bloom", "bloomLight"], rows: 5, tone: (v) => 0.15 + 0.8 * v, more: { sway: 0.34, thin: 0.75, phase: 0.2 } });
    m.color("flowerA", "white").push().move(tx, H + 0.02, tz).lathe([[0, -0.1], [0.13, -0.02], [0.14, 0.06], [0.08, 0.13], [0, 0.15]], 12, { tone: (y) => 0.2 + y * 3, more: { sway: 0.34, glow: 0.35 } }).pop();
  },
  // A water lily as wide as a pond. It stands in the sea.
  lotus(m, r) {
    const pad = (x, z, R, a0, y = 0.035) => {
      const n = 34, notch = 0.24, mid = [x, y, z];
      m.color("leaf", "leafLight");
      const c = m.dot(...mid, 0, 1, 0, 0.75, { open: 1 }), ring = [], edge = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + notch + i / n * (TAU5 - notch * 2), w = 1 + 0.03 * sin16(a * 7);
        ring.push(m.dot(x + cos16(a) * R * 0.9 * w, y + 4e-3, z + sin16(a) * R * 0.9 * w, -cos16(a) * 0.12, 1, -sin16(a) * 0.12, i % 2 ? 0.45 : 0.2, { open: 1 }));
        edge.push(m.dot(x + cos16(a) * R * w, y + 0.06, z + sin16(a) * R * w, -cos16(a) * 0.7, 0.8, -sin16(a) * 0.7, 0.75, { open: 1 }));
      }
      for (let i = 0; i < n; i++) {
        m.tri(c, ring[i + 1], ring[i]);
        m.quad(ring[i], ring[i + 1], edge[i + 1], edge[i]);
      }
      m.color("leafDeep", "leaf");
      const o = Array.from({ length: n + 1 }, (_, i) => {
        const a = a0 + notch + i / n * (TAU5 - notch * 2), w = 1 + 0.03 * sin16(a * 7);
        return [m.dot(x + cos16(a) * R * w, y + 0.06, z + sin16(a) * R * w, cos16(a), 0.1, sin16(a), 0.4), m.dot(x + cos16(a) * R * 0.97 * w, y - 0.08, z + sin16(a) * R * 0.97 * w, cos16(a), -0.3, sin16(a), 0.1)];
      });
      for (let i = 0; i < n; i++) m.quad(o[i][0], o[i + 1][0], o[i + 1][1], o[i][1]);
    };
    const t0 = r() * TAU5;
    for (const [a, d, R] of [[0, 1.62, 0.72], [1.35, 1.7, 0.55], [2.55, 1.6, 0.68], [3.85, 1.72, 0.5], [5, 1.58, 0.66]]) pad(cos16(a + t0) * d, sin16(a + t0) * d, R, a + t0 + PI14 + 0.4);
    for (let i = 0; i < 6; i++) petal(m, [0, 0, 0], i / 6 * TAU5 + 0.2, 0.62, (v) => 0.1 + 1.36 * v, (v) => 0.012 + 0.05 * pow11(v, 3), { colors: ["leafDeep", "leaf"], rows: 6, tone: (v) => 0.2 + 0.6 * v, more: { open: 0.55, thin: 0.3 } });
    const S = 1.35;
    [[9, 1.04, 0.13, 1.12], [9, 0.95, 0.44, 1.02], [9, 0.76, 0.8, 0.9], [7, 0.55, 1.06, 0.74], [5, 0.34, 1.16, 0.56]].forEach(([n, out, up, len], k) => {
      for (let i = 0; i < n; i++) petal(m, [0, 0.03, 0], (i + k % 2 * 0.5) / n * TAU5 + k * 0.1, S * (0.64 - k * 0.075), (v) => S * (0.1 + out * pow11(sin16(PI14 * 0.5 * clamp(v)), 1.1)) * len, (v) => 0.03 + S * up * len * pow11(v, 1.3 - k * 0.12) * 0.98 + (k ? 0 : 0.05 * sin16(PI14 * v)), { colors: k < 1 ? ["bloomDeep", "bloomLight"] : ["bloom", "bloomLight"], rows: 9, shape: (v) => pow11(sin16(PI14 * clamp(v * 0.84 + 0.16)), 0.62), tone: (v) => 0.05 + 0.9 * pow11(v, 1.2), more: { sway: 0.06, thin: 0.75, glow: 0.05 + 0.05 * k } });
    });
    m.color("flowerA", "leafLight").push().move(0, 0.28, 0).lathe([[0.05, -0.2], [0.17, 0.05], [0.24, 0.16, 1], [0.2, 0.19], [0, 0.18]], 16, { tone: (y) => 0.4 + y, more: { glow: 0.55 } }).pop();
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, q = 0.26 + i % 3 * 0.035, d = unit2([cos16(a) * 0.55, 1, sin16(a) * 0.55]), b = [cos16(a) * q, 0.2, sin16(a) * q];
      m.color("flowerA", "white").tube([b, along2(b, d, 0.17), along2(b, d, 0.32)], () => 0.011, 3, { tone: (t) => t, more: { glow: 0.4, sway: 0.1 } });
    }
  }
};
var along2 = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];

// src/core/wonders-more.js
var { sin: sin17, cos: cos17, PI: PI15, hypot: hypot18, max: max20, min: min20, pow: pow12, abs: abs17, sqrt: sqrt14, floor: floor10, sign: sign3 } = Math;
var TAU6 = PI15 * 2;
var at32 = (m, x, y, z, w, h, d, cut, tone, more) => m.push().move(x, y, z).box(w, h, d, cut, { tone: typeof tone === "function" ? tone : () => tone, more }).pop();
var bead2 = (m, x, y, z, s, sides3 = 8, more) => m.push().move(x, y, z).lathe([[0, -s], [s * 0.5, -s * 0.87], [s * 0.87, -s * 0.5], [s, 0], [s * 0.87, s * 0.5], [s * 0.5, s * 0.87], [0, s]], sides3, { tone: (q) => clamp(0.5 + q / s * 0.45), more }).pop();
var sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
function skin(m, rows, tone, { more, both, flip } = {}) {
  const n = rows.length, w = rows[0].length, N = rows.map((row, i) => row.map((p, j) => unit2(cross(sub3(row[min20(w - 1, j + 1)], row[max20(0, j - 1)]), sub3(rows[min20(n - 1, i + 1)][j], rows[max20(0, i - 1)][j])))));
  for (const s of both ? [1, -1] : [flip ? -1 : 1]) {
    const ids2 = rows.map((row, i) => row.map((p, j) => m.dot(...p.map((v, k) => v + (both ? N[i][j][k] * s * 3e-3 : 0)), ...N[i][j].map((v) => v * s), clamp(tone(i / (n - 1), j / (w - 1), p)), typeof more === "function" ? more(i / (n - 1), j / (w - 1)) : more)));
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) s > 0 ? m.quad(ids2[i][j], ids2[i][j + 1], ids2[i + 1][j + 1], ids2[i + 1][j]) : m.quad(ids2[i][j], ids2[i + 1][j], ids2[i + 1][j + 1], ids2[i][j + 1]);
  }
}
var line = (m, a, b, r = 5e-3, tone = 0.3) => m.tube([a, b], () => r, 3, { cap: false, tone: () => tone });
function overArch(m, half, spring2, crown2, top, z, n, tone) {
  const P = (i) => {
    const a = i / n * PI15;
    return [-cos17(a) * half, spring2 + sin17(a) * (crown2 - spring2)];
  };
  for (let i = 0; i < n; i++) {
    const a = P(i), b = P(i + 1);
    sheet(m, [[a[0], a[1], z], [b[0], b[1], z], [b[0], top, z], [a[0], top, z]], [0, 0, 1], (p) => clamp(tone(p)));
  }
  return P;
}
function wagon(m, nose) {
  const y0 = 0.039, half = [[0, 0.13], [0.15, 0.13], [0.186, 0.15], [0.2, 0.19], [0.203, 0.25], [0.203, 0.272], [0.203, 0.42], [0.196, 0.46], [0.176, 0.5], [0.136, 0.535], [0.075, 0.556], [0, 0.563]], back = -0.6, front = nose ? 0.27 : 0.6, len = 0.33, mid = 0.3;
  const K = (u) => u <= 1 ? pow12(1 - pow12(u * 0.93, 3.6), 0.52) : 0.5 * (2 - u), S = ([x, y], u) => [x * K(u), mid + (y - mid) * (y > mid ? K(u) : pow12(K(u), 0.7)), front + len * min20(u, 1) + 0.014 * max20(0, u - 1)];
  const us = nose ? [0, 0.25, 0.42, 0.55, 0.66, 0.75, 0.83, 0.9, 0.95, 1, 1.5, 2] : [0], rows = [[back], ...us.map((u) => [u])].map(([v], i) => i ? (q) => S(q, v) : (q) => [q[0], q[1], back]);
  const band2 = (a, b, pair, tone) => {
    m.color(...pair);
    for (const s of [1, -1]) skin(m, rows.map((f) => half.slice(a, b + 1).map((q) => {
      const p = f(q);
      return [p[0] * s, p[1], p[2]];
    })), tone, { flip: s > 0 });
  };
  band2(0, 4, ["roof", "roofLight"], (i, j) => 0.05 + 0.4 * j);
  band2(4, 5, ["white", "wall"], () => 0.05);
  band2(5, 6, ["white", "wall"], (i, j) => 0.3 - 0.1 * j);
  band2(6, 11, ["roofAlt", "roofAlt"], () => 0.5);
  for (const z of nose ? [back] : [back, front]) {
    const s = z < 0 ? -1 : 1;
    m.color("white", "wall");
    sheet(m, [...half.map(([x, y]) => [x, y, z]), ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y, z])], [0, 0, s], 0.4);
    m.color("dark");
    at32(m, 0, 0.15, z + s * 0.0275, 0.18, 0.29, 0.055, 0.012, 0);
  }
  for (const s of [1, -1]) {
    m.push().turnY(s * PI15 / 2);
    const X = 0.2045, spots2 = nose ? [-0.47, -0.31, 0.06, 0.21] : [-0.5, -0.34, -0.1, 0.1, 0.34, 0.5], doors = nose ? [-0.125] : [-0.22, 0.22];
    for (const z of spots2) {
      const x = -s * z, w = nose ? 0.125 : 0.12;
      m.color("white", "wall");
      slab2(m, [[x - w / 2 - 8e-3, 0.286], [x + w / 2 + 8e-3, 0.286], [x + w / 2 + 8e-3, 0.415], [x - w / 2 - 8e-3, 0.415]], X - 0.01, X + 3e-3, { front: 0.05, side: 0.2 });
      m.color("glow");
      sheet(m, [[x - w / 2, 0.294, X + 45e-4], [x + w / 2, 0.294, X + 45e-4], [x + w / 2, 0.407, X + 45e-4], [x - w / 2, 0.407, X + 45e-4]], [0, 0, 1], 0);
    }
    for (const z of doors) {
      const x = -s * z, w = 0.085;
      m.color("roofAlt", "roofAlt");
      slab2(m, [[x - w / 2, 0.16], [x + w / 2, 0.16], [x + w / 2, 0.425], [x - w / 2, 0.425]], X - 0.012, X + 4e-3, { front: 0.5, side: 0.3 });
      m.color("glow");
      sheet(m, [[x - w / 2 + 0.014, 0.29, X + 6e-3], [x + w / 2 - 0.014, 0.29, X + 6e-3], [x + w / 2 - 0.014, 0.405, X + 6e-3], [x - w / 2 + 0.014, 0.405, X + 6e-3]], [0, 0, 1], 0);
      m.color("brass", "brassLight");
      at32(m, x + 0.028, 0.24, X + 6e-3, 7e-3, 0.04, 6e-3, 1e-3, 0.4);
    }
    m.pop();
  }
  if (nose) {
    const wideAt = (y) => {
      for (let i = 6; i < half.length; i++) if (half[i][1] >= y) {
        const [a, c] = [half[i - 1], half[i]], f = (y - a[1]) / (c[1] - a[1]);
        return a[0] + (c[0] - a[0]) * f;
      }
      return 0;
    }, side = [0.3, 0.45, 0.58, 0.7, 0.8, 0.88, 0.94, 0.98, 1], ring = (y, o, from = 0) => {
      const right = side.slice(from).map((u) => {
        const k = K(u), x = wideAt(mid + (y - mid) / k) * k;
        return [x, y, front + len * u];
      }), all = [...right, ...right.slice().reverse().map(([x, a, z]) => [-x, a, z])];
      return all.map((q, i) => {
        const e = all[min20(all.length - 1, i + 1)], f = all[max20(0, i - 1)], n = unit2([-(e[2] - f[2]), 0, e[0] - f[0]]), out = n[2] < 0 || abs17(n[2]) < 0.2 && n[0] * q[0] < 0 ? -1 : 1;
        return [q[0] + n[0] * out * o, q[1], q[2] + n[2] * out * o];
      });
    };
    m.color("white", "wall");
    skin(m, [ring(0.327, 6e-3), ring(0.427, 8e-3)], () => 0.08, { flip: true });
    m.color("glow");
    skin(m, [ring(0.337, 0.0105, 1), ring(0.417, 0.0125, 1)], () => 0, { flip: true });
    m.color("white", "wall");
    for (const x of [-0.055, 0.055]) at32(m, x, 0.33, front + len + 0.014, 0.012, 0.095, 6e-3, 1e-3, 0.1);
    for (const s of [1, -1]) {
      m.color("brass", "brassLight").push().move(s * 0.066, 0.238, front + len - 0.012).turnX(PI15 / 2).lathe([[0.03, -0.02], [0.034, 0.022, 1], [0.024, 0.026, 1]], 14, { tone: () => 0.5 });
      m.color("glow").lathe([[0.025, 0.022], [0, 0.032]], 14, { more: { glow: 1 } }).pop();
    }
    m.color("dark");
    at32(m, 0, 0.12, front + len - 0.05, 0.2, 0.035, 0.09, 0.012, 0);
  }
  for (const z of nose ? [-0.4, 0.3] : [-0.4, 0.4]) {
    m.color("dark");
    at32(m, 0, 0.075, z, 0.27, 0.06, 0.26, 0.01, 0);
    for (const e of [-0.085, 0.085]) for (const s of [1, -1]) {
      m.color("metal", "dark").push().move(s * 0.112, y0 + 0.056, z + e).turnZ(PI15 / 2).lathe([[0, -0.016], [0.05, -0.016, 1], [0.056, -8e-3], [0.056, 0.016, 1], [0, 0.016]], 14, { tone: (y, q) => clamp(q * 14) }).pop();
    }
  }
  m.color("wall", "wallDeep");
  for (const z of nose ? [-0.36, 0] : [-0.32, 0.32]) at32(m, 0, 0.552, z, 0.13, 0.03, 0.2, 0.01, 0.3);
}
function ship(m, r) {
  const L = 4.3, R = 0.68, q = (u) => R * pow12(max20(0, sin17(PI15 * pow12(u, 0.7))), 0.74), n = 26, z = (u) => -u * L - 0.05, gores = 16, rib = (a) => 1 - 0.012 * pow12(abs17(sin17(a * gores / 2)), 8);
  for (let g = 0; g < gores; g++) {
    const a0 = g / gores * TAU6, a1 = (g + 1) / gores * TAU6, hot = g % 4 === 1 || g % 4 === 2;
    m.color(...hot ? ["white", "wall"] : g % 4 === 0 ? ["white", "wall"] : ["roof", "roofLight"]);
    skin(m, Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      return Array.from({ length: 4 }, (_2, k) => {
        const a = lerp(a0, a1, k / 3) + TAU6 / 32, s = q(u) * (1 - 0.014 * sin17(k / 3 * PI15));
        return [cos17(a) * s, sin17(a) * s, z(u)];
      });
    }), (i, j) => 0.16 + 0.26 * abs17(j - 0.5) * 2 * 0.5 + 0.1 * (floor10(i * 13) % 2), { flip: false });
  }
  m.color("brass", "brassLight").push().turnX(-PI15 / 2).lathe([[0, -0], [0.05, 0, 1], [0.06, 0.05], [q(0.012) + 0.012, z(0.012) * -1 + 0], [q(0.035) + 0.014, -z(0.035), 1], [q(0.035), -z(0.035) + 5e-3]], 20, { tone: (y) => 0.3 + y }).pop();
  for (let k = 0; k < 4; k++) {
    m.push().turnZ(k * PI15 / 2);
    const a = z(0.76), b = z(0.995), base = (u) => q(u) - 0.03;
    m.push().turnY(PI15 / 2);
    const O = [[-a, base(0.76)], [-z(0.88), 0.72], [-b - 0.1, 0.82], [-b - 0.12, 0.1], [-b + 0.02, 0.02], [-z(0.9), base(0.9) - 0.05]];
    m.color("roof", "roofLight");
    for (const s of [1, -1]) sheet(m, O.map(([x, y]) => [x, y, s * 0.022]), [0, 0, s], (p) => clamp(0.2 + p[1] * 0.4));
    O.forEach((p, i) => {
      const w = O[(i + 1) % O.length];
      m.color("white", "wall");
      sheet(m, [[p[0], p[1], 0.022], [w[0], w[1], 0.022], [w[0], w[1], -0.022], [p[0], p[1], -0.022]], [w[1] - p[1], -(w[0] - p[0]), 0].map((v) => -v), 0.1);
    });
    m.color("white", "wall");
    for (const s of [1, -1]) {
      slab2(m, [[-b - 0.02, 0.1], [-b - 0, 0.1], [-b - 0, 0.79], [-b - 0.02, 0.79]], s > 0 ? 0.02 : -0.026, s > 0 ? 0.026 : -0.02, { front: 0.1, side: 0.1 });
      if (s < 0) sheet(m, [[-b - 0.02, 0.1, -0.026], [-b, 0.1, -0.026], [-b, 0.79, -0.026], [-b - 0.02, 0.79, -0.026]], [0, 0, -1], 0.1);
    }
    m.pop();
    m.pop();
  }
  const gy = -0.84, gz = z(0.4);
  m.color("wood", "woodLight");
  m.push().move(0, gy, gz);
  const G = (u) => [0.15 * pow12(max20(0, 1 - pow12(abs17(u), 3.4)), 0.5), 0.62 * u];
  for (const [a, b, pair, t] of [[-0.12, -0.02, ["roof", "roofLight"], 0.3], [-0.02, 0.105, ["white", "wall"], 0.15], [0.105, 0.14, ["roofAlt", "roofAlt"], 0.4]]) {
    m.color(...pair);
    for (const s of [1, -1]) skin(m, Array.from({ length: 17 }, (_, i) => {
      const [x, y] = G(lerp(-1, 1, i / 16));
      return [[x * s * (a < -0.1 ? 0.8 : 1), a, y], [x * s, b, y]];
    }), () => t, { flip: s > 0 });
  }
  m.color("roof", "roofLight");
  skin(m, Array.from({ length: 17 }, (_, i) => {
    const [x, y] = G(lerp(-1, 1, i / 16));
    return [[-x * 0.8, -0.12, y], [x * 0.8, -0.12, y]];
  }), () => 0.1);
  m.color("roofAlt", "roofAlt");
  skin(m, Array.from({ length: 17 }, (_, i) => {
    const [x, y] = G(lerp(-1, 1, i / 16));
    return [[-x, 0.14, y], [x, 0.14, y]];
  }), () => 0.6, { flip: true });
  m.color("glow");
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
    const u0 = -0.72 + i * 0.21, u1 = u0 + 0.15, [a, c] = G(u0), [b, d] = G(u1);
    sheet(m, [[s * (a + 4e-3), 5e-3, c], [s * (b + 4e-3), 5e-3, d], [s * (b + 4e-3), 0.085, d], [s * (a + 4e-3), 0.085, c]], [s, 0, 0], 0);
  }
  m.color("metal", "white");
  for (const [x, y] of [[0.1, 0.4], [-0.1, 0.4], [0.1, -0.4], [-0.1, -0.4]]) line(m, [x, 0.13, y], [x * 2.1, 0.33, y], 0.012);
  m.pop();
  for (const s of [1, -1]) {
    m.push().move(s * 0.62, -0.5, z(0.56));
    m.color("metal", "white");
    line(m, [-s * 0.16, 0.16, 0.05], [0, 0.03, 0.05], 0.014);
    line(m, [-s * 0.16, 0.16, -0.08], [0, 0.03, -0.06], 0.014);
    m.color("white", "wall").push().turnX(-PI15 / 2).lathe([[0, -0.17], [0.04, -0.15], [0.068, -0.05], [0.064, 0.06], [0.03, 0.17], [0, 0.19]], 12, { tone: (y) => 0.3 - y }).pop();
    m.color("brass", "brassLight");
    bead2(m, 0, 0, 0.18, 0.022, 8);
    m.color("wood", "woodLight");
    for (const a of [0.5, 0.5 + PI15]) m.push().move(0, 0, 0.18).turnZ(a).leaf(0, 0, 0, [0, 1, 0], [1, 0, 0.35], 0.19, 0.045, { blunt: 0.5, fold: 0.02, t0: 0.3, t1: 0.7 }).pop();
    m.pop();
  }
  m.color("glow");
  bead2(m, 0, 0, z(1) - 0.14, 0.022, 8, { glow: 1 });
  m.color("stem", "wall");
  for (const s of [1, -1]) line(m, [s * 0.07, -0.05, z(0.02)], [s * 0.16, -0.72, z(0.02) + 0.02], 5e-3);
}
var moreWonders = {
  // One bay of the viaduct: the track runs along z, its rails lie at y = 0.037. Wide enough for a wagon that cuts a bend.
  viaduct(m, r, v) {
    const L = bay, W = 0.3, spring2 = -0.74, crown2 = -0.17, half = L / 2 - 0.13, top = -0.04, n = 12;
    for (const s of [1, -1]) {
      m.push().turnY(s * PI15 / 2);
      m.color("stone", "stoneLight");
      const P = overArch(m, half, spring2, crown2, top, W, n, (p) => 0.42 + 0.3 * sin17(floor10(p[1] * 9) * 2.3 + floor10(p[0] * 5 + floor10(p[1] * 9) % 2 * 0.5) * 4.1));
      for (const e of [1, -1]) sheet(m, [[e * half, spring2, W], [e * L / 2, spring2, W], [e * L / 2, top, W], [e * half, top, W]], [0, 0, 1], 0.35);
      m.color("stoneLight", "white");
      const k = 13;
      for (let i = 0; i < k; i++) {
        const A = (u, d2) => {
          const a2 = u * PI15;
          return [-cos17(a2) * (half + d2), spring2 + sin17(a2) * (crown2 - spring2 + d2)];
        }, a = (i + 0.03) / k, b = (i + 0.97) / k, d = i === 6 ? 0.125 : 0.09;
        slab2(m, [A(a, 0), A(b, 0), A(b, d), A(a, d)], W - 0.01, W + (i === 6 ? 0.034 : 0.02), { front: 0.12 + 0.14 * (i * 5 % 4), side: 0.4 });
      }
      m.color("stoneLight", "white");
      at32(m, 0, -0.055, W + 4e-3, L, 0.04, 0.075, 0.01, 0.35);
      m.color("stone", "stoneLight");
      at32(m, 0, -0.015, W - 0.01, L, 0.105, 0.05, 6e-3, (y, p) => clamp(0.4 + 0.25 * sin17(floor10(p[0] * 6) * 2.9 + s)));
      m.color("stoneLight", "white");
      for (let i = 0; i < 5; i++) at32(m, lerp(-L / 2, L / 2, (i + 0.5) / 5), 0.09, W - 0.01, L / 5 * 0.965, 0.03, 0.078, 8e-3, 0.15 + 0.12 * (i * 3 % 4));
      m.pop();
    }
    m.color("stone", "stoneLight");
    skin(m, Array.from({ length: n + 1 }, (_, i) => {
      const a = i / n * PI15;
      return [[-W, spring2 + sin17(a) * (crown2 - spring2), -cos17(a) * half], [W, spring2 + sin17(a) * (crown2 - spring2), -cos17(a) * half]];
    }), (i) => 0.15 + 0.2 * (floor10(i * 12) % 2), { more: { open: 0.55 }, flip: true });
    m.color("rockBand", "stoneLight");
    const g = Array.from({ length: 11 }, (_, i) => Array.from({ length: 5 }, (_2, j) => [lerp(-W + 0.03, W - 0.03, j / 4), 4e-3 + (j % 4 ? r.bell() * 6e-3 : -0.012), lerp(-L / 2, L / 2, i / 10)]));
    skin(m, g, () => r(), { flip: true, more: { open: 0.9 } });
    m.color("wood", "trunk");
    for (let i = 0; i < 9; i++) at32(m, r.bell() * 4e-3, -4e-3, lerp(-L / 2, L / 2, (i + 0.5) / 9), 0.35, 0.024, 0.07, 5e-3, 0.2 + r() * 0.5);
    m.plain = false;
    m.color("metal", "white");
    for (const s of [1, -1]) {
      at32(m, s * 0.112, 0.018, 0, 0.022, 0.019, L * 0.994, 3e-3, 0.55);
    }
    if (v === 1) {
      m.color("dark");
      m.tube([[W - 0.01, 0.11, 0], [W - 0.01, 0.46, 0], [W + 0.01, 0.51, 0], [W + 0.055, 0.52, 0]], () => 9e-3, 6);
      m.push().move(W + 0.06, 0.485, 0);
      m.color("dark").lathe([[0.034, 0.02], [0.026, 0.034], [0, 0.044]], 8);
      m.color("glow").lathe([[0, -0.034], [0.02, -0.03], [0.027, 0], [0.027, 0.02]], 8, { more: { glow: 1 } }).pop();
      m.color("dark").push().move(W - 0.01, 0.115, 0).lathe([[0.024, 0], [0.018, 0.02], [0.01, 0.04]], 8).pop();
    }
    if (v === 2) for (const s of [1, -1]) {
      const c = r.range(-0.4, 0.4);
      for (let i = 0; i < 7; i++) vine(m, r, s * (W + 0.03), 0.12, c + r.bell() * 0.2, r.range(0.14, 0.46), { size: 0.085 });
      for (let i = 0; i < 3; i++) tuft(m, r, s * (W - 0.01), 0.12, c + r.bell() * 0.16, 0.5, [s, 0, 0], 3);
    }
  },
  // What stands between two bays; the top is where the bays meet.
  pillar(m, r, v) {
    const W = 0.3, spring2 = -0.74, len = pillars[v], n = max20(4, Math.round(len / 0.17));
    for (let k = 0; k < n; k++) {
      const h = len / n, y = spring2 - (k + 1) * h, w = 0.04 * k * h, e = r.bell() * 6e-3;
      m.color("stone", "stoneLight");
      at32(m, e, y, 0, (W + 0.012) * 2 + w, h * 0.985, 0.3 + w, 0.014, clamp(0.2 + 0.18 * (k * 3 % 4) + r() * 0.12));
    }
    m.color("stoneLight", "white");
    at32(m, 0, spring2 - 0.02, 0, W * 2 + 0.13, 0.055, 0.4, 0.014, 0.35);
    for (const s of [1, -1]) {
      const x = s * (W + 0.034);
      m.color("stone", "stoneLight");
      at32(m, x, spring2 + 0.03, 0, 0.088, 0.86, 0.2, 0.01, (y) => clamp(0.35 + 0.3 * sin17(floor10(y * 7) * 2.7)));
      m.color("stoneLight", "white");
      at32(m, x, 0.088, 0, 0.13, 0.04, 0.25, 0.012, 0.2);
      at32(m, s * (W + 0.06), 0.124, 0, 0.066, 0.034, 0.17, 0.012, 0.1);
    }
    m.color("rockBand", "stoneLight");
    at32(m, 0, -0.05, 0, W * 2 - 0.05, 0.048, 0.16, 4e-3, 0.5);
  },
  railcar(m, r, v) {
    wagon(m, v === 0);
  },
  // The sun of lamps in the middle; its worlds go round on brass arms.
  orrery(m, r) {
    m.color("stone", "stoneLight").lathe([[2.12, -0.5], [2.12, 0.06, 1], [1.98, 0.07, 1], [1.98, 0.15, 1], [1.7, 0.155, 1], [0, 0.155]], 40, { tone: (y, q, a) => clamp(0.36 + 0.3 * sin17(floor10(a / TAU6 * 24) * 2.7 + floor10(q * 3)) * (q > 0.2 ? 1 : 0)) });
    m.color("brass", "brassLight");
    for (const [a, b] of [[1.66, 1.62], [0.86, 0.83]]) m.lathe([[a, 0.158], [b, 0.158]], 48, { tone: () => 0.35 });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU6, q = i % 3 ? 0.09 : 0.2;
      m.push().turnY(a);
      sheet(m, [[-0.035, 0.159, 1.58], [0, 0.159, 1.58 - q * 2.4], [0.035, 0.159, 1.58]], [0, 1, 0], 0.4);
      m.pop();
    }
    for (let i = 0; i < 12; i++) {
      m.push().turnY(i / 12 * TAU6 + 0.26).move(0, 0.15, 1.86);
      m.color("stoneLight", "white").lathe([[0.075, 0], [0.075, 0.05, 1], [0.045, 0.08], [0.036, 0.3], [0.045, 0.5], [0.062, 0.53, 1], [0.062, 0.56]], 10, { tone: (y) => clamp(0.5 - y * 0.5) });
      m.pop();
    }
    m.push().move(0, 0.7, 0);
    m.color("brass", "brassLight").lathe([[1.94, 0], [1.94, 0.055, 1], [1.76, 0.055, 1], [1.76, 0, 1], [1.94, 0]], 60, { tone: (y, q) => y > 0.03 ? 0.45 : 0.15 });
    m.color("dark");
    for (let i = 0; i < 48; i++) {
      m.push().turnY(i / 48 * TAU6);
      at32(m, 0, 0.054, i % 4 ? 1.9 : 1.875, 0.012, 4e-3, i % 4 ? 0.05 : 0.1, 1e-3, 0);
      m.pop();
    }
    m.pop();
    m.color("stoneLight", "white").lathe([[0.46, 0.15], [0.46, 0.24, 1], [0.36, 0.28], [0.24, 0.42], [0.2, 0.72], [0.25, 0.86], [0.3, 0.9, 1], [0.3, 0.96, 1], [0, 0.96]], 24, { tone: (y, q, a) => clamp(0.35 + 0.25 * abs17(cos17(a * 8)) * (y > 0.35 && y < 0.8 ? 1 : 0)), wave: (a, y) => y > 0.35 && y < 0.8 ? 1 - 0.04 * abs17(cos17(a * 8)) : 1 });
    m.color("brass", "brassLight").lathe([[0.17, 0.95], [0.17, 1.02, 1], [0.1, 1.08], [0.06, 1.2], [0.055, 2.05], [0.08, 2.12], [0.05, 2.17], [0.045, 2.24]], 18, { tone: (y) => clamp(0.3 + 0.3 * sin17(y * 9)) });
    m.color("brass", "brassLight").lathe([[0.3, 1], [0.3, 1.045, 1], [0.06, 1.05]], 40, { wave: (a, y) => 1 + 0.05 * sign3(sin17(a * 20)), tone: () => 0.4 });
    m.color("brassLight", "white");
    m.push().move(0, 2.5, 0).lathe(Array.from({ length: 13 }, (_, i) => [0.275 * sin17(i / 12 * PI15), -0.275 * cos17(i / 12 * PI15)]), 24, { tone: (y) => clamp(0.3 + y), more: { glow: 0.75 } });
    m.color("brass", "brassLight");
    [[0, 0], [1.05, 0.5], [2.1, -0.45]].forEach(([a, b], i) => {
      m.push().turnY(a).turnX(PI15 / 2 + b).lathe([[0.43 - i * 0.012, -0.018], [0.445 - i * 0.012, -0.018, 1], [0.445 - i * 0.012, 0.018, 1], [0.43 - i * 0.012, 0.018, 1], [0.43 - i * 0.012, -0.018]], 44, { tone: () => 0.45 }).pop();
    });
    m.pop();
  },
  orreryarm(m, r, v) {
    const [len, rise, s, a, b] = [[1.78, 1.2, 0.185, "sand", "bloomLight"], [1.26, 1, 0.15, "shallow", "grassLight"], [0.93, 0.8, 0.1, "roof", "roofLight"], [0.66, 0.6, 0.075, "bloom", "bloomLight"]][v];
    m.color("brass", "brassLight").lathe([[0.06, -0.035], [0.2 - v * 0.025, -0.02, 1], [0.2 - v * 0.025, 0.02, 1], [0.062, 0.035]], 40, { wave: (q, y) => 1 + 0.07 * sign3(sin17(q * 20)), tone: () => 0.4 });
    m.tube([[0, 0, -0.42 * len * 0.6], [0, 0, 0.1], [0, 0, len * 0.7], [0, 0.02, len - 0.03], [0, 0.07, len]], (t) => lerp(0.024, 0.017, t), 8, { tone: () => 0.5 });
    bead2(m, 0, 0, -0.42 * len * 0.6, 0.055 + s * 0.12, 14);
    m.tube([[0, 0.05, len], [0, rise - s, len]], () => 0.013, 8, { tone: () => 0.5 });
    bead2(m, 0, 0.3, len, 0.026, 8);
    const ball2 = (q, k) => m.lathe(Array.from({ length: 15 }, (_, i) => [q * sin17(i / 14 * PI15), -q * cos17(i / 14 * PI15)]), 26, { tone: (y, e, w) => clamp(0.5 + 0.5 * sin17(y / q * (k ? 9 : 3) + 0.8 * sin17(w * (k ? 2 : 3)) + (k ? 0 : 1.4 * sin17(w * 2 + y / q * 3)))) });
    m.push().move(0, rise, len).turnZ(0.36);
    m.plain = true;
    m.color(a, b);
    ball2(s, v === 0 || v === 2);
    if (!v) {
      m.color("brass", "brassLight").lathe([[s * 1.35, 0], [s * 1.72, 2e-3]], 48, { tone: (y, q) => 0.7 - (q - s * 1.35) * 5 });
      m.lathe([[s * 1.72, 0], [s * 1.35, -2e-3]], 48, { tone: () => 0.2 });
    }
    if (v === 1) {
      m.color("brass", "brassLight").tube([[0, s * 0.96, 0], [0.05, s + 0.05, 0], [0.12, s + 0.07, 0]], () => 6e-3, 5);
      m.color("moon", "white").push().move(0.15, s + 0.075, 0);
      ball2(0.042, 0);
      m.pop();
    }
    m.pop();
  },
  // Three masts, all sails set to dry.
  tallship(m, r) {
    const X = (u) => lerp(-1.62, 1.55, u), broad2 = (u) => u > 0.42 ? 0.45 * pow12(max20(0, 1 - pow12((u - 0.42) / 0.58, 2.5)), 0.78) : 0.45 * (1 - 0.3 * pow12((0.42 - u) / 0.42, 2)), sheer = (u) => 0.44 + 0.2 * pow12(abs17(u - 0.45) / 0.55, 2.3) * (u < 0.45 ? 1.35 : 1.05), keel = (u) => -0.42 + 0.5 * pow12(max20(0, (u - 0.8) / 0.2), 2.2) + 0.12 * pow12(max20(0, (0.12 - u) / 0.12), 2), S = (u, v, s, o = 0) => [X(u) + 0.12 * pow12(max20(0, (u - 0.75) / 0.25), 2) * v, lerp(keel(u), sheer(u), v), s * (broad2(u) * (pow12(v, 0.44) - 0.1 * pow12(v, 4)) + o)];
    const us = Array.from({ length: 27 }, (_, i) => i / 26), bands = [[0, 0.5, ["roof", "roofLight"], 4], [0.5, 0.74, ["wood", "woodLight"], 3], [0.74, 0.86, ["white", "wall"], 1], [0.86, 1, ["wood", "woodLight"], 2]];
    for (const [a, b, pair, n] of bands) {
      m.color(...pair);
      for (const s of [1, -1]) skin(m, us.map((u) => Array.from({ length: n + 1 }, (_, k) => S(u, lerp(a, b, k / n), s))), (i, j, p) => 0.22 + 0.3 * (floor10(p[1] * 22) % 2 ? 1 : 0) + 0.12 * sin17(p[0] * 31), { flip: s > 0 });
    }
    m.color("wood", "woodLight");
    sheet(m, [...Array.from({ length: 9 }, (_, i) => S(0, i / 8, 1)), ...Array.from({ length: 8 }, (_, i) => S(0, 1 - i / 8, -1))], [-1, 0, 0], 0.35);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.135;
      m.push().move(X(0), 0.4, z).turnY(-PI15 / 2);
      m.color("white", "wall");
      slab2(m, arch(0.105, 0.15, 6), 0, 0.012, { front: 0.1, side: 0.1 });
      m.color("glow");
      slab2(m, arch(0.08, 0.125, 6, 0.012), 0.01, 0.016, { front: 0 });
      m.pop();
    }
    m.color("brass", "brassLight");
    at32(m, X(0) - 0.01, 0.365, 0, 0.03, 0.02, 0.6, 5e-3, 0.4);
    at32(m, X(0) - 0.01, 0.575, 0, 0.03, 0.02, 0.58, 5e-3, 0.4);
    const deck = (u) => sheer(u) - 0.085;
    m.color("woodLight", "sand");
    skin(m, us.map((u) => Array.from({ length: 9 }, (_, k) => [X(u), deck(u) + 8e-3 * cos17((k / 8 - 0.5) * PI15), lerp(-1, 1, k / 8) * broad2(u) * 0.9])), (i, j) => 0.3 + 0.25 * (floor10(j * 16) % 2), { flip: true });
    for (const s of [1, -1]) {
      m.color("wood", "trunk");
      skin(m, us.map((u) => [S(u, 1, s), [X(u) + 0.1 * pow12(max20(0, (u - 0.75) / 0.25), 2), deck(u), s * broad2(u) * 0.89]]), () => 0.3, { flip: s > 0 });
      m.color("woodLight", "white").tube(us.map((u) => S(u, 1, s, 4e-3)), () => 0.016, 5, { tone: () => 0.25 });
      m.color("brass", "brassLight").tube(us.map((u) => S(u, 0.72, s, 6e-3)), () => 9e-3, 4, { tone: () => 0.4 });
      for (let i = 0; i < 7; i++) {
        const u = 0.2 + i * 0.09, p = S(u, 0.8, s, 4e-3);
        m.color("brass", "brassLight").push().move(...p).turnX(s * PI15 / 2).lathe([[0.034, 0], [0.034, 8e-3, 1], [0.022, 0.01, 1]], 10, { tone: () => 0.4 });
        m.color("glow").lathe([[0.023, 6e-3], [0, 6e-3]], 10).pop();
      }
    }
    const cx = X(0.13), cy = deck(0.13);
    m.color("white", "wall");
    at32(m, cx, cy - 0.05, 0, 0.62, 0.27, 0.54, 0.012, 0.25);
    m.color("roofAlt", "roofAlt");
    at32(m, cx, cy + 0.215, 0, 0.68, 0.026, 0.6, 0.01, 0.5);
    for (const s of [1, -1]) for (const x of [-0.18, 0, 0.18]) pane(m, cx + x, cy + 0.06, s * 0.275, { face: s > 0 ? 0 : PI15, w: 0.09, h: 0.09, shutters: false, sill: false });
    m.push().move(cx + 0.31, cy - 0.02, 0).turnY(PI15 / 2);
    door(m, 0, 0, 0, { w: 0.15, h: 0.22, color: "roof", frame: "wood" });
    m.pop();
    m.color("wood", "woodLight").push().move(cx - 0.12, cy + 0.3, 0).turnZ(PI15 / 2 - 0.2).lathe([[0.062, -8e-3], [0.074, -8e-3, 1], [0.074, 8e-3, 1], [0.062, 8e-3]], 14, { tone: () => 0.5 }).pop();
    at32(m, cx - 0.1, cy + 0.235, 0, 0.03, 0.06, 0.03, 4e-3, 0.4);
    at32(m, X(0.62), deck(0.62), 0, 0.2, 0.05, 0.2, 0.01, 0.4);
    const wind = 0.62, D = [sin17(wind), 0, cos17(wind)], O = [cos17(wind), 0, -sin17(wind)];
    const mast = (x, high, w) => {
      const y = deck(clamp((x + 1.62) / 3.17));
      m.color("wood", "woodLight").tube(Array.from({ length: 7 }, (_, i) => [x - 0.02 * (i / 6), lerp(y - 0.05, y + high, i / 6), 0]), (t) => lerp(w, w * 0.36, t), 8, { tone: () => 0.45 });
      return y;
    };
    const sail = (x, y, [yt, a], [yb, b], belly) => {
      const n = 7, k = 8, rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: k + 1 }, (_2, j) => {
        const v = i / n, s = lerp(-1, 1, j / k), w = s * lerp(a, b, v), d = 0.03 + belly * (1 - s * s * 0.85) * sin17(PI15 * clamp(v * 0.82 + 0.14)), up = lerp(yt - 0.012, yb + 0.03, v) + 0.055 * (1 - s * s) * v * v;
        return [x + D[0] * w + O[0] * d, y + up, D[2] * w + O[2] * d];
      }));
      m.color("white", "wall");
      skin(m, rows, (i, j) => 0.1 + 0.18 * (floor10(j * 8 + 0.01) % 2) + 0.3 * (1 - i) * 0.4, { both: true, more: { thin: 0.55, open: 1 } });
    }, yard = (x, y, h, a) => {
      m.color("wood", "woodLight").tube([-1, -0.5, 0, 0.5, 1].map((s) => [x + D[0] * s * a, y + h, D[2] * s * a]), (t) => 0.018 * (1 - 0.55 * abs17(t - 0.5) * 2), 6, { tone: () => 0.4 });
    };
    const tops = [];
    for (const [x, high, k] of [[0.82, 2.35, 0.93], [-0.06, 2.72, 1]]) {
      const y = mast(x, high, 0.04), yards = [[high * 0.27, 0.56 * k], [high * 0.55, 0.47 * k], [high * 0.76, 0.35 * k], [high * 0.92, 0.23 * k]];
      yards.forEach(([h, a]) => yard(x, y, h, a));
      for (let i = 0; i < 3; i++) sail(x, y, [yards[i + 1][0], yards[i + 1][1] * 0.95], [yards[i][0], yards[i][1] * 0.95], 0.2 - i * 0.045);
      tops.push([x, y, high]);
      m.color("wood", "woodLight").push().move(x, y + high * 0.52, 0).lathe([[0.02, 0], [0.085, 0.012, 1], [0.085, 0.03, 1], [0.02, 0.03]], 12, { tone: () => 0.5 }).pop();
    }
    {
      const x = -0.88, high = 2, y = mast(x, high, 0.034);
      tops.push([x, y, high]);
      const P = [[x - 0.03, y + 0.42], [x - 0.86, y + 0.5], [x - 0.62, y + 1.42], [x - 0.04, y + 1.12]], rows = Array.from({ length: 8 }, (_, i) => Array.from({ length: 7 }, (_2, j) => {
        const u = i / 7, v = j / 6, a = P[0].map((c, k) => lerp(c, P[1][k], u)), b = P[3].map((c, k) => lerp(c, P[2][k], u)), q = a.map((c, k) => lerp(c, b[k], v));
        return [q[0], q[1], -0.13 * sin17(u * PI15 * 0.9) * sin17(v * PI15 * 0.8 + 0.3)];
      }));
      m.color("white", "wall");
      skin(m, rows, (i, j) => 0.12 + 0.16 * (floor10(i * 7) % 2), { both: true, more: { thin: 0.55 } });
      m.color("wood", "woodLight").tube([[x, y + 0.4, 0], [x - 0.9, y + 0.49, 0]], () => 0.016, 6, { tone: () => 0.4 });
      m.tube([[x, y + 1.13, 0], [x - 0.66, y + 1.46, 0]], () => 0.014, 6, { tone: () => 0.4 });
      yard(x, y, high * 0.92, 0.22);
      yard(x, y, high * 0.72, 0.31);
      sail(x, y, [high * 0.92, 0.2], [high * 0.72, 0.29], 0.09);
    }
    const tip = [2.24, 1.06, 0], root = [1.32, 0.6, 0];
    m.color("wood", "woodLight").tube([root, tip], (t) => lerp(0.032, 0.014, t), 7, { tone: () => 0.4 });
    const [fx, fy, fh] = tops[0];
    for (let i = 0; i < 3; i++) {
      const a = root.map((v, k) => lerp(v, tip[k], 0.52 + i * 0.22)), b = [fx + 0.04, fy + fh * (0.62 + i * 0.13), 0], c = [fx + 0.2 + i * 0.28, a[1] + 0.13 + i * 0.05, 0], rows = Array.from({ length: 8 }, (_, u) => Array.from({ length: 5 }, (_2, v) => {
        const s = u / 7, w = v / 4, p = a.map((e, k) => lerp(e, b[k], s)), q = c.map((e, k) => lerp(e, b[k], s)), o = p.map((e, k) => lerp(e, q[k], w));
        return [o[0], o[1], -0.1 * sin17(w * PI15) * (1 - s) - 0.02 * i];
      }));
      m.color("white", "wall");
      skin(m, rows, (s, w) => 0.12 + 0.2 * (floor10(s * 7) % 2), { both: true, more: { thin: 0.55 } });
      m.color("stem", "wall");
      line(m, a, b, 45e-4);
    }
    m.color("trunk", "stem");
    for (const [x, y, high] of tops) for (const s of [1, -1]) {
      const feet = [-0.17, -0.06, 0.05, 0.16].map((d) => {
        const u = clamp((x - 0.06 + d + 1.62) / 3.17), p = S(u, 1, s, 0.012);
        return p;
      }), top = [x, y + high * 0.54, s * 0.03];
      feet.forEach((f) => line(m, f, top, 42e-4));
      for (let k = 1; k < 8; k++) {
        const u = k / 9;
        line(m, feet[0].map((v, i) => lerp(v, top[i], u)), feet[3].map((v, i) => lerp(v, top[i], u)), 3e-3);
      }
      line(m, [x, y + high * 0.95, 0], S(clamp((x - 0.42 + 1.62) / 3.17), 1, s), 35e-4);
    }
    line(m, [tops[0][0], tops[0][1] + tops[0][2] * 0.96, 0], [tops[1][0], tops[1][1] + tops[1][2] * 0.8, 0], 35e-4);
    line(m, [tops[1][0], tops[1][1] + tops[1][2] * 0.96, 0], [tops[2][0], tops[2][1] + tops[2][2] * 0.85, 0], 35e-4);
    for (const [x, y, high] of tops) {
      const z = y + high;
      m.color("roof", "roofLight");
      skin(m, Array.from({ length: 9 }, (_, i) => {
        const u = i / 8, w = 0.055 * (1 - u);
        return [[x + O[0] * u * 0.36, z + w - 0.02 * u + 0.018 * sin17(u * 8), O[2] * u * 0.36 + 0.03 * sin17(u * 7)], [x + O[0] * u * 0.36, z - w - 0.02 * u + 0.018 * sin17(u * 8), O[2] * u * 0.36 + 0.03 * sin17(u * 7)]];
      }), () => 0.3, { both: true, more: (i) => ({ sway: 0.12 * i, thin: 0.5 }) });
      m.color("brass", "brassLight");
      bead2(m, x - 0.02, z + 0.01, 0, 0.02, 8);
    }
    m.color("dark");
    m.push().move(X(0) + 0.03, sheer(0) + 0, 0);
    m.tube([[0, 0, 0], [0, 0.12, 0]], () => 8e-3, 5);
    m.color("glow").move(0, 0.17, 0).lathe([[0, -0.05], [0.03, -0.045], [0.04, 0.03], [0, 0.05]], 8, { more: { glow: 1 } }).pop();
    m.color("metal", "dark");
    line(m, S(0.93, 0.86, 1, 0.01), [1.86, -0.25, 0.28], 9e-3, 0.4);
  },
  // A steel mast in the grass and a ship that swings with the wind.
  skyport(m, r, v) {
    if (v) return ship(m, r);
    m.color("stone", "stoneLight").lathe([[0.86, -0.5], [0.86, 0.05, 1], [0.8, 0.07, 1], [0, 0.07]], 28, { tone: (y, q, a) => clamp(0.35 + 0.25 * sin17(floor10(a / TAU6 * 14) * 2.3)) });
    const top = 3, Q = (y) => lerp(0.44, 0.13, pow12(clamp(y / top), 0.86)), corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    m.color("metal", "white");
    for (const [a, b] of corners) m.tube(Array.from({ length: 8 }, (_, i) => {
      const y = i / 7 * top;
      return [a * Q(y), y + 0.05, b * Q(y)];
    }), () => 0.026, 6, { tone: () => 0.35 });
    const levels2 = [0.07, 0.62, 1.12, 1.57, 1.98, 2.34, 2.66, 2.96];
    levels2.forEach((y, i) => {
      const q = Q(y);
      corners.forEach(([a, b], k) => {
        const [c, d] = corners[(k + 1) % 4];
        if (i) m.tube([[a * q, y, b * q], [c * q, y, d * q]], () => 0.013, 5, { tone: () => 0.45 });
        if (i < levels2.length - 1) {
          const y2 = levels2[i + 1], e = Q(y2);
          m.tube([[a * q, y, b * q], [c * e, y2, d * e]], () => 9e-3, 4, { tone: () => 0.5 });
          m.tube([[c * q, y, d * q], [a * e, y2, b * e]], () => 9e-3, 4, { tone: () => 0.5 });
        }
      });
    });
    for (const y of [0.62, 1.57, 2.34]) {
      m.color("roof", "roofLight");
      const q = Q(y);
      for (const [a, b] of corners) at32(m, a * q, y - 0.05, b * q, 0.07, 0.1, 0.07, 0.01, 0.3);
    }
    m.color("wood", "woodLight").push().move(0, top - 0.02, 0).lathe([[0.02, 0], [0.4, 0, 1], [0.4, 0.035, 1], [0.02, 0.035]], 24, { tone: (y, q, a) => 0.35 + 0.3 * (floor10(a / TAU6 * 24) % 2) });
    m.color("white", "wall");
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU6;
      m.tube([[cos17(a) * 0.385, 0.03, sin17(a) * 0.385], [cos17(a) * 0.385, 0.2, sin17(a) * 0.385]], () => 7e-3, 4);
    }
    for (const y of [0.11, 0.2]) m.lathe([[0.378, y - 7e-3], [0.392, y - 7e-3, 1], [0.392, y + 7e-3, 1], [0.378, y + 7e-3]], 32, { tone: () => 0.1 });
    m.color("metal", "white").lathe([[0.1, 0.03], [0.055, 0.12], [0.045, 0.36], [0.075, 0.38, 1], [0.075, 0.42, 1], [0, 0.44]], 14, { tone: () => 0.4 }).pop();
    m.color("dark", "metal");
    for (const s of [-0.05, 0.05]) line(m, [s, 0.05, Q(0) + 0.03], [s, top, Q(top) + 0.03], 7e-3);
    for (let i = 0; i < 26; i++) {
      const y = 0.12 + i * 0.112;
      line(m, [-0.05, y, Q(y) + 0.035], [0.05, y, Q(y) + 0.035], 55e-4);
    }
    m.push().move(0.98, 0, 0.62).turnY(0.5);
    m.color("stone", "stoneLight");
    at32(m, 0, -0.4, 0, 0.72, 0.46, 0.54, 0.02, 0.4);
    m.color("white", "wall");
    at32(m, 0, 0.05, 0, 0.66, 0.44, 0.48, 0.012, (y) => 0.4 - y * 0.4);
    gable(m, { w: 0.66, d: 0.48, y: 0.48, high: 0.2, overX: 0.07, overZ: 0.09, rows: 4, cols: 8, random: r, colors: ["roof", "roofLight"] });
    m.color("white", "wall");
    for (const s of [1, -1]) sheet(m, [[s * 0.33, 0.48, 0.24], [s * 0.33, 0.48, -0.24], [s * 0.33, 0.67, 0]], [s, 0, 0], 0.2);
    door(m, -0.15, 0.05, 0.246, { w: 0.17, h: 0.33, color: "roofAlt", frame: "wood" });
    pane(m, 0.13, 0.2, 0.244, { w: 0.2, h: 0.15, shutters: false });
    m.pop();
    m.push().move(-1.05, 0, 0.55);
    m.color("white", "wall").tube([[0, -0.4, 0], [0, 1.12, 0]], () => 0.014, 6);
    for (let i = 0; i < 5; i++) {
      const a = i / 5, b = (i + 1) / 5, q = (u) => lerp(0.075, 0.038, u), P = (u, w) => [0.05 + u * 0.42, 1.07 - 0.07 * u * u + cos17(w) * q(u), sin17(w) * q(u)];
      m.color(i % 2 ? "white" : "roof", i % 2 ? "wall" : "roofLight");
      skin(m, [a, (a + b) / 2, b].map((u) => Array.from({ length: 11 }, (_, k) => P(u, k / 10 * TAU6))), () => 0.3, { both: true, more: (e) => ({ sway: 0.1 * (a + e * 0.2), thin: 0.4 }) });
    }
    m.pop();
  },
  // Stone terraces that drown in green. Water runs down both sides of the stairs.
  terraces(m, r) {
    const T = [[1.78, 0.62, 5], [1.36, 0.6, 4], [0.95, 0.56, 3], [0.55, 0.5, 2]], stair = 0.23, wet = 0.36;
    let y = 0;
    m.color("stone", "stoneLight");
    at32(m, 0, -0.5, 0, 3.72, 0.54, 3.72, 0.05, (p) => clamp(p * 0.6));
    y = 0.04;
    T.forEach(([H, h, n], k) => {
      const next = T[k + 1]?.[0] || 0, dep = 0.15;
      for (let e = 0; e < 4; e++) {
        m.push().turnY(e * PI15 / 2).move(0, y, 0);
        const w = H * 2 / n, a = w * 0.33, spring2 = h * 0.42, crown2 = h * 0.72, top = h - 0.06;
        for (let i = 0; i < n; i++) {
          const x = -H + w * (i + 0.5);
          m.push().move(x, 0, 0);
          m.color("wall", "wallDeep");
          overArch(m, a, spring2, crown2, top, H, 9, (p) => 0.32 - p[1] * 0.2);
          for (const s of [1, -1]) sheet(m, [[s * a, 0, H], [s * w / 2, 0, H], [s * w / 2, top, H], [s * a, top, H]], [0, 0, 1], (p) => 0.45 - p[1] * 0.4);
          m.color("wallDeep", "wall");
          skin(m, [[a, 0], ...Array.from({ length: 10 }, (_, q) => {
            const b = q / 9 * PI15;
            return [cos17(b) * a, spring2 + sin17(b) * (crown2 - spring2)];
          }), [-a, 0]].map(([px, py]) => [[px, py, H], [px, py, H - dep]]), () => 0.35, { more: { open: 0.55 }, flip: true });
          m.color("dark", "wallDeep");
          sheet(m, [[-a, 0, H - dep], [a, 0, H - dep], [a, crown2, H - dep], [-a, crown2, H - dep]], [0, 0, 1], (p) => 0.75 - p[1], { open: 0.35 });
          m.color("stoneLight", "white");
          for (let q = 0; q < 7; q++) {
            const A = (u, d) => [-cos17(u * PI15) * (a + d), spring2 + sin17(u * PI15) * (crown2 - spring2 + d)];
            slab2(m, [A((q + 0.04) / 7, 0), A((q + 0.96) / 7, 0), A((q + 0.96) / 7, 0.05), A((q + 0.04) / 7, 0.05)], H - 0.01, H + 0.016, { front: 0.2 + 0.12 * (q % 3), side: 0.4 });
          }
          m.pop();
        }
        m.color("stoneLight", "white");
        for (let i = 0; i <= n; i++) {
          const x = clamp(-H + w * i, -H + 0.035, H - 0.035);
          at32(m, x, 0, H + 0.01, 0.085, h - 0.06, 0.05, 0.01, (q) => 0.4 - q * 0.4);
          at32(m, x, spring2 - 0.01, H + 0.014, 0.11, 0.03, 0.06, 8e-3, 0.15);
        }
        at32(m, 0, h - 0.07, H + 0.012, H * 2 + 0.1, 0.05, 0.1, 0.014, 0.25);
        m.color("wall", "wallDeep");
        for (const s of e ? [0] : [1, -1]) {
          const x0 = e ? -H : s > 0 ? stair + wet * 0.62 : -H, x1 = e ? H : s > 0 ? H : -stair - wet * 0.62;
          if (x1 - x0 > 0.05) at32(m, (x0 + x1) / 2, h - 0.03, H - 0.035, x1 - x0, 0.115, 0.07, 0.012, 0.2);
        }
        m.pop();
      }
      m.color("path", "stoneLight");
      sheet(m, [[-H, y + h - 0.012, -H], [H, y + h - 0.012, -H], [H, y + h - 0.012, H], [-H, y + h - 0.012, H]], [0, 1, 0], 0.4);
      const Y = y + h, room2 = H - next;
      m.color("trunk", "wood");
      if (next) for (let e = 0; e < 4; e++) {
        m.push().turnY(e * PI15 / 2);
        for (const s of e ? [0] : [1, -1]) {
          const x0 = e ? -H + 0.07 : s > 0 ? stair + wet * 0.7 : -H + 0.07, x1 = e ? H - 0.07 : s > 0 ? H - 0.07 : -stair - wet * 0.7;
          sheet(m, [[x0, Y + 0.045, H - 0.07], [x1, Y + 0.045, H - 0.07], [x1, Y + 0.045, H - room2 * 0.48], [x0, Y + 0.045, H - room2 * 0.48]], [0, 1, 0], 0.3);
          m.color("stoneLight", "white");
          at32(m, (x0 + x1) / 2, Y - 0.015, H - room2 * 0.5, x1 - x0, 0.075, 0.035, 8e-3, 0.3);
          m.color("trunk", "wood");
        }
        m.pop();
      }
      const spot = (e, x, z) => {
        const c = cos17(e * PI15 / 2), s = sin17(e * PI15 / 2);
        return [x * c + z * s, -x * s + z * c];
      };
      for (let e = 0; e < 4; e++) {
        const many2 = Math.round(H * 12);
        for (let i = 0; i < many2; i++) {
          const x = lerp(-H + 0.08, H - 0.08, (i + r()) / many2);
          if (!e && abs17(x) < stair + wet * 0.75) continue;
          const [px, pz] = spot(e, x, H - lerp(0.08, room2 * 0.45, r())), [ex, ez] = spot(e, 0, 1), [vx, vz] = spot(e, x, H + 0.055);
          if (next || i % 2) green(m, px, Y + 0.09 + r() * 0.05, pz, r.range(0.13, 0.22), r, [ex * 0.3, 1, ez * 0.3], i % 3 ? 0.12 : 0.6, 7);
          if (i % 2 || r() < 0.55) vine(m, r, vx, Y + 0.08, vz, r.range(0.16, min20(0.58, h * 0.95)), { size: 0.12, colors: i % 4 ? ["leaf", "leafLight"] : ["leafLight", "grassLight"] });
        }
      }
      if (next) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) littleTree(m, r, sx * (H - room2 * 0.36), Y + 0.03, sz * (H - room2 * 0.36), [0.62, 0.55, 0.48][k], { lean: sx * 0.08, turn: r() * 6, bloom: (k + (sx > 0 ? 1 : 0)) % 2 === 0 });
      const Z = k ? H + (T[k - 1][0] - H) * 0.86 : H + 0.46, steps = 7;
      for (let i = 0; i < steps; i++) {
        m.color("stoneLight", "white");
        const z0 = lerp(Z, H - 0.02, i / steps), hh = (i + 1) / steps * h;
        at32(m, 0, y - 0.02, (z0 + H - 0.04) / 2, stair * 2, hh + 0.02, z0 - H + 0.04, 0.01, (q) => clamp(0.15 + (hh - q) * 2));
      }
      for (const s of [1, -1]) {
        m.color("stone", "stoneLight");
        for (let i = 0; i < 4; i++) {
          const z0 = lerp(Z, H, i / 4), z1 = lerp(Z, H, (i + 1) / 4);
          at32(m, s * (stair + 0.03), y - 0.02, (z0 + z1) / 2, 0.06, (i + 1) / 4 * h + 0.05, abs17(z1 - z0) + 4e-3, 8e-3, 0.35);
        }
        const fx = s * (stair + 0.06 + wet * 0.36), fw = wet * 0.25;
        m.color("shallow", "foam");
        skin(m, Array.from({ length: 9 }, (_, i) => {
          const u = i / 8, zz = H + 0.06 + 0.1 * sqrt14(u), yy = Y - 0 - (h - 0.05) * pow12(u, 1.5);
          return [-1, -0.33, 0.33, 1].map((w) => [fx + w * fw * (1 + 0.1 * u), yy, zz + 0.01 * (1 - w * w)]);
        }), (u, w) => 0.35 + 0.5 * u + 0.2 * (floor10(w * 3) % 2), { flip: true, more: (u) => ({ open: 1, sway: 0.02 * u }) });
        sheet(m, [[fx - fw, Y + 2e-3, H + 0.062], [fx + fw, Y + 2e-3, H + 0.062], [fx + fw, Y + 2e-3, max20(next + 0.02, H - room2 * 0.9)], [fx - fw, Y + 2e-3, max20(next + 0.02, H - room2 * 0.9)]], [0, 1, 0], 0.3);
        m.color("foam", "white");
        for (let i = 0; i < 7; i++) {
          m.push().move(fx + r.range(-1, 1) * fw, y + 0.03, H + 0.17 + r() * 0.05).scale(1, 0.5, 1);
          bead2(m, 0, 0, 0, r.range(0.02, 0.035), 6);
          m.pop();
        }
      }
      y += h;
    });
    m.color("stoneLight", "white").push().move(0, y, 0).lathe([[0.34, -0.01], [0.34, 0.09, 1], [0.28, 0.095, 1], [0.28, 0.03]], 18, { tone: () => 0.25 });
    m.color("trunk", "wood").lathe([[0.29, 0.05], [0, 0.07]], 14, { tone: () => 0.3 }).pop();
    littleTree(m, r, 0, y + 0.05, 0, 1.3, { lean: 0.26, turn: 1.1, bloom: true });
    for (let i = 0; i < 9; i++) green(m, cos17(i * 0.7) * 0.22, y + 0.1, sin17(i * 0.7) * 0.22, 0.14, r, [cos17(i * 0.7), 1, sin17(i * 0.7)], 0.5, 7);
  }
};

// src/core/props.js
var { sin: sin18, cos: cos18, PI: PI16, hypot: hypot19, max: max21, min: min21, pow: pow13, abs: abs18 } = Math;
var sub4 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var makers3 = {
  ...moreProps,
  ...homeProps,
  ...wonders2,
  ...moreWonders,
  cottage(m, r, v) {
    const w = [1.12, 0.92, 1.3][v % 3], d = [0.84, 0.86, 0.8][v % 3], h = [0.58, 0.74, 0.54][v % 3], high = [0.6, 0.62, 0.54][v % 3], roof = [["roof", "roofLight"], ["roofAlt", "roofAlt"], ["roof", "roofLight"]][v % 3], paint = v % 3 === 1 ? "roof" : "roofAlt";
    stones(m, w + 0.12, d + 0.12, r, 0.07);
    m.push().move(0, 0.06, 0);
    walls(m, w, d, h, high);
    m.color("wood", "woodLight");
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.push().move(x * (w / 2 + 6e-3), 0, z * (d / 2 + 6e-3)).box(0.062, h, 0.062, 0.012, { tone: (y) => 0.3 + y * 0.3 }).pop();
    for (const z of [-1, 1]) m.push().move(0, h - 0.05, z * (d / 2 + 4e-3)).box(w, 0.05, 0.05, 0.01, { tone: () => 0.5 }).pop();
    if (v % 3 !== 0) for (const x of [-1, 1]) {
      m.push().move(x * (w / 2 + 5e-3), h - 0.02, 0).box(0.04, 0.045, d, 8e-3, { tone: () => 0.4 }).pop();
      m.push().move(x * (w / 2 + 5e-3), h, 0).box(0.04, high * 0.8, 0.045, 8e-3, { tone: () => 0.4 }).pop();
    }
    gable(m, { w, d, y: h, high, random: r, colors: roof, rows: v % 3 === 2 ? 5 : 6, cols: v % 3 === 1 ? 6 : 7 });
    const dx = [-0.24, 0, 0.3][v % 3];
    door(m, dx, 0.02, d / 2 + 0.022, { color: paint });
    if (v % 3 !== 1) {
      pane(m, dx + (dx > 0 ? -0.46 : 0.46), 0.2, d / 2 + 0.014, { color: paint });
      flowerBox(m, dx + (dx > 0 ? -0.46 : 0.46), 0.2, d / 2 + 0.03, 0, 0.24, r);
    }
    if (v % 3 === 2) pane(m, dx - 0.82, 0.2, d / 2 + 0.014, { color: paint });
    for (const s of [1, -1]) {
      pane(m, s * (w / 2 + 0.014), 0.2, 0, { face: s * PI16 / 2, color: paint });
      pane(m, s * (w / 2 + 0.01), h + high * 0.28, 0, { face: s * PI16 / 2, w: 0.13, h: 0.13, round: true, shutters: false, sill: false });
    }
    pane(m, 0, 0.2, -d / 2 - 0.014, { face: PI16, color: paint });
    if (v % 3 === 1) {
      m.push().move(0, 0.52, d / 2 + 0.09);
      gable(m, { w: 0.2, d: 0.2, y: 0, high: 0.12, overX: 0.06, overZ: 0.05, rows: 2, cols: 2, colors: ["roof", "roofLight"], random: r, swing: 0 });
      m.pop();
    }
    const cx = w * 0.27 * (dx > 0 ? -1 : 1), cz = -d * 0.17;
    m.color("stone", "stoneLight").push().move(cx, h + high * 0.35, cz).box(0.15, high * 0.78, 0.14, 0.018, { tone: (y, p) => clamp(0.3 + 0.4 * sin18(p[1] * 40)) });
    m.move(0, high * 0.78, 0).box(0.19, 0.045, 0.18, 0.014, { tone: () => 0.8 }).color("roof", "roofLight").move(0, 0.045, 0).lathe([[0.045, 0], [0.038, 0.075], [0.03, 0.07], [0.03, 0]], 8, { tone: () => 0.4 }).pop();
    m.pop();
  },
  windmill(m, r) {
    const H = 1.75, sides3 = 8;
    m.color("stone", "stoneLight").lathe([[0.62, -0.45], [0.62, 0.12, 1], [0.54, 0.2, 1], [0.42, 0.2]], sides3, { tone: (y, q, a) => clamp(0.25 + 0.4 * sin18(a * 7) + y) });
    m.color("wall", "wallDeep").lathe([[0.5, 0.18], [0.4, 0.8], [0.335, 1.35], [0.3, H]], sides3, { tone: (y) => clamp(0.55 - y * 0.3), more: { open: 0.95 } });
    m.color("wood", "woodLight").lathe([[0.36, 0.6], [0.55, 0.665, 1], [0.55, 0.7, 1], [0.36, 0.7]], sides3, { tone: (y) => y > 0.96 ? 0.7 : 0.1 });
    for (let i = 0; i < sides3 * 2; i++) {
      const a = i / (sides3 * 2) * PI16 * 2, q = i % 2 ? 0.492 : 0.526;
      m.push().move(cos18(a) * q, 0.695, sin18(a) * q).box(0.022, 0.15, 0.022, 4e-3, { tone: () => 0.6 }).pop();
    }
    m.lathe([[0.51, 0.835], [0.55, 0.835, 1], [0.55, 0.86, 1], [0.51, 0.86, 1], [0.51, 0.835]], sides3, { tone: () => 0.7 });
    m.color("roof", "roofLight");
    const hood2 = [[0.385, H - 0.05], [0.4, H, 1], [0.37, H + 0.12], [0.29, H + 0.27], [0.16, H + 0.38], [0, H + 0.43]];
    m.lathe(hood2, 14, { tone: (y, q, a) => clamp((y - H) * 1.6 + 0.12 * sin18(a * 14)) });
    m.color("wood", "woodLight").push().move(0, H + 0.13, 0.32).turnX(PI16 / 2).lathe([[0, -0.12], [0.055, -0.1], [0.055, 0.12, 1], [0.03, 0.12, 1], [0.03, 0.3], [0, 0.3]], 8, { tone: () => 0.4 }).pop();
    door(m, 0, 0.17, 0.478, { w: 0.24, h: 0.42, color: "roofAlt" });
    for (const [a, y] of [[1.57, 1], [-1.57, 1], [0, 1.24], [3.14, 1.3], [3.14, 0.32]]) {
      const q = lerp(0.5, 0.3, (y - 0.18) / 1.6) * 0.93;
      pane(m, sin18(a) * q, y, cos18(a) * q, { face: a, w: 0.13, h: 0.17, shutters: false });
    }
  },
  // The part that turns. Its axis is z.
  sails(m) {
    m.color("wood", "woodLight").push().turnX(PI16 / 2).lathe([[0, -0.06], [0.06, -0.05], [0.06, 0.05], [0.025, 0.09], [0, 0.1]], 8, { tone: () => 0.5 }).pop();
    for (let k = 0; k < 4; k++) {
      m.push().turnZ(k * PI16 / 2 + 0.35);
      m.color("wood", "woodLight").push().move(0, 0.03, 0).box(0.036, 1.02, 0.03, 6e-3, { tone: () => 0.45 }).pop();
      for (let i = 0; i < 7; i++) m.push().move(0.1, 0.24 + i * 0.125, 4e-3).box(0.21, 0.014, 0.012, 2e-3, { tone: () => 0.6 }).pop();
      m.push().move(0.205, 0.22, 4e-3).box(0.016, 0.79, 0.014, 2e-3, { tone: () => 0.6 }).pop();
      m.color("white", "wall");
      const n = 5, rows = [];
      for (let i = 0; i <= n; i++) {
        const y = 0.25 + i / n * 0.74, b = 0.03 * sin18(i / n * PI16);
        rows.push([m.dot(0.02, y, 0.012, 0, 0.1, 1, 0.1), m.dot(0.11, y, 0.014 + b, 0, 0, 1, 0.3), m.dot(0.2, y, 0.012, 0.2, 0, 1, 0.55)]);
      }
      for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) m.quad(rows[i][q], rows[i][q + 1], rows[i + 1][q + 1], rows[i + 1][q]);
      m.color("roof", "roof");
      sheet(m, [[0.02, 0.86, 0.018], [0.2, 0.86, 0.018], [0.2, 0.94, 0.018], [0.02, 0.94, 0.018]], [0, 0, 1], 0);
      m.pop();
    }
  },
  lighthouse(m) {
    const H = 2.35, sides3 = 18, R = (y) => lerp(0.46, 0.27, pow13(clamp(y / H), 0.85));
    m.color("stone", "stoneLight").lathe([[0.64, -0.5], [0.64, 0.1, 1], [0.56, 0.17, 1], [0.38, 0.17]], sides3, { tone: (y, q, a) => clamp(0.3 + 0.4 * sin18(a * 9)) });
    const bands = 5;
    for (let i = 0; i < bands; i++) {
      const y0 = 0.16 + (H - 0.16) * i / bands, y1 = 0.16 + (H - 0.16) * (i + 1) / bands;
      m.color(i % 2 ? "roof" : "wall", i % 2 ? "roofLight" : "wallDeep").lathe([[R(y0), y0], [R((y0 + y1) / 2), (y0 + y1) / 2], [R(y1), y1]], sides3, { tone: () => i % 2 ? 0.1 : 0.12, more: { open: 0.96 } });
    }
    m.color("wall", "wallDeep").lathe([[0.27, H - 0.06], [0.4, H + 0.02, 1], [0.4, H + 0.06, 1], [0.2, H + 0.06]], sides3, { tone: (y) => y > H + 0.05 ? 0 : 0.5 });
    m.color("metal", "dark");
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI16 * 2;
      m.push().move(cos18(a) * 0.375, H + 0.06, sin18(a) * 0.375).box(0.016, 0.16, 0.016, 2e-3, { tone: () => 0.6 }).pop();
    }
    m.lathe([[0.365, H + 0.205], [0.39, H + 0.205, 1], [0.39, H + 0.225, 1], [0.365, H + 0.225, 1], [0.365, H + 0.205]], sides3, { tone: () => 0.6 });
    m.color("glow").lathe([[0.17, H + 0.06], [0.185, H + 0.2], [0.17, H + 0.36]], 10, { more: { glow: 1, open: 1 } });
    m.color("dark", "metal");
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI16 * 2;
      m.push().move(cos18(a) * 0.19, H + 0.06, sin18(a) * 0.19).box(0.018, 0.3, 0.018, 2e-3, { tone: () => 0.3 }).pop();
    }
    m.color("roof", "roofLight").lathe([[0.17, H + 0.35], [0.26, H + 0.34, 1], [0.24, H + 0.39], [0.13, H + 0.53], [0.035, H + 0.59], [0.03, H + 0.64], [0, H + 0.7]], 14, { tone: (y) => clamp((y - H - 0.35) * 2) });
    door(m, 0, 0.15, 0.452, { w: 0.23, h: 0.42, color: "roofAlt" });
    for (const [a, y] of [[0, 1.05], [2.1, 0.7], [-2.1, 1.3], [0.9, 1.7]]) pane(m, sin18(a) * R(y + 0.08) * 0.985, y, cos18(a) * R(y + 0.08) * 0.985, { face: a, w: 0.12, h: 0.17, shutters: false });
    m.push().move(-0.62, 0, -0.18).turnY(-0.3);
    stones(m, 0.58, 0.5, null, 0.06);
    m.move(0, 0.05, 0);
    walls(m, 0.5, 0.42, 0.34, 0.26);
    gable(m, { w: 0.5, d: 0.42, y: 0.34, high: 0.26, overX: 0.06, overZ: 0.07, rows: 3, cols: 4, random: randomFrom("shed"), swing: 0.02 });
    pane(m, 0, 0.12, 0.224, { w: 0.12, h: 0.14, shutters: false });
    m.pop();
  },
  tower(m, r) {
    const H = 2.2, sides3 = 16;
    const course = (y, q, a) => clamp(0.35 + 0.3 * sin18(a * 8 + Math.floor(y * 8) * 1.7) * sin18(y * 50));
    m.color("stone", "stoneLight").lathe([[0.66, -0.6], [0.62, 0.05], [0.5, 0.32], [0.45, 0.9], [0.44, 1.5], [0.45, H - 0.22], [0.56, H - 0.02, 1], [0.56, H + 0.1, 1], [0.47, H + 0.1, 1], [0.47, H], [0, H]], sides3, { tone: course });
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * PI16 * 2;
      m.push().turnY(-a).move(0.515, H + 0.08, 0).box(0.1, 0.17, 0.17, 0.018, { tone: (y) => 0.3 + 0.5 * y }).pop();
    }
    m.color("wall", "wallDeep").lathe([[0.36, H], [0.36, H + 0.36]], sides3, { tone: (y) => clamp(0.7 - (y - H) * 2) });
    m.color("roofAlt", "roofAlt").lathe([[0.3, H + 0.31], [0.5, H + 0.28, 1], [0.44, H + 0.38], [0.27, H + 0.72], [0.12, H + 1.12], [0.035, H + 1.38], [0, H + 1.42]], sides3, { tone: () => 0.4, wave: (a) => 1 + 0.02 * cos18(a * 8) });
    m.color("roof", "roofLight");
    m.lathe([[0.03, H + 1.36], [0.045, H + 1.42], [0, H + 1.47]], 7, { tone: () => 0.6 });
    m.push().move(0.48, 0, 0.2);
    m.color("stone", "stoneLight").lathe([[0.02, 0.82], [0.19, 1.12], [0.2, 1.72, 1], [0.22, 1.74]], 10, { tone: course });
    m.color("roofAlt", "roofAlt").lathe([[0.16, 1.74], [0.29, 1.71, 1], [0.22, 1.84], [0.1, 2.13], [0, 2.4]], 10, { tone: () => 0.4 });
    pane(m, 0.196, 1.34, 0, { face: PI16 / 2, w: 0.09, h: 0.16, shutters: false, sill: false });
    m.pop();
    door(m, 0, 0, 0.565, { w: 0.3, h: 0.54, color: "wood" });
    for (const [a, y] of [[0, 1.1], [2.2, 0.8], [-2, 1.35], [3.3, 1.55], [0, 1.68]]) pane(m, sin18(a) * 0.442, y, cos18(a) * 0.442, { face: a, w: 0.1, h: 0.2, shutters: false, sill: false });
    for (const a of [0.8, 2.5, 4.2]) pane(m, sin18(a) * 0.356, H + 0.12, cos18(a) * 0.356, { face: a, w: 0.1, h: 0.14, shutters: false, sill: false });
  },
  flag(m) {
    m.color("wood", "woodLight").box(0.022, 0.62, 0.022, 4e-3, { tone: () => 0.6 });
    m.color("roof", "roofLight");
    const n = 6;
    let last = null;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = 0.012 + u * 0.36, z = 0.035 * sin18(u * 5.2), h = 0.2 * (1 - u * 0.35), y = 0.5 - u * 0.05, more = { sway: 0.62 * u, thin: 0.4, phase: 0.3 };
      const now = [m.dot(x, y - h / 2, z, 0.2, 0.1, 1, 0.2 + 0.4 * sin18(u * 5.2 + 1), more), m.dot(x, y + h / 2, z, 0.2, 0.1, 1, 0.4 + 0.4 * sin18(u * 5.2 + 1), more)];
      if (last) m.quad(last[0], now[0], now[1], last[1]);
      last = now;
    }
  },
  ruins(m, r) {
    const tone = (y, p) => clamp(0.3 + 0.35 * y + 0.12 * sin18(p[0] * 17 + p[1] * 13));
    const pillar = (x, z, h, broken) => {
      m.push().move(x, 0, z).turnY(r() * 0.5);
      m.color("stone", "stoneLight").push().move(0, -0.4, 0).box(0.34, 0.5, 0.34, 0.03, { tone }).pop();
      let y = 0.1;
      while (y < h - 0.04) {
        const t = min21(h - y, r.range(0.17, 0.26));
        m.push().move(r.bell() * 0.012, y, r.bell() * 0.012).turnY(r.bell() * 0.12).box(0.235, t * 0.97, 0.235, 0.024, { tone }).pop();
        y += t;
      }
      if (broken) m.push().move(0.02, h, 0).turnZ(0.3).box(0.17, 0.1, 0.18, 0.03, { tone }).pop();
      else m.push().move(0, h, 0).box(0.33, 0.1, 0.33, 0.025, { tone }).pop();
      m.pop();
    };
    const span = 0.96, H = 1.12;
    pillar(-span, 0, H);
    pillar(0, 0, H);
    pillar(span, 0, 0.62, true);
    m.color("stone", "stoneLight");
    const stonesOf = (cx, count, keep) => {
      for (let i = 0; i < count; i++) if (keep(i)) {
        const a = (i + 0.5) / count * PI16, R = span / 2;
        m.push().move(cx - cos18(a) * R, H + 0.1 + sin18(a) * R * 0.92, 0).turnZ(PI16 / 2 - a).box(0.185 + i % 2 * 0.012, 0.235, 0.25, 0.022, { tone: (y, p) => clamp(0.35 + i % 3 * 0.16 + 0.2 * y) }).pop();
      }
    };
    m.push().move(0, -0.115, 0);
    stonesOf(-span / 2, 9, () => true);
    stonesOf(span / 2, 9, (i) => i < 3);
    m.pop();
    for (const [x, z, a, s] of [[0.62, 0.5, 0.5, 1], [1.28, 0.42, 1.3, 0.8], [0.4, -0.46, 2.2, 0.7]]) m.push().move(x, -0.05, z).turnY(a).turnX(0.18).scale(s).box(0.26, 0.2, 0.24, 0.035, { tone }).pop();
    for (let i = 0; i < 34; i++) {
      const k = r.int(3), x = [-span, 0, span][k] + r.range(-0.17, 0.17), front = r() < 0.5 ? 1 : -1, y = r.range(0.05, k === 2 ? 0.55 : 1.15);
      m.color("leafDeep", "leafLight").leaf(x, y, front * 0.125, [r.bell() * 0.5, -0.6, front * 0.45], [1, 0, 0], r.range(0.09, 0.15), 0.075, { t0: 0.1, t1: 0.6, shine: [0, 0.6, front * 0.8], more: { sway: 0.1, thin: 0.4, phase: r() } });
    }
  },
  camp(m, r) {
    const L = 0.62, W = 0.5, H = 0.74;
    for (const s of [1, -1]) {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const z0 = lerp(-L, L, i / n), z1 = lerp(-L, L, (i + 1) / n), rows = [];
        m.color(i % 2 ? "roof" : "white", i % 2 ? "roofLight" : "wall");
        for (let k = 0; k <= 4; k++) {
          const t = k / 4, x = s * W * (1 - t) * (1 + 0.16 * sin18(t * PI16) * -0.8), y = -0.03 + H * t - 0.05 * sin18(t * PI16), dip = (z) => -0.035 * (1 - pow13(z / L, 2)) * t;
          const nn = [s * 0.8, 0.55, 0];
          rows.push([m.dot(x, y + dip(z0), z0, ...nn, 0.5 - t * 0.4), m.dot(x, y + dip(z1), z1, ...nn, 0.5 - t * 0.4)]);
        }
        for (let k = 0; k < 4; k++) m.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
      }
    }
    m.color("dark", "trunk");
    sheet(m, [[-W * 0.86, 0, -L * 0.96], [W * 0.86, 0, -L * 0.96], [0, H * 0.93, -L * 0.96]], [0, 0, -1], 0.4, { open: 0.6 });
    m.color("glow");
    sheet(m, [[-W * 0.8, 0, L * 0.72], [W * 0.8, 0, L * 0.72], [0, H * 0.88, L * 0.72]], [0, 0, 1], 0, { glow: 0.12, open: 0.6 });
    m.color("wall", "white");
    for (const s of [1, -1]) sheet(m, [[s * W * 0.95, 0, L * 0.98], [s * W * 0.34, 0, L * 1.02], [0.01 * s, H * 0.93, L * 0.98]], [0, 0, 1], 0.5);
    m.color("wood", "woodLight");
    for (const z of [-L, L]) m.push().move(0, -0.05, z * 1.01).box(0.03, H + 0.12, 0.03, 5e-3, { tone: () => 0.5 }).pop();
    m.push().move(0.1, 0, L + 0.72);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * PI16 * 2;
      m.color("stone", "stoneLight").push().move(cos18(a) * 0.19, -0.035, sin18(a) * 0.19).turnY(-a).box(0.09, 0.09, 0.1, 0.026, { tone: () => i % 3 * 0.4 }).pop();
    }
    for (let i = 0; i < 3; i++) m.color("trunk", "trunkLight").push().turnY(i * 2.1).move(0, 0.02, 0.07).turnX(-0.9).lathe([[0.022, -0.02], [0.022, 0.2, 1], [0, 0.2]], 6, { tone: () => 0.4 }).pop();
    m.color("glow");
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257, q = i ? 0.045 : 0;
      m.leaf(cos18(a) * q, 0.02, sin18(a) * q, [cos18(a) * 0.12, 1, sin18(a) * 0.12], [sin18(a), 0, -cos18(a)], i ? 0.17 : 0.25, 0.1, { shine: [0, 0.6, 0.8], more: { sway: 0.3, glow: 1, phase: i / 5 } });
    }
    m.pop();
    m.color("trunk", "trunkLight").push().move(0.72, 0.07, L + 0.62).turnY(0.6).turnZ(PI16 / 2).lathe([[0, -0.26], [0.085, -0.26, 1], [0.09, 0.26, 1], [0, 0.26]], 9, { tone: (y, q, a) => q < 0.01 ? 0.9 : 0.3 + 0.2 * sin18(a * 5) }).pop();
  },
  rocket(m) {
    m.color("stone", "stoneLight").lathe([[0.78, -0.5], [0.78, 0.05, 1], [0.72, 0.09, 1], [0, 0.09]], 20, { tone: (y, q, a) => q > 0.7 ? 0.2 : 0.6 });
    m.color("roof", "roofLight").lathe([[0.62, 0.092], [0.55, 0.096]], 20, { tone: () => 0.5 });
    m.push().move(0, 0.34, 0);
    const body = [[0.17, 0], [0.24, 0.12], [0.325, 0.5], [0.34, 0.9], [0.29, 1.35], [0.19, 1.7]];
    m.color("wall", "white").lathe(body, 20, { tone: (y) => 0.3 + y * 0.35 });
    m.color("roof", "roofLight").lathe([[0.19, 1.7], [0.1, 1.93], [0.03, 2.08], [0, 2.12]], 20, { tone: (y) => (y - 1.7) * 1.6 });
    m.lathe([[0.336, 0.62], [0.348, 0.63, 1], [0.349, 0.69, 1], [0.34, 0.7]], 20, { tone: () => 0.2 });
    m.color("metal", "stoneLight").lathe([[0.1, 0.02], [0.15, -0.1], [0.17, -0.17, 1], [0.14, -0.17], [0.08, 0]], 14, { tone: (y) => -y * 3 });
    m.lathe([[0, 2.1], [0.022, 2.13], [0, 2.16]], 8, { tone: () => 0.8 });
    for (let i = 0; i < 4; i++) {
      m.color("roof", "roofLight").push().turnY(i * PI16 / 2 + PI16 / 4);
      const fin = [[0.24, 0.42], [0.2, 0.08], [0.42, -0.25], [0.5, -0.25], [0.47, 0.1]];
      for (const s of [1, -1]) sheet(m, fin.map(([x, y]) => [x, y, s * 0.022]), [0, 0, s], (p) => clamp(p[0] - 0.05));
      fin.forEach((p, k) => {
        const q = fin[(k + 1) % fin.length];
        let n = [q[1] - p[1], p[0] - q[0], 0];
        if (n[0] * (p[0] - 0.36) + n[1] * (p[1] - 0.05) < 0) n = n.map((c) => -c);
        sheet(m, [[p[0], p[1], 0.022], [q[0], q[1], 0.022], [q[0], q[1], -0.022], [p[0], p[1], -0.022]], n, 0.7);
      });
      m.pop();
    }
    m.push().move(0, 1.08, 0.315).turnX(PI16 / 2);
    m.color("metal", "stoneLight").lathe([[0.085, -0.02], [0.125, 0], [0.125, 0.035], [0.09, 0.045, 1], [0.09, 0.02]], 16, { tone: () => 0.6 });
    m.color("glow").lathe([[0.09, 0.022], [0.05, 0.036], [0, 0.042]], 14, { more: { glow: 0.6 } }).pop();
    m.color("roofAlt", "roofAlt").push().move(0, 0.36, 0.292).turnX(0.17);
    slab2(m, arch(0.2, 0.3), -0.03, 0.022, { front: 0.3, side: 0 });
    m.pop();
    m.color("metal", "dark");
    for (const s of [-1, 1]) m.push().move(s * 0.075, -0.25, 0.36).turnX(-0.12).box(0.018, 0.62, 0.018, 3e-3, { tone: () => 0.4 }).pop();
    for (let i = 0; i < 6; i++) m.push().move(0, -0.2 + i * 0.1, 0.355 - i * 0.012).box(0.15, 0.014, 0.014, 2e-3, { tone: () => 0.3 }).pop();
    m.pop();
  },
  lamp(m) {
    m.color("dark", "metal").push().move(0, -0.12, 0).lathe([[0.055, 0], [0.052, 0.15, 1], [0.03, 0.18], [0.018, 0.25], [0.015, 0.98]], 7, { tone: (y) => 0.25 + y * 0.2 }).pop();
    const hook = [];
    for (let i = 0; i <= 7; i++) {
      const a = PI16 - i / 7 * PI16 * 1.05;
      hook.push([0.085 + cos18(a) * 0.085, 0.86 + sin18(a) * 0.09, 0]);
    }
    m.tube(hook, () => 0.012, 5, { tone: () => 0.4 });
    m.push().move(0.17, 0.63, 0);
    m.color("glow").lathe([[0.036, 0.02], [0.056, 0.13]], 6, { more: { glow: 1, open: 1 } });
    m.color("dark", "metal").lathe([[0, 0], [0.045, 0, 1], [0.045, 0.02, 1], [0, 0.02]], 6, { tone: () => 0.4 });
    m.lathe([[0.078, 0.13], [0.074, 0.142], [0.03, 0.185], [0.012, 0.2], [0.01, 0.24]], 6, { tone: (y) => (y - 0.12) * 5 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * PI16 * 2;
      m.tube([[cos18(a) * 0.038, 0.02, sin18(a) * 0.038], [cos18(a) * 0.058, 0.132, sin18(a) * 0.058]], () => 55e-4, 4, { cap: false, tone: () => 0.3 });
    }
    m.pop();
  },
  well(m, r) {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) {
      const a = (i + k % 2 * 0.5) / 10 * PI16 * 2;
      m.color("stone", "stoneLight").push().turnY(-a).move(0.27, -0.16 + k * 0.145, 0).box(0.12, 0.14, 0.166, 0.022, { tone: () => (i * 7 + k * 3) % 5 / 5 }).pop();
    }
    m.color("deep", "shallow").lathe([[0.22, 0.14], [0, 0.14]], 12, { tone: () => 0.5 });
    m.color("wood", "woodLight");
    for (const s of [-1, 1]) m.push().move(s * 0.29, 0.1, 0).box(0.05, 0.62, 0.05, 8e-3, { tone: () => 0.5 }).pop();
    m.push().move(-0.32, 0.56, 0).turnZ(-PI16 / 2).lathe([[0.03, 0], [0.03, 0.64]], 7, { tone: () => 0.4 }).pop();
    gable(m, { w: 0.62, d: 0.44, y: 0.7, high: 0.2, overX: 0.06, overZ: 0.06, rows: 3, cols: 4, random: r, swing: 0.02 });
    m.color("wood", "woodLight").push().move(0.02, 0.3, 0).lathe([[0, 0], [0.055, 0, 1], [0.065, 0.1, 1], [0.05, 0.1], [0.05, 0.03], [0, 0.03]], 8, { tone: () => 0.6 }).pop();
    m.color("stem", "wall").tube([[0.02, 0.38, 0], [0.02, 0.56, 0]], () => 6e-3, 4, { cap: false });
  },
  sign(m) {
    m.color("wood", "woodLight").push().move(0, -0.15, 0).box(0.045, 0.78, 0.045, 8e-3, { tone: () => 0.4 }).pop();
    const board = (y, s, w) => slab2(m.push().move(0, y, 0.026).turnY(s * 0.12), [[-0.1 * s, 0], [w * s, 0], [(w + 0.07) * s, 0.055], [w * s, 0.11], [-0.1 * s, 0.11]], -0.012, 0.012, { front: 0.75, side: 0.2 }).pop();
    board(0.44, 1, 0.24);
    board(0.29, -1, 0.2);
  },
  boat(m) {
    const n = 8, L = 0.52, ring = [];
    m.color("roofAlt", "white");
    const hull = (u, v) => {
      const w = 0.2 * pow13(max21(0, 1 - pow13(abs18(u), 2.4)), 0.7), a = v * PI16 * 0.5;
      return [u * L * (1 - 0.05 * (1 - v)), lerp(-0.09, 0.09 + 0.07 * u * u, v), sin18(a) * w];
    };
    for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, v0 = k / 4, v1 = (k + 1) / 4, q = (u, v) => {
        const p = hull(u, v);
        return [p[0], p[1], p[2] * s];
      };
      sheet(m, [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)].filter((p, j, l) => l.findIndex((o) => hypot19(...sub4(o, p)) < 1e-6) === j), [0, -0.4, s], k === 3 ? 0.95 : 0.1);
    }
    m.color("wood", "woodLight");
    const deck = [];
    for (let i = 0; i <= n; i++) deck.push(hull(i / n * 1.9 - 0.95, 0.55));
    for (let i = n; i >= 0; i--) {
      const p = hull(i / n * 1.9 - 0.95, 0.55);
      deck.push([p[0], p[1], -p[2]]);
    }
    sheet(m, deck.map((p) => [p[0], 0, p[2]]), [0, 1, 0], 0.4, { open: 0.6 });
    for (const s of [1, -1]) m.tube(Array.from({ length: n + 1 }, (_, i) => {
      const p = hull(i / n * 2 - 1, 1);
      return [p[0], p[1], p[2] * s];
    }), () => 0.013, 5, { tone: () => 0.7 });
    for (const x of [-0.18, 0.16]) m.push().move(x, 0.045, 0).box(0.07, 0.016, 0.34, 4e-3, { tone: () => 0.8 }).pop();
    m.color("wood", "woodLight").push().move(0.02, 0, 0).box(0.024, 0.8, 0.024, 4e-3, { tone: () => 0.6 }).pop();
    m.color("white", "wall");
    const rows = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5, w = 0.4 * (1 - t);
      rows.push([m.dot(0, 0.16 + t * 0.6, 0, 0, 0.1, 1, 0.5, { thin: 0.5 }), m.dot(-w * 0.5, 0.16 + t * 0.6, 0.07 * (1 - t), -0.2, 0.1, 1, 0.2, { thin: 0.5 }), m.dot(-w, 0.15 + t * 0.6, 0, -0.4, 0.1, 1, 0, { thin: 0.5 })]);
    }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) m.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
    m.color("roof", "roofLight");
    sheet(m, [[0.032, 0.8, 0], [0.032, 0.72, 0], [0.17, 0.755, 0.015]], [0, 0, 1], 0.4, { sway: 0.4 });
  },
  balloon(m) {
    const n = 16, prof = [[0.12, 0.62], [0.2, 0.72], [0.42, 1], [0.56, 1.32], [0.56, 1.62], [0.42, 1.88], [0.2, 2.02], [0, 2.05]];
    for (let i = 0; i < n; i++) {
      const a = i / n * PI16 * 2, b = (i + 1) / n * PI16 * 2, c = ["roof", "wall", "roofAlt", "wall"][i % 4];
      m.color(c, c === "wall" ? "white" : c === "roof" ? "roofLight" : "roofAlt");
      m.lathe(prof, 2, { from: a, to: b, tone: (y) => clamp((y - 0.7) * 0.6), more: (y) => ({ open: 0.6 + 0.4 * clamp((y - 0.6) * 1.2), thin: 0.45, glow: 0.12 * clamp(1.5 - y) }), wave: (w) => 1 + 0.035 * sin18((w - a) / (b - a) * PI16) });
    }
    m.color("wood", "woodLight").push().box(0.22, 0.17, 0.22, 0.025, { tone: (y) => 0.3 + 0.4 * y }).pop();
    m.color("woodLight", "white").push().move(0, 0.16, 0).box(0.25, 0.03, 0.25, 0.01).pop();
    m.color("stem", "wall");
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.tube([[x * 0.105, 0.17, z * 0.105], [x * 0.1, 0.66, z * 0.1]], () => 6e-3, 4, { cap: false });
    m.color("glow").leaf(0, 0.42, 0, [0, 1, 0], [1, 0, 0], 0.16, 0.08, { more: { glow: 1, sway: 0.1 } }).leaf(0, 0.42, 0, [0, 1, 0], [0, 0, 1], 0.16, 0.08, { more: { glow: 1, sway: 0.1 } });
  }
};
function bridge(m, length2, r) {
  const high = 0.1 + length2 * 0.09, half = 0.27, L = length2 / 2 + 0.16, Y = (z) => high * (1 - pow13(z / L, 2)) + 0.03;
  const n = Math.round(L * 2 / 0.115);
  for (let i = 0; i < n; i++) {
    const z = lerp(-L, L, (i + 0.5) / n), s = -2 * high * z / (L * L);
    m.color("wood", "woodLight").push().move(r.bell() * 0.012, Y(z) - 0.02, z).turnX(-Math.atan(s)).turnY(r.bell() * 0.03).box(half * 2 + r.bell() * 0.02, 0.035, L * 2 / n * 0.88, 8e-3, { tone: () => 0.35 + i * 7 % 5 * 0.12 }).pop();
  }
  for (const s of [-1, 1]) {
    const beam = [], rail = [];
    for (let i = 0; i <= 10; i++) {
      const z = lerp(-L, L, i / 10);
      beam.push([s * half * 0.8, Y(z) - 0.06, z]);
      rail.push([s * half * 1.02, Y(z) + 0.27, z]);
    }
    m.color("trunk", "wood").tube(beam, () => 0.035, 5, { tone: () => 0.5 });
    m.color("wood", "woodLight").tube(rail, () => 0.018, 6, { tone: () => 0.6 });
    const posts = max21(2, Math.round(L * 2 / 0.5));
    for (let i = 0; i <= posts; i++) {
      const z = lerp(-L * 0.97, L * 0.97, i / posts);
      m.push().move(s * half * 1.02, Y(z) - 0.12, z).box(0.036, 0.42, 0.036, 8e-3, { tone: () => 0.45 }).pop();
    }
  }
}
function pier(m, length2, r) {
  m.push().move(0, 0, -length2 / 2);
  const n = Math.round(length2 / 0.115), half = 0.26;
  for (let i = 0; i < n; i++) m.color("wood", "woodLight").push().move(r.bell() * 0.014, 0.115, 0.06 + (i + 0.5) / n * length2).turnY(r.bell() * 0.03).box(half * 2 + r.bell() * 0.03, 0.03, length2 / n * 0.87, 7e-3, { tone: () => 0.35 + i * 7 % 5 * 0.12 }).pop();
  for (const s of [-1, 1]) m.color("trunk", "wood").push().move(s * half * 0.72, 0.065, length2 / 2 + 0.05).box(0.05, 0.05, length2, 8e-3, { tone: () => 0.5 }).pop();
  const posts = max21(2, Math.round(length2 / 0.52));
  for (let i = 0; i <= posts; i++) for (const s of [-1, 1]) {
    const z = lerp(0.12, length2, i / posts), top = i === posts ? 0.32 : 0.2;
    m.color("trunk", "wood").push().move(s * (half + 0.012), 0, z).lathe([[0.038, -0.85], [0.038, top - 0.02], [0.026, top, 1], [0, top]], 7, { tone: (y) => y > top - 0.03 ? 0.8 : 0.35 }).pop();
  }
  m.pop();
}
var finished3 = /* @__PURE__ */ new Map();
function prop(kind, variant = 0) {
  const key = `${kind} ${variant}`;
  if (!finished3.has(key)) {
    const m = new Model(key), r = randomFrom(`prop ${key}`), [name, size] = kind.split(" ");
    if (name === "bridge") bridge(m, Number(size), r);
    else if (name === "pier") pier(m, Number(size), r);
    else makers3[name](m, r, variant);
    finished3.set(key, m.done());
  }
  return finished3.get(key);
}
var propKinds = Object.keys(makers3);

// src/core/creatures-more.js
var { sin: sin19, cos: cos19, PI: PI17, pow: pow14, abs: abs19, sqrt: sqrt15, hypot: hypot20, max: max22, min: min22 } = Math;
var TAU7 = PI17 * 2;
var along3 = (keys, t) => {
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i], k = clamp((t - a) / (b - a));
    return x + (y - x) * k * k * (3 - 2 * k);
  }
  return keys[keys.length - 1][1];
};
var unit3 = (v) => {
  const l = hypot20(...v) || 1;
  return v.map((c) => c / l);
};
function web(m, rows, normal, tone, more) {
  const ids2 = rows.map((row, i) => row.map((p, j) => {
    const u = i / (rows.length - 1), v = j / (row.length - 1);
    return m.dot(...p, ...unit3(normal(u, v)), clamp(tone(u, v)), more(u, v));
  }));
  for (let i = 0; i < ids2.length - 1; i++) for (let j = 0; j < ids2[0].length - 1; j++) m.quad(ids2[i][j], ids2[i + 1][j], ids2[i + 1][j + 1], ids2[i][j + 1]);
}
var grid = (n, k, f) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: k + 1 }, (_2, j) => f(i / n, j / k)));
var flame = (m, p, dir, side, L, W, more, t0 = 0.05, t1 = 0.95) => {
  const d = unit3(dir), s = unit3(side), n = unit3([s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]), rows = [0, 0.2, 0.42, 0.66, 0.86, 1].map((u) => {
    const k = (0.32 + 1.5 * u) * pow14(1 - u, 0.8) * 0.62 + 4e-3, bend = L * (0.2 * u * u - 0.1 * u), sway = 0.1 * W * sin19(u * 5);
    return [-1, 0, 1].map((e) => [0, 1, 2].map((c) => p[c] + d[c] * L * u + s[c] * (e * W * k + sway) + n[c] * (bend + (e ? 0 : W * 0.14 * (1 - u)))));
  });
  web(m, rows, (u, v) => [0, 1, 2].map((c) => n[c] + s[c] * (v - 0.5) * 0.9), (u) => lerp(t0, t1, u), () => more);
};
var moreCreatures = {
  // Back along +X, sides along Y.
  koi(m, r, v) {
    const [a, b] = [["white", "roof"], ["flowerA", "white"], ["white", "bloomDeep"]][v % 3], girth3 = [[0, 0.022], [0.12, 0.034], [0.34, 0.084], [0.58, 0.126], [0.78, 0.12], [0.92, 0.076], [1, 0.022]];
    const z = (t) => lerp(-0.5, 0.47, t), swim = (t) => 0.05 + 0.6 * pow14(1 - clamp(t), 1.5), seed2 = v * 2.1 + 0.6;
    const patch2 = (t, w) => smooth(0, 0.24, sin19(t * 8.4 + seed2) * cos19(w * 1.1 + 0.4 * sin19(t * 7 + seed2)) + 0.28 * sin19(t * 19 + w * 2 + seed2) - 0.12) * smooth(-0.45, 0, cos19(w));
    m.color(a, b).tube(Array.from({ length: 41 }, (_, i) => [0.012 * sin19(i / 40 * PI17), 0, z(i / 40)]), (t) => along3(girth3, t), 24, { flat: 0.7, tone: patch2, more: (t) => ({ phase: swim(t), open: 0.95 }) });
    m.color(b === "white" ? a : b, "white");
    const fin = (n, k, f, nor, tone, ph, thin = 0.85) => web(m, grid(n, k, f), nor, tone, (u, w) => ({ phase: clamp(ph(u, w)), thin, open: 1 }));
    for (const s of [1, -1]) fin(9, 8, (u, w) => {
      const L = 0.2 + 0.24 * sin19(PI17 * (0.3 + 0.65 * w)), out = s * (0.018 + (0.03 + 0.25 * pow14(u, 0.75)) * w);
      return [out * (1 - 0.18 * u * u) + s * 0.02 * u, 0.016 * sin19(u * 7 + w * 6) * u, -0.485 - L * u * (0.66 + 0.34 * sin19(PI17 * clamp(w * 0.62 + 0.2)))];
    }, (u, w) => [0, 1, 0.1 * cos19(u * 7)], (u, w) => 0.15 + 0.7 * u + 0.12 * sin19(w * 22), (u) => 0.65 + 0.35 * u);
    fin(3, 9, (u, w) => {
      const q = lerp(0.74, 0.32, w), h = 0.115 * pow14(sin19(PI17 * clamp(w * 0.86 + 0.1)), 0.6) * (1 - 0.35 * w);
      return [along3(girth3, q) * 0.94 + h * u, 6e-3 * sin19(w * 9) * u, z(q) - 0.07 * u];
    }, () => [0, 1, 0], (u, w) => 0.1 + 0.6 * u + 0.12 * sin19(w * 40), (u, w) => swim(lerp(0.74, 0.32, w)) + 0.02 * u);
    for (const s of [1, -1]) for (const [q, L, W, back] of [[0.76, 0.2, 0.13, 0.1], [0.46, 0.12, 0.08, 0.07]]) fin(7, 5, (u, w) => {
      const g = along3(girth3, q), k = (w - 0.5) * W * (0.35 + 0.9 * sin19(PI17 * clamp(u * 0.72 + 0.12)));
      return [-g * 0.5 - 0.045 * u, s * (g * 0.62 + L * u), z(q) - back * u * u + k];
    }, () => [1, 0, 0], (u, w) => 0.1 + 0.75 * u + 0.1 * sin19(w * 19), () => swim(q) + 0.01);
    fin(2, 3, (u, w) => [-0.036 - 0.06 * u * (1 - 0.5 * w), 0, z(lerp(0.2, 0.12, w)) - 0.05 * u], () => [0, 1, 0], (u) => 0.2 + 0.6 * u, () => swim(0.16));
    for (const s of [1, -1]) {
      m.color("dark").push().move(0.03, s * 0.066, 0.352).scale(0.0135).lathe([[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]], 8, { more: { phase: swim(0.88) } }).pop();
      m.color(a, b).tube([[-0.02, s * 0.022, 0.452], [-0.035, s * 0.034, 0.478], [-0.056, s * 0.04, 0.47]], (t) => 45e-4 * (1 - 0.6 * t), 4, { cap: false, tone: () => 0.2, more: { phase: 0.05 } });
    }
  },
  // The bell points to +Z, everything else trails behind.
  jelly(m, r, v) {
    const [a, b] = [["bloom", "bloomLight"], ["shallow", "foam"], ["flowerC", "white"]][v % 3], ph = (y) => clamp(0.12 - y * 0.95);
    m.push().turnX(PI17 / 2);
    const lobes = (w, y) => 1 + 0.05 * cos19(w * 8) * smooth(0.16, -0.02, y), feel = (g) => (y) => ({ glow: g * (0.5 + 0.5 * smooth(0.3, 0, y)), thin: 0.85, open: 1, phase: ph(y) * 0.4 });
    m.color(a, b).lathe([[0, 0.31], [0.05, 0.3065], [0.1, 0.296], [0.146, 0.276], [0.185, 0.25], [0.219, 0.215], [0.245, 0.175], [0.266, 0.13], [0.28, 0.085], [0.287, 0.04], [0.288, 0], [0.27, -0.045], [0.245, -0.035]], 40, { wave: lobes, tone: (y, q, w) => clamp(0.85 - 0.75 * smooth(0.28, 0.02, y) * (0.55 + 0.45 * cos19(w * 8))), more: feel(0.35) });
    m.color(b, a).lathe([[0.245, -0.035], [0.225, 0.05], [0.15, 0.13], [0, 0.15]], 16, { tone: () => 0.55, more: feel(0.5) });
    for (let i = 0; i < 8; i++) {
      const w = (i + 0.5) / 8 * TAU7;
      m.color("glow").push().move(cos19(w) * 0.276, -0.02, sin19(w) * 0.276).scale(0.013).lathe([[0, -1], [0.8, -0.6], [1, 0], [0.8, 0.6], [0, 1]], 6, { more: { glow: 1, phase: 0.05 } }).pop();
    }
    for (let i = 0; i < 11; i++) {
      const w = i / 11 * TAU7 + 0.2, L = r.range(0.62, 0.98), q = 0.25;
      m.color(a, b).tube(Array.from({ length: 15 }, (_, k) => {
        const u = k / 14;
        return [cos19(w) * q * (1 - 0.42 * u) + 0.03 * sin19(u * 6 + i), -0.03 - L * u, sin19(w) * q * (1 - 0.42 * u) + 0.03 * cos19(u * 5 + i)];
      }), (u) => lerp(75e-4, 2e-3, u), 4, { cap: false, tone: (u) => 0.35 + 0.6 * u, more: (u) => ({ glow: 0.3, thin: 0.6, open: 1, phase: clamp(0.08 + 0.92 * u * L) }) });
    }
    for (let i = 0; i < 4; i++) {
      const w = i / 4 * TAU7 + 0.5, L = r.range(0.42, 0.6), c = cos19(w), s = sin19(w);
      m.color(b, a);
      web(m, grid(14, 4, (u, k) => {
        const ruffle = 0.045 * sin19(u * 17 + k * 2 + i) * k, wide2 = 0.095 * sin19(PI17 * clamp(u * 0.8 + 0.18));
        return [c * (0.03 + k * wide2) - s * ruffle, 0.08 - (L + 0.08) * u, s * (0.03 + k * wide2) + c * ruffle];
      }), (u, k) => [-s, 0.1, c], (u, k) => 0.2 + 0.7 * k, (u) => ({ glow: 0.35, thin: 0.9, open: 1, phase: clamp(0.02 + 0.7 * u) }));
    }
    m.pop();
  },
  // A small ship under a long balloon.
  airship(m) {
    const hullAt = (t) => max22(0.024, 0.36 * pow14(max22(0, 1 - pow14(abs19(pow14(clamp(t), 1.12) * 2 - 1), 2.3)), 0.64));
    m.color("roof", "wall").tube(Array.from({ length: 31 }, (_, i) => [0, 0.42, lerp(-1.02, 0.98, i / 30)]), (t) => hullAt(t), 36, { wave: (w) => 1 + 0.012 * abs19(cos19(w * 6)), tone: (t, w) => sin19(w * 6) > 0 ? 0.95 : 0.05, more: { open: 1 } });
    for (const t of [0.24, 0.5, 0.76]) {
      const R = hullAt(t) * 1.012, z = lerp(-1.02, 0.98, t);
      m.color("roofAlt", "metal").tube(Array.from({ length: 27 }, (_, i) => {
        const w = i / 24 * TAU7;
        return [cos19(w) * R, 0.42 + sin19(w) * R, z];
      }), () => 0.012, 5, { cap: false, tone: () => 0.35 });
    }
    m.color("metal", "glow").push().move(0, 0.42, 0.96).turnX(PI17 / 2).lathe([[0.07, -0.02], [0.06, 0.05], [0.02, 0.09], [0, 0.17]], 10, { tone: () => 0.3 }).pop();
    for (let i = 0; i < 4; i++) {
      const w = i / 4 * TAU7 + PI17 / 4, c = cos19(w), s = sin19(w);
      m.color("roofAlt", "roof");
      for (const e of [1, -1]) {
        const p = [[0.17, -0.62], [0.42, -0.86], [0.42, -1.1], [0.09, -0.98]].map(([q, z]) => [c * q - s * 0.012 * e, 0.42 + s * q + c * 0.012 * e, z]);
        m.face(e > 0 ? p : p.slice().reverse(), (q) => 0.2 + 0.5 * smooth(-0.7, -1.1, q[2]));
      }
    }
    const wide2 = (t) => 0.135 * pow14(sin19(PI17 * clamp(t * 0.82 + 0.14)), 0.55), keel = (t) => -0.17 + 0.075 * pow14(abs19(t - 0.45) * 2, 2.4), rows = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, z = lerp(-0.42, 0.5, t), w = wide2(t), k = keel(t), top = 0 + 0.05 * pow14(t, 3);
      rows.push(Array.from({ length: 11 }, (_, j) => {
        const a = PI17 + j / 10 * PI17;
        return [cos19(a) * w * pow14(abs19(sin19(a)) + 0.35, 0.12), lerp(top, k, pow14(abs19(sin19(a)), 0.62)), z];
      }));
    }
    m.color("wood", "woodLight");
    web(m, rows.map((row) => row.slice().reverse()), (u, v) => {
      const a = TAU7 - v * PI17;
      return [cos19(a), sin19(a) * 0.9 - 0.1, 0.5 * (u - 0.5)];
    }, (u, v) => 0.25 + 0.55 * abs19(v * 10 % 2 - 1) + 0.1 * sin19(u * 40), () => ({ open: 0.8 }));
    m.color("woodLight", "wood").face(rows.map((row) => [row[10][0] * 0.96, -0.022, row[10][2]]).concat(rows.slice().reverse().map((row) => [row[0][0] * 0.96, -0.022, row[0][2]])).reverse(), 0.4);
    for (const e of [0, 10]) m.color("roofAlt", "wood").tube(rows.map((row) => [row[e][0], row[e][1] + 6e-3, row[e][2]]), () => 0.012, 5, { tone: () => 0.3 });
    m.color("wall", "wallDeep").push().move(0, -0.03, -0.16).box(0.15, 0.13, 0.26, 0.012, { tone: () => 0.3 }).pop();
    m.color("roof", "roofLight").push().move(0, 0.1, -0.16).box(0.19, 0.022, 0.3, 8e-3, { tone: () => 0.6 }).pop();
    m.color("glow");
    for (const s of [1, -1]) {
      for (const z of [-0.23, -0.1]) m.push().move(s * 0.0765, 0.045, z).turnY(s * PI17 / 2).face([[-0.032, -0.028, 0], [0.032, -0.028, 0], [0.032, 0.03, 0], [-0.032, 0.03, 0]], 0).pop();
      for (const t of [0.35, 0.52, 0.69]) {
        const w = wide2(t) * 1.012;
        m.push().move(s * w, -0.045, lerp(-0.42, 0.5, t)).turnY(s * PI17 / 2).turnX(0.1).face(Array.from({ length: 9 }, (_, i) => [cos19(i / 9 * TAU7) * 0.02, sin19(i / 9 * TAU7) * 0.02, 4e-3]), 0).pop();
      }
    }
    m.push().move(0, 0.045, -0.029).face([[-0.05, -0.03, 0], [0.05, -0.03, 0], [0.05, 0.03, 0], [-0.05, 0.03, 0]], 0).pop();
    for (const s of [1, -1]) for (const [z0, z1] of [[-0.36, -0.62], [-0.05, -0.1], [0.12, 0.26], [0.42, 0.62]]) {
      const t = (z1 + 1.02) / 2, R = hullAt(t), w = -0.95;
      m.color("woodLight", "wood").tube([[s * wide2((z0 + 0.42) / 0.92) * 0.98, 0.01, z0], [s * R * cos19(w) * 1, 0.42 + R * sin19(w), z1]], () => 55e-4, 4, { cap: false, tone: () => 0.4 });
    }
    m.color("metal", "dark").push().move(0, -0.06, -0.42).turnX(-PI17 / 2).lathe([[0.03, -0.02], [0.034, 0.05], [0.018, 0.1], [0, 0.11]], 8, { tone: () => 0.3 }).pop();
    m.color("flowerA", "white").tube([[0, 0.12, 0.44], [0, 0.17, 0.48]], () => 5e-3, 4).face([[0, 0.17, 0.48], [0, 0.13, 0.475], [0, 0.142, 0.4]], 0.2).face([[0, 0.17, 0.48], [0, 0.142, 0.4], [0, 0.13, 0.475]], 0.2);
  },
  propeller(m) {
    m.color("metal", "glow").push().turnX(-PI17 / 2).lathe([[0.022, -0.02], [0.026, 0.02], [0, 0.055]], 8, { tone: () => 0.3 }).pop();
    for (let i = 0; i < 3; i++) {
      m.push().turnZ(i / 3 * TAU7);
      m.color("woodLight", "wood");
      for (const e of [1, -1]) {
        const p = [[-0.012, 0.01, 8e-3], [-0.03, 0.11, 0.016], [-0.02, 0.19, 0.012], [0.012, 0.2, -8e-3], [0.03, 0.1, -0.014], [0.012, 0.01, -8e-3]].map(([x, y, z]) => [x, y, z + e * 3e-3]);
        m.face(e > 0 ? p.slice().reverse() : p, 0.4);
      }
      m.pop();
    }
  },
  // A dragon comes in pieces that follow each other along one curve, so its body can wind.
  dragonbody(m, r, v) {
    const R = 0.2, scales = (t, w) => 0.08 + 0.72 * pow14(0.5 + 0.5 * sin19(t * TAU7 * 2 + Math.round(w / TAU7 * 24 + 240) % 2 * PI17), 1.6) * (0.55 + 0.45 * max22(0, sin19(w)));
    m.color("roof", "roofLight").tube(Array.from({ length: 9 }, (_, i) => [0, 0, lerp(-0.21, 0.21, i / 8)]), () => R, 24, { cap: false, flat: 1.06, tone: scales, more: { open: 0.95 } });
    m.color("flowerA", "white");
    web(m, grid(6, 6, (u, k) => {
      const w = lerp(-PI17 * 0.8, -PI17 * 0.2, k), q = R * (1.03 + 0.05 * abs19(sin19(u * PI17 * 3)));
      return [cos19(w) * q, sin19(w) * q * 1.06, lerp(0.21, -0.21, u)];
    }), (u, k) => {
      const w = lerp(-PI17 * 0.8, -PI17 * 0.2, k);
      return [cos19(w), sin19(w), 0.4 * cos19(u * PI17 * 6)];
    }, (u) => 0.3 + 0.4 * abs19(sin19(u * PI17 * 3)), () => ({ open: 0.7 }));
    for (let i = 0; i < 3; i++) for (const s of [0, 1, -1]) flame(m, [s * 0.045, R * 1, 0.13 - i * 0.13], [s * 0.28, 0.62 + 0.1 * r.bell(), -1], [1, 0, 0], r.range(0.2, 0.28) * (s ? 0.8 : 1), 0.085, { open: 1, thin: 0.5 }, 0, 1);
  },
  dragontail(m, r) {
    m.color("roof", "roofLight").tube(Array.from({ length: 11 }, (_, i) => [0, 0, lerp(0.21, -0.72, i / 10)]), (t) => lerp(0.2, 0.03, pow14(t, 0.85)), 14, { flat: 1.04, tone: (t, w) => 0.2 + 0.4 * pow14(max22(0, sin19(t * 26)), 2) + 0.15 * max22(0, sin19(w)), more: { open: 0.95 } });
    m.color("flowerA", "white");
    for (let i = 0; i < 6; i++) flame(m, [0, lerp(0.17, 0.05, i / 5), 0.05 - i * 0.13], [0, 0.55, -1], [1, 0, 0], 0.2, 0.075, { open: 1, thin: 0.5 });
    for (let i = 0; i < 13; i++) {
      const w = i * 2.4, k = 0.18 + 0.5 * (i * 0.618 % 1);
      flame(m, [0, 0, -0.66 - 0.01 * i], [cos19(w) * k, sin19(w) * k, -1], [-sin19(w), cos19(w), 0], r.range(0.4, 0.62), 0.13, { open: 1, thin: 0.55 }, 0, 1);
    }
  },
  dragonlegs(m) {
    for (const s of [1, -1]) {
      m.color("roof", "roofLight").tube([[s * 0.12, -0.04, 0.02], [s * 0.24, -0.13, 0.05], [s * 0.29, -0.24, -0.02], [s * 0.285, -0.33, -0.12]], (t) => along3([[0, 0.085], [0.35, 0.08], [0.7, 0.045], [1, 0.035]], t), 10, { tone: (t) => 0.25 + 0.4 * abs19(sin19(t * 15)) });
      m.color("flowerA", "white");
      for (let i = 0; i < 4; i++) {
        const w = i < 3 ? (i - 1) * 0.55 : PI17;
        m.tube([[s * 0.285, -0.33, -0.12], [s * 0.285 + sin19(w) * 0.05, -0.37, -0.12 + cos19(w) * 0.05], [s * 0.285 + sin19(w) * 0.09, -0.42, -0.12 + cos19(w) * 0.075]], (t) => lerp(0.019, 3e-3, t), 6, { tone: (t) => t });
      }
      flame(m, [s * 0.26, -0.18, 0], [s * 0.5, 0.35, -1], [0, 1, 0], 0.22, 0.09, { open: 1, thin: 0.5 });
    }
  },
  dragonhead(m, r) {
    const skull = [[0, 0.2], [0.2, 0.215], [0.36, 0.2], [0.5, 0.15], [0.66, 0.112], [0.84, 0.115], [0.94, 0.095], [1, 0.03]];
    m.color("roof", "roofLight").tube(Array.from({ length: 21 }, (_, i) => {
      const t = i / 20;
      return [0, 0.03 * sin19(t * PI17) + 0.025 * smooth(0.7, 0.95, t), lerp(-0.2, 0.62, t)];
    }), (t) => along3(skull, t), 18, { flat: 0.82, tone: (t, w) => clamp(0.2 + 0.35 * max22(0, sin19(w)) + 0.25 * pow14(max22(0, sin19(t * 24 + Math.floor(w / TAU7 * 12 + 60) % 2 * PI17)), 2) * smooth(0.6, 0.3, t)), more: { open: 0.95 } });
    m.color("flowerA", "white").tube(Array.from({ length: 12 }, (_, i) => {
      const t = i / 11;
      return [0, -0.115 - 0.055 * t + 0.03 * t * t, lerp(-0.12, 0.52, t)];
    }), (t) => along3([[0, 0.12], [0.4, 0.105], [0.75, 0.075], [0.93, 0.066], [1, 0.02]], t), 14, { flat: 0.52, tone: (t) => 0.2 + 0.35 * abs19(sin19(t * 12)), more: { open: 0.7 } });
    m.color("bloomDeep", "bloom").tube([[0, -0.068, 0.1], [0, -0.072, 0.35], [0, -0.075, 0.5]], (t) => lerp(0.07, 0.03, t), 8, { flat: 0.3, tone: () => 0.5 });
    m.color("white");
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
      const z = 0.24 + i * 0.066, x = s * (0.098 - i * 4e-3), long = i === 3 ? 0.066 : 0.036;
      m.tube([[x, -0.05, z], [x, -0.05 - long, z + 4e-3]], (t) => lerp(0.0125, 2e-3, t), 5);
    }
    for (const s of [1, -1]) {
      m.color("roof", "roofLight").push().move(s * 0.056, 0.105, 0.545).scale(0.036).lathe([[0, -1], [0.8, -0.6], [1, 0], [0.75, 0.65], [0, 0.95]], 10, { tone: () => 0.6 }).pop();
      m.color("dark").push().move(s * 0.07, 0.108, 0.574).scale(0.0145).lathe([[0, -1], [1, 0], [0, 1]], 7).pop();
      const eye2 = (c, x, y, z, k, tall, more = {}) => m.color(c).push().move(s * x, y, z).turnY(s * 0.42).turnZ(s * 0.24).scale(k, k * tall, k).lathe([[0, -1], [0.7, -0.72], [1, 0], [0.7, 0.72], [0, 1]], 14, { more }).pop();
      eye2("dark", 0.129, 0.096, 0.218, 0.052, 0.62);
      eye2("glow", 0.142, 0.097, 0.226, 0.043, 0.56, { glow: 0.8 });
      m.color("dark").push().move(s * 0.1815, 0.098, 0.243).scale(55e-4, 0.019, 85e-4).lathe([[0, -1], [0.8, -0.5], [1, 0], [0.8, 0.5], [0, 1]], 8).pop();
      m.color("roofLight", "roof").tube([[s * 0.06, 0.142, 0.31], [s * 0.132, 0.142, 0.25], [s * 0.18, 0.158, 0.15], [s * 0.205, 0.185, 0.04]], (t) => 0.034 * sin19(PI17 * clamp(t * 0.8 + 0.18)), 8, { tone: () => 0.35 });
      m.color("flowerA", "white").tube([[s * 0.085, 0.17, 0.02], [s * 0.15, 0.34, -0.1], [s * 0.2, 0.46, -0.27], [s * 0.19, 0.58, -0.44]], (t) => lerp(0.034, 7e-3, t), 8, { tone: (t) => 0.15 + 0.75 * t }).tube([[s * 0.165, 0.375, -0.14], [s * 0.235, 0.47, -0.11], [s * 0.265, 0.57, -0.13]], (t) => lerp(0.022, 5e-3, t), 6, { tone: (t) => 0.4 + 0.5 * t }).tube([[s * 0.198, 0.46, -0.27], [s * 0.27, 0.52, -0.3], [s * 0.31, 0.6, -0.36]], (t) => lerp(0.018, 4e-3, t), 6, { tone: (t) => 0.5 + 0.4 * t });
      m.color("roof", "bloomLight").leaf(s * 0.17, 0.13, 0, unit3([s * 0.9, 0.35, -0.75]), unit3([0.2, 1, 0.3]), 0.24, 0.12, { fold: 0.2, t0: 0.1, t1: 0.8, more: { open: 1 } });
      const line3 = Array.from({ length: 16 }, (_, i) => {
        const u = i / 15;
        return [s * (0.085 + 0.42 * pow14(u, 0.75)), 0.03 - 0.1 * sin19(u * PI17 * 1.1) + 0.16 * u * u, 0.52 - 0.12 * u - 0.85 * u * u];
      });
      m.color("flowerA", "white").tube(line3, (u) => lerp(0.013, 25e-4, u), 6, { tone: (u) => u, more: { open: 1 } });
      for (let i = 0; i < 3; i++) flame(m, [s * 0.06, -0.15 - 0.012 * i, 0.34 - i * 0.12], [s * 0.22, -0.55, -1], [0, 1, 0.2], 0.24, 0.07, { open: 0.9, thin: 0.5 });
    }
    m.color("flowerA", "white");
    for (let i = 0; i < 34; i++) {
      const row = i % 3, w = i * 2.39996, c = cos19(w), s = sin19(w);
      if (s < -0.75) continue;
      flame(m, [c * 0.165, 0.01 + s * 0.155, -0.02 - row * 0.09], [c * (0.95 - row * 0.2), s * (0.95 - row * 0.2) + 0.08, -1], [-s, c, 0], r.range(0.34, 0.5), 0.125, { open: 0.95, thin: 0.5 }, 0, 1);
    }
  }
};

// src/core/flesh.js
var { hypot: hypot21, min: min23, max: max23, floor: floor11, abs: abs20 } = Math;
var limb2 = (a, b, ra, rb, melt = 0.03, more = {}) => ({ a, b, ra, rb, melt, wide: 1, ...more });
var reach = (o, x, y, z) => {
  const w = o.wide, ax = o.a[0], X = (x - ax) / w, bx = (o.b[0] - ax) / w, by = o.b[1] - o.a[1], bz = o.b[2] - o.a[2], Y = y - o.a[1], Z = z - o.a[2];
  const l = bx * bx + by * by + bz * bz, t = l ? max23(0, min23(1, (X * bx + Y * by + Z * bz) / l)) : 0;
  return (hypot21(X - bx * t, Y - by * t, Z - bz * t) - (o.ra + (o.rb - o.ra) * t)) * (w < 1 ? 0.5 + 0.5 * w : 1);
};
var melted = (a, b, k) => {
  const h = k > 0 ? max23(k - abs20(a - b), 0) / k : 0;
  return min23(a, b) - h * h * k * 0.25;
};
var unit4 = (v) => {
  const l = hypot21(...v) || 1;
  return v.map((c) => c / l);
};
flesh.field = (forms2) => {
  const field = (x, y, z) => {
    let d = 9;
    for (const o of forms2) d = d > 8 ? reach(o, x, y, z) : melted(d, reach(o, x, y, z), o.melt);
    return d;
  }, e = 12e-4;
  return { field, normal: (p) => unit4([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]) };
};
function flesh(m, forms2, { cell = 0.017, skins, more = () => ({}) }) {
  const low = [9, 9, 9], high = [-9, -9, -9];
  for (const o of forms2) for (const [p, r] of [[o.a, o.ra], [o.b, o.rb]]) for (let k = 0; k < 3; k++) {
    low[k] = min23(low[k], p[k] - r - cell * 1.6);
    high[k] = max23(high[k], p[k] + r + cell * 1.6);
  }
  const box = max23(cell * 4, 0.04), near3 = low.map((v, k) => Math.ceil((high[k] - v) / box) + 1), rough = box * 0.95, most = max23(...forms2.map((o) => o.melt)), lists = /* @__PURE__ */ new Map();
  const around2 = (x, y, z) => {
    const i = max23(0, min23(near3[0] - 1, floor11((x - low[0]) / box))), j = max23(0, min23(near3[1] - 1, floor11((y - low[1]) / box))), k = max23(0, min23(near3[2] - 1, floor11((z - low[2]) / box))), key = (k * near3[1] + j) * near3[0] + i;
    let o = lists.get(key);
    if (!o) {
      const c = [low[0] + (i + 0.5) * box, low[1] + (j + 0.5) * box, low[2] + (k + 0.5) * box], d = forms2.map((f) => reach(f, ...c)), best = min23(...d);
      o = { best, list: forms2.filter((f, e) => d[e] < best + rough * 2.2 + most) };
      lists.set(key, o);
    }
    return o;
  };
  const field = (x, y, z) => {
    let d = 9;
    for (const o of around2(x, y, z).list) d = d > 8 ? reach(o, x, y, z) : melted(d, reach(o, x, y, z), o.melt);
    return d;
  };
  const n = low.map((v, k) => Math.ceil((high[k] - v) / cell) + 1), [nx, ny, nz] = n, at2 = (i, j, k) => (k * ny + j) * nx + i, F = new Float32Array(nx * ny * nz), ids2 = new Int32Array(nx * ny * nz).fill(-1), points = [], normals = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = low[0] + i * cell, y = low[1] + j * cell, z = low[2] + k * cell, { best } = around2(x, y, z);
    F[at2(i, j, k)] = best > rough * 1.2 + most ? best : field(x, y, z);
  }
  const slope2 = (p) => {
    const e = 12e-4;
    return [field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)].map((v) => v / (2 * e));
  };
  const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q2) => F[at2(i + (q2 & 1), j + (q2 >> 1 & 1), k + (q2 >> 2))]), inside = c.reduce((s, v) => s + (v < 0 ? 1 : 0), 0);
    if (!inside || inside === 8) continue;
    let sum = 0;
    const p = [0, 0, 0];
    for (const [a, b] of edges) if (c[a] < 0 !== c[b] < 0) {
      const t = c[a] / (c[a] - c[b]);
      p[0] += i + (a & 1) + ((b & 1) - (a & 1)) * t;
      p[1] += j + (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t;
      p[2] += k + (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      sum++;
    }
    const q = p.map((v, e) => low[e] + v / sum * cell);
    let g = null;
    for (let s = 0; s < 3; s++) {
      g = slope2(q);
      const f = field(...q), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1;
      for (let e = 0; e < 3; e++) q[e] -= g[e] * f / l;
    }
    ids2[at2(i, j, k)] = points.length;
    points.push(q);
    normals.push(unit4(g));
  }
  const quads = [], put = (a, b, c, d, flip) => {
    if (min23(a, b, c, d) < 0) return;
    quads.push(flip ? [d, c, b, a] : [a, b, c, d]);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[at2(i, j, k)] < 0;
    if (f !== F[at2(i + 1, j, k)] < 0) put(ids2[at2(i, j - 1, k - 1)], ids2[at2(i, j, k - 1)], ids2[at2(i, j, k)], ids2[at2(i, j - 1, k)], !f);
    if (f !== F[at2(i, j + 1, k)] < 0) put(ids2[at2(i - 1, j, k - 1)], ids2[at2(i - 1, j, k)], ids2[at2(i, j, k)], ids2[at2(i, j, k - 1)], !f);
    if (f !== F[at2(i, j, k + 1)] < 0) put(ids2[at2(i - 1, j - 1, k)], ids2[at2(i, j - 1, k)], ids2[at2(i, j, k)], ids2[at2(i - 1, j, k)], !f);
  }
  const legs = forms2.some((o) => o.leg !== void 0), none = { leg: null, k: 0 }, share = (p) => {
    if (!legs) return none;
    let body = 9, best = 9, leg = null;
    for (const o of forms2) {
      const d = reach(o, ...p);
      if (o.leg === void 0) body = min23(body, d);
      else if (d < best) {
        best = d;
        leg = o.leg;
      }
    }
    return { leg, k: leg === null ? 0 : max23(0, min23(1, 0.5 + (body - best) / 0.05)) };
  };
  const tones = skins.map(([, tone], s) => points.map((p, i) => s === skins.length - 1 && !tone ? 0 : max23(0, min23(1, tone(p, normals[i]))))), feel = points.map((p, i) => more(p, normals[i], share(p))), known = /* @__PURE__ */ new Map();
  const corner = (s, i) => {
    const k = s * 1e6 + i;
    let id = known.get(k);
    if (id === void 0) {
      m.color(...skins[s][0]);
      id = m.dot(...points[i], ...normals[i], tones[s][i], feel[i]);
      known.set(k, id);
    }
    return id;
  };
  for (const [a, b, c, d] of quads) {
    const far3 = (p, q) => hypot21(points[p][0] - points[q][0], points[p][1] - points[q][1], points[p][2] - points[q][2]);
    for (const t of far3(a, c) < far3(b, d) ? [[a, b, c], [a, c, d]] : [[b, c, d], [b, d, a]]) {
      let s = 0;
      while (s < skins.length - 1 && !t.some((i) => tones[s][i] > 4e-3)) s++;
      m.tri(...t.map((i) => corner(s, i)));
    }
  }
  return { field, normal: (p) => unit4(slope2(p)) };
}

// src/core/creatures-wild.js
var { sin: sin20, cos: cos20, PI: PI18, pow: pow15, abs: abs21, sqrt: sqrt16, hypot: hypot22, max: max24, min: min24, round: round8 } = Math;
var TAU8 = PI18 * 2;
var along4 = (keys, t) => {
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i], k = clamp((t - a) / (b - a));
    return x + (y - x) * k * k * (3 - 2 * k);
  }
  return keys[keys.length - 1][1];
};
var unit5 = (v) => {
  const l = hypot22(...v) || 1;
  return v.map((c) => c / l);
};
var cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var soft = (p, n = 4) => {
  const out = [], at2 = (i) => p[max24(0, min24(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at2(i - 1), at2(i), at2(i + 1), at2(i + 2)];
    out.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)));
  }
  out.push(p[p.length - 1].slice());
  return out;
};
var grid2 = (n, k, f) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: k + 1 }, (_2, j) => f(i / n, j / k)));
function web2(m, rows, tone, more, flip = false) {
  const n = rows.length - 1, k = rows[0].length - 1, at2 = (i, j) => rows[max24(0, min24(n, i))][max24(0, min24(k, j))], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const ids2 = rows.map((row, i) => row.map((p, j) => {
    const N = unit5(cross3(minus(at2(i + 1, j), at2(i - 1, j)), minus(at2(i, j + 1), at2(i, j - 1)))), s = flip ? -1 : 1;
    return m.dot(...p, N[0] * s, N[1] * s, N[2] * s, clamp(tone(i / n, j / k)), more(i / n, j / k));
  }));
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) flip ? m.quad(ids2[i][j + 1], ids2[i + 1][j + 1], ids2[i + 1][j], ids2[i][j]) : m.quad(ids2[i][j], ids2[i + 1][j], ids2[i + 1][j + 1], ids2[i][j + 1]);
}
var bead3 = [[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]];
var eye = (m, x, y, z, k) => {
  for (const s of [1, -1]) {
    m.color("dark").push().move(s * x, y, z).scale(k).lathe(bead3, 8).pop();
    m.color("white").push().move(s * (x + k * 0.72), y + k * 0.42, z + k * 0.34).scale(k * 0.27).lathe([[0, -1], [1, 0], [0, 1]], 5).pop();
  }
};
var gaze = (m, skin4, from, k) => {
  for (const s of [1, -1]) {
    let p = [s * from[0], from[1], from[2]];
    for (let i = 0; i < 8; i++) {
      const n4 = skin4.normal(p), d = skin4.field(...p);
      p = p.map((v, e) => v - n4[e] * d);
    }
    const n = skin4.normal(p), at2 = p.map((v, e) => v - n[e] * k * 0.52), up = unit5([0, 1, 0].map((v, e) => v - n[e] * n[1])), side = cross3(up, n), put = (w, h, out) => at2.map((v, e) => v + side[e] * w + up[e] * h + n[e] * out);
    const cap2 = (size, open, lift) => {
      const mid = m.dot(...put(0, 0, size + lift), ...n, 0, { open }), rows = [];
      for (let i = 1; i <= 4; i++) {
        const u = i / 4 * 1.35, row = [];
        for (let j = 0; j < 12; j++) {
          const w = j / 12 * TAU8, o = [cos20(w) * sin20(u), sin20(w) * sin20(u), cos20(u)];
          row.push(m.dot(...put(o[0] * size, o[1] * size, o[2] * size + lift), ...unit5(side.map((v, e) => v * o[0] + up[e] * o[1] + n[e] * o[2])), 0, { open }));
        }
        rows.push(row);
      }
      for (let j = 0; j < 12; j++) {
        const e = (j + 1) % 12;
        m.tri(mid, rows[0][j], rows[0][e]);
        for (let i = 0; i < 3; i++) m.quad(rows[i][j], rows[i + 1][j], rows[i + 1][e], rows[i][e]);
      }
    };
    m.color("white", "sand");
    cap2(k * 1.2, 0.9, -k * 0.3);
    m.color("dark");
    cap2(k, 1, 0);
    m.color("white");
    m.push().move(...put(-s * k * 0.1 + k * 0.3, k * 0.42, k * 0.86)).scale(k * 0.2).lathe([[0, -1], [1, 0], [0, 1]], 6).pop();
  }
};
var ear = (m, root, dir, front, long, wide2, outer, inner, { cup: cup2 = 0.5, bend = 0.12, open = 1 } = {}) => {
  const y = unit5(dir), x = unit5(cross3(y, front)), z = cross3(x, y), half = (u) => wide2 * 0.5 * pow15(sin20(PI18 * pow15(0.09 + 0.91 * u, 0.74)), 0.85) + 6e-4, at2 = (u, w, back) => {
    const h = half(u), c = w * h, d = -cup2 * h * (1 - w * w) - bend * long * u * u - back * 22e-4 * (1 - 0.7 * u) * (1 - 0.8 * w * w);
    return [0, 1, 2].map((e) => root[e] + y[e] * u * long + x[e] * c + z[e] * d);
  };
  const rows = (back) => grid2(9, 8, (u, w) => at2(u, w * 2 - 1, back));
  m.color(...inner);
  web2(m, rows(0), (u, w) => clamp(0.15 + 0.75 * pow15(abs21(w * 2 - 1), 1.6) - 0.4 * smooth(0.35, 0, u)), (u) => ({ open: open * (0.55 + 0.45 * smooth(0, 0.4, u)), thin: 0.35 }), true);
  m.color(...outer);
  web2(m, rows(1), (u) => 0.5 * smooth(0.7, 1, u), () => ({ open, thin: 0.35 }));
};
var furOn = (forms2, p) => {
  const f = flesh.field(forms2);
  for (let i = 0; i < 10; i++) {
    const n4 = f.normal(p), d = f.field(...p);
    p = p.map((v, e) => v - n4[e] * d);
  }
  const n = f.normal(p);
  return { p: p.map((v, e) => v + n[e] * 12e-4), n };
};
var dab = (m, n) => {
  const x = unit5(cross3(n, abs21(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), y = cross3(n, x), mid = m.dot(0, 0, 0, ...n, 0.1, { open: 0.95 }), ids2 = Array.from({ length: 7 }, (_, i) => {
    const a = i / 7 * TAU8;
    return m.dot(...[0, 1, 2].map((e) => x[e] * cos20(a) + y[e] * sin20(a)), ...n, 0.3, { open: 0.95 });
  });
  for (let i = 0; i < 7; i++) m.tri(mid, ids2[i], ids2[(i + 1) % 7]);
};
var wildCreatures = {
  // A fleece of soft locks on thin legs. 0 white, 1 brown, 2 a lamb.
  sheep(m, r, v, rich) {
    const lamb = v === 2, [coat, dim] = v === 1 ? ["woodLight", "trunk"] : ["white", "sand"], face = v === 1 ? ["trunk", "trunkLight"] : ["sand", "trunkLight"];
    const core = [limb2([0, 0.292, -0.112], [0, 0.3, 0.085], 0.121, 0.112, 0), limb2([0, 0.31, 0.09], [0, 0.345, 0.15], 0.088, 0.062, 0.05)], hull = flesh.field(core), locks = [], many2 = lamb ? 96 : 150;
    for (let i = 0; i < many2; i++) {
      const y = 1 - 2 * (i + 0.5) / many2, q = sqrt16(1 - y * y), a = i * 2.39996 + v;
      let p = [cos20(a) * q * 0.2, 0.3 + y * 0.2, sin20(a) * q * 0.32 - 0.01];
      for (let k = 0; k < 6; k++) {
        const n4 = hull.normal(p), d = hull.field(...p);
        p = p.map((c, e) => c - n4[e] * d);
      }
      if (p[2] > 0.165) continue;
      const n = hull.normal(p), size = (lamb ? 0.0305 : 0.0285) * r.range(0.8, 1.2);
      locks.push(limb2(p, p.map((c, e) => c + n[e] * 0.012 + (e === 1 ? -0.012 : e === 2 ? -8e-3 : 0)), size, size * 0.8, 0.014));
    }
    m.plain = "down";
    flesh(m, [...core, ...locks], { cell: 0.0155 / rich, skins: [[[coat, dim], (p, n) => clamp(0.88 * smooth(0.026, 6e-3, hull.field(...p)) + 0.3 * smooth(-0.2, -0.95, n[1]))]], more: (p, n) => ({ open: (0.6 + 0.38 * smooth(-0.7, 0.5, n[1])) * lerp(0.72, 1, smooth(4e-3, 0.024, hull.field(...p))), thin: 0.2 }) });
    for (const [x, z, ph] of [[1, -1, 0], [1, 1, 0.25], [-1, -1, 0.5], [-1, 1, 0.75]]) {
      const X = x * 0.062, Z = z * 0.112 - 6e-3, back = z < 0, line3 = soft(back ? [[X, 0.235, Z + 0.012], [X * 1.06, 0.165, Z - 4e-3], [X * 1.05, 0.112, Z - 0.02], [X * 1.03, 0.06, Z - 0.01], [X * 1.03, 0.022, Z - 2e-3]] : [[X, 0.235, Z], [X * 1.06, 0.165, Z], [X * 1.05, 0.112, Z + 4e-3], [X * 1.03, 0.06, Z], [X * 1.03, 0.022, Z + 4e-3]], 3), L = line3.length - 1, top = 0.225;
      const life = (y) => ({ sway: clamp((top - y) / top), phase: ph, open: 0.45 + 0.4 * clamp(y / 0.2) });
      m.color(...face).tube(line3, (t) => along4([[0, 0.034], [0.26, 0.025], [0.5, 0.0185], [0.76, 0.0142], [1, 0.0172]], t), 9, { tone: (t) => 0.12 + 0.2 * smooth(0.5, 1, t), more: (t) => {
        const i = min24(L - 1, Math.floor(t * L));
        return life(lerp(line3[i][1], line3[i + 1][1], t * L - i));
      } });
      m.color("dark", "trunk");
      const foot = line3[L];
      for (const e of [1, -1]) m.tube([[foot[0] + e * 55e-4, 0.028, foot[2]], [foot[0] + e * 78e-4, 0.012, foot[2] + 6e-3], [foot[0] + e * 82e-4, 0, foot[2] + 0.01]], (t) => lerp(0.0118, 0.0135, t), 7, { tone: (t) => 0.4 - 0.3 * t, more: life(4e-3) });
    }
    m.color(coat, dim);
    m.plain = "down";
    flesh(m, [limb2([0, 0.305, -0.232], [0, 0.262, -0.252], 0.026, 0.03, 0), limb2([0, 0.262, -0.252], [0, 0.222, -0.25], 0.028, 0.02, 0.016)], { cell: 0.0165 / rich, skins: [[[coat, dim], (p, n) => 0.25 + 0.5 * smooth(0.27, 0.21, p[1])]], more: () => ({ open: 0.75 }) });
    m.plain = true;
    if (lamb) m.color("flowerA", "roof").push().move(0, 0.366, 0.158).turnX(0.75).lathe([[0.062, -6e-3], [0.068, 0], [0.062, 6e-3]], 18).pop();
    m.plain = false;
  },
  // Turns around the base of the neck.
  sheephead(m, r, v, rich) {
    const [coat, dim] = v === 1 ? ["woodLight", "trunk"] : ["white", "sand"], face = v === 1 ? ["trunk", "trunkLight"] : ["sand", "white"], shade = v === 1 ? "dark" : "trunkLight", short2 = v === 2 ? 0.86 : 1, Z = (z) => z * short2;
    m.plain = "down";
    const forms2 = [limb2([0, 2e-3, -0.02], [0, 0.046, 0.026], 0.05, 0.05, 0), limb2([0, 0.056, 0.03], [0, 0.05, Z(0.058)], 0.047, 0.043, 0.03, { wide: 0.94 }), limb2([0, 0.05, Z(0.066)], [0, 0.016, Z(0.128)], 0.036, 0.026, 0.03, { wide: 0.86 }), limb2([0, 8e-3, Z(0.122)], [0, 3e-3, Z(0.142)], 0.0265, 0.021, 0.018), limb2([0, 0.022, Z(0.05)], [0, -6e-3, Z(0.118)], 0.032, 0.0185, 0.025)];
    for (const s of [1, -1]) forms2.push(limb2([s * 0.028, 0.076, Z(0.056)], [s * 0.028, 0.068, Z(0.074)], 0.0155, 0.011, 0.016), limb2([s * 0.024, 0.03, Z(0.056)], [s * 0.017, 0.014, Z(0.094)], 0.024, 0.014, 0.02), limb2([s * 0.036, 0.068, 0.018], [s * 0.05, 0.066, 0.014], 0.0135, 0.0115, 0.014));
    const skin4 = flesh(m, forms2, { cell: 94e-4 / rich, skins: [[[face[0], face[1]], (p, n) => clamp(0.8 * smooth(Z(0.112), Z(0.132), p[2]) + 0.5 * smooth(-0.3, -0.9, n[1]))], [[face[0], shade], (p, n) => 0.5 * smooth(0.35, 0.95, n[1]) * smooth(0.022, 8e-3, abs21(p[0])) * smooth(Z(0.12), Z(0.08), p[2])]], more: () => ({ open: 0.95 }) });
    const cap2 = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, q = 1.2 * sqrt16((i + 0.5) / 26), d = furOn(forms2, [cos20(a) * sin20(q) * 0.056, 0.05 + cos20(q) * 0.056, 6e-3 + sin20(a) * sin20(q) * 0.05]), size = 0.0155 + 4e-3 * r();
      cap2.push(limb2(d.p, d.p.map((c, e) => c + d.n[e] * 6e-3), size, size * 0.85, 6e-3));
    }
    flesh(m, cap2, { cell: 98e-4 / rich, skins: [[[coat, dim], (p, n) => clamp(0.75 * smooth(0.012, 2e-3, skin4.field(...p)))]], more: (p) => ({ open: lerp(0.7, 0.98, smooth(2e-3, 0.014, skin4.field(...p))), thin: 0.2 }) });
    for (const s of [1, -1]) {
      ear(m, [s * 0.05, 0.066, 0.014], [s, -0.16, -0.12], unit5([s * 0.1, -0.15, 1]), v === 2 ? 0.078 : 0.086, 0.04, [face[0], shade], ["bloomLight", face[1]], { cup: 0.5, bend: 0.16 });
      m.plain = true;
      if (v !== 2) {
        const curl = Array.from({ length: 30 }, (_, i) => {
          const u = i / 29, a = 1.9 + u * 5.2, q = lerp(0.049, 0.017, u);
          return [s * (0.046 + 0.052 * u), 0.058 + sin20(a) * q, 2e-3 - cos20(a) * q];
        });
        m.color("trunkLight", "stoneLight").tube(curl, (t) => lerp(0.0185, 28e-4, pow15(t, 1.15)) * (1 + 0.07 * sin20(t * 62)), 11, { tone: (t) => 0.18 + 0.62 * smooth(-0.2, 0.9, sin20(t * 62)) });
      }
      m.color("dark", "bloomDeep").leaf(s * 55e-4, 6e-3, Z(0.161), unit5([s, 0.62, -0.2]), [0, 0, 1], 0.0165, 58e-4, { shine: [0, 0.2, 1], droop: 0, t0: 0.1, t1: 0.1 });
      m.plain = "down";
    }
    m.plain = true;
    m.color("dark", "bloomDeep").tube(soft([[-0.019, -8e-3, Z(0.138)], [-7e-3, -62e-4, Z(0.1575)], [0, -45e-4, Z(0.1615)], [7e-3, -62e-4, Z(0.1575)], [0.019, -8e-3, Z(0.138)]], 3), () => 13e-4, 4, { cap: false, tone: () => 0.2 });
    gaze(m, skin4, [0.07, 0.06, Z(0.071)], v === 2 ? 0.0104 : 96e-4);
    m.plain = false;
  },
  // A slender body on long legs. 0 stag, 1 doe, 2 fawn. Body, shoulders and haunches are one piece; the shins are tubes.
  deer(m, r, v, rich) {
    m.plain = "fur";
    const young = v === 2, full = young ? 0.93 : v === 0 ? 1.05 : 1, forms2 = [
      limb2([0, 0.468, 0.105], [0, 0.484, 0], 0.1 * full, 0.094 * full, 0, { wide: 0.84 }),
      limb2([0, 0.484, 0], [0, 0.5, -0.13], 0.09 * full, 0.084 * full, 0.05, { wide: 0.9 }),
      limb2([0, 0.5, -0.12], [0, 0.486, -0.198], 0.087, 0.062, 0.05, { wide: 0.94 }),
      limb2([0, 0.536, 0.088], [0, 0.53, -0.03], 0.042, 0.034, 0.05),
      limb2([0, 0.492, 0.12], [0, 0.545, 0.178], 0.078 * full, 0.056, 0.06, { wide: 0.86 })
    ];
    for (const s of [1, -1]) {
      const front = s > 0 ? 0.25 : 0.75, back = s > 0 ? 0 : 0.5;
      forms2.push(limb2([s * 0.047, 0.502, 0.108], [s * 0.058, 0.395, 0.128], 0.056, 0.037, 0.05, { leg: front }), limb2([s * 0.058, 0.395, 0.128], [s * 0.056, 0.262, 0.138], 0.035, 0.0185, 0.03, { leg: front }));
      forms2.push(limb2([s * 0.044, 0.498, -0.148], [s * 0.061, 0.392, -0.13], 0.078, 0.052, 0.05, { leg: back }), limb2([s * 0.061, 0.392, -0.13], [s * 0.059, 0.272, -0.193], 0.05, 0.0205, 0.035, { leg: back }));
    }
    const top = 0.46, life = (y, leg) => ({ sway: clamp((top - y) / top), phase: leg, open: 0.55 + 0.42 * clamp(y / 0.5) }), pale = (p, n) => clamp(0.95 * smooth(-0.15, -0.72, n[1]) * smooth(0.3, 0.36, p[1]) + 0.95 * smooth(0.075, 0.03, hypot22(p[0], (p[1] - 0.485) * 0.8, p[2] + 0.262)) + 0.7 * smooth(0.02, 0, abs21(p[0])) * smooth(0.3, 0.8, -n[1]));
    flesh(m, forms2, { cell: 0.0165 / rich, skins: [[["woodLight", "white"], pale], [["woodLight", "trunk"], (p, n) => 0.42 * smooth(0.55, 0.98, n[1]) * smooth(0.5, 0.56, p[1]) * smooth(-0.27, -0.2, p[2])]], more: (p, n, o) => ({ ...life(p[1], o.leg || 0), sway: clamp((top - p[1]) / top) * o.k, open: 0.55 + 0.42 * clamp(p[1] / 0.5) - 0.12 * smooth(0.1, -0.9, n[1]) }) });
    if (young) {
      m.color("white", "sand");
      for (const s of [1, -1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 8 - row; i++) {
        const z = -0.205 + (i + 0.5 * (row % 2) + (r() - 0.5) * 0.5) * 0.04, w = 0.3 + row * 0.3 + (r() - 0.5) * 0.16, d = furOn(forms2, [s * sin20(w) * 0.15, 0.49 + cos20(w) * 0.15, z]);
        m.push().move(...d.p).scale(52e-4 + 36e-4 * r());
        dab(m, d.n);
        m.pop();
      }
    }
    for (const s of [1, -1]) {
      const tone = (t) => 0.03 + 0.3 * smooth(0.55, 1, t);
      for (const [line3, wide2, ph, hoof] of [
        [[[s * 0.0565, 0.3, 0.135], [s * 0.056, 0.262, 0.138], [s * 0.0555, 0.236, 0.141], [s * 0.055, 0.2, 0.137], [s * 0.0545, 0.12, 0.133], [s * 0.054, 0.052, 0.131], [s * 0.054, 0.026, 0.139]], [[0, 0.014], [0.17, 0.0195], [0.3, 0.0205], [0.45, 0.0145], [0.7, 0.012], [0.88, 0.0152], [1, 0.0145]], s > 0 ? 0.25 : 0.75, 0.143],
        [[[s * 0.0595, 0.315, -0.17], [s * 0.059, 0.272, -0.193], [s * 0.058, 0.246, -0.208], [s * 0.057, 0.215, -0.205], [s * 0.056, 0.13, -0.19], [s * 0.055, 0.055, -0.18], [s * 0.055, 0.026, -0.17]], [[0, 0.016], [0.16, 0.0215], [0.29, 0.0215], [0.45, 0.0155], [0.7, 0.0125], [0.88, 0.0155], [1, 0.0148]], s > 0 ? 0 : 0.5, -0.166]
      ]) {
        m.color("woodLight", "white");
        const path = soft(line3, 3), L = path.length - 1;
        m.tube(path, (t) => along4(wide2, t), 10, { tone, more: (t) => {
          const i = min24(L - 1, Math.floor(t * L)), y = lerp(path[i][1], path[i + 1][1], t * L - i);
          return life(y, ph);
        } });
        m.color("dark", "trunk");
        const f = { more: { sway: 0.97, phase: ph, open: 0.5 }, tone: (t) => 0.5 - 0.4 * t };
        for (const e of [1, -1]) m.tube(soft([[line3[6][0] + e * 5e-3, 0.034, hoof - 6e-3], [line3[6][0] + e * 68e-4, 0.014, hoof + 4e-3], [line3[6][0] + e * 72e-4, 0, hoof + 0.011]], 2), (t) => lerp(0.0112, 0.0128, t), 7, f);
      }
    }
    m.color("woodLight", "white").leaf(0, 0.512, -0.244, unit5([0, -0.72, -0.62]), [1, 0, 0], young ? 0.075 : 0.1, 0.052, { droop: 0.22, fold: 0.2, shine: [0, 0.6, -1], t0: 0.1, t1: 0.9, more: { open: 0.95, thin: 0.2 } });
    m.plain = false;
  },
  // From the shoulders to behind the ears, pointing along +Z. The skull sits at its end.
  deerneck(m, r, v, rich) {
    m.plain = "fur";
    const stout = v === 0 ? 1.12 : v === 2 ? 0.92 : 1;
    flesh(m, [limb2([0, -0.012, -0.03], [0, 0, 0.06], 0.066 * stout, 0.058 * stout, 0, { wide: 0.84 }), limb2([0, 0, 0.06], [0, 8e-3, 0.19], 0.057 * stout, 0.041 * stout, 0.03, { wide: 0.86 }), limb2([0, 8e-3, 0.19], [0, 0, 0.286], 0.041 * stout, 0.034, 0.03, { wide: 0.9 })], { cell: 0.0155 / rich, skins: [[["woodLight", "white"], (p, n) => 0.92 * smooth(-0.35, -0.8, n[1]) * smooth(0, 0.1, p[2])], [["woodLight", "trunk"], (p, n) => 0.4 * smooth(0.6, 0.98, n[1])]], more: () => ({ open: 0.92 }) });
    if (v === 0) {
      m.color("woodLight", "trunk");
      for (let i = 0; i < 22; i++) {
        const u = 0.06 + i / 22 * 0.52, a = -PI18 / 2 + (i * 0.618 % 1 - 0.5) * 2, q = along4([[0, 0.07], [0.5, 0.058], [1, 0.042]], u) * stout;
        m.leaf(cos20(a) * q * 0.8, sin20(a) * q * 0.96, lerp(-0.03, 0.286, u), unit5([cos20(a) * 0.35, sin20(a) * 0.5, -1]), unit5(cross3([0, 0, 1], [cos20(a), sin20(a), 0])), 0.085, 0.034, { droop: 0.1, fold: 0.2, shine: [cos20(a), sin20(a), 0], t0: 0.12, t1: 0.62, more: { open: 0.85 } });
      }
    }
    m.plain = false;
  },
  // Turns around the place where it meets the neck.
  deerhead(m, r, v, rich) {
    m.plain = "fur";
    const long = v === 2 ? 0.86 : 1, Z = (z) => z * long;
    const face = [limb2([0, 6e-3, -0.012], [0, 0.013, Z(0.036)], 0.0405, 0.041, 0), limb2([0, 6e-3, Z(0.05)], [0, -8e-3, Z(0.13)], 0.03, 0.0195, 0.03, { wide: 0.92 }), limb2([0, -0.0105, Z(0.125)], [0, -0.0135, Z(0.152)], 0.0205, 0.0165, 0.018), limb2([0, -0.018, Z(0.02)], [0, -0.023, Z(0.105)], 0.025, 0.0125, 0.025), limb2([0, 0.028, -8e-3], [0, 0.034, 4e-3], 0.026, 0.022, 0.02)];
    for (const s of [1, -1]) face.push(limb2([s * 0.026, 0.028, Z(0.05)], [s * 0.0225, 0.022, Z(0.066)], 0.0145, 0.011, 0.014), limb2([s * 0.021, -4e-3, Z(0.03)], [s * 0.013, -8e-3, Z(0.08)], 0.024, 0.0125, 0.02), limb2([s * 0.028, 0.034, -0.012], [s * 0.039, 0.043, -0.018], 0.0125, 0.011, 0.014));
    const skin4 = flesh(m, face, { cell: 88e-4 / rich, skins: [[["woodLight", "white"], (p, n) => clamp(0.9 * smooth(-0.3, -0.75, n[1]) + 0.85 * smooth(Z(0.128), Z(0.138), p[2]) * smooth(Z(0.158), Z(0.15), p[2]))], [["woodLight", "trunk"], (p, n) => 0.5 * smooth(0.55, 0.95, n[1]) * smooth(Z(0.13), Z(0.06), p[2]) * smooth(0.02, 8e-3, abs21(p[0]))]], more: () => ({ open: 0.95 }) });
    m.plain = true;
    m.color("dark", "trunk").push().move(0, -65e-4, Z(0.1625)).scale(0.0128, 88e-4, 72e-4).lathe(bead3, 12, { tone: (y) => 0.1 + 0.25 * smooth(0, 1, y) }).pop();
    m.color("dark", "trunk").tube(soft([[-0.0125, -0.0215, Z(0.146)], [0, -0.0208, Z(0.1625)], [0.0125, -0.0215, Z(0.146)]], 3), () => 11e-4, 4, { cap: false });
    m.plain = "fur";
    for (const s of [1, -1]) {
      ear(m, [s * 0.034, 0.039, -0.016], [s, 0.52, -0.22], unit5([s * 0.25, 0.2, 1]), 0.108, 0.056, ["woodLight", "trunk"], ["sand", "white"]);
      if (v !== 0) continue;
      m.plain = true;
      m.color("sand", "trunkLight");
      const beam = [[s * 0.018, 0.045, -6e-3], [s * 0.05, 0.098, -0.034], [s * 0.112, 0.15, -0.062], [s * 0.162, 0.216, -0.05], [s * 0.176, 0.284, -0.012], [s * 0.152, 0.342, 0.032]], bark = (t) => 0.65 - 0.6 * t;
      m.tube(soft(beam, 3), (t) => lerp(0.0125, 35e-4, t), 8, { tone: bark });
      for (const [p, dir, L] of [[[s * 0.026, 0.06, -0.012], [s * 0.18, 0.55, 1], 0.085], [[s * 0.084, 0.128, -0.05], [s * 0.05, 0.75, 1], 0.09], [[s * 0.15, 0.196, -0.056], [s * 0.12, 1, 0.62], 0.1], [[s * 0.175, 0.268, -0.022], [s * 0.72, 1, -0.05], 0.075]]) {
        const d = unit5(dir);
        m.tube([p, [p[0] + d[0] * L * 0.55, p[1] + d[1] * L * 0.45, p[2] + d[2] * L * 0.6], [p[0] + d[0] * L * 0.8, p[1] + d[1] * L + 0.012, p[2] + d[2] * L * 0.86]], (t) => lerp(85e-4, 18e-4, t), 6, { tone: (t) => 0.4 - 0.4 * t });
      }
      m.plain = "fur";
    }
    gaze(m, skin4, [0.05, 0.022, Z(0.052)], 98e-4);
    m.plain = false;
  },
  // Sits low; its ears lie back while it runs. Moves in leaps. One piece from the nose to the haunches.
  hare(m, r, v, rich) {
    m.plain = "down";
    const [a, b] = v ? ["stoneLight", "white"] : ["trunkLight", "white"], deep = v ? "stone" : "trunk", forms2 = [
      limb2([0, 0.082, -0.078], [0, 0.099, -0.04], 0.058, 0.066, 0, { wide: 0.94 }),
      limb2([0, 0.099, -0.04], [0, 0.096, 0.04], 0.064, 0.046, 0.04, { wide: 0.88 }),
      limb2([0, 0.09, 0.048], [0, 0.126, 0.092], 0.045, 0.033, 0.03, { wide: 0.9 }),
      limb2([0, 0.142, 0.104], [0, 0.146, 0.126], 0.034, 0.034, 0.02),
      limb2([0, 0.139, 0.14], [0, 0.133, 0.167], 0.0255, 0.0175, 0.022),
      limb2([0, 0.124, 0.12], [0, 0.123, 0.15], 0.021, 0.0135, 0.015)
    ];
    for (const s of [1, -1]) forms2.push(
      limb2([s * 0.033, 0.083, -0.07], [s * 0.05, 0.046, -0.028], 0.053, 0.032, 0.028),
      limb2([s * 0.052, 0.04, -0.03], [s * 0.054, 0.02, -0.064], 0.028, 0.0155, 0.02),
      limb2([s * 0.054, 0.0145, -0.062], [s * 0.056, 0.0125, 0.022], 0.0148, 0.0142, 0.012, { wide: 1.12 }),
      // haunch, hock, the long foot
      limb2([s * 0.025, 0.074, 0.06], [s * 0.029, 0.032, 0.074], 0.026, 0.0142, 0.022),
      limb2([s * 0.029, 0.032, 0.074], [s * 0.03, 0.0112, 0.09], 0.0142, 0.0122, 0.012),
      limb2([s * 0.017, 0.134, 0.128], [s * 0.0125, 0.13, 0.156], 0.019, 0.0115, 0.014),
      limb2([s * 0.0145, 0.166, 0.1], [s * 0.017, 0.178, 0.098], 0.0125, 0.0105, 0.014)
    );
    const skin4 = flesh(m, forms2, { cell: 0.0102 / rich, skins: [[[a, b], (p, n) => clamp(0.95 * smooth(-0.2, -0.75, n[1]) + 0.75 * smooth(0.026, 0.01, p[1]) + 0.6 * smooth(0.168, 0.182, p[2]))], [[a, deep], (p, n) => 0.5 * smooth(0.5, 0.96, n[1]) * smooth(0.12, 0.14, p[1]) * smooth(0.1, 0.06, p[2])]], more: (p, n) => ({ open: 0.5 + 0.45 * clamp(p[1] / 0.1) - 0.1 * smooth(0, -1, n[1]) }) });
    m.color(b, a).push().move(0, 0.092, -0.134).scale(0.0255, 0.0265, 0.021).lathe(bead3, 12, { tone: (y) => clamp(0.12 + 0.55 * smooth(-0.2, 0.9, y)) }).pop();
    for (const s of [1, -1]) ear(m, [s * 0.0165, 0.176, 0.098], [s * 0.22, 1, -0.36], unit5([s * 0.5, 0.3, 1]), 0.138, 0.044, [a, deep], ["bloomLight", b], { cup: 0.62, bend: 0.1 });
    m.plain = true;
    m.color("bloomLight", "dark").push().move(0, 0.1365, 0.1845).scale(56e-4, 42e-4, 4e-3).lathe(bead3, 8).pop();
    m.color("white");
    for (const s of [1, -1]) for (const e of [-1, 0, 1]) m.tube([[s * 0.0115, 0.128, 0.174], [s * 0.032, 0.129 + e * 4e-3, 0.18], [s * 0.052, 0.126 + e * 0.011, 0.176]], (t) => 6e-4 * (1.2 - t), 3, { cap: false });
    gaze(m, skin4, [0.05, 0.156, 0.131], 0.0102);
    m.plain = false;
  },
  // Floats with its waterline at y = 0. 0 and 1 grown, 2 a gray young one.
  swan(m, r, v) {
    m.plain = true;
    const young = v === 2, [a, b] = young ? ["stoneLight", "stone"] : ["white", "stoneLight"];
    const keel = (t) => [0, 0.052 + 0.075 * pow15(1 - t, 3) + 0.02 * smooth(0.8, 1, t), lerp(-0.3, 0.22, t)], fat = [[0, 0.012], [0.12, 0.052], [0.38, 0.12], [0.66, 0.138], [0.86, 0.1], [0.96, 0.05], [1, 0.012]];
    m.color(a, b).tube(Array.from({ length: 19 }, (_, i) => keel(i / 18)), (t) => along4(fat, t), 18, { flat: 0.82, tone: (t, w) => clamp(0.5 * smooth(0.15, -0.6, sin20(w)) + 0.12 * sin20(t * 30) * smooth(0, 0.5, sin20(w))), more: (t) => ({ open: 0.95, thin: 0.15 }) });
    if (!young) for (const s of [1, -1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 7 - row; i++) {
      const u = i / 6, x = s * (0.06 + 0.075 * sin20(PI18 * (0.2 + 0.6 * u)) - row * 0.012), y2 = 0.135 + 0.028 * row + 0.03 * sin20(u * PI18), z2 = 0.13 - u * 0.21 - row * 0.03;
      m.color(a, b).leaf(x, y2, z2, unit5([s * (0.22 - 0.3 * u), 0.2 + 0.24 * u + row * 0.12, -1]), unit5([s * 0.25, 1, 0.2]), 0.16 + 0.05 * u - row * 0.02, 0.075, { fold: 0.16, droop: -0.08, shine: unit5([s, 0.6, 0]), t0: 0.6, t1: 0, more: { open: 1, thin: 0.35 } });
    }
    for (let i = 0; i < 5; i++) {
      const k2 = i - 2;
      m.color(a, b).leaf(k2 * 0.014, 0.125, -0.255, unit5([k2 * 0.13, 0.34, -1]), [1, 0, 0], 0.1, 0.04, { droop: -0.1, shine: [0, 1, 0], t0: 0.5, t1: 0, more: { open: 1, thin: 0.3 } });
    }
    const S = young ? [[0, 0.07, 0.17], [0, 0.13, 0.205], [0, 0.19, 0.2], [0, 0.228, 0.205], [0, 0.236, 0.232]] : [[0, 0.06, 0.15], [0, 0.13, 0.218], [0, 0.215, 0.225], [0, 0.295, 0.175], [0, 0.372, 0.152], [0, 0.436, 0.178], [0, 0.452, 0.226]];
    m.color(a, b).tube(soft(S, 5), (t) => along4([[0, 0.062], [0.2, 0.04], [0.5, 0.026], [0.85, 0.0245], [1, 0.029]], t), 12, { tone: (t, w) => 0.12 + 0.3 * smooth(0, -0.9, sin20(w)), more: { open: 1 } });
    const [, y, z] = S[S.length - 1], k = young ? 0.85 : 1;
    m.push().move(0, y, z).scale(k).tube(soft([[0, 4e-3, -0.018], [0, 4e-3, 0.014], [0, -6e-3, 0.05], [0, -0.012, 0.064]]), (t) => along4([[0, 0.02], [0.35, 0.031], [0.8, 0.021], [1, 0.012]], t), 11, { tone: () => 0.08, more: { open: 1 } });
    m.color(young ? "stone" : "flowerA", "roof").tube(soft([[0, -6e-3, 0.05], [0, -0.013, 0.08], [0, -0.022, 0.112]]), (t) => lerp(0.0165, 75e-4, t), 9, { flat: 0.72, tone: (t) => 0.3 - 0.2 * t });
    m.color("dark");
    if (!young) {
      m.push().move(0, 8e-3, 0.055).scale(0.0105).lathe(bead3, 8).pop();
      for (const s of [1, -1]) m.leaf(s * 0.0165, 1e-3, 0.066, unit5([s * 0.32, 0.2, -1]), [0, 1, 0], 0.036, 0.013, { shine: [s, 0.2, 0], t0: 0, t1: 0 });
    }
    eye(m, 0.0245, 85e-4, 0.031, 46e-4);
    m.pop();
    m.plain = false;
  },
  // A flying crane: neck stretched out, long legs behind, fingers at the wing tips.
  crane(m, r, v) {
    m.plain = true;
    m.color("white", "stoneLight").tube(soft([[0, 0.012, -0.24], [0, 8e-3, -0.14], [0, 0, 0], [0, 8e-3, 0.13], [0, 0.022, 0.21]]), (t) => along4([[0, 0.014], [0.2, 0.045], [0.5, 0.07], [0.78, 0.05], [1, 0.024]], t), 12, { flat: 0.92, tone: (t, w) => 0.4 * smooth(0.1, -0.8, sin20(w)) });
    m.color("white", "dark").tube(soft([[0, 0.018, 0.18], [0, 0.05, 0.27], [0, 0.046, 0.37], [0, 0.062, 0.455]]), (t) => lerp(0.027, 0.0145, t), 10, { tone: (t, w) => smooth(0.12, 0.3, t) * smooth(0.98, 0.82, t) * smooth(0.55, 0.05, sin20(w)) });
    m.color("white", "roof").tube(soft([[0, 0.062, 0.44], [0, 0.068, 0.475], [0, 0.06, 0.51]]), (t) => 0.0165 + 8e-3 * sin20(t * PI18), 9, { tone: (t, w) => smooth(0.45, 0.8, sin20(w)) });
    m.color("trunkLight", "dark").tube(soft([[0, 0.061, 0.5], [0, 0.056, 0.55], [0, 0.048, 0.612]]), (t) => lerp(0.0105, 2e-3, t), 7, { tone: (t) => 0.2 + 0.5 * t });
    eye(m, 0.0175, 0.069, 0.484, 38e-4);
    for (const s of [1, -1]) m.color("dark", "trunk").tube(soft([[s * 0.018, -0.02, -0.16], [s * 0.02, -6e-3, -0.34], [s * 0.019, 4e-3, -0.52], [s * 0.021, -4e-3, -0.6]]), (t) => lerp(0.0105, 55e-4, t), 6, { tone: () => 0.4 });
    for (let i = 0; i < 7; i++) {
      const k = i - 3;
      m.color("dark", "white").leaf(k * 0.012, 0.018 - abs21(k) * 3e-3, -0.17, unit5([k * 0.13, -0.05 - abs21(k) * 0.02, -1]), [1, 0, 0], 0.19 - abs21(k) * 0.012, 0.045, { droop: 0.18, shine: [0, 1, 0], t0: 0.55, t1: 0, more: { open: 1, thin: 0.3 } });
    }
    const n = 11, more = (u) => ({ sway: pow15(u, 0.94), thin: 0.5, open: 1 }), front = (u) => 0.12 + 0.05 * sin20(u * 2.7) - 0.09 * u * u, chord = (u) => 0.205 * pow15(1 - 0.72 * u, 0.7), lift = (u) => 0.035 + 0.05 * sin20(u * 2.2);
    for (const s of [1, -1]) {
      m.color("white", "dark");
      for (const under2 of [0, 1]) web2(m, grid2(n, 5, (u, c) => [s * (0.035 + 0.52 * u), lift(u) + 0.018 * sin20(PI18 * min24(1, c * 1.25 + 0.05)) * (1 - 0.5 * u) - under2 * 4e-3, front(u) - chord(u) * c * (1 + 0.035 * (round8(u * n) % 2) * c)]), (u, c) => smooth(0.52, 0.72, c + 0.12 * u) * (under2 ? 0.75 : 1), (u) => more(u), s > 0 === !!under2);
      for (let i = 0; i < 6; i++) {
        const f = i / 5, d = unit5([s * lerp(1, 0.55, f), 0.06, lerp(0.16, -1, f)]);
        m.color("dark", "stone").leaf(s * lerp(0.535, 0.515, f), lift(1) + 4e-3, front(1) - 0.012 - f * 0.082, d, unit5(cross3([0, 1, 0], d)), lerp(0.19, 0.12, f), 0.03, { fold: 0.05, droop: -0.12, shine: [0, 1, 0], t0: 0.3, t1: 0, more: { sway: 1, open: 1, thin: 0.35 } });
      }
    }
    m.plain = false;
  },
  // A wide ray that flies through the air as if it were water.
  ray(m, r, v) {
    m.plain = true;
    const [back, spot] = [["deep", "foam"], ["bloomDeep", "bloomLight"], ["dark", "crystalLight"]][v % 3], n = 22, k = 20;
    const lead = (u) => 0.36 - 0.05 * u - 0.5 * pow15(u, 2.1), rear = (u) => -0.42 + 0.3 * smooth(0, 0.42, u) - 0.36 * pow15(u, 1.6) + 0.045 * sin20(u * 6), trail = (u) => lerp(rear(u), lead(u) - 4e-3, pow15(smooth(0.42, 1, u), 1.25)), high = (u, c) => 0.105 * pow15(max24(0, 1 - u), 1.35) * pow15(sin20(PI18 * clamp(c * 0.9 + 0.06)), 0.75) + 6e-3;
    const wing2 = (s, side) => grid2(n, k, (u, c) => {
      const z = lerp(lead(u), trail(u), c);
      return [s * u * 0.98, 0.05 * u * u + (side > 0 ? high(u, c) : -0.62 * high(u, c)), z];
    }), more = (u) => ({ sway: pow15(u, 1.15), open: side_ > 0 ? 1 : 0.75, thin: 0.35 * u });
    let side_ = 1;
    for (const s of [1, -1]) {
      side_ = 1;
      m.color(back, spot);
      web2(m, wing2(s, 1), (u, c) => {
        const z = lerp(lead(u), trail(u), c), patch2 = smooth(0.17, 0.07, hypot22((u - 0.23) * 1.15, z - 0.17 + u * 0.35));
        let dots = 0;
        for (const [X, Z, q] of [[0.09, -0.08, 0.034], [0.2, -0.12, 0.042], [0.33, -0.1, 0.036], [0.13, -0.24, 0.034], [0.28, -0.22, 0.03], [0.46, -0.16, 0.03], [0.07, -0.33, 0.024]]) dots = max24(dots, smooth(q * 1.35, q * 0.75, hypot22(u - X, z - Z)));
        return 0.92 * patch2 + 0.7 * dots * smooth(0.9, 0.6, u) + 0.16 * smooth(0.8, 1, u);
      }, more, s < 0);
      side_ = -1;
      m.color("white", back);
      web2(m, wing2(s, -1), (u, c) => 0.1 + 0.85 * smooth(0.72, 1, u) + 0.3 * smooth(0.9, 1, c), more, s > 0);
      for (let i = 0; i < 5; i++) m.color("stone", back).tube(soft([[s * 0.075, -0.066, 0.16 - i * 0.045], [s * (0.15 - i * 6e-3), -0.06, 0.145 - i * 0.045]]), (t) => 45e-4 * sin20(PI18 * clamp(t * 0.9 + 0.05)) + 8e-4, 4, { tone: () => 0.6 });
      m.color(back, "white").leaf(s * 0.115, 4e-3, 0.335, unit5([s * -0.12, -0.18, 1]), unit5([0.25 * s, 1, 0]), 0.2, 0.085, { fold: 0.42, droop: 0.32, shine: [s, 0.2, 0], t0: 0, t1: 0.22, more: { open: 1 } });
      m.color("dark").push().move(s * 0.158, 0.02, 0.305).scale(0.0145).lathe(bead3, 8).pop();
      m.color("white").push().move(s * 0.17, 0.027, 0.311).scale(4e-3).lathe([[0, -1], [1, 0], [0, 1]], 5).pop();
      m.color(back, spot).leaf(s * 0.05, 0.02, -0.4, unit5([s * 0.45, 0, -1]), [0, 1, 0], 0.13, 0.08, { shine: [0, 1, 0], droop: 0.05, t0: 0.1, t1: 0.4, more: { open: 1 } });
    }
    m.color(back, spot).tube(Array.from({ length: 21 }, (_, i) => {
      const u = i / 20;
      return [0, 0.022 * (1 - u), -0.38 - 1.15 * u];
    }), (t) => lerp(0.028, 25e-4, pow15(t, 0.6)), 7, { tone: (t) => 0.5 * smooth(0.6, 1, t), more: (t) => ({ phase: t, open: 1 }) }).leaf(0, 0.03, -0.4, unit5([0, 0.8, -1]), [1, 0, 0], 0.085, 0.05, { shine: [1, 0, 0], t0: 0.1, t1: 0.4 });
    m.plain = false;
  },
  // Four clear wings on a needle.
  // An old turtle, big enough to carry a tree and a house.
  gardenturtle(m, r) {
    m.plain = true;
    const plates = [[0, 0.62], [0, 0.31], [0, 0], [0, -0.31], [0, -0.62]];
    for (const s of [1, -1]) {
      for (const z of [0.45, 0.15, -0.16, -0.46]) plates.push([s * 0.5, z]);
      for (let i = 0; i < 8; i++) {
        const a = lerp(-1.36, 1.36, i / 7);
        plates.push([s * cos20(a) * 0.985, sin20(a) * 0.985]);
      }
    }
    const wide2 = 0.66, long = 0.84, tall = 0.36, dome2 = (x, z) => sqrt16(max24(0, 1 - x * x - z * z)), { points, faces } = ball(4), top = points.map((d, i) => d[1] > -0.06 ? i : -1);
    const at2 = (d) => {
      const x = d[0], z = d[2], y = max24(0, d[1]);
      let a = 9, b = 9;
      for (const [px, pz] of plates) {
        const q = hypot22(x - px, z - pz);
        if (q < a) {
          b = a;
          a = q;
        } else if (q < b) b = q;
      }
      const seam = smooth(0, 0.1, b - a), rings2 = 0.5 + 0.5 * sin20(a * 27 + 0.6), k = 1 + 0.05 * seam + 0.03 * smooth(0.3, 0, a) * seam;
      return { p: [x * wide2 * k, pow15(y, 0.86) * tall * k + 0.012, z * long * k], tone: clamp(0.16 + 0.62 * (1 - seam) + 0.26 * rings2 * seam * smooth(0.04, 0.2, a)) };
    };
    const e = 8e-3, ids2 = /* @__PURE__ */ new Map(), dotAt = (i) => {
      if (!ids2.has(i)) {
        const d = points[i], q = at2(d), X = unit5(cross3(d, [0.02, 0.1, 1])), Y = cross3(d, X), a = at2(unit5(d.map((c, j) => c + X[j] * e))).p, b = at2(unit5(d.map((c, j) => c + Y[j] * e))).p, N = unit5(cross3(a.map((c, j) => c - q.p[j]), b.map((c, j) => c - q.p[j]))), o = N[0] * d[0] + N[1] * d[1] + N[2] * d[2] < 0 ? -1 : 1;
        ids2.set(i, m.dot(...q.p, N[0] * o, N[1] * o, N[2] * o, q.tone, { open: 0.95 }));
      }
      return ids2.get(i);
    };
    m.color("pineLight", "pineDeep");
    for (const f of faces) if (f.every((i) => top[i] >= 0)) m.tri(dotAt(f[0]), dotAt(f[1]), dotAt(f[2]));
    m.color("sand", "trunkLight").push().scale(wide2, 1, long).lathe([[0, -0.12], [0.5, -0.115], [0.82, -0.075], [0.97, -0.02], [1.03, 0.014], [1, 0.036]], 44, { tone: (y, q, a) => clamp(0.25 + 0.45 * smooth(0.75, 0.97, abs21(sin20(a * 11))) + 0.2 * smooth(0, -0.1, y)), more: { open: 0.6 } }).pop();
    const skin4 = (t, w) => clamp(0.18 + 0.75 * smooth(0.1, 0.65, sin20(t * 21 + sin20(w * 3)) * sin20(w * 5 + t * 6)));
    m.color("leafLight", "pine").tube(soft([[0, 0.02, 0.62], [0, 0.045, 0.82], [0, 0.085, 0.98], [0, 0.112, 1.1]]), (t) => lerp(0.17, 0.105, t), 16, { tone: (t, w) => skin4(t, w) * 0.8, more: { open: 0.9 } }).tube(soft([[0, 0.1, 1.03], [0, 0.135, 1.13], [0, 0.125, 1.25], [0, 0.088, 1.35], [0, 0.066, 1.39]]), (t) => along4([[0, 0.1], [0.3, 0.142], [0.62, 0.118], [0.9, 0.066], [1, 0.02]], t), 18, { flat: 0.92, tone: (t, w) => skin4(t * 1.4 + 0.2, w) * smooth(0.95, 0.6, t), more: { open: 0.95 } });
    for (const s of [1, -1]) {
      const lip = Array.from({ length: 8 }, (_, i) => {
        const u = i / 7;
        return [s * lerp(0.118, 6e-3, pow15(u, 1.8)), lerp(0.082, 0.052, u) + 0.012 * sin20(u * PI18), lerp(1.19, 1.392, pow15(u, 0.72))];
      });
      m.color("dark", "pine").tube(lip, () => 42e-4, 4, { cap: false, tone: () => 0.35 });
      m.color("leafLight", "pine").tube(soft([[s * 0.075, 0.222, 1.15], [s * 0.112, 0.206, 1.2], [s * 0.118, 0.178, 1.255]]), (t) => 0.017 * sin20(PI18 * clamp(t * 0.8 + 0.12)), 7, { tone: () => 0.3 });
    }
    eye(m, 0.112, 0.17, 1.212, 0.0195);
    for (const s of [1, -1]) {
      const arm = (side) => grid2(12, 6, (u, c) => {
        const w = 0.155 * pow15(sin20(PI18 * clamp(u * 0.72 + 0.27)), 0.8) + 0.012, x = 0.42 + 0.95 * u, z = 0.46 + 0.17 * sin20(u * 2.4) - 0.52 * u * u;
        return [s * x, -0.02 - 0.05 * u + side * 0.055 * (1 - 0.72 * u) * sqrt16(max24(0, 1 - pow15(abs21(c * 2 - 1), 2.2))), z + w * (0.62 - 1.3 * c)];
      }), feel = (side) => (u) => ({ sway: clamp(u * 1.02) * 0.9, open: side > 0 ? 1 : 0.6 });
      m.color("leafLight", "pine");
      web2(m, arm(1), (u, c) => skin4(u * 1.2, c * 5), feel(1), s < 0);
      m.color("sand", "leafLight");
      web2(m, arm(-1), () => 0.35, feel(-1), s > 0);
      const foot = (side) => grid2(7, 4, (u, c) => {
        const w = 0.115 * pow15(sin20(PI18 * clamp(u * 0.74 + 0.24)), 0.8) + 8e-3;
        return [s * (0.36 + 0.3 * u) + s * w * (c - 0.5) * 1.1, -0.03 - 0.02 * u + side * 0.036 * (1 - 0.6 * u) * sqrt16(max24(0, 1 - pow15(abs21(c * 2 - 1), 2.2))), -0.6 - 0.34 * u + w * (0.5 - c)];
      }), swing = (side) => (u) => ({ phase: 0.25 + 0.5 * u, open: side > 0 ? 0.95 : 0.6 });
      m.color("leafLight", "pine");
      web2(m, foot(1), (u, c) => skin4(u * 1.2 + 2, c * 5), swing(1), s < 0);
      m.color("sand", "leafLight");
      web2(m, foot(-1), () => 0.35, swing(-1), s > 0);
    }
    m.color("leafLight", "pine").tube(soft([[0, 0, -0.78], [0, 0, -0.93], [0, -0.02, -1.04]]), (t) => lerp(0.06, 6e-3, t), 9, { tone: () => 0.3 });
    const crest = (x, z) => at2(unit5([x / wide2, dome2(x / wide2, z / long), z / long])).p[1], cz = -0.02, rx = 0.36, rz = 0.5, rim2 = (a) => 1 + 0.09 * sin20(a * 3 + 0.7) + 0.05 * sin20(a * 7 + 2), rings = [0, 0.3, 0.58, 0.8, 0.94, 1.02], around2 = 40;
    m.color("grass", "grassLight");
    const mat = rings.map((q, i) => Array.from({ length: around2 }, (_, j) => {
      const a = j / around2 * TAU8, x = cos20(a) * rx * rim2(a) * q, z = cz + sin20(a) * rz * rim2(a) * q, h = crest(x, z) + [0.05, 0.05, 0.047, 0.04, 0.026, -0.03][i];
      return m.dot(x, h, z, x * 0.9 + (i > 3 ? cos20(a) * (i - 3) * 0.5 : 0), 1, (z - cz) * 0.5 + (i > 3 ? sin20(a) * (i - 3) * 0.5 : 0), clamp(0.75 - 0.5 * q + 0.14 * sin20(j * 2.1 + i)), { open: 0.95 });
    }));
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < around2; j++) {
      const b = (j + 1) % around2;
      i ? m.quad(mat[i][j], mat[i][b], mat[i + 1][b], mat[i + 1][j]) : m.tri(mat[0][0], mat[1][b], mat[1][j]);
    }
    for (let i = 0; i < 64; i++) {
      const a = r() * TAU8, q = sqrt16(r()) * 0.95, x = cos20(a) * rx * rim2(a) * q, z = cz + sin20(a) * rz * rim2(a) * q, b = r() * TAU8;
      if (hypot22(x - 0.02, z - 0.2) < 0.17) continue;
      m.color("grass", "grassLight").leaf(x, crest(x, z) + 0.036, z, unit5([cos20(b) * 0.35, 1, sin20(b) * 0.35]), [sin20(b), 0, -cos20(b)], r.range(0.05, 0.1), 0.026, { fold: 0.1, droop: 0.25, t0: 0.1, t1: 1 });
      if (i % 4 === 0) {
        m.color(["flowerA", "flowerC", "white"][i / 4 % 3], "flowerB");
        for (let p = 0; p < 5; p++) {
          const w = p * 1.2566;
          m.leaf(x, crest(x, z) + 0.075, z, [cos20(w), 0.35, sin20(w)], [-sin20(w), 0, cos20(w)], 0.026, 0.021, { shine: [0, 1, 0], droop: 0, t1: 0.3 });
        }
      }
    }
    m.plain = false;
    m.push().move(-0.05, crest(-0.05, -0.2) + 0.03, -0.2).turnY(0.9).scale(0.5).graft(plant("leafy", 1, 0.62)).pop();
    m.push().move(0.04, crest(0.04, 0.2) + 0.026, 0.2).turnY(0.42).scale(0.27).graft(prop("cottage", 0)).pop();
  }
};

// src/core/creatures-wings.js
var { sin: sin21, cos: cos21, PI: PI19, max: max25, min: min25, floor: floor12 } = Math;
var soft2 = (p, n) => {
  const out = [], at2 = (i) => p[max25(0, min25(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at2(i - 1), at2(i), at2(i + 1), at2(i + 2)];
    out.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)));
  }
  out.push(p[p.length - 1]);
  return out;
};
function wing(m, s, root, outline, { n = 3, long, high, colors, rim: rim2, tone, veins = [], spots: spots2 = [], fine }) {
  const line3 = soft2(outline, fine ? n : 1), last = line3.length - 1, rings = fine ? [0.34, 0.68, rim2[1]] : [rim2[1]];
  const put = (x, z, t, lift = 0) => m.dot(s * x, high(x, z) + lift, z, 0, 1, 0, clamp(t), { sway: clamp(x / long), thin: 0.8, open: 1 });
  const tri = (a, b, c) => s > 0 ? m.tri(a, b, c) : m.tri(a, c, b), quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const at2 = (i, u) => {
    const p = line3[i];
    return [root[0] + (p[0] - root[0]) * u, root[1] + (p[1] - root[1]) * u];
  }, along7 = (f, u) => {
    const k = f * last, i = min25(last - 1, floor12(k)), a = at2(i, u), b = at2(i + 1, u);
    return [lerp(a[0], b[0], k - i), lerp(a[1], b[1], k - i)];
  };
  m.color(...colors);
  const heart = put(root[0], root[1], tone(0, 0.5));
  let before = null;
  for (const u of rings) {
    const now = line3.map((_, i) => put(...at2(i, u), tone(u, i / last)));
    for (let i = 0; i < last; i++) before ? quad(before[i], before[i + 1], now[i + 1], now[i]) : tri(heart, now[i + 1], now[i]);
    if (before) before.length = 0;
    before = now;
  }
  m.color(...rim2[0]);
  const inner = line3.map((_, i) => put(...at2(i, rim2[1]), 0.15)), outer = line3.map((_, i) => put(...at2(i, 1), 0.45));
  for (let i = 0; i < last; i++) quad(inner[i], inner[i + 1], outer[i + 1], outer[i]);
  if (!fine) return;
  for (const side of [1, -1]) {
    const lift = side * 5e-4, flat2 = (a, b, c) => side > 0 ? tri(a, b, c) : tri(a, c, b);
    m.color(...rim2[0]);
    for (const f of veins) {
      const a = along7(f, 0.1), b = along7(f, rim2[1] + 0.01), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = long * 85e-4, X = -dz / l * w, Z = dx / l * w;
      const p = put(a[0] - X, a[1] - Z, 0.2, lift), q = put(a[0] + X, a[1] + Z, 0.2, lift), r = put(b[0], b[1], 0.3, lift);
      flat2(p, q, r);
    }
    for (const [f, u, size, pair] of spots2) {
      m.color(...pair);
      const c = along7(f, u), mid = put(c[0], c[1], 0.1, lift * 1.6), ring = Array.from({ length: 7 }, (_, k) => put(c[0] + cos21(k / 7 * PI19 * 2) * size, c[1] + sin21(k / 7 * PI19 * 2) * size * 1.25, 0.35, lift * 1.6));
      for (let k = 0; k < 7; k++) flat2(mid, ring[(k + 1) % 7], ring[k]);
    }
  }
}
var bead4 = [[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]];
var FORE = [[3e-3, 0.013], [0.022, 0.041], [0.048, 0.062], [0.074, 0.07], [0.0855, 0.062], [0.084, 0.044], [0.073, 0.023], [0.05, 8e-3], [0.024, 1e-3], [3e-3, 1e-3]];
var HIND = [[3e-3, 4e-3], [0.028, 6e-3], [0.053, 1e-3], [0.0655, -0.013], [0.066, -0.031], [0.0555, -0.047], [0.04, -0.058], [0.025, -0.056], [0.012, -0.036], [3e-3, -0.01]];
var TAIL = [[3e-3, 4e-3], [0.028, 5e-3], [0.051, -2e-3], [0.061, -0.018], [0.055, -0.037], [0.0475, -0.05], [0.046, -0.078], [0.0385, -0.082], [0.034, -0.058], [0.02, -0.05], [3e-3, -0.01]];
var looks = [
  { fore: FORE, hind: HIND, colors: ["bloom", "bloomLight"], rim: [["dark", "trunk"], 0.83], tone: (u) => 0.9 - 0.85 * smooth(0.1, 0.8, u), veins: [0.24, 0.34, 0.44, 0.54, 0.64, 0.76], dots: [["white", "bloomLight"], [0.3, 0.38, 0.46, 0.54, 0.62], 21e-4], spot: [["white", "flowerA"], 0.42, 0.52, 58e-4] },
  { fore: FORE, hind: HIND, colors: ["flowerA", "white"], rim: [["trunkLight", "sand"], 0.945], tone: (u, f, hind) => hind ? 1 - 0.3 * u : 1 - smooth(0.34, 0.68, u) * smooth(0.12, 0.3, f) * smooth(0.72, 0.5, f), veins: [0.26, 0.38, 0.5, 0.64], dots: null, spot: [["dark", "trunk"], 0.36, 0.48, 42e-4] },
  { fore: FORE, hind: TAIL, colors: ["crystal", "white"], rim: [["dark", "trunk"], 0.87], tone: (u, f) => 0.95 - 0.8 * smooth(0.15, 0.85, u) + 0.16 * sin21(f * 40), veins: [0.22, 0.3, 0.38, 0.46, 0.54, 0.62, 0.72], dots: null, spot: null }
];
var wingCreatures = {
  butterfly(m, r, v, rich = 1) {
    const L = looks[v % 3], fine = rich > 0.6, sides3 = fine ? 7 : 4;
    m.plain = true;
    m.color("trunk", "trunkLight").tube([[0, -1e-3, -0.037], [0, 5e-4, -0.02], [0, 2e-3, -4e-3]], (t) => lerp(16e-4, 44e-4, Math.sqrt(t)), sides3, { tone: (t) => sin21(t * 42) > 0.1 ? 0.75 : 0.15, more: { open: 0.95 } });
    m.color("dark", "trunk").tube([[0, 15e-4, -7e-3], [0, 35e-4, 4e-3], [0, 45e-4, 0.013], [0, 45e-4, 0.019]], (t) => 34e-4 + 34e-4 * sin21(t * PI19), sides3, { tone: (t) => 0.35 + 0.5 * sin21(t * PI19), more: { open: 0.95 } });
    m.push().move(0, 52e-4, 0.0225).scale(45e-4).lathe(bead4, sides3, { tone: () => 0.6 }).pop();
    if (fine) for (const s of [1, -1]) {
      m.color("dark").push().move(s * 34e-4, 62e-4, 0.0242).scale(25e-4).lathe(bead4, 6).pop();
      m.color("dark", "trunk").tube([[s * 14e-4, 75e-4, 0.0255], [s * 7e-3, 0.015, 0.042], [s * 0.0145, 0.0205, 0.058]], (t) => 55e-5 + 9e-4 * smooth(0.86, 0.96, t), 4);
    }
    const high = (x, z) => 4e-3 + x * 0.06 + 3e-3 * sin21(min25(1, x / 0.085) * PI19) + max25(0, z) * 0.03;
    for (const s of [1, -1]) {
      const own = { long: 0.075, high, colors: L.colors, rim: L.rim, fine };
      wing(m, s, [2e-3, -1e-3], L.hind, { ...own, high: (x, z) => high(x, z) - 11e-4, tone: (u, f) => L.tone(u, f, true), veins: L.veins, spots: L.dots ? L.dots[1].map((f) => [f + 0.02, 0.92, L.dots[2], L.dots[0]]) : [] });
      wing(m, s, [2e-3, 7e-3], L.fore, { ...own, tone: (u, f) => L.tone(u, f, false), veins: L.veins, spots: [...L.dots ? L.dots[1].map((f) => [f, 0.92, L.dots[2], L.dots[0]]) : [], ...L.spot ? [[L.spot[1], L.spot[2], L.spot[3], L.spot[0]]] : []] });
    }
    m.plain = false;
  },
  dragonfly(m, r, v, rich = 1) {
    const a = ["crystal", "bloom", "shallow"][v % 3], fine = rich > 0.6, sides3 = fine ? 9 : 5;
    m.plain = true;
    m.color(a, "dark").tube([[0, 1e-3, 0.028], [0, 35e-4, 0.018], [0, 35e-4, 4e-3], [0, 5e-4, -0.012]], (t) => 58e-4 + 52e-4 * sin21(t * PI19), sides3, { flat: 1.12, tone: (t, w) => clamp(0.1 + 0.7 * smooth(0.55, 0.9, sin21(w * 2 + 0.4) * sin21(t * 9))), more: { glow: 0.1 } });
    m.tube([[0, 1e-3, -8e-3], [0, -2e-3, -0.05], [0, -35e-4, -0.09], [0, -3e-3, -0.128]], (t) => 42e-4 - 14e-4 * sin21(t * PI19 * 0.8) + 16e-4 * smooth(0.86, 0.97, t), sides3, { tone: (t) => t * 8 % 1 > 0.84 ? 0.95 : 0.12 + 0.2 * t, more: { glow: 0.12 } });
    m.color(a, "dark").push().move(0, 2e-3, 0.033).scale(72e-4).lathe(bead4, sides3, { tone: () => 0.6 }).pop();
    for (const s of [1, -1]) {
      m.color("dark", a).push().move(s * 56e-4, 46e-4, 0.0355).scale(63e-4).lathe(bead4, fine ? 9 : 5, { tone: (y) => 0.25 + 0.3 * smooth(0, 1, y) }).pop();
      const high = (x) => 75e-4 + x * 0.11 - x * x * 0.35, front = [[3e-3, 0.0165], [0.03, 0.0265], [0.066, 0.0335], [0.097, 0.0365], [0.1125, 0.0325], [0.115, 0.0235], [0.102, 0.0145], [0.07, 75e-4], [0.034, 45e-4], [8e-3, 75e-4]], rear = [[3e-3, 4e-3], [0.03, 35e-4], [0.068, -35e-4], [0.096, -0.012], [0.106, -0.0205], [0.1015, -0.031], [0.078, -0.0375], [0.045, -0.034], [0.018, -0.023], [4e-3, -6e-3]];
      const own = { long: 0.11, high, colors: ["white", a], rim: [[a, "dark"], 0.955], tone: (u, f) => 0.12 + 0.3 * u + 0.12 * sin21(f * 55), veins: [0.1, 0.2, 0.3, 0.42, 0.55, 0.66, 0.78], fine };
      wing(m, s, [4e-3, -1e-3], rear, { ...own, spots: [[0.31, 0.9, 3e-3, ["dark", a]]] });
      wing(m, s, [4e-3, 0.012], front, { ...own, high: (x) => high(x) + 14e-4, spots: [[0.32, 0.9, 3e-3, ["dark", a]]] });
    }
    m.plain = false;
  }
};

// src/core/moons.js
var { sin: sin22, cos: cos22, PI: PI20, pow: pow16, abs: abs22, sqrt: sqrt17, acos, max: max26, min: min26, hypot: hypot23, floor: floor13 } = Math;
var TAU9 = PI20 * 2;
var moonLooks = 3;
var dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var sides = (n) => {
  const x = unit2(cross(n, abs22(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  return [x, cross(n, x)];
};
function skin2(m, level2, f, more) {
  const { points, faces } = ball(level2), at2 = points.map((d) => {
    const o = f(d);
    return { ...o, p: o.p || d.map((v) => v * o.r) };
  }), nor = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of faces) {
    const A = at2[a].p, B = at2[b].p, C = at2[c].p, q = cross(B.map((v, k) => v - A[k]), C.map((v, k) => v - A[k]));
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) nor[i][k] += q[k];
  }
  const ids2 = at2.map((o, i) => m.dot(...o.p, ...nor[i], clamp(o.t), more ? more(points[i], o) : void 0));
  for (const s of faces) m.tri(ids2[s[0]], ids2[s[1]], ids2[s[2]]);
  return at2;
}
function pitted(r, n, { basin = 0.62, small: small2 = 26 } = {}) {
  const pits = [], a0 = r() * TAU9, y0 = r.range(-0.25, 0.35), q0 = sqrt17(1 - y0 * y0), far3 = (d, w) => pits.every((o) => acos(clamp(dot3(d, o.d), -1, 1)) > (o.w + w) * 1.12);
  if (basin) pits.push({ d: [cos22(a0) * q0, y0, sin22(a0) * q0], w: basin, deep: 0.075, floor: 0.7, dark: 0.5 });
  for (let i = 0, tries = 0; i < small2 && tries < 900; tries++) {
    const d = r.sphere(), w = i === 0 ? 0.24 : i < 4 ? r.range(0.13, 0.19) : r.range(0.045, 0.1);
    if (!far3(d, w)) continue;
    pits.push({ d, w, deep: 0.46 * w, floor: 0.34, dark: 0.42, rays: i === 0 });
    i++;
  }
  return (d) => {
    const b = n.layers(d[0] * 1.5, d[1] * 1.5, d[2] * 1.5, 3), c = n.layers(d[0] * 4.3 + 3, d[1] * 4.3, d[2] * 4.3, 2);
    let h = 1 + 0.045 * b + 0.012 * c, t = 0.6 + 0.45 * b + 0.16 * c;
    for (const o of pits) {
      const q = acos(clamp(dot3(d, o.d), -1, 1)) / o.w;
      if (q < 1.6) {
        h += q < 1 ? o.deep * (smooth(o.floor, 1, q) * 1.32 - 1) : o.deep * 0.32 * (1 - smooth(1, 1.6, q));
        t += q < 1 ? -o.dark * (1 - smooth(0.7, 0.98, q)) : 0.34 * (1 - smooth(1, 1.35, q));
      }
      if (o.rays && q > 1 && q < 8) {
        const [x, z] = sides(o.d), a = Math.atan2(dot3(d, z), dot3(d, x)), k = pow16(max26(0, cos22(a * 4.5 + 2 * sin22(a * 2)) * cos22(a * 7 + 1)), 1.5);
        t += 0.4 * k * smooth(8, 1.4, q);
      }
    }
    return { r: h, t };
  };
}
function shard(m, at2, dir, long, wide2, turn, glow) {
  const [x, z] = sides(dir), ring = (h, w) => Array.from({ length: 6 }, (_, i) => {
    const a = turn + i * TAU9 / 6;
    return [0, 1, 2].map((k) => at2[k] + dir[k] * h + (x[k] * cos22(a) + z[k] * sin22(a)) * w);
  }), low = ring(0, wide2 * 0.86), high = ring(long * 0.72, wide2), tip = at2.map((v, k) => v + dir[k] * long + x[k] * wide2 * 0.2);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, face = (pts, ts) => {
      const u = pts[1].map((v, k) => v - pts[0][k]), w = pts[2].map((v, k) => v - pts[0][k]), N = unit2(cross(u, w)), ids2 = pts.map((p, e) => m.dot(...p, ...N, ts[e], { glow }));
      ids2.length === 4 ? m.quad(...ids2) : m.tri(...ids2);
    };
    face([low[i], low[j], high[j], high[i]], [0.05, 0.05, 0.7, 0.7]);
    face([high[i], high[j], tip], [0.65, 0.65, 1]);
  }
}
var moonMakers = {
  stonemoon(m, r) {
    m.color("moonDeep", "moon");
    skin2(m, 5, pitted(r, new Noise(m.name)));
  },
  // Smooth pale ice. Long bent cracks run around it, the wide ones in pairs.
  icemoon(m, r) {
    const n = new Noise(m.name);
    m.color("shallow", "white");
    const at2 = (d) => 1 + 0.018 * n.layers(d[0] * 2, d[1] * 2, d[2] * 2, 2);
    skin2(m, 4, (d) => ({ r: at2(d), t: 0.72 + 0.5 * n.layers(d[0] * 1.3, d[1] * 1.3 + 4, d[2] * 1.3, 3) + 0.25 * smooth(0.7, 0.95, abs22(d[1])) }));
    const crack = (o, w, long, wide2, a, b, bend, lift) => {
      const [x, z] = sides(o), rows = 40, ids2 = [];
      for (let i = 0; i <= rows; i++) {
        const u = i / rows, s = (u - 0.5) * long, q = PI20 / 2 + bend * sin22(s * 1.7 + w) + 0.05 * sin22(s * 9 + w * 3), W = wide2 * pow16(sin22(PI20 * clamp(u * 0.98 + 0.01)), 0.55) * (0.75 + 0.35 * sin22(s * 13 + w)), on = (e) => {
          const c = q + e, k = sin22(c), d = [0, 1, 2].map((v) => o[v] * cos22(c) + (x[v] * cos22(s + w) + z[v] * sin22(s + w)) * k), h = at2(d) + lift;
          return [d.map((v) => v * h), d];
        };
        const [A, dA] = on(-W), [B, dB] = on(W);
        ids2.push([m.dot(...A, ...dA, 0.35), m.dot(...B, ...dB, 0.75)]);
        if (i) m.quad(ids2[i - 1][0], ids2[i][0], ids2[i][1], ids2[i - 1][1]);
      }
    };
    m.color("deep", "shallow");
    for (let i = 0; i < 9; i++) {
      const o = r.sphere(), w = r() * TAU9, long = r.range(1.6, 3.4), bend = r.range(-0.3, 0.3);
      crack(o, w, long, r.range(0.012, 0.022), 0, 0, bend, 6e-3);
      if (i < 5) {
        m.color("bed", "deep");
        crack(unit2(o.map((v, k) => v + 0.05 * [1, 0.4, -0.7][k])), w, long * 0.9, 7e-3, 0, 0, bend, 75e-4);
        m.color("deep", "shallow");
      }
    }
    m.color("bed", "deep");
    for (let i = 0; i < 26; i++) crack(r.sphere(), r() * TAU9, r.range(0.25, 0.9), r.range(4e-3, 9e-3), 0, 0, r.range(-0.2, 0.2), 75e-4);
  },
  // Land, a sea, trees and one small house.
  gardenmoon(m, r, look) {
    const n = new Noise(m.name), land = (d) => {
      const a = n.at(d[0] * 1.45, d[1] * 1.45, d[2] * 1.45), b = n.at(d[0] * 3.1 + 2, d[1] * 3.1, d[2] * 3.1), h = (a + 0.22 * b + 0.13 + 0.08 * smooth(0.2, 0.9, d[1])) * 0.5;
      return h > 0 ? 0.05 * smooth(0, 0.035, h) + 0.055 * smooth(0.11, 0.15, h) + 0.055 * smooth(0.25, 0.29, h) + h * 0.06 : h * 0.5;
    };
    m.color("deep", "shallow");
    skin2(m, 4, (d) => ({ r: 0.985, t: smooth(-0.12, -5e-3, land(d)) }));
    m.color("sand", "grass");
    skin2(m, 5, (d) => {
      const h = land(d);
      return { r: 0.985 + h, t: smooth(0.03, 0.062, h) };
    }, (d, o) => ({ open: lerp(0.72, 1, smooth(0, 0.1, o.r - 0.985)) }));
    const on = (d, size, model, turn, sink = 0.012) => {
      const h = 0.985 + land(d) - sink, [x, z] = sides(d), c = cos22(turn), s = sin22(turn), X = x.map((v, k) => v * c + z[k] * s), Z = cross(X, d);
      m.push();
      const M = m.m;
      m.m = [...X, ...d, ...Z, ...d.map((v) => v * h)];
      const [a] = [M];
      m.scale(size).graft(model);
      m.pop();
      return a;
    };
    const kinds = [["leafy", "pine"], ["blossom", "leafy"], ["palm", "leafy"]][look % 3], used = [], free = (d, w) => used.every((o) => acos(clamp(dot3(d, o.d), -1, 1)) > o.w + w);
    let best = null;
    for (let i = 0; i < 300; i++) {
      const d = r.sphere(), h = land(d), flat2 = max26(...[0, 1, 2, 3, 4, 5].map((k) => {
        const [x, z] = sides(d), a = k * 1.047;
        return abs22(land(unit2(d.map((v, e) => v + (x[e] * cos22(a) + z[e] * sin22(a)) * 0.13))) - h);
      }));
      if (h > 0.05 && flat2 < 0.02) {
        best = d;
        break;
      }
    }
    if (best) {
      on(best, 0.17, prop("cottage", look), r() * TAU9);
      used.push({ d: best, w: 0.25 });
    }
    for (let i = 0, tries = 0; i < 17 && tries < 500; tries++) {
      const d = r.sphere(), h = land(d), pick = kinds[r() < 0.7 ? 0 : 1];
      if (h < (pick === "palm" ? 0.03 : 0.055) || !free(d, 0.12)) continue;
      const [x] = sides(d);
      if (abs22(land(unit2(d.map((v, e) => v + x[e] * 0.05))) - h) > 0.02) continue;
      on(d, r.range(0.13, 0.19), plant(pick, floor13(r() * 2), 0.4), r() * TAU9);
      used.push({ d, w: 0.1 });
      i++;
    }
  },
  // Gray stone outside. On one side it is open, and there the crystals grow.
  crystalmoon(m, r) {
    const n = new Noise(m.name), pits = pitted(r, n, { basin: 0, small: 20 }), open = 0.86, edge = (a) => open + 0.07 * sin22(a * 3 + 1) + 0.045 * sin22(a * 7 + 2) + 0.03 * sin22(a * 13);
    m.color("moonDeep", "moon");
    const rows = 30, around2 = 84, at2 = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j < around2; j++) {
      const a = j / around2 * TAU9, q = lerp(edge(a), PI20, pow16(i / rows, 0.92)), d = [cos22(a) * sin22(q), sin22(a) * sin22(q), cos22(q)], o = pits(d), s = i === 0 ? 1 : o.r + 0.05 * smooth(4, 0, i) * sin22(a * 11);
      at2.push({ p: d.map((v) => v * s), t: o.t });
    }
    const nor = at2.map(() => [0, 0, 0]), quadsOf = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < around2; j++) {
      const b = (j + 1) % around2, A = i * around2 + j, B = i * around2 + b, C = B + around2, D = A + around2, u = at2[C].p.map((v, k) => v - at2[A].p[k]), w = at2[D].p.map((v, k) => v - at2[B].p[k]), q = cross(w, u);
      quadsOf.push([A, D, C, B]);
      for (const e of [A, B, C, D]) for (let k = 0; k < 3; k++) nor[e][k] += q[k];
    }
    const ids2 = at2.map((o, i) => m.dot(...o.p, ...hypot23(...nor[i]) < 1e-9 ? [0, 0, -1] : unit2(nor[i]).map((v) => v * (dot3(nor[i], o.p) < 0 ? -1 : 1)), clamp(o.t)));
    for (const q of quadsOf) m.quad(...q);
    const bowl = (a, u) => {
      const q = edge(a), R = sin22(q), z = cos22(q), k = 1 - 0.13 * smooth(0, 0.14, u), f = u < 0.14 ? 0 : (u - 0.14) / 0.86;
      return [R * k * cos22(f * PI20 / 2), z - 0.03 * smooth(0, 0.14, u) - sin22(f * PI20 / 2) * 0.72];
    };
    for (const [from, to2, pair] of [[0, 0.14, ["rockLight", "white"]], [0.14, 1, ["crystal", "crystalLight"]]]) {
      m.color(...pair);
      const k = 9, grid3 = [];
      for (let i = 0; i <= k; i++) {
        const u = lerp(from, to2, i / k), ring = [];
        for (let j = 0; j < around2; j++) {
          const a = j / around2 * TAU9, [q, z] = bowl(a, u), c = u > 0.16 ? 0.03 * sin22(a * 9 + i * 2) : 0;
          ring.push([cos22(a) * (q + c), sin22(a) * (q + c), z]);
        }
        grid3.push(ring);
      }
      const N = (i, j) => {
        const l = grid3[i][(j + 1) % around2], e = grid3[i][(j + around2 - 1) % around2], u = grid3[min26(k, i + 1)][j], d = grid3[max26(0, i - 1)][j], q = cross(l.map((v2, s) => v2 - e[s]), u.map((v2, s) => v2 - d[s])), L = hypot23(...q);
        return L < 1e-9 ? [0, 0, 1] : q.map((v2) => v2 / L);
      }, v = grid3.map((ring, i) => ring.map((p, j) => m.dot(...p, ...N(i, j), from ? 0.1 + 0.3 * (i / k) : 0.5 + 0.4 * sin22(j * 0.9), { glow: from ? 0.35 : 0, open: from ? 0.62 : 0.95 })));
      for (let i = 0; i < k; i++) for (let j = 0; j < around2; j++) {
        const b = (j + 1) % around2;
        m.quad(v[i][j], v[i][b], v[i + 1][b], v[i + 1][j]);
      }
    }
    for (let i = 0; i < 64; i++) {
      const u = lerp(0.24, 0.97, pow16((i + 0.5) / 64, 0.8)), a = i * 2.39996 + r() * 0.4, [q, z] = bowl(a, u), p = [cos22(a) * q, sin22(a) * q, z], to2 = unit2([-p[0] * 0.95 + r.bell() * 0.16, -p[1] * 0.95 + r.bell() * 0.16, 0.42 + 0.5 * u]), long = lerp(0.16, 0.56, smooth(0.2, 1, u)) * r.range(0.72, 1.12);
      m.color(...i % 5 === 0 ? ["crystalLight", "white"] : ["crystal", "crystalLight"]);
      shard(m, p.map((v, k) => v - to2[k] * 0.05), to2, long, long * r.range(0.13, 0.19) + 0.012, r() * TAU9, 0.5);
    }
  },
  // A small stone with a ring as thin as paper: three bands of dust.
  ringedmoon(m, r) {
    const f = pitted(r, new Noise(m.name), { basin: 0.5, small: 18 }), R = 0.62;
    m.color("moonDeep", "moon");
    skin2(m, 4, (d) => {
      const o = f(d);
      return { r: o.r * R, t: o.t };
    });
    m.push().turnZ(0.36).turnX(0.12);
    const around2 = 96;
    for (const [a, b, pair, t0, t1] of [[0.78, 0.89, ["ringAlt", "ring"], 0.2, 0.55], [0.905, 1.07, ["ring", "ringAlt"], 0.05, 0.4], [1.09, 1.13, ["ringAlt", "moon"], 0.4, 0.8]]) {
      m.color(...pair);
      for (const s of [1, -1]) {
        const k = 3, ids2 = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: around2 }, (_2, j) => {
          const w = j / around2 * TAU9, q = lerp(a, b, i / k), y = s * 4e-3;
          return m.dot(cos22(w) * q, y, sin22(w) * q, 0, s, 0, lerp(t0, t1, i / k) + 0.1 * sin22(i * 2.4));
        }));
        for (let i = 0; i < k; i++) for (let j = 0; j < around2; j++) {
          const e = (j + 1) % around2;
          s > 0 ? m.quad(ids2[i][j], ids2[i][e], ids2[i + 1][e], ids2[i + 1][j]) : m.quad(ids2[i][j], ids2[i + 1][j], ids2[i + 1][e], ids2[i][e]);
        }
      }
    }
    m.pop();
  },
  // It broke long ago. The pieces never went far, and one can see its layers.
  brokenmoon(m, r) {
    const n = new Noise(m.name), f = pitted(r, n, { basin: 0, small: 22 }), S = 0.78, around2 = 72;
    const piece = (c, up, seed2) => {
      const q0 = sqrt17(1 - c * c), wob = (a) => 0.035 * sin22(a * 3 + seed2) + 0.022 * sin22(a * 8 + seed2 * 2) + 0.012 * sin22(a * 17), rows = up ? 9 : 26, grid3 = [];
      for (let i = 0; i <= rows; i++) {
        const ring = [];
        for (let j = 0; j < around2; j++) {
          const a = j / around2 * TAU9, q = lerp(acos(clamp(c + wob(a), -1, 1)), up ? 0 : PI20, pow16(i / rows, 0.94)), d = [cos22(a) * sin22(q), sin22(a) * sin22(q), cos22(q)], o = f(d), s = i === 0 ? 1 : o.r;
          ring.push({ p: d.map((v2) => v2 * s), t: o.t });
        }
        grid3.push(ring);
      }
      m.color("moonDeep", "moon");
      const N = (i, j) => {
        const l = grid3[i][(j + 1) % around2].p, e = grid3[i][(j + around2 - 1) % around2].p, u = grid3[min26(rows, i + 1)][j].p, d = grid3[max26(0, i - 1)][j].p, q = cross(l.map((v2, s) => v2 - e[s]), u.map((v2, s) => v2 - d[s])), L = hypot23(...q), o = grid3[i][j].p;
        return L < 1e-9 ? unit2(o) : q.map((v2) => v2 / L * (dot3(q, o) < 0 ? -1 : 1));
      };
      const v = grid3.map((ring, i) => ring.map((o, j) => m.dot(...o.p, ...N(i, j), clamp(o.t))));
      for (let i = 0; i < rows; i++) for (let j = 0; j < around2; j++) {
        const b = (j + 1) % around2;
        up ? m.quad(v[i][j], v[i][b], v[i + 1][b], v[i + 1][j]) : m.quad(v[i][j], v[i + 1][j], v[i + 1][b], v[i][b]);
      }
      const z = (a, q) => c + wob(a) * smooth(0.3, 1, q) + (0.03 * n.at(cos22(a) * q * 4, sin22(a) * q * 4, seed2) - 0.03 * (up ? -1 : 1) * (q < 0.96 ? 1 : 0)) * smooth(1, 0.9, q);
      let last = 1;
      for (const [to2, pair, glow] of [[0.86, ["rockDeep", "moonDeep"], 0], [0.56, ["rockBand", "rockLight"], 0], [0.27, ["roof", "rockBand"], 0], [0, ["roofAlt", "glow"], 0.55]]) {
        m.color(...pair);
        const k = 3, w = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: around2 }, (_2, j) => {
          const a = j / around2 * TAU9, q = lerp(last, to2, i / k), R = q0 * q * (1 + (q > 0.99 || q < 0.01 ? 0 : 0.03 * sin22(a * 5 + q * 9 + seed2))), rim2 = sqrt17(max26(0, 1 - pow16(c + wob(a), 2)));
          return m.dot(cos22(a) * (q > 0.99 ? rim2 : R), sin22(a) * (q > 0.99 ? rim2 : R), z(a, q), 0.25 * n.at(cos22(a) * q * 6, sin22(a) * q * 6, 3), 0.25 * n.at(cos22(a) * q * 6, 5, sin22(a) * q * 6), up ? -1 : 1, clamp(0.25 + 0.5 * (i / k) + 0.2 * sin22(a * 6 + q * 21)), { glow });
        }));
        for (let i = 0; i < k; i++) for (let j = 0; j < around2; j++) {
          const b = (j + 1) % around2;
          up ? m.quad(w[i][j], w[i + 1][j], w[i + 1][b], w[i][b]) : m.quad(w[i][j], w[i][b], w[i + 1][b], w[i + 1][j]);
        }
        last = to2;
      }
    };
    m.push().scale(S).move(0, 0, -0.16);
    piece(0.3, false, 1.3);
    m.pop();
    m.push().scale(S).move(0.06, 0.1, 0.12).turnX(-0.2).turnY(0.16);
    piece(0.52, true, 1.3);
    m.pop();
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996 + 0.4, q = lerp(0.62, 1.02, r()), s = r.range(0.028, 0.085), p = [cos22(a) * q * S, sin22(a) * q * S, 0.2 + r.range(-0.1, 0.12)], k = new Noise(`${m.name} ${i}`);
      if (hypot23(p[0], p[1]) < 0.55) continue;
      m.color("moonDeep", i % 3 ? "moon" : "rockLight").push().move(...p).turnX(r() * 3).turnY(r() * 3);
      skin2(m, 2, (d) => ({ r: s * (0.9 + 0.3 * k.at(d[0] * 1.1, d[1] * 1.1, d[2] * 1.1)), t: 0.5 + 0.4 * k.at(d[0] * 2, d[1] * 2, d[2] * 2 + 4) }));
      m.pop();
    }
  }
};

// src/core/creatures.js
var { sin: sin23, cos: cos23, PI: PI21, pow: pow17, abs: abs23, sign: sign4 } = Math;
var along5 = (keys, t) => {
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [a, x] = keys[i - 1], [b, y] = keys[i], k = clamp((t - a) / (b - a));
    return x + (y - x) * k * k * (3 - 2 * k);
  }
  return keys[keys.length - 1][1];
};
var makers4 = {
  bird(m, r, v) {
    const coat = ["white", "roofAlt", "roof"][v % 3], under2 = "white";
    const spine = [[0, 0.012, -0.2], [0, 6e-3, -0.12], [0, 0, -0.03], [0, 4e-3, 0.06], [0, 0.026, 0.13], [0, 0.026, 0.18]];
    m.color(coat, under2).tube(spine, (t) => along5([[0, 0.01], [0.25, 0.032], [0.5, 0.052], [0.7, 0.047], [0.88, 0.036], [1, 0.012]], t), 9, { flat: 0.92, tone: (t, w) => smooth(0.25, -0.35, sin23(w)), more: { open: 0.95 } });
    m.color("flowerA", "glow").tube([[0, 0.024, 0.178], [0, 0.018, 0.205], [0, 8e-3, 0.232]], (t) => 0.014 * (1 - t * 0.85), 6, { tone: () => 0.3 });
    for (const s of [1, -1]) m.color("dark").push().move(s * 0.027, 0.034, 0.146).scale(75e-4).lathe([[0, -1], [0.9, -0.4], [0.9, 0.4], [0, 1]], 6).pop();
    m.color(coat, "dark");
    const fan = [[-0.018, 0.012, -0.15], [0.018, 0.012, -0.15], [0.062, 0.018, -0.29], [0.02, 0.016, -0.272], [0, 0.016, -0.29], [-0.02, 0.016, -0.272], [-0.062, 0.018, -0.29]];
    m.face(fan, (p) => p[2] < -0.27 ? 0.5 : 0);
    for (const s of [1, -1]) {
      let before = null;
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const u = i / n, x = s * (0.03 + u * 0.4), front = 0.085 + 0.045 * sin23(u * 2.4) - 0.16 * u * u, chord = 0.15 * pow17(1 - u * 0.985, 0.62) + 6e-3, y = 0.03 + 0.035 * sin23(u * 2.6);
        const more = { sway: pow17(u, 0.92), thin: 0.45, open: 1 }, t = smooth(0.68, 0.92, u);
        const now = [m.dot(x, y, front, 0, 1, 0.25, t, more), m.dot(x, y + 8e-3, front - chord * 0.45, 0, 1, 0, t, more), m.dot(x, y - 4e-3, front - chord * (1 + 0.06 * (i % 2)), 0, 1, -0.2, clamp(t + 0.12), more)];
        if (before) for (let k = 0; k < 2; k++) s > 0 ? m.quad(before[k], now[k], now[k + 1], before[k + 1]) : m.quad(before[k + 1], now[k + 1], now[k], before[k]);
        before = now;
      }
    }
  },
  whale(m, r) {
    const girth3 = [[0, 0.055], [0.1, 0.1], [0.2, 0.16], [0.34, 0.31], [0.5, 0.47], [0.64, 0.555], [0.78, 0.55], [0.89, 0.44], [0.965, 0.25], [1, 0.06]];
    const at2 = (t) => [0, 0.2 * pow17(1 - t, 2.2) - 0.03 * smooth(0.7, 1, t), lerp(-1.95, 1.3, t)], spine = Array.from({ length: 27 }, (_, i) => at2(i / 26));
    const swim = (t) => pow17(clamp(1 - t * 1.25), 1.35);
    const belly = (t, w) => smooth(-0.05, -0.42, sin23(w) + 0.35 * smooth(0.45, 0, t) + 0.1 * sin23(t * 9));
    m.color("deep", "cloud").tube(spine, (t) => along5(girth3, t), 22, { flat: 0.88, tone: (t, w) => 0.08 + 0.9 * belly(t, w), more: (t) => ({ phase: swim(t), open: 0.9 }) });
    for (let k = -3; k <= 3; k++) {
      const line3 = [];
      for (let i = 0; i <= 9; i++) {
        const t = lerp(0.56, 0.955, i / 9), a = -PI21 / 2 + k * 0.2 * (1 - 0.35 * (i / 9)), g = along5(girth3, t) * 1.002, p = at2(t);
        line3.push([cos23(a) * g, p[1] + sin23(a) * g * 0.88, p[2]]);
      }
      m.color("cloudShade", "deep").tube(line3, (t) => 7e-3 * sin23(t * PI21) + 1e-3, 4, { cap: false, tone: () => 0.35 });
    }
    for (const s of [1, -1]) {
      const lip = [];
      for (let i = 0; i <= 8; i++) {
        const t2 = lerp(0.8, 0.992, i / 8), a2 = lerp(-0.42, -0.1, pow17(i / 8, 0.7)), g3 = along5(girth3, t2) * 1.004, p2 = at2(t2);
        lip.push([s * cos23(a2) * g3, p2[1] + sin23(a2) * g3 * 0.88, p2[2]]);
      }
      m.color("dark", "deep").tube(lip, () => 9e-3, 5, { tone: () => 0.45 });
      const t = 0.79, a = -0.12, g = along5(girth3, t), p = at2(t);
      m.color("dark").push().move(s * cos23(a) * g * 0.985, p[1] + sin23(a) * g * 0.88, p[2]).scale(0.034).lathe([[0, -1], [0.72, -0.7], [1, 0], [0.72, 0.7], [0, 1]], 8).pop();
      m.color("white").push().move(s * (cos23(a) * g + 0.024), p[1] + sin23(a) * g * 0.88 + 0.013, p[2] + 0.012).scale(9e-3).lathe([[0, -1], [1, 0], [0, 1]], 6).pop();
      const arm = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        arm.push([s * (0.4 + u * 0.72), -0.26 - 0.16 * u + 0.05 * u * u, 0.5 - 0.5 * u - 0.12 * u * u]);
      }
      m.color("deep", "cloud").tube(arm, (u) => along5([[0, 0.1], [0.3, 0.17], [0.7, 0.13], [1, 0.02]], u), 9, { flat: 0.24, tone: (u, w) => 0.1 + 0.5 * smooth(0.5, 1, u), more: (u) => ({ sway: 0.55 * u, open: 1 }) });
      const fluke = [];
      for (let i = 0; i <= 7; i++) {
        const u = i / 7;
        fluke.push([s * (0 + u * 0.72), 0.2 + 0.03 * u, -1.9 - 0.16 * u - 0.2 * u * u]);
      }
      m.tube(fluke, (u) => along5([[0, 0.09], [0.35, 0.19], [0.75, 0.12], [1, 0.015]], u), 9, { flat: 0.18, tone: (u) => 0.08 + 0.35 * smooth(0.7, 1, u), more: { phase: 1, open: 1 } });
    }
    const top = (z) => {
      const t = (z + 1.95) / 3.25, p = at2(t);
      return p[1] + along5(girth3, t) * 0.88;
    };
    m.color("grass", "grassLight");
    const cx = 0.12, rx = 0.29, rz = 0.46, ring = [], hub = m.dot(0, top(cx) + 0.055, cx, 0, 1, 0, 0.6, { open: 1 }), mid = [];
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * PI21 * 2, w = 1 + 0.1 * sin23(a * 3 + 1) + 0.05 * sin23(a * 7), x = cos23(a) * rx * w, z = cx + sin23(a) * rz * w, drop = 0.09 * pow17(x / rx, 2) * 1.35;
      mid.push(m.dot(x * 0.6, top(cx + (z - cx) * 0.6) + 0.05 - drop * 0.36, cx + (z - cx) * 0.6, x * 0.6, 1, (z - cx) * 0.3, 0.45));
      ring.push(m.dot(x, top(z) - drop - 0.012, z, x * 2, 1, z - cx, 0.1));
    }
    for (let i = 0; i < 18; i++) {
      const j = (i + 1) % 18;
      m.tri(hub, mid[j], mid[i]).quad(mid[i], mid[j], ring[j], ring[i]);
    }
    for (let i = 0; i < 22; i++) {
      const a = r() * PI21 * 2, d = Math.sqrt(r()) * 0.85, x = cos23(a) * rx * d, z = cx + sin23(a) * rz * d, b = r() * 6.28;
      m.leaf(x, top(z) - 0.12 * pow17(x / rx, 2) + 0.03, z, [cos23(b) * 0.3, 1, sin23(b) * 0.3], [sin23(b), 0, -cos23(b)], r.range(0.06, 0.12), 0.03, { fold: 0.1, droop: 0.2, t0: 0.2, t1: 1 });
    }
    for (const [x, z, h] of [[-0.06, 0.02, 0.4], [0.09, 0.3, 0.27]]) {
      const y = top(z) + 0.03;
      m.color("trunk", "trunkLight").push().move(x, y - 0.03, z).lathe([[0.02, 0], [0.014, h * 0.3]], 6, { tone: () => 0.4 }).pop();
      m.color("pine", "pineLight");
      for (let k = 0; k < 4; k++) {
        const y0 = y + h * (0.16 + k * 0.2), rr = h * (0.3 - k * 0.062);
        m.push().move(x, y0, z).lathe([[rr * 0.35, 0.012], [rr, -0.018, 1], [rr * 0.42, h * 0.16], [k === 3 ? 0 : rr * 0.2, h * (k === 3 ? 0.27 : 0.2)]], 10, { tone: (yy, q) => clamp(0.25 + q / rr * 0.5), wave: (a) => 1 + 0.13 * sin23(a * 5 + k * 2), more: { open: 0.7 + k * 0.1 } }).pop();
      }
    }
    for (const [x, z, c] of [[0.13, 0.05, "flowerA"], [-0.13, 0.25, "flowerC"], [0.02, -0.17, "flowerB"], [-0.12, -0.1, "flowerA"]]) {
      const y = top(z) - 0.1 * pow17(x / rx, 2) + 0.03;
      m.color("leaf", "leafLight").tube([[x, y, z], [x, y + 0.07, z + 5e-3]], () => 4e-3, 4, { cap: false });
      m.color(c, "white");
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566;
        m.leaf(x, y + 0.072, z, [cos23(a), 0.35, sin23(a)], [-sin23(a), 0, cos23(a)], 0.034, 0.026, { shine: [0, 1, 0], droop: 0, t1: 0.3 });
      }
    }
  },
  ...moreCreatures,
  ...wildCreatures,
  ...wingCreatures,
  ...moonMakers
};
var finished4 = /* @__PURE__ */ new Map();
function creature(kind, variant = 0, rich = 1) {
  const fine = detailed.has(kind) ? rich > 0.8 ? 1 : rich > 0.6 ? 0.8 : rich > 0.4 ? 0.66 : 0.5 : 1, key = `${kind} ${variant}`, own = `${key} ${fine}`;
  if (!finished4.has(own)) {
    const m = new Model(key);
    makers4[kind](m, randomFrom(`creature ${key}`), variant, fine);
    finished4.set(own, m.done());
  }
  return finished4.get(own);
}
var detailed = /* @__PURE__ */ new Set(["sheep", "sheephead", "deer", "deerneck", "deerhead", "hare", "butterfly", "dragonfly"]);
var creatureKinds = Object.keys(makers4);

// src/core/traveler.js
var { sin: sin24, cos: cos24, PI: PI22, sqrt: sqrt18, max: max27, min: min27, hypot: hypot24, abs: abs24 } = Math;
var clamp3 = (v) => max27(0, min27(1, v));
var smooth3 = (a, b, x) => {
  const t = clamp3((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var girth = [[0.112, 0], [0.117, 0.056], [0.138, 0.112], [0.176, 0.16], [0.226, 0.187], [0.282, 0.19], [0.334, 0.173], [0.382, 0.146], [0.43, 0.124], [0.476, 0.12], [0.522, 0.129], [0.568, 0.128], [0.61, 0.11], [0.643, 0.072], [0.66, 0]];
var line2 = [];
for (let i = 0; i < girth.length - 1; i++) for (let k = 0; k < 4; k++) {
  const [a, b, c, d] = [max27(0, i - 1), i, i + 1, min27(girth.length - 1, i + 2)].map((j) => girth[j]), t = k / 4;
  line2.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
}
line2.push(girth[girth.length - 1]);
var wide = (y) => {
  let i = 1;
  while (i < line2.length - 1 && line2[i][0] < y) i++;
  const [a, b] = [line2[i - 1], line2[i]];
  return a[1] + (b[1] - a[1]) * clamp3((y - a[0]) / (b[0] - a[0]));
};
var at = (a, y) => {
  const r = wide(y), c = cos24(a), low = 1 - smooth3(0.3, 0.47, y);
  return [sin24(a) * r, y, c * r * (1.03 + low * (c < 0 ? 0.42 : 0.16)) + 0.086 * smooth3(0.24, 0.5, y) - 0.03];
};
function skin3(a, y, lift = 0) {
  const p = at(a, y), q = at(a + 0.02, y), r = at(a - 0.02, y), s = at(a, min27(0.66, y + 4e-3)), t = at(a, max27(0.114, y - 4e-3));
  const u = [q[0] - r[0], q[1] - r[1], q[2] - r[2]], v = [s[0] - t[0], s[1] - t[1], s[2] - t[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = hypot24(...n);
  n = l > 1e-9 ? n.map((k) => k / l) : [0, y > 0.4 ? 1 : -1, 0];
  return [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift, ...n];
}
function patch(m, a, y, wideA, high, { lift = 5e-3, sides: sides3 = 28, tone = () => 0, shape = () => 1, more, rings = [0.3, 0.6, 0.84, 0.96, 1] } = {}) {
  let last = null;
  const middle = m.dot(...skin3(a, y, lift), tone(0, 0), more);
  for (const q of rings) {
    const now = Array.from({ length: sides3 }, (_, i) => {
      const w = i / sides3 * PI22 * 2, k = q * shape(w), up = q === 1 ? -3e-3 : lift * (1 - 0.45 * q ** 6);
      return m.dot(...skin3(a + cos24(w) * wideA * k, y + sin24(w) * high * k, up), tone(q, w), more);
    });
    for (let i = 0; i < sides3; i++) {
      const j = (i + 1) % sides3;
      if (last) m.quad(last[i], now[i], now[j], last[j]);
      else m.tri(middle, now[i], now[j]);
    }
    last = now;
  }
}
function feather(m, a, y, w, l, t0, t1, base) {
  const r = max27(0.02, wide(y)), k = w / r, put = (x, h, up, t) => m.dot(...skin3(a + x * k, y + h * l, base + up), t);
  const c = put(0, -0.02, 4e-3, t0 + (t1 - t0) * 0.25), rim2 = [[0, 0.5, 0, t0], [-0.36, 0.34, 0, t0], [-0.5, 0, 3e-3, t0 + (t1 - t0) * 0.4], [-0.36, -0.32, 6e-3, t1], [0, -0.5, 75e-4, t1], [0.36, -0.32, 6e-3, t1], [0.5, 0, 3e-3, t0 + (t1 - t0) * 0.4], [0.36, 0.34, 0, t0]].map((o) => put(...o));
  for (let i = 0; i < 8; i++) m.tri(c, rim2[i], rim2[(i + 1) % 8]);
}
function strap(m, y, half, lift, n = 44) {
  let last = null;
  for (let i = 0; i <= n; i++) {
    const a = i / n * PI22 * 2, h = y(a), now = [[-1, -2e-3], [-0.82, lift], [0.82, lift], [1, -2e-3]].map(([k, up], j) => m.dot(...skin3(a, h + k * half, up), j % 3 ? 0.15 : 0.7));
    if (last) for (let j = 0; j < 3; j++) m.quad(last[j], now[j], now[j + 1], last[j + 1]);
    last = now;
  }
}
function stripe(m, points, lift = 65e-4, tone = 0) {
  let last = null;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i], a = points[max27(0, i - 1)], b = points[min27(n - 1, i + 1)], r = wide(p[1]);
    let u = (b[0] - a[0]) * r, v = b[1] - a[1];
    const l = hypot24(u, v) || 1;
    u /= l;
    v /= l;
    const now = [[-1, -2e-3], [-0.7, lift], [0.7, lift], [1, -2e-3]].map(([k, up]) => m.dot(...skin3(p[0] - v * k * p[2] / r, p[1] + u * k * p[2], up), tone));
    if (last) for (let j = 0; j < 3; j++) m.quad(last[j], now[j], now[j + 1], last[j + 1]);
    last = now;
  }
}
var along6 = (list, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n * (list.length - 1), k = min27(list.length - 2, Math.floor(t)), f = t - k, [a, b, c, d] = [max27(0, k - 1), k, k + 1, min27(list.length - 1, k + 2)].map((j) => list[j]);
  return b.map((_2, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3));
});
function quill(m, p, dir, side, up, length2, width, t0, t1, bow = 0) {
  const put = (l, w, h, t) => {
    const k = bow * l * l * length2;
    return m.dot(...[0, 1, 2].map((i) => p[i] + dir[i] * l * length2 + side[i] * w * width + up[i] * (h * width - k)), ...[0, 1, 2].map((i) => up[i] + side[i] * w * 0.5 + dir[i] * bow * l), t0 + (t1 - t0) * t);
  };
  const rows = [[0, 0.24, 0], [0.4, 0.46, 0.1], [0.78, 0.5, 0.35], [0.92, 0.36, 0.8]].map(([l, w, t]) => [put(l, -w, 0, t), put(l, 0, 0.09, t * 0.8), put(l, w, 0, t)]), end = put(1, 0, 0.02, 1);
  const n = m.p, tri = (a, b, c) => {
    const v = (i, k) => n[i * 3 + k], u = [0, 1, 2].map((k) => v(b, k) - v(a, k)), w = [0, 1, 2].map((k) => v(c, k) - v(a, k)), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (x[0] * up[0] + x[1] * up[1] + x[2] * up[2] < 0) m.tri(a, c, b);
    else m.tri(a, b, c);
  };
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
    tri(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1]);
    tri(rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
  }
  for (let k = 0; k < 2; k++) tri(rows[3][k], rows[3][k + 1], end);
}
function bean(m, x, y, z, rx, ry, rz, { sides: sides3 = 14, rows = 8, tone = () => 0, more } = {}) {
  let last = null;
  for (let j = 0; j <= rows; j++) {
    const e = -PI22 / 2 + j / rows * PI22, now = [];
    for (let i = 0; i <= sides3; i++) {
      const w = i / sides3 * PI22 * 2, s = [cos24(e) * sin24(w), sin24(e), cos24(e) * cos24(w)];
      now.push(m.dot(x + s[0] * rx, y + s[1] * ry, z + s[2] * rz, s[0] / rx, s[1] / ry, s[2] / rz, tone(s[1], w), more));
    }
    if (last) for (let i = 0; i < sides3; i++) {
      if (j > 1) m.tri(last[i], last[i + 1], now[i + 1]);
      if (j < rows) m.tri(last[i], now[i + 1], now[i]);
    }
    last = now;
  }
}
var EYES = 0.533;
var EYE = 0.6;
var parts = {
  body(m) {
    const sides3 = 32, rows = line2.filter((_, i) => i % 2 === 0);
    let last = null;
    m.color("wood", "dark");
    rows.forEach(([y], j) => {
      const now = Array.from({ length: sides3 + 1 }, (_, i) => {
        const a = i / sides3 * PI22 * 2, p = skin3(a, y);
        if (j === 0 || j === rows.length - 1) p.splice(3, 3, 0, j ? 1 : -1, 0);
        return m.dot(...p, 0.05 + 0.34 * smooth3(0.578, 0.6, y) + 0.1 * smooth3(0.3, -0.9, cos24(a)) * smooth3(0.42, 0.52, y));
      });
      if (last) for (let i = 0; i < sides3; i++) {
        if (j > 1) m.tri(last[i], last[i + 1], now[i + 1]);
        if (j < rows.length - 1) m.tri(last[i], now[i + 1], now[i]);
      }
      last = now;
    });
    m.color("wood", "stem");
    for (let j = 0; j < 9; j++) {
      const y = 0.164 + j * 0.034, step = 0.05 / wide(y), front = j < 7 ? 0.95 : 1.3, n = Math.round((PI22 * 2 - front * 2) / step);
      for (let i = 0; i < n; i++) feather(m, front + (i + 0.5 + j % 2 * 0.5) / (n + 0.5) * (PI22 * 2 - front * 2), y, 0.053, 0.062, 0.02, 0.5, 0);
    }
    m.color("stem", "wood");
    patch(m, 0, 0.256, 1.1, 0.132, { lift: 85e-4, sides: 40, rings: [0.2, 0.4, 0.58, 0.74, 0.87, 0.96, 1], shape: (w) => 1 - 0.1 * abs24(cos24(w)) ** 6 });
    for (let j = 0; j < 6; j++) {
      const y = 0.166 + j * 0.035, reach2 = 1 * sqrt18(max27(0, 1 - ((y - 0.256) / 0.132) ** 2)) - 0.1, step = 0.043 / wide(y), n = max27(1, Math.round(reach2 * 2 / step));
      for (let i = 0; i < n; i++) feather(m, (n > 1 ? (i + 0.5) / n - 0.5 : 0) * 2 * reach2, y, 0.04, 0.046, 0, 0.42, 85e-4);
    }
    m.color("stem", "wood");
    patch(m, 0, 0.455, 0.6, 0.034, { lift: 55e-4, sides: 26, tone: (q, w) => 0.08 + 0.2 * clamp3(-sin24(w)) * q, shape: (w) => 1 - 0.2 * Math.exp(-(((w - PI22 / 2) / 0.5) ** 2)) });
    m.color("stem", "wood");
    for (const s of [1, -1]) patch(m, s * (EYE + 0.05), EYES - 5e-3, 0.4, 0.039, { lift: 55e-4, sides: 26, tone: (q, w) => 0.06 + 0.16 * clamp3(-sin24(w)) * q });
    m.color("stem", "wood");
    for (const s of [1, -1]) stripe(m, along6([[s * 0.15, 0.556, 2e-3], [s * 0.36, 0.578, 62e-4], [s * 0.72, 0.587, 78e-4], [s * 1.15, 0.571, 66e-4], [s * 1.55, 0.542, 45e-4], [s * 1.85, 0.518, 12e-4]].sort((a, b) => a[0] - b[0]), 20), 55e-4, 0.05);
    const lip = at(0, 0.498)[2];
    m.color("wood", "glow").tube([[0, 0.505, lip - 0.012], [0, 0.505, lip + 0.018], [0, 0.498, lip + 0.043], [0, 0.483, lip + 0.058]], (t) => 0.0265 * sqrt18(1 - t * 0.985), 12, { flat: 0.84, tone: (t, w) => 0.66 + 0.1 * sin24(w) });
    m.tube([[0, 0.488, lip - 0.01], [0, 0.483, lip + 0.016], [0, 0.476, lip + 0.036]], (t) => 0.018 * sqrt18(1 - t * 0.97), 10, { flat: 0.7, tone: () => 0.4 });
    const fan = (n, spread, y, z, length2, width, t0, t1, tip) => {
      for (let i = 0; i < n; i++) {
        const w = (i - (n - 1) / 2) * spread, d = [sin24(w), tip - 0.05 * abs24(w), -cos24(w)], l = hypot24(...d), dir = d.map((v) => v / l), side = [cos24(w), 0, sin24(w)], up2 = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]].map((v, k, u) => u[1] < 0 ? -v : v);
        quill(m, [sin24(w) * 0.06, y + 22e-4 * (i % 2), z], dir, side, up2, length2 * (1 - 0.12 * abs24(w)), width, t0, t1);
      }
    };
    m.color("wood", "dark");
    fan(7, 0.2, 0.226, -0.212, 0.15, 0.056, 0.2, 0.5, -0.1);
    m.color("wood", "stem");
    fan(6, 0.22, 0.246, -0.206, 0.105, 0.054, 0.02, 0.5, -0.06);
    const R = 0.054, L = 0.146, y0 = 0.4, back = at(PI22, y0), slope2 = skin3(PI22, y0), up = R + 9e-3;
    m.push().move(0, y0 + slope2[4] * up, back[2] + slope2[5] * up).turnZ(PI22 / 2);
    m.color("roof", "roofLight").lathe([[0.02, -L + 4e-3], [R * 0.86, -L, 1], [R, -L + 8e-3], [R, -0.112, 1], [R, -0.086, 1], [R, 0.086, 1], [R, 0.112, 1], [R, L - 8e-3], [R * 0.86, L, 1], [0.02, L - 4e-3]], 22, { tone: (y, r, a) => 0.12 + 0.1 * sin24(a * 2 + 1), wave: (a) => 1 + 0.02 * sin24(a * 3) });
    m.color("stem", "wallDeep");
    for (const y of [-0.099, 0.099]) m.lathe([[R - 4e-3, y - 0.0125], [R + 35e-4, y - 0.0115, 1], [R + 35e-4, y + 0.0115, 1], [R - 4e-3, y + 0.0125]], 22, { tone: () => 0.1, wave: (a) => 1 + 0.02 * sin24(a * 3) });
    m.color("trunk", "dark");
    for (const y of [-0.052, 0.052]) m.lathe([[R - 4e-3, y - 0.0115], [R + 6e-3, y - 95e-4, 1], [R + 6e-3, y + 95e-4, 1], [R - 4e-3, y + 0.0115]], 22, { tone: () => 0.45, wave: (a) => 1 + 0.02 * sin24(a * 3) });
    m.color("stem", "wallDeep");
    for (const s of [-1, 1]) m.tube(Array.from({ length: 23 }, (_, i) => {
      const w = i * 0.52 + 0.8, r = 0.045 - 17e-4 * i;
      return [cos24(w) * r, s * (L + 5e-4), sin24(w) * r];
    }), () => 45e-4, 5, { cap: false, tone: () => 0.25 });
    m.pop();
    m.color("trunk", "dark");
    strap(m, (a) => 0.325 + 0.06 * sin24(a) - 0.012 * cos24(a), 0.0115, 0.0195);
    m.color("metal", "white");
    patch(m, 0.12, 0.32, 0.105, 0.019, { lift: 0.0245, sides: 14, tone: (q) => 0.55 * (1 - q), rings: [0.55, 0.9, 1] });
  },
  eyes(m) {
    m.push().move(0, -EYES, 0);
    for (const s of [1, -1]) {
      m.color("dark", "shade");
      patch(m, s * EYE, EYES, 0.158, 0.0285, { lift: 0.0125, sides: 20, tone: (q, w) => 0.1 + 0.35 * clamp3(-sin24(w)) * q, rings: [0.5, 0.8, 0.95, 1] });
      m.color("white", "glow");
      patch(m, s * EYE - 0.045, EYES + 0.011, 0.056, 85e-4, { lift: 0.0165, sides: 10, rings: [0.7, 1], more: { glow: 0.5 } });
    }
    m.pop();
  },
  // the feather on its head: a stalk, and a drop that curls forward
  stalk(m) {
    m.color("roof", "dark").tube([[0, -0.012, 0], [0, 0.028, 0], [0, 0.068, 0]], (t) => 0.0125 - 2e-3 * t, 9, { cap: false, tone: (t) => 0.4 - 0.25 * t });
  },
  curl(m) {
    const n = 16, path = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, w = t * 2.55;
      return [0, 0.092 * sin24(w * 0.78) - 0.01 * t * t, 0.07 * (1 - cos24(w))];
    });
    m.color("roof", "glow").tube(path, (t) => 98e-4 * (1 - t) + 0.033 * max27(0, sin24(PI22 * t ** 1.55)) ** 0.8, 12, { flat: 0.74, tone: (t) => 0.8 * smooth3(0.4, 0.92, t), more: (t) => ({ glow: 0.5 * smooth3(0.45, 1, t), open: 1 }) });
  },
  boot(m) {
    m.color("roofAlt", "dark").tube([[0, 0.085, -8e-3], [0, 0.05, -8e-3], [0, 0.028, -6e-3]], (t) => 0.03 + 5e-3 * t, 12, { tone: () => 0.12 });
    m.color("stem", "wallDeep").lathe([[0.024, 0.08], [0.036, 0.074], [0.039, 0.084], [0.036, 0.095], [0.024, 0.096]], 12, { tone: () => 0.15 });
    m.color("roofAlt", "dark").push().move(0, 0.034, 0.02).scale(0.044, 0.034, 0.07).lathe([[0, -0.86], [0.86, -0.86, 1], [1, -0.5], [0.98, 0], [0.76, 0.6], [0.36, 0.92], [0, 1]], 16, { tone: () => 0.05 }).pop();
    m.color("dark", "trunk").push().move(0, 0, 0.02).scale(0.047, 1, 0.074).lathe([[0, 0], [1, 0, 1], [1, 9e-3, 1], [0, 95e-4]], 16, { tone: () => 0.35 }).pop();
  },
  leg(m) {
    m.color("wood", "glow").tube([[0, 0, 0], [0, 0.05, 0], [0, 0.1, 0]], (t) => 0.0135 + 4e-3 * t, 8, { cap: false, tone: () => 0.5 });
  },
  // hangs down from the shoulder; thin from side to side
  wing(m) {
    m.color("wood", "dark");
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
      const w = 0.04 + i * 0.2;
      quill(m, [s * (2e-3 + 24e-4 * i), -0.05 - 8e-3 * i, 0.026 - 0.015 * i], [0, -cos24(w), -sin24(w)], [0, -sin24(w), cos24(w)], [s, 0, 0], 0.168 - 0.012 * i, 0.046, 0.22, 0.48);
    }
    m.color("wood", "stem");
    bean(m, 0, -0.066, -2e-3, 0.02, 0.088, 0.054, { tone: (y) => 0.02 + 0.1 * clamp3(-y) });
    for (const s of [1, -1]) for (let j = 0; j < 4; j++) for (let i = 0; i < (j % 2 ? 2 : 3) + (j < 2 ? 1 : 0); i++) {
      const n = (j % 2 ? 2 : 3) + (j < 2 ? 1 : 0), y = -0.128 + j * 0.032, z = (i - (n - 1) / 2) * 0.027 - 4e-3, e = sqrt18(max27(0.03, 1 - ((y + 0.076) / 0.088) ** 2 - ((z + 2e-3) / 0.054) ** 2)), x = s * (0.02 * e + 25e-4);
      quill(m, [x - s * 2e-3, y + 0.036, z], [s * 0.06, -0.998, 0], [0, 0, 1], [s, 0.05, 0], 0.052, 0.034, 0.02, 0.55);
    }
  },
  // what there is to find: a dandelion head full of light
  light(m) {
    m.color("star", "sun");
    bean(m, 0, 0, 0, 0.02, 0.02, 0.02, { sides: 8, rows: 5, more: { glow: 1, thin: 0.5, open: 1 } });
    const n = 30, more = { glow: 0.85, thin: 0.9, open: 1 };
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, r = sqrt18(1 - y * y), a = i * 2.399963, d = [cos24(a) * r, y, sin24(a) * r], h = abs24(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
      const l = hypot24(...u);
      u = u.map((k) => k / l);
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], far3 = 0.066 + 6e-3 * (i % 3);
      const on = (k, x, z) => [0, 1, 2].map((j) => d[j] * k + u[j] * x + v[j] * z), dot2 = (p, t) => m.dot(...p, ...d, t, more);
      m.tri(dot2(on(0.016, 3e-3, 0), 0.6), dot2(on(0.016, -3e-3, 0), 0.6), dot2(on(far3, 0, 0), 0.2));
      for (let k = 0; k < 5; k++) {
        const w = k / 5 * PI22 * 2 + i, c = cos24(w), s = sin24(w);
        m.tri(dot2(on(far3, 0, 0), 0.1), dot2(on(far3 + 0.013, (c * 0.92 - s * 0.2) * 0.026, (s * 0.92 + c * 0.2) * 0.026), 0), dot2(on(far3 + 0.013, (c * 0.92 + s * 0.2) * 0.026, (s * 0.92 - c * 0.2) * 0.026), 0));
      }
    }
  }
};
var finished5 = [];
function traveler(i) {
  if (!finished5[i]) {
    const m = new Model(`traveler ${i}`);
    m.plain = true;
    Object.values(parts)[i](m);
    finished5[i] = m.done();
  }
  return finished5[i];
}
var PARTS = Object.fromEntries(Object.keys(parts).map((name, i) => [name, `traveler ${i}`]));

// src/core/models.js
var plants = new Set(plantKinds);
var creatures = new Set(creatureKinds);
var isSmall = (name) => small.has(name.slice(0, name.indexOf(" ")));
var small = /* @__PURE__ */ new Set(["tuft", "daisy", "tulip", "bell", "reed", "shell", "lilypad", ...Object.keys(groundMakers)]);
function modelOf(name, rich = 1) {
  const [kind, a] = name.split(" ");
  if (plants.has(kind)) return plant(kind, Number(a) || 0, rich);
  if (creatures.has(kind)) return creature(kind, Number(a) || 0, rich);
  if (kind === "bridge" || kind === "pier") return prop(`${kind} ${a}`);
  if (kind === "traveler") return traveler(Number(a) || 0);
  return prop(kind, Number(a) || 0);
}
var girth2 = {
  leafy: { wide: 0.86, from: 0.86, shapes: 4 },
  blossom: { wide: 1.05, from: 0.92, shapes: 4 },
  pine: { wide: 0.95, from: 0.3, shapes: 4 },
  poplar: { wide: 0.48, from: 0.42, shapes: 3 },
  palm: { wide: 1.4, from: 1.2, shapes: 4 },
  willow: { wide: 1.02, from: 0.14, shapes: 3 },
  umbrella: { wide: 1.17, from: 1.2, shapes: 4 },
  mushroom: { wide: 0.8, from: 0.7, shapes: 4 },
  cactus: { wide: 0.55, from: 0, shapes: 4 },
  curl: { wide: 0.62, from: 1, shapes: 4 },
  puff: { wide: 0.7, from: 1, shapes: 4 },
  crystal: { wide: 0.86, from: 0, shapes: 4 },
  maple: { wide: 1.12, from: 0.95, shapes: 4 },
  birch: { wide: 0.72, from: 0.9, shapes: 4 },
  fern: { wide: 1.12, from: 0.75, shapes: 3 },
  bamboo: { wide: 0.8, from: 0.6, shapes: 4 },
  baobab: { wide: 1, from: 1.5, shapes: 3 },
  tulip2: { wide: 0.6, from: 1, shapes: 4 },
  bells: { wide: 0.62, from: 0.5, shapes: 4 },
  coral: { wide: 0.95, from: 0.3, shapes: 4 },
  banana: { wide: 1.12, from: 0.75, shapes: 3 },
  bare: { wide: 0.95, from: 0.9, shapes: 4 },
  sunflower: { wide: 0.66, from: 0.9, shapes: 4 },
  plume: { wide: 0.85, from: 0.2, shapes: 3 },
  wisteria: { wide: 1.12, from: 0.75, shapes: 4 },
  dragontree: { wide: 1.2, from: 1.7, shapes: 3 },
  sequoia: { wide: 0.9, from: 1.4, shapes: 3 },
  mangrove: { wide: 0.96, from: 0.9, shapes: 3 },
  apple: { wide: 1, from: 0.86, shapes: 4 },
  yucca: { wide: 0.86, from: 0.6, shapes: 4 },
  lampion: { wide: 0.72, from: 0.5, shapes: 3 },
  lupin: { wide: 0.72, from: 0.1, shapes: 5 },
  agave: { wide: 0.78, from: 0, shapes: 4 },
  spiral: { wide: 0.46, from: 0.15, shapes: 3 },
  fanpalm: { wide: 1.45, from: 1.3, shapes: 3 },
  calla: { wide: 0.66, from: 0.4, shapes: 4 },
  bush: { wide: 0.6, from: 0, shapes: 3 },
  rock: { wide: 0.5, from: 0, shapes: 5 }
};
var room = Object.fromEntries(Object.entries({ ...buildings, ...wonders }).map(([k, b]) => [k, b.room]));

// src/core/outlines.js
var LAYERS = 8;
var outlines = {
  "leafy 0": [-0.1, 0.325, 0.01, 0, 0.2, -0.03, -0.01, 0.12, -0.05, 0.08, 0.7, -0.02, 0, 0.87, 0.04, 0, 0.9, 0.08, -0.04, 0.75, 0.05, 0, 0.57, 0.04, -0.07, 0.35],
  "leafy 1": [-0.1, 0.321, 0, 0, 0.19, 0.01, 0.01, 0.13, 0.03, 0.01, 0.71, -0.01, 0.02, 0.91, -0.03, -0.01, 0.97, -0.07, -0.02, 0.84, -0.08, -0.05, 0.61, -0.17, 0.08, 0.39],
  "leafy 2": [-0.1, 0.327, 0, 0, 0.2, -0.08, -0.01, 0.13, -0.16, 0, 0.69, -0.11, -0.02, 0.88, -0.09, -0.04, 0.93, -0.07, -0.04, 0.83, -0.17, -0.03, 0.64, -0.23, -0.06, 0.39],
  "leafy 3": [-0.1, 0.33, 0, 0, 0.19, 0.03, 0, 0.12, 0.19, 0.01, 0.77, 0.13, 0.04, 0.88, 0.08, 0.04, 0.89, 0.07, 0, 0.77, 0.12, 0.02, 0.53, 0.17, -0.01, 0.41],
  "blossom 0": [-0.1, 0.257, 0, 0, 0.2, -0.04, 0.01, 0.17, -0.13, 0, 0.12, -0.11, -0.01, 0.26, -0.06, -0.03, 1, -0.07, -0.03, 1.05, -0.07, -0.01, 0.99, -0.14, -0.03, 0.6],
  "blossom 1": [-0.1, 0.26, -0.01, 0, 0.2, -0.03, 0.01, 0.16, -0.1, -0.01, 0.11, 0.11, 0.03, 0.6, -0.02, -0.01, 1.03, -0.02, -0.02, 1.14, -0.06, -0.01, 1.03, -0.01, -0.12, 0.58],
  "blossom 2": [-0.1, 0.258, -0.01, 0, 0.2, -0.04, 0.01, 0.17, -0.12, -0.01, 0.12, -0.17, 0.24, 0.5, -0.11, 0.01, 1.08, -0.1, 0.03, 1.09, -0.08, 0.03, 1.05, -0.05, -0.08, 0.74],
  "blossom 3": [-0.1, 0.256, 0.01, 0, 0.2, 0.03, 0.01, 0.16, 0.11, -0.01, 0.11, -0.15, -0.15, 0.55, 0.09, -0.06, 1.04, 0.05, -0.02, 1.14, 0.1, -0.03, 1.09, 0.2, -0.1, 0.76],
  "pine 0": [-0.1, 0.345, 0.01, 0.05, 0.96, 0.03, 0.05, 0.93, 0.02, 0.01, 0.74, 0.02, -0.01, 0.63, 0, 0.03, 0.49, -0.01, -0.02, 0.41, 0, 0, 0.24, 0, 0, 0.07],
  "pine 1": [-0.1, 0.345, -0.02, 0, 1.01, -0.02, 0.02, 0.99, 0.02, 0.02, 0.85, -0.04, 0.01, 0.62, 0, 0.02, 0.5, 0.02, -0.03, 0.39, 0.01, -0.01, 0.24, 0, 0, 0.07],
  "pine 2": [-0.1, 0.345, -0.04, 0.01, 0.97, -0.05, 0.02, 0.95, 0.01, 0.02, 0.84, 0.02, 0.02, 0.61, 0.04, 0, 0.52, 0, 0, 0.4, 0.01, 0.03, 0.24, 0, 0, 0.07],
  "pine 3": [-0.1, 0.345, 0, 0.05, 0.92, 0, 0.04, 0.9, 0, 0.03, 0.77, 0, 0.02, 0.6, 0, 0.03, 0.45, 0.02, 0.01, 0.43, 0.01, 0.01, 0.24, 0, 0, 0.07],
  "poplar 0": [-0.1, 0.41, 0, 0, 0.13, -0.02, -0.02, 0.43, 0, -0.01, 0.48, -0.01, 0.01, 0.49, -0.03, 0.01, 0.46, -0.05, -0.01, 0.42, -0.05, 0.03, 0.4, -0.03, 0, 0.32],
  "poplar 1": [-0.1, 0.419, 0, 0, 0.13, 0, -0.03, 0.46, 0, 0.01, 0.46, 0.03, -0.01, 0.48, 0.04, 0, 0.46, 0.05, 0.01, 0.41, 0.04, 0.01, 0.36, 0.05, 0.01, 0.3],
  "poplar 2": [-0.1, 0.418, 0, 0, 0.13, 0.02, 0, 0.45, -0.02, 0, 0.47, -0.01, 0, 0.47, -0.01, 0, 0.46, 0, 0.01, 0.41, 0.01, -0.03, 0.36, 0, 0.01, 0.3],
  "palm 0": [-0.1, 0.297, 0, 0, 0.15, 0.02, -0.04, 0.13, 0.04, -0.09, 0.12, 0.07, -0.15, 0.12, 0.1, -0.21, 0.12, 0.19, -0.4, 0.97, 0.21, -0.43, 0.97, 0.22, -0.41, 0.93],
  "palm 1": [-0.1, 0.294, 0, 0, 0.15, 0.05, -0.01, 0.13, 0.1, -0.03, 0.12, 0.15, -0.05, 0.12, 0.22, -0.08, 0.12, 0.55, -0.15, 0.96, 0.47, -0.16, 0.91, 0.51, -0.2, 0.86],
  "palm 2": [-0.1, 0.308, 0, 0, 0.15, 0.04, 0.01, 0.13, 0.09, 0.03, 0.12, 0.15, 0.05, 0.11, 0.21, 0.07, 0.11, 0.49, 0.14, 0.93, 0.44, 0.19, 0.98, 0.4, 0.21, 0.9],
  "palm 3": [-0.1, 0.287, 0, 0, 0.15, 0.03, 0.04, 0.13, 0.07, 0.09, 0.13, 0.11, 0.15, 0.13, 0.15, 0.21, 0.12, 0.37, 0.44, 0.95, 0.31, 0.42, 0.9, 0.3, 0.42, 0.87],
  "willow 0": [-0.1, 0.28, -0.01, 0, 0.26, 0, -0.1, 0.96, 0, 0.01, 0.96, 0.01, 0.01, 0.97, 0.01, -0.02, 1.02, -0.01, -0.04, 1.04, -0.03, -0.02, 0.88, -0.03, -0.02, 0.66],
  "willow 1": [-0.1, 0.28, -0.01, 0, 0.26, -0.02, 0.36, 0.99, -0.01, 0.02, 0.99, 0, 0.01, 0.97, -0.01, 0, 0.97, 0, -0.02, 0.99, 0.05, -0.03, 0.91, 0, -0.02, 0.66],
  "willow 2": [-0.1, 0.28, -0.01, 0, 0.26, -0.01, 0.29, 1.01, 0, -0.02, 1.02, 0.02, -0.02, 1.04, 0.01, -0.03, 1.04, 0.01, -0.05, 1.01, 0.02, 0, 0.88, 0, 0.01, 0.61],
  "umbrella 0": [-0.1, 0.288, -0.01, 0, 0.19, 0.03, -0.01, 0.11, 0.01, -0.04, 0.11, -0.08, -0.06, 0.27, -0.43, -0.14, 0.82, -0.12, -0.16, 1.18, 0.11, -0.1, 0.98, 0.07, 0.14, 0.6],
  "umbrella 1": [-0.1, 0.285, -0.01, 0, 0.19, 0.06, 0, 0.11, 0.08, -0.01, 0.09, 0.09, -0.1, 0.25, 0.21, -0.41, 0.72, 0.21, -0.17, 1.12, 0.12, 0.03, 1.01, -0.17, 0.06, 0.65],
  "umbrella 2": [-0.1, 0.287, 0, 0, 0.18, 0.02, 0.02, 0.12, 0, 0.05, 0.1, -0.09, 0.01, 0.27, -0.48, -0.22, 0.81, -0.09, -0.17, 1.2, 0.13, -0.1, 0.9, 0.1, 0.15, 0.67],
  "umbrella 3": [-0.1, 0.289, 0, 0, 0.18, -0.02, 0, 0.11, -0.05, -0.02, 0.1, -0.11, -0.05, 0.26, -0.42, -0.15, 0.82, -0.1, -0.2, 1.13, 0.15, -0.12, 0.92, 0.09, 0.13, 0.58],
  "mushroom 0": [-0.1, 0.218, 0.01, 0, 0.22, 0.01, 0, 0.18, 0.03, 0.01, 0.16, 0.05, 0.02, 0.15, 0.07, 0.03, 0.14, 0.12, 0.06, 0.68, 0.11, 0.05, 0.71, 0.08, 0.04, 0.6],
  "mushroom 1": [-0.1, 0.173, 0, 0, 0.18, 0, 0, 0.15, -0.01, 0, 0.13, -0.02, -0.01, 0.12, -0.03, -0.01, 0.11, -0.05, -0.02, 0.58, -0.04, -0.01, 0.59, -0.02, -0.02, 0.5],
  "mushroom 2": [-0.1, 0.212, 0, 0, 0.24, 0.01, 0, 0.2, 0.02, 0, 0.17, 0.03, 0.01, 0.15, 0.03, 0.01, 0.14, 0.06, 0.02, 0.77, 0.05, 0.02, 0.76, 0.04, 0.01, 0.61],
  "mushroom 3": [-0.1, 0.191, 0, 0, 0.21, 0, 0, 0.18, -0.01, 0, 0.15, -0.02, -0.01, 0.14, -0.03, -0.01, 0.12, -0.03, -0.01, 0.68, -0.03, -0.01, 0.68, -0.02, -0.01, 0.55],
  "cactus 0": [-0.1, 0.182, 0, 0, 0.16, 0, 0, 0.16, 0, 0, 0.17, 0.01, 0.12, 0.3, -0.04, 0.02, 0.46, -0.06, 0, 0.49, -0.06, 0, 0.49, -0.06, -0.02, 0.46],
  "cactus 1": [-0.1, 0.191, 0.01, 0, 0.18, 0.01, 0, 0.19, 0.02, 0.02, 0.28, 0.09, 0.11, 0.35, 0.1, 0.11, 0.36, 0.1, 0.11, 0.36, 0.08, 0.1, 0.35, 0.01, 0, 0.19],
  "cactus 2": [-0.1, 0.209, 0.01, 0, 0.18, 0.01, 0, 0.19, 0.01, 0, 0.2, 0.17, -0.01, 0.37, 0.18, -0.02, 0.38, 0.18, -0.02, 0.38, 0.18, -0.02, 0.38, 0.16, 0, 0.36],
  "cactus 3": [-0.1, 0.195, 0.01, 0, 0.18, 0.01, 0, 0.19, 0.01, -0.02, 0.29, -0.02, -0.07, 0.52, -0.03, -0.07, 0.55, -0.03, -0.07, 0.55, -0.03, -0.07, 0.55, 0.01, 0, 0.2],
  "curl 0": [-0.1, 0.258, 0, 0, 0.12, 0, -0.01, 0.1, -0.01, -0.04, 0.1, -0.01, -0.07, 0.09, -0.04, -0.13, 0.16, 0.05, 0.09, 0.42, 0.04, 0.11, 0.46, 0.02, 0.1, 0.4],
  "curl 1": [-0.1, 0.309, 0, 0, 0.12, 0, 0.01, 0.1, 0, 0.04, 0.1, 0.01, 0.07, 0.09, 0.03, 0.11, 0.15, -0.02, -0.05, 0.34, -0.02, -0.1, 0.48, -0.02, -0.09, 0.45],
  "curl 2": [-0.1, 0.279, 0, 0, 0.12, 0.01, 0, 0.1, 0.04, 0.01, 0.1, 0.07, 0.03, 0.09, 0.12, 0.07, 0.15, -0.1, -0.07, 0.41, -0.11, -0.06, 0.49, -0.09, -0.03, 0.4],
  "curl 3": [-0.1, 0.284, 0, 0, 0.12, 0, -0.01, 0.1, -0.01, -0.04, 0.1, -0.01, -0.08, 0.09, -0.03, -0.12, 0.14, 0.04, 0.13, 0.47, 0.04, 0.16, 0.52, 0.03, 0.15, 0.46],
  "puff 0": [-0.1, 0.323, 0.04, 0.01, 0.58, -0.02, 0, 0.05, -0.04, 0, 0.05, -0.07, 0, 0.05, -0.09, 0.11, 0.21, -0.17, -0.02, 0.51, -0.17, -0.01, 0.52, -0.16, 0, 0.49],
  "puff 1": [-0.1, 0.295, 0, 0, 0.55, 0.02, 0, 0.05, 0.06, 0, 0.06, 0.11, 0, 0.06, 0.25, -0.04, 0.39, 0.25, 0.01, 0.53, 0.24, 0, 0.53, 0.24, -0.01, 0.49],
  "puff 2": [-0.1, 0.288, 0.03, 0, 0.51, -0.01, 0, 0.04, -0.02, 0, 0.04, -0.04, 0, 0.04, -0.06, 0, 0.41, -0.06, 0.01, 0.54, -0.08, 0.02, 0.55, -0.06, 0, 0.48],
  "puff 3": [-0.1, 0.289, -0.02, -0.04, 0.58, -0.02, 0, 0.05, -0.04, 0, 0.05, -0.07, 0, 0.05, -0.16, 0, 0.38, -0.17, 0.01, 0.54, -0.16, 0, 0.55, -0.18, 0, 0.49],
  "crystal 0": [-0.1, 0.237, 0.04, 0, 0.56, 0.05, -0.02, 0.67, 0.05, -0.03, 0.79, 0.06, -0.13, 0.8, 0.06, -0.14, 0.81, -0.03, -0.03, 0.27, -0.03, -0.03, 0.25, -0.03, -0.03, 0.13],
  "crystal 1": [-0.1, 0.263, 0.01, 0.04, 0.48, 0.05, 0.03, 0.6, 0.09, -0.02, 0.65, 0.27, -0.17, 0.59, 0.13, -0.22, 0.48, 0.01, -0.02, 0.22, 0.02, -0.02, 0.21, 0.02, -0.01, 0.11],
  "crystal 2": [-0.1, 0.185, -0.02, -0.03, 0.48, -0.04, -0.03, 0.55, -0.05, -0.06, 0.57, -0.03, -0.11, 0.6, -0.03, -0.14, 0.6, 0.14, -0.18, 0.5, 0.01, 0.05, 0.23, 0, 0.08, 0.11],
  "crystal 3": [-0.1, 0.247, -0.03, 0.02, 0.57, -0.04, 0.04, 0.71, -0.09, 0.06, 0.76, -0.16, 0.11, 0.68, -0.04, 0.06, 0.23, -0.04, 0.07, 0.24, -0.05, 0.06, 0.22, -0.07, 0.05, 0.11],
  "maple 0": [-0.1, 0.299, -0.02, 0, 0.25, 0.03, 0, 0.12, 0.02, 0.01, 0.23, 0.13, 0.03, 1.19, 0.01, -0.04, 1.27, -0.02, 0.06, 1.23, -0.08, 0.02, 1.19, 0.05, 0.09, 0.57],
  "maple 1": [-0.1, 0.299, -0.01, 0, 0.25, 0, 0.01, 0.13, 0, 0.01, 0.25, 0.03, -0.03, 1.18, 0, -0.04, 1.28, 0.01, 0, 1.17, -0.11, -0.01, 0.98, 0.12, 0.09, 0.61],
  "maple 2": [-0.1, 0.298, -0.02, 0, 0.24, 0.01, 0.01, 0.12, 0.04, 0, 0.25, 0.07, -0.11, 1.08, 0.12, -0.07, 1.23, -0.01, 0.03, 1.28, -0.15, 0.13, 0.93, -0.02, 0.02, 0.58],
  "maple 3": [-0.1, 0.302, -0.02, 0, 0.25, 0.04, 0.01, 0.12, 0.03, 0.02, 0.25, 0.08, 0.01, 1.14, -0.04, -0.01, 1.23, -0.1, 0, 1.26, -0.08, 0.03, 1.08, 0.09, 0.07, 0.55],
  "birch 0": [-0.1, 0.39, 0.01, 0, 0.17, -0.13, 0.15, 0.35, 0.04, -0.03, 0.58, 0.03, -0.01, 0.55, 0.01, 0.01, 0.5, 0.01, 0, 0.47, 0.04, -0.01, 0.41, 0.01, 0, 0.29],
  "birch 1": [-0.1, 0.393, 0.01, 0, 0.17, 0, 0, 0.15, -0.09, 0.02, 0.54, -0.05, 0.01, 0.53, -0.07, 0, 0.5, -0.09, 0.01, 0.47, -0.13, 0.01, 0.42, -0.09, -0.01, 0.32],
  "birch 2": [-0.1, 0.392, 0, -0.01, 0.17, -0.07, 0.08, 0.51, -0.04, -0.05, 0.57, -0.03, 0, 0.53, -0.04, 0, 0.5, -0.06, -0.01, 0.47, -0.07, -0.02, 0.42, -0.09, -0.01, 0.3],
  "birch 3": [-0.1, 0.399, 0, 0.01, 0.17, 0.02, 0, 0.52, 0.03, -0.01, 0.54, 0.03, 0, 0.52, 0.01, 0.01, 0.5, 0.04, 0, 0.47, 0.03, -0.01, 0.4, 0.01, 0.02, 0.37],
  "fern 0": [-0.1, 0.266, 0, -0.01, 0.19, 0.01, 0, 0.15, 0.04, 0, 0.14, 0.14, 0.01, 0.97, 0.14, 0.01, 0.92, 0.12, 0.01, 1.11, 0.13, 0.01, 1.01, 0.21, -0.02, 0.85],
  "fern 1": [-0.1, 0.248, -0.01, -0.01, 0.19, -0.01, 0, 0.15, -0.01, 0, 0.13, -0.01, -0.06, 0.98, -0.01, -0.04, 0.89, -0.06, -0.03, 1.1, -0.05, -0.03, 0.98, -0.02, 0.04, 0.84],
  "fern 2": [-0.1, 0.216, -0.01, -0.01, 0.19, -0.01, 0, 0.15, 0.01, 0.01, 1.02, -0.01, 0.01, 0.97, -0.1, 0.07, 1.13, -0.09, 0.06, 1.09, -0.1, 0.06, 0.93, -0.09, 0.01, 0.82],
  "bamboo 0": [-0.1, 0.373, -0.01, -0.02, 0.47, -0.02, -0.02, 0.46, 0, -0.08, 0.96, -0.08, -0.1, 0.9, 0.04, -0.09, 1.15, -0.03, -0.13, 1.19, 0.07, 0.09, 0.9, 0.16, 0.36, 0.58],
  "bamboo 1": [-0.1, 0.357, -0.04, 0.02, 0.45, -0.05, 0.03, 0.46, 0.02, 0.09, 0.92, -0.07, 0.04, 1.12, -0.06, 0.11, 1.17, -0.07, -0.08, 1.06, -0.04, -0.09, 0.97, 0.56, -0.27, 0.77],
  "bamboo 2": [-0.1, 0.356, -0.03, 0.06, 0.51, -0.04, 0.06, 0.53, -0.28, -0.18, 0.79, -0.09, 0.13, 1.12, -0.07, -0.17, 1.03, -0.08, 0.01, 1.22, 0.15, 0.16, 0.92, 0.19, 0.44, 0.74],
  "bamboo 3": [-0.1, 0.375, 0.01, -0.03, 0.47, 0.05, 0.15, 0.67, -0.19, -0.02, 0.95, 0.1, 0.05, 1.11, -0.1, -0.12, 1.13, 0.03, -0.03, 1.17, 0.05, -0.15, 0.96, 0.27, -0.1, 0.63],
  "baobab 0": [-0.1, 0.323, -0.03, -0.01, 0.48, -0.01, 0.02, 0.45, 0, 0.02, 0.45, 0.01, 0.02, 0.44, 0.01, 0.02, 0.32, -0.01, 0.04, 0.53, -0.02, -0.09, 1.28, 0.02, -0.09, 1.21],
  "baobab 1": [-0.1, 0.329, -0.02, 0, 0.47, 0, 0.03, 0.44, 0.01, 0.03, 0.43, 0.02, 0.03, 0.42, 0.03, 0.01, 0.3, -0.02, 0.01, 0.56, 0, -0.14, 1.23, -0.02, -0.15, 1.21],
  "baobab 2": [-0.1, 0.34, -0.02, 0, 0.53, 0.01, 0.04, 0.49, 0.02, 0.03, 0.48, 0.02, 0.02, 0.46, 0.03, 0, 0.32, -0.04, 0.04, 0.54, -0.14, 0.03, 1.31, -0.18, 0.02, 1.29],
  "tulip2 0": [-0.1, 0.34, 0.02, 0.02, 0.23, 0.07, 0.05, 0.86, -0.02, 0, 0.06, -0.04, 0, 0.06, -0.06, 0, 0.05, -0.08, 0, 0.19, -0.07, 0.01, 0.36, -0.06, 0.01, 0.41],
  "tulip2 1": [-0.1, 0.328, 0.02, 0.02, 0.23, 0.04, 0.03, 0.89, -0.27, -0.26, 0.41, -0.09, 0, 0.07, -0.12, 0, 0.06, -0.13, 0, 0.23, -0.13, 0.01, 0.39, -0.12, 0.01, 0.43],
  "tulip2 2": [-0.1, 0.321, 0.01, 0, 0.22, 0.14, -0.05, 0.79, 0, 0, 0.06, -0.01, 0, 0.05, -0.01, 0, 0.05, -0.01, 0, 0.21, 0, -0.01, 0.38, 0, -0.01, 0.41],
  "tulip2 3": [-0.1, 0.273, 0.01, 0, 0.16, 0.07, 0.07, 0.57, 0.06, 0.1, 0.94, -0.02, 0, 0.05, -0.03, 0, 0.07, -0.03, 0, 0.25, -0.03, 0.01, 0.37, -0.02, 0.01, 0.4],
  "bells 0": [-0.1, 0.289, -0.01, -0.04, 0.5, 0.01, 0, 0.06, 0.05, -0.13, 0.26, 0.09, -0.12, 0.22, 0.11, -0.11, 0.21, 0.13, -0.16, 0.18, 0.18, -0.22, 0.15, 0.25, -0.3, 0.13],
  "bells 1": [-0.1, 0.305, 0.03, -0.02, 0.53, 0, 0, 0.06, -0.12, 0.02, 0.26, -0.1, 0, 0.23, -0.14, 0.01, 0.21, -0.17, 0.03, 0.17, -0.22, 0.03, 0.15, -0.29, 0.03, 0.12],
  "bells 2": [-0.1, 0.295, 0.01, -0.01, 0.5, 0, 0, 0.06, -0.1, -0.08, 0.25, -0.11, -0.07, 0.24, -0.16, -0.09, 0.21, -0.18, -0.13, 0.17, -0.23, -0.15, 0.14, -0.32, -0.2, 0.12],
  "bells 3": [-0.1, 0.305, -0.02, -0.04, 0.48, 0, 0, 0.06, -0.09, -0.08, 0.24, -0.1, -0.1, 0.21, -0.12, -0.12, 0.21, -0.15, -0.16, 0.18, -0.17, -0.2, 0.15, -0.24, -0.27, 0.12],
  "coral 0": [-0.1, 0.198, 0, -0.03, 0.35, -0.03, 0.01, 0.29, -0.05, 0.01, 0.4, -0.09, 0.01, 0.61, -0.16, 0.04, 0.89, -0.2, 0.11, 1.09, -0.11, 0.12, 1, -0.15, 0.31, 0.6],
  "coral 1": [-0.1, 0.257, 0, -0.02, 0.34, -0.01, 0.05, 0.34, -0.01, 0.07, 0.5, -0.05, 0.11, 0.73, -0.02, 0.12, 1.03, 0.13, 0.29, 1.14, 0.08, 0.39, 1, 0.25, 0.26, 0.37],
  "coral 2": [-0.1, 0.242, 0.03, 0, 0.36, 0.02, -0.05, 0.33, 0.02, -0.09, 0.51, 0.05, -0.13, 0.86, 0.15, -0.26, 1.22, 0.13, -0.25, 1.2, 0.37, -0.25, 0.9, 0.41, 0.12, 0.62],
  "coral 3": [-0.1, 0.248, 0.01, 0.02, 0.34, 0.01, 0.05, 0.33, 0.01, 0.08, 0.47, 0.02, 0.16, 0.72, 0.02, 0.36, 1.15, 0.05, 0.36, 1.34, -0.02, 0.32, 1.15, 0.07, 0.24, 0.73],
  "banana 0": [-0.1, 0.251, 0, 0.01, 0.19, 0.01, 0, 0.15, -0.41, 0.29, 0.61, -0.3, -0.1, 1.11, -0.08, -0.01, 1.1, -0.02, 0.03, 1.04, 0.08, 0.02, 0.97, 0, -0.2, 0.95],
  "banana 1": [-0.1, 0.258, 0, 0.01, 0.19, 0.01, 0, 0.15, 0.33, -0.22, 0.57, 0.35, 0.08, 1.08, 0.12, 0.04, 1.03, 0.07, -0.01, 0.97, -0.05, 0.01, 0.99, 0.06, 0.16, 0.95],
  "banana 2": [-0.1, 0.25, 0, 0.01, 0.19, 0, 0, 0.15, 0.31, -0.25, 0.57, 0.19, 0.1, 1.11, -0.03, 0.04, 1.06, -0.08, -0.02, 0.96, -0.17, -0.04, 0.95, -0.09, 0.19, 0.92],
  "bare 0": [-0.1, 0.302, 0.01, 0, 0.25, 0.02, 0.01, 0.13, 0.05, 0.04, 0.12, 0.12, 0.09, 0.13, 0.18, 0.16, 0.24, 0.19, 0.2, 0.43, 0.19, 0.31, 0.87, 0.18, 0.38, 0.83],
  "bare 1": [-0.1, 0.324, 0.01, 0, 0.25, 0.02, 0.01, 0.13, 0.05, 0.03, 0.11, 0.08, 0.06, 0.15, 0.08, 0.12, 0.31, 0.09, 0.26, 0.75, 0.09, 0.12, 0.82, 0.08, 0.18, 0.4],
  "bare 2": [-0.1, 0.315, 0.01, 0, 0.25, 0.02, 0, 0.12, 0.03, 0.02, 0.11, 0.11, 0.08, 0.15, 0.25, 0.15, 0.3, 0.37, 0.28, 0.58, 0.29, 0.24, 0.84, -0.02, -0.11, 0.64],
  "bare 3": [-0.1, 0.317, 0.01, 0, 0.25, 0.02, 0.01, 0.12, 0, 0.03, 0.1, -0.02, 0.05, 0.16, -0.07, 0.02, 0.4, -0.21, -0.06, 0.88, -0.11, 0.03, 1.06, 0.21, 0.2, 0.88],
  "sunflower 0": [-0.1, 0.302, -0.02, 0.05, 0.29, -0.01, 0.1, 0.57, -0.07, 0, 0.46, 0.09, 0.11, 0.51, -0.09, -0.01, 0.55, -0.04, 0, 0.57, -0.13, -0.23, 0.49, -0.3, -0.23, 0.31],
  "sunflower 1": [-0.1, 0.307, -0.03, 0, 0.29, -0.06, 0, 0.62, 0.05, -0.01, 0.55, -0.09, -0.07, 0.55, -0.03, 0.13, 0.5, -0.1, 0.09, 0.51, 0.03, 0.27, 0.53, 0.21, 0.31, 0.31],
  "sunflower 2": [-0.1, 0.307, 0.02, -0.02, 0.24, 0.04, -0.07, 0.58, 0.07, 0.04, 0.47, -0.07, -0.07, 0.43, -0.01, 0.05, 0.49, 0.05, 0.05, 0.47, 0.12, 0.2, 0.47, 0.26, 0.24, 0.31],
  "sunflower 3": [-0.1, 0.282, -0.06, 0, 0.26, -0.09, 0.01, 0.59, 0.01, 0.01, 0.47, -0.1, 0.02, 0.47, -0.04, 0.04, 0.54, 0.01, -0.09, 0.51, 0.2, -0.11, 0.46, 0.16, -0.11, 0.43],
  "plume 0": [-0.1, 0.256, 0.02, -0.04, 0.82, -0.03, -0.04, 0.83, 0.01, 0.02, 0.74, -0.01, -0.01, 0.16, 0, -0.02, 0.28, -0.01, -0.01, 0.49, 0.01, -0.05, 0.52, -0.16, -0.02, 0.38],
  "plume 1": [-0.1, 0.262, 0.06, -0.01, 0.89, 0, 0.01, 0.85, -0.02, -0.05, 0.77, 0.05, 0.06, 0.26, 0.03, 0.07, 0.41, 0.04, 0.04, 0.57, 0.05, 0.08, 0.54, 0, 0.1, 0.5],
  "plume 2": [-0.1, 0.262, 0.04, -0.01, 0.91, 0.02, -0.03, 0.83, 0, 0.04, 0.71, 0.03, 0.05, 0.19, 0.07, 0.09, 0.3, 0.1, 0.13, 0.47, 0.04, 0.05, 0.59, -0.04, -0.04, 0.57],
  "wisteria 0": [-0.1, 0.297, 0, 0, 0.26, 0, 0, 0.17, 0, 0, 0.15, 0.03, -0.05, 0.38, 0.07, -0.19, 0.81, 0.06, -0.05, 1.24, 0.07, -0.07, 1.2, 0.03, -0.04, 1.04],
  "wisteria 1": [-0.1, 0.297, 0, 0, 0.26, 0, 0, 0.17, 0, 0, 0.15, -0.29, 0.44, 0.93, 0.02, 0.08, 1.28, 0.02, 0.01, 1.26, 0.02, 0.08, 1.21, -0.1, 0, 1.1],
  "wisteria 2": [-0.1, 0.295, 0.01, 0, 0.26, 0, 0, 0.17, 0, 0, 0.15, 0.33, -0.37, 1, 0.03, -0.25, 1.21, 0, -0.11, 1.28, 0, -0.06, 1.16, 0.03, -0.03, 1.09],
  "wisteria 3": [-0.1, 0.296, 0.01, 0, 0.25, 0, 0, 0.17, 0, 0, 0.15, 0.1, 0.5, 0.8, -0.08, 0.06, 1.2, -0.02, 0.08, 1.24, 0.01, 0.08, 1.18, -0.04, -0.2, 0.88],
  "dragontree 0": [-0.1, 0.356, 0, 0, 0.3, 0.03, 0.01, 0.22, 0.05, 0.02, 0.21, 0.02, 0, 0.32, 0, 0, 0.48, -0.05, 0.02, 0.8, 0.04, -0.04, 1.28, -0.03, -0.01, 1.18],
  "dragontree 1": [-0.1, 0.36, 0, 0, 0.3, 0.03, 0.01, 0.22, 0.05, 0.03, 0.21, 0.02, 0.01, 0.28, 0.01, -0.02, 0.47, 0, 0, 0.77, -0.04, 0, 1.29, 0, -0.03, 1.22],
  "dragontree 2": [-0.1, 0.355, 0, 0, 0.3, 0.02, 0, 0.22, 0.03, -0.01, 0.2, 0, 0.02, 0.31, -0.03, 0.02, 0.5, -0.02, 0.02, 0.78, 0, -0.03, 1.28, -0.04, 0.02, 1.22],
  "sequoia 0": [-0.1, 0.639, 0.01, 0.01, 0.5, 0, 0, 0.28, 0.01, 0.03, 0.68, 0.04, 0.02, 0.82, 0.02, 0.01, 0.76, -0.01, 0.02, 0.61, 0.01, 0, 0.49, 0.01, 0.03, 0.32],
  "sequoia 1": [-0.1, 0.639, 0.01, 0.01, 0.51, 0, 0, 0.27, -0.01, 0.07, 0.64, -0.02, -0.01, 0.82, -0.05, -0.03, 0.72, 0.01, 0.04, 0.63, -0.05, 0.02, 0.49, -0.04, 0.01, 0.3],
  "sequoia 2": [-0.1, 0.639, 0.02, 0.02, 0.52, 0, 0, 0.28, 0.05, 0.04, 0.63, 0.07, 0, 0.85, -0.03, 0, 0.75, 0.03, -0.04, 0.64, 0.03, 0.03, 0.49, 0, -0.01, 0.32],
  "mangrove 0": [-0.1, 0.274, -0.1, 0.04, 0.81, -0.08, 0.04, 0.73, -0.08, 0.05, 0.63, -0.15, 0.06, 0.32, -0.03, -0.03, 0.49, -0.02, 0.01, 0.9, 0, -0.03, 1, 0.01, 0.03, 0.97],
  "mangrove 1": [-0.1, 0.271, -0.11, -0.06, 0.77, -0.1, -0.06, 0.71, -0.08, -0.04, 0.59, 0, -0.03, 0.46, 0.03, -0.07, 0.61, 0, -0.04, 0.98, -0.02, 0.03, 1.01, -0.01, 0.1, 0.93],
  "mangrove 2": [-0.1, 0.27, 0.08, 0.04, 0.74, 0.07, 0.03, 0.65, 0.06, -0.02, 0.49, -0.05, 0.04, 0.19, -0.09, 0, 0.54, -0.01, -0.06, 0.92, 0.01, -0.02, 0.95, 0.06, -0.01, 0.88],
  "apple 0": [-0.1, 0.276, -0.06, 0.08, 0.61, 0.02, -0.01, 0.14, -0.01, -0.02, 0.15, 0.06, -0.15, 0.75, 0.04, 0.04, 1.02, 0.04, 0.09, 1.04, 0.01, 0.09, 0.89, -0.02, -0.04, 0.61],
  "apple 1": [-0.1, 0.275, 0.03, 0.04, 0.7, 0.03, 0.02, 0.12, 0.03, 0.02, 0.16, -0.18, 0, 0.76, -0.04, 0.06, 1.03, 0, 0.04, 1.05, 0.1, 0.05, 0.91, 0.09, 0.03, 0.76],
  "apple 2": [-0.1, 0.277, -0.18, -0.11, 0.75, 0.02, -0.02, 0.13, 0.02, -0.02, 0.16, 0.11, 0, 0.8, 0.04, 0.06, 1.03, 0.01, 0.04, 1.03, 0, -0.02, 0.88, 0.06, -0.13, 0.64],
  "apple 3": [-0.1, 0.277, 0, -0.04, 0.9, 0.01, 0.03, 0.14, -0.02, 0.03, 0.16, -0.16, 0.21, 0.5, 0.07, 0.09, 1, 0.05, 0.04, 1.08, 0, -0.02, 1.02, -0.04, -0.01, 0.69],
  "yucca 0": [-0.1, 0.269, 0, 0, 0.13, 0, 0.01, 0.12, -0.01, 0.02, 0.1, -0.01, 0.04, 0.15, -0.03, 0.05, 0.27, 0.01, 0.08, 0.78, 0.02, 0.05, 0.86, 0.02, 0.03, 0.77],
  "yucca 1": [-0.1, 0.273, 0, 0, 0.13, 0.02, 0, 0.12, 0.04, 0, 0.1, 0.07, -0.02, 0.15, 0.11, -0.02, 0.24, 0.22, 0.03, 0.75, 0.13, -0.03, 0.8, 0.07, -0.09, 0.78],
  "yucca 2": [-0.1, 0.264, 0, 0, 0.13, -0.01, 0.01, 0.12, -0.01, 0.01, 0.1, -0.01, 0.02, 0.14, 0, 0.03, 0.25, -0.01, 0.05, 0.78, -0.01, 0.09, 0.81, 0, 0.11, 0.73],
  "yucca 3": [-0.1, 0.269, -0.01, -0.01, 0.14, -0.02, -0.03, 0.12, -0.04, -0.04, 0.11, -0.07, -0.06, 0.14, -0.07, -0.06, 0.24, -0.15, -0.12, 0.83, -0.12, -0.12, 0.84, -0.1, -0.11, 0.8],
  "lampion 0": [-0.1, 0.264, 0.03, -0.05, 0.4, 0.04, -0.03, 0.37, 0.05, 0, 0.36, 0, -0.01, 0.36, -0.04, -0.13, 0.54, -0.09, -0.13, 0.67, -0.14, 0.19, 0.53, 0.29, 0.18, 0.31],
  "lampion 1": [-0.1, 0.265, 0.06, -0.02, 0.41, 0.06, -0.01, 0.36, 0.03, 0.06, 0.34, 0.02, 0.01, 0.36, 0.08, 0.01, 0.46, 0.09, -0.08, 0.49, -0.12, -0.09, 0.47, -0.27, 0.22, 0.31],
  "lampion 2": [-0.1, 0.264, 0.04, 0.04, 0.41, 0.02, 0.05, 0.37, -0.03, 0.06, 0.37, -0.02, 0.06, 0.37, -0.06, 0.1, 0.54, 0.07, 0.11, 0.58, 0.1, -0.08, 0.48, -0.15, -0.26, 0.29],
  "lupin 0": [-0.1, 0.267, 0.09, -0.05, 0.38, 0.09, -0.09, 0.85, 0.12, -0.01, 0.55, 0.09, -0.03, 0.46, 0.09, -0.04, 0.5, 0.05, -0.02, 0.49, 0.08, -0.06, 0.27, -0.08, -0.02, 0.12],
  "lupin 1": [-0.1, 0.267, 0.08, -0.03, 0.4, 0.1, -0.04, 0.69, -0.01, -0.01, 0.45, 0.08, -0.04, 0.48, 0.08, -0.04, 0.52, 0.03, -0.03, 0.49, 0.08, -0.08, 0.3, -0.09, -0.02, 0.12],
  "lupin 2": [-0.1, 0.267, -0.1, -0.03, 0.38, -0.09, -0.05, 0.76, -0.04, -0.02, 0.47, -0.1, -0.03, 0.46, -0.09, -0.03, 0.49, 0.02, -0.04, 0.43, -0.04, 0.08, 0.27, 0.08, 0, 0.12],
  "lupin 3": [-0.1, 0.266, 0.1, -0.02, 0.34, 0.15, 0.01, 0.8, 0.08, 0.02, 0.53, 0.11, -0.02, 0.43, 0.1, -0.02, 0.47, 0.07, -0.01, 0.45, 0.12, -0.1, 0.31, -0.06, -0.01, 0.12],
  "lupin 4": [-0.1, 0.267, 0.05, 0.01, 0.32, 0.07, 0.03, 0.77, 0.03, -0.04, 0.5, 0.05, 0, 0.37, 0.04, 0, 0.4, -0.02, 0, 0.46, 0, -0.14, 0.33, -0.1, 0.05, 0.12],
  "agave 0": [0, 0.287, 0.03, 0.01, 0.84, -0.01, 0, 0.58, 0, 0, 0.05, 0.01, 0, 0.04, 0.04, -0.15, 0.34, -0.02, -0.05, 0.49, 0.06, 0.03, 0.32, 0.05, 0, 0.22],
  "agave 1": [0.024, 0.069, -0.01, -0.03, 0.84, 0.02, -0.03, 0.69, -0.01, 0, 0.27, 0, -0.01, 0.39, 0.01, 0.01, 0.57, -0.02, 0.2, 0.66, 0, 0, 0.26, -0.02, 0, 0.29],
  "agave 2": [0, 0.281, 0.01, 0.04, 0.86, 0, 0, 0.61, 0, 0, 0.05, 0, 0, 0.04, -0.14, -0.02, 0.33, -0.06, 0.04, 0.5, 0.01, -0.07, 0.33, -0.01, -0.01, 0.22],
  "agave 3": [0.024, 0.068, -0.02, 0.02, 0.84, 0.01, 0.03, 0.71, -0.01, 0, 0.27, 0, -0.01, 0.41, 0, 0, 0.57, 0.08, 0.01, 0.67, 0, 0, 0.26, -0.01, 0, 0.31],
  "spiral 0": [-0.1, 0.247, 0, 0, 0.08, 0.19, 0.04, 0.39, 0.06, -0.01, 0.47, -0.01, -0.01, 0.41, 0.02, 0, 0.35, -0.01, 0.01, 0.28, -0.01, -0.03, 0.2, 0.03, 0, 0.14],
  "spiral 1": [-0.1, 0.268, 0, 0, 0.08, 0.17, 0.03, 0.42, 0.03, -0.03, 0.48, -0.02, 0.01, 0.4, 0.01, -0.03, 0.34, 0, 0.04, 0.26, -0.02, -0.02, 0.2, 0.02, 0, 0.13],
  "spiral 2": [-0.1, 0.24, 0, 0, 0.08, 0.18, -0.05, 0.41, 0.04, 0, 0.47, -0.01, 0.01, 0.42, 0.04, -0.01, 0.36, -0.01, -0.01, 0.27, -0.01, 0.02, 0.2, 0.03, 0.01, 0.13],
  "fanpalm 0": [-0.1, 0.363, 0, 0, 0.18, 0, 0, 0.13, -0.03, -0.03, 1.59, 0, -0.01, 1.57, 0.06, -0.01, 1.5, 0.01, -0.02, 1.35, -0.01, -0.03, 1.04, -0.07, 0.06, 0.68],
  "fanpalm 1": [-0.1, 0.367, 0, 0, 0.18, 0, 0, 0.13, -0.09, -0.07, 1.58, -0.06, -0.05, 1.57, -0.08, -0.09, 1.57, -0.07, -0.11, 1.44, -0.04, -0.08, 1.25, -0.01, -0.08, 0.79],
  "fanpalm 2": [-0.1, 0.347, 0, 0, 0.18, 0, 0, 0.13, 0.03, -0.04, 1.63, 0.04, -0.06, 1.6, -0.06, -0.07, 1.43, -0.05, -0.01, 1.35, 0.03, -0.09, 1.05, -0.03, -0.06, 0.82],
  "calla 0": [-0.1, 0.313, -0.04, 0.09, 0.44, -0.03, 0, 0.66, 0.01, -0.01, 0.27, 0.04, -0.01, 0.34, 0.09, 0.02, 0.43, 0.05, -0.04, 0.52, -0.11, -0.12, 0.5, -0.44, 0.09, 0.3],
  "calla 1": [-0.1, 0.313, -0.11, -0.06, 0.47, 0.07, -0.05, 0.67, 0.03, 0.07, 0.25, 0.04, 0.1, 0.32, 0.06, 0.16, 0.43, 0.08, 0.09, 0.5, 0.08, -0.17, 0.48, -0.36, -0.21, 0.3],
  "calla 2": [-0.1, 0.313, 0.07, 0, 0.5, 0.02, -0.05, 0.67, 0.02, 0.02, 0.26, 0.04, 0.01, 0.33, 0.07, -0.02, 0.43, 0.02, -0.02, 0.5, -0.15, 0.02, 0.48, 0.02, 0.43, 0.3],
  "calla 3": [-0.1, 0.313, -0.01, 0.06, 0.47, 0.09, 0.02, 0.68, -0.01, 0.02, 0.26, 0, 0.03, 0.33, 0.05, 0.07, 0.42, 0.01, -0.01, 0.53, -0.02, -0.14, 0.49, -0.42, 0.04, 0.3],
  "bush 0": [-0.1, 0.081, -0.01, 0.02, 0.58, -0.02, 0.07, 0.6, -0.05, 0.05, 0.6, -0.02, 0.05, 0.63, 0.01, 0.07, 0.65, 0, 0.03, 0.54, -0.01, 0.06, 0.5, 0.01, 0.07, 0.37],
  "bush 1": [-0.1, 0.081, 0, 0.03, 0.54, 0.02, 0.04, 0.6, 0.04, 0, 0.6, 0.03, 0.03, 0.64, 0.02, 0.02, 0.6, -0.01, 0.07, 0.59, 0.05, -0.01, 0.45, -0.01, 0.03, 0.36],
  "bush 2": [-0.1, 0.083, -0.03, -0.04, 0.56, 0, -0.06, 0.59, 0, -0.04, 0.63, -0.03, -0.07, 0.67, -0.01, -0.01, 0.55, -0.06, -0.04, 0.52, -0.01, 0, 0.43, -0.03, -0.03, 0.33],
  "rock 0": [-0.077, 0.058, 0.1, -0.03, 0.24, 0.01, -0.03, 0.37, -0.02, -0.03, 0.45, -0.04, -0.03, 0.48, -0.05, -0.02, 0.48, -0.04, -0.01, 0.49, -0.01, -0.01, 0.46, 0.03, -0.03, 0.4],
  "rock 1": [-0.076, 0.054, 0.02, -0.09, 0.23, 0.02, -0.03, 0.34, 0.01, -0.04, 0.4, 0, -0.05, 0.4, -0.03, -0.04, 0.4, -0.04, -0.05, 0.4, -0.04, -0.04, 0.37, -0.06, -0.05, 0.36],
  "rock 2": [-0.1, 0.066, 0.01, -0.04, 0.35, -0.02, -0.03, 0.37, -0.01, -0.04, 0.39, -0.01, -0.04, 0.39, -0.02, -0.04, 0.4, -0.02, -0.02, 0.39, 0, -0.01, 0.36, 0.02, 0, 0.33],
  "rock 3": [-0.09, 0.055, 0.01, 0.02, 0.18, 0.01, 0.02, 0.25, 0.02, 0.01, 0.29, 0, 0.02, 0.33, 0.01, 0.01, 0.35, 0.01, 0.01, 0.34, 0.01, 0, 0.34, 0.02, -0.01, 0.31],
  "rock 4": [-0.1, 0.066, 0.02, 0.02, 0.34, 0.01, 0.02, 0.37, 0, 0.03, 0.39, -0.01, 0.02, 0.39, -0.01, 0.04, 0.39, 0, 0.05, 0.39, 0.01, 0.05, 0.39, 0.03, 0.04, 0.35],
  "cottage 0": [-0.1, 0.192, 0, 0.05, 0.8, 0, 0.05, 0.78, 0, 0, 0.75, 0, 0, 0.92, 0, 0, 0.86, 0, 0, 0.79, 0, 0, 0.75, 0, -0.07, 0.75],
  "cottage 1": [-0.1, 0.215, 0, 0.05, 0.73, 0, 0, 0.68, 0, 0.11, 0.76, 0, 0.05, 0.89, 0, 0, 0.82, 0, 0, 0.72, 0, 0, 0.66, 0, -0.07, 0.65],
  "cottage 2": [-0.1, 0.179, 0, 0.05, 0.86, 0, 0.05, 0.84, 0, 0.04, 0.83, 0, 0, 0.98, 0, 0, 0.93, 0, 0, 0.87, 0, 0, 0.84, 0, -0.07, 0.84],
  "mushroomhouse 0": [-0.1, 0.203, 0.1, 0.04, 0.84, 0.17, 0.01, 0.88, 0.23, 0.03, 0.81, 0, 0, 0.94, 0, 0, 0.97, 0, 0, 0.92, 0, 0.07, 0.84, -0.04, 0.19, 0.72],
  "villa 0": [-0.1, 0.196, -0.02, 0, 1.05, -0.03, -0.05, 0.93, -0.04, -0.08, 0.91, -0.05, -0.08, 0.93, -0.19, -0.17, 0.59, -0.27, -0.24, 0.4, -0.26, -0.24, 0.27, -0.26, -0.24, 0.2],
  "igloo 0": [-0.1, 0.107, 0.04, 0.12, 0.87, -0.05, 0.12, 0.87, 0.05, 0.12, 0.9, 0.07, 0.14, 0.86, 0.12, 0.17, 0.82, 0.17, 0.21, 0.75, 0.25, 0.06, 0.7, -0.26, -0.24, 0.07],
  "trullo 0": [-0.1, 0.202, 0.06, 0.02, 0.8, 0.03, 0.01, 0.84, 0.06, -0.04, 0.87, 0.04, -0.02, 0.8, 0.02, 0.02, 0.67, 0.01, -0.06, 0.54, 0.04, -0.06, 0.47, -0.2, -0.06, 0.08],
  "trullo 1": [-0.1, 0.201, 0, -0.01, 0.88, 0, -0.03, 0.85, 0, -0.07, 0.97, -0.01, -0.07, 0.88, -0.01, -0.05, 0.71, 0.01, -0.1, 0.64, 0.02, -0.1, 0.19, 0.02, -0.1, 0.08],
  "townhouse 0": [-0.1, 0.237, 0.01, 0.07, 0.98, -0.01, 0, 0.98, -0.01, 0.04, 1, 0, -0.01, 0.96, -0.01, -0.03, 0.97, -0.04, 0.07, 0.97, -0.06, 0.09, 0.9, -0.01, 0.09, 0.8],
  "townhouse 1": [-0.1, 0.252, -0.01, 0.07, 0.97, -0.01, 0, 0.97, 0, 0.05, 0.98, 0, -0.01, 0.97, 0, -0.02, 0.98, -0.02, -0.02, 0.97, -0.03, 0.09, 0.9, 0, 0.09, 0.8],
  "townhouse 2": [-0.1, 0.252, 0.01, 0.07, 0.97, 0, 0, 0.98, 0, 0.02, 0.99, 0.01, -0.03, 0.98, 0.01, 0, 0.98, 0.06, 0.04, 0.96, 0.04, 0.09, 0.88, 0.06, 0.09, 0.82],
  "turf 0": [-0.1, 0.162, -0.02, 0.04, 0.93, -0.02, 0.03, 0.91, -0.02, 0.01, 0.87, -0.03, 0, 0.81, -0.03, 0.01, 0.79, -0.04, 0.01, 0.74, -0.03, 0.01, 0.67, -0.3, -0.13, 0.37],
  "turf 1": [-0.1, 0.162, 0, 0.04, 1.16, -0.01, 0.03, 1.19, -0.02, 0.01, 1.1, -0.01, 0, 1.11, -0.01, 0.02, 1.05, 0.01, 0, 0.93, 0, 0, 0.85, 0.01, -0.05, 0.43],
  "turf 2": [-0.1, 0.162, 0.02, 0.04, 0.93, 0.01, 0.03, 0.9, 0.02, 0.01, 0.9, 0.02, 0.01, 0.88, 0.03, 0, 0.79, 0.03, 0.01, 0.76, 0.04, 0, 0.69, 0.32, 0.03, 0.55],
  "turf 3": [-0.1, 0.162, 0, 0.04, 1.16, -0.01, 0.03, 1.16, 0, 0.01, 1.12, -0.01, 0.01, 1.08, -0.01, 0, 1, -0.03, 0.01, 0.94, 0, 0.01, 0.87, 0.02, 0.03, 0.46],
  "boathouse 0": [-0.1, 0.164, 0, -0.14, 0.98, 0, -0.14, 0.98, 0, -0.24, 0.96, 0, -0.25, 0.97, 0, -0.25, 0.96, 0, -0.25, 0.93, 0.01, -0.25, 0.9, 0.12, 0.09, 0.55],
  "boathouse 1": [-0.1, 0.164, 0, -0.14, 0.98, 0, -0.14, 0.98, 0, -0.24, 0.96, 0, -0.25, 0.97, 0, -0.25, 0.96, 0, -0.25, 0.93, 0.01, -0.25, 0.9, 0.12, 0.09, 0.55],
  "stilthouse 0": [-0.1, 0.247, 0, 0.19, 1.02, 0, 0.13, 0.98, 0, 0.06, 0.98, -0.03, 0, 0.94, 0, -0.06, 0.85, 0, -0.06, 0.71, 0, -0.06, 0.47, 0, -0.06, 0.18],
  "treehouse 0": [-0.1, 0.436, -0.06, 0.15, 0.85, -0.12, 0.22, 0.7, 0, 0.1, 0.71, 0, 0.07, 0.65, 0.27, -0.26, 0.89, 0.01, -0.23, 1.27, -0.03, -0.19, 1.25, 0.01, -0.22, 0.69],
  "treehouse 1": [-0.1, 0.435, -0.09, 0.15, 0.85, -0.12, 0.22, 0.7, 0, 0.1, 0.71, 0, 0.07, 0.65, 0.23, -0.09, 0.73, 0.01, -0.2, 1.25, 0.01, -0.22, 1.25, 0.04, -0.23, 0.69],
  "windmill 0": [-0.1, 0.285, 0, 0, 0.65, 0, 0, 0.54, 0, 0, 0.55, 0, 0, 0.55, 0, 0, 0.41, 0, 0, 0.38, 0, 0.12, 0.52, 0, 0.14, 0.49],
  "lighthouse 0": [-0.1, 0.394, -0.2, 0, 0.87, -0.3, -0.05, 0.77, -0.28, 0.01, 0.74, -0.01, 0.01, 0.4, 0, 0, 0.37, 0, 0, 0.34, 0, 0, 0.4, 0, 0, 0.26],
  "tower 0": [-0.1, 0.471, 0, 0.04, 0.7, 0, 0.05, 0.59, 0.11, 0.01, 0.61, 0.16, 0, 0.67, 0.08, 0, 0.69, 0, 0, 0.57, 0, 0, 0.37, 0, 0, 0.17],
  "observatory 0": [-0.1, 0.226, 0, 0.09, 0.86, 0, 0.01, 0.62, 0, 0.01, 0.62, 0, 0.01, 0.6, 0, 0, 0.7, 0, 0, 0.54, 0, 0.13, 0.53, 0, 0.56, 0.19],
  "pagoda 0": [-0.1, 0.34, 0, 0.1, 1.11, 0, 0, 1.2, 0, 0, 1.25, 0, 0, 0.98, 0, 0, 1.02, 0, 0, 0.79, 0, 0, 0.81, 0, 0, 0.06],
  "carousel 0": [-0.1, 0.022, 0, 0, 0.92, 0, 0.04, 0.98, 0, 0.05, 0.99, 0, 0.05, 0.99, 0, 0.05, 0.99, 0, 0.95, 0.22, 0, 0, 0.92, 0, 0, 0.87],
  "wheel 0": [-0.1, 0.226, 0, 0.16, 0.93, 0, 0.22, 0.8, 0.06, 0.23, 0.78, 0, 0, 0.53, 0, 0, 0.45, 0, 0, 0.39, 0, 0, 0.35, 0, 0, 0.35],
  "dome 0": [-0.1, 0.187, 0, 0.05, 1, 0, 0, 0.86, 0, 0, 0.8, 0, 0, 0.8, 0, 0, 0.75, 0, 0, 0.67, 0, 0, 0.5, 0, 0, 0.05],
  "barn 0": [-0.1, 0.213, 0.27, 0.1, 1.21, 0.27, 0.11, 1.2, 0.26, 0, 1.22, 0.26, 0.02, 1.21, 0.32, 0.05, 1.18, 0.43, 0.06, 1.13, 1, -0.16, 0.3, 1, -0.16, 0.23],
  "clocktower 0": [-0.1, 0.503, 0, 0.1, 0.71, 0, 0, 0.59, 0, 0, 0.48, 0, 0, 0.55, 0, 0, 0.56, 0, 0, 0.71, 0, 0, 0.65, 0.03, 0, 0.21],
  "bellhouse 0": [-0.1, 0.268, 0, 0.13, 0.86, 0, 0.14, 0.78, 0, 0.06, 0.78, 0, 0.04, 0.71, 0, 0.04, 0.71, 0, 0.54, 0.49, 0, 0.54, 0.41, 0, 0.54, 0.25],
  "market 0": [-0.1, 0.165, 0, -0.03, 1.32, 0, -0.04, 1.32, 0, -0.18, 1.4, 0, -0.18, 1.4, 0, -0.18, 1.4, 0, -0.18, 1.4, 0, -0.18, 1.4, 0, -0.18, 1.4],
  "fountain 0": [-0.1, 0.157, 0, 0, 0.9, 0, 0, 0.9, 0, 0, 0.91, 0, 0, 0.55, 0, 0, 0.5, 0, 0, 0.29, 0, 0, 0.27, 0, 0, 0.06],
  "dish 0": [-0.1, 0.095, 0.06, 0, 0.68, 0.06, 0, 0.68, 0.14, 0.07, 0.58, 0.13, 0.02, 0.6, 0, 0.01, 0.4, 0, 0.02, 0.39, 0, 0.02, 0.36, 0, 0, 0.29],
  "gate 0": [-0.1, 0.174, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1.04, 0.04, 0, 0.7, 0.04, 0, 0.61, -0.02, 0, 0.51],
  "ruins 0": [-0.1, 0.235, 0.14, 0.05, 1.33, 0.05, 0.22, 1.19, -0.02, -0.01, 1.16, -0.01, 0, 1.09, -0.47, 0.01, 0.64, -0.48, 0, 0.73, -0.45, 0, 0.69, -0.4, 0, 0.61],
  "henge 0": [-0.1, 0.172, 0.16, 0.01, 1.57, 0.18, 0.03, 1.5, 0, 0, 1.28, 0, 0.01, 1.28, 0, 0.1, 1.35, 0, 0.1, 1.35, -0.02, 0.11, 1.34, -0.43, 0.42, 1.1],
  "camp 0": [-0.05, 0.108, 0.24, 0.47, 1.32, 0.28, 0.41, 1.23, 0, 0.36, 1.03, 0, 0, 0.67, 0, 0, 0.65, 0, 0, 0.65, 0, 0, 0.65, 0, 0, 0.65],
  "rocket 0": [-0.1, 0.325, 0, 0, 0.78, 0, 0, 0.49, 0, 0.01, 0.39, 0, 0.01, 0.36, 0, 0.01, 0.37, 0, 0.02, 0.34, 0, 0, 0.24, 0, 0, 0.13],
  "base 0": [-0.1, 0.148, -0.17, 0.01, 1.12, -0.15, 0.03, 1.12, -0.03, 0.01, 1.24, -0.03, 0.02, 1.19, -0.02, 0.02, 1.13, -0.27, 0, 0.81, -0.37, 0, 0.81, -0.89, -0.1, 0.28],
  "well 0": [-0.1, 0.134, 0, 0, 0.34, 0, 0, 0.34, 0, 0, 0.34, 0, 0, 0.32, 0, 0, 0.33, 0, 0, 0.51, 0, 0, 0.49, 0, 0, 0.43],
  "greattree 0": [-0.1, 0.793, -0.13, -0.04, 1.83, -0.04, 0.07, 1.1, -0.02, 0.08, 0.9, 0.1, -0.13, 1.72, -0.02, -0.05, 2.53, -0.1, 0.08, 2.76, -0.08, 0.09, 2.53, 0.07, -0.05, 1.31],
  "castle 0": [-0.1, 0.647, 0, 0, 1.82, 0, -0.07, 1.75, 0, -0.12, 1.71, 0, -0.07, 1.62, -0.03, -0.35, 1.17, 0.06, -0.74, 0.95, -0.25, -0.78, 0.51, -0.15, -0.75, 0.51],
  "arch 0": [-0.1, 0.594, 0.09, 0.02, 2.22, -0.01, 0.02, 2.09, 0.07, 0.01, 1.93, 0.22, 0.03, 1.91, 0.07, -0.06, 1.41, 0.35, 0, 0.43, 0.92, 0.2, 0.79, 0.89, 0.17, 0.8],
  "crystals 0": [-0.1, 0.55, -0.04, 0.11, 1.76, -0.04, 0.04, 1.96, -0.03, 0.01, 2.01, 0.04, -0.01, 1.57, 0.02, -0.03, 1.57, 0.2, 0.37, 0.98, 0.04, -0.02, 0.39, 0.01, -0.04, 0.2],
  "shellhouse 0": [-0.1, 0.239, 0.16, -0.24, 1.47, 0.19, -0.43, 1.63, 0.2, -0.49, 1.4, 0.22, -0.46, 1.37, 0.23, -0.41, 1.29, 0.15, -0.34, 1.21, -0.07, -0.32, 0.97, -0.52, -0.32, 0.37],
  "islets 0": [-0.1, 0.758, 0.03, -0.11, 0.63, 0.18, -0.36, 1.17, 0.19, -0.33, 1.49, -0.07, 0.15, 1.61, -0.48, 0.34, 1.57, -0.31, -0.17, 1.49, 0.05, 0.01, 1.29, 0.02, -0.12, 1.15],
  "beanstalk 0": [-0.1, 0.832, -0.12, 0.27, 1.23, 0.2, 0.21, 1.1, 0.18, 0.1, 0.84, 0.17, 0.14, 0.78, 0.14, 0.06, 0.67, -0.04, -0.08, 0.55, -0.08, -0.06, 0.53, -0.12, -0.13, 0.7],
  "lotus 0": [-0.045, 0.143, -0.04, 0.11, 2.46, 0.03, 0, 1.72, 0.05, 0, 1.77, -0.01, -0.01, 1.39, -0.02, -0.03, 1.48, 0, 0.01, 1, 0, 0.02, 1.06, 0, 0.03, 1.08],
  "terraces 0": [-0.1, 0.57, 0, 0.14, 2.7, 0.02, 0.02, 2.62, 0.05, -0.03, 2.75, 0, -0.03, 2.56, 0.04, 0, 1.48, 0.07, 0.15, 0.17, 0.24, 0.36, 0.89, 0.21, 0.35, 0.84],
  "orrery 0": [-0.1, 0.381, 0, 0, 2.12, 0, 0, 1.91, 0, 0, 1.94, 0, 0, 0.32, 0, 0, 0.06, 0, -0.08, 0.33, 0, 0, 0.45, 0, 0.02, 0.45],
  "tallship 0": [-0.1, 0.405, 0.07, 0, 1.72, 0.02, 0, 1.69, 0.23, 0, 2.02, 0.23, -0.02, 1.91, 0.09, -0.02, 1.66, 0.18, -0.02, 1.21, 0.06, -0.01, 1, 0.42, -0.02, 0.72],
  "skyport 0": [-0.1, 0.44, 0.18, 0.12, 1.36, 0.23, 0.36, 1.35, 0.16, 0.24, 1.26, 0, 0.01, 0.47, 0, 0.01, 0.4, 0, 0.01, 0.34, 0, 0, 0.4, 0, 0, 0.4],
  "log 0": [-0.073, 0.059, 0, 0.01, 0.85, 0, 0, 0.85, 0, 0.02, 0.86, 0, 0.02, 0.86, 0, 0.02, 0.86, -0.01, 0, 0.84, 0.33, -0.05, 0.05, 0.37, -0.09, 0.05],
  "log 1": [-0.046, 0.056, 0, 0, 0.82, 0, 0, 0.83, 0, -0.02, 0.83, 0, -0.03, 0.83, 0, -0.04, 0.83, -0.01, 0, 0.81, 0.32, 0.05, 0.05, 0.36, 0.09, 0.05],
  "log 2": [-0.046, 0.055, 0, 0, 0.85, 0, 0, 0.85, 0, 0.01, 0.86, 0, -0.03, 0.86, 0, -0.04, 0.86, 0, -0.02, 0.85, -0.1, 0, 0.64, 0.37, 0.09, 0.05],
  "driftwood 0": [-0.028, 0.024, -0.45, 0.03, 0.09, -0.2, 0.03, 0.32, -0.08, -0.01, 0.44, -0.02, -0.02, 0.49, -0.03, -0.01, 0.5, -0.04, 0.05, 0.5, -0.07, 0.06, 0.49, -0.19, 0.08, 0.38],
  "driftwood 1": [-0.027, 0.024, -0.45, 0, 0.11, -0.2, 0.01, 0.34, -0.08, -0.02, 0.44, -0.01, -0.04, 0.47, -0.02, -0.05, 0.5, -0.03, 0.02, 0.5, -0.06, 0.04, 0.47, -0.17, 0.06, 0.34],
  "driftwood 2": [-0.028, 0.024, -0.41, -0.01, 0.11, -0.16, -0.01, 0.33, -0.1, 0.02, 0.43, -0.05, 0.01, 0.53, -0.05, -0.01, 0.54, -0.05, -0.01, 0.52, -0.05, 0.07, 0.46, -0.18, 0.09, 0.35],
  "haybale 0": [-0.054, 0.096, -0.04, 0.01, 0.54, 0, 0, 0.37, -0.01, 0, 0.44, -0.03, 0, 0.46, -0.03, 0, 0.45, 0, 0, 0.41, 0, 0, 0.38, 0.03, 0.02, 0.29],
  "haybale 1": [-0.1, 0.097, 0.07, 0, 0.28, 0.14, 0.03, 0.6, 0.01, 0, 0.4, -0.04, 0, 0.45, 0, 0, 0.42, 0.04, 0, 0.43, 0, 0, 0.36, -0.03, 0, 0.32],
  "lamp 0": [-0.1, 0.132, 0, 0, 0.06, 0, 0, 0.04, 0, 0, 0.02, 0, 0, 0.02, 0, 0, 0.02, 0.1, 0, 0.12, 0.12, 0, 0.14, 0.08, 0, 0.1],
  "sign 0": [-0.1, 0.091, 0, 0, 0.03, 0, 0, 0.03, 0, 0, 0.03, 0, 0, 0.03, -0.08, 0.01, 0.19, 0, 0.01, 0.25, 0.1, 0.01, 0.21, 0.07, 0.01, 0.18],
  "boat 0": [-0.09, 0.111, 0, 0, 0.51, 0, 0, 0.52, 0, 0, 0.53, -0.14, 0.02, 0.18, -0.11, 0.02, 0.15, -0.07, 0.01, 0.11, -0.03, 0, 0.07, 0.07, 0, 0.11],
  "flag 0": [0, 0.078, 0, 0, 0.02, 0, 0, 0.02, 0, 0, 0.02, 0, 0, 0.02, 0.18, -0.01, 0.2, 0.18, 0, 0.2, 0.18, 0, 0.2, 0.12, 0.01, 0.14],
  "viaduct 0": [-0.1, 0.027, 0, 0, 0.81, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.81],
  "viaduct 1": [-0.1, 0.079, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, 0.29, 0, 0.01, 0.29, 0, 0.01, 0.29, 0, 0.01, 0.29, 0, 0.01, 0.34, 0, 0.06],
  "viaduct 2": [-0.1, 0.034, 0.01, 0, 0.82, 0, 0, 0.83, 0, 0, 0.83, 0, 0, 0.82, 0, 0, 0.82, 0, 0, 0.82, -0.01, 0, 0.82, 0, -0.19, 0.36],
  "pillar 0": [-0.1, 0.032, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.41, 0, 0, 0.42, 0, 0, 0.41],
  "pillar 1": [-0.1, 0.032, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.41, 0, 0, 0.42, 0, 0, 0.41],
  "pillar 2": [-0.1, 0.032, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.39, 0, 0, 0.41, 0, 0, 0.42, 0, 0, 0.41],
  "bridge 0.75": [-0.08, 0.072, 0, 0, 0.61, 0, 0, 0.61, 0, 0, 0.61, 0, 0, 0.61, 0, 0, 0.61, 0, 0, 0.62, 0, 0, 0.55, 0, 0, 0.41],
  "pier 0.75": [-0.1, 0.052, 0, 0.06, 0.46, 0, 0.06, 0.46, 0, 0.06, 0.46, 0, 0.05, 0.46, 0, 0.06, 0.46, 0, 0.06, 0.46, 0, 0.38, 0.31, 0, 0.38, 0.31],
  "bridge 1": [-0.079, 0.073, 0, 0, 0.72, 0, 0, 0.72, 0, 0, 0.72, 0, 0, 0.72, 0, 0, 0.72, 0, 0, 0.73, 0, 0, 0.64, 0, 0, 0.5],
  "pier 1": [-0.1, 0.052, 0, 0.06, 0.56, 0, 0.06, 0.56, 0, 0.06, 0.56, 0, 0.05, 0.57, 0, 0.06, 0.56, 0, 0.06, 0.56, 0, 0.5, 0.31, 0, 0.5, 0.31],
  "bridge 1.25": [-0.077, 0.076, 0, 0, 0.84, 0, 0, 0.84, 0, 0, 0.83, 0, 0, 0.83, 0, 0, 0.85, 0, 0, 0.85, 0, 0, 0.7, 0, 0, 0.53],
  "pier 1.25": [-0.1, 0.052, 0, 0.06, 0.67, 0, 0.06, 0.67, 0, 0.06, 0.67, 0, 0.05, 0.68, 0, 0.06, 0.68, 0, 0.06, 0.67, 0, 0.63, 0.31, 0, 0.63, 0.31],
  "bridge 1.5": [-0.076, 0.08, 0, 0, 0.96, 0, 0, 0.95, 0, 0, 0.95, 0, 0, 0.95, 0, 0, 0.96, 0, 0, 0.95, 0, 0, 0.76, 0, 0, 0.54],
  "pier 1.5": [-0.1, 0.052, 0, 0.06, 0.78, 0, 0.06, 0.78, 0, 0.06, 0.78, 0, 0.05, 0.79, 0, 0.06, 0.79, 0, 0.06, 0.78, 0, 0.75, 0.31, 0, 0.75, 0.31],
  "bridge 1.75": [-0.075, 0.083, 0, 0, 1.08, 0, 0, 1.07, 0, 0, 1.07, 0, 0, 1.07, 0, 0, 1.08, 0, 0, 1.06, 0, 0, 0.82, 0, 0, 0.6],
  "pier 1.75": [-0.1, 0.052, 0, 0.06, 0.9, 0, 0.06, 0.9, 0, 0.06, 0.9, 0, 0.05, 0.91, 0, 0.06, 0.91, 0, 0.06, 0.9, 0, 0.88, 0.31, 0, 0.88, 0.31],
  "bridge 2": [-0.073, 0.084, 0, 0, 1.2, 0, 0, 1.19, 0, 0, 1.18, 0, 0, 1.18, 0, 0, 1.21, 0, 0, 1.11, 0, 0, 0.92, 0, 0, 0.67],
  "pier 2": [-0.1, 0.052, 0, 0.06, 1.02, 0, 0.06, 1.02, 0, 0.06, 1.02, 0, 0.05, 1.03, 0, 0.06, 1.03, 0, 0.06, 1.02, 0, 1, 0.31, 0, 1, 0.31],
  "bridge 2.25": [-0.072, 0.087, 0, 0, 1.32, 0, 0, 1.32, 0, 0, 1.3, 0, 0, 1.3, 0, 0, 1.33, 0, 0, 1.2, 0, 0, 1, 0, 0, 0.73],
  "pier 2.25": [-0.1, 0.052, 0, 0.06, 1.14, 0, 0.06, 1.14, 0, 0.06, 1.14, 0, 0.05, 1.15, 0, 0.06, 1.16, 0, 0.06, 1.14, 0, 1.13, 0.31, 0, 1.13, 0.31],
  "bridge 2.5": [-0.071, 0.091, 0, 0, 1.45, 0, 0, 1.44, 0, 0, 1.42, 0, 0, 1.44, 0, 0, 1.45, 0, 0, 1.28, 0, 0, 1.04, 0, 0, 0.7],
  "pier 2.5": [-0.1, 0.052, 0, 0.06, 1.26, 0, 0.06, 1.26, 0, 0.06, 1.26, 0, 0.05, 1.27, 0, 0.06, 1.28, 0, 0.06, 1.26, 0, 1.25, 0.31, 0, 1.25, 0.31],
  "bridge 2.75": [-0.069, 0.093, 0, 0, 1.57, 0, 0, 1.56, 0, 0, 1.54, 0, 0, 1.57, 0, 0, 1.57, 0, 0, 1.37, 0, 0, 1.1, 0, 0, 0.75],
  "pier 2.75": [-0.1, 0.052, 0, 0.06, 1.39, 0, 0.06, 1.39, 0, 0.06, 1.39, 0, 0.05, 1.4, 0, 0.06, 1.4, 0, 0.06, 1.39, 0, 1.38, 0.31, 0, 1.38, 0.31],
  "bridge 3": [-0.068, 0.095, 0, 0, 1.69, 0, 0, 1.69, 0, 0, 1.66, 0, 0, 1.69, 0, 0, 1.69, 0, 0, 1.44, 0, 0, 1.21, 0, 0, 0.83],
  "pier 3": [-0.1, 0.052, 0, 0.06, 1.51, 0, 0.06, 1.51, 0, 0.06, 1.51, 0, 0.05, 1.52, 0, 0.06, 1.52, 0, 0.06, 1.51, 0, 1.5, 0.31, 0, 1.5, 0.31],
  "bridge 3.25": [-0.067, 0.098, 0, 0, 1.82, 0, 0, 1.81, 0, 0, 1.78, 0, 0, 1.82, 0, 0, 1.78, 0, 0, 1.54, 0, 0, 1.29, 0, 0, 0.88],
  "pier 3.25": [-0.1, 0.052, 0, 0.06, 1.63, 0, 0.06, 1.63, 0, 0.06, 1.63, 0, 0.05, 1.64, 0, 0.06, 1.65, 0, 0.06, 1.63, 0, 1.63, 0.31, 0, 1.63, 0.31],
  "bridge 3.5": [-0.065, 0.101, 0, 0, 1.94, 0, 0, 1.94, 0, 0, 1.9, 0, 0, 1.94, 0, 0, 1.9, 0, 0, 1.6, 0, 0, 1.29, 0, 0, 0.98],
  "pier 3.5": [-0.1, 0.052, 0, 0.06, 1.75, 0, 0.06, 1.75, 0, 0.06, 1.75, 0, 0.05, 1.77, 0, 0.06, 1.77, 0, 0.06, 1.75, 0, 1.75, 0.31, 0, 1.75, 0.31],
  "bridge 3.75": [-0.064, 0.104, 0, 0, 2.07, 0, 0, 2.05, 0, 0, 2.02, 0, 0, 2.07, 0, 0, 2.01, 0, 0, 1.7, 0, 0, 1.37, 0, 0, 1.04],
  "pier 3.75": [-0.1, 0.052, 0, 0.06, 1.88, 0, 0.06, 1.88, 0, 0.06, 1.88, 0, 0.05, 1.89, 0, 0.06, 1.9, 0, 0.06, 1.88, 0, 1.88, 0.31, 0, 1.88, 0.31],
  "bridge 4": [-0.063, 0.106, 0, 0, 2.19, 0, 0, 2.18, 0, 0, 2.14, 0, 0, 2.19, 0, 0, 2.05, 0, 0, 1.76, 0, 0, 1.44, 0, 0, 0.98],
  "pier 4": [-0.1, 0.052, 0, 0.06, 2, 0, 0.06, 2, 0, 0.06, 2, 0, 0.05, 2.01, 0, 0.06, 2.02, 0, 0.06, 2, 0, 2, 0.31, 0, 2, 0.31],
  "turning sails 0": [-0.06, 0.02, 0, 0, 0.06, 0, 0, 0, 0, 0, 1.05, 0, 0, 1.05, 0, 0, 0.93, 0, 0, 0.71, 0, 0, 0.05, 0, 0, 0.03],
  "turning ride 0": [0, 0.199, 0, 0, 0.76, 0, 0, 0.62, 0, 0, 0.62, 0, 0, 0.57, 0, 0, 0.85, 0, 0, 0.88, 0, 0, 0.45, 0, 0, 0.11],
  "turning rim 0": [-0.18, 0.045, 0, 0, 1.21, 0, 0, 1.34, 0, 0, 1.36, 0, 0, 1.35, 0, 0, 1.35, 0, 0, 1.36, 0, 0, 1.34, 0, 0, 1.21],
  "turning hands 0": [6e-3, 2e-3, 0, 0, 0, 0, 0, 0.2, 0, 0, 0.17, 0, 0, 0.11, 0, 0, 0.2, 0, 0, 0, 0, 0, 0.02, 0, 0, 0],
  "turning hands 1": [-2e-3, 2e-3, 0, 0, 0, 0, 0, 0.14, 0, 0, 0.12, 0, 0, 0, 0, 0, 0.14, 0, 0, 0, 0, 0, 0.02, 0, 0, 0],
  "turning spray 0": [-0.12, 0.044, 0, 0, 0.16, 0, 0, 0.16, 0, 0, 0.15, 0, 0, 0.15, 0, 0, 0.14, 0, 0, 0.12, 0, 0, 0.12, 0, 0, 0.11],
  "turning listener 0": [0, 0.178, 0, 0, 0.91, 0, 0, 0.95, 0, 0, 0.97, 0, 0, 0.96, 0, 0, 0.94, 0, 0, 0.88, 0, 0, 0.77, 0, 0, 0.6],
  "turning orreryarm 0": [-0.077, 0.183, 0, 0, 1.8, 0, 0, 1.81, 0, 0, 1.81, 0, 0, 1.8, 0, 0, 1.8, 0, 0, 1.8, 0, 0, 2.1, 0, 0, 2.1],
  "turning orreryarm 1": [-0.073, 0.172, 0, 0, 1.28, 0, 0, 1.28, 0, 0, 1.29, 0, 0, 1.28, 0, 0, 1.28, 0, 0, 1.4, 0, 0, 1.41, 0, 0, 1.33],
  "turning orreryarm 2": [-0.067, 0.121, 0, 0, 0.95, 0, 0, 0.95, 0, 0, 0.96, 0, 0, 0.96, 0, 0, 0.95, 0, 0, 0.95, 0, 0, 1.03, 0, 0, 1.03],
  "turning orreryarm 3": [-0.064, 0.092, 0, 0, 0.64, 0, 0, 0.68, 0, 0, 0.68, 0, 0, 0.69, 0, 0, 0.69, 0, 0, 0.68, 0, 0, 0.74, 0, 0, 0.74],
  "swinging skyport 1 0": [-0.82, 0.205, 0, -4.14, 0.2, 0, -4.19, 0.15, 0, -4.14, 0.2, 0, -4.23, 0.82, 0, -4.23, 0.82, 0, -4.14, 0.2, 0, -4.19, 0.15, 0, -4.14, 0.2],
  "swinging skyport 1 1": [-0.747, 0.187, 0, -3.77, 0.17, -0.01, -3.64, 0.27, 0, -3.65, 0.43, 0, -3.67, 0.8, 0, -3.67, 0.8, 0, -3.65, 0.43, 0.01, -3.64, 0.27, 0, -3.77, 0.17],
  "swinging skyport 1 2": [-0.534, 0.134, 0, -3.11, 0.45, 0, -3.09, 0.53, 0, -3.09, 0.58, 0, -3.11, 0.61, 0, -3.11, 0.61, 0, -3.09, 0.58, 0, -3.09, 0.53, 0, -3.11, 0.45],
  "swinging skyport 1 3": [-0.96, 0.199, 0, -2.33, 0.13, 0.04, -2.46, 0.69, 0, -2.53, 0.74, 0, -2.53, 0.67, 0, -2.53, 0.69, 0, -2.53, 0.69, 0, -2.53, 0.64, 0, -2.53, 0.53],
  "swinging skyport 1 4": [-0.96, 0.204, 0, -1.97, 0.32, 0, -1.97, 0.47, 0, -1.98, 0.68, 0, -1.97, 0.71, 0, -1.97, 0.72, 0, -1.97, 0.72, 0, -1.97, 0.67, 0, -1.97, 0.54],
  "swinging skyport 1 5": [-0.96, 0.204, 0, -1.42, 0.3, -0.01, -1.41, 0.47, 0, -1.41, 0.63, 0, -1.41, 0.71, 0, -1.41, 0.72, 0, -1.41, 0.72, 0, -1.41, 0.67, 0, -1.41, 0.54],
  "swinging skyport 1 6": [-0.631, 0.158, 0, -0.84, 0.5, 0.01, -0.84, 0.61, 0.01, -0.84, 0.66, 0, -0.84, 0.69, 0, -0.84, 0.69, -0.01, -0.84, 0.66, -0.01, -0.84, 0.61, 0, -0.84, 0.5],
  "swinging skyport 1 7": [-0.721, 0.15, 0, -0.12, 0.17, 0, -0.33, 0.31, 0, -0.33, 0.46, 0, -0.32, 0.52, 0, -0.27, 0.56, 0, -0.27, 0.56, 0, -0.33, 0.5, 0, -0.42, 0.37]
};

// src/core/room.js
var { floor: floor14, hypot: hypot25, max: max28, sqrt: sqrt19, ceil: ceil3, abs: abs25, sin: sin25, cos: cos25, SQRT1_2 } = Math;
var times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
var column = (r, low, high) => [low, (high - low) / LAYERS, ...Array.from({ length: LAYERS }, () => [0, 0, r]).flat()];
var Room = class _Room {
  constructor(size = 2.4) {
    this.size = size;
    this.map = /* @__PURE__ */ new Map();
    this.widest = 0;
    this.all = [];
  }
  #key(x, y, z) {
    return (x + 512) * 1048576 + (y + 512) * 1024 + z + 512;
  }
  /** Everything a stock (or the packed things of a world) holds, and the space its turning parts need. */
  static of(things, spinners = []) {
    const room2 = new _Room();
    for (const [name, { data: d }] of things.by || Object.entries(things)) for (let i = 0; i < d.length; i += 12) room2.add(name, d[i], d[i + 1], d[i + 2], [d[i + 4], d[i + 5], d[i + 6], d[i + 7]], d[i + 3]);
    for (const s of spinners) {
      if (!s.swing) {
        room2.add(`turning ${s.model}`, ...s.position, s.axis === "y" ? s.turn : times(s.turn, [SQRT1_2, 0, 0, SQRT1_2]), s.scale || 1);
        continue;
      }
      for (let a = -2; a <= 2; a++) {
        const h = (s.from + a / 2 * s.swing) / 2, q = times(s.turn, s.axis === "y" ? [0, sin25(h), 0, cos25(h)] : [0, 0, sin25(h), cos25(h)]);
        for (let k = 0; k < LAYERS; k++) room2.add(`swinging ${s.model} ${k}`, ...s.position, q, s.scale || 1);
      }
    }
    return room2;
  }
  /** The layers of a model where it stands. Null when nobody measured it. */
  #stack(name, x, y, z, q, s) {
    const o = typeof name === "string" ? outlines[name] : name;
    if (!o) return null;
    const [a, b, c, d] = q, turn = (X, Y, Z) => {
      const u = b * Z - c * Y + d * X, v = c * X - a * Z + d * Y, w = a * Y - b * X + d * Z;
      return [X + 2 * (b * w - c * v), Y + 2 * (c * u - a * w), Z + 2 * (a * v - b * u)];
    };
    const up = turn(0, 1, 0), half = o[1] * s / 2, rows = new Float64Array(LAYERS * 4);
    let top = 0;
    for (let i = 0; i < LAYERS; i++) {
      const r = o[4 + i * 3] * s, [X, Y, Z] = turn(o[2 + i * 3] * s, (o[0] + (i + 0.5) * o[1]) * s, o[3 + i * 3] * s);
      rows[i * 4] = x + X;
      rows[i * 4 + 1] = y + Y;
      rows[i * 4 + 2] = z + Z;
      rows[i * 4 + 3] = r;
    }
    const m = (o[0] + LAYERS / 2 * o[1]) * s, at2 = [x + up[0] * m, y + up[1] * m, z + up[2] * m];
    for (let i = 0; i < LAYERS; i++) if (rows[i * 4 + 3]) top = max28(top, hypot25(rows[i * 4] - at2[0], rows[i * 4 + 1] - at2[1], rows[i * 4 + 2] - at2[2]) + hypot25(rows[i * 4 + 3], half));
    return { name, at: at2, r: top, up, half, rows };
  }
  add(name, x, y, z, q, s = 1) {
    const o = this.#stack(name, x, y, z, q, s);
    if (!o) return;
    const k = this.#key(floor14(o.at[0] / this.size), floor14(o.at[1] / this.size), floor14(o.at[2] / this.size));
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push(o);
    this.all.push(o);
    this.widest = max28(this.widest, o.r);
  }
  /** Would this model touch anything that already stands? */
  free(name, x, y, z, q, s = 1, gap = 0.012) {
    const o = this.#stack(name, x, y, z, q, s);
    if (!o) return true;
    const S = this.size, n = ceil3((o.r + this.widest) / S), X = floor14(o.at[0] / S), Y = floor14(o.at[1] / S), Z = floor14(o.at[2] / S);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
      const list = this.map.get(this.#key(X + i, Y + j, Z + k));
      if (list) {
        for (const p of list) if (meet(o, p, gap)) return false;
      }
    }
    return true;
  }
  /** Do all layers from the height `from` upward stay out of the hills? `over(x, y, z)` tells how high a point is above the ground. */
  clear(name, x, y, z, q, s, from, over, slack = 0.05) {
    const o = this.#stack(name, x, y, z, q, s);
    if (!o) return true;
    const { rows, up } = o, X = abs25(up[1]) < 0.9 ? [up[2], 0, -up[0]] : [0, -up[2], up[1]], l = hypot25(...X), a = X.map((v) => v / l), b = [up[1] * a[2] - up[2] * a[1], up[2] * a[0] - up[0] * a[2], up[0] * a[1] - up[1] * a[0]];
    for (let i = 0; i < rows.length; i += 4) {
      const r = rows[i + 3], p = [rows[i], rows[i + 1], rows[i + 2]];
      if (!r || (p[0] - x) * up[0] + (p[1] - y) * up[1] + (p[2] - z) * up[2] < from) continue;
      for (let k = 0; k < 6; k++) {
        const w = k * 1.0472, c = cos25(w) * r, d = sin25(w) * r;
        if (over(p[0] + a[0] * c + b[0] * d, p[1] + a[1] * c + b[1] * d, p[2] + a[2] * c + b[2] * d) < -slack) return false;
      }
    }
    return true;
  }
  /** Every layer that reaches farther from the planet's center than `far`, as { p, r, far }: what stands in the way up there. */
  above(far3) {
    const list = [];
    for (const { rows, half } of this.all) for (let i = 0; i < rows.length; i += 4) {
      const r = rows[i + 3];
      if (!r) continue;
      const p = [rows[i], rows[i + 1], rows[i + 2]], l = hypot25(...p);
      if (l + half + r * 0.4 > far3) list.push({ p, r, far: l + half + r * 0.4 });
    }
    return list;
  }
};
function meet(a, b, gap) {
  const X = b.at[0] - a.at[0], Y = b.at[1] - a.at[1], Z = b.at[2] - a.at[2];
  if (X * X + Y * Y + Z * Z > (a.r + b.r + gap) ** 2) return false;
  let ux = a.up[0] + b.up[0], uy = a.up[1] + b.up[1], uz = a.up[2] + b.up[2];
  const l = hypot25(ux, uy, uz);
  if (l < 0.02) {
    [ux, uy, uz] = a.up;
  } else {
    ux /= l;
    uy /= l;
    uz /= l;
  }
  const lean = (u) => sqrt19(max28(0, 1 - (u[0] * ux + u[1] * uy + u[2] * uz) ** 2)), la = lean(a.up), lb = lean(b.up), A = a.rows, B = b.rows;
  for (let i = 0; i < A.length; i += 4) {
    const ra = A[i + 3];
    if (!ra) continue;
    const ta = a.half + ra * la * 0.7;
    for (let j = 0; j < B.length; j += 4) {
      const rb = B[j + 3];
      if (!rb) continue;
      const x = B[j] - A[i], y = B[j + 1] - A[i + 1], z = B[j + 2] - A[i + 2], v = x * ux + y * uy + z * uz;
      if (abs25(v) > ta + b.half + rb * lb * 0.7) continue;
      const side = x * x + y * y + z * z - v * v;
      if (side < (ra + rb + gap) ** 2) return true;
    }
  }
  return false;
}

// src/core/fields.js
var { floor: floor15, sqrt: sqrt20, sin: sin26, hypot: hypot26 } = Math;
var hash = (x, y, z, out) => {
  let h = Math.imul(x, 2654435769) ^ Math.imul(y, 3242174889) ^ Math.imul(z, 2447445413);
  h ^= h >>> 16;
  h = Math.imul(h, 2654435769);
  h ^= h >>> 15;
  const b = Math.imul(h, 3242174889), c = Math.imul(h, 2447445413);
  out[0] = ((h ^ h >>> 14) & 65535) / 65535;
  out[1] = ((b ^ b >>> 14) & 65535) / 65535;
  out[2] = ((c ^ c >>> 14) & 65535) / 65535;
  return out;
};
var tryId = [0, 0, 0];
var near2 = { id: [0, 0, 0], x: 0, y: 0, z: 0 };
function cells(x, y, z) {
  const ix = floor15(x), iy = floor15(y), iz = floor15(z), { id } = near2;
  let a = 9, b = 9;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    hash(ix + i, iy + j, iz + k, tryId);
    const r = i + 0.1 + tryId[0] * 0.8 - (x - ix), q = j + 0.1 + tryId[1] * 0.8 - (y - iy), w = k + 0.1 + tryId[2] * 0.8 - (z - iz), d = r * r + q * q + w * w;
    if (d < a) {
      b = a;
      a = d;
      id[0] = tryId[0];
      id[1] = tryId[1];
      id[2] = tryId[2];
      near2.x = r;
      near2.y = q;
      near2.z = w;
    } else if (d < b) b = d;
  }
  return sqrt20(b) - sqrt20(a);
}
var Fields = class {
  constructor(size, up) {
    this.s = 3.6 / size;
    this.up = up;
    this.known = /* @__PURE__ */ new Map();
    this.id = near2.id;
    this.edge = 0;
    this.across = 0;
    this.along = 0;
    this.dir = null;
    this.side = null;
  }
  at(x, y, z) {
    const { s } = this, k = s * 4.3, qx = x * s + 0.07 * sin26(y * k), qy = y * s + 0.07 * sin26(z * k + 2.1), qz = z * s + 0.07 * sin26(x * k + 4.2), c = cells(qx, qy, qz), { id } = near2, key = floor15(id[0] * 65535) * 65536 + floor15(id[1] * 65535);
    let way = this.known.get(key);
    if (!way) {
      const u = this.up((qx + near2.x) / s, (qy + near2.y) / s, (qz + near2.z) / s, [0, 0, 0]), a = id[0] - 0.47, b = id[1] - 0.5, d = id[2] - 0.53;
      let X = u[1] * d - u[2] * b, Y = u[2] * a - u[0] * d, Z = u[0] * b - u[1] * a;
      const l = hypot26(X, Y, Z) || 1;
      X /= l;
      Y /= l;
      Z /= l;
      this.known.set(key, way = { dir: [X, Y, Z], side: [u[1] * Z - u[2] * Y, u[2] * X - u[0] * Z, u[0] * Y - u[1] * X], key });
    }
    const { dir, side } = way;
    this.key = key;
    this.dir = dir;
    this.side = side;
    this.edge = c * 0.5 / s;
    this.across = -(near2.x * dir[0] + near2.y * dir[1] + near2.z * dir[2]) / s;
    this.along = -(near2.x * side[0] + near2.y * side[1] + near2.z * side[2]) / s;
    return this;
  }
};
var ROWS = { tulips: 3.2, tea: 1.75, paddy: 3.4, crops: [3.4, 2.6, 2.2, 0, 2.8] };
var cropOf = (id) => id[0] < 0.24 ? 0 : id[0] < 0.46 ? 1 : id[0] < 0.66 ? 2 : id[0] < 0.84 ? 3 : 4;
var riceOf = (id) => id[1] < 0.05 ? 0 : id[1] < 0.52 ? 1 : id[1] < 0.82 ? 2 : 3;
var bloomOf = (id) => id[0] < 0.27 ? 0 : id[0] < 0.5 ? 1 : id[0] < 0.72 ? 2 : id[0] < 0.88 ? 3 : 4;

// src/core/scatter.js
var { hypot: hypot27, max: max29, min: min28, abs: abs26, round: round9, PI: PI23, cos: cos26, sin: sin27, pow: pow18, sqrt: sqrt21, floor: floor16 } = Math;
var Stock = class _Stock {
  constructor() {
    this.by = /* @__PURE__ */ new Map();
  }
  add(model, id, x, y, z, turn, scale, tint = 0.5, tone = 0.5, phase = 0, open = 0.6) {
    let s = this.by.get(model);
    if (!s) this.by.set(model, s = { ids: [], data: [] });
    s.ids.push(id >>> 0);
    s.data.push(x, y, z, scale, turn[0], turn[1], turn[2], turn[3], tint, tone, phase, Math.min(0.99, open));
  }
  copy() {
    const s = new _Stock();
    for (const [k, v] of this.by) s.by.set(k, { ids: v.ids.slice(), data: v.data.slice() });
    return s;
  }
  pack() {
    const out = {};
    for (const [model, s] of this.by) out[model] = { ids: Uint32Array.from(s.ids), data: Float32Array.from(s.data) };
    return out;
  }
};
var HAND_ROOM = 0.72;
var Cells = class {
  constructor(size) {
    this.size = size;
    this.map = /* @__PURE__ */ new Map();
    this.widest = 0;
  }
  key(x, y, z) {
    return (floor16(x) + 512) * 1048576 + (floor16(y) + 512) * 1024 + floor16(z) + 512;
  }
  add(p, r, kind) {
    const k = this.key(p[0] / this.size, p[1] / this.size, p[2] / this.size);
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push([p[0], p[1], p[2], r, kind]);
    this.widest = max29(this.widest, r);
  }
  /** Is there room for something of radius r? `part` below 1 lets things stand closer. */
  free(p, r, part = 1) {
    const s = this.size, n = Math.ceil((r + this.widest) / s), X = p[0] / s, Y = p[1] / s, Z = p[2] / s;
    for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) {
      const list = this.map.get(this.key(X + x, Y + y, Z + z));
      if (list) {
        for (const o of list) if (hypot27(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < (o[3] + r) * part) return false;
      }
    }
    return true;
  }
};
var treeSize = (recipe) => lerp(0.55, 1.45, recipe.nature.size) * pow18(recipe.shape.size / 10, 0.3);
function handTree(mark, recipe) {
  const [name, number = String(mark.at)] = String(mark.kind || "").split(" "), kind = girth2[name] && name !== "bush" && name !== "rock" ? name : recipe.nature.trees[0] || "leafy";
  const r = randomFrom(`hand tree ${number}`), like = girth2[kind], grow = clamp(0.7 + (mark.amount || 0.5) * 0.6, 0.6, 1.4);
  const scale = treeSize(recipe) * grow * r.range(0.86, 1.12) * (kind === "crystal" || kind === "cactus" ? 0.85 : 1);
  return { kind, model: `${kind} ${floor16(r() * like.shapes)}`, spin: r() * PI23 * 2, scale, wide: like.wide * scale, tint: [r(), r(), r()] };
}
function scatter(t, recipe, plan, stock, spinners = []) {
  const { nature, ground: soil, marks } = recipe, R = t.shape.size, area = pow18(R / 10, 2) * (t.shape.ring ? 1.2 : 1), bare = t.shape.bare;
  const { height, coast, path, wet, keep, nor, up, info } = t, dry = t.dry;
  const seed2 = mix2(mix2(recipe.seed, recipe.land.seed), nature.seed), n = new Noise(`plants ${seed2}`);
  const blocks = new Cells(1.1), g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 }, q = [0, 0, 0];
  const room2 = stock.room = Room.of(stock, spinners);
  const probe = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 }, over = (x, y, z) => {
    const h = t.shape.distance(x, y, z);
    return h - t.ground(x, y, z, probe).height;
  }, risesClear = (name, p, turn, s, from) => room2.clear(name, ...p, turn, s, from, over);
  for (const b of plan.wonder?.rails?.bays || []) room2.add(column(0.82, 0, 0.68), ...b.p, standing(...b.up, 0), b.scale);
  for (const o of plan.taken) blocks.add(o.p, o.trees || o.r, "place");
  for (const o of plan.lamps) blocks.add(o.base, 0.1, "lamp");
  for (const o of plan.bridges) blocks.add(o.base, o.length / 2, "bridge");
  const cleared = marks.filter((m) => m.tool === "clear").map((m) => [m.at[0] * R, m.at[1] * R, m.at[2] * R, m.radius * R]);
  const isClear = (x, y, z) => cleared.some((c) => hypot27(c[0] - x, c[1] - y, c[2] - z) < c[3]);
  const lava = recipe.water.kind === "lava";
  const shade = [];
  const grown = { trees: 0, flowers: 0, rocks: 0, grass: 0, bushes: 0 };
  const tries = (name, count, each) => {
    for (let k = 0; k < count; k++) {
      const r = randomFrom(`${name} ${seed2} ${k}`);
      t.spot(r(), r(), r(), q);
      const i = t.nearest(q[0], q[1], q[2]), a = i * 3;
      if (bare && bare(up[a + 1]) > 0.02) continue;
      if (cleared.length && isClear(q[0], q[1], q[2])) continue;
      each(k, i, r, nor[a] * up[a] + nor[a + 1] * up[a + 1] + nor[a + 2] * up[a + 2]);
    }
  };
  const settle = () => t.ground(q[0], q[1], q[2], g);
  const fits = (h, wide2, from) => {
    const [x, z] = tangents(g.up), b0 = g.point[0] - g.up[0] * h, b1 = g.point[1] - g.up[1] * h, b2 = g.point[2] - g.up[2] * h;
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * PI23 * 2, c = cos26(a), s = sin27(a);
      for (const d of [0.16, wide2 * 0.6, wide2]) {
        const j = t.nearest(b0 + (x[0] * c + z[0] * s) * d, b1 + (x[1] * c + z[1] * s) * d, b2 + (x[2] * c + z[2] * s) * d), rise = height[j] - h;
        if (d < 0.2 ? abs26(rise) > 0.17 : rise > from * 0.72 + 0.06) return false;
      }
    }
    return true;
  };
  const kinds = nature.trees, size = treeSize(recipe);
  const suits = {
    leafy: () => 0.05,
    blossom: (i) => 0.05 + 0.25 * smooth(0.1, 0.6, path[i]),
    pine: (i, h) => min28(0.75, h * 0.28) - 0.1,
    poplar: () => 0,
    palm: (i, h) => dry ? 0.1 : coast[i] < 1.7 && h < 0.9 ? 0.85 : -0.75,
    willow: (i) => wet[i] > 0.02 || coast[i] < 1.1 ? 0.7 : -0.4,
    umbrella: (i, h) => 0.1 - h * 0.05,
    mushroom: () => 0,
    cactus: (i) => dry || coast[i] > 2 ? 0.15 : -0.3,
    curl: () => 0,
    puff: (i, h) => h * 0.06,
    crystal: (i, h) => h * 0.16 - 0.1,
    maple: () => 0.06,
    birch: (i, h) => 0.02 + min28(0.2, h * 0.08),
    fern: (i, h) => wet[i] > 0.02 || h < 0.8 ? 0.3 : -0.05,
    bamboo: (i) => wet[i] > 0.02 || coast[i] < 1.6 ? 0.3 : -0.1,
    baobab: (i, h) => 0.05 - h * 0.05,
    banana: (i, h) => dry || coast[i] < 2.4 ? 0.3 : -0.15,
    tulip2: () => 0.02,
    sunflower: () => 0.04,
    bells: () => 0.02,
    plume: (i) => wet[i] > 0.02 || coast[i] < 1.4 ? 0.35 : 0,
    coral: (i) => dry || coast[i] < 1.8 ? 0.35 : -0.1,
    bare: (i, h) => min28(0.3, h * 0.1),
    wisteria: (i) => 0.04 + 0.25 * smooth(0.1, 0.6, path[i]),
    dragontree: (i, h) => 0.02 + min28(0.25, h * 0.08),
    sequoia: (i, h) => 0.08 - (dry || coast[i] > 1.5 ? 0 : 0.5),
    mangrove: (i, h) => dry ? 0 : coast[i] < 1.1 && h < 0.7 ? 0.9 : -0.6,
    apple: (i, h) => 0.08 - h * 0.03,
    yucca: (i) => dry || coast[i] > 1.4 ? 0.12 : -0.2,
    agave: (i, h) => dry || coast[i] > 1 ? 0.1 : -0.15,
    lampion: () => 0,
    lupin: (i, h) => 0.05 + min28(0.2, h * 0.06),
    spiral: (i) => 0.05 + 0.3 * smooth(0.1, 0.6, path[i]),
    fanpalm: (i, h) => dry || coast[i] < 2.6 ? 0.25 : -0.2,
    calla: (i) => wet[i] > 0.02 || coast[i] < 1.5 ? 0.3 : 0
  };
  marks.forEach((m, k) => {
    if (m.tool !== "plant") return;
    q[0] = m.at[0] * R;
    q[1] = m.at[1] * R;
    q[2] = m.at[2] * R;
    settle();
    if (g.height < (dry ? -9 : 0) || isClearedLater(marks, k)) return;
    const tree = handTree(m, recipe), foot2 = [0, 1, 2].map((e) => g.point[e] - g.up[e] * g.height);
    const turn = standing(...g.up, tree.spin);
    if (!blocks.free(foot2, tree.wide, HAND_ROOM)) return;
    blocks.add(foot2, tree.wide, "tree");
    room2.add(tree.model, ...g.point, turn, tree.scale);
    stock.add(tree.model, mix2(k, 97), ...g.point, turn, tree.scale, ...tree.tint, 0.75);
    shade.push([foot2, 0.16 * tree.scale, tree.wide * 0.72, 0.42]);
    grown.trees++;
  });
  const plantTree = (kind, k, r, id, hand = false, grow = 1) => {
    const h = g.height, like = girth2[kind], s = size * grow * r.range(0.8, 1.18) * (kind === "crystal" || kind === "cactus" ? 0.85 : 1), wide2 = like.wide * s;
    const foot2 = [g.point[0] - g.up[0] * h, g.point[1] - g.up[1] * h, g.point[2] - g.up[2] * h];
    const model = `${kind} ${floor16(r() * like.shapes)}`, turn = standing(g.up[0], g.up[1], g.up[2], r() * PI23 * 2);
    if (!hand && (!blocks.free(foot2, wide2, 0.92) || !fits(h, wide2, like.from * s) || !room2.free(model, ...g.point, turn, s) || !risesClear(model, g.point, turn, s, 0.3 * s))) return false;
    blocks.add(foot2, wide2, "tree");
    room2.add(model, ...g.point, turn, s);
    stock.add(model, id, g.point[0], g.point[1], g.point[2], turn, s, r(), r(), r(), 0.75);
    shade.push([foot2, 0.16 * s, wide2 * 0.72, 0.42]);
    grown.trees++;
    return true;
  };
  if (kinds.length) {
    const want = nature.amount, count = round9(2600 * area / max29(0.5, size));
    tries("tree", count, (k, i, r, level2) => {
      const h = height[i];
      if (h < (dry ? -9 : 0.07) || level2 < 0.84 || path[i] > 0.05 || wet[i] > 0.3 || keep[i] > 0.75 || info[i * 4] < 60) return;
      const grove = 0.5 + 0.5 * n.at(q[0] * 0.23, q[1] * 0.23, q[2] * 0.23) + 0.22 * n.at(q[0] * 0.62 + 7, q[1] * 0.62, q[2] * 0.62);
      const bar = lerp(0.9, 0.12, pow18(want, 0.65));
      if (grove < bar || r() > lerp(0.4, 1, want) * smooth(-0.02, 0.16, grove - bar)) return;
      let best = kinds[0], next = kinds[0], high = -9, second = -9;
      for (let c = 0; c < kinds.length; c++) {
        const v = suits[kinds[c]](i, h) + 0.75 * n.at(q[0] * 0.17 + c * 19, q[1] * 0.17 - c * 7, q[2] * 0.17);
        if (v > high) {
          second = high;
          next = best;
          high = v;
          best = kinds[c];
        } else if (v > second) {
          second = v;
          next = kinds[c];
        }
      }
      const kind = r() < 0.12 && second > -0.4 ? next : best;
      settle();
      plantTree(kind, k, r, mix2(k, 11), false, lerp(0.72, 1.08, smooth(0, 0.35, grove - lerp(0.9, 0.15, want))));
    });
  }
  if (!dry && !lava && kinds.includes("mangrove")) tries("mangrove", round9(1500 * area * (0.3 + nature.amount)), (k, i, r) => {
    if (height[i] > 0.05 || height[i] < -0.42 || keep[i] > 0.3 || path[i] > 0.02) return;
    if (0.5 + 0.5 * n.at(q[0] * 0.3 + 90, q[1] * 0.3, q[2] * 0.3) < 0.5) return;
    settle();
    const wide2 = girth2.mangrove.wide * size, foot2 = [0, 1, 2].map((e) => g.point[e] - g.up[e] * g.height), s = size * r.range(0.8, 1.1), model = `mangrove ${floor16(r() * girth2.mangrove.shapes)}`, turn = standing(...g.up, r() * PI23 * 2);
    if (!blocks.free(foot2, wide2, 0.86) || !room2.free(model, ...foot2, turn, s)) return;
    blocks.add(foot2, wide2, "tree");
    room2.add(model, ...foot2, turn, s);
    stock.add(model, mix2(k, 13), ...foot2, turn, s, r(), r(), r(), 0.75);
    grown.trees++;
  });
  if (kinds.length && nature.amount > 0.2 && !["yucca", "cactus", "crystal"].includes(kinds[0]) && !dry) tries("log", round9(90 * area * nature.amount), (k, i, r, level2) => {
    if (height[i] < 0.25 || level2 < 0.93 || path[i] > 0.02 || wet[i] > 0.1 || keep[i] > 0.4 || coast[i] < 0.8) return;
    if (0.5 + 0.5 * n.at(q[0] * 0.23, q[1] * 0.23, q[2] * 0.23) < 0.52) return;
    settle();
    const foot2 = [0, 1, 2].map((e) => g.point[e] - g.up[e] * g.height), s = r.range(0.75, 1.05) * pow18(size, 0.3), model = `log ${floor16(r() * 3)}`, turn = standing(...g.normal, r() * 6.28);
    if (!blocks.free(foot2, 0.78 * s) || !fits(g.height, 0.7 * s, 0.02) || !room2.free(model, ...g.point, turn, s)) return;
    blocks.add(foot2, 0.72 * s, "log");
    room2.add(model, ...g.point, turn, s);
    stock.add(model, mix2(k, 17), ...g.point, turn, s, r(), r(), r(), 0.7);
    shade.push([foot2, 0.1, 0.5 * s, 0.35]);
  });
  if (!without.has(soil.cover) && nature.amount > 0.02) tries("bush", round9(420 * area * (0.35 + nature.amount)), (k, i, r, level2) => {
    if (height[i] < 0.1 || level2 < 0.8 || path[i] > 0.1 || wet[i] > 0.4 || keep[i] > 0.9 || !dry && coast[i] < 0.5) return;
    if (0.5 + 0.5 * n.at(q[0] * 0.4 + 31, q[1] * 0.4, q[2] * 0.4) < 0.58) return;
    settle();
    const s = r.range(0.42, 0.95) * pow18(size, 0.4), foot2 = [g.point[0] - g.up[0] * g.height, g.point[1] - g.up[1] * g.height, g.point[2] - g.up[2] * g.height];
    const model = `bush ${floor16(r() * 3)}`, turn = standing(g.up[0], g.up[1], g.up[2], r() * 6.28);
    if (!blocks.free(foot2, 0.52 * s) || !fits(g.height, 0.45 * s, 0.1) || !room2.free(model, ...g.point, turn, s) || !risesClear(model, g.point, turn, s, 0.14 * s)) return;
    blocks.add(foot2, 0.5 * s, "bush");
    room2.add(model, ...g.point, turn, s);
    stock.add(model, mix2(k, 23), g.point[0], g.point[1], g.point[2], turn, s, r(), r(), r(), 0.7);
    shade.push([foot2, 0.1, 0.5 * s, 0.35]);
    grown.bushes++;
  });
  if (nature.rocks > 0.01) tries("rock", round9(900 * area * nature.rocks), (k, i, r, level2) => {
    const h = height[i];
    if (h < (dry ? -9 : -0.32) || level2 < 0.7 || path[i] > 0.05 || keep[i] > 0.6 || wet[i] > 0.6 && r() < 0.8) return;
    const below = 1 - info[i * 4] / 255, shore = dry ? 0 : 1 - smooth(0.2, 0.9, abs26(coast[i])), odds = 0.06 + 0.9 * smooth(0.12, 0.4, below) + 0.4 * shore;
    if (r() > odds) return;
    settle();
    const s = (0.24 + 1.05 * pow18(r(), 2.6)) * pow18(R / 10, 0.3), foot2 = [g.point[0] - g.up[0] * h, g.point[1] - g.up[1] * h, g.point[2] - g.up[2] * h];
    if (!blocks.free(foot2, 0.46 * s)) return;
    const [x, z] = tangents(g.up), tilt = r.bell() * 0.25, a = r() * 6.28, lean2 = [0, 1, 2].map((c) => g.up[c] * 0.4 + g.normal[c] * 0.6 + (x[c] * cos26(a) + z[c] * sin27(a)) * tilt), l = hypot27(...lean2);
    const model = `rock ${floor16(r() * 5)}`, turn = standing(lean2[0] / l, lean2[1] / l, lean2[2] / l, r() * 6.28), at2 = [0, 1, 2].map((c) => g.point[c] - g.up[c] * 0.05 * s);
    if (!room2.free(model, ...at2, turn, s) || over(...at2.map((v, c) => v + lean2[c] / l * 0.3 * s)) < 0.12 * s) return;
    blocks.add(foot2, 0.44 * s, "rock");
    room2.add(model, ...at2, turn, s);
    stock.add(model, mix2(k, 31), ...at2, turn, s, r(), 0.5, r(), 0.62);
    shade.push([foot2, 0.2 * s, 0.62 * s, 0.4]);
    grown.rocks++;
  });
  const drift = (kind, salt, count, freq, bar, test) => tries(kind, count, (k, i, r, level2) => {
    if (!test(i, level2, r)) return;
    const v = 0.5 + 0.5 * n.at(q[0] * freq + salt, q[1] * freq, q[2] * freq - salt);
    if (v < bar || r() > smooth(bar, bar + 0.1, v)) return;
    settle();
    const foot2 = [g.point[0] - g.up[0] * g.height, g.point[1] - g.up[1] * g.height, g.point[2] - g.up[2] * g.height];
    if (!blocks.free(foot2, 0.05, 0.62)) return;
    const s = r.range(0.75, 1.2) * pow18(R / 10, 0.2);
    stock.add(`${kind} ${floor16(r() * 4)}`, mix2(k, salt * 7 + 41), g.point[0], g.point[1], g.point[2], standing(g.up[0], g.up[1], g.up[2], r() * 6.28), s, r(), r(), r(), 0.85);
    grown.flowers++;
  });
  if (nature.flowers > 0.01 && !tilled.has(soil.cover)) {
    const many3 = round9(4200 * area * nature.flowers), bar = lerp(0.76, 0.54, nature.flowers);
    const meadow = (i, level2) => height[i] > 0.12 && level2 > 0.82 && path[i] < 0.25 && wet[i] < 0.35 && (dry || coast[i] > 0.35) && info[i * 4] > 120;
    drift("daisy", 3, many3, 0.42, bar, meadow);
    drift("tulip", 9, many3, 0.46, bar, meadow);
    drift("bell", 15, many3, 0.5, bar, meadow);
  }
  marks.forEach((m, k) => {
    if (m.tool !== "flower") return;
    const r = randomFrom(`hand flowers ${m.at}`), kind = ["daisy", "tulip", "bell"].includes(m.kind) ? m.kind : ["daisy", "tulip", "bell"][floor16(r() * 3)], c = [m.at[0] * R, m.at[1] * R, m.at[2] * R], l = hypot27(...c), [x, z] = tangents(c.map((v) => v / l)), rad = m.radius * R;
    for (let e = 0; e < round9(6 + 40 * rad * (m.amount || 0.5)); e++) {
      const a = r() * 6.28, d = sqrt21(r()) * rad;
      for (let o = 0; o < 3; o++) q[o] = c[o] + (x[o] * cos26(a) + z[o] * sin27(a)) * d;
      settle();
      if (g.height < 0.05 || path[g.vertex] > 0.4 || g.normal[0] * g.up[0] + g.normal[1] * g.up[1] + g.normal[2] * g.up[2] < 0.75) continue;
      stock.add(`${kind} ${floor16(r() * 4)}`, mix2(k * 100 + e, 53), g.point[0], g.point[1], g.point[2], standing(g.up[0], g.up[1], g.up[2], r() * 6.28), r.range(0.8, 1.2), r(), r(), r(), 0.85);
      grown.flowers++;
    }
  });
  if (!dry && !lava) {
    tries("reed", round9(1300 * area), (k, i, r, level2) => {
      if (height[i] < -0.1 || height[i] > 0.22 || level2 < 0.8 || abs26(coast[i]) > 0.3 || path[i] > 0.02 || keep[i] > 0.3) return;
      if (0.5 + 0.5 * n.at(q[0] * 0.5 + 60, q[1] * 0.5, q[2] * 0.5) < 0.62) return;
      settle();
      if (!blocks.free([g.point[0] - g.up[0] * g.height, g.point[1] - g.up[1] * g.height, g.point[2] - g.up[2] * g.height], 0.08)) return;
      stock.add(`reed ${floor16(r() * 3)}`, mix2(k, 61), g.point[0], g.point[1], g.point[2], standing(g.up[0], g.up[1], g.up[2], r() * 6.28), r.range(0.6, 1.05), r(), r(), r(), 0.8);
    });
    if (soil.beach > 0.1) tries("driftwood", round9(110 * area), (k, i, r, level2) => {
      if (height[i] < 0.05 || height[i] > 0.3 || level2 < 0.92 || coast[i] > 0.9 || keep[i] > 0.4) return;
      settle();
      const foot2 = [0, 1, 2].map((e) => g.point[e] - g.up[e] * g.height), s = r.range(0.7, 1.1), model = `driftwood ${floor16(r() * 3)}`, turn = standing(...g.normal, r() * 6.28);
      if (!blocks.free(foot2, 0.42 * s) || !room2.free(model, ...g.point, turn, s)) return;
      blocks.add(foot2, 0.38 * s, "wood");
      room2.add(model, ...g.point, turn, s);
      stock.add(model, mix2(k, 69), ...g.point, turn, s, r(), r(), r(), 0.95);
    });
    if (["water", "glow", "ink", "opal", "milk"].includes(recipe.water.kind) && recipe.water.waves < 0.62) tries("lilypad", round9(1500 * area), (k, i, r) => {
      if (height[i] > -0.12 || height[i] < -0.75 || keep[i] > 0.3) return;
      if (0.5 + 0.5 * n.at(q[0] * 0.42 + 130, q[1] * 0.42, q[2] * 0.42) < 0.68) return;
      settle();
      const foot2 = [0, 1, 2].map((e) => g.point[e] - g.up[e] * g.height), s = r.range(0.7, 1.15) * pow18(R / 10, 0.2);
      if (!blocks.free(foot2, 0.4 * s)) return;
      blocks.add(foot2, 0.38 * s, "lily");
      stock.add(`lilypad ${floor16(r() * 3)}`, mix2(k, 63), ...foot2, standing(...g.up, r() * 6.28), s, r(), -1, r(), 0.95);
    });
    if (soil.beach > 0.1) tries("shell", round9(260 * area), (k, i, r, level2) => {
      if (height[i] < 0.03 || height[i] > 0.24 || level2 < 0.9 || coast[i] > 0.7) return;
      settle();
      stock.add("shell 0", mix2(k, 67), g.point[0], g.point[1], g.point[2], standing(g.normal[0], g.normal[1], g.normal[2], r() * 6.28), r.range(0.6, 1.1), r(), r(), 0, 1);
    });
  }
  const snowLine = soil.snow > 1e-3 ? lerp(5.6, -0.6, pow18(soil.snow, 0.62)) : 99, near3 = pow18(R / 10, 0.2), foot = [0, 0, 0];
  const beach = () => 0.25 + soil.beach * 0.9 * (0.5 + 0.5 * n.at(q[0] * 0.5, q[1] * 0.5, q[2] * 0.5));
  const isOpen = (i, level2, least = 0.1) => height[i] >= least && level2 >= 0.8 && path[i] <= 0.12 && wet[i] <= 0.7 && height[i] <= snowLine - 0.3 && (dry || coast[i] >= beach());
  const isFree = (r = 0) => {
    for (let e = 0; e < 3; e++) foot[e] = g.point[e] - g.up[e] * g.height;
    for (const o of plan.taken) if (o.kind !== "pier" && !o.over && hypot27(o.p[0] - foot[0], o.p[1] - foot[1], o.p[2] - foot[2]) < o.r * 0.86 + r) return false;
    return r ? blocks.free(foot, r, 0.9) : true;
  };
  const stand = (model, k, salt, s, spin, { sink = 0, open = 0.7, tone = null, r }) => {
    stock.add(model, mix2(k, salt), g.point[0] - g.up[0] * sink, g.point[1] - g.up[1] * sink, g.point[2] - g.up[2] * sink, Array.isArray(spin) ? spin : standing(...lean(), spin), s, r(), tone ?? r(), r(), open);
    grown.grass++;
  };
  const lean = () => {
    const x = g.up[0] * 0.5 + g.normal[0] * 0.5, y = g.up[1] * 0.5 + g.normal[1] * 0.5, z = g.up[2] * 0.5 + g.normal[2] * 0.5, l = hypot27(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const tufts = (count, tall, test = () => true) => tries("tuft", count, (k, i, r, level2) => {
    if (!isOpen(i, level2)) return;
    const v = 0.5 + 0.5 * n.at(q[0] * 0.55 + 80, q[1] * 0.55, q[2] * 0.55);
    if (r() > lerp(0.12, 1, smooth(0.3, 0.62, v))) return;
    settle();
    if (!isFree() || !test()) return;
    stand(`tuft ${floor16(r() * 4)}`, k, 71, tall * lerp(0.6, 1.25, v) * r.range(0.7, 1.25), r() * 6.28, { r });
  });
  const strew = (count, bar, salt, each, { r: room3 = 0, least = 0.1 } = {}) => tries(`strewn ${salt}`, count, (k, i, r, level2) => {
    if (!isOpen(i, level2, least)) return;
    const v = 0.5 + 0.5 * n.at(q[0] * 0.34 + salt, q[1] * 0.34, q[2] * 0.34 - salt);
    if (v < bar + 0.24 * (r() - 0.5)) return;
    settle();
    if (isFree(room3)) each(k, r, v);
  });
  const fields2 = tilled.has(soil.cover) || soil.cover === "quilt" ? new Fields(R, (x, y, z, out) => t.shape.up(x, y, z, out)) : null;
  const inRows = (count, rowsOf, gapOf, edge, each, room3 = 0) => {
    const filled = /* @__PURE__ */ new Set();
    tries("rows", count, (k, i, r, level2) => {
      if (!isOpen(i, level2)) return;
      settle();
      const f = fields2.at(g.point[0], g.point[1], g.point[2]), rows = rowsOf(f.id), gap = gapOf(f.id);
      if (!rows || f.edge < edge) return;
      const row = floor16(f.across * rows), col = floor16(f.along / gap), key = `${f.key} ${row} ${col}`;
      if (filled.has(key)) return;
      filled.add(key);
      const a = (row + 0.5) / rows - f.across, b = (col + 0.5) * gap - f.along, { dir, side, key: own } = f;
      for (let e = 0; e < 3; e++) q[e] = g.point[e] + dir[e] * a + side[e] * b;
      settle();
      const j = g.vertex, flat2 = nor[j * 3] * up[j * 3] + nor[j * 3 + 1] * up[j * 3 + 1] + nor[j * 3 + 2] * up[j * 3 + 2];
      if (!isOpen(j, flat2) || abs26(g.height - height[i]) > 0.45) return;
      const now = fields2.at(g.point[0], g.point[1], g.point[2]);
      if (now.key !== own || now.edge < edge * 0.6 || !isFree(room3)) return;
      each(k, r, now, () => facing(lean(), [now.dir[0], now.dir[1], now.dir[2]]), i);
    });
  };
  const many2 = (perMeter) => round9(perMeter * 1256 * area), { cover } = soil;
  if (cover === "grass" && soil.grass > 0.02) tufts(round9(34e3 * area * lerp(0.55, 1, soil.grass)), lerp(0.075, 0.27, pow18(soil.grass, 1.2)) * near3);
  else if (cover === "tulips") inRows(many2(22), () => ROWS.tulips, () => 0.43, 0.13, (k, r, f, turn) => stand(`rowflower ${bloomOf(f.id) + 5 * floor16(r() * 2)}`, k, 73, r.range(0.9, 1.12), turn(), { r, tone: 0.3 + 0.5 * r() }));
  else if (cover === "tea") inRows(many2(16), () => ROWS.tea, () => 0.82, 0.3, (k, r, f, turn) => stand(`teabush ${floor16(r() * 4)}`, k, 74, r.range(0.96, 1.04), turn(), { r, sink: 0.02 }), 0.36);
  else if (cover === "paddy") {
    inRows(many2(30), () => ROWS.paddy, () => 1 / 4.2, 0.17, (k, r, f, turn) => {
      const stage = riceOf(f.id);
      if (stage) stand(`rice ${(stage - 1) * 2 + floor16(r() * 2)}`, k, 75, r.range(0.85, 1.12), r() * 6.28, { r });
    });
    tufts(many2(16), 0.13 * near3, () => fields2.at(g.point[0], g.point[1], g.point[2]).edge < 0.12);
  } else if (cover === "quilt") {
    tries("hay", round9(260 * area), (k, i, r, level2) => {
      if (!isOpen(i, level2) || level2 < 0.93) return;
      settle();
      const f = fields2.at(g.point[0], g.point[1], g.point[2]);
      if (cropOf(f.id) !== 3 || f.edge < 0.42 || !isFree(0.5)) return;
      blocks.add([...foot], 0.42, "hay");
      stock.add(`haybale ${floor16(r() * 2)}`, mix2(k, 83), ...g.point, standing(...g.normal, r() * 6.28), r.range(0.72, 0.9), r(), r(), r(), 0.8);
      shade.push([[...foot], 0.2, 0.5, 0.45]);
    });
    inRows(many2(26), (id) => ROWS.crops[cropOf(id)], (id) => [0.3, 0.36, 0.27, 1, 0.3][cropOf(id)], 0.17, (k, r, f, turn) => {
      const crop = cropOf(f.id);
      if (crop === 1 && !blocks.free(foot, 0.12, 0.9)) return;
      if (crop === 4 && r() < 0.25) return;
      stand(crop === 0 ? `wheat ${floor16(r() * 3)}` : crop === 1 ? `cabbage ${floor16(r() * 3)}` : crop === 2 ? `lavender ${floor16(r() * 3)}` : `rice ${floor16(r() * 2)}`, k, 76, r.range(0.88, 1.14), crop === 0 ? turn() : r() * 6.28, { r });
    });
    tufts(many2(14), 0.14 * near3, () => {
      const f = fields2.at(g.point[0], g.point[1], g.point[2]);
      return cropOf(f.id) === 3 || f.edge < 0.13;
    });
  } else if (cover === "leaves") strew(many2(3.4), 0.36, 77, (k, r) => stand(`fallen ${floor16(r() * 6)}`, k, 77, r.range(0.8, 1.25) * near3, r() * 6.28, { r, sink: -4e-3 }));
  else if (cover === "petals") strew(many2(1.7), 0.42, 78, (k, r) => stand(`petal ${floor16(r() * 4)}`, k, 78, r.range(0.9, 1.4) * near3, r() * 6.28, { r, sink: -4e-3 }));
  else if (cover === "heath") strew(many2(5), 0.3, 79, (k, r, v) => {
    const w = n.at(q[0] * 0.5 + 5, q[1] * 0.5, q[2] * 0.5), s = r.range(0.7, 1.2) * near3;
    stand(`heather ${(w < -0.24 ? 3 : w < 0.1 ? 0 : w < 0.4 ? 2 : 1) + 4 * floor16(r() * 2)}`, k, 79, s, r() * 6.28, { r });
    blocks.add([...foot], 0.1 * s, "cushion");
  }, { r: 0.12 });
  else if (cover === "salt") strew(many2(0.7), 0.5, 80, (k, r) => stand(`saltstone ${floor16(r() * 4)}`, k, 80, r.range(0.6, 1.5) * near3, r() * 6.28, { r }), { r: 0.06 });
  else if (cover === "lichen" || cover === "moss") strew(many2(cover === "moss" ? 1.6 : 0.9), 0.46, 81, (k, r) => {
    const s = r.range(0.7, 1.5) * near3;
    stand(`moss ${floor16(r() * 4) + (cover === "lichen" ? 4 : 0)}`, k, 81, s, r() * 6.28, { r });
    blocks.add([...foot], 0.12 * s, "cushion");
  }, { r: 0.14 });
  else if (cover === "crystals" || cover === "frost") strew(many2(cover === "frost" ? 0.4 : 1.7), cover === "frost" ? 0.6 : 0.42, 82, (k, r) => {
    const s = r.range(0.55, 1.35) * near3;
    stand(`shard ${floor16(r() * 6)}`, k, 82, s, r() * 6.28, { r });
    blocks.add([...foot], 0.07 * s, "crystal");
  }, { r: 0.08 });
  for (const o of plan.items) shade.push([o.base, o.r * 0.55, o.r * 1.1, 0.42]);
  for (const o of plan.lamps) shade.push([o.base, 0.05, 0.16, 0.4]);
  for (const [p, inner, outer, dark] of shade) for (const i of t.within(p[0], p[1], p[2], outer)) {
    const a = i * 3, d = hypot27(t.base[a] - p[0], t.base[a + 1] - p[1], t.base[a + 2] - p[2]);
    info[i * 4] *= 1 - dark * (1 - smooth(inner, outer, d));
  }
  stock.blocks = blocks;
  return grown;
}
var without = /* @__PURE__ */ new Set(["bare", "salt", "crystals", "tulips", "tea", "paddy", "quilt"]);
var tilled = /* @__PURE__ */ new Set(["tulips", "tea", "paddy", "salt", "crystals"]);
var isClearedLater = (marks, k) => marks.slice(k + 1).some((m) => m.tool === "clear" && hypot27(m.at[0] - marks[k].at[0], m.at[1] - marks[k].at[1], m.at[2] - marks[k].at[2]) < m.radius);

// src/core/heavens.js
var { hypot: hypot28, max: max30, min: min29, round: round10, PI: PI24, cos: cos27, sin: sin28, pow: pow19, sqrt: sqrt22 } = Math;
function firstView(spot, high = spot.high ?? 0.5, side = spot.forward ? 0 : 0.5) {
  const U = spot.up, F = spot.forward || tangents(U)[1], S = [U[1] * F[2] - U[2] * F[1], U[2] * F[0] - U[0] * F[2], U[0] * F[1] - U[1] * F[0]];
  const f = [0, 1, 2].map((k) => F[k] * cos27(side) - S[k] * sin28(side));
  const view = [0, 1, 2].map((k) => U[k] * cos27(high) + f[k] * sin28(high)), up = [0, 1, 2].map((k) => U[k] * sin28(high) - f[k] * cos27(high));
  return { view, up, right: [up[1] * view[2] - up[2] * view[1], up[2] * view[0] - up[0] * view[2], up[0] * view[1] - up[1] * view[0]] };
}
var posed = (up, dir) => [...standing(up[0], up[1], up[2], facing(up, dir))];
var mixed3 = (seen, right, up, view) => {
  const v = [0, 1, 2].map((k) => seen.right[k] * right + seen.up[k] * up + seen.view[k] * view), l = hypot28(...v);
  return v.map((c) => c / l);
};
var layers2 = [["koi", 0.8, 0.8], ["cranes", 0.6, 0.95], ["birds", 0.55, 0.7], ["rays", 1.2, 1.35], ["dragon", 0.95, 1.2], ["airship", 0.45, 1.15], ["turtle", 0.8, 2.2], ["whale", 0.9, 1.25]];
function planSky(t, recipe, plan, spots2, room2 = new Room()) {
  const { sky } = recipe, R = t.shape.size, seed2 = mix2(recipe.seed, sky.seed), reach2 = t.shape.reach;
  const area = pow19(R / 10, 2), g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 };
  const first = spots2.find((s) => s.kind === "start"), start = first?.position, seen = firstView(first || { up: [0, 0.6, 0.8] });
  let high = 0;
  for (let i = 0; i < t.count; i++) if (t.height[i] > high) high = t.height[i];
  const tall = plan.items.map((o) => ({ base: o.base, r: o.r, top: o.level + (kindOf(o.kind)?.tall || 1.6) * (o.scale || 1) })), far3 = (a, b) => hypot28(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const rails = (plan.wonder?.rails?.taken || []).filter((o) => o.top);
  for (const o of rails) {
    tall.push({ base: o.p, r: o.r, top: o.top });
    high = max30(high, o.top - 0.35);
  }
  for (const o of room2.all) if (typeof o.name === "string" && girth2[o.name.split(" ")[0]]) {
    const tip = o.at.map((v, k) => v + o.up[k] * o.half * 8), i = t.nearest(...o.at) * 3, h = (tip[0] - t.base[i]) * o.up[0] + (tip[1] - t.base[i + 1]) * o.up[1] + (tip[2] - t.base[i + 2]) * o.up[2];
    let r = 0;
    for (let k = 3; k < o.rows.length; k += 4) r = max30(r, o.rows[k]);
    tall.push({ base: tip.map((v, k) => v - o.up[k] * h), r, top: h });
  }
  const roofs = (p, reach3) => tall.reduce((m, o) => far3(o.base, p) < o.r + reach3 ? max30(m, o.top) : m, 0);
  const free = (p, room3) => t.shape.distance(p[0], p[1], p[2]) > room3;
  const giant = plan.wonder && !plan.wonder.sky && !plan.wonder.rails ? plan.wonder : null, gd = giant && giant.base.map((v) => v / hypot28(...giant.base));
  const clouds = [], random = randomFrom(`clouds ${seed2}`), many2 = min29(26, round10(sky.clouds * 21 * pow19(area, 0.8)));
  for (let k = 0, tries = 0; k < many2 && tries < many2 * 14; tries++) {
    const p = t.spot(random(), random(), random()), luck = random();
    t.ground(p[0], p[1], p[2], g);
    const up = [...g.up], long = random.range(1.25, 2.5) * pow19(R / 10, 0.4) * (luck > 0.82 ? 1.35 : 1), size = [long, long * random.range(0.42, 0.54), long * random.range(0.58, 0.8)];
    if (start && hypot28(p[0] - start[0], p[1] - start[1], p[2] - start[2]) < 3.4) continue;
    if (clouds.some((c) => hypot28(c.base[0] - p[0], c.base[1] - p[1], c.base[2] - p[2]) < (c.size[0] + long) * 0.86)) continue;
    let top2 = max30(0, g.height);
    const [x, z] = tangents(up);
    for (let a = 0; a < 10; a++) for (const d of [0.5, 1]) {
      const c = cos27(a * 0.628) * (long + 0.7) * d, s = sin28(a * 0.628) * (long + 0.7) * d, i = t.nearest(p[0] + x[0] * c + z[0] * s, p[1] + x[1] * c + z[1] * s, p[2] + x[2] * c + z[2] * s);
      top2 = max30(top2, t.height[i]);
    }
    const lift = max30(top2 + 2.9, roofs(p, long + 0.4) + 0.5 + size[1], 3.3) + size[1] * 0.55 + random.range(0, 1.1), middle = [0, 1, 2].map((n) => g.point[n] + up[n] * (lift - g.height));
    if (lift > 8.2 || !free(middle, long * 0.92 + 0.5)) continue;
    clouds.push({ base: [0, 1, 2].map((n) => g.point[n] - up[n] * g.height), up, lift, size, turn: random() * PI24 * 2, seed: random(), drift: random.range(0.35, 0.8) });
    k++;
  }
  const friends = [], has = (k) => sky.friends.includes(k), some = pow19(R / 10, 0.5), air = new Room(), rf = randomFrom(`friends ${seed2}`), rk = randomFrom(`koi ${seed2}`), rw = randomFrom(`rays ${seed2}`);
  const claim = (base, up, r, low, tip) => {
    const o = [column(r, low, tip), ...base, standing(up[0], up[1], up[2], 0), 1, 0.05];
    if (!room2.free(...o) || !air.free(...o)) return false;
    air.add(...o);
    return true;
  };
  if (has("balloons")) for (let k = 0, tries = 0, n = round10(2 + area * 1.6); k < n && tries < n * 6; tries++) {
    const p = t.spot(rf(), rf(), rf()), luck = rf(), scale = rf.range(0.75, 1), phase = rf() * PI24 * 2, beat = rf(), turnY = rf() * PI24 * 2;
    t.ground(p[0], p[1], p[2], g);
    const up = [...g.up], base = [0, 1, 2].map((n4) => g.point[n4] - up[n4] * g.height);
    let top2 = 0;
    for (const i of t.within(p[0], p[1], p[2], 1.6)) top2 = max30(top2, t.height[i]);
    const lift = max30(top2 + 3, 3.2) + luck * 0.9;
    if (top2 > 4 || clouds.some((c) => far3(c.base, base) < c.size[0] + 1.6) || !claim(base, up, 0.57 * scale + 0.34, lift - 0.24, lift + 2.05 * scale + 0.24)) continue;
    friends.push({ kind: "balloon", base, up, lift, phase, beat, scale, turnY });
    k++;
  }
  if (has("jellies")) for (let k = 0, tries = 0; k < round10(3 + area * 3) && tries < 90; tries++) {
    const p = t.spot(rk(), rk(), rk());
    t.ground(p[0], p[1], p[2], g);
    const up = [...g.up], base = [0, 1, 2].map((n) => g.point[n] - up[n] * g.height), scale = rk.range(0.95, 1.65) * some;
    let top2 = 0;
    for (const i of t.within(p[0], p[1], p[2], 1.1)) top2 = max30(top2, t.height[i]);
    const lift = top2 + rk.range(2.3, 3.8), at2 = [0, 1, 2].map((n) => base[n] + up[n] * lift);
    if (top2 > 3.4 || !free(at2, 1.1) || clouds.some((c) => far3(c.base, base) < c.size[0] + 0.8) || !claim(base, up, 0.6 + 0.42 * scale, lift - 0.55 - 1 * scale, lift + 0.55 + 0.36 * scale)) continue;
    friends.push({ kind: "jelly", base, up, lift, phase: rk() * PI24 * 2, beat: rk(), scale, turnY: rk() * PI24 * 2, look: k % 3 });
    k++;
  }
  const seenAt = (axis, right, upward, front) => {
    const want = mixed3(seen, right, upward, front), c = [axis[1] * 0.94 - axis[2] * 0.13, axis[2] * 0.31 - axis[0] * 0.94, axis[0] * 0.13 - axis[1] * 0.31], l = hypot28(...c), X = c.map((v) => v / l), Z = [axis[1] * X[2] - axis[2] * X[1], axis[2] * X[0] - axis[0] * X[2], axis[0] * X[1] - axis[1] * X[0]];
    return Math.atan2(Z[0] * want[0] + Z[1] * want[1] + Z[2] * want[2], X[0] * want[0] + X[1] * want[1] + X[2] * want[2]);
  };
  const above = reach2 + high, layer = {}, dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], round32 = (r, low, wide2) => {
    const lean = r.range(low, wide2), turn = r() * PI24 * 2;
    return [sin28(lean) * cos27(turn), cos27(lean), sin28(lean) * sin28(turn)];
  };
  const walls2 = [...room2.above(above + 0.9), ...air.above(above + 0.9)], rl = randomFrom(`layers ${seed2}`);
  let top = above + 0.95;
  if (layers2.some(([kind]) => has(kind))) for (let k = 0; k < 6; k++) {
    let open = 0;
    for (let n = 0; n < 40; n++) {
      const a = round32(rl, 0.1, 1.2);
      if (!walls2.some((o) => o.far > top && Math.abs(dot2(a, o.p)) < o.r + 1)) open++;
    }
    if (open > 11) break;
    top += 0.6;
  }
  for (const [kind, below, over] of layers2) if (has(kind)) {
    const k = kind === "birds" || kind === "cranes" ? max30(1, some) : max30(0.85, some);
    layer[kind] = top + below * k;
    top = layer[kind] + over * k + 0.15;
  }
  const down = Object.fromEntries(layers2.map(([kind, below]) => [kind, below * some + 0.1])), lanes = [];
  const lane = (kind, name, { low, wide: wide2, speed, out, crew, show }) => {
    const r = randomFrom(`lane ${kind} ${lanes.length} ${seed2}`), far4 = layer[kind], s02 = min29(...crew.map((o) => o.side)) - out, s12 = max30(...crew.map((o) => o.side)) + out, near3 = walls2.filter((o) => o.far > far4 - down[kind]), size = max30(...crew.map((o) => hypot28(o.lag, o.side))) + out;
    const course = (axis, phase, dir) => {
      const c = [axis[1] * 0.94 - axis[2] * 0.13, axis[2] * 0.31 - axis[0] * 0.94, axis[0] * 0.13 - axis[1] * 0.31], l = hypot28(...c), X = c.map((v) => v / l), Z = [axis[1] * X[2] - axis[2] * X[1], axis[2] * X[0] - axis[0] * X[2], axis[0] * X[1] - axis[1] * X[0]];
      return (w, lag = 0, side = 0) => {
        const a = phase + dir * (w - lag / far4), x = cos27(a) * far4, z = sin28(a) * far4;
        return [0, 1, 2].map((i) => X[i] * x + Z[i] * z + axis[i] * side);
      };
    };
    let best = null, most = -1e9;
    for (let k = 0; k < 90 && most <= 0; k++) {
      const axis = round32(r, low, wide2), dir = show ? 1 : r() < 0.5 ? 1 : -1, luck = r() * PI24 * 2, phase = show ? seenAt(axis, ...show) : luck;
      if (gd && k < 30 && Math.abs(dot2(axis, gd)) < 0.34) continue;
      let clear = 1;
      for (const o of near3) {
        const d = dot2(axis, o.p);
        clear = min29(clear, max30(s02 - d, d - s12) - o.r);
      }
      const own = course(axis, phase, dir);
      if (clear > 0) for (const o of lanes) {
        if (o.kind !== kind) continue;
        for (let n = 0; n < 120 && clear > 0; n++) {
          const w = n / 120 * PI24 * 2, a = own(w), b = o.course(w);
          if (far3(a, b) < size + o.size && crew.some((p) => {
            const A = own(w, p.lag, p.side);
            return o.crew.some((q) => far3(A, o.course(w, q.lag, q.side)) < out + o.out + 0.3);
          })) clear = -0.2;
        }
      }
      if (clear > most) {
        most = clear;
        best = { kind, crew, out, size, course: own, axis, dir, phase };
      }
    }
    lanes.push(best);
    for (const { lag, side, rise = 0, ...o } of crew) friends.push({ kind: name, axis: best.axis, far: far4 + rise, phase: best.phase - best.dir * lag / far4, side, speed: best.dir * speed, ...o });
  };
  let ring = null;
  if (sky.ring !== "none") {
    const r = randomFrom(`ring ${seed2}`), lean = (0.05 + sky.ringTilt * 1.05) * (r() < 0.5 ? -1 : 1), open = r.range(0.26, 0.42), inner = max30(reach2 * 1.4, above + 3.6, top + 0.3), wide2 = lerp(1.6, 7.4, sky.ringSize) * pow19(R / 10, 0.8);
    ring = { kind: sky.ring, axis: mixed3(seen, sin28(lean) * cos27(open), cos27(lean) * cos27(open), sin28(open)), inner, outer: inner + wide2, seed: r() };
  }
  const broad2 = { stone: 1.08, ice: 1.03, garden: 1.65, crystal: 1.09, ringed: 1.14, broken: 0.95 };
  let shell = top + 0.6;
  const moons = [], rm = randomFrom(`moons ${seed2}`), kinds = Object.keys(moonKinds).slice(1), bag = [];
  for (let k = 0; k < sky.moons; k++) {
    if (!bag.length) for (const o of kinds) bag.splice(Math.floor(rm() * (bag.length + 1)), 0, o);
    const kind = sky.moon === "any" ? bag.pop() : sky.moon, size = rm.range(0.9, 1.6) * pow19(R / 10, 0.6) * (k ? 0.8 : 1.15) * (kind === "ringed" ? 1.3 : kind === "garden" || kind === "broken" ? 1.15 : 1), luckFar = rm(), wide2 = size * broad2[kind], far4 = k ? shell + luckFar * 0.9 + wide2 : max30((ring ? ring.outer + 2.6 : reach2 * 1.75) + luckFar * 1.6 + size, shell + wide2);
    shell = far4 + wide2 + 0.5;
    const lean = rm.range(-0.5, 0.5), axis = mixed3(seen, sin28(lean), cos27(lean), rm.range(0.15, 0.4)), [x, z] = tangents(axis), want = mixed3(seen, k % 2 ? 0.86 : -0.86, 0.4, -0.25);
    const spot = Math.atan2(z[0] * want[0] + z[1] * want[1] + z[2] * want[2], x[0] * want[0] + x[1] * want[1] + x[2] * want[2]), luck = rm() * PI24 * 2;
    moons.push({
      size,
      far: far4,
      axis,
      phase: k < 2 ? spot : luck,
      speed: 0.055 / (1 + k * 0.45),
      kind,
      look: Math.floor(rm() * moonLooks),
      beat: rm() * 6,
      // its up, and the side it shows to whoever looks first: an open heart faces them, a gap is seen from the side
      turn: posed(mixed3(seen, rm.range(-0.25, 0.25), 1, rm.range(-0.1, 0.25)), mixed3(seen, (want[0] * seen.right[0] + want[1] * seen.right[1] + want[2] * seen.right[2] < 0 ? 1 : -1) * (kind === "broken" ? 1.6 : 0.35), 0.25, 1)),
      still: kind === "crystal" || kind === "broken"
    });
  }
  if (has("birds")) for (let f = 0; f < round10(1 + area * 1.4); f++) {
    const n = rf.int(3) + 4;
    lane("birds", "bird", { low: 0.1, wide: 1.2, speed: 0.17, out: 0.68, crew: Array.from({ length: n }, (_, k) => {
      const row = Math.ceil(k / 2);
      return { lag: row * 0.76, side: k ? (k % 2 ? 1 : -1) * row * 0.66 : 0, rise: rf.bell() * 0.12, beat: rf(), scale: rf.range(0.85, 1.1), turnY: rf() };
    }) });
  }
  if (has("koi")) for (let f = 0; f < round10(1 + area * 0.7); f++) {
    const n = 4 + rk.int(3);
    lane("koi", "koi", { low: 0.2, wide: 1.1, speed: 0.062, out: 0.46 * some + 0.38, crew: Array.from({ length: n }, (_, k) => ({ lag: k * 2.7 * some * rk.range(0.92, 1.1), side: (k % 2 ? 1 : -1) * rk.range(0.5, 1.7), rise: rk.bell() * 0.2, beat: rk(), scale: rk.range(1.15, 1.7) * some, look: (k + f) % 3 })) });
  }
  if (has("cranes")) for (let f = 0; f < round10(1 + area * 0.8); f++) {
    const n = 5 + rw.int(3), lean = rw() < 0.5 ? 1 : -1;
    lane("cranes", "crane", { low: 0.1, wide: 1.1, speed: 0.105, out: 0.98, crew: Array.from({ length: n }, (_, k) => ({ lag: k * 1.2, side: lean * k * 0.8, rise: k * 0.03, beat: rw(), scale: rw.range(1, 1.15) * pow19(some, 0.4) })) });
  }
  if (has("rays")) for (let f = 0; f < round10(1 + area * 0.5); f++) {
    const n = 3 + rw.int(2), look = rw.int(3);
    lane("rays", "ray", { low: 0.15, wide: 0.9, speed: 0.05, out: 1.4 * some + 0.12, crew: Array.from({ length: n }, (_, k) => ({ lag: k * 3.9 * some * (1 + rw() * 0.12), side: k ? (k % 2 ? 1 : -1) * rw.range(1.5, 2.3) * some : 0, rise: k ? rw.range(-0.35, 0.35) : 0, beat: rw(), scale: (k ? rw.range(0.75, 1) : 1.4) * some, look: (look + (k === 2 ? 1 : 0)) % 3 })) });
  }
  const alone = (kind, size, wide2, more) => {
    if (has(kind)) lane(kind, kind, { ...more, out: wide2 * size + 0.16, crew: [{ lag: 0, side: 0, beat: rw(), scale: size }] });
  };
  alone("whale", some, 1.13, { low: 0.15, wide: 0.6, speed: 0.055, show: [-0.6, 0.3, 0.7] });
  alone("turtle", 1.2 * some, 1.37, { low: 0.1, wide: 0.5, speed: 0.034, show: [0.55, 0.35, 0.72] });
  alone("airship", 1.12 * some, 0.38, { low: 0.1, wide: 0.5, speed: 0.04, show: [0.62, 0.45, 0.62] });
  alone("dragon", 1.05 * some, 1.7, { low: 0.25, wide: 0.8, speed: 0.085 * pow19(10 / R, 0.7), show: [0.5, 0.1, 0.85] });
  if (has("dragonflies")) for (let k = 0, tries = 0; k < round10(15 * area) && tries < 700; tries++) {
    const p = t.spot(rw(), rw(), rw()), i = t.nearest(p[0], p[1], p[2]);
    if (t.height[i] < (t.dry ? 0 : -0.5) || !t.dry && t.coast[i] > 0.8 && t.wet[i] < 0.05 && tries < 500) continue;
    t.ground(p[0], p[1], p[2], g);
    const h = max30(0, g.height), up = [...g.up], base = [0, 1, 2].map((n) => g.point[n] - up[n] * (g.height - h)), lift = rw.range(0.4, 0.8);
    if (!claim(base, up, 0.86, lift - 0.24, lift + 0.24)) continue;
    friends.push({ kind: "dragonfly", base, up, lift, phase: rw() * PI24 * 2, beat: rw(), scale: rw.range(0.95, 1.25), turnY: rw() * PI24 * 2, look: rw.int(3) });
    k++;
  }
  if (has("butterflies")) for (let k = 0, tries = 0; k < round10(26 * area) && tries < 160 * area; tries++) {
    const p = t.spot(rf(), rf(), rf()), i = t.nearest(p[0], p[1], p[2]), lift = rf.range(0.35, 0.8);
    if (t.height[i] < 0.15) continue;
    t.ground(p[0], p[1], p[2], g);
    if (!claim(g.point, g.up, 0.9, lift - 0.22, lift + 0.22)) continue;
    friends.push({ kind: "butterfly", base: [...g.point], up: [...g.up], lift, phase: rf() * PI24 * 2, beat: rf(), scale: rf.range(0.8, 1.2), turnY: rf() * PI24 * 2, look: rf.int(3) });
    k++;
  }
  let weather = null;
  if (sky.weather !== "none") {
    const rw2 = randomFrom(`weather ${seed2}`), n = round10({ snow: 1100, rain: 900, petals: 320, leaves: 260, fireflies: 240, seeds: 210, bubbles: 130, embers: 420 }[sky.weather] * area), data = new Float32Array(n * 8);
    let filled = 0;
    for (let k = 0; k < n; k++) {
      const p = t.spot(rw2(), rw2(), rw2()), i = t.nearest(p[0], p[1], p[2]);
      if (sky.weather === "fireflies" && (t.height[i] < 0.08 || t.path[i] > 0.3)) continue;
      const h = max30(0, t.height[i]), o = filled++ * 8;
      data[o] = p[0] + t.up[i * 3] * h;
      data[o + 1] = p[1] + t.up[i * 3 + 1] * h;
      data[o + 2] = p[2] + t.up[i * 3 + 2] * h;
      data[o + 3] = rw2();
      data[o + 4] = t.up[i * 3];
      data[o + 5] = t.up[i * 3 + 1];
      data[o + 6] = t.up[i * 3 + 2];
      data[o + 7] = rw2();
    }
    weather = { kind: sky.weather, data: data.subarray(0, filled * 8), count: filled, tall: max30(3.4, high * 0.6 + 2.4) };
  }
  let bow = null;
  if (plan.wonder?.sky) {
    const o = plan.wonder, U = o.up, view = seen.view, F = view.map((v, k) => v - U[k] * (view[0] * U[0] + view[1] * U[1] + view[2] * U[2])), l = hypot28(...F);
    const f = l > 0.05 ? F.map((v) => v / l) : tangents(U)[1], side = [U[1] * f[2] - U[2] * f[1], U[2] * f[0] - U[0] * f[2], U[0] * f[1] - U[1] * f[0]], radius = 6.2 * o.scale;
    bow = { at: [0, 1, 2].map((k) => o.base[k] - U[k] * radius * 0.1), up: [...U], side, radius };
  }
  return { clouds, ring, moons, friends, weather, bow, aurora: sky.aurora, high };
}

// src/core/herds.js
var { hypot: hypot29, cos: cos28, sin: sin29, PI: PI25, abs: abs27, round: round11, pow: pow20, max: max31 } = Math;
var ways = {
  sheep: { room: 0.27, reach: 0.36, high: 0.6, long: 17, herd: [4, 6], herds: 2.2, pace: 0.16, scale: [0.82, 0.98], near: 1.7 },
  deer: { room: 0.3, reach: 0.5, high: 0.95, long: 26, herd: [3, 4], herds: 1.8, pace: 0.24, scale: [0.88, 1], near: 1.9 },
  hares: { room: 0.17, reach: 0.24, high: 0.42, long: 22, herd: [1, 3], herds: 4.5, pace: 0.62, scale: [0.86, 1.04], near: 1.1 },
  swans: { room: 0.36, reach: 0.4, high: 0.6, long: 24, herd: [2, 5], herds: 1.8, pace: 0.13, scale: [0.94, 1.06], near: 1.3 }
};
var wetEnough = /* @__PURE__ */ new Set(["water", "glow", "ink", "opal", "milk", "silver"]);
var STEP = 0.14;
var hard = { teabush: 0.42, shard: 0.14, saltstone: 0.1, cabbage: 0.15 };
function planHerds(t, recipe, planted, room2 = new Room(), things = {}) {
  const list = [], { friends, seed: seed2 } = recipe.sky, R = t.shape.size, area = pow20(R / 10, 2) * (t.shape.ring ? 1.1 : 1), mine = new Cells(1.1), bare = t.shape.bare;
  const hedges = new Cells(1);
  for (const [name, { data }] of Object.entries(things)) {
    const wide2 = hard[name.slice(0, name.indexOf(" "))];
    if (wide2) for (let o = 0; o < data.length; o += 12) hedges.add([data[o], data[o + 1], data[o + 2]], wide2 * data[o + 3]);
  }
  const g = { point: [0, 0, 0], normal: [0, 0, 0], up: [0, 0, 0], height: 0, vertex: 0 }, q = [0, 0, 0];
  for (const kind of friends) {
    const way = ways[kind];
    if (!way || kind === "swans" && (t.dry || !wetEnough.has(recipe.water.kind))) continue;
    const r = randomFrom(`${kind} ${seed2} ${recipe.seed}`), swims = kind === "swans", herds = max31(1, round11(way.herds * area));
    const fits = (p, own) => {
      t.ground(p[0], p[1], p[2], g);
      if (bare && bare(g.up[1]) > 0.02) return false;
      const h = g.height, level2 = g.normal[0] * g.up[0] + g.normal[1] * g.up[1] + g.normal[2] * g.up[2];
      if (swims ? h > -0.24 : h < 0.09 || level2 < 0.9 || t.wet && t.wet[g.vertex] > 0.3) return false;
      const foot = [0, 1, 2].map((k) => g.point[k] - g.up[k] * h);
      return planted.free(foot, way.room * own, 1) && (hedges.widest === 0 || hedges.free(g.point, way.room * own * 0.85, 1)) && room2.free(column(way.reach * own, 0.12, way.high), ...foot.map((v, k) => v + g.up[k] * max31(0, h)), standing(...g.up, 0), own) && mine.free(foot, way.room * own, 1);
    };
    const put = () => {
      const h = swims ? 0 : g.height, n = swims ? g.up : g.normal;
      return [0, 1, 2].map((k) => g.point[k] - g.up[k] * (g.height - h)).concat(n);
    };
    let made2 = 0;
    for (let tries = 0; made2 < herds && (tries < herds * 40 || !made2 && tries < 1200); tries++) {
      const narrow = tries >= herds * 40;
      t.spot(r(), r(), r(), q);
      if (!fits(q, narrow ? 1 : 1.4)) continue;
      const home = [...q], up = [...g.up], [X, Z] = tangents(up), n = way.herd[0] + r.int(way.herd[1] - way.herd[0] + 1), family = [];
      for (let k = 0, luck = 0; k < n && luck < n * 9; luck++) {
        const a = r() * PI25 * 2, d = k ? 0.4 + r() * way.near : 0, look = kind === "sheep" ? k === n - 1 ? 2 : r() < 0.2 ? 1 : 0 : kind === "deer" ? min32(k) : kind === "swans" ? k < 2 ? k : 2 : r.int(2);
        const own = kind === "deer" && look === 2 ? 0.62 : kind === "sheep" && look === 2 ? 0.66 : kind === "swans" && look === 2 ? 0.5 : 1, start = [0, 1, 2].map((i) => home[i] + (X[i] * cos28(a) + Z[i] * sin29(a)) * d);
        if (!fits(start, own)) continue;
        const line3 = [put()], from = g.point.map((v, i) => v - g.up[i] * g.height), first = r() * PI25 * 2, feet = [from], half = Math.ceil(way.long / 2);
        for (const side of [1, -1]) {
          let p = from, w = first + (side < 0 ? PI25 : 0), dir = null, drift = r.range(-0.12, 0.12);
          for (let s = 0; s < half; s++) {
            t.ground(p[0], p[1], p[2], g);
            const u = [...g.up];
            if (!dir) {
              const [x, z] = tangents(u);
              dir = x.map((v, i) => v * cos28(w) + z[i] * sin29(w));
            }
            const flat2 = dir[0] * u[0] + dir[1] * u[1] + dir[2] * u[2];
            dir = dir.map((v, i) => v - u[i] * flat2);
            const l = hypot29(...dir) || 1;
            dir = dir.map((v) => v / l);
            const across2 = [u[1] * dir[2] - u[2] * dir[1], u[2] * dir[0] - u[0] * dir[2], u[0] * dir[1] - u[1] * dir[0]];
            drift = clamp(drift + r.range(-0.07, 0.07), -0.2, 0.2);
            let found = null;
            for (const turn of [0, 0.22, -0.22, 0.44, -0.44]) {
              const b = drift + turn, go = dir.map((v, i) => v * cos28(b) + across2[i] * sin29(b)), to2 = p.map((v, i) => v + go[i] * STEP);
              if (fits(to2, own)) {
                found = go;
                break;
              }
            }
            if (!found) break;
            const step = put();
            p = g.point.map((v, i) => v - g.up[i] * g.height);
            dir = found;
            if (side > 0) {
              line3.push(step);
              feet.push(p);
            } else {
              line3.unshift(step);
              feet.unshift(p);
            }
          }
        }
        if (line3.length < (narrow ? 5 : 7)) continue;
        family.push({ line: line3, feet, own, look });
        k++;
        for (const f of feet) mine.add(f, way.room * own * 0.92, kind);
      }
      if (family.length < (narrow ? 1 : min210(way.herd[0], 2))) {
        for (const f of family) for (const p of f.feet) mine.add(p, 0.01, "left");
        continue;
      }
      made2++;
      for (const f of family) list.push({ kind, track: Float32Array.from(f.line.flat()), step: STEP, home: r.range(0.2, 0.8), beat: r(), speed: way.pace * r.range(0.85, 1.15) * (f.own < 1 ? 0.9 : 1), scale: r.range(...way.scale) * f.own * pow20(R / 10, 0.12), look: f.look });
    }
  }
  return list;
}
var min210 = (a, b) => a < b ? a : b;
var min32 = (k) => k === 0 ? 0 : k === 2 ? 2 : 1;

// src/core/solids.js
var { max: max32, min: min30, abs: abs28, pow: pow21 } = Math;
var trunks = {
  leafy: [0.12, 2],
  blossom: [0.13, 2],
  pine: [0.11, 2.6],
  poplar: [0.1, 2.6],
  palm: [0.1, 2.6],
  willow: [0.14, 2],
  umbrella: [0.12, 2.1],
  mushroom: [0.16, 1.6],
  cactus: [0.15, 1.3],
  curl: [0.09, 1.9],
  puff: [0.05, 2.4],
  crystal: [0.42, 1.5],
  maple: [0.14, 2],
  birch: [0.12, 2.4],
  fern: [0.12, 1.3],
  bamboo: [0.42, 2.4],
  baobab: [0.42, 1.7],
  tulip2: [0.07, 1.7],
  bells: [0.07, 2],
  coral: [0.32, 1.2],
  banana: [0.14, 1.3],
  bare: [0.13, 2.2],
  sunflower: [0.24, 1.7],
  plume: [0.16, 1],
  wisteria: [0.17, 2],
  sequoia: [0.3, 4],
  apple: [0.14, 1.8],
  dragontree: [0.25, 2.4],
  mangrove: [0.4, 1.3],
  fanpalm: [0.13, 2.4],
  yucca: [0.13, 1.7],
  agave: [0.4, 0.7],
  lupin: [0.2, 1.3],
  calla: [0.16, 1.6],
  lampion: [0.14, 1.4],
  spiral: [0.09, 1.6],
  log: [0.4, 0.34],
  haybale: [0.42, 0.62],
  rock: [0.42, 0.36],
  bush: [0.34, 0.4],
  lamp: [0.05, 0.9],
  sign: [0.05, 0.6],
  teabush: [0.3, 0.3],
  shard: [0.1, 0.2]
};
var cross4 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var unit6 = (v) => {
  const l = hypot3(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
function wallsOf(plan) {
  const list = [];
  for (const o of plan.items) {
    const up = o.up, d = o.look[0] * up[0] + o.look[1] * up[1] + o.look[2] * up[2], forward = unit6([0, 1, 2].map((k) => o.look[k] - up[k] * d)), side = cross4(up, forward), at2 = (x, z) => [0, 1, 2].map((k) => o.base[k] + up[k] * o.level + side[k] * x + forward[k] * z);
    const own = kindOf(o.kind), s = o.scale || 1;
    for (const [x, z, radius, height] of own.posts || []) list.push({ shape: "post", kind: o.kind, position: at2(x * s, z * s), up, forward, radius: radius * s, height: height * s });
    const all = own.boxes || [], pick = own.both ? all : all.length ? [all[(o.variant || 0) % all.length]] : [];
    for (const [hx, hz, height, x = 0, z = 0] of pick) list.push({ shape: "box", kind: o.kind, position: at2(x * s, z * s), up, forward, half: [hx * s, hz * s], radius: hypot3(hx, hz, 0) * s, height: height * s });
  }
  return list;
}
function inWall(walls2, p, gap = 0) {
  return walls2.some((s) => {
    const d = [0, 1, 2].map((k) => p[k] - s.position[k]), of = (v) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], h = of(s.up);
    if (h < -0.6 || h > s.height + gap) return false;
    const z = of(s.forward), x = of(cross4(s.up, s.forward));
    return s.shape === "post" ? hypot3(x, z, 0) < s.radius + gap : abs28(x) < s.half[0] + gap && abs28(z) < s.half[1] + gap;
  });
}
function solidsOf(world2) {
  const list = wallsOf(world2.plan);
  for (const o of world2.plan.wonder?.rails?.posts || []) list.push({ shape: "post", kind: "railway", position: o.foot, up: o.up, forward: o.go, radius: 0.32 * o.scale, height: Math.max(0.3, o.high) });
  for (const [name, { data }] of Object.entries(world2.things)) {
    const kind = name.split(" ")[0], t = trunks[kind];
    if (!t) continue;
    for (let o = 0; o < data.length; o += 12) {
      const s = data[o + 3], x = data[o + 4], y = data[o + 5], z = data[o + 6], w = data[o + 7];
      list.push({ shape: "post", kind, position: [data[o], data[o + 1], data[o + 2]], up: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)], forward: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)], radius: t[0] * s, height: t[1] * s });
    }
  }
  return list;
}
function decksOf(world2) {
  const list = [];
  for (const b of world2.plan.bridges) {
    const half = b.length / 2 + 0.16, high = 0.1 + b.length * 0.09, forward = unit6(b.look);
    list.push({ kind: "bridge", at: [0, 1, 2].map((k) => b.base[k] + b.up[k] * (b.level - 0.02)), up: b.up, forward, side: cross4(b.up, forward), wide: 0.27, half, top: (z) => high * (1 - pow21(z / half, 2)) + 0.045 });
  }
  for (const p of world2.plan.piers) {
    const forward = unit6(p.look);
    list.push({ kind: "pier", at: p.base, up: p.up, forward, side: cross4(p.up, forward), wide: 0.27, half: p.length / 2 + 0.05, top: () => 0.147 });
  }
  return list;
}
function deckUnder(decks, x, y, z, from = 0.3) {
  let best = null;
  for (const d of decks) {
    const dx = x - d.at[0], dy = y - d.at[1], dz = z - d.at[2], along7 = dx * d.forward[0] + dy * d.forward[1] + dz * d.forward[2];
    if (abs28(along7) > d.half) continue;
    const across2 = dx * d.side[0] + dy * d.side[1] + dz * d.side[2];
    if (abs28(across2) > d.wide + 0.06) continue;
    const up = dx * d.up[0] + dy * d.up[1] + dz * d.up[2], top = d.top(along7);
    if (up < top - from) continue;
    if (!best || top > best.top) best = { deck: d, top, above: up - top, point: [0, 1, 2].map((k) => d.at[k] + d.forward[k] * along7 + d.side[k] * across2 + d.up[k] * top) };
  }
  return best;
}

// src/core/world.js
var { hypot: hypot30 } = Math;
var NEAR = [...Array(81).keys()].map((i) => [(i % 9 - 4) * 0.1, (Math.floor(i / 9) - 4) * 0.1]).sort((a, b) => hypot30(...a) - hypot30(...b));
var World = class {
  constructor({ detail = 144 } = {}) {
    this.terrain = new Terrain(detail);
  }
  /**
   * Grows everything, or only the parts that a changed recipe touches. Returns this.
   * `this.changed` says which: { shape, land, plants, sky }.
   */
  grow(input) {
    const recipe = this.recipe = completeRecipe(input), t = this.terrain, { shape, land, water, ground, nature, places, sky, marks, seed: seed2 } = recipe;
    const key = (...parts2) => JSON.stringify(parts2), { time, air, backdrop, ...flying } = sky;
    const keys = {
      shape: key(shape, shape.seed === void 0 ? seed2 : 0),
      land: key(seed2, shape, land, water.kind === "none", water.kind === "lava", water.level, ground.cover === "paddy", places, marks)
    };
    keys.plants = key(keys.land, nature, ground.cover, ground.grass, ground.snow, ground.beach, water.kind);
    keys.sky = key(keys.land, flying, keys.plants);
    const old = this.keys || {}, changed = this.changed = { shape: keys.shape !== old.shape, land: keys.land !== old.land, plants: keys.plants !== old.plants, sky: keys.sky !== old.sky };
    this.keys = keys;
    if (changed.land) {
      t.build(recipe).sculpt();
      carveStreams(t, recipe);
      this.plan = planPlaces(t, recipe);
      t.finish(true);
      this.water = pourStreams(t);
      this.built = new Stock();
      this.spots = [];
      this.#raise(this.plan, this.built);
      this.#landmarks();
      this.clean = t.info.slice();
    } else t.recipe = recipe;
    if (changed.plants) {
      if (!changed.land) t.info.set(this.clean);
      const stock = this.built.copy();
      this.grown = scatter(t, recipe, this.plan, stock, this.spinners);
      this.things = stock.pack();
      this.blocks = stock.blocks;
      this.room = stock.room;
      this.#shine();
    }
    if (changed.sky) {
      this.sky = planSky(t, recipe, this.plan, this.spots, this.room);
      this.sky.friends.push(...planHerds(t, recipe, this.blocks, this.room, this.things));
    }
    return this;
  }
  /** The finished world as plain data for another thread. */
  pack() {
    const { changed, recipe, things, water, sky, spots: spots2, spinners, lights, smoke, grown, plan } = this;
    return { changed, recipe, terrain: this.terrain.pack(changed.shape), things, water, sky, spots: spots2, spinners, lights, smoke, grown, plan: { village: plan.village, wonder: plan.wonder, bridges: plan.bridges, piers: plan.piers, items: plan.items, taken: plan.taken, paths: plan.paths.map((l) => l.map(({ p, up, level: level2 }) => ({ p, up, level: level2 }))) } };
  }
  /** Takes over what pack() gave. */
  adopt(data) {
    const { terrain, ...rest } = data;
    this.terrain.adopt(terrain);
    Object.assign(this, rest);
    return this;
  }
  // Puts the buildings where the plan says.
  #raise(plan, stock) {
    const at2 = (o, h) => [0, 1, 2].map((k) => o.base[k] + o.up[k] * h);
    const turnOf = (o) => standing(o.up[0], o.up[1], o.up[2], facing(o.up, o.look));
    const ids2 = /* @__PURE__ */ new Map();
    const id = (kind) => {
      const n = ids2.get(kind) || 0;
      ids2.set(kind, n + 1);
      return mix2(hashOf(kind), n);
    };
    this.spinners = [];
    this.lights = [];
    this.smoke = [];
    for (const o of plan.items) {
      const p = at2(o, o.level), turn = turnOf(o);
      const own = kindOf(o.kind), size = o.scale || 1, l = hypot30(...o.look) || 1, front = o.look.map((v) => v / l);
      stock.add(`${o.kind} ${o.variant}`, id(o.kind), ...p, turn, size, 0.5, own.bob && o.floats ? -1 : 0.5, 0, 0.7);
      const spot = { kind: o.kind, name: o.id, position: p, up: o.up, forward: front, radius: o.r, ...o.wonder ? { wonder: true } : {} };
      this.spots.push(spot);
      const side = [o.up[1] * front[2] - o.up[2] * front[1], o.up[2] * front[0] - o.up[0] * front[2], o.up[0] * front[1] - o.up[1] * front[0]], from = ([x, y, z]) => [0, 1, 2].map((k) => p[k] + (side[k] * x + o.up[k] * y + front[k] * z) * size);
      for (const s of own.turns || []) this.spinners.push({ model: s.model, id: id(s.model), position: from(s.at), turn, axis: s.axis, speed: s.speed, ...s.swing ? { swing: s.swing, from: s.from || 0 } : {}, ...size === 1 ? {} : { scale: size } });
      for (const s of own.tops || []) stock.add(s.model, id(s.model), ...from(s.at), turn, s.scale * size, 0.5, 0.5, 0.3, 1);
      if (own.beacon) spot.light = from([0, own.beacon, 0]);
      if (own.fire) {
        spot.fire = from(own.fire);
        this.lights.push({ at: spot.fire, up: o.up, reach: 2.5, strength: 1.15 });
      }
      for (const [x, y, z, reach2, strength] of [...own.light ? [own.light] : [], ...own.lights || []]) this.lights.push({ at: from([x, y, z]), up: o.up, reach: reach2 * size, strength });
      if (own.smoke) this.smoke.push({ at: from(own.smoke(o.variant)), up: o.up });
    }
    for (const o of plan.lamps) {
      const p = at2(o, o.level), l = hypot30(...o.look) || 1;
      const u = o.up, d = o.look, side = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      stock.add("lamp 0", id("lamp"), ...p, standing(u[0], u[1], u[2], facing(u, side)), 1, 0.5, 0.5, 0, 0.8);
      this.lights.push({ at: [0, 1, 2].map((k) => p[k] + u[k] * 0.7 + d[k] / l * 0.17), up: u, reach: 2, strength: 1, lamp: true });
    }
    const walls2 = plan.bridges.length ? wallsOf(plan) : [];
    for (const o of plan.bridges) {
      const l = hypot30(...o.look) || 1, go = o.look.map((v) => v / l), side = [o.up[1] * go[2] - o.up[2] * go[1], o.up[2] * go[0] - o.up[0] * go[2], o.up[0] * go[1] - o.up[1] * go[0]], put = (a, b, h = 0) => o.base.map((v, i) => v + go[i] * a + side[i] * b + o.up[i] * h);
      const open = ([a, b]) => ![-1, -0.5, 0, 0.5, 1].some((k) => [-0.27, 0.27].some((s) => [0.1, 0.5].some((h) => inWall(walls2, put(a + k * (o.length / 2 + 0.16), b + s, o.level + h), 0.14))));
      const way = NEAR.find(open);
      if (way && (way[0] || way[1])) o.base = put(...way);
      stock.add(`bridge ${o.length}`, id("bridge"), ...at2(o, o.level - 0.02), turnOf(o), 1, 0.5, 0.5, 0, 1);
      this.spots.push({ kind: "bridge", name: `bridge ${plan.bridges.indexOf(o)}`, position: at2(o, o.level), up: o.up, forward: o.look.map((v) => v / (hypot30(...o.look) || 1)), radius: o.length / 2 });
    }
    for (const o of plan.piers) {
      stock.add(`pier ${o.length}`, id("pier"), ...at2(o, 0), turnOf(o), 1, 0.5, 0.5, 0, 1);
      this.spots.push({ kind: "pier", name: `pier ${plan.piers.indexOf(o)}`, position: at2(o, 0.13), up: o.up, forward: o.look, radius: o.length / 2 });
    }
    if (plan.boat) {
      const p = at2(plan.boat, 0.02), turn = standing(...plan.boat.up, facing(plan.boat.up, plan.boat.look) - Math.PI / 2);
      if (Room.of(stock).free("boat 0", ...p, turn, 1, 0.02)) stock.add("boat 0", id("boat"), ...p, turn, 1, 0.5, -1, 0.3, 1);
      else plan.boat = null;
    }
    if (plan.wonder?.rails) {
      const { bays, posts } = plan.wonder.rails;
      for (const b of bays) {
        stock.add(`viaduct ${b.look}`, id("viaduct"), ...b.p, standing(...b.up, facing(b.up, b.go)), b.scale, 0.5, 0.5, 0, 0.9);
        if (b.look === 1) {
          const s = [b.up[1] * b.go[2] - b.up[2] * b.go[1], b.up[2] * b.go[0] - b.up[0] * b.go[2], b.up[0] * b.go[1] - b.up[1] * b.go[0]];
          this.lights.push({ at: b.p.map((v, k) => v + (s[k] * 0.36 + b.up[k] * 0.48) * b.scale), up: b.up, reach: 1.7, strength: 0.6, lamp: true });
        }
      }
      for (const o4 of posts) stock.add(`pillar ${o4.look}`, id("pillar"), ...o4.p, standing(...o4.up, facing(o4.up, o4.go)), o4.scale, 0.5, 0.5, 0, 0.9);
      const o = posts[0];
      const { c, up, wide: wide2 } = plan.wonder.rails;
      this.spots.push({ kind: "railway", name: "railway 0", position: o.foot, up: o.up, forward: o.go, radius: 0.5, wonder: true, loop: { center: c, up, radius: wide2 } });
    }
    if (plan.village && plan.paths.length > 1) {
      const line3 = plan.paths.find((l) => l.length > 24);
      if (line3) for (const [part, hand] of [[0.6, 1], [0.6, -1], [0.5, 1], [0.7, 1], [0.5, -1], [0.7, -1], [0.4, 1]]) {
        const s = line3[Math.floor(line3.length * part)], n = line3[Math.floor(line3.length * part) + 1], u = s.up, d = [n.p[0] - s.p[0], n.p[1] - s.p[1], n.p[2] - s.p[2]], l = hypot30(...d) || 1;
        const side = [(u[1] * d[2] - u[2] * d[1]) / l, (u[2] * d[0] - u[0] * d[2]) / l, (u[0] * d[1] - u[1] * d[0]) / l], q = [0, 1, 2].map((k) => s.p[k] - side[k] * 0.38 * hand), g = this.terrain.ground(q[0], q[1], q[2]);
        if (!s.bridge && !s.water && g.height > 0.06 && Math.abs(g.height - s.level) < 0.25 && plan.taken.every((o) => hypot30(o.p[0] - q[0], o.p[1] - q[1], o.p[2] - q[2]) > o.r + 0.2) && plan.lamps.every((o) => hypot30(o.base[0] - q[0], o.base[1] - q[1], o.base[2] - q[2]) > 0.55)) {
          stock.add("sign 0", id("sign"), ...g.point, standing(...g.up, facing(g.up, side.map((v) => v * hand))), 1, 0.5, 0.5, 0, 0.8);
          plan.taken.push({ p: q, r: 0.12, kind: "sign" });
          break;
        }
      }
    }
  }
  // How much lamplight reaches each bit of ground and each thing. Worked out here once, so night costs nothing extra.
  #shine() {
    const t = this.terrain, { pos, nor, count } = t, glow = t.glow = t.glow?.length === count ? t.glow.fill(0) : new Float32Array(count);
    const reached = (l, x, y, z) => {
      const d = hypot30(l.at[0] - x, l.at[1] - y, l.at[2] - z);
      return d < l.reach ? [d, (1 - d / l.reach) ** 2 * l.strength] : null;
    };
    for (const l of this.lights) for (const i of t.within(l.at[0], l.at[1], l.at[2], l.reach + 1.2)) {
      const a = i * 3, r = reached(l, pos[a], pos[a + 1], pos[a + 2]);
      if (!r) continue;
      const face = ((l.at[0] - pos[a]) * nor[a] + (l.at[1] - pos[a + 1]) * nor[a + 1] + (l.at[2] - pos[a + 2]) * nor[a + 2]) / (r[0] || 1);
      glow[i] = Math.min(1, glow[i] + r[1] * Math.max(0, face * 0.75 + 0.25) * 1.3);
    }
    if (!this.lights.length) return;
    for (const { data } of Object.values(this.things)) for (let o = 0; o < data.length; o += 12) {
      const x = data[o + 4], y = data[o + 5], z = data[o + 6], w = data[o + 7], h = 0.2;
      const px = data[o] + 2 * (x * y - w * z) * h, py = data[o + 1] + (1 - 2 * (x * x + z * z)) * h, pz = data[o + 2] + 2 * (y * z + w * x) * h;
      let sum = 0;
      for (const l of this.lights) {
        const r = reached(l, px, py, pz);
        if (r) sum += r[1];
      }
      if (sum > 0.02) data[o + 11] = Math.min(0.99, data[o + 11]) + Math.round(Math.min(1, sum * 1.15) * 31);
    }
  }
  // From which side the planet makes the best picture while the village stands near the top: many places in view, land and
  // sea in balance, and the form easy to recognize. `forward` points along the ground toward the viewer.
  #firstLook(up) {
    const t = this.terrain, { shape, height, count } = t, seen = shape.seen, high = seen?.high ?? 0.5, [x, z] = tangents(up), places = [...this.plan.items, ...this.plan.bridges, ...this.plan.piers];
    let best = -1e9, forward = z;
    for (let k = 0; k < 28; k++) {
      const a = k / 28 * Math.PI * 2, F = [0, 1, 2].map((n) => x[n] * Math.cos(a) + z[n] * Math.sin(a)), V = [0, 1, 2].map((n) => up[n] * Math.cos(high) + F[n] * Math.sin(high));
      let land = 0, all = 0, rough = 0;
      for (let i = 0; i < count; i += 37) {
        const d = t.up[i * 3] * V[0] + t.up[i * 3 + 1] * V[1] + t.up[i * 3 + 2] * V[2];
        if (d < 0.25) continue;
        all += d;
        if (height[i] > 0) land += d;
        rough += d * Math.min(3, Math.max(0, height[i]));
      }
      let score = -((land / (all || 1) - 0.6) ** 2) * 9 + rough / (all || 1) * 0.25 + Math.min(6, places.reduce((s, o) => s + Math.max(0, o.up[0] * V[0] + o.up[1] * V[1] + o.up[2] * V[2] - 0.25), 0)) * 0.3;
      for (const o of this.plan.wonder ? [this.plan.wonder] : []) {
        const d = o.up[0] * V[0] + o.up[1] * V[1] + o.up[2] * V[2], s = o.up[0] * (F[1] * up[2] - F[2] * up[1]) + o.up[1] * (F[2] * up[0] - F[0] * up[2]) + o.up[2] * (F[0] * up[1] - F[1] * up[0]);
        score += Math.max(0, 1 - Math.abs(d - 0.5) * 1.3) * 3.4 + Math.min(0.5, Math.abs(s)) * 1.2;
      }
      for (const f of t.features) if (f.kind === "cone") {
        const d = f.ux * V[0] + f.uy * V[1] + f.uz * V[2];
        score += Math.max(0, 1 - Math.abs(d - 0.62) * 1.5) * 2.2;
      }
      if (seen) {
        score -= Math.abs(Math.abs(V[seen.axis]) - seen.want) * 5;
        if (seen.upright) score -= F[1] * 5;
      }
      if (score > best) {
        best = score;
        forward = F;
      }
    }
    return { forward, high };
  }
  // The nearest place where somebody can stand: level, dry, nothing in reach. Looks ahead first, then around.
  #stand(solids, decks, from, up, ahead, near3, far3 = near3 + 3) {
    const t = this.terrain, side = [up[1] * ahead[2] - up[2] * ahead[1], up[2] * ahead[0] - up[0] * ahead[2], up[0] * ahead[1] - up[1] * ahead[0]], close = solids.filter((s) => hypot30(...[0, 1, 2].map((n) => s.position[n] - from[n])) < far3 + s.radius + 1);
    for (let d = near3; d <= far3; d += 0.15) for (let k = 0; k < 16; k++) {
      const a = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (Math.PI / 8), c = Math.cos(a) * d, s = Math.sin(a) * d, g = t.ground(...[0, 1, 2].map((n) => from[n] + ahead[n] * c + side[n] * s)), [x, y, z] = g.point;
      if (g.normal[0] * g.up[0] + g.normal[1] * g.up[1] + g.normal[2] * g.up[2] < 0.9 || !t.dry && g.height < 0.08) continue;
      if (close.some((o) => hypot30(o.position[0] - x, o.position[1] - y, o.position[2] - z) < o.radius + 0.4) || deckUnder(decks, x, y, z, 2)) continue;
      return { position: [x, y, z], up: [...g.up], foot: g.point.map((v, n) => v - g.up[n] * g.height) };
    }
    return null;
  }
  // Natural places worth knowing about.
  #landmarks() {
    const t = this.terrain, { height, pos, up, coast, count } = t;
    let top = 0, shore = -1;
    for (let i = 0; i < count; i++) if (height[i] > height[top]) top = i;
    const point = (i) => ({ position: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], up: [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]] });
    this.spots.push({ kind: "summit", name: "summit", ...point(top), height: height[top] });
    if (!t.dry) {
      let best = 1e9;
      for (let i = 0; i < count; i += 3) {
        const v2 = Math.abs(coast[i] - 0.5) + Math.abs(height[i] - 0.15) * 3 - t.nor[i * 3 + 1] * 0.02;
        if (v2 < best) {
          best = v2;
          shore = i;
        }
      }
      if (shore >= 0) this.spots.push({ kind: "beach", name: "beach", ...point(shore) });
    }
    const falls = this.water.falls.slice().sort((a, b) => b.drop - a.drop);
    falls.slice(0, 3).forEach((f, i) => this.spots.push({ kind: "waterfall", name: `waterfall ${i}`, position: f.at, up: f.up, height: f.drop }));
    const v = this.plan.village;
    let start = null;
    if (v) {
      const g = t.ground(...v.p);
      start = { position: [...g.point], up: [...g.up] };
    }
    const bare = t.shape.bare;
    if (!start) {
      let best = -1e9;
      for (let i = 0; i < count; i += 5) {
        if (bare && bare(up[i * 3 + 1]) > 0) continue;
        const flat2 = t.nor[i * 3] * up[i * 3] + t.nor[i * 3 + 1] * up[i * 3 + 1] + t.nor[i * 3 + 2] * up[i * 3 + 2];
        if (height[i] < 0.1 && !t.dry) continue;
        const s = flat2 * 2 - Math.abs(height[i] - 0.6) * 0.3 + up[i * 3 + 2] * 0.5 + shownSide(t.shape, [up[i * 3], up[i * 3 + 1], up[i * 3 + 2]]) * 2;
        if (s > best) {
          best = s;
          start = point(i);
        }
      }
    }
    const solids = solidsOf({ plan: this.plan, things: {} }), decks = decksOf(this), { taken: taken2 } = this.plan, level2 = (f, u) => {
      const d = f[0] * u[0] + f[1] * u[1] + f[2] * u[2], q = f.map((x, k) => x - u[k] * d), l = hypot30(...q) || 1;
      return q.map((x) => x / l);
    };
    if (start) {
      const { forward, ...look } = this.#firstLook(start.up), back = level2(forward, start.up).map((x) => -x), { foot, ...free } = this.#stand(solids, decks, start.position, start.up, back, 0, 4) || start;
      this.spots.unshift({ kind: "start", name: "start", ...free, forward: level2(forward, free.up), ...look });
      if (foot) taken2.push({ p: foot, r: 0.4, kind: "start" });
    }
    for (const s of this.spots) if (this.plan.items.some((o) => o.id === s.name)) {
      const f = level2(s.forward, s.up), free = this.#stand(solids, decks, s.position, s.up, f, 0.3);
      if (free) {
        s.front = free.position;
        taken2.push({ p: free.foot, r: 0.22, kind: "door" });
      }
    }
  }
};

// src/core/afar.js
var { floor: floor17, hypot: hypot31, min: min31, max: max33, round: round12, sqrt: sqrt23 } = Math;
var crownPens = new Set(["leaf", "leafLight", "leafDeep", "bloom", "bloomLight", "bloomDeep", "pine", "pineLight", "pineDeep"].map((s) => slotOf[s]));
var finished6 = /* @__PURE__ */ new WeakMap();
var lightOf = { oval: 0.52, flower: 0.62, maple: 0.55, coin: 0.59, needle: 0.14, strand: 0.47, frond: 0.43, spear: 0.46, raceme: 0.5, paddle: 0.63 };
function evenly(points, many2) {
  if (points.length <= many2) return points.map((_, i) => i);
  const gap = new Float64Array(points.length).fill(Infinity), picked = [];
  let next = 0;
  while (picked.length < many2) {
    picked.push(next);
    const [x, y, z] = points[next];
    let best = 0;
    for (let i = 0; i < points.length; i++) {
      const [a, b, c] = points[i], d = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2;
      if (d < gap[i]) gap[i] = d;
      if (gap[i] > gap[best]) best = i;
    }
    next = best;
  }
  return picked;
}
function fromAfar(model, { cell = max33(0.045, min31(0.4, model.radius * 0.085)), sprays = 64 } = {}) {
  const key = `${cell} ${sprays}`, known = finished6.get(model) || finished6.set(model, /* @__PURE__ */ new Map()).get(model);
  if (known.has(key)) return known.get(key);
  const { position: P, normal: N, tone: T, life: L, art: A, index: I } = model, count = P.length / 3;
  const p = [], n = [], t = [], l = [], a = [], index = [];
  const put = (i, x, y, z, nx, ny, nz) => {
    const m = hypot31(nx, ny, nz) || 1;
    p.push(x, y, z);
    n.push(nx / m, ny / m, nz / m);
    for (let k = 0; k < 4; k++) {
      t.push(T[i * 4 + k]);
      l.push(L[i * 4 + k]);
      a.push(A[i * 4 + k]);
    }
    return p.length / 3 - 1;
  };
  const cells2 = /* @__PURE__ */ new Map(), of = new Int32Array(count).fill(-1), leafy = I.some((i) => A[i * 4 + 2] > 0);
  for (const i of I) {
    if (of[i] >= 0 || A[i * 4 + 2] > 0) continue;
    const j = i * 3, k = `${floor17(P[j] / cell)} ${floor17(P[j + 1] / cell)} ${floor17(P[j + 2] / cell)} ${T[i * 4]} ${T[i * 4 + 1]}`;
    let c = cells2.get(k);
    if (!c) cells2.set(k, c = { id: cells2.size, first: i, far: -1, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, many: 0, tone: 0, open: 0 });
    const far3 = P[j] * P[j] + P[j + 2] * P[j + 2] + P[j + 1] * P[j + 1] * 0.2;
    if (far3 > c.far) {
      c.far = far3;
      c.x = P[j];
      c.y = P[j + 1];
      c.z = P[j + 2];
    }
    c.nx += N[j];
    c.ny += N[j + 1];
    c.nz += N[j + 2];
    c.tone += T[i * 4 + 2];
    c.open += T[i * 4 + 3];
    c.many++;
    of[i] = c.id;
  }
  const around2 = [], pairs2 = /* @__PURE__ */ new Map();
  let pair = null;
  if (leafy) {
    for (const i of new Set(I)) if (A[i * 4 + 2] > 0) {
      around2.push(i);
      const k = T[i * 4] * 256 + T[i * 4 + 1];
      pairs2.set(k, (pairs2.get(k) || 0) + 1);
    }
    const [most] = [...pairs2].sort((q, w) => w[1] - q[1])[0];
    pair = [most >> 8, most & 255];
  }
  const toneNear = (x, y, z) => {
    let sum = 0, all = 0;
    for (let k = 0; k < around2.length; k += max33(1, floor17(around2.length / 400))) {
      const i = around2[k] * 3, w = 1 / (4e-3 + (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2) ** 2;
      sum += T[around2[k] * 4 + 2] * w;
      all += w;
    }
    return sum / all;
  };
  let reach2 = 0, tall = 0;
  for (const i of around2) {
    reach2 = max33(reach2, hypot31(P[i * 3], P[i * 3 + 2]));
    tall = max33(tall, P[i * 3 + 1]);
  }
  const slender = reach2 < tall * 0.22, light = around2.reduce((sum, i) => sum + (lightOf[layers[A[i * 4 + 2] - 1]] ?? 0.5), 0) / (around2.length || 1), core = light < 0.3 ? 0.55 : slender ? 0.3 : 0.05;
  const ids2 = [...cells2.values()].map((c) => {
    const crown2 = leafy && crownPens.has(T[c.first * 4]), m = hypot31(c.nx, c.ny, c.nz) || 1, out2 = crown2 ? cell * core : 0, f = c.first * 3;
    const [nx, ny, nz] = m > c.many * 0.05 ? [c.nx / m, c.ny / m, c.nz / m] : [N[f], N[f + 1], N[f + 2]];
    const id = put(c.first, c.x + nx * out2, c.y + ny * out2, c.z + nz * out2, nx, ny, nz);
    t[id * 4 + 2] = crown2 ? min31(255, max33(0, round12(14 + toneNear(c.x, c.y, c.z) * (cell > 0.1 ? 0.72 : 0.2) + (cell > 0.1 ? (light - 0.5) * 268 : 0)))) : round12(c.tone / c.many);
    if (crown2) [t[id * 4], t[id * 4 + 1]] = pair;
    t[id * 4 + 3] = min31(255, max33(cell > 0.08 ? 186 : 0, round12(c.open / c.many) + (crown2 && cell > 0.1 ? 40 : 0)));
    return id;
  });
  const seen = /* @__PURE__ */ new Set();
  for (let i = 0; i < I.length; i += 3) {
    const x = of[I[i]], y = of[I[i + 1]], z = of[I[i + 2]];
    if (x < 0 || y < 0 || z < 0 || x === y || y === z || x === z) continue;
    const k = [x, y, z].sort((q, w) => q - w).join();
    if (seen.has(k)) continue;
    seen.add(k);
    index.push(ids2[x], ids2[y], ids2[z]);
  }
  if (leafy) {
    const root = Int32Array.from({ length: count }, (_, i) => i), find = (i) => {
      while (root[i] !== i) i = root[i] = root[root[i]];
      return i;
    };
    for (let i = 0; i < I.length; i += 3) if (A[I[i] * 4 + 2] > 0) {
      const r = find(I[i]);
      root[find(I[i + 1])] = r;
      root[find(I[i + 2])] = r;
    }
    const parts2 = /* @__PURE__ */ new Map();
    for (const i of new Set(I)) if (A[i * 4 + 2] > 0) {
      const r = find(i);
      if (!parts2.has(r)) parts2.set(r, []);
      parts2.get(r).push(i);
    }
    const all = [...parts2.values()], step = max33(1, all.length / sprays), most = 1 + (sqrt23(step) - 1) * 0.62;
    const middles = all.map((part) => {
      const c = [0, 0, 0];
      for (const i of part) for (let k = 0; k < 3; k++) c[k] += P[i * 3 + k] / part.length;
      return c;
    });
    const heart = [0, 1, 2].map((k) => middles.reduce((sum, m) => sum + m[k], 0) / middles.length), broad2 = max33(...middles.map((m) => hypot31(m[0] - heart[0], m[2] - heart[2])));
    for (const s of evenly(middles, sprays)) {
      const part = all[s], [cx, cy, cz] = middles[s], out2 = [cx - heart[0], cy - heart[1], cz - heart[2]], away = hypot31(...out2) || 1;
      let over = 0, long = 0, top = -1e9;
      for (const i of part) {
        const x = P[i * 3] - cx, y2 = P[i * 3 + 1] - cy, z = P[i * 3 + 2] - cz;
        over = max33(over, (x * out2[0] + y2 * out2[1] + z * out2[2]) / away);
        long = max33(long, hypot31(x, y2, z));
        top = max33(top, y2);
      }
      const grow = min31(most, max33(1, broad2 * (slender ? 1 : 1.6) / long));
      const [bx, y, bz] = middles[s].map((c, k) => c - out2[k] / away * over * (grow - 1) * 0.45), by = min31(y, cy + top - top * grow);
      const v = part.map((i) => A[i * 4 + 1]), low = min31(...v), high = max33(...v), mid = part.length > 8 ? [(low + high) / 2] : [], rows = [low, ...mid, high];
      const near3 = (want, right) => part.filter((i) => A[i * 4] > 500 === right).sort((q, w) => Math.abs(A[q * 4 + 1] - want) - Math.abs(A[w * 4 + 1] - want))[0];
      const corners = rows.map((w) => [near3(w, false), near3(w, true)]);
      if (corners.some(([q, w]) => q === void 0 || w === void 0)) continue;
      const made2 = corners.map((pair2) => pair2.map((i) => put(i, bx + (P[i * 3] - cx) * grow, by + (P[i * 3 + 1] - cy) * grow, bz + (P[i * 3 + 2] - cz) * grow, N[i * 3], N[i * 3 + 1], N[i * 3 + 2])));
      for (let r = 1; r < made2.length; r++) index.push(made2[r - 1][0], made2[r - 1][1], made2[r][1], made2[r - 1][0], made2[r][1], made2[r][0]);
    }
  }
  const out = { name: model.name, position: Float32Array.from(p), normal: Float32Array.from(n), tone: Uint8Array.from(t), life: Uint8Array.from(l), art: Uint16Array.from(a), index: Uint32Array.from(index), radius: model.radius, top: model.top, wide: model.wide };
  known.set(key, out);
  return out;
}

// src/core/collider.js
var { cos: cos29, sin: sin30, PI: PI26, max: max34 } = Math;
function colliderOf(world2, { step = 2, things = true } = {}) {
  const t = world2.terrain, cells2 = step > 1 ? coarseCells(t.grid, step) : t.grid.cells, p = [], index = [], parts2 = [], where = /* @__PURE__ */ new Map();
  const part = (name, make) => {
    const start = index.length;
    make();
    if (index.length > start) parts2.push({ name, start, count: index.length - start });
  };
  const point = (at2, u, a, v, b, w, c) => {
    p.push(at2[0] + u[0] * a + v[0] * b + w[0] * c, at2[1] + u[1] * a + v[1] * b + w[1] * c, at2[2] + u[2] * a + v[2] * b + w[2] * c);
    return p.length / 3 - 1;
  };
  part("land", () => {
    const id = (i) => {
      let k = where.get(i);
      if (k === void 0) {
        where.set(i, k = p.length / 3);
        p.push(t.pos[i * 3], t.pos[i * 3 + 1], t.pos[i * 3 + 2]);
      }
      return k;
    };
    const far3 = (i, j) => {
      let s = 0;
      for (let k = 0; k < 3; k++) s += (t.pos[i * 3 + k] - t.pos[j * 3 + k]) ** 2;
      return s;
    };
    for (let c = 0; c < cells2.length; c += 4) {
      const [a, b, d, e] = [id(cells2[c]), id(cells2[c + 1]), id(cells2[c + 2]), id(cells2[c + 3])];
      if (far3(cells2[c], cells2[c + 2]) <= far3(cells2[c + 1], cells2[c + 3])) index.push(a, b, d, a, d, e);
      else index.push(a, b, e, b, d, e);
    }
  });
  if (things) {
    part("things", () => {
      for (const s of solidsOf(world2)) {
        const up = s.up, f = s.forward, side = [up[1] * f[2] - up[2] * f[1], up[2] * f[0] - up[0] * f[2], up[0] * f[1] - up[1] * f[0]], low = -0.15;
        const around2 = s.shape === "box" ? [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * s.half[0], b * s.half[1]]) : Array.from({ length: 10 }, (_, k) => [cos29(k / 10 * PI26 * 2) * s.radius, sin30(k / 10 * PI26 * 2) * s.radius]);
        const ring = around2.map(([a, b]) => [point(s.position, side, a, up, low, f, b), point(s.position, side, a, up, s.height, f, b)]), n = ring.length;
        const flip = around2[0][0] * around2[1][1] - around2[0][1] * around2[1][0] > 0;
        for (let k = 0; k < n; k++) {
          const [a, b] = ring[k], [c, d] = ring[(k + 1) % n];
          if (flip) index.push(a, b, c, c, b, d);
          else index.push(a, c, b, c, d, b);
        }
        for (let k = 1; k < n - 1; k++) if (flip) index.push(ring[0][1], ring[k + 1][1], ring[k][1]);
        else index.push(ring[0][1], ring[k][1], ring[k + 1][1]);
      }
    });
    part("decks", () => {
      for (const d of decksOf(world2)) {
        const n = d.kind === "bridge" ? 8 : 1;
        let last = null;
        for (let k = 0; k <= n; k++) {
          const z = -d.half + k / n * 2 * d.half, y = max34(d.top(z), 0.02), now = [point(d.at, d.side, -d.wide, d.up, y, d.forward, z), point(d.at, d.side, d.wide, d.up, y, d.forward, z), point(d.at, d.side, -d.wide, d.up, y - 0.08, d.forward, z), point(d.at, d.side, d.wide, d.up, y - 0.08, d.forward, z)];
          if (last) for (const [a, b, c, e] of [[last[0], now[0], now[1], last[1]], [last[2], last[3], now[3], now[2]], [last[0], last[2], now[2], now[0]], [last[1], now[1], now[3], last[3]]]) index.push(a, b, c, a, c, e);
          last = now;
        }
      }
    });
  }
  return { position: Float32Array.from(p), index: Uint32Array.from(index), parts: parts2 };
}

// src/export/gltf.js
var TYPES = { 1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4" };
var KINDS = /* @__PURE__ */ new Map([[Float32Array, 5126], [Uint32Array, 5125], [Uint16Array, 5123], [Uint8Array, 5121]]);
var LOOP = 240;
var short = (v) => Math.round(v * 1e5) / 1e5;
var Gltf = class {
  constructor(extras) {
    this.json = { asset: { version: "2.0", generator: "Small gravity", ...extras ? { extras } : {} }, scene: 0, scenes: [{ name: "planet", nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }, { magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }], accessors: [], bufferViews: [], animations: [] };
    this.parts = [];
    this.size = 0;
  }
  use(name) {
    const l = this.json.extensionsUsed ||= [];
    if (!l.includes(name)) l.push(name);
  }
  view(bytes, target) {
    const view = { buffer: 0, byteOffset: this.size, byteLength: bytes.byteLength };
    if (target) view.target = target;
    this.parts.push(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    this.size += bytes.byteLength;
    const rest = (4 - this.size % 4) % 4;
    if (rest) {
      this.parts.push(new Uint8Array(rest));
      this.size += rest;
    }
    return this.json.bufferViews.push(view) - 1;
  }
  /** `target` is 34962 for corners, 34963 for triangles, 0 for everything else. */
  accessor(array, width, { bounds = false, normalized = false, target = 34962 } = {}) {
    const a = { bufferView: this.view(array, target), componentType: KINDS.get(array.constructor), count: array.length / width, type: TYPES[width] };
    if (normalized) a.normalized = true;
    if (bounds) {
      a.min = Array(width).fill(Infinity);
      a.max = Array(width).fill(-Infinity);
      for (let i = 0; i < array.length; i++) {
        const k = i % width;
        if (array[i] < a.min[k]) a.min[k] = array[i];
        if (array[i] > a.max[k]) a.max[k] = array[i];
      }
    }
    return this.json.accessors.push(a) - 1;
  }
  texture(bytes, name, repeat = false) {
    const png2 = bytes[0] === 137, source = this.json.images.push({ name, mimeType: png2 ? "image/png" : "image/jpeg", bufferView: this.view(bytes) }) - 1;
    return this.json.textures.push({ name, source, sampler: repeat ? 1 : 0 }) - 1;
  }
  material(m) {
    return this.json.materials.push(m) - 1;
  }
  /** One piece with one material: { position, normal, tangent?, uv?, color?, index }. */
  piece({ position, normal, tangent, uv, color, index }, material) {
    const attributes = { POSITION: this.accessor(position, 3, { bounds: true }) };
    if (normal) attributes.NORMAL = this.accessor(normal, 3);
    if (tangent) attributes.TANGENT = this.accessor(tangent, 4);
    if (uv) attributes.TEXCOORD_0 = this.accessor(uv, 2, { normalized: !(uv instanceof Float32Array) });
    if (color) attributes.COLOR_0 = this.accessor(color, 4, { normalized: true });
    return { attributes, indices: this.accessor(position.length / 3 < 65535 ? Uint16Array.from(index) : index, 1, { target: 34963 }), ...material === void 0 ? {} : { material } };
  }
  mesh(name, primitives) {
    return this.json.meshes.push({ name, primitives }) - 1;
  }
  node(node, parent = null) {
    for (const k of ["translation", "rotation", "scale"]) if (node[k]) node[k] = Array.from(node[k], short);
    const id = this.json.nodes.push(node) - 1;
    if (parent === null) this.json.scenes[0].nodes.push(id);
    else (this.json.nodes[parent].children ||= []).push(id);
    return id;
  }
  // Everything that moves shares one clip of four minutes, after which all of it is back where it began.
  #move(node, tracks, n, shape) {
    const all = this.json.animations[0] ||= { name: "alive", channels: [], samplers: [] }, clock = this.clocks ||= /* @__PURE__ */ new Map();
    if (!clock.has(n)) clock.set(n, this.accessor(Float32Array.from({ length: n + 1 }, (_, i) => i / n * LOOP), 1, { bounds: true, target: 0 }));
    for (const [path, width] of tracks) {
      const values = new Float32Array((n + 1) * width);
      let last = null;
      for (let i = 0; i <= n; i++) {
        let v = shape(i / n)[path];
        if (path === "rotation" && last && v[0] * last[0] + v[1] * last[1] + v[2] * last[2] + v[3] * last[3] < 0) v = v.map((c) => -c);
        values.set(v, i * width);
        last = v;
      }
      all.channels.push({ sampler: all.samplers.push({ input: clock.get(n), output: this.accessor(values, width, { target: 0 }), interpolation: "LINEAR" }) - 1, target: { node, path } });
    }
  }
  /** Turns a node round and round about one of its axes, `speed` in radians a second. */
  spin(node, axis, speed) {
    const rounds = Math.max(1, Math.round(Math.abs(speed) * LOOP / (Math.PI * 2))) * Math.sign(speed), k = "xyz".indexOf(axis);
    this.#move(node, [["rotation", 4]], Math.abs(rounds) * 4, (u) => {
      const a = u * rounds * Math.PI, q = [0, 0, 0, Math.cos(a)];
      q[k] = Math.sin(a);
      return { rotation: q };
    });
  }
  /** Lets a node sway about one of its axes: `reach` radians to both sides of `from`. */
  sway(node, axis, from, reach2, speed) {
    const rounds = Math.max(1, Math.round(speed * LOOP / (Math.PI * 2))), k = "xyz".indexOf(axis);
    this.#move(node, [["rotation", 4]], rounds * 16, (u) => {
      const a = (from + Math.sin(u * rounds * Math.PI * 2) * reach2) / 2, q = [0, 0, 0, Math.cos(a)];
      q[k] = Math.sin(a);
      return { rotation: q };
    });
  }
  /** Moves a node along a closed line: `place(u)` gives { translation, rotation } for u from 0 to 1. */
  ride(node, steps, place) {
    this.#move(node, [["translation", 3], ["rotation", 4]], steps, place);
  }
  glb() {
    const { json } = this;
    json.buffers = [{ byteLength: this.size }];
    for (const k of Object.keys(json)) if (Array.isArray(json[k]) && !json[k].length) delete json[k];
    let text = new TextEncoder().encode(JSON.stringify(json));
    const wide2 = Math.ceil(text.length / 4) * 4, head = new Uint8Array(wide2).fill(32);
    head.set(text);
    const out = new Uint8Array(12 + 8 + wide2 + 8 + this.size), v = new DataView(out.buffer);
    v.setUint32(0, 1179937895, true);
    v.setUint32(4, 2, true);
    v.setUint32(8, out.length, true);
    v.setUint32(12, wide2, true);
    v.setUint32(16, 1313821514, true);
    out.set(head, 20);
    let o = 20 + wide2;
    v.setUint32(o, this.size, true);
    v.setUint32(o + 4, 5130562, true);
    o += 8;
    for (const p of this.parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }
};
var Pile = class {
  constructor({ tangent = false, uv = true, color = false } = {}) {
    this.n = 0;
    this.m = 0;
    this.room = 1024;
    this.many = 3072;
    this.position = new Float32Array(this.room * 3);
    this.normal = new Float32Array(this.room * 3);
    this.uv = uv ? new Uint16Array(this.room * 2) : null;
    this.color = color ? new Uint8Array(this.room * 4) : null;
    this.tangent = tangent ? new Float32Array(this.room * 4) : null;
    this.index = new Uint32Array(this.many);
  }
  #grow(n, m) {
    const more = (a, size) => {
      const b = new a.constructor(size);
      b.set(a);
      return b;
    };
    if (this.n + n > this.room) {
      while (this.n + n > this.room) this.room *= 2;
      this.position = more(this.position, this.room * 3);
      this.normal = more(this.normal, this.room * 3);
      if (this.uv) this.uv = more(this.uv, this.room * 2);
      if (this.color) this.color = more(this.color, this.room * 4);
      if (this.tangent) this.tangent = more(this.tangent, this.room * 4);
    }
    if (this.m + m > this.many) {
      while (this.m + m > this.many) this.many *= 2;
      this.index = more(this.index, this.many);
    }
  }
  dot(x, y, z, nx, ny, nz, u = 0, v = 0, r = 255, g = 255, b = 255) {
    this.#grow(1, 0);
    const i = this.n++;
    this.position[i * 3] = x;
    this.position[i * 3 + 1] = y;
    this.position[i * 3 + 2] = z;
    this.normal[i * 3] = nx;
    this.normal[i * 3 + 1] = ny;
    this.normal[i * 3 + 2] = nz;
    if (this.uv) {
      this.uv[i * 2] = Math.round(Math.max(0, Math.min(1, u)) * 65535);
      this.uv[i * 2 + 1] = Math.round(Math.max(0, Math.min(1, v)) * 65535);
    }
    if (this.color) {
      this.color[i * 4] = r;
      this.color[i * 4 + 1] = g;
      this.color[i * 4 + 2] = b;
      this.color[i * 4 + 3] = 255;
    }
    return i;
  }
  tri(a, b, c) {
    this.#grow(0, 3);
    this.index[this.m++] = a;
    this.index[this.m++] = b;
    this.index[this.m++] = c;
  }
  done() {
    const { n } = this;
    return { position: this.position.slice(0, n * 3), normal: this.normal.slice(0, n * 3), uv: this.uv?.slice(0, n * 2), color: this.color?.slice(0, n * 4), tangent: this.tangent?.slice(0, n * 4), index: this.index.slice(0, this.m) };
  }
};

// src/core/cubes.js
var made = null;
function noiseCubes() {
  if (made) return made;
  const n = 64;
  const random = randomFrom("texture");
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const k = perm[i];
    perm[i] = perm[j];
    perm[j] = k;
  }
  for (let i = 0; i < 256; i++) perm[256 + i] = perm[i];
  const G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]];
  const GX2 = Float32Array.from(G, (g) => g[0]), GY2 = Float32Array.from(G, (g) => g[1]), GZ2 = Float32Array.from(G, (g) => g[2]);
  const octave = (freq, salt) => {
    const out = new Float32Array(n * n * n), step = freq / n;
    const lo = new Int32Array(n), hi = new Int32Array(n), fr = new Float32Array(n), ease = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = i * step, f = Math.floor(v), t = v - f;
      lo[i] = f % freq;
      hi[i] = (f + 1) % freq;
      fr[i] = t;
      ease[i] = t * t * t * (t * (t * 6 - 15) + 10);
    }
    const hash2 = (x, y, z) => perm[perm[perm[x + salt & 255] + y] + z] & 15;
    let o = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) {
      const fy = fr[y], fz = fr[z], ey = ease[y], ez = ease[z];
      for (let x = 0; x < n; x++) {
        const fx = fr[x], ex = ease[x];
        const at4 = (X, Y, Z, dx, dy, dz) => {
          const g3 = hash2(X, Y, Z);
          return GX2[g3] * dx + GY2[g3] * dy + GZ2[g3] * dz;
        };
        const a = at4(lo[x], lo[y], lo[z], fx, fy, fz), b = at4(hi[x], lo[y], lo[z], fx - 1, fy, fz);
        const c = at4(lo[x], hi[y], lo[z], fx, fy - 1, fz), d = at4(hi[x], hi[y], lo[z], fx - 1, fy - 1, fz);
        const e = at4(lo[x], lo[y], hi[z], fx, fy, fz - 1), f = at4(hi[x], lo[y], hi[z], fx - 1, fy, fz - 1);
        const g = at4(lo[x], hi[y], hi[z], fx, fy - 1, fz - 1), h = at4(hi[x], hi[y], hi[z], fx - 1, fy - 1, fz - 1);
        const p = a + (b - a) * ex, q = c + (d - c) * ex, r = e + (f - e) * ex, s = g + (h - g) * ex;
        const u = p + (q - p) * ey, v = r + (s - r) * ey;
        out[o++] = u + (v - u) * ez;
      }
    }
    return out;
  };
  const layered = (list) => {
    const out = new Float32Array(n * n * n);
    list.forEach(([freq, gain], k) => {
      const oct = octave(freq, k * 37 + freq);
      for (let i = 0; i < out.length; i++) out[i] += oct[i] * gain;
    });
    let low = 1e9, high = -1e9;
    for (const v of out) {
      if (v < low) low = v;
      if (v > high) high = v;
    }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - low) / (high - low);
    return out;
  };
  const cells2 = (freq, salt) => {
    const px = new Float32Array(freq ** 3), py = new Float32Array(freq ** 3), pz = new Float32Array(freq ** 3), r = randomFrom(`cells ${salt}`);
    for (let i = 0; i < px.length; i++) {
      px[i] = r();
      py[i] = r();
      pz[i] = r();
    }
    const out = new Float32Array(n * n * n), edge = new Float32Array(n * n * n);
    let o = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x / n * freq, Y = y / n * freq, Z = z / n * freq, ix = Math.floor(X), iy = Math.floor(Y), iz = Math.floor(Z);
      let a = 9, b = 9;
      for (let dz = -1; dz <= 1; dz++) {
        const cz = iz + dz, wz2 = (cz + freq) % freq;
        for (let dy = -1; dy <= 1; dy++) {
          const cy = iy + dy, wy2 = (cy + freq) % freq;
          for (let dx = -1; dx <= 1; dx++) {
            const cx = ix + dx, k = (cx + freq) % freq + freq * (wy2 + freq * wz2);
            const ex = cx + px[k] - X, ey = cy + py[k] - Y, ez = cz + pz[k] - Z, d = ex * ex + ey * ey + ez * ez;
            if (d < a) {
              b = a;
              a = d;
            } else if (d < b) b = d;
          }
        }
      }
      out[o] = Math.min(1, Math.sqrt(a));
      edge[o++] = Math.min(1, Math.sqrt(b) - Math.sqrt(a));
    }
    return { out, edge };
  };
  const broad2 = layered([[4, 1], [8, 0.5], [16, 0.25], [32, 0.12]]);
  const fine = layered([[16, 1], [32, 0.6]]);
  const cell = cells2(7, "a");
  const data = new Uint8Array(n * n * n * 4), slope2 = new Uint8Array(n * n * n * 4);
  const bump = layered([[5, 1], [10, 0.5], [20, 0.25]]);
  const at2 = (x, y, z) => bump[(z + n) % n * n * n + (y + n) % n * n + (x + n) % n];
  for (let i = 0, z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    data[i * 4] = broad2[i] * 255;
    data[i * 4 + 1] = cell.out[i] * 255;
    data[i * 4 + 2] = cell.edge[i] * 255;
    data[i * 4 + 3] = fine[i] * 255;
    const gx = at2(x + 1, y, z) - at2(x - 1, y, z), gy = at2(x, y + 1, z) - at2(x, y - 1, z), gz = at2(x, y, z + 1) - at2(x, y, z - 1);
    slope2[i * 4] = Math.max(0, Math.min(255, 127.5 + gx * 900));
    slope2[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + gy * 900));
    slope2[i * 4 + 2] = Math.max(0, Math.min(255, 127.5 + gz * 900));
    slope2[i * 4 + 3] = bump[i] * 255;
  }
  return made = { n, noise: data, slope: slope2 };
}

// src/core/covers.js
var { min: min33, max: max35, pow: pow22, round: round13 } = Math;
var mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
var smooth4 = (a, b, x) => {
  const t = max35(0, min33(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
var times2 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
var looks2 = {
  leaves: (c) => (k) => k < 0.015 ? null : times2(k < 0.24 ? c("bloom") : k < 0.46 ? c("bloomLight") : k < 0.66 ? mix(c("leafLight"), c("bloomLight"), 0.35) : k < 0.84 ? c("leaf") : mix(c("bloomDeep"), c("trunk"), 0.3), 0.88 + 0.26 * (k * 37 % 1)),
  lichen: (c) => (k) => k < 0.1 ? null : times2(k < 0.42 ? c("grassLight") : k < 0.62 ? mix(c("bloomLight"), c("white"), 0.2) : k < 0.82 ? mix(c("flowerA"), c("sand"), 0.4) : mix(c("leafLight"), c("shallow"), 0.4), 0.86 + 0.24 * (k * 41 % 1)),
  heath: (c) => (k) => mix(mix(mix(mix(c("leaf"), c("grass"), 0.4), c("bloom"), smooth4(0.24, 0.36, k)), c("bloomLight"), smooth4(0.54, 0.7, k) * 0.75), mix(c("grassLight"), c("leafLight"), 0.5), smooth4(0.8, 0.88, k) * 0.8),
  crystals: (c) => (k) => mix(mix(mix(c("crystal"), c("deep"), 0.42), c("crystal"), smooth4(0.05, 0.4, k)), c("crystalLight"), smooth4(0.4, 1, k) * 0.85),
  mosaic: (c) => (k) => k < 0.66 ? mix(c("stoneLight"), c("wall"), smooth4(0.3, 0.6, k)) : k < 0.8 ? mix(c("roof"), c("wall"), 0.25) : mix(c("grassLight"), c("shallow"), 0.3)
};
var hasOwnColors = (cover) => cover in looks2;
var byte = (v) => {
  v = max35(0, min33(1, v));
  return round13(255 * (v <= 31308e-7 ? v * 12.92 : 1.055 * pow22(v, 1 / 2.4) - 0.055));
};
function ownColors(cover, art2, color, out = new Uint8Array(SIZE * SIZE * 4)) {
  const look = looks2[cover](color), table2 = new Uint8Array(1024);
  let ground = [0, 0, 0], sum = 0;
  const all = Array.from({ length: 256 }, (_, i) => look(i / 255));
  for (const v of all) if (v) {
    ground = [ground[0] + v[0], ground[1] + v[1], ground[2] + v[2]];
    sum++;
  }
  all.forEach((v, i) => {
    const w = v || times2(ground, 1 / sum);
    for (let k = 0; k < 3; k++) table2[i * 4 + k] = byte(w[k]);
    table2[i * 4 + 3] = v ? 255 : 0;
  });
  const from = new Uint32Array(table2.buffer), to2 = new Uint32Array(out.buffer, out.byteOffset, SIZE * SIZE);
  for (let i = 0; i < to2.length; i++) to2[i] = from[art2[i * 4 + 3]];
  return out;
}

// src/export/painter.js
var { min: min34, max: max36, abs: abs29, floor: floor18, pow: pow23, sqrt: sqrt24, exp: exp5, log2, sin: sin31, cos: cos30, atan2: atan22, hypot: hypot32, round: round14 } = Math;
var sat = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
var smooth5 = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var lerp2 = (a, b, t) => a + (b - a) * t;
var fract = (x) => x - floor18(x);
var encode = Uint8Array.from({ length: 4097 }, (_, i) => {
  const v = i / 4096;
  return round14(255 * (v <= 31308e-7 ? v * 12.92 : 1.055 * pow23(v, 1 / 2.4) - 0.055));
});
var srgb = (v) => encode[v <= 0 ? 0 : v >= 1 ? 4096 : v * 4096 | 0];
function colorsOf(recipe) {
  const p = paletteOf(recipe.ground.palette, recipe.ground.colors, recipe.water.kind);
  return [...slots, ...airSlots].map((name) => linear(p[name] || "#ff00ff"));
}
var n0 = 0;
var n1 = 0;
var n2 = 0;
var n3 = 0;
function cube(d, x, y, z) {
  const n = 64, m = 63;
  x = fract(x) * n - 0.5;
  y = fract(y) * n - 0.5;
  z = fract(z) * n - 0.5;
  const ix = floor18(x), iy = floor18(y), iz = floor18(z), fx = x - ix, fy = y - iy, fz = z - iz, x0 = ix & m, x1 = ix + 1 & m, y0 = (iy & m) * n, y1 = (iy + 1 & m) * n, z0 = (iz & m) * 4096, z1 = (iz + 1 & m) * 4096;
  n0 = n1 = n2 = n3 = 0;
  for (let k = 0; k < 8; k++) {
    const w = (k & 1 ? fx : 1 - fx) * (k & 2 ? fy : 1 - fy) * (k & 4 ? fz : 1 - fz) / 255;
    if (w < 1e-7) continue;
    const o = ((k & 4 ? z1 : z0) + (k & 2 ? y1 : y0) + (k & 1 ? x1 : x0)) * 4;
    n0 += d[o] * w;
    n1 += d[o + 1] * w;
    n2 += d[o + 2] * w;
    n3 += d[o + 3] * w;
  }
}
var smaller = /* @__PURE__ */ new Map();
function shrunk(name, level2, store = smaller) {
  if (level2 <= 0) return store === smaller ? painted(name) : store.get(name);
  const key = `${name} ${level2}`;
  if (store.has(key)) return store.get(key);
  const from = shrunk(name, level2 - 1, store), n = SIZE >> level2, m = n * 2, out = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let k = 0; k < 4; k++) {
    const o = (y * 2 * m + x * 2) * 4 + k;
    out[(y * n + x) * 4 + k] = from[o] + from[o + 4] + from[o + m * 4] + from[o + m * 4 + 4] + 2 >> 2;
  }
  store.set(key, out);
  return out;
}
var s0 = 0;
var s1 = 0;
var s2 = 0;
var sL = 0;
var sT = 0;
var o0 = 0;
var o1 = 0;
var o2 = 0;
var o3 = 0;
var light8 = Float32Array.from({ length: 1025 }, (_, i) => {
  const v = i / 1024;
  return v <= 0.04045 ? v / 12.92 : pow23((v + 0.055) / 1.055, 2.4);
});
var lit = (v) => light8[v * 1024 | 0];
var f0 = 0;
var f1 = 0;
var f2 = 0;
var f3 = 0;
function flat(d, n, u, v) {
  u = fract(u) * n - 0.5;
  v = fract(v) * n - 0.5;
  const ix = floor18(u), iy = floor18(v), fx = u - ix, fy = v - iy, m = n - 1, x0 = ix & m, x1 = ix + 1 & m, y0 = (iy & m) * n, y1 = (iy + 1 & m) * n;
  const a = (y0 + x0) * 4, b = (y0 + x1) * 4, c = (y1 + x0) * 4, e = (y1 + x1) * 4, A = (1 - fx) * (1 - fy) / 255, B = fx * (1 - fy) / 255, C = (1 - fx) * fy / 255, E = fx * fy / 255;
  f0 = d[a] * A + d[b] * B + d[c] * C + d[e] * E;
  f1 = d[a + 1] * A + d[b + 1] * B + d[c + 1] * C + d[e + 1] * E;
  f2 = d[a + 2] * A + d[b + 2] * B + d[c + 2] * C + d[e + 2] * E;
  f3 = d[a + 3] * A + d[b + 3] * B + d[c + 3] * C + d[e + 3] * E;
}
var wx = 0;
var wy = 0;
var wz = 0;
function sides2(x, y, z) {
  const a = pow23(abs29(x), 7), b = pow23(abs29(y), 7), c = pow23(abs29(z), 7), s = a + b + c || 1;
  wx = max36(a / s - 0.05, 0);
  wy = max36(b / s - 0.05, 0);
  wz = max36(c / s - 0.05, 0);
  const t = wx + wy + wz;
  wx /= t;
  wy /= t;
  wz /= t;
}
var Look = class {
  constructor(name, scale, dot2, own = null) {
    const store = own ? /* @__PURE__ */ new Map([["own", own]]) : null;
    const l = max36(0, log2(max36(dot2, 1e-4) / 0.0115) * 0.84), f = floor18(l);
    this.t = smooth5(0.2, 0.8, l - f);
    this.set = [pow23(2, -1.19 * f), pow23(2, -1.19 * (f + 1))].map((k) => {
      const a = scale * k, level2 = max36(0, min34(5, floor18(log2(max36(1e-6, dot2 * a * SIZE)) + 0.35)));
      return { a, d: shrunk(name, level2), n: SIZE >> level2, own: store ? shrunk("own", level2, store) : null };
    });
  }
  #one({ a, d, n, own }, x, y, z, k, first) {
    x *= a;
    y *= a;
    z *= a;
    let q0 = 0, q1 = 0, q2 = 0, l = 0, t = 0, sum = 0, c0 = 0, c1 = 0, c2 = 0, c3 = 0;
    const add = (u, v, w) => {
      flat(own, n, u, v);
      c0 += f0 * w;
      c1 += f1 * w;
      c2 += f2 * w;
      c3 += f3 * w;
    };
    if (wx > 0) {
      flat(d, n, z, y);
      const w = wx * (0.12 + f2);
      q2 += (f0 - 0.5) * w;
      q1 += (f1 - 0.5) * w;
      l += f2 * w;
      t += f3 * w;
      sum += w;
      if (own) add(z, y, w);
    }
    if (wy > 0) {
      flat(d, n, x, z);
      const w = wy * (0.12 + f2);
      q0 += (f0 - 0.5) * w;
      q2 += (f1 - 0.5) * w;
      l += f2 * w;
      t += f3 * w;
      sum += w;
      if (own) add(x, z, w);
    }
    if (wz > 0) {
      flat(d, n, x, y);
      const w = wz * (0.12 + f2);
      q0 += (f0 - 0.5) * w;
      q1 += (f1 - 0.5) * w;
      l += f2 * w;
      t += f3 * w;
      sum += w;
      if (own) add(x, y, w);
    }
    k /= sum || 1;
    if (own) {
      if (first) o0 = o1 = o2 = o3 = 0;
      o0 += c0 * k;
      o1 += c1 * k;
      o2 += c2 * k;
      o3 += c3 * k;
    }
    if (first) {
      s0 = q0 * k;
      s1 = q1 * k;
      s2 = q2 * k;
      sL = l * k;
      sT = t * k;
    } else {
      s0 += q0 * k;
      s1 += q1 * k;
      s2 += q2 * k;
      sL += l * k;
      sT += t * k;
    }
  }
  at(x, y, z) {
    const { t } = this;
    this.#one(this.set[0], x, y, z, 1 - t, true);
    if (t > 0.01) this.#one(this.set[1], x + 0.37 / this.set[1].a, y + 0.37 / this.set[1].a, z + 0.37 / this.set[1].a, t, false);
  }
};
var covers = {
  grass: [0, "turf", 0.27, 0.55],
  moss: [1, "turf", 0.62, 0.35],
  quilt: [2, "turf", 0.42, 0.4],
  stripes: [3, "turf", 0.34, 0.45],
  petals: [4, "turf", 0.4, 0.35],
  sand: [5, "sand", 0.24, 0.8],
  frost: [6, "ice", 0.22, 0.6],
  mosaic: [7, "cobble", 0.8, 0.8],
  dust: [8, "sand", 0.5, 0.5],
  bare: [0, "turf", 0.27, 0],
  tulips: [9, "turf", 0.42, 0.4],
  leaves: [10, "fallen", 0.6, 0.6],
  tea: [11, "turf", 0.6, 0.5],
  paddy: [12, "turf", 0.34, 0.45],
  heath: [13, "heath", 0.42, 0.75],
  salt: [14, "sand", 0.4, 0.35],
  lichen: [15, "lichen", 0.5, 0.6],
  crystals: [16, "crust", 0.5, 0.95]
};
var tryId2 = [0, 0, 0];
var to = (o, a, b, t) => {
  o[0] = a[0] + (b[0] - a[0]) * t;
  o[1] = a[1] + (b[1] - a[1]) * t;
  o[2] = a[2] + (b[2] - a[2]) * t;
  return o;
};
var times3 = (o, k) => {
  o[0] *= k;
  o[1] *= k;
  o[2] *= k;
  return o;
};
var WHITE = [1, 1, 1];
var LandPainter = class {
  constructor(recipe, dot2, body) {
    const { ground, water, shape, nature } = recipe, c = colorsOf(recipe), name = (k) => c[slotOf[k]], cover = covers[ground.cover] || covers.grass;
    this.noise = noiseCubes().noise;
    this.c = Object.fromEntries([...slots, ...airSlots].map((k) => [k, name(k)]));
    this.fields = new Fields(shape.size, (x, y, z, out) => body.up(x, y, z, out));
    this.dot = dot2;
    this.rims = recipe.land.style === "pools" ? 1 : 0;
    this.ripple = new Look("water", 0.52, dot2);
    this.slope = [0, 0, 0];
    this.art = 1;
    this.open = 0.95;
    this.film = 0;
    this.gleam = 0;
    this.f = [0, 0, 0];
    this.h = [0, 0, 0, 0];
    this.kind = cover[0];
    this.deep = cover[3];
    this.size = shape.size;
    this.covered = ground.cover === "bare" ? 0 : 1;
    this.beach = ground.beach * 1.6;
    this.isle = forms[shape.form]?.bare ? 1 : 0;
    this.sea = water.kind === "none" ? 0 : 1;
    this.snow = ground.snow;
    this.flowers = ground.snow > 0.5 ? 0 : ground.cover === "petals" ? 1.7 : ["grass", "moss", "stripes"].includes(ground.cover) ? nature.flowers : 0;
    this.turf = new Look(cover[1], cover[2], dot2, hasOwnColors(ground.cover) ? ownColors(ground.cover, painted(cover[1]), name) : null);
    this.stone = new Look("stone", 0.5, dot2);
    this.sand = new Look("sand", 0.3, dot2);
    this.cobble = new Look("cobble", 0.46, dot2);
    this.drift = new Look("sand", 0.17, dot2);
    this.blooms = { level: max36(0, min34(4, floor18(log2(max36(1e-6, dot2 * 0.92 * SIZE)) + 0.2))) };
    this.color = [0, 0, 0];
    this.tilt = [0, 0, 0];
    this.rough = 0.95;
    this.a = [0, 0, 0];
    this.b = [0, 0, 0];
    this.d = [0, 0, 0];
    this.e = [0, 0, 0];
    this.g = [0, 0, 0];
    this.r = [0, 0, 0];
  }
  /** The meadow's own color, for blades of grass that stand here. */
  meadow(out, x, y, z) {
    const { c } = this;
    cube(this.noise, x * 0.083, y * 0.083, z * 0.083);
    const ar = n0, aa = n3;
    cube(this.noise, x * 0.29 + 0.31, y * 0.29 + 0.31, z * 0.29 + 0.31);
    to(out, c.grass, c.grassAlt, smooth5(0.42, 0.6, ar + (n0 - 0.5) * 0.5));
    return to(out, out, c.grassLight, smooth5(0.5, 0.76, n0 * 0.7 + aa * 0.3) * 0.4);
  }
  paint(x, y, z, nx, ny, nz, ux, uy, uz, h, shore, ao, edge, path, wet, still = 0) {
    const { noise: noise2, c, color, tilt, a: base, b: light, d: deep } = this, level2 = nx * ux + ny * uy + nz * uz;
    sides2(nx, ny, nz);
    cube(noise2, x * 0.083, y * 0.083, z * 0.083);
    const br = n0, bg = n1, ba = n3;
    cube(noise2, x * 0.29 + 0.31, y * 0.29 + 0.31, z * 0.29 + 0.31);
    const mr = n0, mg = n1, ma = n3;
    cube(noise2, x * 1.07 + 0.17, y * 1.07 + 0.17, z * 1.07 + 0.17);
    const sr = n0;
    this.turf.at(x, y, z);
    const t0 = s0, t1 = s1, t2 = s2, tuft2 = sT, own = this.slope, lies = this.h;
    lies[0] = lit(o0);
    lies[1] = lit(o1);
    lies[2] = lit(o2);
    lies[3] = o3;
    let blade2 = sL, rough = 0.95;
    own[0] = own[1] = own[2] = 0;
    this.art = 1;
    this.open = 0.95;
    this.film = this.gleam = 0;
    tilt[0] = tilt[1] = tilt[2] = 0;
    to(base, c.grass, c.grassAlt, smooth5(0.42, 0.6, br + (mr - 0.5) * 0.5));
    to(base, base, c.grassLight, smooth5(0.5, 0.76, mr * 0.7 + ba * 0.3) * 0.4);
    to(light, c.grassLight, c.grassLight, 0);
    to(deep, c.grassDeep, c.grassDeep, 0);
    if (this.kind > 1) this.#cover(base, light, deep, x, y, z, ux, uy, uz, blade2, tuft2, mr, mg, ma, br, bg, sr, level2);
    blade2 = 0.5 + (blade2 - 0.5) * this.art;
    times3(base, 0.74 + 0.58 * blade2);
    {
      const k = smooth5(0.5, 0.92, blade2) * 0.42;
      for (let i = 0; i < 3; i++) base[i] += (light[i] * 1.04 - base[i]) * k;
    }
    to(base, base, deep, smooth5(0.34, 0.06, blade2) * 0.5);
    {
      const k = smooth5(0.24, 0.78, ao + (blade2 - 0.45) * 0.3 + (ma - 0.5) * 0.12);
      for (let i = 0; i < 3; i++) base[i] = deep[i] * 0.92 + (base[i] - deep[i] * 0.92) * k;
    }
    if (this.flowers > 0) this.#blossoms(base, x, y, z, ba);
    const t = level2 + (blade2 - 0.42) * 0.25 * this.covered + (ma - 0.5) * 0.08 + edge * 0.14;
    let rocky = smooth5(0.76, 0.725, t);
    rocky *= 1 - 0.85 * smooth5(0.55, 0.8, edge + (sr - 0.5) * 0.4) * this.covered;
    rocky = max36(rocky, this.isle * smooth5(0.08, -0.1, uy));
    const rock = this.r;
    rock[0] = c.rock[0];
    rock[1] = c.rock[1];
    rock[2] = c.rock[2];
    if (rocky > 4e-3 || this.covered < 0.5) {
      this.stone.at(x, y, z);
      const face = sL - 0.5, tone1 = sT - 0.5;
      let layer = (h + (br - 0.5) * 0.9 + (mr - 0.5) * 0.22 + face * 0.16) * 1.9;
      layer += 0.28 * sin31(layer * 1.9);
      const lf = fract(layer), bed = hash(floor18(layer), 3, 5, tryId2)[0], k1 = smooth5(0.1, 2.4, h);
      to(rock, c.rock, c.rockLight, sat(0.34 + 0.42 * bed + tone1 * 0.7 + face * 0.7));
      if (fract(bed * 7.3) >= 0.7) to(rock, rock, c.rockBand, 0.34);
      rock[0] *= lerp2(0.93, 1.05, k1);
      rock[1] *= lerp2(0.95, 1, k1);
      rock[2] *= lerp2(1.06, 0.94, k1);
      times3(rock, 1 + face * 1.45);
      let k = smooth5(0.08, 0.3, face) * 0.6;
      for (let i = 0; i < 3; i++) rock[i] += (c.rockLight[i] * 1.12 - rock[i]) * k;
      to(rock, rock, c.rockDeep, smooth5(-0.12, -0.36, face) * 0.5);
      k = smooth5(0.8, 0.98, lf) * 0.4;
      for (let i = 0; i < 3; i++) rock[i] += (c.rockLight[i] * 1.06 - rock[i]) * k;
      times3(rock, 1 - 0.32 * smooth5(0.12, 0.01, lf));
      to(rock, c.rockDeep, rock, 0.5 + 0.5 * smooth5(0.02, 0.5, ao));
      for (let i = 0; i < 3; i++) rock[i] += (c.rockLight[i] * 1.06 - rock[i]) * edge * 0.34;
      times3(rock, 1 - 0.26 * smooth5(0.45, 0.735, t) * this.covered * (1 - smooth5(0.735, 0.76, t)));
      k = 1.9 * max36(rocky, 1 - this.covered);
      tilt[0] += s0 * k;
      tilt[1] += s1 * k;
      tilt[2] += s2 * k;
    }
    const covered = this.covered * (1 - this.isle * smooth5(0.1, -0.12, uy));
    for (let i = 0; i < 3; i++) {
      const open = rock[i] * 1.05 + (base[i] - rock[i] * 1.05) * covered;
      color[i] = open + (rock[i] - open) * rocky;
    }
    {
      const c1 = covered * (1 - rocky), k = this.deep * this.art;
      tilt[0] += (t0 * k + own[0]) * c1;
      tilt[1] += (t1 * k + own[1]) * c1;
      tilt[2] += (t2 * k + own[2]) * c1;
      rough = lerp2(rough, this.open, c1);
    }
    const wide2 = this.beach * (0.12 + 1.25 * smooth5(0.35, 0.75, bg + (br - 0.5) * 0.4));
    let sandy = smooth5(wide2 + 0.07, wide2 - 0.07, shore + (sr - 0.5) * 0.4 + (blade2 - 0.45) * 0.3 * this.covered) * smooth5(0.85, 0.35, h) * (1 - rocky);
    if (h < 0.02) sandy = max36(sandy, smooth5(0.02, -0.02, h) * (1 - rocky * 0.8));
    const sand = this.e;
    to(sand, c.sand, c.sand, 0);
    if (sandy > 2e-3) {
      this.sand.at(x, y, z);
      to(sand, sand, c.path, smooth5(0.4, 0.75, mr * 0.6 + sT * 0.4) * 0.36);
      times3(sand, 0.8 + 0.4 * sL);
      to(color, color, sand, sandy);
      tilt[0] = lerp2(tilt[0], s0 * 0.8, sandy);
      tilt[1] = lerp2(tilt[1], s1 * 0.8, sandy);
      tilt[2] = lerp2(tilt[2], s2 * 0.8, sandy);
    }
    const soaked = smooth5(0.1, 0.03, h + (sr - 0.5) * 0.03) * this.sea;
    if (soaked > 0) {
      for (let i = 0; i < 3; i++) color[i] += (lerp2(c.sandWet[i], color[i] * 0.72, 1 - sandy) - color[i]) * soaked * 0.72;
      rough = lerp2(rough, 0.45, soaked * 0.7);
    }
    if (h < 0) {
      const down = -h, bed = this.g;
      to(bed, sand, c.bed, smooth5(0, 0.35, down));
      const k = smooth5(0.56, 0.64, mr + (sr - 0.5) * 0.2) * smooth5(0.1, 0.4, down) * 0.6;
      for (let i = 0; i < 3; i++) bed[i] += (lerp2(c.rock[i], c.shallow[i], 0.35) * 0.85 - bed[i]) * k;
      to(color, color, bed, smooth5(0, 0.05, down) * (1 - rocky * 0.7) * this.sea);
    }
    if (path > 0.2) {
      this.cobble.at(x, y, z);
      const trod = smooth5(0.44, 0.52, path + (sL - blade2) * 0.3 + (sr - 0.5) * 0.2) * (1 - rocky), k1 = smooth5(0.3, 0.8, sT) * 0.5, k2 = smooth5(0.26, 0.42, sL), k3 = 0.7 + 0.6 * sL;
      for (let i = 0; i < 3; i++) color[i] += (lerp2(lerp2(c.path[i], c.rockDeep[i], 0.42), lerp2(c.path[i], c.stoneLight[i], k1), k2) * k3 - color[i]) * trod;
      tilt[0] = lerp2(tilt[0], s0 * 1.1, trod);
      tilt[1] = lerp2(tilt[1], s1 * 1.1, trod);
      tilt[2] = lerp2(tilt[2], s2 * 1.1, trod);
      path = trod;
    } else path = 0;
    {
      const k = smooth5(0.35, 0.8, wet + (blade2 - 0.45) * 0.4) * 0.5 * (1 - rocky);
      if (k > 0) for (let i = 0; i < 3; i++) color[i] += (lerp2(deep[i], c.rockDeep[i], 0.35) - color[i]) * k;
    }
    {
      const { rims } = this, dry1 = (1 - rocky) * (1 - path) * (1 - sandy);
      let pooled = max36(rims, this.film) * smooth5(0.36, 0.52, still + (sr - 0.5) * 0.22 + (blade2 - 0.5) * 0.1);
      pooled = max36(pooled, this.gleam) * dry1;
      if (rims) {
        const k = smooth5(0.04, 0.3, still + (blade2 - 0.5) * 0.12) * (1 - rocky) * (1 - path) * 0.8, l = 0.72 + 0.5 * blade2;
        for (let i = 0; i < 3; i++) color[i] += (lerp2(c.stoneLight[i], c.foam[i], 0.45) * l - color[i]) * k;
      }
      if (pooled > 3e-3) {
        sides2(nx, ny, nz);
        this.ripple.at(x, y, z);
        const far3 = smooth5(0.5, 1, still), line3 = smooth5(0.5, 0.2, abs29(still - 0.47) * 9) * 0.4 * rims, held = 0.4 * (1 - 0.62 * rims), cloudy = smooth5(0.5, 0.545, br * 0.62 + mg * 0.38) * 0.85;
        for (let i = 0; i < 3; i++) {
          const S = c.shallow[i], F = c.foam[i], floor1 = lerp2(lerp2(S, F, 0.3), lerp2(S, c.deep[i], 0.42), far3);
          let v = lerp2(lerp2(color[i] * 0.62, lerp2(S, c.cloud[i], 0.35), 0.5), floor1, rims) + lerp2(S, F, 0.4) * sL * lerp2(0.05, 0.22, rims) * (1 - far3 * 0.5);
          v = lerp2(v * (1 - 0.45 * smooth5(0.95, 0.4, pooled) * (1 - rims)), F, line3);
          v = v * (1 - held * 0.62) + lerp2(S * 0.8, c.cloud[i], cloudy) * held * 0.55;
          color[i] += (v - color[i]) * pooled;
          tilt[i] *= 1 - pooled;
        }
        rough = lerp2(rough, 0.14, pooled);
      }
    }
    if (this.snow > 1e-3) {
      const line3 = lerp2(5.6, -0.6, pow23(this.snow, 0.62)) + (br - 0.5) * 1.5 * (1 - this.snow) + (mr - 0.5) * 0.7;
      let snowy = smooth5(line3 - 0.04, line3 + 0.1, h) * smooth5(0.52, 0.62, level2 + (sr - 0.5) * 0.2 + edge * 0.25 + (blade2 - 0.45) * 0.12);
      snowy *= (1 - path * 0.85) * smooth5(0, 0.06, h);
      if (snowy > 2e-3) {
        this.drift.at(x, y, z);
        const k = smooth5(0.3, 0.85, ao + (sL - 0.5) * 0.5), S = c.snow;
        color[0] = lerp2(color[0], S[0] * lerp2(0.8, 1, k), snowy);
        color[1] = lerp2(color[1], S[1] * lerp2(0.88, 1, k), snowy);
        color[2] = lerp2(color[2], S[2], snowy);
        tilt[0] = lerp2(tilt[0], s0 * 0.55, snowy);
        tilt[1] = lerp2(tilt[1], s1 * 0.55, snowy);
        tilt[2] = lerp2(tilt[2], s2 * 0.55, snowy);
        rough = lerp2(rough, 0.72, snowy);
      }
    }
    this.rough = rough;
  }
  #blossoms(out, x, y, z, ba) {
    const F = this.flowers, { c } = this;
    cube(this.noise, x * 0.05 + 0.4, y * 0.05 + 0.4, z * 0.05 + 0.4);
    const drift = smooth5(0.66 - 0.2 * F, 0.72 - 0.14 * F, ba * 0.35 + n0 * 0.65);
    if (drift <= 0) return;
    const l = this.blooms.level, d = shrunk("blooms", l), n = SIZE >> l;
    if (wx > wy && wx > wz) flat(d, n, z * 0.92, y * 0.92);
    else if (wy > wz) flat(d, n, x * 0.92, z * 0.92);
    else flat(d, n, x * 0.92, y * 0.92);
    const r = f0, b = f2, a = f3;
    cube(this.noise, x * 0.031 + 0.7, y * 0.031 + 0.7, z * 0.031 + 0.7);
    const own = fract(r * 3 + n0 * 2.6), on = smooth5(0.47, 0.55, a) * (b >= 0.27 ? 1 : 0) * smooth5(r * 0.8, r * 0.8 + 0.2, drift);
    if (on <= 0) return;
    let bloom = own < 0.4 ? c.flowerB : own < 0.72 ? c.flowerC : c.flowerA;
    if (this.kind === 4) bloom = own < 0.45 ? c.bloomLight : own < 0.8 ? to(this.g, c.bloom, c.bloomLight, 0.4) : c.white;
    const k = smooth5(0.34, 0.5, b);
    for (let i = 0; i < 3; i++) out[i] += (lerp2(lerp2(c.flowerA[i], bloom[i], 0.25) * 0.8, bloom[i], k) * (0.5 + 0.62 * b) - out[i]) * on * 0.92;
  }
  // The same covers as sgCover() in src/engine/ground.js. Lines finer than the dots of the picture are left out.
  #cover(base, light, deep, x, y, z, ux, uy, uz, art2, tone, mr, mg, ma, br, bg, sr, level2) {
    const { c, kind, size, slope: slope2, h: own, dot: dot2 } = this, set = (o, p, q, k) => to(o, p, q, k), row = (v, wide2) => {
      const k = v / wide2;
      rowH = sqrt24(max36(0, 1 - k * k));
      rowT = abs29(k) < 1 ? k / max36(rowH, 0.35) : 0;
    }, seen = (from, till) => 1 - smooth5(from, till, dot2);
    if (kind === 2) {
      const f = this.fields.at(x, y, z), crop = cropOf(f.id), rows = [3.4, 2.6, 2.2, 2.8, 2.8][crop], k = seen(0.05, 0.17), bank = smooth5(0.17, 0.1, f.edge + (art2 - 0.5) * 0.07);
      row(fract(f.across * rows) - 0.5, crop === 4 ? 0.5 : 0.42);
      if (crop === 3) {
        set(base, c.grass, c.grassAlt, f.id[2]);
        set(light, base, WHITE, 0.2);
        set(deep, c.grassDeep, c.grassDeep, 0);
      } else {
        const on = lerp2(0.72, smooth5(0.15, 0.75, rowH + (art2 - 0.5) * 0.5), k);
        for (let i = 0; i < 3; i++) {
          const earth = lerp2(c.path[i], c.rockDeep[i], 0.5), one = crop === 0 ? lerp2(c.grassLight[i], c.sand[i], 0.6) : crop === 1 ? lerp2(c.leafLight[i], c.grassLight[i], 0.35) : lerp2(c.bloom[i], c.bloomLight[i], 0.3);
          base[i] = crop === 4 ? earth * lerp2(0.78, 1.12, on) : lerp2(crop === 2 ? lerp2(earth, c.leafDeep[i], 0.5) : earth, one, on);
          light[i] = lerp2(base[i], 1, 0.2);
          deep[i] = base[i] * [0.55, 0.58, 0.62][i];
          slope2[i] = f.dir[i] * rowT * 0.34 * k * (1 - bank);
        }
      }
      set(base, base, c.leaf, bank);
      set(light, light, c.leafLight, bank);
      set(deep, deep, c.leafDeep, bank);
    } else if (kind === 3) {
      const v = atan22(z, x) * 0.95493 * 5 + y / size * 5.2 + (mr - 0.5) * 0.3 + (art2 - 0.5) * 0.12, on = smooth5(0.47, 0.53, abs29(fract(v) - 0.5) * 2);
      for (let i = 0; i < 3; i++) {
        base[i] = lerp2(lerp2(c.grass[i], c.grassDeep[i], 0.22), lerp2(c.grassLight[i], c.grassAlt[i], 0.25), on);
        light[i] = lerp2(c.grassAlt[i], lerp2(c.grassLight[i], 1, 0.35), on);
        deep[i] = lerp2(c.grassDeep[i], c.grass[i], on);
      }
    } else if (kind === 4) {
      const thick = smooth5(0.3, 0.6, mr * 0.6 + br * 0.4), k = 0.55 + (tone - 0.5) * 1.4;
      for (let i = 0; i < 3; i++) base[i] += (lerp2(c.bloom[i], c.bloomLight[i], k) - base[i]) * (0.18 + 0.55 * thick);
      set(light, light, c.bloomLight, 0.4 + 0.4 * thick);
      set(deep, deep, c.bloom, 0.3 + 0.2 * thick);
    } else if (kind === 5) {
      set(base, c.sand, c.grassAlt, smooth5(0.45, 0.7, mr) * 0.35);
      set(light, c.sand, WHITE, 0.3);
      set(deep, c.sandWet, c.sandWet, 0);
    } else if (kind === 6) {
      set(base, c.shallow, c.snow, 0.42 + 0.4 * tone);
      set(light, c.snow, c.snow, 0);
      set(deep, c.deep, c.shallow, 0.55);
    } else if (kind === 7) {
      set(base, own, own, 0);
      set(light, base, WHITE, 0.5);
      set(deep, c.stone, c.stone, 0);
      times3(deep, 0.8);
    } else if (kind === 8) {
      set(base, c.grass, c.grassAlt, mr);
      set(deep, c.rock, c.rock, 0);
    } else if (kind === 9) {
      const f = this.fields.at(x, y, z), v = fract(f.across * ROWS.tulips) - 0.5, k = seen(0.045, 0.15), bank = smooth5(0.16, 0.1, f.edge + (art2 - 0.5) * 0.06), one = [c.flowerA, c.flowerB, c.flowerC, c.bloom, c.white][bloomOf(f.id)], far3 = max36(0.35, smooth5(9e-3, 0.03, dot2));
      row(v, 0.48);
      const bed = rowH;
      row(v, 0.46);
      const on = lerp2(0.1, lerp2(0.8, 0.45 + 0.55 * bed, k), far3) * (1 - bank), leafy = lerp2(smooth5(0.35, 0.75, bed + (art2 - 0.5) * 0.7), 0.7, far3);
      for (let i = 0; i < 3; i++) {
        const earth = lerp2(c.path[i], c.rockDeep[i], 0.5), under2 = lerp2(earth, lerp2(c.leaf[i], c.leafDeep[i], 0.35), leafy);
        base[i] = lerp2(under2, one[i], on);
        light[i] = lerp2(lerp2(under2, c.leafLight[i], 0.6), lerp2(one[i], 1, 0.34), on);
        deep[i] = lerp2(lerp2(earth * 0.6, c.leafDeep[i] * 0.8, bed), one[i] * 0.55, on);
        slope2[i] = f.dir[i] * rowT * 0.3 * k * (1 - bank);
      }
      this.art = lerp2(0.62, 1, bank);
    } else if (kind === 10) {
      const thick = smooth5(0.36, 0.5, mr * 0.5 + br * 0.5 + (sr - 0.5) * 0.16), on = own[3] * thick;
      for (let i = 0; i < 3; i++) {
        base[i] = lerp2(base[i], own[i], on);
        light[i] = lerp2(light[i], lerp2(own[i], 1, 0.24), on);
        deep[i] = lerp2(deep[i], lerp2(c.trunk[i], c.rockDeep[i], 0.5), thick);
      }
      this.art = lerp2(0.7, 1, thick);
    } else if (kind === 11) {
      const f = this.fields.at(x, y, z), k = seen(0.08, 0.26), bank = smooth5(0.17, 0.11, f.edge + (art2 - 0.5) * 0.06);
      row(fract(f.across * ROWS.tea) - 0.5 + (art2 - 0.5) * 0.06, 0.39);
      const on = lerp2(0.78, smooth5(0.05, 0.35, rowH), k), top = lerp2(0.75, smooth5(0.1, 0.8, rowH), k), one = 0.2 + 0.5 * f.id[1];
      for (let i = 0; i < 3; i++) {
        const earth = lerp2(c.path[i], c.rockDeep[i], 0.35);
        base[i] = lerp2(earth, lerp2(c.leafDeep[i], lerp2(c.leaf[i], c.leafLight[i], one), top), on);
        light[i] = lerp2(earth * 1.12, lerp2(c.leafLight[i], c.grassLight[i], 0.3), on);
        deep[i] = lerp2(earth * 0.6, c.leafDeep[i], on);
        slope2[i] = f.dir[i] * rowT * 0.6 * k * on * (1 - bank);
      }
      set(base, base, c.grass, bank);
      set(light, light, c.grassLight, bank);
      set(deep, deep, c.grassDeep, bank);
    } else if (kind === 12) {
      const f = this.fields.at(x, y, z), v = fract(f.across * ROWS.paddy) - 0.5, k = seen(0.045, 0.15), inside = smooth5(0.1, 0.15, f.edge + (sr - 0.5) * 0.05 - (art2 - 0.5) * 0.04), stage = riceOf(f.id), tuft2 = smooth5(1, 0.5, hypot32(fract(f.along * 4.2) - 0.5, v * 1.23) / (stage < 2 ? 0.3 : 0.46)), on = stage === 0 ? 0 : lerp2(stage < 2 ? 0.42 : 0.78, tuft2, k);
      for (let i = 0; i < 3; i++) {
        const mud = lerp2(c.path[i], c.rockDeep[i], 0.55), green2 = stage < 2 ? lerp2(c.grassLight[i], c.leafLight[i], 0.4) : stage < 3 ? lerp2(c.leaf[i], c.grass[i], 0.5) : lerp2(c.grassLight[i], c.sand[i], 0.65);
        base[i] = lerp2(base[i], lerp2(mud, green2, on), inside);
        light[i] = lerp2(light[i], lerp2(mud * 1.2, lerp2(green2, 1, 0.25), on), inside);
        deep[i] = lerp2(deep[i], lerp2(mud * 0.6, green2 * 0.5, on), inside);
      }
      this.film = inside * (stage < 3 ? 1 : 0) * (1 - on * 0.8);
      this.art = lerp2(1, 0.6, inside);
    } else if (kind === 13) {
      const v = br * 0.6 + mr * 0.4, k1 = smooth5(0.46, 0.36, v) * 0.75, k2 = smooth5(0.55, 0.66, v) * 0.45;
      for (let i = 0; i < 3; i++) {
        base[i] = lerp2(lerp2(own[i], lerp2(c.leaf[i], c.grass[i], 0.4), k1), c.bloomLight[i], k2);
        light[i] = lerp2(base[i], 1, 0.24);
        deep[i] = lerp2(c.leafDeep[i], c.rockDeep[i], 0.3);
      }
    } else if (kind === 14) {
      const e = cells(x * 1.25 + (mr - 0.5) * 0.5, y * 1.25 + (mg - 0.5) * 0.5, z * 1.25 + (ma - 0.5) * 0.5) * 0.4 + (art2 - 0.5) * 0.04, k = seen(0.05, 0.17), ridge = smooth5(0.062, 4e-3, e), other = near2.id[1] >= 0.62, o = near2.x * ux + near2.y * uy + near2.z * uz, X = near2.x - ux * o, Y = near2.y - uy * o, Z = near2.z - uz * o, l = ridge * (1 - ridge) * 4.4 * k / (hypot32(X, Y, Z) + 1e-4), warm = 0.2 + 0.3 * mr + 0.16 * near2.id[0];
      for (let i = 0; i < 3; i++) {
        base[i] = lerp2(lerp2(c.snow[i], other ? c.shallow[i] : c.sand[i], warm) * 0.9, c.white[i], ridge * k) * (1 - 0.42 * smooth5(0.04, 0.066, e) * smooth5(0.15, 0.075, e) * k);
        light[i] = c.white[i];
        deep[i] = lerp2(c.sandWet[i], c.shallow[i], 0.45);
      }
      slope2[0] = X * l;
      slope2[1] = Y * l;
      slope2[2] = Z * l;
      this.open = 0.7;
      this.art = 0.35;
      this.gleam = smooth5(0.5, 0.585, bg * 0.6 + mg * 0.4) * smooth5(0.982, 0.995, level2) * smooth5(0.07, 0.16, e);
    } else if (kind === 15) {
      const on = own[3], m = sat(0.35 + (mr - 0.5) * 1.2);
      for (let i = 0; i < 3; i++) {
        const stone = lerp2(c.rock[i], c.rockLight[i], m);
        base[i] = lerp2(stone, own[i], on * 0.92);
        light[i] = lerp2(lerp2(stone, 1, 0.2), lerp2(own[i], 1, 0.34), on);
        deep[i] = lerp2(c.rockDeep[i], own[i] * 0.5, on * 0.6);
      }
    } else {
      const k = smooth5(0.35, 0.65, mr);
      for (let i = 0; i < 3; i++) {
        base[i] = own[i] * lerp2([0.86, 0.9, 1][i], 1.08, k);
        light[i] = lerp2(own[i], 1, 0.5);
        deep[i] = lerp2(own[i] * 0.5, c.rockDeep[i], 0.3);
      }
      this.open = 0.3;
    }
  }
};
var rowH = 0;
var rowT = 0;
var seas = { water: [1, 1, 1], lava: [9, 0, 0], honey: [2.4, 0, 0.3], milk: [7, 0.5, 0], ink: [5, 0.2, 0], ice: [1.5, 0, 0], mist: [1, 0, 0], glow: [1.6, 0.8, 0.5], silver: [9, 0, 0], floes: [3, 0.3, 0.5], opal: [5, 0.5, 0] };
var dice = [0, 0, 0];
var SeaPainter = class {
  constructor(recipe, dot2) {
    const c = colorsOf(recipe);
    this.c = Object.fromEntries([...slots, ...airSlots].map((k) => [k, c[slotOf[k]]]));
    this.kind = recipe.water.kind;
    [this.body, this.foam, this.clear] = seas[this.kind] || seas.water;
    this.waves = recipe.water.waves;
    this.noise = noiseCubes().noise;
    this.one = new Look("water", 0.46, dot2);
    this.two = new Look("water", 0.35, dot2);
    this.plate = new Look(["floes", "ice"].includes(this.kind) ? "ice" : "cobble", this.kind === "floes" ? 0.24 : this.kind === "ice" ? 0.21 : 0.3, dot2);
    this.dot = dot2;
    this.color = [0, 0, 0];
    this.glow = [0, 0, 0];
    this.alpha = 1;
    const { shallow, deep } = this.c, m = [0, 1, 2].map((i) => lerp2(shallow[i], deep[i], 0.44)), g = m[0] * 0.3 + m[1] * 0.5 + m[2] * 0.2;
    this.between = m.map((v) => max36(0, g + (v - g) * 1.22));
  }
  paint(x, y, z, ux, uy, uz, h, shore) {
    const { c, color, glow, kind, waves } = this, deep = max36(0, -h);
    glow[0] = glow[1] = glow[2] = 0;
    sides2(ux, uy, uz);
    this.one.at(x, y, z);
    const l1 = sL, t1 = sT;
    {
      const a = wx;
      wx = wy;
      wy = wz;
      wz = a;
    }
    this.two.at(y, z, x);
    const l2 = sL, t2 = sT, net = min34(l1, l2), lace = (t1 + t2) / 2;
    cube(this.noise, x * 0.06, y * 0.06, z * 0.06);
    const broad2 = n0 - 0.5, down = deep * (1 + broad2 * 0.7), whole = smooth5(0.03, 0, h);
    to(color, c.shallow, this.between, smooth5(0.02, 0.22, down));
    to(color, color, c.deep, smooth5(0.17, 0.56, down) * 0.94);
    const bright = smooth5(0.14, 0.62, net) * lerp2(0.03, 0.25, exp5(-deep * 3)) * this.clear;
    for (let i = 0; i < 3; i++) color[i] += lerp2(c.shallow[i], c.foam[i], 0.35) * bright;
    let solid = lerp2(0.26, 0.985, 1 - exp5(-deep * 3 * this.body));
    const off = max36(0, -shore), reach2 = 0.035 + lerp2(0.02, 0.1, waves) * (0.5 + 0.5 * sin31(broad2 * 26)) + (lace - 0.5) * 0.26 + broad2 * 0.1;
    const hem = smooth5(reach2 + 0.03, reach2 - 0.02, off) * (0.62 + 0.38 * smooth5(0.36, 0.6, lace + (0.09 - off) * 2)), walk = off * 1.55 + (lace - 0.5) * 0.7 + broad2 * 1.4, line3 = smooth5(0.8, 0.94, 0.5 + 0.5 * cos30(walk * 6.2831)) * smooth5(1.5, 0.25, off) * smooth5(0.42, 0.62, lace + broad2 * 0.6) * smooth5(0.12, 0.42, waves);
    const foam = max36(hem, line3 * 0.55) * this.foam * smooth5(0.06, -0.01, h);
    to(color, color, c.foam, foam);
    solid = lerp2(solid, 1, foam * 0.9);
    this.alpha = solid * whole;
    if (kind === "lava") {
      sides2(ux, uy, uz);
      cube(this.noise, x * 0.09, y * 0.09, z * 0.09);
      const qx = x + (n0 - 0.5) * 0.9, qy = y + (n1 - 0.5) * 0.9, qz = z + (n2 - 0.5) * 0.9;
      this.plate.at(qx, qy, qz);
      const pl = sL, pt = sT;
      cube(this.noise, x * 0.045 + 0.3, y * 0.045 + 0.3, z * 0.045 + 0.3);
      const h1 = n0;
      cube(this.noise, x * 0.13, y * 0.13, z * 0.13);
      const heat = h1 * 0.62 + n3 * 0.38, bare = smooth5(0.44, 0.57, heat + (0.5 - pl) * 0.24), seam = smooth5(0.52, 0.22, pl);
      cube(this.noise, (qx * 0.05 + qy * 0.4 + qz * 0.1) * 0.8, (qx * 0.3 + qy * 0.02 + qz * 0.24) * 0.8, (qx * -0.2 + qy * 0.12 + qz * 0.36) * 0.8);
      const hot = max36(bare * (0.6 + 0.62 * smooth5(0.3, 0.68, n0)) * (0.8 + 0.2 * smooth5(0.1, 0.4, pl)), seam * (0.5 + 0.5 * smooth5(0.32, 0.5, heat))), k = smooth5(0.15, 0.75, hot), w = smooth5(0.86, 1.2, hot) * 0.7;
      for (let i = 0; i < 3; i++) {
        color[i] = lerp2(c.rockDeep[i] * 0.55, c.rock[i] * 0.95, pt) * (0.55 + 0.7 * pl);
        glow[i] = lerp2(lerp2(c.deep[i] * 0.85, c.shallow[i] * 1.25, k), c.foam[i] * 1.5, w) * hot * 1.1 + c.deep[i] * 0.16 * (1 - hot);
      }
      this.alpha = whole;
    } else if (kind === "mist") {
      cube(this.noise, x * 0.11, y * 0.11, z * 0.11);
      const a = n0, b = n1;
      cube(this.noise, x * 0.27, y * 0.27, z * 0.27);
      const puff = a * 0.62 + n0 * 0.38, wisp = n3 * 0.5 + b * 0.5;
      to(color, c.cloudShade, c.cloud, smooth5(0.32, 0.62, puff));
      times3(color, 0.86 + 0.2 * wisp);
      this.alpha = smooth5(0, 0.42, deep + (puff - 0.5) * 0.4) * 0.97 * smooth5(0.06, -0.02, h);
    } else if (kind === "glow") {
      const wake = max36(foam, smooth5(0.24, 0.7, net) * 0.5) + 0.35 * exp5(-off * 2.2) * lace;
      for (let i = 0; i < 3; i++) glow[i] = lerp2(c.crystal[i], c.shallow[i], 0.35) * (wake * 0.6 + 0.03);
    } else if (kind === "floes") {
      sides2(ux, uy, uz);
      cube(this.noise, x * 0.12 + 0.2, y * 0.12 + 0.2, z * 0.12 + 0.2);
      const qx = x + (n0 - 0.5) * 1.1, qy = y + (n1 - 0.5) * 1.1, qz = z + (n2 - 0.5) * 1.1, gap = cells(qx * 0.92, qy * 0.92, qz * 0.92), one = near2.id[0], two = near2.id[1];
      this.plate.at(qx, qy, qz);
      cube(this.noise, x * 0.05 + 0.6, y * 0.05 + 0.6, z * 0.05 + 0.6);
      const e = gap * 0.54 - 0.03 - 0.2 * smooth5(0.46, 0.62, n0 + (one - 0.5) * 0.2) - (sL - 0.5) * 0.05, plate = smooth5(-this.dot, this.dot, e), brim = smooth5(0.075, 0, e), k = sat(0.62 + 0.3 * two + (sT - 0.5) * 0.6), under2 = smooth5(-0.11, 0, e) * 0.5 * (1 - plate), split = smooth5(0.4, 0.26, sL) * 0.5;
      for (let i = 0; i < 3; i++) {
        let v = lerp2(c.shallow[i], c.snow[i], k) * (0.86 + 0.28 * sL);
        v = lerp2(v, lerp2(c.shallow[i], c.deep[i], 0.25), split);
        v = lerp2(v, c.snow[i] * 1.06, brim * 0.6);
        color[i] = lerp2(lerp2(color[i] * 0.8, c.shallow[i], under2), v, plate);
      }
      this.alpha = max36(this.alpha, plate) * smooth5(0.05, 0, h);
    } else if (kind === "opal") {
      const turn = 0.6 + broad2 * 2.6 + net * 0.22;
      let sum = 0;
      const w = [0, 0.33, 0.67].map((o) => {
        const v = (0.5 + 0.5 * Math.cos(6.2832 * (turn + o))) ** 2;
        sum += v;
        return v;
      }), k = 0.1 + 0.22 * net, m = smooth5(0.1, 0.9, down) * 0.7, A = [0.32, 0.72, 0.78], B = [0.95, 0.5, 0.62], C = [0.98, 0.86, 0.5];
      for (let i = 0; i < 3; i++) {
        const p = lerp2((lerp2(c.shallow[i], A[i], 0.4) * w[0] + lerp2(c.bloomLight[i], B[i], 0.4) * w[1] + lerp2(c.crystalLight[i], C[i], 0.5) * w[2]) / sum, c.white[i], k);
        color[i] = lerp2(lerp2(p, lerp2(c.deep[i], p, 0.55), m), c.foam[i], foam);
      }
      this.alpha = whole * lerp2(0.8, 1, solid);
    } else if (kind === "honey") {
      const thick = smooth5(0.02, 0.66, down), day = exp5(-deep * 2.8);
      to(color, c.shallow, c.deep, thick);
      times3(color, 0.92 + 0.16 * smooth5(0.35, 0.75, (l1 + l2) / 2));
      for (let i = 0; i < 3; i++) glow[i] = c.shallow[i] * (0.03 + 0.12 * day);
      this.alpha = whole * lerp2(0.66, 0.99, 1 - exp5(-deep * 5.5));
    } else if (kind === "ink") {
      cube(this.noise, x * 0.07 + 0.2, y * 0.07 + 0.2, z * 0.07 + 0.2);
      const b0 = n0, b1 = n1, b2 = n2;
      cube(this.noise, x * 0.19 + b0 * 0.3, y * 0.19 + b1 * 0.3, z * 0.19 + b2 * 0.3);
      const milky = smooth5(0.44, 0.66, b0 * 0.6 + n1 * 0.4), far3 = smooth5(0.55, 0.75, n2) * 0.5;
      to(color, c.deep, c.foam, foam * 0.7);
      for (let i = 0; i < 3; i++) glow[i] = lerp2(lerp2(c.nebulaA[i], c.nebulaB[i], n0), c.nebulaC[i], far3) * milky * 0.35;
      for (let k = 0; k < 2; k++) {
        const s = 1.6 + k * 1.5, X = floor18(x * s), Y = floor18(y * s), Z = floor18(z * s), id = hash(X + k * 7, Y + k * 7, Z + k * 7, dice), a = (X + 0.2 + 0.6 * id[0]) / s - x, b = (Y + 0.2 + 0.6 * id[1]) / s - y, d = (Z + 0.2 + 0.6 * id[2]) / s - z, up = a * ux + b * uy + d * uz, r = max36(this.dot * (0.9 + 0.8 * id[2] * id[2]), 0.014 + 0.03 * id[2] ** 3), star = smooth5(r, r * 0.25, hypot32(a - ux * up, b - uy * up, d - uz * up)) * (id[1] > 0.8 - 0.42 * milky ? 0.22 + 0.78 * id[2] ** 3 : 0);
        for (let i = 0; i < 3; i++) glow[i] += c.star[i] * star * (1.15 - 0.3 * k);
      }
      times3(glow, 1 - foam);
      this.alpha = whole;
    } else if (kind === "ice") {
      sides2(ux, uy, uz);
      cube(this.noise, x * 0.12 + 0.2, y * 0.12 + 0.2, z * 0.12 + 0.2);
      const bx = (n0 - 0.5) * 0.9, by = (n1 - 0.5) * 0.9, bz = (n2 - 0.5) * 0.9;
      this.plate.at(x + bx, y + by, z + bz);
      const pl = sL, pt = sT, gap = cells((x + bx * 1.8) * 0.4, (y + by * 1.8) * 0.4, (z + bz * 1.8) * 0.4) * 1.25 + (pl - 0.5) * 0.1, one = near2.id[0], two = near2.id[1], crack = max36(smooth5(0.42, 0.24, pl), smooth5(max36(this.dot * 1.7, 0.05), max36(this.dot * 0.6, 0.014), gap));
      cube(this.noise, x * 0.075 + 0.4, y * 0.075 + 0.4, z * 0.075 + 0.4);
      const a = n0, b = n1;
      cube(this.noise, x * 0.23, y * 0.23, z * 0.23);
      const frost = smooth5(0.58, 0.64, a * 0.78 + n1 * 0.22 + (pt - 0.5) * 0.4 + (two - 0.5) * 0.12 + 0.17 * exp5(-off * 2.2) + 0.09 * exp5(-gap * 5)), k = smooth5(0.02, 0.6, down + (b - 0.5) * 0.5);
      for (let i = 0; i < 3; i++) {
        const glass = lerp2(lerp2(c.shallow[i], c.snow[i], 0.22), lerp2(c.deep[i], c.shallow[i], 0.3), k) * (0.94 + 0.12 * one);
        color[i] = lerp2(lerp2(glass, c.snow[i] * (0.88 + 0.2 * pl), frost * 0.88), c.white[i], crack * lerp2(0.75, 0.25, frost));
      }
      this.alpha = whole;
    } else if (kind === "silver") {
      for (let i = 0; i < 3; i++) color[i] = lerp2(c.metal[i], c.shallow[i], 0.18) * (0.75 + 0.4 * net);
      this.alpha = whole;
    }
  }
};
function surfaceTile(art2, from, toward, n) {
  const level2 = max36(0, round14(log2(SIZE / n))), d = shrunk(art2[0], level2), out = new Uint8Array(n * n * 3), timber = art2[1];
  for (let i = 0; i < n * n; i++) {
    const l = d[i * 4 + 2] / 255, t = d[i * 4 + 3] / 255, k = 0.6 + sat((t - 0.5) * (timber ? 0.3 : 0.7)) * 0.4, m = 1 + (l - 0.5) * (timber ? 0.5 : 1);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = srgb(lerp2(from[c], toward[c], k) * m);
  }
  return out;
}
function furTile(n) {
  const level2 = max36(0, round14(log2(SIZE / n))), d = shrunk("turf", level2), out = new Uint8Array(n * n * 3);
  for (let i = 0; i < n * n; i++) {
    const v = srgb(sat(FUR * (1 + (d[i * 4 + 2] / 255 - 0.5) * 0.5)));
    out[i * 3] = v;
    out[i * 3 + 1] = v;
    out[i * 3 + 2] = v;
  }
  return out;
}
var FUR = 0.8;
function leafTile(layer, from, toward, n) {
  const level2 = max36(0, round14(log2(SIZE / n))), d = shrunk(layers[layer], level2), out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const a = d[i * 4 + 3] / 255, l = a > 0.2 ? d[i * 4 + 2] / 255 : 0.45, k = sat(0.576 + (l - 0.5) * 1.05), m = 0.7 + 0.56 * l;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = srgb(lerp2(from[c], toward[c], k) * m);
    out[i * 4 + 3] = round14(255 * sat((a - 0.42) * 6 + 0.5));
  }
  return out;
}

// src/export/images.js
var deflate = async (bytes, kind = "deflate") => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream(kind))).arrayBuffer());
var table = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});
var crc32 = (bytes, start = 0) => {
  let c = ~start >>> 0;
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ c >>> 8;
  return ~c >>> 0;
};
async function png(pixels, width, height, channels = 4) {
  const row = width * channels, raw = new Uint8Array((row + 1) * height);
  for (let y = 0; y < height; y++) {
    const o4 = y * (row + 1), from = y * row;
    raw[o4] = y ? 2 : 0;
    for (let x = 0; x < row; x++) raw[o4 + 1 + x] = y ? pixels[from + x] - pixels[from + x - row] : pixels[from + x];
  }
  const chunk = (name, data) => {
    const out2 = new Uint8Array(data.length + 12), v2 = new DataView(out2.buffer);
    v2.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out2[4 + i] = name.charCodeAt(i);
    out2.set(data, 8);
    v2.setUint32(data.length + 8, crc32(out2.subarray(4, data.length + 8)));
    return out2;
  };
  const head = new Uint8Array(13), v = new DataView(head.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  head[8] = 8;
  head[9] = channels === 4 ? 6 : 2;
  const parts2 = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk("IHDR", head), chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts2.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts2) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
var ZIG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
var LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
var CHROMA = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99, 99];
var DC_L = [[0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
var DC_C = [[0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
var hex = (s) => s.match(/../g).map((h) => parseInt(h, 16));
var AC_L = [[0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125], hex("01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa")];
var AC_C = [[0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119], hex("0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa".replace(/ /g, ""))];
var codes = ([counts, values]) => {
  const code = new Uint16Array(256), size = new Uint8Array(256);
  let c = 0, k = 0;
  for (let l = 0; l < 16; l++) {
    for (let i = 0; i < counts[l]; i++) {
      code[values[k]] = c++;
      size[values[k++]] = l + 1;
    }
    c <<= 1;
  }
  return { code, size };
};
function jpeg(pixels, width, height, quality = 88) {
  const scale = quality < 50 ? 5e3 / quality : 200 - quality * 2, quant = (t) => t.map((v) => Math.max(1, Math.min(255, Math.floor((v * scale + 50) / 100)))), qL = quant(LUMA), qC = quant(CHROMA);
  const AA = [1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379], factor = (q) => Float32Array.from({ length: 64 }, (_, i) => 1 / (q[i] * AA[i >> 3] * AA[i & 7] * 8)), fL = factor(qL), fC = factor(qC);
  let out = new Uint8Array(Math.max(4096, width * height)), n = 0;
  const byte2 = (v) => {
    if (n === out.length) {
      const more = new Uint8Array(out.length * 2);
      more.set(out);
      out = more;
    }
    out[n++] = v;
  }, word = (v) => {
    byte2(v >> 8);
    byte2(v & 255);
  }, all = (list) => list.forEach(byte2);
  word(65496);
  word(65504);
  word(16);
  all([74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
  word(65499);
  word(132);
  byte2(0);
  for (const z of ZIG) byte2(qL[z]);
  byte2(1);
  for (const z of ZIG) byte2(qC[z]);
  word(65472);
  word(17);
  byte2(8);
  word(height);
  word(width);
  byte2(3);
  all([1, 17, 0, 2, 17, 1, 3, 17, 1]);
  word(65476);
  word(2 + [DC_L, AC_L, DC_C, AC_C].reduce((s, [, v]) => s + 17 + v.length, 0));
  [[0, DC_L], [16, AC_L], [1, DC_C], [17, AC_C]].forEach(([id, [counts, values]]) => {
    byte2(id);
    all(counts);
    all(values);
  });
  word(65498);
  word(12);
  byte2(3);
  all([1, 0, 2, 17, 3, 17, 0, 63, 0]);
  let hold = 0, held = 0;
  const bits = (v, size2) => {
    hold = hold << size2 | v & (1 << size2) - 1;
    held += size2;
    while (held >= 8) {
      const b = hold >>> held - 8 & 255;
      byte2(b);
      if (b === 255) byte2(0);
      held -= 8;
    }
    hold &= (1 << held) - 1;
  };
  const size = (v) => 32 - Math.clz32(v < 0 ? -v : v), data = new Float32Array(64), unit7 = new Int32Array(64);
  const pass = (d, o, s) => {
    const t0 = d[o] + d[o + 7 * s], t7 = d[o] - d[o + 7 * s], t1 = d[o + s] + d[o + 6 * s], t6 = d[o + s] - d[o + 6 * s], t2 = d[o + 2 * s] + d[o + 5 * s], t5 = d[o + 2 * s] - d[o + 5 * s], t3 = d[o + 3 * s] + d[o + 4 * s], t4 = d[o + 3 * s] - d[o + 4 * s];
    const a = t0 + t3, b = t0 - t3, c = t1 + t2, e = t1 - t2, z1 = (e + b) * 0.707106781;
    d[o] = a + c;
    d[o + 4 * s] = a - c;
    d[o + 2 * s] = b + z1;
    d[o + 6 * s] = b - z1;
    const p = t4 + t5, q = t5 + t6, r = t6 + t7, z5 = (p - r) * 0.382683433, z2 = 0.5411961 * p + z5, z4 = 1.306562965 * r + z5, z3 = q * 0.707106781, x = t7 + z3, y = t7 - z3;
    d[o + 5 * s] = y + z2;
    d[o + 3 * s] = y - z2;
    d[o + s] = x + z4;
    d[o + 7 * s] = x - z4;
  };
  const block = (f, dc2, DC, AC) => {
    for (let i = 0; i < 64; i += 8) pass(data, i, 1);
    for (let i = 0; i < 8; i++) pass(data, i, 8);
    for (let i = 0; i < 64; i++) unit7[i] = Math.round(data[ZIG[i]] * f[ZIG[i]]);
    const diff = unit7[0] - dc2, s = size(diff);
    bits(DC.code[s], DC.size[s]);
    if (s) bits(diff < 0 ? diff - 1 : diff, s);
    let last = 63;
    while (last > 0 && !unit7[last]) last--;
    for (let i = 1, zero = 0; i <= last; i++) {
      if (!unit7[i]) {
        zero++;
        continue;
      }
      while (zero > 15) {
        bits(AC.code[240], AC.size[240]);
        zero -= 16;
      }
      const v = unit7[i], k = size(v), sym = zero << 4 | k;
      bits(AC.code[sym], AC.size[sym]);
      bits(v < 0 ? v - 1 : v, k);
      zero = 0;
    }
    if (last < 63) bits(AC.code[0], AC.size[0]);
    return unit7[0];
  };
  const T = [codes(DC_L), codes(AC_L), codes(DC_C), codes(AC_C)], dc = [0, 0, 0], mix3 = [[0.299, 0.587, 0.114, -128], [-0.168735892, -0.331264108, 0.5, 0], [0.5, -0.418687589, -0.081312411, 0]];
  for (let y = 0; y < height; y += 8) for (let x = 0; x < width; x += 8) for (let c = 0; c < 3; c++) {
    const [r, g, b, a] = mix3[c];
    for (let j = 0, i = 0; j < 8; j++) {
      const row = Math.min(height - 1, y + j) * width;
      for (let k = 0; k < 8; k++, i++) {
        const o = (row + Math.min(width - 1, x + k)) * 3;
        data[i] = pixels[o] * r + pixels[o + 1] * g + pixels[o + 2] * b + a;
      }
    }
    dc[c] = block(c ? fC : fL, dc[c], T[c ? 2 : 0], T[c ? 3 : 1]);
  }
  if (held) bits((1 << 8 - held) - 1, 8 - held);
  word(65497);
  return out.slice(0, n);
}

// src/export/model.js
var { min: min35, max: max37, abs: abs30, floor: floor19, ceil: ceil4, round: round15, hypot: hypot33, sqrt: sqrt25, cos: cos31, sin: sin32, PI: PI27 } = Math;
var sat2 = (x) => max37(0, min35(1, x));
var lerp3 = (a, b, t) => a + (b - a) * t;
var turned2 = (q, x, y, z, out) => {
  const [a, b, c, w] = q, X = b * z - c * y + w * x, Y = c * x - a * z + w * y, Z = a * y - b * x + w * z;
  out[0] = x + 2 * (b * Z - c * Y);
  out[1] = y + 2 * (c * X - a * Z);
  out[2] = z + 2 * (a * Y - b * X);
  return out;
};
var modelQualities = { low: { step: 2, rich: 0.5, texture: 2048, grass: 0.2, flowers: 0.55, light: true }, medium: { step: 1.4, rich: 0.5, texture: 2048, grass: 0.45, flowers: 0.85 }, high: { step: 1, rich: 1, texture: 4096, grass: 1, flowers: 1 } };
var lighter = (m) => {
  const leafy = m.art.some((v, i) => i % 4 === 2 && v > 0), many2 = m.index.length / 3;
  return leafy ? fromAfar(m, { cell: 0.085, sprays: 58 }) : many2 > 1500 ? fromAfar(m, { cell: 0.026 }) : many2 > 150 && many2 < 260 ? fromAfar(m, { cell: 0.03 }) : m;
};
function patches(grid3, size, P, spacing, even = false) {
  const { n } = grid3, m = n + 1, ring = grid3.kind === "ring", w = ring ? size : floor19(size / 3), h = ring ? size : size / 2, g = max37(3, round15(size / 340));
  const list = ring ? [{ x: 0, y: 0, nu: grid3.nu, nv: grid3.nv, turn: true, id: (i, j) => i % grid3.nu * grid3.nv + j % grid3.nv }] : [0, 1, 2, 3, 4, 5].map((f) => ({ x: f % 3 * w, y: floor19(f / 3) * h, nu: n, nv: n, turn: false, id: (i, j) => grid3.faceMap[f * m * m + j * m + i] }));
  for (const p of list) {
    const { nu, nv, id } = p, I = nu + 1, J = nv + 1, U = new Float32Array(I * J), V = new Float32Array(I * J);
    Object.assign(p, { w, h, g, U, V, area: 0 });
    for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) {
      U[j * I + i] = i / nu;
      V[j * I + i] = j / nv;
    }
    const long = (a, b) => max37(spacing * 0.3, min35(spacing * 14, hypot33(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]))), across2 = new Float32Array(I * J), along7 = new Float32Array(I * J);
    for (let j = 0; j < J; j++) for (let i = 0; i < I; i++) {
      const o = j * I + i, a = id(i, j);
      if (i < nu) across2[o] = long(a, id(i + 1, j));
      if (j < nv) along7[o] = long(a, id(i, j + 1));
      if (i < nu && j < nv) p.area += across2[o] * along7[o];
    }
    if (even) continue;
    for (const j of [0, nv]) {
      let sum = 0, run = 0;
      for (let i = 0; i < nu; i++) sum += across2[j * I + i];
      for (let i = 0; i < nu; i++) {
        U[j * I + i] = run / sum;
        run += across2[j * I + i];
      }
    }
    for (const i of [0, nu]) {
      let sum = 0, run = 0;
      for (let j = 0; j < nv; j++) sum += along7[j * I + i];
      for (let j = 0; j < nv; j++) {
        V[j * I + i] = run / sum;
        run += along7[j * I + i];
      }
    }
    for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) {
      const o = j * I + i;
      U[o] = lerp3(U[i], U[nv * I + i], j / nv);
      V[o] = lerp3(V[j * I], V[j * I + nu], i / nu);
    }
    const hurry = 2 / (1 + sin32(PI27 / max37(nu, nv)));
    for (let round16 = 0; round16 < 260; round16++) for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) {
      const o = j * I + i, a = 1 / across2[o], b = 1 / across2[o - 1], c = 1 / along7[o], d = 1 / along7[o - I], all = a + b + c + d;
      U[o] += ((U[o + 1] * a + U[o - 1] * b + U[o + I] * c + U[o - I] * d) / all - U[o]) * hurry;
      V[o] += ((V[o + 1] * a + V[o - 1] * b + V[o + I] * c + V[o - I] * d) / all - V[o]) * hurry;
    }
  }
  return list;
}
function edgeOf(t, step) {
  const { near: near3 } = t.grid;
  let low = Float32Array.from(t.height);
  for (let s = 0; s < step; s++) {
    const next = new Float32Array(low);
    for (let i = 0; i < t.count; i++) for (let d = 0; d < 4; d++) {
      const v = low[near3[i * 4 + d]];
      if (v < next[i]) next[i] = v;
    }
    low = next;
  }
  return low.map((h) => {
    const k = sat2(h / 0.12);
    return 0.09 * k * k * (3 - 2 * k);
  });
}
var lines = (n, step) => {
  const all = max37(3, round15(n / step));
  return Array.from({ length: all + 1 }, (_, i) => round15(i / all * n));
};
var uvOf = (p, size, i, j) => {
  const o = j * (p.nu + 1) + i;
  return [(p.x + p.g + p.U[o] * (p.w - 2 * p.g)) / size, (p.y + p.g + p.V[o] * (p.h - 2 * p.g)) / size];
};
function sheet2(list, size, P, N, { step = 1, tangents: tangents2 = false, keep = null, sink = null } = {}) {
  const pile = new Pile({ tangent: tangents2 }), at2 = [];
  for (const p of list) {
    const I = lines(p.nu, step), J = lines(p.nv, step), known = new Int32Array(I.length * J.length).fill(-1);
    const put = (a, b) => {
      const k = b * I.length + a;
      if (known[k] < 0) {
        const q = p.id(I[a], J[b]), o = q * 3;
        const s = sink ? sink[q] : 0;
        known[k] = pile.dot(P[o] - N[o] * s, P[o + 1] - N[o + 1] * s, P[o + 2] - N[o + 2] * s, N[o], N[o + 1], N[o + 2], ...uvOf(p, size, I[a], J[b]));
        at2.push(q);
      }
      return known[k];
    };
    const far3 = (a, b) => (pile.position[a * 3] - pile.position[b * 3]) ** 2 + (pile.position[a * 3 + 1] - pile.position[b * 3 + 1]) ** 2 + (pile.position[a * 3 + 2] - pile.position[b * 3 + 2]) ** 2;
    for (let b = 0; b < J.length - 1; b++) for (let a = 0; a < I.length - 1; a++) {
      if (keep && ![[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].some(([i, j]) => keep(p.id(I[i], J[j])))) continue;
      const c = p.turn ? [put(a, b), put(a, b + 1), put(a + 1, b + 1), put(a + 1, b)] : [put(a, b), put(a + 1, b), put(a + 1, b + 1), put(a, b + 1)];
      if (far3(c[0], c[2]) <= far3(c[1], c[3])) {
        pile.tri(c[0], c[1], c[2]);
        pile.tri(c[0], c[2], c[3]);
      } else {
        pile.tri(c[0], c[1], c[3]);
        pile.tri(c[1], c[2], c[3]);
      }
    }
  }
  const mesh = pile.done();
  mesh.at = at2;
  if (tangents2) {
    const { position: A, normal: M, uv, index, tangent } = mesh, n = A.length / 3, T = new Float32Array(n * 3), B = new Float32Array(n * 3);
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i], b = index[i + 1], c = index[i + 2], u1 = uv[b * 2] - uv[a * 2], v1 = uv[b * 2 + 1] - uv[a * 2 + 1], u2 = uv[c * 2] - uv[a * 2], v2 = uv[c * 2 + 1] - uv[a * 2 + 1], d = u1 * v2 - u2 * v1;
      if (abs30(d) < 1e-6) continue;
      for (let k = 0; k < 3; k++) {
        const e = A[b * 3 + k] - A[a * 3 + k], f = A[c * 3 + k] - A[a * 3 + k], x = (e * v2 - f * v1) / d, y = (f * u1 - e * u2) / d;
        for (const q of [a, b, c]) {
          T[q * 3 + k] += x;
          B[q * 3 + k] += y;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const o = i * 3, nx = M[o], ny = M[o + 1], nz = M[o + 2];
      let x = T[o], y = T[o + 1], z = T[o + 2];
      const d = x * nx + y * ny + z * nz;
      x -= nx * d;
      y -= ny * d;
      z -= nz * d;
      let l = hypot33(x, y, z);
      if (l < 1e-9) {
        x = ny;
        y = nz;
        z = nx;
        const e = x * nx + y * ny + z * nz;
        x -= nx * e;
        y -= ny * e;
        z -= nz * e;
        l = hypot33(x, y, z) || 1;
      }
      x /= l;
      y /= l;
      z /= l;
      const up = (ny * z - nz * y) * B[o] + (nz * x - nx * z) * B[o + 1] + (nx * y - ny * x) * B[o + 2];
      tangent[i * 4] = x;
      tangent[i * 4 + 1] = y;
      tangent[i * 4 + 2] = z;
      tangent[i * 4 + 3] = up <= 0 ? 1 : -1;
    }
  }
  return mesh;
}
function eachDot(mesh, size, visit) {
  const { uv, index } = mesh, done = new Uint8Array(size * size), k = size / 65535;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2], ax = uv[a * 2] * k - 0.5, ay = uv[a * 2 + 1] * k - 0.5, bx = uv[b * 2] * k - 0.5, by = uv[b * 2 + 1] * k - 0.5, cx = uv[c * 2] * k - 0.5, cy = uv[c * 2 + 1] * k - 0.5, all = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (abs30(all) < 1e-9) continue;
    const x1 = min35(size - 1, ceil4(max37(ax, bx, cx))), y1 = min35(size - 1, ceil4(max37(ay, by, cy)));
    for (let y = max37(0, floor19(min35(ay, by, cy))); y <= y1; y++) for (let x = max37(0, floor19(min35(ax, bx, cx))); x <= x1; x++) {
      const o = y * size + x;
      if (done[o]) continue;
      const wa = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / all, wb = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / all, wc = 1 - wa - wb;
      if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
      done[o] = 1;
      visit(o, a, b, c, wa, wb, wc);
    }
  }
  return done;
}
function bleed(done, size, pictures, reach2) {
  let edge = [];
  for (let o = 0; o < done.length; o++) if (!done[o]) edge.push(o);
  for (let r = 0; r < reach2 && edge.length; r++) {
    const next = [], now = [];
    for (const o of edge) {
      const x = o % size, from = x > 0 && done[o - 1] ? o - 1 : x < size - 1 && done[o + 1] ? o + 1 : o >= size && done[o - size] ? o - size : o + size < done.length && done[o + size] ? o + size : -1;
      if (from < 0) {
        next.push(o);
        continue;
      }
      now.push(o);
      for (const [px, n] of pictures) if (px) for (let k = 0; k < n; k++) px[o * n + k] = px[from * n + k];
    }
    for (const o of now) done[o] = 1;
    edge = next;
  }
}
function paintLand(world2, list, mesh, size, bumps) {
  const t = world2.terrain, { pos: P, nor: N, up: U, height: H, coast: C, info: Q } = t, { at: at2, tangent: T } = mesh, dot2 = sqrt25(list.reduce((n4, p) => n4 + p.area, 0) / list.reduce((n4, p) => n4 + (p.w - 2 * p.g) * (p.h - 2 * p.g), 0)), painter = new LandPainter(world2.recipe, dot2 * 0.8, t.shape), still = t.film, color = new Uint8Array(size * size * 3), normal = bumps ? new Uint8Array(size * size * 3).fill(128) : null, feel = new Uint8Array(size * size * 3), { color: k, tilt } = painter;
  const done = eachDot(mesh, size, (o, i, j, l, wi, wj, wl) => {
    const a = at2[i], b = at2[j], c = at2[l], mix3 = (A, n4, q) => A[a * n4 + q] * wi + A[b * n4 + q] * wj + A[c * n4 + q] * wl;
    let nx = mix3(N, 3, 0), ny = mix3(N, 3, 1), nz = mix3(N, 3, 2), ux = mix3(U, 3, 0), uy = mix3(U, 3, 1), uz = mix3(U, 3, 2);
    const e = hypot33(nx, ny, nz) || 1, m = hypot33(ux, uy, uz) || 1, ao = mix3(Q, 4, 0) / 255;
    nx /= e;
    ny /= e;
    nz /= e;
    ux /= m;
    uy /= m;
    uz /= m;
    painter.paint(mix3(P, 3, 0), mix3(P, 3, 1), mix3(P, 3, 2), nx, ny, nz, ux, uy, uz, mix3(H, 1, 0), mix3(C, 1, 0), ao, mix3(Q, 4, 1) / 255, mix3(Q, 4, 2) / 255, mix3(Q, 4, 3) / 255, still ? mix3(still, 1, 0) / 255 : 0);
    const shade = 0.74 + 0.26 * ao;
    color[o * 3] = srgb(k[0] * shade);
    color[o * 3 + 1] = srgb(k[1] * shade);
    color[o * 3 + 2] = srgb(k[2] * shade);
    feel[o * 3] = round15(255 * sat2(ao));
    feel[o * 3 + 1] = round15(255 * painter.rough);
    if (!normal) return;
    let tx = T[i * 4] * wi + T[j * 4] * wj + T[l * 4] * wl, ty = T[i * 4 + 1] * wi + T[j * 4 + 1] * wj + T[l * 4 + 1] * wl, tz = T[i * 4 + 2] * wi + T[j * 4 + 2] * wj + T[l * 4 + 2] * wl;
    const h = hypot33(tx, ty, tz) || 1, sign5 = T[i * 4 + 3];
    tx /= h;
    ty /= h;
    tz /= h;
    const bx = (ny * tz - nz * ty) * sign5, by = (nz * tx - nx * tz) * sign5, bz = (nx * ty - ny * tx) * sign5, lean = tilt[0] * nx + tilt[1] * ny + tilt[2] * nz, X = nx + tilt[0] - nx * lean * 0.6, Y = ny + tilt[1] - ny * lean * 0.6, Z = nz + tilt[2] - nz * lean * 0.6, len = hypot33(X, Y, Z) || 1;
    normal[o * 3] = round15(127.5 + 127.5 * ((X * tx + Y * ty + Z * tz) / len));
    normal[o * 3 + 1] = round15(127.5 + 127.5 * ((X * bx + Y * by + Z * bz) / len));
    normal[o * 3 + 2] = round15(127.5 + 127.5 * ((X * nx + Y * ny + Z * nz) / len));
  });
  bleed(done, size, [[color, 3], [normal, 3], [feel, 3]], 16);
  const n = size / 2, small2 = new Uint8Array(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 2; c++) {
    const o = (y * 2 * size + x * 2) * 3 + c;
    small2[(y * n + x) * 3 + c] = feel[o] + feel[o + 3] + feel[o + size * 3] + feel[o + size * 3 + 3] >> 2;
  }
  return { color, normal, feel: small2, painter };
}
function paintSea(world2, list, mesh, size) {
  const t = world2.terrain, { base: P, up: U, height: H, coast: C } = t, { at: at2 } = mesh, dot2 = sqrt25(list.reduce((n, p) => n + p.area, 0) / list.reduce((n, p) => n + (p.w - 2 * p.g) * (p.h - 2 * p.g), 0)), painter = new SeaPainter(world2.recipe, dot2), color = new Uint8Array(size * size * 4), glow = ["lava", "glow", "ink", "honey"].includes(world2.recipe.water.kind) ? new Uint8Array(size * size * 3) : null, foam = painter.c.foam.map(srgb);
  for (let o = 0; o < size * size; o++) {
    color[o * 4] = foam[0];
    color[o * 4 + 1] = foam[1];
    color[o * 4 + 2] = foam[2];
  }
  const done = eachDot(mesh, size, (o, i, j, l, wi, wj, wl) => {
    const a = at2[i], b = at2[j], c = at2[l], mix3 = (A, n, q) => A[a * n + q] * wi + A[b * n + q] * wj + A[c * n + q] * wl, h = mix3(H, 1, 0);
    if (h > 0.4) return;
    painter.paint(mix3(P, 3, 0), mix3(P, 3, 1), mix3(P, 3, 2), mix3(U, 3, 0), mix3(U, 3, 1), mix3(U, 3, 2), h, mix3(C, 1, 0));
    for (let k = 0; k < 3; k++) {
      color[o * 4 + k] = srgb(painter.color[k]);
      if (glow) glow[o * 3 + k] = srgb(painter.glow[k]);
    }
    color[o * 4 + 3] = round15(255 * sat2(painter.alpha));
  });
  bleed(done, size, [[color, 4], [glow, 3]], 8);
  return { color, glow };
}
var PAINTED = { trunk: ["bark", false, 1.05], trunkLight: ["bark", false, 1.05], wood: ["bark", true, 1.9], woodLight: ["bark", true, 1.9], rock: ["stone", false, 0.62], rockLight: ["stone", false, 0.62], rockDeep: ["stone", false, 0.62], stone: ["stone", false, 0.62], stoneLight: ["stone", false, 0.62] };
var paintedAt = new Map(Object.entries(PAINTED).map(([k, v]) => [slotOf[k], v]));
var GRASS = slotOf.grass;
var GLOW = slotOf.glow;
var Atlas = class {
  constructor(colors, tile) {
    this.colors = colors;
    this.tile = tile;
    this.solid = /* @__PURE__ */ new Map();
    this.leaves = /* @__PURE__ */ new Map();
    this.strips = /* @__PURE__ */ new Map();
  }
  surface(a, b) {
    const k = a * 100 + b;
    if (!this.solid.has(k)) this.solid.set(k, { a, b, n: this.solid.size });
    return this.solid.get(k);
  }
  leaf(layer, a, b) {
    const k = (layer * 100 + a) * 100 + b;
    if (!this.leaves.has(k)) this.leaves.set(k, { layer, a, b, n: this.leaves.size });
    return this.leaves.get(k);
  }
  strip(a, b) {
    const k = a * 100 + b;
    if (!this.strips.has(k)) this.strips.set(k, { a, b, n: this.strips.size });
    return this.strips.get(k);
  }
  settle() {
    const { tile } = this, across2 = this.solid.size > 12 ? 8 : 4, rowsOf = tile / 8, blocks = ceil4(this.strips.size / (rowsOf * 2)) || 1, all = this.solid.size + blocks, size = (n, w) => {
      let h = tile;
      while (h * w < n * tile * tile) h *= 2;
      return h;
    };
    this.width = across2 * tile;
    this.height = size(all, this.width);
    const spot = (n) => [n % across2 * tile, floor19(n / across2) * tile];
    for (const s of this.solid.values()) [s.x, s.y] = spot(s.n);
    for (const s of this.strips.values()) {
      const [x, y] = spot(this.solid.size + floor19(s.n / (rowsOf * 2))), k = s.n % (rowsOf * 2);
      s.x = x + k % 2 * (tile / 2);
      s.y = y + floor19(k / 2) * 8;
    }
    const wide2 = this.leaves.size > 8 ? 4 : 2;
    this.leafWidth = wide2 * tile;
    this.leafHeight = size(this.leaves.size, this.leafWidth);
    for (const s of this.leaves.values()) {
      s.x = s.n % wide2 * tile;
      s.y = floor19(s.n / wide2) * tile;
    }
  }
  solidPicture() {
    const { tile, width, height, colors } = this, out = new Uint8Array(width * height * 3).fill(128), w = tile / 2;
    for (const s of this.solid.values()) {
      const t = s.a < 0 ? furTile(tile) : surfaceTile(paintedAt.get(s.a), colors[s.a], colors[s.b], tile);
      for (let y = 0; y < tile; y++) out.set(t.subarray(y * tile * 3, (y + 1) * tile * 3), ((s.y + y) * width + s.x) * 3);
    }
    for (const s of this.strips.values()) for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) {
      const t = sat2((x - 4) / (w - 9)), o = ((s.y + y) * width + s.x + x) * 3;
      for (let k = 0; k < 3; k++) out[o + k] = srgb(lerp3(colors[s.a][k], colors[s.b][k], t));
    }
    return out;
  }
  leafPicture() {
    const { tile, leafWidth: w, leafHeight: h, colors } = this, out = new Uint8Array(w * h * 4);
    for (const s of this.leaves.values()) {
      const t = leafTile(s.layer, colors[s.a], colors[s.b], tile);
      for (let y = 0; y < tile; y++) out.set(t.subarray(y * tile * 4, (y + 1) * tile * 4), ((s.y + y) * w + s.x) * 4);
    }
    return out;
  }
};
function outward(P, N, I) {
  const out = Uint32Array.from(I);
  for (let t = 0; t < out.length; t += 3) {
    const [i, j, k] = [out[t] * 3, out[t + 1] * 3, out[t + 2] * 3], ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2];
    if ((uy * vz - uz * vy) * (N[i] + N[j] + N[k]) + (uz * vx - ux * vz) * (N[i + 1] + N[j + 1] + N[k + 1]) + (ux * vy - uy * vx) * (N[i + 2] + N[j + 2] + N[k + 2]) < 0) {
      out[t + 1] = k / 3;
      out[t + 2] = j / 3;
    }
  }
  return out;
}
function prepare(model, atlas, { thin }) {
  const { position: P, normal: N, tone: T, art: A, life: Q, index: I } = model, sets = { solid: [], petals: [], leaves: [], grass: [], lights: [] }, known = /* @__PURE__ */ new Map();
  const corner = (set, key, i, more) => {
    const k = `${set} ${i} ${key}`;
    let id = known.get(k);
    if (id === void 0) {
      id = sets[set].length;
      known.set(k, id);
      sets[set].push({ i, ...more });
    }
    return id;
  }, faces = { solid: [], petals: [], leaves: [], grass: [], lights: [] };
  const fit = (list, room2 = 1) => {
    for (const k of [0, 1]) {
      let low = min35(...list.map((u) => u[k])), high = max37(...list.map((u) => u[k]));
      if (high - low > room2) for (const u of list) u[k] = low + (u[k] - low) / (high - low) * room2;
      let by = floor19(low);
      if (min35(high, low + room2) - by > 1) by = low - 4e-3;
      for (const u of list) u[k] -= by;
    }
    return list;
  };
  const wound = (c) => {
    const [i, j, k] = c.map((v) => v * 3), ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2];
    return (uy * vz - uz * vy) * (N[i] + N[j] + N[k]) + (uz * vx - ux * vz) * (N[i + 1] + N[j + 1] + N[k + 1]) + (ux * vy - uy * vx) * (N[i + 2] + N[j + 2] + N[k + 2]) < 0 ? [c[0], c[2], c[1]] : c;
  };
  for (let f = 0; f < I.length; f += 3) {
    const c = wound([I[f], I[f + 1], I[f + 2]]), a = T[c[0] * 4], b = T[c[0] * 4 + 1], layer = A[c[0] * 4 + 2];
    if (layer > 0) {
      const s = atlas.leaf(layer - 1, a, b), uv = fit(c.map((i) => [A[i * 4] / 1e3, A[i * 4 + 1] / 1e3])), ids2 = c.map((i, k) => corner("leaves", `${s.n} ${uv[k][1].toFixed(3)}`, i, { s, u: uv[k][0], v: uv[k][1] }));
      faces.leaves.push(ids2[0], ids2[1], ids2[2]);
      if (thin) faces.leaves.push(ids2[0], ids2[2], ids2[1]);
    } else if (a === GRASS) {
      const ids2 = c.map((i) => corner("grass", "", i, {}));
      faces.grass.push(...ids2, ids2[0], ids2[2], ids2[1]);
    } else if (a === GLOW) faces.lights.push(...c.map((i) => corner("lights", "", i, {})));
    else if (atlas.tile > 64 && (A[c[0] * 4 + 3] > 1 || paintedAt.has(a) && !A[c[0] * 4 + 3])) {
      const fur = A[c[0] * 4 + 3] > 1, scale = fur ? A[c[0] * 4 + 3] > 2 ? 4.4 : 2.9 : paintedAt.get(a)[2], s = fur ? atlas.surface(-1, -1) : atlas.surface(a, b), p = c.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), u = [0, 1, 2].map((k) => p[1][k] - p[0][k]), v = [0, 1, 2].map((k) => p[2][k] - p[0][k]), n = [abs30(u[1] * v[2] - u[2] * v[1]), abs30(u[2] * v[0] - u[0] * v[2]), abs30(u[0] * v[1] - u[1] * v[0])], side = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2;
      const uv = fit(p.map((q) => (side === 0 ? [q[2], q[1]] : side === 1 ? [q[0], q[2]] : [q[0], q[1]]).map((w) => w * scale)), 0.99);
      faces.solid.push(...c.map((i, k) => corner("solid", `${s.n} ${uv[k][0].toFixed(3)} ${uv[k][1].toFixed(3)}`, i, { s, u: uv[k][0], v: uv[k][1], painted: !fur, fur })));
    } else {
      const s = atlas.strip(a, b), thinly = c.every((i) => Q?.[i * 4 + 1] > 90), set = thinly ? "petals" : "solid", ids2 = c.map((i) => corner(set, "", i, { s }));
      faces[set].push(...ids2);
      if (thinly) faces.petals.push(ids2[0], ids2[2], ids2[1]);
    }
  }
  const out = {};
  for (const [name, list] of Object.entries(sets)) if (list.length) {
    const n = list.length, o = out[name] = { n, p: new Float32Array(n * 3), q: new Float32Array(n * 3), s: list.map((c) => c.s), u: new Float32Array(n), v: new Float32Array(n), c: new Float32Array(n * 3), open: new Float32Array(n), low: new Float32Array(n), index: Uint32Array.from(faces[name]) };
    list.forEach((c, k) => {
      const i = c.i, t = T[i * 4 + 2] / 255;
      for (let e = 0; e < 3; e++) {
        o.p[k * 3 + e] = P[i * 3 + e];
        o.q[k * 3 + e] = N[i * 3 + e];
        o.c[k * 3 + e] = 1;
      }
      o.open[k] = T[i * 4 + 3] / 255;
      o.low[k] = 1 - sat2(P[i * 3 + 1] * 1.6);
      o.u[k] = c.u ?? t;
      o.v[k] = c.v ?? 0;
      if (c.fur) {
        const from = atlas.colors[T[i * 4]], toward = atlas.colors[T[i * 4 + 1]];
        for (let e = 0; e < 3; e++) o.c[k * 3 + e] = min35(1, lerp3(from[e], toward[e], t) / FUR);
      } else if (name === "leaves" || c.painted) {
        const from = atlas.colors[c.s.a], toward = atlas.colors[c.s.b], full = name === "leaves" ? 0.576 : 0.6, now = name === "leaves" ? sat2(t * 0.72) : min35(full, t);
        for (let e = 0; e < 3; e++) o.c[k * 3 + e] = min35(1, lerp3(from[e], toward[e], now) / max37(1e-3, lerp3(from[e], toward[e], full)));
      } else if (name === "grass") {
        const m = 0.66 + 0.34 * t;
        o.c.fill(m, k * 3, k * 3 + 3);
      }
    });
  }
  return out;
}
function stamp(prep, piles, atlas, d, o, uvAt) {
  const q = [d[o + 4], d[o + 5], d[o + 6], d[o + 7]], size = d[o + 3], tint = 0.86 + 0.14 * d[o + 8], sky = d[o + 11] - floor19(d[o + 11]), a = [0, 0, 0], b = [0, 0, 0], foot = uvAt ? uvAt(d[o], d[o + 1], d[o + 2]) : null;
  for (const [name, m] of Object.entries(prep)) {
    const pile = piles[name], first = pile.n;
    for (let i = 0; i < m.n; i++) {
      turned2(q, m.p[i * 3] * size, m.p[i * 3 + 1] * size, m.p[i * 3 + 2] * size, a);
      turned2(q, m.q[i * 3], m.q[i * 3 + 1], m.q[i * 3 + 2], b);
      const open = m.open[i] * lerp3(1, sky, m.low[i]), k = name === "lights" ? 255 : 255 * tint * (0.6 + 0.4 * open), s = m.s[i];
      let u = 0, v = 0;
      if (name === "grass") [u, v] = foot;
      else if (name === "leaves") {
        u = (s.x + 1 + m.u[i] * (atlas.tile - 2)) / atlas.leafWidth;
        v = (s.y + 1 + m.v[i] * (atlas.tile - 2)) / atlas.leafHeight;
      } else if (s && atlas.solid.get(s.a * 100 + s.b) === s) {
        u = (s.x + 1 + m.u[i] * (atlas.tile - 2)) / atlas.width;
        v = (s.y + 1 + m.v[i] * (atlas.tile - 2)) / atlas.height;
      } else if (s) {
        u = (s.x + 4.5 + m.u[i] * (atlas.tile / 2 - 9)) / atlas.width;
        v = (s.y + 4) / atlas.height;
      }
      pile.dot(d[o] + a[0], d[o + 1] + a[1], d[o + 2] + a[2], b[0], b[1], b[2], u, v, k * m.c[i * 3], k * m.c[i * 3 + 1], k * m.c[i * 3 + 2]);
    }
    for (let i = 0; i < m.index.length; i++) {
      if (i % 3 === 0) pile.tri(first + m.index[i], first + m.index[i + 1], first + m.index[i + 2]);
    }
  }
}
var BOW = [[0.86, 0.2, 0.22], [0.93, 0.46, 0.17], [0.94, 0.8, 0.26], [0.27, 0.7, 0.4], [0.18, 0.52, 0.86], [0.42, 0.34, 0.8]];
function band(at2, x, y, inner, outer, from, to2, n) {
  const pile = new Pile(), nn = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  for (let i = 0; i <= n; i++) {
    const a = from + (to2 - from) * i / n;
    for (const [r, u] of [[inner, 4e-3], [outer, 0.996]]) pile.dot(...[0, 1, 2].map((k) => at2[k] + (x[k] * cos31(a) + y[k] * sin32(a)) * r), ...nn, u, i / n);
    if (i) {
      const o = i * 2;
      pile.tri(o - 2, o - 1, o + 1);
      pile.tri(o - 2, o + 1, o);
    }
  }
  return pile.done();
}
async function planetModels(recipe, { quality = "medium", parts: parts2 = ["near", "far", "collision"], tell = () => {
} } = {}) {
  const own = typeof quality === "string" ? modelQualities[quality] || modelQualities.medium : { ...modelQualities.medium, ...quality }, full = completeRecipe(recipe), world2 = new World().grow(full), out = {}, about = {};
  await tell(0.1, "The land is grown");
  if (parts2.includes("near")) {
    [out.near, about.near] = await build(world2, own, false, tell);
  }
  if (parts2.includes("far")) {
    [out.far, about.far] = await build(world2, { ...own, texture: max37(512, own.texture / 4) }, true, () => {
    });
  }
  await tell(0.95, "Collision");
  if (parts2.includes("collision")) {
    const g = new Gltf({ format: "small-gravity/1", name: full.name }), c = colliderOf(world2), top = g.node({ name: "collision" });
    for (const p of c.parts) {
      const ids2 = /* @__PURE__ */ new Map(), position = [], index = c.index.subarray(p.start, p.start + p.count).map((i) => {
        if (!ids2.has(i)) {
          ids2.set(i, ids2.size);
          position.push(c.position[i * 3], c.position[i * 3 + 1], c.position[i * 3 + 2]);
        }
        return ids2.get(i);
      });
      g.node({ name: `${p.name}-colonly`, mesh: g.mesh(`${p.name}-colonly`, [g.piece({ position: Float32Array.from(position), index: Uint32Array.from(index) })]) }, top);
    }
    out.collision = g.glb();
    about.collision = { triangles: c.index.length / 3, bytes: out.collision.length };
  }
  return { ...out, about };
}
async function build(world2, own, far3, tell) {
  const { terrain: t, recipe } = world2, colors = colorsOf(recipe), size = own.texture, step = far3 ? 5.6 : own.step, list = patches(t.grid, size, t.pos, t.spacing), dry = recipe.water.kind === "none", kind = recipe.water.kind;
  const g = new Gltf({ format: "small-gravity/1", name: recipe.name, unit: "meter", radius: t.shape.size, recipe: shortRecipe(recipe) }), top = g.node({ name: recipe.name }), count = { triangles: 0, vertices: 0 };
  const show = (name, pieces2, parent = top, more = {}) => {
    const use = pieces2.filter(([p]) => p.index.length);
    if (!use.length) return null;
    for (const [p] of use) {
      count.triangles += p.index.length / 3;
      count.vertices += p.position.length / 3;
    }
    return g.node({ name, mesh: g.mesh(name, use.map(([p, m]) => g.piece(p, m))), ...more }, parent);
  };
  const fine = sheet2(list, size, t.pos, t.nor, { step: far3 ? 2 : step, tangents: !far3 }), paint = paintLand(world2, list, fine, size, !far3);
  await tell(0.45, "The ground is painted");
  const landMap = g.texture(jpeg(paint.color, size, size, far3 ? 84 : 90), "land color"), feel = g.texture(jpeg(paint.feel, size / 2, size / 2, 86), "land shade and roughness");
  const land = { name: "land", pbrMetallicRoughness: { baseColorTexture: { index: landMap }, metallicRoughnessTexture: { index: feel }, metallicFactor: 0, roughnessFactor: 1 }, occlusionTexture: { index: feel, strength: 0.9 } };
  if (paint.normal) land.normalTexture = { index: g.texture(jpeg(paint.normal, size, size, 86), "land bumps"), scale: 1 };
  show("land", [[far3 ? sheet2(list, size, t.pos, t.nor, { step }) : fine, g.material(land)]]);
  await tell(0.6, "The sea");
  if (!dry) {
    const n = size / 2, charts = patches(t.grid, n, t.base, t.spacing, true), wet = (i) => t.height[i] < 0.1, sea = paintSea(world2, charts, sheet2(charts, n, t.base, t.up, { keep: wet }), n), rough = far3 ? step : max37(2, step), sink = edgeOf(t, ceil4(rough));
    const solid = ["lava", "silver"].includes(kind), map2 = g.texture(await png(sea.color, n, n), "sea color"), m = { name: "sea", alphaMode: solid ? "MASK" : "BLEND", pbrMetallicRoughness: { baseColorTexture: { index: map2 }, metallicFactor: kind === "silver" ? 0.9 : 0, roughnessFactor: { lava: 0.9, mist: 1, silver: 0.18, milk: 0.25, ice: 0.32 }[kind] ?? 0.12 } };
    if (solid) m.alphaCutoff = 0.5;
    if (sea.glow) {
      m.emissiveTexture = { index: g.texture(jpeg(sea.glow, n, n, 86), "sea glow") };
      m.emissiveFactor = [1, 1, 1];
    }
    show("sea", [[sheet2(charts, n, t.base, t.up, { step: rough, keep: (i) => sink[i] < 0.02, sink }), g.material(m)]]);
    if (!far3 && world2.water.index.length) {
      const w = world2.water, W = 64, L = 256, px = new Uint8Array(W * L * 4), c = Object.fromEntries(["shallow", "deep", "foam"].map((k) => [k, colors[slotOf[k]]])), uv = new Float32Array(w.flow.length / 4 * 2);
      for (let i = 0; i < uv.length / 2; i++) {
        uv[i * 2] = w.flow[i * 4 + 1] * 0.5 + 0.5;
        uv[i * 2 + 1] = w.flow[i * 4] * 0.2;
      }
      for (let y = 0; y < L; y++) for (let x = 0; x < W; x++) {
        const a = abs30((x + 0.5) / W * 2 - 1), v = y / L * PI27 * 2, r2 = 0.5 + 0.22 * sin32(v * 2 + x * 0.21) * cos31(x * 0.33 + v) + 0.28 * sin32(v * 5 + x * 0.5) * sin32(x * 0.17 + 1), foam = sat2((r2 + max37(0, a - 0.6) * 1.2 - 0.72) / 0.1), o = (y * W + x) * 4;
        for (let k = 0; k < 3; k++) px[o + k] = srgb(lerp3(lerp3(c.shallow[k], c.deep[k], 0.35 * r2), c.foam[k], foam * 0.85));
        px[o + 3] = round15(255 * sat2((1 - a) / 0.16) * lerp3(0.72, 1, foam));
      }
      const s = { name: "streams", doubleSided: true, alphaMode: "BLEND", pbrMetallicRoughness: { baseColorTexture: { index: g.texture(await png(px, W, L), "streams", true) }, metallicFactor: 0, roughnessFactor: 0.2 } };
      if (kind === "lava") {
        s.emissiveTexture = s.pbrMetallicRoughness.baseColorTexture;
        s.emissiveFactor = [1, 1, 1];
      }
      show("streams", [[{ position: w.position, normal: w.normal, uv, index: outward(w.position, w.normal, w.index) }, g.material(s)]]);
    }
  }
  await tell(0.7, "Trees and houses");
  const atlas = new Atlas(colors, far3 ? 64 : own.texture > 2048 ? 256 : 128), models = /* @__PURE__ */ new Map(), small2 = { test: (name) => isSmall(name) || /^(lamp|sign) /.test(name) }, fill = (name) => {
    if (!models.has(name)) {
      const m = modelOf(name, own.rich);
      models.set(name, prepare(far3 ? fromAfar(m, { cell: max37(0.15, m.radius * 0.135), sprays: 36 }) : own.light && !isSmall(name) ? lighter(m) : m, atlas, { thin: true }));
    }
    return models.get(name);
  };
  const wanted = Object.entries(world2.things).filter(([name]) => !far3 || !small2.test(name));
  for (const [name] of wanted) fill(name);
  for (const s of world2.spinners) fill(s.model);
  if (world2.plan.wonder?.rails && !far3) {
    fill("railcar 0");
    fill("railcar 1");
  }
  atlas.settle();
  const piles = () => Object.fromEntries(["solid", "petals", "leaves", "grass", "lights"].map((k) => [k, new Pile({ color: true })])), all = piles();
  const where = /* @__PURE__ */ new Map();
  for (const p of list) for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) {
    const id = p.id(i, j);
    if (!where.has(id)) where.set(id, uvOf(p, size, i, j));
  }
  const uvAt = (x, y, z) => where.get(t.nearest(x, y, z)) || [0, 0];
  for (const [name, { data }] of wanted) {
    const prep = fill(name), share = name.startsWith("tuft") ? own.grass : isSmall(name) ? own.flowers ?? 1 : 1, n = data.length / 12;
    for (let i = 0; i < n; i++) {
      if (i * 0.618034 % 1 > share) continue;
      stamp(prep, all, atlas, data, i * 12, prep.grass ? uvAt : null);
    }
  }
  const map = g.texture(jpeg(atlas.solidPicture(), atlas.width, atlas.height, 90), "things color"), mats = { solid: g.material({ name: "things", doubleSided: true, pbrMetallicRoughness: { baseColorTexture: { index: map }, metallicFactor: 0, roughnessFactor: 0.88 } }) };
  if (all.petals.n || world2.spinners.length) mats.petals = g.material({ name: "petals", pbrMetallicRoughness: { baseColorTexture: { index: map }, metallicFactor: 0, roughnessFactor: 0.9 } });
  if (all.leaves.n || world2.spinners.length) mats.leaves = atlas.leaves.size ? g.material({ name: "leaves", alphaMode: "MASK", alphaCutoff: 0.5, pbrMetallicRoughness: { baseColorTexture: { index: g.texture(await png(atlas.leafPicture(), atlas.leafWidth, atlas.leafHeight), "leaves") }, metallicFactor: 0, roughnessFactor: 0.9 } }) : mats.solid;
  if (all.grass.n) mats.grass = g.material({ name: "grass", pbrMetallicRoughness: { baseColorTexture: { index: landMap }, metallicFactor: 0, roughnessFactor: 0.95 } });
  const glow = colors[GLOW];
  mats.lights = g.material({ name: "lights", emissiveFactor: glow.map((v) => min35(1, v)), pbrMetallicRoughness: { baseColorFactor: [...glow.map((v) => min35(1, v * 0.5)), 1], metallicFactor: 0, roughnessFactor: 0.4 } });
  const pieces = (set) => Object.entries(set).filter(([, p]) => p.m).map(([k, p]) => {
    const d = p.done();
    if (k === "lights") {
      delete d.uv;
      delete d.color;
    }
    return [d, mats[k]];
  });
  for (const [k, name] of [["solid", "things"], ["petals", "petals"], ["leaves", "leaves"], ["grass", "grass"], ["lights", "lights"]]) show(name, pieces({ [k]: all[k] }));
  const turners = /* @__PURE__ */ new Map(), meshFor = (model) => {
    if (!turners.has(model)) {
      const p = piles(), d = Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0.5, 0.5, 0, 0.9);
      stamp(fill(model), p, atlas, d, 0, null);
      const made2 = pieces(p);
      turners.set(model, made2.length ? g.mesh(model.replace(" ", "-"), made2.map(([q, m]) => {
        count.triangles += q.index.length / 3;
        count.vertices += q.position.length / 3;
        return g.piece(q, m);
      })) : null);
    }
    return turners.get(model);
  };
  world2.spinners.forEach((s, i) => {
    const mesh = meshFor(s.model);
    if (mesh === null) return;
    const size2 = s.scale || 1, holder = g.node({ name: `turning-${i}`, translation: s.position, rotation: s.turn, ...size2 === 1 ? {} : { scale: [size2, size2, size2] } }, top), node = g.node({ name: `turning-${i}-spin`, mesh, rotation: [0, 0, 0, 1] }, holder);
    if (far3) return;
    if (s.swing) g.sway(node, s.axis, s.from, s.swing, s.speed);
    else g.spin(node, s.axis, s.speed);
  });
  const rails = world2.plan.wonder?.rails;
  if (rails && !far3) for (const car of trainOf(rails)) {
    const S = rails.scale, rounds = max37(1, Math.round(LOOP * car.speed / rails.long)), place = (u) => {
      const o = car.at(u * rounds * rails.long);
      return { translation: o.p, rotation: heading(o.go, o.up) };
    }, first = place(0);
    g.ride(g.node({ name: car.name, mesh: meshFor(car.model), ...first, scale: [S, S, S] }, top), rounds * rails.bays.length * 2, place);
  }
  const flat2 = async (name, px, w) => {
    g.use("KHR_materials_unlit");
    return g.material({ name, doubleSided: true, alphaMode: "BLEND", extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { baseColorTexture: { index: g.texture(await png(px, w, 4), name) }, metallicFactor: 0, roughnessFactor: 1 } });
  }, colored = (w, at2) => {
    const px = new Uint8Array(w * 4 * 4);
    for (let x = 0; x < w; x++) {
      const [c, a] = at2((x + 0.5) / w, x);
      for (let y = 0; y < 4; y++) {
        const o = (y * w + x) * 4;
        for (let k = 0; k < 3; k++) px[o + k] = srgb(c[k]);
        px[o + 3] = round15(255 * sat2(a));
      }
    }
    return px;
  };
  const bow = (u) => {
    const x = sat2(u) * 6, k = floor19(x + 0.5), f = sat2((x - k + 0.1) / 0.2);
    return [0, 1, 2].map((i) => lerp3(BOW[max37(k - 1, 0)][i], BOW[min35(k, 5)][i], f));
  }, soft3 = (a, b2, x) => {
    const u = sat2((x - a) / (b2 - a));
    return u * u * (3 - 2 * u);
  };
  const r = world2.sky.ring;
  if (r) {
    const l = hypot33(...r.axis), A = r.axis.map((v) => v / l), e = abs30(A[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let X = [A[1] * e[2] - A[2] * e[1], A[2] * e[0] - A[0] * e[2], A[0] * e[1] - A[1] * e[0]];
    const m = hypot33(...X);
    X = X.map((v) => v / m);
    const Z = [A[1] * X[2] - A[2] * X[1], A[2] * X[0] - A[0] * X[2], A[0] * X[1] - A[1] * X[0]], one = colors[slotOf.ring], two = colors[slotOf.ringAlt], water = ["shallow", "deep", "foam"].map((k) => colors[slotOf[k]]);
    const px = colored(512, (u) => {
      const edge = soft3(0, 0.05, u) * soft3(1, 0.88, u);
      if (r.kind === "rainbow") return [bow(1 - u), edge * 0.62];
      if (r.kind === "water") {
        const k2 = soft3(0.1, 0.14, u) * soft3(0.9, 0.86, u), hem = max37(soft3(0.24, 0.13, u), soft3(0.76, 0.87, u));
        return [[0, 1, 2].map((i) => lerp3(lerp3(water[1][i], water[0][i], 0.5 + 0.4 * sin32(u * 21)), water[2][i], hem)), k2 * 0.85];
      }
      const x = u * 15 + 1.4 * sin32(u * 7 + 1), k = floor19(x), [a, b2] = hash(k, 1, 2, [0, 0, 0]), wide2 = 0.12 + 0.3 * b2, line3 = soft3(wide2 + 0.06, wide2 - 0.06, abs30(x - k - 0.5));
      return [[0, 1, 2].map((i) => lerp3(lerp3(two[i], one[i], b2), 1, 0.22 * a)), edge * (0.09 + line3 * (0.14 + 0.86 * a * a)) * { dust: 1, ice: 0.8, stones: 0.7, stars: 0.6, petals: 0.5 }[r.kind]];
    });
    show("ring", [[band([0, 0, 0], X, Z, r.inner, r.outer, 0, PI27 * 2, far3 ? 48 : 128), await flat2("ring", px, 512)]]);
  }
  const b = world2.sky.bow;
  if (b) show("rainbow", [[band(b.at, b.side, b.up, b.radius * 0.905, b.radius * 1.095, 0.02, PI27 - 0.02, far3 ? 24 : 72), await flat2("rainbow", colored(256, (u) => [bow(1 - u), soft3(0, 0.05, u) * soft3(1, 0.93, u) * 0.6]), 256)]]);
  if (!far3) {
    const holder = g.node({ name: "spots" }, top), seen = /* @__PURE__ */ new Set();
    for (const s of world2.spots) {
      let name = `spot-${s.name.replace(/\s+/g, "-")}`;
      for (let k = 2; seen.has(name); k++) name = `spot-${s.name.replace(/\s+/g, "-")}-${k}`;
      seen.add(name);
      const u = s.up;
      g.node({ name, translation: s.front || s.position, rotation: standing(...u, s.forward ? facing(u, s.forward) : 0), extras: { kind: s.kind, ...s.front ? { middle: s.position.map((v) => round15(v * 1e3) / 1e3) } : {}, ...s.radius ? { radius: round15(s.radius * 100) / 100 } : {} } }, holder);
    }
  }
  const bytes = g.glb();
  await tell(0.9, "Packed");
  return [bytes, { triangles: count.triangles, vertices: count.vertices, bytes: bytes.length, materials: g.json.materials.length, drawCalls: g.json.meshes.reduce((n, m) => n + m.primitives.length, 0), textures: g.json.images.map((i) => i.name) }];
}

// src/core/worker.js
var world = null;
self.onmessage = async ({ data: { id, recipe, detail = 144, paint, model, options } }) => {
  if (paint) {
    const bytes = paint === true ? paintedStack() : painted(paint).slice();
    self.postMessage({ paint: bytes }, [bytes.buffer]);
    return;
  }
  if (model) {
    try {
      const files = await planetModels(model, { ...options, tell: (step, words) => {
        self.postMessage({ step, words });
      } });
      self.postMessage({ files });
    } catch (error) {
      self.postMessage({ error: String(error?.stack || error) });
    }
    return;
  }
  try {
    if (!world || world.detail !== detail) {
      world = new World({ detail });
      world.detail = detail;
    }
    const t = performance.now(), data = world.grow(recipe).pack();
    self.postMessage({ id, data, took: performance.now() - t });
  } catch (error) {
    world = null;
    self.postMessage({ id, error: String(error?.stack || error) });
  }
};
