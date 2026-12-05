import type { Pane, Point } from "./roller-scenes";

export const FRAME_WIDTH = 390;
export const FRAME_HEIGHT = 520;

function bitmap(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  return ctx;
}

function inside(x: number, y: number, polygon: readonly Point[]) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i],
      [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      hit = !hit;
  }
  return hit;
}

// Project a unit square onto the photographed fabric. The same mapping extracts
// the texture and positions the DOM layer, so the fully lowered image aligns exactly.
function projection([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: Pane["corners"]) {
  const dx = x0 - x1 + x2 - x3,
    dy = y0 - y1 + y2 - y3;
  const det = (x1 - x2) * (y3 - y2) - (x3 - x2) * (y1 - y2);
  const g = (dx * (y3 - y2) - dy * (x3 - x2)) / det;
  const h = ((x1 - x2) * dy - (y1 - y2) * dx) / det;
  return {
    a: x1 - x0 + g * x1,
    b: y1 - y0 + g * y1,
    c: x3 - x0 + h * x3,
    d: y3 - y0 + h * y3,
    x0,
    y0,
    g,
    h,
  };
}

export function prepareRollers(
  image: HTMLImageElement,
  panes: readonly Pane[],
) {
  const w = FRAME_WIDTH,
    h = FRAME_HEIGHT;
  const scale = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1));
  const source = bitmap(Math.round(w * scale), Math.round(h * scale));
  source.drawImage(image, 0, 0, source.canvas.width, source.canvas.height);
  const pixels = source.getImageData(
    0,
    0,
    source.canvas.width,
    source.canvas.height,
  ).data;

  return panes.map((pane) => {
    const { a, b, c, d, x0, y0, g, h: k } = projection(pane.corners);
    const width = Math.round(Math.hypot(a - g * x0, b - g * y0) / (1 + g));
    const height = Math.round(Math.hypot(c - k * x0, d - k * y0) / (1 + k));
    const texture = bitmap(
      Math.round(width * scale),
      Math.round(height * scale),
    );
    const { width: tw, height: th } = texture.canvas;
    const cloth = texture.createImageData(tw, th);
    for (let row = 0; row < th; row++) {
      const v = (row + 0.5) / th;
      for (let col = 0; col < tw; col++) {
        let u = (col + 0.5) / tw;
        let denom = 1 + g * u + k * v;
        let x = (a * u + c * v + x0) / denom,
          y = (b * u + d * v + y0) / denom;
        if (pane.foreground && inside(x, y, pane.foreground)) {
          u = 1 - u;
          denom = 1 + g * u + k * v;
          x = (a * u + c * v + x0) / denom;
          y = (b * u + d * v + y0) / denom;
        }
        const src =
          4 *
          (Math.floor((y * source.canvas.height) / h) * source.canvas.width +
            Math.floor((x * source.canvas.width) / w));
        const dst = 4 * (row * tw + col);
        cloth.data[dst] = pixels[src];
        cloth.data[dst + 1] = pixels[src + 1];
        cloth.data[dst + 2] = pixels[src + 2];
        cloth.data[dst + 3] = 255;
      }
    }
    texture.putImageData(cloth, 0, 0);
    // Interpolate light from unobstructed mesh bands once. Opaque models use
    // frosted daylight since their photographs contain no view through the glass.
    const glass = bitmap(tw, th);
    const tones = glass.createImageData(tw, th);
    let band = 0;
    for (let row = 0; row < th; row++) {
      const v = row / th;
      while (band + 1 < pane.light.length - 1 && v > pane.light[band + 1])
        band++;
      const lo = pane.light[band],
        hi = pane.light[band + 1];
      const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
      for (let col = 0; col < tw; col++) {
        const dest = 4 * (row * tw + col);
        for (let ch = 0; ch < 3; ch++) {
          const low = cloth.data[4 * (Math.floor(lo * th) * tw + col) + ch];
          const high = cloth.data[4 * (Math.floor(hi * th) * tw + col) + ch];
          const value = low + (high - low) * t;
          tones.data[dest + ch] = pane.opaque
            ? 0.26 * value + 0.74 * [237, 232, 220][ch]
            : value;
        }
        tones.data[dest + 3] = 255;
      }
    }
    glass.putImageData(tones, 0, 0);
    const frame = document.createElement("div");
    const matrix = [
      a / width,
      b / width,
      0,
      g / width,
      c / height,
      d / height,
      0,
      k / height,
      0,
      0,
      1,
      0,
      x0,
      y0,
      0,
      1,
    ];
    Object.assign(frame.style, {
      position: "absolute",
      left: "0",
      top: "0",
      width: width + "px",
      height: height + "px",
      overflow: "hidden",
      transformOrigin: "0 0",
      transform: `matrix3d(${matrix.join(",")})`,
    });
    glass.canvas.dataset.glass = "";
    texture.canvas.dataset.fabric = "";
    frame.append(glass.canvas, texture.canvas);
    const mount = document.createElement("div");
    if (pane.foreground) {
      const hole = pane.foreground.map(([x, y]) => `${x} ${y}`).join(" L");
      mount.style.clipPath = `path(evenodd, "M0 0H390V520H0Z M${hole}Z")`;
    }
    Object.assign(mount.style, { position: "absolute", inset: "0" });
    mount.append(frame);
    // Each transparent band is centred on a calibrated daylight sample. Keep
    // its centre clear and feather the textile edge to retain the mesh.
    const weights = new Float32Array(th);
    let nearest = 0;
    let sum = 0, samples = 0;
    for (let row = 0; row < th; row++) {
      const v = (row + 0.5) / th;
      while (nearest + 1 < pane.light.length &&
        v > (pane.light[nearest] + pane.light[nearest + 1]) / 2) nearest++;
      const period = nearest ? pane.light[nearest] - pane.light[nearest - 1] : pane.light[1] - pane.light[0];
      const phase = Math.abs(v - pane.light[nearest]) / period;
      weights[row] = v > 0.984 ? 0 : pane.opaque ? 1 : Math.min(1, Math.max(0, (phase - 0.17) / 0.09));
      if (weights[row] < 0.9) continue;
      for (let col = 4; col < tw; col += 8) {
        const i = 4 * (row * tw + col);
        sum += cloth.data[i] * 0.2126 + cloth.data[i + 1] * 0.7152 + cloth.data[i + 2] * 0.0722;
        samples++;
      }
    }
    const reference = Math.max(1, sum / Math.max(1, samples));
    const tinted = texture.createImageData(tw, th);
    function setColour(rgb: readonly number[] | null) {
      if (!rgb) { texture.putImageData(cloth, 0, 0); return; }
      for (let row = 0; row < th; row++) {
        const weight = weights[row];
        for (let col = 0; col < tw; col++) {
          const i = 4 * (row * tw + col);
          const luma = cloth.data[i] * 0.2126 + cloth.data[i+1] * 0.7152 + cloth.data[i+2] * 0.0722;
          const light = luma / reference;
          for (let ch = 0; ch < 3; ch++) {
            const dye = rgb[ch] * Math.min(1, light) + Math.max(0, light - 1) * (255 - rgb[ch]) * 0.8;
            tinted.data[i+ch] = cloth.data[i+ch] + weight * (dye - cloth.data[i+ch]);
          }
          tinted.data[i+3] = 255;
        }
      }
      texture.putImageData(tinted, 0, 0);
    }
    return { mount, setColour };
  });
}
