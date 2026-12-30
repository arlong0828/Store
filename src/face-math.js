// The parts of face recognition around the two neural networks. Follows OpenCV's
// FaceDetectorYN and FaceRecognizerSF so the original match threshold still applies.
export const MATCH_THRESHOLD = 0.363;
export const FACE = 112;
// Where SFace expects right eye, left eye, nose, right and left mouth corner in a 112x112 crop.
const TEMPLATE = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];

/** Largest face in YuNet's output, as { size, points: [x, y][5] }, or null. */
export function largestFace(outputs, inputSize, minScore = 0.8) {
  let best = null;
  for (const stride of [8, 16, 32]) {
    const [cls, obj, bbox, kps] = ['cls', 'obj', 'bbox', 'kps'].map((name) => outputs[`${name}_${stride}`].data);
    const columns = inputSize / stride;
    for (let i = 0; i < cls.length; i++) {
      const clamp = (v) => Math.min(1, Math.max(0, v));
      if (Math.sqrt(clamp(cls[i]) * clamp(obj[i])) < minScore) continue;
      const size = Math.exp(bbox[i * 4 + 2]) * Math.exp(bbox[i * 4 + 3]) * stride * stride;
      if (best && size <= best.size) continue;
      const column = i % columns;
      const row = Math.floor(i / columns);
      const points = Array.from({ length: 5 }, (_, k) => [
        (kps[i * 10 + k * 2] + column) * stride,
        (kps[i * 10 + k * 2 + 1] + row) * stride,
      ]);
      best = { size, points };
    }
  }
  return best;
}

/** Least-squares rotation + scale + shift onto the template, as canvas setTransform arguments. */
export function alignment(points) {
  const mean = (list, axis) => list.reduce((sum, p) => sum + p[axis], 0) / list.length;
  const [px, py, tx, ty] = [mean(points, 0), mean(points, 1), mean(TEMPLATE, 0), mean(TEMPLATE, 1)];
  let a = 0;
  let b = 0;
  let norm = 0;
  points.forEach(([x, y], i) => {
    const [dx, dy, ex, ey] = [x - px, y - py, TEMPLATE[i][0] - tx, TEMPLATE[i][1] - ty];
    a += dx * ex + dy * ey;
    b += dx * ey - dy * ex;
    norm += dx * dx + dy * dy;
  });
  a /= norm;
  b /= norm;
  return [a, b, -b, a, tx - a * px + b * py, ty - b * px - a * py];
}

export function normalize(vector) {
  const length = Math.hypot(...vector);
  return Array.from(vector, (v) => v / length);
}

/** Best match among members, or null when nobody is close enough. */
export function findMember(embedding, members, threshold = MATCH_THRESHOLD) {
  let best = { score: -1, member: null };
  for (const member of members) {
    for (const stored of member.embeddings) {
      const score = stored.reduce((sum, v, i) => sum + v * embedding[i], 0);
      if (score > best.score) best = { score, member };
    }
  }
  return best.score >= threshold ? best : null;
}
