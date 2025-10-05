const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");

const seedEl = document.getElementById("seed");
const octavesEl = document.getElementById("octaves");
const waterEl = document.getElementById("water");
const generateBtn = document.getElementById("generate");
const contoursBtn = document.getElementById("contours");
const statusEl = document.getElementById("status");

let showContours = true;
let field = [];

function xorshift(seed) {
  let x = seed || 123456789;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967295;
  };
}

function generate() {
  const seed = Math.floor(Number(seedEl.value) || 42);
  const octaves = clampInt(octavesEl.value, 1, 8, 4);
  const water = clampFloat(waterEl.value, 0.15, 0.7, 0.42);

  const rand = xorshift(seed);
  const w = canvas.width;
  const h = canvas.height;

  field = Array.from({ length: h }, () => Array(w).fill(0));

  for (let o = 0; o < octaves; o += 1) {
    const scale = Math.pow(2, o + 2);
    const amp = 1 / Math.pow(2, o);
    const gx = Math.ceil(w / scale) + 2;
    const gy = Math.ceil(h / scale) + 2;

    const grid = Array.from({ length: gy }, () =>
      Array.from({ length: gx }, () => rand())
    );

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const px = x / scale;
        const py = y / scale;
        const ix = Math.floor(px);
        const iy = Math.floor(py);
        const fx = smooth(px - ix);
        const fy = smooth(py - iy);

        const v00 = grid[iy][ix];
        const v10 = grid[iy][ix + 1];
        const v01 = grid[iy + 1][ix];
        const v11 = grid[iy + 1][ix + 1];

        const a = lerp(v00, v10, fx);
        const b = lerp(v01, v11, fx);
        field[y][x] += lerp(a, b, fy) * amp;
      }
    }
  }

  normalizeField(field);
  draw(field, water);

  const stats = calcStats(field, water);
  statusEl.textContent = `Land ${stats.land}% | Water ${stats.water}% | Highlands ${stats.high}%`;
}

function draw(data, waterLevel) {
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.createImageData(w, h);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const v = data[y][x];
      const i = (y * w + x) * 4;
      let r = 0;
      let g = 0;
      let b = 0;

      if (v < waterLevel * 0.7) {
        r = 12;
        g = 55;
        b = 140;
      } else if (v < waterLevel) {
        r = 22;
        g = 95;
        b = 180;
      } else if (v < waterLevel + 0.05) {
        r = 215;
        g = 196;
        b = 145;
      } else if (v < 0.68) {
        r = 52;
        g = 140;
        b = 76;
      } else if (v < 0.82) {
        r = 96;
        g = 114;
        b = 84;
      } else {
        r = 225;
        g = 227;
        b = 232;
      }

      if (showContours) {
        const band = Math.floor(v * 20);
        if (band % 3 === 0) {
          r *= 0.88;
          g *= 0.88;
          b *= 0.88;
        }
      }

      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
}

function calcStats(data, waterLevel) {
  let land = 0;
  let water = 0;
  let high = 0;
  const total = data.length * data[0].length;

  for (let y = 0; y < data.length; y += 1) {
    for (let x = 0; x < data[0].length; x += 1) {
      const v = data[y][x];
      if (v < waterLevel) water += 1;
      else land += 1;
      if (v > 0.8) high += 1;
    }
  }

  return {
    land: ((land / total) * 100).toFixed(1),
    water: ((water / total) * 100).toFixed(1),
    high: ((high / total) * 100).toFixed(1)
  };
}

function normalizeField(data) {
  let min = Infinity;
  let max = -Infinity;

  for (let y = 0; y < data.length; y += 1) {
    for (let x = 0; x < data[0].length; x += 1) {
      const v = data[y][x];
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }

  const d = max - min || 1;
  for (let y = 0; y < data.length; y += 1) {
    for (let x = 0; x < data[0].length; x += 1) {
      data[y][x] = (data[y][x] - min) / d;
    }
  }
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clampInt(v, min, max, fallback) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

function clampFloat(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

generateBtn.addEventListener("click", generate);
contoursBtn.addEventListener("click", () => {
  showContours = !showContours;
  if (field.length) draw(field, clampFloat(waterEl.value, 0.15, 0.7, 0.42));
});

generate();
