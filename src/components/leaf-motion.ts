/* Adapted from the supplied Rosemont tree geometry and leaf reveal/release artwork.
 * Seed, shape, palette, draw order and flight vectors are unchanged.
 */
const tones = ["#141920", "#242a34", "#3b4452", "#68717e", "#9aa3af", "#cbd2dc"];
const round = (value: number) => +value.toFixed(1);
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const size = { width: 300, height: 270 };
const release = 1200;
export const OPENING_DURATION = 2240;

function leafArtwork() {
  let seed = 11;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const points = Array.from({ length: 630 }, (_, i) => {
    const under = i < 150;
    const distance = Math.sqrt(random()) * (under ? 0.85 : 1);
    const angle = random() * Math.PI * 2;
    const slope = Math.sin(angle);
    return {
      under,
      angle,
      x: 150 + Math.cos(angle) * 122 * distance,
      y: 92 + slope * (slope > 0 ? 48 : 60) * distance,
      length: under ? 18 + random() * 10 : 11 + random() * 12,
    };
  });
  const xMin = Math.min(...points.map((p) => p.x));
  const yMin = Math.min(...points.map((p) => p.y));
  const rangeX = Math.max(...points.map((p) => p.x)) - xMin;
  const yMax = Math.max(...points.map((p) => p.y));
  return points
    .map(({ x, y, angle, under, length }) => {
      const width = length * (0.36 + random() * 0.12);
      const direction = angle + (random() - 0.5) * 2.4 + (Math.sin(angle) > 0 ? 0.5 : 0);
      const [n, n2, n3, n4, n5] = Array.from({ length: 5 }, random);
      const c = Math.cos(direction),
        s = Math.sin(direction);
      const p = (a: number, b: number) => `${round(x + a * c - b * s)} ${round(y + a * s + b * c)}`;
      const d = `M${p(0, 0)}C${p(length * 0.22, -width)} ${p(length * 0.72, -width * 0.85)} ${p(length, 0)}C${p(length * 0.72, width * 0.85)} ${p(length * 0.22, width)} ${p(0, 0)}Z`;
      const light = 0.32 - (y - 92) / 120 + ((x - 150) / 244) * 0.8 + (n - 0.5) * 0.55;
      const index = under
        ? n < 0.6
          ? 0
          : 1
        : Math.max(0, Math.min(5, Math.floor(light * tones.length)));
      const bottomUp = (yMax - y) / (yMax - yMin);
      return {
        path: new Path2D(d),
        vein:
          !under && length > 16
            ? new Path2D(`M${p(length * 0.06, 0)}L${p(length * 0.86, 0)}`)
            : null,
        order: under ? -1 : index,
        fill: tones[index],
        veinFill: tones[index > 2 ? index - 2 : index + 2],
        x: round(x + (c * length) / 2),
        y: round(y + (s * length) / 2),
        revealAt: round(0.75 + bottomUp * 1.2 + n2 * 0.12 - (under ? 0.05 : 0)) * 420,
        wind: round(((x - xMin) / rangeX) * 0.7 + n3 * 0.25),
        flightTime: round(1.1 + n4 * 0.7) * 380,
        dx: Math.round(700 + n5 * 1100),
        dy: Math.round(-450 + n2 * 600),
        rotation: (Math.round((n3 < 0.5 ? -1 : 1) * (300 + n4 * 600)) * Math.PI) / 180,
      };
    })
    .sort((a, b) => a.order - b.order);
}

export function startLeafMotion(
  canvas: HTMLCanvasElement,
  tree: SVGSVGElement,
  leaving: () => void,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof Path2D === "undefined") return null;
  const leaves = leafArtwork();
  let frame = 0;
  let dpr = 1;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let reach = 1;
  let released = false;
  function measure() {
    const view = canvas.getBoundingClientRect();
    const anchor = tree.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(view.width * dpr);
    canvas.height = Math.round(view.height * dpr);
    scale = Math.min(anchor.width / size.width, anchor.height / size.height) || 1;
    offsetX = anchor.left - view.left + (anchor.width - size.width * scale) / 2;
    offsetY = anchor.top - view.top + (anchor.height - size.height * scale) / 2;
    reach = Math.max(1, view.width / (1400 * scale));
  }
  measure();
  window.addEventListener("resize", measure);
  const started = performance.now();
  const draw = (now: number) => {
    const elapsed = now - started;
    if (!released && elapsed >= release) {
      released = true;
      leaving();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
    for (const leaf of leaves) {
      const opacity = clamp((elapsed - leaf.revealAt) / 190);
      const drift = clamp((elapsed - release - leaf.wind * 320) / leaf.flightTime);
      const alpha = opacity * (1 - smooth(clamp((drift - 0.72) / 0.28)));
      if (alpha <= 0) continue;
      const move = smooth(drift) * 0.35 + drift * 0.65;
      const wind = released ? 0 : Math.sin(elapsed * 0.0017 + leaf.wind * 7) * 0.35;
      const flutter = Math.sin(drift * 9 + leaf.wind * 11) * 14 * drift;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(leaf.x + wind + move * leaf.dx * reach, leaf.y + move * leaf.dy + flutter);
      ctx.rotate(move * leaf.rotation);
      ctx.translate(-leaf.x, -leaf.y);
      ctx.fillStyle = leaf.fill;
      ctx.fill(leaf.path);
      if (leaf.vein) {
        ctx.strokeStyle = leaf.veinFill;
        ctx.lineWidth = 0.7;
        ctx.stroke(leaf.vein);
      }
      ctx.restore();
    }
    if (elapsed < OPENING_DURATION) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", measure);
  };
}
