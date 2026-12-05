import type { Pane } from "./roller-scenes";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function luminance(data: Uint8ClampedArray, offset: number) {
  return data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722;
}

// Map the measured fabric midtone to the dye under window light. A continuous
// slope on both sides of the pivot keeps highlights and fine weave distinct.
function channelCurve(source: number, target: number) {
  const pivot = Math.max(1, Math.min(254, source));
  const table = new Float32Array(256);
  for (let value = 0; value < 256; value++) {
    const delta = value - pivot;
    const from = delta < 0 ? pivot : 255 - pivot;
    const to = delta < 0 ? target : 255 - target;
    const slope = 0.85;
    table[value] = target + delta * slope / (1 + Math.abs(delta) * (slope / to - 1 / from));
  }
  return table;
}

export function fabricColourRenderer(ctx: CanvasRenderingContext2D, cloth: ImageData, glass: ImageData, pane: Pane) {
  const { width, height, data } = cloth;
  const coverage = new Uint8Array(width * height);
  const sums = [0, 0, 0];
  let samples = 0, nearest = 0;
  for (let row = 0; row < height; row++) {
    const v = (row + 0.5) / height;
    while (nearest + 1 < pane.light.length && v > (pane.light[nearest] + pane.light[nearest + 1]) / 2) nearest++;
    const centre = pane.light[nearest];
    const next = v >= centre ? nearest + 1 : nearest - 1;
    const period = Math.abs((pane.light[next] ?? pane.light[nearest === 0 ? 1 : nearest - 1]) - centre);
    const phase = (v - centre) / period;
    const bandRow = Math.min(height - 1, Math.max(0, Math.floor((centre + (phase >= 0 ? 0.5 : -0.5) * period) * height)));
    for (let col = 0; col < width; col++) {
      const pixel = row * width + col;
      const offset = pixel * 4;
      let weight = 1;
      if (!pane.opaque) {
        // Resolve the transition against daylight and adjacent woven fabric at
        // this column. The geometric prior protects mesh over dark outdoor objects.
        const clear = luminance(glass.data, offset);
        const dense = luminance(data, (bandRow * width + col) * 4);
        const prior = clamp((Math.abs(phase) - 0.15) / 0.12);
        const contrast = clear - dense;
        const observed = contrast > 14 ? clamp((clear - luminance(data, offset)) / contrast) : prior;
        const edge = 4 * prior * (1 - prior);
        weight = prior + edge * (observed - prior);
      }
      if (v > 0.984) weight = 0; // bottom rail
      coverage[pixel] = Math.round(weight * 255);
      if (weight > 0.95 && col % 8 === 0) {
        for (let ch = 0; ch < 3; ch++) sums[ch] += data[offset + ch];
        samples++;
      }
    }
  }

  const reference = sums.map(sum => sum / Math.max(1, samples));
  const neutral = reference[0] * 0.2126 + reference[1] * 0.7152 + reference[2] * 0.0722;
  const result = ctx.createImageData(width, height);
  return (rgb: readonly number[] | null) => {
    if (!rgb) { ctx.putImageData(cloth, 0, 0); return; }
    const curves = rgb.map((swatch, ch) => {
      // Reserve highlight headroom even for white. Retain some of the local
      // colour cast rather than neutralising the light across the whole window.
      const target = Math.max(8, Math.min(241, swatch * 0.88 + 8 + (reference[ch] - neutral) * 0.12));
      return channelCurve(reference[ch], target);
    });
    for (let pixel = 0; pixel < coverage.length; pixel++) {
      const amount = coverage[pixel] / 255;
      const offset = pixel * 4;
      for (let ch = 0; ch < 3; ch++) {
        const original = data[offset + ch];
        result.data[offset + ch] = original + amount * (curves[ch][original] - original);
      }
      result.data[offset + 3] = 255;
    }
    ctx.putImageData(result, 0, 0);
  };
}
