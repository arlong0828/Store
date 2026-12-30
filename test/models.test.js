import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify, parseWeights } from '../src/shoe-model.js';
import { alignment, findMember, largestFace } from '../src/face-math.js';

test('shoe weights load and give probabilities', () => {
  const file = readFileSync(new URL('../public/models/shoes.bin', import.meta.url));
  const weights = parseWeights(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const scores = classify(weights, new Float32Array(10000).fill(0.5));
  assert.equal(scores.length, 10);
  assert.ok(Math.abs(scores.reduce((a, b) => a + b) - 1) < 1e-6);
  assert.throws(() => parseWeights(new ArrayBuffer(16)));
});

test('alignment undoes rotation, scale and shift', () => {
  const template = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
  const [cos, sin] = [Math.cos(0.4) * 3, Math.sin(0.4) * 3];
  const moved = template.map(([x, y]) => [cos * x - sin * y + 200, sin * x + cos * y - 50]);
  const [a, b, c, d, e, f] = alignment(moved);
  moved.forEach(([x, y], i) => {
    assert.ok(Math.abs(a * x + c * y + e - template[i][0]) < 1e-6);
    assert.ok(Math.abs(b * x + d * y + f - template[i][1]) < 1e-6);
  });
});

test('picks the largest confident face', () => {
  const outputs = {};
  for (const stride of [8, 16, 32]) {
    const cells = (640 / stride) ** 2;
    for (const [name, n] of [['cls', 1], ['obj', 1], ['bbox', 4], ['kps', 10]]) outputs[`${name}_${stride}`] = { data: new Float32Array(cells * n) };
  }
  assert.equal(largestFace(outputs, 640), null);
  for (const [stride, cell] of [[8, 5], [32, 21]]) outputs[`cls_${stride}`].data[cell] = outputs[`obj_${stride}`].data[cell] = 1;
  assert.deepEqual(largestFace(outputs, 640).points[0], [32, 32]); // cell 21 of 20 columns: column 1, row 1
});

test('matches the closest member, and nobody below the threshold', () => {
  const members = [{ name: 'a', embeddings: [[1, 0]] }, { name: 'b', embeddings: [[0, 1]] }];
  assert.equal(findMember([0.6, 0.8], members).member.name, 'b');
  assert.equal(findMember([-1, 0], members), null);
  assert.equal(findMember([1, 0], []), null);
});
