// The original Keras shoe classifier (6 x conv5x5+relu+maxpool, then two dense layers),
// run directly in JavaScript. Input: 100x100 greyscale, 0..1. Output: 10 probabilities.
export const INPUT = 100;
const FILTERS = [10, 20, 30, 40, 50, 60];
const DENSE = [250, 10];

/** Splits the weight file, stored in the order kernel, bias for each layer. */
export function parseWeights(buffer) {
  let offset = 0;
  const take = (length) => {
    const part = new Float32Array(buffer, offset * 4, length);
    offset += length;
    return part;
  };
  let channels = 1;
  const conv = FILTERS.map((filters) => {
    const layer = { kernel: take(25 * channels * filters), bias: take(filters), channels, filters };
    channels = filters;
    return layer;
  });
  const dense = DENSE.map((units) => {
    const layer = { kernel: take(channels * units), bias: take(units), inputs: channels, units };
    channels = units;
    return layer;
  });
  if (offset * 4 !== buffer.byteLength) throw new Error('shoe model: unexpected weight file size');
  return { conv, dense };
}

/** 5x5 "same" convolution with relu, then 2x2 max pooling. Data is height x width x channels. */
function convPool(input, size, { kernel, bias, channels, filters }) {
  const full = new Float32Array(size * size * filters);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const out = (y * size + x) * filters;
      for (let f = 0; f < filters; f++) full[out + f] = bias[f];
      for (let ky = 0; ky < 5; ky++) {
        const iy = y + ky - 2;
        if (iy < 0 || iy >= size) continue;
        for (let kx = 0; kx < 5; kx++) {
          const ix = x + kx - 2;
          if (ix < 0 || ix >= size) continue;
          for (let c = 0; c < channels; c++) {
            const value = input[(iy * size + ix) * channels + c];
            if (value === 0) continue;
            const k = ((ky * 5 + kx) * channels + c) * filters;
            for (let f = 0; f < filters; f++) full[out + f] += value * kernel[k + f];
          }
        }
      }
    }
  }
  const half = size >> 1;
  const pooled = new Float32Array(half * half * filters); // zeros, so max() below also applies relu
  for (let y = 0; y < half * 2; y++) {
    for (let x = 0; x < half * 2; x++) {
      const from = (y * size + x) * filters;
      const to = ((y >> 1) * half + (x >> 1)) * filters;
      for (let f = 0; f < filters; f++) if (full[from + f] > pooled[to + f]) pooled[to + f] = full[from + f];
    }
  }
  return pooled;
}

function denseLayer(input, { kernel, bias, inputs, units }) {
  const out = Float32Array.from(bias);
  for (let i = 0; i < inputs; i++) for (let u = 0; u < units; u++) out[u] += input[i] * kernel[i * units + u];
  return out;
}

export function classify({ conv, dense }, grey) {
  let data = grey;
  let size = INPUT;
  for (const layer of conv) {
    data = convPool(data, size, layer);
    size >>= 1;
  }
  const hidden = denseLayer(data, dense[0]).map((v) => Math.max(0, v));
  const logits = denseLayer(hidden, dense[1]);
  const peak = Math.max(...logits);
  const exp = Array.from(logits, (v) => Math.exp(v - peak));
  const sum = exp.reduce((a, b) => a + b);
  return exp.map((v) => v / sum);
}

/** RGBA pixels -> model input, with the same greyscale and bilinear resize OpenCV used. */
export function preprocess({ data, width, height }) {
  const out = new Float32Array(INPUT * INPUT);
  const at = (x, y) => {
    const i = (y * width + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };
  const clamp = (v, max) => Math.max(0, Math.min(max, v));
  for (let y = 0; y < INPUT; y++) {
    const sy = clamp(((y + 0.5) * height) / INPUT - 0.5, height - 1);
    const y0 = Math.floor(sy);
    const y1 = Math.min(y0 + 1, height - 1);
    for (let x = 0; x < INPUT; x++) {
      const sx = clamp(((x + 0.5) * width) / INPUT - 0.5, width - 1);
      const x0 = Math.floor(sx);
      const x1 = Math.min(x0 + 1, width - 1);
      const top = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * (sx - x0);
      const bottom = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * (sx - x0);
      out[y * INPUT + x] = (top + (bottom - top) * (sy - y0)) / 255;
    }
  }
  return out;
}
