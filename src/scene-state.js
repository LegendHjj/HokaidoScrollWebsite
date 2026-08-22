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
  const local = clamp01((clamp01(progress) - 0.15) / 0.2);
  const eased = local * local * (3 - 2 * local);
  return {
    scale: Number((0.84 + eased * 0.24).toFixed(4)),
    x: Number((-1 + eased * 2).toFixed(4)),
    y: Number((5 - eased * 9).toFixed(4)),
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
