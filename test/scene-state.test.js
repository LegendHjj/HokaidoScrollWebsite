import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LAST, chapterPose, clamp01, crossing, follow, forestPose, gatePose,
  pair, sceneLayout, towerPose, trainPose,
} from '../src/scene-state.js';
import { consumeTrailDistance, projectPointerToPlane } from '../src/experience.js';

test('clamp01 keeps progress inside the scroll range', () => {
  assert.equal(clamp01(-0.4), 0);
  assert.equal(clamp01(0.35), 0.35);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

const sizes = [
  [320, 568], [390, 844], [768, 1024], [1024, 768], [1440, 900],
  [1672, 941], [1920, 1080], [2560, 1080], [3840, 1080],
];
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≈ ${expected}`);

test('every anchor has a fully revealed landscape and title despite scroll rounding', () => {
  for (let i = 0; i <= LAST; i++) {
    for (const rounding of [-.001, 0, .001]) {
      const frame = crossing(i + rounding);
      assert.equal(frame.index, i);
      assert.equal(frame.sweep, i === frame.lower ? 0 : 1);
      assert.equal(chapterPose(rounding, i).opacity, 1);
    }
  }
});

test('scrolling either way follows the same continuous reveal without overlapping titles', () => {
  assert.equal(crossing(-1).index, 0);
  assert.equal(crossing(10).index, LAST);
  for (let i = 0; i < LAST; i++) {
    let previous = 0;
    for (let j = 0; j <= 1000; j++) {
      const t = j / 1000;
      const { sweep, index, progress } = pair(i, i + 1, t);
      assert.ok(sweep >= previous && sweep - previous < .004);
      assert.equal(index, t < .5 ? i : i + 1);
      const reverse = crossing(i + 1 - (1 - t));
      near(reverse.progress, progress);
      // At a shared anchor the next pair starts at 0 as the last reaches 1.
      near(reverse.lower + reverse.sweep, i + sweep);
      const out = chapterPose(t, i);
      const incoming = chapterPose(t - 1, i + 1);
      assert.equal(out.opacity * incoming.opacity, 0);
      if (t < .04 || t > .96) assert.equal(out.opacity + incoming.opacity, 1);
      previous = sweep;
    }
    assert.equal(previous, 1);
  }
});

test('shortcuts only show the requested endpoints', () => {
  assert.equal(pair(0, 5, .45).index, 0);
  assert.equal(pair(0, 5, .55).index, 5);
  assert.equal(pair(1, 4, 1).progress, 4);
});

test('scroll easing has the same response at 30, 60 and 120 Hz and settles completely', () => {
  const reference = follow(0, 0, 1, 200);
  for (const fps of [30, 60, 120]) {
    let position = 0;
    let velocity = 0;
    for (let frame = 0; frame < fps / 5; frame++) {
      ({ position, velocity } = follow(position, velocity, 1, 1000 / fps));
    }
    near(position, reference.position);
    near(velocity, reference.velocity);
    assert.ok(position > .9 && position < 1);
    assert.deepEqual(follow(position, velocity, 1, 1000), { position: 1, velocity: 0 });
  }
});

test('a change in scroll direction preserves velocity, brakes and returns to rest', () => {
  const moving = follow(0, 0, 1, 48);
  assert.deepEqual(follow(moving.position, moving.velocity, 0, 0), moving);
  const braking = follow(moving.position, moving.velocity, 0, 8);
  assert.ok(braking.position > moving.position && braking.velocity < moving.velocity);
  const returning = follow(braking.position, braking.velocity, 0, 100);
  assert.ok(returning.velocity < 0 && returning.position > 0);
  assert.deepEqual(follow(returning.position, returning.velocity, 0, 1000), { position: 0, velocity: 0 });
});

test('the train travels on the bridge while the camera approaches the tracks', () => {
  for (const [width, height] of sizes) {
    const layout = sceneLayout(width, height);
    const { tracks, railY } = layout;
    const narrow = width / height <= .8;
    near(tracks.top + tracks.height * (narrow ? .705 : .7885), railY);
    assert.ok(railY <= height * .82 + 1e-8);
    const start = trainPose(0, layout);
    const middle = trainPose(.4, layout);
    const end = trainPose(.8, layout);
    assert.ok(start.x > middle.x && middle.x > end.x);
    assert.ok(start.zoom === 1 && middle.zoom > 1 && end.zoom > middle.zoom);
    const front = tracks.width * (narrow ? .251 : .368) + end.x;
    assert.ok(front > width * (narrow ? .08 : .17));
  }
});

test('the tower stands on the avenue and the camera centers on its deck', () => {
  for (const [width, height] of sizes) {
    const layout = sceneLayout(width, height);
    const { avenue, towerX, towerY, deckY } = layout;
    near(avenue.left + avenue.width * .5, towerX);
    const horizon = avenue.top + avenue.height * .721;
    near(horizon, height * .707);
    assert.ok(horizon < towerY);
    const rest = towerPose(0, layout);
    const approach = towerPose(.3, layout);
    const close = towerPose(.55, layout);
    assert.ok(rest.zoom === 1 && approach.zoom > 1 && close.zoom > 2);
    near(towerX + close.x, width / 2);
    near(deckY + close.y, height * .44);
  }
});

test('the gate frames the path, then clears both sides and the top before the next scene', () => {
  for (const [width, height] of sizes) {
    const layout = sceneLayout(width, height);
    const { path, gateX, gateY, gateWidth, gateHeight } = layout;
    near(path.left + path.width * .611, gateX);
    assert.ok(gateY > path.top + path.height * .754);
    const middle = gatePose(.44, layout);
    near(gateX + middle.x, width / 2);
    assert.ok(middle.scale > middle.backgroundScale && middle.y > 0);
    for (let frame = 0; frame <= 80; frame++) {
      const { x, backgroundScale } = gatePose(frame / 100, layout);
      assert.ok(gateX + x + path.width * .389 * backgroundScale >= width - 1e-8);
    }
    const exit = gatePose(.78, layout);
    near(gateX + exit.x, width / 2);
    assert.ok(gateWidth * exit.scale * .4 > width);
    assert.ok(gateY + exit.y - .62 * gateHeight * exit.scale < 0);
    assert.ok(pair(3, 4, .78).sweep < 1);
  }
});

test('the birches move past the camera and disappear before the shrine settles', () => {
  assert.equal(forestPose(-.7).opacity, 0);
  assert.equal(forestPose(0).opacity, 1);
  assert.ok(forestPose(.45).scale > forestPose(0).scale);
  assert.ok(forestPose(.45).y > 0);
  assert.equal(forestPose(.7).opacity, 0);
});

test('projectPointerToPlane maps normalized pointer coordinates into camera space', () => {
  assert.deepEqual(projectPointerToPlane(1, 1, 90, 2, 4), { x: 8, y: 4, z: -4 });
  assert.deepEqual(projectPointerToPlane(0, 0, 42, 1.5, 3.4), { x: 0, y: 0, z: -3.4 });
});

test('consumeTrailDistance emits by movement and preserves unused distance', () => {
  assert.deepEqual(consumeTrailDistance(0.12, 0.01, 0.05, 12), { count: 2, remainder: 0.03 });
  assert.deepEqual(consumeTrailDistance(2, 0, 0.05, 12), { count: 12, remainder: 0 });
});
