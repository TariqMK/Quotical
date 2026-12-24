// Draws the larger background shapes of a quote style: papers, tickets, windows and bubbles.
// Sizes are multiplied by u, which is 1/1080 of the image's shorter side.

// Repeatable random numbers from 0 to 1, so the preview and the saved file match.
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

// Fills the current path with a soft shadow below it.
function fillWithShadow(ctx, u, color, strength = 0.22) {
  ctx.save();
  ctx.shadowColor = `rgba(0, 0, 0, ${strength})`;
  ctx.shadowBlur = 44 * u;
  ctx.shadowOffsetY = 14 * u;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function paintAura(ctx, w, h, u, decor) {
  const long = Math.max(w, h);
  const glow = (x, y, radius, color) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    // The same colour with no opacity, so the edge does not turn grey.
    [[0, "ff"], [0.35, "c8"], [0.7, "46"], [1, "00"]].forEach(([at, alpha]) =>
      gradient.addColorStop(at, color + alpha));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  };
  glow(w * 0.14, h * 0.1, long * 0.62, decor.color);
  glow(w * 0.95, h * 0.4, long * 0.56, decor.color2);
  glow(w * 0.3, h * 1.02, long * 0.6, decor.color3);
}

function paintSticky(ctx, w, h, u, decor) {
  const edge = 96 * u;
  const fold = 110 * u;
  const right = w - edge;
  const bottom = h - edge;
  ctx.beginPath();
  ctx.moveTo(edge, edge);
  ctx.lineTo(right, edge);
  ctx.lineTo(right, bottom - fold);
  ctx.lineTo(right - fold, bottom);
  ctx.lineTo(edge, bottom);
  ctx.closePath();
  fillWithShadow(ctx, u, decor.color, 0.26);
  // The folded corner.
  ctx.beginPath();
  ctx.moveTo(right, bottom - fold);
  ctx.lineTo(right - fold, bottom - fold);
  ctx.lineTo(right - fold, bottom);
  ctx.closePath();
  ctx.fillStyle = decor.color2;
  ctx.fill();
  // The strip of tape.
  ctx.save();
  ctx.translate(w / 2, edge);
  ctx.rotate(-0.035);
  ctx.globalAlpha *= 0.72;
  ctx.fillStyle = decor.color3;
  ctx.fillRect(-135 * u, -34 * u, 270 * u, 68 * u);
  ctx.restore();
}

function paintPolaroid(ctx, w, h, u, decor) {
  const edge = 64 * u;
  const border = 36 * u;
  const strip = 230 * u;
  ctx.beginPath();
  ctx.roundRect(edge, edge, w - edge * 2, h - edge * 2, 8 * u);
  fillWithShadow(ctx, u, decor.color, 0.3);
  const top = edge + border;
  const bottom = h - edge - strip;
  const photo = ctx.createLinearGradient(0, top, 0, bottom);
  photo.addColorStop(0, decor.color2);
  photo.addColorStop(1, decor.color3);
  ctx.fillStyle = photo;
  ctx.fillRect(edge + border, top, w - (edge + border) * 2, bottom - top);
}

function paintTorn(ctx, w, h, u, decor) {
  const next = seeded(4711);
  const steps = Math.ceil(w / (13 * u));
  // A slow wave with small random tears on top.
  const tear = (base, phase) => Array.from({ length: steps + 1 }, (_, i) => [
    (i / steps) * w,
    base + Math.sin(i * 0.11 + phase) * 11 * u + (next() - 0.5) * 17 * u,
  ]);
  const top = tear(150 * u, 0.4);
  const bottom = tear(h - 150 * u, 2.1).reverse();
  const outline = (grow) => {
    ctx.beginPath();
    top.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y - grow * (0.5 + ((i * 7) % 5) / 5)));
    bottom.forEach(([x, y], i) => ctx.lineTo(x, y + grow * (0.5 + ((i * 3) % 5) / 5)));
    ctx.closePath();
  };
  // The rough inner layer of the paper shows along the tear.
  outline(13 * u);
  fillWithShadow(ctx, u, decor.color2, 0.32);
  outline(0);
  ctx.fillStyle = decor.color;
  ctx.fill();
}

