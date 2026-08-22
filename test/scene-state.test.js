import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp01,
  getChapterState,
  getChapterVisibility,
  getSapporoTowerMotion,
  interpolateKeyframes,
} from '../src/scene-state.js';
import { consumeTrailDistance, projectPointerToPlane } from '../src/experience.js';

test('clamp01 keeps progress inside the scroll range', () => {
  assert.equal(clamp01(-0.4), 0);
  assert.equal(clamp01(0.35), 0.35);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('getChapterVisibility completes the previous crossfade at a chapter boundary', () => {
  assert.equal(getChapterVisibility(0.72, 3), 0);
  assert.equal(getChapterVisibility(0.72, 4), 1);
  assert.ok(getChapterVisibility(0.7, 3) > 0 && getChapterVisibility(0.7, 3) < 1);
  assert.ok(getChapterVisibility(0.7, 4) > 0 && getChapterVisibility(0.7, 4) < 1);
});

test('getChapterState maps global progress to the requested chapter ranges', () => {
  assert.deepEqual(getChapterState(0), { index: 0, localProgress: 0 });
  assert.deepEqual(getChapterState(0.2), { index: 1, localProgress: 0.25 });
  assert.deepEqual(getChapterState(0.3498), { index: 2, localProgress: 0 });
  assert.deepEqual(getChapterState(0.55), { index: 3, localProgress: 0 });
  assert.deepEqual(getChapterState(1), { index: 5, localProgress: 1 });
});

test('interpolateKeyframes blends neighboring values and clamps its ends', () => {
  const keyframes = [
    { at: 0, value: 10 },
    { at: 0.5, value: 20 },
    { at: 1, value: 0 },
  ];

  assert.equal(interpolateKeyframes(-1, keyframes), 10);
  assert.equal(interpolateKeyframes(0.25, keyframes), 15);
  assert.equal(interpolateKeyframes(0.75, keyframes), 10);
  assert.equal(interpolateKeyframes(2, keyframes), 0);
});

test('projectPointerToPlane maps normalized pointer coordinates into camera space', () => {
  assert.deepEqual(projectPointerToPlane(1, 1, 90, 2, 4), { x: 8, y: 4, z: -4 });
  assert.deepEqual(projectPointerToPlane(0, 0, 42, 1.5, 3.4), { x: 0, y: 0, z: -3.4 });
});

test('consumeTrailDistance emits by movement and preserves unused distance', () => {
  assert.deepEqual(consumeTrailDistance(0.12, 0.01, 0.05, 12), { count: 2, remainder: 0.03 });
  assert.deepEqual(consumeTrailDistance(2, 0, 0.05, 12), { count: 12, remainder: 0 });
});

test('getSapporoTowerMotion eases the tower forward through its chapter', () => {
  assert.deepEqual(getSapporoTowerMotion(0.15), { scale: 0.84, x: -1, y: 5 });
  assert.deepEqual(getSapporoTowerMotion(0.25), { scale: 0.96, x: 0, y: 0.5 });
  assert.deepEqual(getSapporoTowerMotion(0.35), { scale: 1.08, x: 1, y: -4 });
  assert.deepEqual(getSapporoTowerMotion(1), { scale: 1.08, x: 1, y: -4 });
});
