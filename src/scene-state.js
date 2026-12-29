export const LAST = 5;

export function clamp01(value) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function smoothRange(value, start, end) {
  const x = clamp01((value - start) / (end - start));
  return x * x * (3 - 2 * x);
}

// Critically damped tracking. A wheel notch builds speed instead of starting
// with the largest step. Keep velocity between frames, including reversals.
export function follow(current, velocity, target, elapsed) {
  const omega = 1 / 48;
  const decay = Math.exp(-omega * elapsed);
  const offset = current - target;
  const impulse = (velocity + omega * offset) * elapsed;
  const next = target + (offset + impulse) * decay;
  const speed = (velocity - omega * impulse) * decay;
  if (Math.abs(next - target) < .0001 && Math.abs(speed) < .000002) {
    return { position: target, velocity: 0 };
  }
  return { position: next, velocity: speed };
}

export function crossing(position) {
  const value = clamp01(position / LAST) * LAST;
  const lower = Math.min(Math.floor(value), LAST - 1);
  return pair(lower, lower + 1, value - lower);
}

export function pair(lower, upper, fraction) {
  // Give the train and tower a clear approach before the next scene opens.
  const start = [.27, .34, .16, .38, .16][lower];
  return {
    lower, upper, fraction,
    index: fraction < .5 ? lower : upper,
    progress: lower + (upper - lower) * fraction,
    sweep: smoothRange(fraction, start, lower === 3 ? .81 : .85),
  };
}

export function chapterPose(distance, index) {
  const enter = smoothRange(-distance, 0, .86);
  const exit = smoothRange(distance, 0, .86);
  const zoom = 1.08 + (index === 5 ? .18 : .26) * exit - .08 * enter;
  const away = Math.abs(distance);
  const opening = index === 0;
  const approaching = distance > 0 && (index === 1 || index === 3);
  const opacity = opening ? 1 - smoothRange(away, .045, .34)
    : approaching ? 1 - smoothRange(away, .08, index === 3 ? .30 : .385)
    : 1 - smoothRange(away, .14, .5);
  const lift = Math.sign(distance) * smoothRange(away, 0, opening ? .42 : .58);
  // Make room for the tower and the left gatepost as they approach the camera.
  const slide = approaching ? (index === 1 ? 6 : -6) * smoothRange(away, 0, .4) : 0;
  return { zoom, opacity, lift, slide };
}

// Cover a viewport while pinning a point in the photograph to a point on
// screen. Unlike object-position, this also works when neither axis has slack.
function pinPhoto(width, height, u, v, x, y) {
  const aspect = 1672 / 941;
  const h = Math.max(y / v, (height - y) / (1 - v), x / (u * aspect), (width - x) / ((1 - u) * aspect));
  return { width: h * aspect, height: h, left: x - u * h * aspect, top: y - v * h };
}

export function sceneLayout(width, height) {
  const aspect = width / height;
  const portrait = aspect <= 1;
  const narrow = aspect <= .8;
  const railAspect = narrow ? 852 / 1846 : 1672 / 941;
  const railWidth = Math.max(width, height * railAspect);
  const railHeight = railWidth / railAspect;
  const railLine = railHeight * (narrow ? .705 : .7885);
  // Keep the tracks above the controls even on ultrawide displays.
  const top = Math.min((height - railHeight) * (narrow && aspect >= .6 ? .62 : .44), height * .82 - railLine);
  const tracks = { width: railWidth, height: railHeight, left: (width - railWidth) / 2, top };

  const towerX = width * (portrait ? .5 : .355);
  const towerY = height * .755;
  const towerHeight = height * (portrait ? .38 : .655);
  const gateX = width * (portrait ? .5 : .68);
  const gateY = height * (portrait ? .85 : .9);
  const gateWidth = portrait ? Math.min(width * 1.06, height * .75) : Math.min(width * .56, height * 1.06);
  const gateHeight = gateWidth * 2 / 3;
  return {
    width, height, tracks,
    railY: top + railLine,
    trainRun: Math.min(railWidth * .137, width * (portrait ? .085 : .14)),
    trainZoom: portrait ? 1.62 : 2.14,
    // Measured vanishing points of Odori's avenue and Maruyama's approach.
    avenue: pinPhoto(width, height, .5, .721, towerX, height * .707),
    towerX, towerY, towerHeight,
    deckY: towerY - towerHeight * .63,
    path: pinPhoto(width, height, .611, .754, gateX, height * .746),
    gateX, gateY, gateWidth, gateHeight,
  };
}

export function trainPose(distance, layout) {
  const approach = smoothRange(distance, 0, .76);
  const run = smoothRange(distance, 0, .74);
  return {
    x: -layout.trainRun * run,
    zoom: 1 + (layout.trainZoom - 1) * approach,
    y: layout.height * .14 * smoothRange(distance, .35, .79),
  };
}

export function towerPose(distance, layout) {
  const approach = smoothRange(distance, 0, .83);
  const aim = smoothRange(distance, 0, .55);
  return {
    zoom: 1 / (1 - .73 * approach),
    x: (layout.width / 2 - layout.towerX) * aim,
    y: (layout.height * .44 - layout.deckY) * aim,
  };
}

export function gatePose(distance, layout) {
  const { width, height, gateX, gateWidth, gateHeight } = layout;
  // Perspective projection at two depths. The opening is ~40% of the gate
  // width. Continue until BOTH pillars and the lintel have cleared the screen.
  const farScale = Math.max(2.8 * width / gateWidth, 2.35 * height / gateHeight);
  const travel = (1 - 1 / farScale) * smoothRange(distance, 0, .78);
  const scale = 1 / (1 - travel);
  const x = (width / 2 - gateX) * smoothRange(distance, 0, .44);
  return {
    scale, x,
    y: gateHeight * .17 * (scale - 1),
    backgroundScale: 1 / (1 - .49 * travel),
  };
}

export function forestPose(distance) {
  const enter = smoothRange(distance, -.68, 0);
  const pass = smoothRange(distance, 0, .82);
  const opacity = smoothRange(distance, -.61, -.26) * (1 - smoothRange(distance, .36, .68));
  return { opacity, y: 17 * pass, scale: 1 + .18 * enter + 1.08 * pass };
}