function paintTicket(ctx, w, h, u, decor) {
  const edge = 64 * u;
  const notch = 38 * u;
  const cut = h - 300 * u;
  const right = w - edge;
  const corner = 26 * u;
  ctx.beginPath();
  ctx.moveTo(edge + corner, edge);
  ctx.arcTo(right, edge, right, cut, corner);
  ctx.lineTo(right, cut - notch);
  ctx.arc(right, cut, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.arcTo(right, h - edge, edge, h - edge, corner);
  ctx.arcTo(edge, h - edge, edge, cut, corner);
  ctx.lineTo(edge, cut + notch);
  ctx.arc(edge, cut, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.arcTo(edge, edge, right, edge, corner);
  ctx.closePath();
  fillWithShadow(ctx, u, decor.color, 0.2);
  ctx.strokeStyle = decor.color2;
  ctx.lineWidth = 4 * u;
  ctx.setLineDash([14 * u, 13 * u]);
  ctx.beginPath();
  ctx.moveTo(edge + notch + 18 * u, cut);
  ctx.lineTo(right - notch - 18 * u, cut);
  ctx.stroke();
}

function paintReceipt(ctx, w, h, u, decor) {
  const edge = 130 * u;
  const top = 56 * u;
  const bottom = h - 56 * u;
  const teeth = Math.round((w - edge * 2) / (34 * u));
  const tooth = (w - edge * 2) / teeth;
  ctx.beginPath();
  ctx.moveTo(edge, top);
  for (let i = 0; i < teeth; i += 1) {
    ctx.lineTo(edge + tooth * (i + 0.5), top + 18 * u);
    ctx.lineTo(edge + tooth * (i + 1), top);
  }
  for (let i = teeth; i > 0; i -= 1) {
    ctx.lineTo(edge + tooth * i, bottom);
    ctx.lineTo(edge + tooth * (i - 0.5), bottom - 18 * u);
  }
  ctx.lineTo(edge, bottom);
  ctx.closePath();
  fillWithShadow(ctx, u, decor.color, 0.24);
  // A made-up barcode. It holds no data.
  const next = seeded(90210);
  const barcode = 420 * u;
  const left = (w - barcode) / 2;
  ctx.fillStyle = decor.color2;
  for (let x = 0; x < barcode;) {
    const bar = (2 + Math.floor(next() * 4) * 2) * u;
    ctx.fillRect(left + x, bottom - 134 * u, Math.min(bar, barcode - x), 82 * u);
    x += bar + (3 + Math.floor(next() * 3) * 2) * u;
  }
}

function paintWindow(ctx, w, h, u, decor) {
  const edge = 76 * u;
  const bar = 78 * u;
  const line = 5 * u;
  // A hard offset shadow, as on early desktops.
  ctx.fillStyle = decor.color3;
  ctx.fillRect(edge + 18 * u, edge + 18 * u, w - edge * 2, h - edge * 2);
  ctx.fillStyle = decor.color;
  ctx.fillRect(edge, edge, w - edge * 2, h - edge * 2);
  ctx.fillStyle = decor.color2;
  ctx.fillRect(edge, edge, w - edge * 2, bar);
  ctx.strokeStyle = decor.color3;
  ctx.lineWidth = line;
  ctx.strokeRect(edge, edge, w - edge * 2, h - edge * 2);
  ctx.beginPath();
  ctx.moveTo(edge, edge + bar);
  ctx.lineTo(w - edge, edge + bar);
  ctx.stroke();
  // Minimise, maximise and close.
  const size = 40 * u;
  const y = edge + (bar - size) / 2;
  [0, 1, 2].forEach((slot) => {
    const x = w - edge - (size + 14 * u) * (3 - slot) - 4 * u;
    const pad = 11 * u;
    ctx.fillStyle = decor.color;
    ctx.fillRect(x, y, size, size);
    ctx.strokeRect(x, y, size, size);
    ctx.beginPath();
    if (slot === 0) {
      ctx.moveTo(x + pad, y + size - pad);
      ctx.lineTo(x + size - pad, y + size - pad);
    } else if (slot === 1) {
      ctx.rect(x + pad, y + pad, size - pad * 2, size - pad * 2);
    } else {
      ctx.moveTo(x + pad, y + pad);
      ctx.lineTo(x + size - pad, y + size - pad);
      ctx.moveTo(x + size - pad, y + pad);
      ctx.lineTo(x + pad, y + size - pad);
    }
    ctx.stroke();
  });
}

function paintNotes(ctx, w, h, u, decor) {
  const y = 84 * u;
  ctx.strokeStyle = decor.color;
  ctx.fillStyle = decor.color;
  ctx.lineWidth = 6 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Back arrow.
  ctx.beginPath();
  ctx.moveTo(174 * u, y - 20 * u);
  ctx.lineTo(154 * u, y);
  ctx.lineTo(174 * u, y + 20 * u);
  ctx.stroke();
  // More button.
  const x = w - 180 * u;
  ctx.beginPath();
  ctx.arc(x, y, 27 * u, 0, Math.PI * 2);
  ctx.stroke();
  [-11, 0, 11].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(x + dx * u, y, 3.6 * u, 0, Math.PI * 2);
    ctx.fill();
  });
}

