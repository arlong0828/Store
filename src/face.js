import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { FACE, alignment, largestFace, normalize } from './face-math.js';

const DETECT = 640; // YuNet's fixed input size
ort.env.wasm.numThreads = 1; // threads would need special cross-origin headers
ort.env.wasm.wasmPaths = { wasm: wasmUrl };

let models;
export function loadFaceModels() {
  models ??= Promise.all(['yunet', 'sface-int8'].map((name) => ort.InferenceSession.create(`/models/${name}.onnx`, { logSeverityLevel: 3 })))
    .catch((error) => {
      models = undefined;
      throw error;
    });
  return models;
}

/** Canvas -> planar float tensor. YuNet wants BGR, SFace RGB, both 0..255. */
function tensor(context, size, channels) {
  const { data } = context.getImageData(0, 0, size, size);
  const out = new Float32Array(3 * size * size);
  for (let i = 0; i < size * size; i++) for (let c = 0; c < 3; c++) out[c * size * size + i] = data[i * 4 + channels[c]];
  return new ort.Tensor('float32', out, [1, 3, size, size]);
}

function blank(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Face fingerprint of the largest face in an image or canvas, or null when there is none. */
export async function embed(source) {
  const [detector, recognizer] = await loadFaceModels();
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const scale = DETECT / Math.max(width, height);
  const whole = blank(DETECT);
  whole.drawImage(source, 0, 0, width * scale, height * scale);
  const face = largestFace(await detector.run({ [detector.inputNames[0]]: tensor(whole, DETECT, [2, 1, 0]) }), DETECT);
  if (!face) return null;

  const crop = blank(FACE);
  crop.imageSmoothingQuality = 'high';
  crop.setTransform(...alignment(face.points.map(([x, y]) => [x / scale, y / scale])));
  crop.drawImage(source, 0, 0);
  const result = await recognizer.run({ [recognizer.inputNames[0]]: tensor(crop, FACE, [0, 1, 2]) });
  return normalize(result[recognizer.outputNames[0]].data);
}
