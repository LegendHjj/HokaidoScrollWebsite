export const CHAPTER_STARTS = [0, 0.15, 0.35, 0.55, 0.72, 0.88, 1];
const SCROLL_BOUNDARY_TOLERANCE = 0.0005;

export function clamp01(value) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function getChapterState(progress) {
  const value = clamp01(progress);
  const nextIndex = CHAPTER_STARTS.findIndex(
    (start, current) => value < CHAPTER_STARTS[current + 1] - SCROLL_BOUNDARY_TOLERANCE,
  );
  const index = nextIndex === -1 ? CHAPTER_STARTS.length - 2 : nextIndex;
  const start = CHAPTER_STARTS[index];
  const end = CHAPTER_STARTS[index + 1];

  return {
    index,
    localProgress: Number(clamp01((value - start) / (end - start)).toFixed(10)),
  };
}

export function getChapterVisibility(progress, index, fade = 0.045) {
  const value = clamp01(progress);
  const start = CHAPTER_STARTS[index];
  const end = CHAPTER_STARTS[index + 1];

  if (value < start - fade || value > end) return 0;
  if (value < start) return (value - start + fade) / fade;
  if (index < CHAPTER_STARTS.length - 2 && value > end - fade) {
    return (end - value) / fade;
  }
  return 1;
}

export function getSapporoTowerMotion(progress) {
  const arrival = smoothRange(progress, 0.08, 0.19);
  const passage = smoothRange(progress, 0.245, 0.395);
  const scale = (0.38 + arrival * 0.62) / (1 - passage * 0.94);
  return {
    scale,
    x: -16 - passage * scale * 10,
    y: -10 * passage,
    opacity: smoothRange(progress, 0.065, 0.14) * (1 - smoothRange(progress, 0.375, 0.405)),
  };
}

export function smoothRange(progress, start, end) {
  const value = clamp01((clamp01(progress) - start) / (end - start));
  return value * value * (3 - 2 * value);
}

export function getToriiMotion(progress) {
  const arrival = smoothRange(progress, 0.46, 0.57);
  const passage = smoothRange(progress, 0.635, 0.775);
  return {
    scale: (0.42 + arrival * 0.52) / (1 - passage * 0.88),
    x: 17 * (1 - passage),
    y: 3 - passage * 8,
    opacity: smoothRange(progress, 0.465, 0.535) * (1 - smoothRange(progress, 0.765, 0.79)),
  };
}

export function interpolateKeyframes(progress, keyframes) {
  const value = clamp01(progress);
  const upperIndex = keyframes.findIndex(({ at }) => value <= at);

  if (upperIndex <= 0) return keyframes[0].value;
  if (upperIndex === -1) return keyframes.at(-1).value;

  const lower = keyframes[upperIndex - 1];
  const upper = keyframes[upperIndex];
  const mix = (value - lower.at) / (upper.at - lower.at);

  return lower.value + (upper.value - lower.value) * mix;
}