function paintNewspaper(ctx, w, h, u, decor) {
  const edge = 70 * u;
  ctx.fillStyle = decor.color;
  const line = (y, thickness) => ctx.fillRect(edge, y, w - edge * 2, thickness * u);
  line(edge, 12);
  line(edge + 20 * u, 3);
  line(h - edge - 23 * u, 3);
  line(h - edge - 12 * u, 12);
}

function paintChecker(ctx, w, h, u, decor) {
  // A whole number of squares across, so both edges match.
  const count = Math.max(2, Math.round(w / (60 * u)));
  const size = w / count;
  [0, h - size * 2].forEach((top) => {
    ctx.fillStyle = decor.color2;
    ctx.fillRect(0, top, w, size * 2);
    ctx.fillStyle = decor.color;
    for (let row = 0; row < 2; row += 1) {
      for (let i = row; i < count; i += 2) ctx.fillRect(i * size, top + row * size, size, size);
    }
  });
}

function paintRainbow(ctx, w, h, u, decor) {
  const band = 62 * u;
  [decor.color, decor.color2, decor.color3].forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = band;
    // Stripes that run along the bottom and turn up the right side.
    const offset = band * (i + 0.5);
    const turn = 330 * u - offset;
    ctx.beginPath();
    ctx.moveTo(0, h - offset);
    ctx.lineTo(w - offset - turn, h - offset);
    ctx.arc(w - offset - turn, h - offset - turn, turn, Math.PI / 2, 0, true);
    ctx.lineTo(w - offset, 0);
    ctx.stroke();
  });
}

