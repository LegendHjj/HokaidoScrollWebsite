import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp01,
  getChapterState,
  getChapterVisibility,
  getSapporoTowerMotion,
  getToriiMotion,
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

test('landmarks carry across chapter boundaries and retreat identically on reverse scroll', () => {
  for (const [motion, arrival, boundary, exit] of [
    [getSapporoTowerMotion, .2, .35, .41],
    [getToriiMotion, .59, .72, .8],
  ]) {
    const start = motion(arrival);
    const crossing = motion(boundary);
    assert.equal(start.opacity, 1);
    assert.equal(crossing.opacity, 1, 'landmark must survive its chapter boundary');
    assert.ok(crossing.scale > start.scale * 2, 'crossing must be a substantial forward movement');
    assert.equal(motion(exit).opacity, 0);
    assert.deepEqual(motion(arrival), start, 'reverse scroll is deterministic');
    assert.equal(motion(0).opacity, 0);
    assert.ok(Math.abs(motion(boundary + .0001).scale - crossing.scale) < .05);
    for (let i = 0; i <= 100; i++) {
      const frame = motion(i / 100);
      assert.ok(Object.values(frame).every(Number.isFinite));
      assert.ok(frame.opacity >= 0 && frame.opacity <= 1);
    }
  }
});