function paintAirmail(ctx, w, h, u, decor) {
  const band = 34 * u;
  const step = 58 * u;
  // Slanted stripes, kept to the edge of the card.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.rect(band, band, w - band * 2, h - band * 2);
  ctx.clip("evenodd");
  for (let i = 0, x = -h; x < w + h; i += 1, x += step) {
    if (i % 2) continue;
    ctx.fillStyle = i % 4 ? decor.color2 : decor.color;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + step, h);
    ctx.lineTo(x + step + h, 0);
    ctx.lineTo(x + h, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // The stamp, with small bites along its edge.
  const stampW = 150 * u;
  const stampH = 186 * u;
  const left = w - 92 * u - stampW;
  const top = 92 * u;
  ctx.fillStyle = decor.color3;
  ctx.fillRect(left, top, stampW, stampH);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 9 * u;
  ctx.setLineDash([0, 15 * u]);
  ctx.lineCap = "round";
  ctx.strokeRect(left, top, stampW, stampH);
  ctx.setLineDash([]);
  ctx.lineWidth = 3 * u;
  ctx.strokeRect(left + 16 * u, top + 16 * u, stampW - 32 * u, stampH - 32 * u);
  // A sun over hills.
  ctx.save();
  ctx.beginPath();
  ctx.rect(left + 16 * u, top + 16 * u, stampW - 32 * u, stampH - 32 * u);
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(left + stampW * 0.5, top + stampH * 0.45, 24 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(left + stampW * 0.25, top + stampH * 1.12, 72 * u, 0, Math.PI * 2);
  ctx.arc(left + stampW * 0.85, top + stampH * 1.16, 70 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The postmark.
  ctx.strokeStyle = decor.color2;
  ctx.lineWidth = 4 * u;
  ctx.globalAlpha *= 0.55;
  const x = left - 34 * u;
  const y = top + 104 * u;
  [62, 44].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(x, y, radius * u, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    for (let step2 = 0; step2 <= 24; step2 += 1) {
      const px = x - 70 * u - step2 * 7 * u;
      const py = y + i * 20 * u + Math.sin(step2 * 0.62) * 6 * u;
      if (step2) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
}

function paintLibrary(ctx, w, h, u, decor) {
  const edge = 70 * u;
  ctx.beginPath();
  ctx.roundRect(edge, edge, w - edge * 2, h - edge * 2, 14 * u);
  fillWithShadow(ctx, u, decor.color, 0.24);
  ctx.save();
  ctx.clip();
  const line = (x1, y1, x2, y2, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * u;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const head = edge + 118 * u;
  ctx.save();
  ctx.globalAlpha *= 0.32;
  for (let y = head + 60 * u; y < h - edge - 20 * u; y += 60 * u) line(edge, y, w - edge, y, decor.color2, 2);
  ctx.restore();
  line(edge, head, w - edge, head, decor.color3, 4);
  line(edge + 104 * u, edge, edge + 104 * u, h - edge, decor.color3, 3);
  ctx.restore();
  // The hole for the drawer rod.
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.beginPath();
  ctx.arc(w / 2, h - edge - 52 * u, 21 * u, 0, Math.PI * 2);
  ctx.fill();
}

// The height of the black bars above and below a film scene.
const cinemaBar = (h, u) => Math.min(h * 0.16, 200 * u);

function paintCinema(ctx, w, h, u, decor) {
  const bar = cinemaBar(h, u);
  // A made-up landscape: a low sun, haze and two ridges.
  const horizon = h * 0.53;
  const glow = ctx.createRadialGradient(w * 0.66, horizon, 0, w * 0.66, horizon, Math.max(w, h) * 0.55);
  [["ff", 0], ["70", 0.3], ["00", 1]].forEach(([alpha, at]) => glow.addColorStop(at, decor.color + alpha));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = decor.color;
  ctx.beginPath();
  ctx.arc(w * 0.66, horizon - 70 * u, 74 * u, 0, Math.PI * 2);
  ctx.fill();
  const ridge = (base, height, phase, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 20 * u; x += 20 * u) {
      const t = x / (1080 * u);
      ctx.lineTo(x, base - (Math.sin(t * 5.1 + phase) + Math.sin(t * 11.7 + phase * 2) * 0.35) * height * u);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(horizon + 20 * u, 46, 0.6, decor.color2);
  ridge(horizon + 100 * u, 32, 2.9, decor.color3);
  // Dusk at the bottom of the scene keeps the subtitle readable.
  const dusk = ctx.createLinearGradient(0, h * 0.3, 0, h);
  dusk.addColorStop(0, "rgba(0, 0, 0, 0)");
  dusk.addColorStop(1, "rgba(0, 0, 0, 0.6)");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, bar);
  ctx.fillRect(0, h - bar, w, bar);
}

function paintPlayer(ctx, w, h, u, decor) {
  const edge = 120 * u;
  const y = h - 250 * u;
  const track = w - edge * 2;
  ctx.lineCap = "round";
  ctx.lineWidth = 9 * u;
  ctx.strokeStyle = decor.color2;
  ctx.beginPath();
  ctx.moveTo(edge, y);
  ctx.lineTo(edge + track, y);
  ctx.stroke();
  ctx.strokeStyle = decor.color;
  ctx.beginPath();
  ctx.moveTo(edge, y);
  ctx.lineTo(edge + track * 0.38, y);
  ctx.stroke();
  ctx.fillStyle = decor.color;
  ctx.beginPath();
  ctx.arc(edge + track * 0.38, y, 15 * u, 0, Math.PI * 2);
  ctx.fill();
  // Back, pause and next.
  const cy = h - 145 * u;
  ctx.beginPath();
  ctx.arc(w / 2, cy, 56 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = decor.color3;
  ctx.fillRect(w / 2 - 19 * u, cy - 22 * u, 13 * u, 44 * u);
  ctx.fillRect(w / 2 + 6 * u, cy - 22 * u, 13 * u, 44 * u);
  ctx.fillStyle = decor.color;
  [-1, 1].forEach((dir) => {
    const x = w / 2 + dir * 165 * u;
    ctx.beginPath();
    ctx.moveTo(x - dir * 22 * u, cy - 25 * u);
    ctx.lineTo(x + dir * 16 * u, cy);
    ctx.lineTo(x - dir * 22 * u, cy + 25 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + (dir > 0 ? 16 : -23) * u, cy - 25 * u, 7 * u, 50 * u);
  });
}

function paintBurst(ctx, w, h, u, decor) {
  const long = Math.hypot(w, h);
  const rays = 28;
  ctx.fillStyle = decor.color;
  for (let i = 0; i < rays; i += 2) {
    const from = (i / rays) * Math.PI * 2;
    const to = ((i + 1) / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2);
    ctx.lineTo(w / 2 + Math.cos(from) * long, h / 2 + Math.sin(from) * long);
    ctx.lineTo(w / 2 + Math.cos(to) * long, h / 2 + Math.sin(to) * long);
    ctx.closePath();
    ctx.fill();
  }
  // The spiky comic balloon, with a hard shadow. Its valleys stay outside the text area.
  const next = seeded(77);
  const points = 26;
  const tips = Array.from({ length: points * 2 }, (_, i) => {
    const angle = (i / (points * 2)) * Math.PI * 2;
    const reach = i % 2 ? 0.86 : 0.97 + next() * 0.07;
    // A rounded box rather than a circle, so it has room for text.
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const box = 1 / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25;
    return [c * box * reach * (w / 2 - 66 * u), s * box * reach * (h / 2 - 66 * u)];
  });
  const balloon = (dx, dy) => {
    ctx.beginPath();
    tips.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](w / 2 + x + dx, h / 2 + y + dy));
    ctx.closePath();
  };
  balloon(14 * u, 16 * u);
  ctx.fillStyle = decor.color3;
  ctx.fill();
  balloon(0, 0);
  ctx.fillStyle = decor.color2;
  ctx.fill();
  ctx.strokeStyle = decor.color3;
  ctx.lineWidth = 9 * u;
  ctx.lineJoin = "miter";
  ctx.stroke();
}

// Star patterns in a 0 to 1 box: points as [x, y, size], then the lines that join them.
const CONSTELLATIONS = [
  { // The Plough
    stars: [[0, 0.1, 5], [0.2, 0, 4], [0.36, 0.14, 5], [0.55, 0.26, 4], [0.6, 0.56, 5], [0.95, 0.6, 5], [1, 0.26, 6]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  { // Cassiopeia
    stars: [[0, 0.2, 5], [0.24, 0.72, 5], [0.5, 0.36, 6], [0.74, 0.86, 5], [1, 0.3, 4]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  { // Orion
    stars: [[0.2, 0.08, 6], [0.8, 0.14, 5], [0.4, 0.5, 4], [0.5, 0.47, 4], [0.6, 0.44, 4], [0.26, 0.94, 5], [0.84, 0.88, 6], [0.5, -0.1, 3]],
    lines: [[0, 2], [2, 3], [3, 4], [4, 1], [2, 5], [4, 6], [5, 6], [0, 7], [7, 1]],
  },
  { // Cygnus
    stars: [[0.1, 0, 6], [0.36, 0.34, 4], [0.62, 0.66, 3], [0.9, 1, 4], [0.76, 0.06, 4], [0, 0.72, 4]],
    lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
  },
];

// How far down the moon phases sit.
const PHASES_Y = 172;

function paintStarChart(ctx, w, h, u, decor) {
  const alpha = ctx.globalAlpha;
  const next = seeded(3141);
  const faded = (value) => { ctx.globalAlpha = alpha * value; };
  const short = Math.min(w, h);
  const edge = 46 * u;

  // Star dust: many tiny stars and few larger ones.
  ctx.fillStyle = decor.color2;
  const count = Math.round((w * h) / (u * u) / 1500);
  for (let i = 0; i < count; i += 1) {
    const x = edge + next() * (w - edge * 2);
    const y = edge + next() * (h - edge * 2);
    const size = 0.5 + next() ** 6 * 1.7;
    faded(0.1 + next() * 0.26);
    ctx.beginPath();
    ctx.arc(x, y, size * u, 0, Math.PI * 2);
    ctx.fill();
  }

  // The chart: circles of height, lines of direction and a ring of degree marks.
  ctx.save();
  ctx.beginPath();
  ctx.rect(edge, edge, w - edge * 2, h - edge * 2);
  ctx.clip();
  const cx = w / 2;
  const cy = h * 0.56;
  const outer = Math.hypot(w, h) * 0.5 - 40 * u;
  const ring = Math.min(outer, short * 0.64);
  ctx.strokeStyle = decor.color;
  const circle = (radius, width) => {
    ctx.lineWidth = width * u;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  };
  faded(0.15);
  [0.34, 0.67].forEach((part) => circle(ring * part, 1.5));
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + 0.13;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * ring * 0.34, cy + Math.sin(angle) * ring * 0.34);
    ctx.lineTo(cx + Math.cos(angle) * ring, cy + Math.sin(angle) * ring);
    ctx.stroke();
  }
  // The path of the sun, off centre as on a printed chart.
  ctx.setLineDash([3 * u, 9 * u]);
  ctx.beginPath();
  ctx.arc(cx + ring * 0.16, cy - ring * 0.12, ring * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  faded(0.42);
  circle(ring, 2);
  circle(ring + 26 * u, 1.5);
  for (let i = 0; i < 180; i += 1) {
    const angle = (i / 180) * Math.PI * 2 + 0.13;
    const length = i % 15 === 0 ? 26 : i % 5 === 0 ? 16 : 8;
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * ring, cy + Math.sin(angle) * ring);
    ctx.lineTo(cx + Math.cos(angle) * (ring + length * u), cy + Math.sin(angle) * (ring + length * u));
    ctx.stroke();
  }
  ctx.restore();

  // Constellations in the corners, clear of the words.
  const size = 190 * u;
  const far = edge + 34 * u;
  const spots = [
    [far, 268 * u, size, size * 0.62],
    [w - far - size * 0.9, 262 * u, size * 0.9, size * 0.52],
    [far + 6 * u, h - far - size * 0.92, size * 0.72, size * 0.92],
    [w - far - size * 0.95, h - far - size * 0.82, size * 0.95, size * 0.82],
  ];
  CONSTELLATIONS.forEach(({ stars, lines }, i) => {
    const [left, top, boxW, boxH] = spots[i];
    const at = (star) => [left + star[0] * boxW, top + star[1] * boxH];
    ctx.strokeStyle = decor.color;
    ctx.lineWidth = 1.6 * u;
    faded(0.5);
    for (const [from, to] of lines) {
      ctx.beginPath();
      ctx.moveTo(...at(stars[from]));
      ctx.lineTo(...at(stars[to]));
      ctx.stroke();
    }
    for (const star of stars) {
      const [x, y] = at(star);
      faded(1);
      ctx.fillStyle = decor.color2;
      ctx.beginPath();
      ctx.arc(x, y, star[2] * 0.8 * u, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // The phases of the moon, from new to full and back.
  const phases = [0.06, 0.28, 0.5, 0.76, 1, 0.76, 0.5, 0.28, 0.06];
  phases.forEach((lit, i) => {
    const from = i - 4;
    const radius = (from === 0 ? 40 : 27 - Math.abs(from) * 1.5) * u;
    const x = w / 2 + from * 78 * u + Math.sign(from) * 12 * u;
    const y = PHASES_Y * u;
    faded(0.55);
    ctx.strokeStyle = decor.color;
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    // The lit side is right before the full moon and left after it.
    const side = from <= 0 ? 1 : -1;
    faded(1);
    ctx.fillStyle = decor.color;
    ctx.beginPath();
    ctx.arc(x, y, radius, -Math.PI / 2, Math.PI / 2, side < 0);
    // The shadow's edge is half an ellipse. It bulges into the dark side past half full.
    const bulge = (lit > 0.5) === (side > 0);
    ctx.ellipse(x, y, radius * Math.abs(1 - 2 * lit), radius, 0, Math.PI / 2, -Math.PI / 2, !bulge);
    ctx.closePath();
    ctx.fill();
  });

  // A fine double border.
  ctx.strokeStyle = decor.color;
  faded(0.8);
  ctx.lineWidth = 2.5 * u;
  ctx.strokeRect(edge - 10 * u, edge - 10 * u, w - (edge - 10 * u) * 2, h - (edge - 10 * u) * 2);
  faded(0.45);
  ctx.lineWidth = 1.5 * u;
  ctx.strokeRect(edge, edge, w - edge * 2, h - edge * 2);
  ctx.globalAlpha = alpha;
}

const PAINTERS = {
  airmail: paintAirmail,
  library: paintLibrary,
  cinema: paintCinema,
  player: paintPlayer,
  burst: paintBurst,
  stars: paintStarChart,
  aura: paintAura,
  sticky: paintSticky,
  polaroid: paintPolaroid,
  torn: paintTorn,
  ticket: paintTicket,
  receipt: paintReceipt,
  window: paintWindow,
  notes: paintNotes,
  newspaper: paintNewspaper,
  checker: paintChecker,
  rainbow: paintRainbow,
};

// Draws a shape that fills the image. Returns false when the type is not one of these.
export function paintShape(ctx, w, h, u, decor) {
  const painter = PAINTERS[decor.type];
  if (!painter) return false;
  painter(ctx, w, h, u, decor);
  return true;
}

// Room some shapes need at the top or bottom, so long text stays clear of what they draw there.
export function shapeRoom(h, u, decor) {
  if (decor.type === "airmail") return { top: 310 * u, bottom: 0 };
  if (decor.type === "player") return { top: 0, bottom: 305 * u };
  if (decor.type === "stars") return { top: 365 * u, bottom: 0 };
  if (decor.type === "cinema") return { top: cinemaBar(h, u) + 40 * u, bottom: 0 };
  return { top: 0, bottom: 0 };
}

// Shapes that wrap the quote text, so they need its position first.
export const isWrapShape = (decor) => decor.type === "bubble" || decor.type === "search";

// Room for the search icon beside the text.
export const wrapInset = (decor) => (decor.type === "search" ? 92 : 0);

// box is the area of the quote text. side is "right" when the tail or icon goes on the right.
export function paintWrapShape(ctx, u, decor, box, side) {
  const pad = 54 * u;
  const inset = wrapInset(decor) * u;
  const onRight = side === "right";
  const left = box.left - pad - (onRight ? 0 : inset);
  const width = box.width + pad * 2 + inset;
  const top = box.top - pad * 0.8;
  const height = box.height + pad * 1.6;
  ctx.save();
  ctx.globalAlpha = decor.opacity;
  ctx.fillStyle = decor.color;
  if (decor.type === "bubble") {
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, Math.min(64 * u, height / 2));
    const bottom = top + height;
    const edge = onRight ? left + width : left;
    const out = onRight ? 1 : -1;
    ctx.moveTo(edge - out * 70 * u, bottom);
    ctx.quadraticCurveTo(edge - out * 8 * u, bottom + 2 * u, edge + out * 26 * u, bottom + 20 * u);
    ctx.quadraticCurveTo(edge, bottom - 12 * u, edge, bottom - 64 * u);
    ctx.lineTo(edge - out * 70 * u, bottom - 64 * u);
    ctx.closePath();
    ctx.fill("nonzero");
  } else {
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, Math.min(80 * u, height / 2));
    fillWithShadow(ctx, u, decor.color, 0.2);
    const x = onRight ? left + width - pad - 28 * u : left + pad + 22 * u;
    const y = top + height / 2;
    ctx.strokeStyle = decor.color2;
    ctx.lineWidth = 7 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, y - 4 * u, 20 * u, 0, Math.PI * 2);
    ctx.moveTo(x + 15 * u, y + 11 * u);
    ctx.lineTo(x + 30 * u, y + 26 * u);
    ctx.stroke();
  }
  ctx.restore();
}
