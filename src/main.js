import './styles.css';
import { createExperience } from './experience.js';
import { CHAPTER_STARTS, clamp01, getChapterState, getChapterVisibility, getSapporoTowerMotion, getToriiMotion, smoothRange } from './scene-state.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = document.querySelector('#loader');
const loaderLine = document.querySelector('#loader-line');
const loaderPercent = document.querySelector('#loader-percent');
const images = [...document.images].filter((image) => !image.closest('.loader'));
let loadedAssets = 0;

const assetPromises = images.map((image) => new Promise((resolve) => {
  const complete = () => {
    loadedAssets += 1;
    const percent = Math.round((loadedAssets / images.length) * 100);
    loaderPercent.textContent = percent;
    loaderLine.style.width = `${percent}%`;
    resolve();
  };
  if (image.complete) complete();
  else {
    image.addEventListener('load', complete, { once: true });
    image.addEventListener('error', complete, { once: true });
  }
}));

let experience;
try {
  if (!reducedMotion) experience = createExperience(document.querySelector('#webgl'), { reducedMotion });
} catch (error) {
  document.body.classList.add('no-webgl');
  console.warn('WebGL atmosphere unavailable; using cinematic image fallback.', error);
}

Promise.all(assetPromises).then(() => {
  loaderPercent.textContent = '100';
  loaderLine.style.width = '100%';
  requestAnimationFrame(() => {
    document.body.classList.add('is-ready');
    loader.setAttribute('aria-hidden', 'true');
  });
});

const plates = [...document.querySelectorAll('.scene-plate')];
const chapters = [...document.querySelectorAll('.chapter')];
const navLinks = [...document.querySelectorAll('[data-nav]')];
const progressLine = document.querySelector('#progress-line');
const currentChapter = document.querySelector('#current-chapter');
const sapporoTower = document.querySelector('#sapporo-tower');
const forest = document.querySelector('#forest');
const birch = document.querySelector('#birch');
const odori = document.querySelector('#odori');
const torii = document.querySelector('#torii');
const snowVeil = document.querySelector('.scene__snow-veil');
const cursorRing = document.querySelector('#cursor-ring');
const cursorDot = document.querySelector('#cursor-dot');
const menuToggle = document.querySelector('#menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');

let targetProgress = 0;
let progress = 0;
let pointerX = 0;
let pointerY = 0;
let pointerActive = false;
let pageVisible = true;

const readScroll = () => {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  targetProgress = clamp01(range ? window.scrollY / range : 0);
};

window.addEventListener('scroll', readScroll, { passive: true });
window.addEventListener('resize', () => { readScroll(); experience?.resize(); }, { passive: true });
window.addEventListener('pointermove', (event) => {
  pointerX = event.clientX / window.innerWidth - .5;
  pointerY = event.clientY / window.innerHeight - .5;
  pointerActive = true;
  cursorRing.style.transform = `translate3d(${event.clientX - cursorRing.offsetWidth / 2}px,${event.clientY - cursorRing.offsetHeight / 2}px,0)`;
  cursorDot.style.transform = `translate3d(${event.clientX - 1}px,${event.clientY - 1}px,0)`;
}, { passive: true });

document.querySelectorAll('a, button').forEach((element) => {
  element.addEventListener('pointerenter', () => cursorRing.classList.add('is-hovering'));
  element.addEventListener('pointerleave', () => cursorRing.classList.remove('is-hovering'));
});

document.addEventListener('visibilitychange', () => { pageVisible = !document.hidden; });
document.querySelector('#restart').addEventListener('click', () => {
  history.replaceState(null, '', '#chapter-00');
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
});

menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.querySelector('.sr-only').textContent = open ? 'Close chapter menu' : 'Open chapter menu';
  mobileNav.classList.toggle('is-open', open);
});

mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.querySelector('.sr-only').textContent = 'Open chapter menu';
  mobileNav.classList.remove('is-open');
}));

let previousTime = 0;
const animate = (time) => {
  const elapsed = previousTime ? Math.min(time - previousTime, 64) : 16.67;
  previousTime = time;
  progress += (targetProgress - progress) * (reducedMotion ? 1 : 1 - Math.exp(-elapsed / 120));
  const state = getChapterState(progress);
  const weights = Array.from({ length: 6 }, (_, index) => getChapterVisibility(progress, index));
  const lookX = reducedMotion ? 0 : pointerX;
  const lookY = reducedMotion ? 0 : pointerY;

  progressLine.style.transform = `scaleY(${progress})`;
  currentChapter.textContent = String(state.index).padStart(2, '0');
  navLinks.forEach((link) => link.classList.toggle('is-active', Number(link.dataset.nav) === state.index));

  chapters.forEach((chapter, index) => {
    const start = CHAPTER_STARTS[index];
    const end = CHAPTER_STARTS[index + 1];
    const textStart = start + (index === 2 || index === 4 ? .05 : 0);
    const opacity = (index === 0 ? 1 : smoothRange(progress, textStart, textStart + .018)) *
      (index === 5 ? 1 : 1 - smoothRange(progress, end - .09, end - .035));
    const content = chapter.querySelector('.chapter__content');
    content.style.opacity = reducedMotion ? Number(state.index === index) : opacity;
    content.style.transform = reducedMotion ? 'none' : `translate3d(0,${(1 - opacity) * -22}px,0)`;
    chapter.inert = state.index !== index || (!reducedMotion && opacity < .1);
    content.style.visibility = state.index === index || opacity > .01 ? 'visible' : 'hidden';
  });

  plates.forEach((plate) => {
    const depth = Number(plate.dataset.depth);
    const strength = Number(plate.dataset.strength || 1);
    const index = Number(plate.dataset.chapter);
    const travel = smoothRange(progress, CHAPTER_STARTS[index] - .045, index === 4 ? 1 : CHAPTER_STARTS[index + 1] + .035);
    // The incoming plate covers an opaque outgoing plate, avoiding a black dip.
    const reveal = index === 0 ? 1 : smoothRange(progress, CHAPTER_STARTS[index] - .035, CHAPTER_STARTS[index] + .015);
    const retire = index === 4 ? 1 : 1 - smoothRange(progress, CHAPTER_STARTS[index + 1] + .015, CHAPTER_STARTS[index + 1] + .025);
    plate.style.opacity = reveal * retire * strength;
    plate.style.transform = reducedMotion ? 'none' : `translate3d(${lookX * depth * 34}px,${lookY * depth * 22 - travel * 12}px,0) scale(${1.035 + travel * .24})`;
    if (index === 4) plate.style.filter = `saturate(.8) brightness(${.82 + smoothRange(progress, .85, 1) * .43})`;
  });

  const towerMotion = getSapporoTowerMotion(reducedMotion ? 0.25 : progress);
  sapporoTower.style.opacity = reducedMotion ? weights[1] : towerMotion.opacity;
  sapporoTower.style.transform = `translate3d(calc(${towerMotion.x}vw + ${lookX * 10}px),calc(${towerMotion.y}vh + ${lookY * 6}px),0) scale(${towerMotion.scale})`;
  const cityPassage = reducedMotion ? 0 : smoothRange(progress, .22, .375);
  const cityVisibility = smoothRange(progress, .1, .16) * (1 - smoothRange(progress, .33, .385));
  odori.style.opacity = cityVisibility * .8;
  odori.style.transform = `translate3d(${lookX * 22}px,${cityPassage * 46}vh,0) scale(${1.04 + cityPassage * 1.7})`;
  const forestTravel = reducedMotion ? 0 : smoothRange(progress, .35, .59);
  const forestVisibility = smoothRange(progress, .31, .39) * (1 - smoothRange(progress, .57, .62));
  forest.style.opacity = forestVisibility * .86;
  forest.style.transform = `translate3d(${lookX * 26}px,${forestTravel * 20}vh,0) scale(${1.02 + forestTravel * 1.5})`;
  const finalTrees = smoothRange(progress, .775, .825) * (1 - smoothRange(progress, .925, .975));
  const birchTravel = progress < .7 ? forestTravel : reducedMotion ? 0 : smoothRange(progress, .8, .97);
  birch.style.opacity = Math.max(forestVisibility, finalTrees) * .68;
  birch.style.transform = `translate3d(${lookX * 36}px,${birchTravel * 26}vh,0) scale(${1.08 + birchTravel * 2.1})`;
  const gateMotion = getToriiMotion(reducedMotion ? .59 : progress);
  torii.style.opacity = reducedMotion ? weights[3] : gateMotion.opacity;
  torii.style.transform = `translate3d(calc(${gateMotion.x}vw + ${lookX * 16}px),calc(${gateMotion.y}vh + ${lookY * 8}px),0) scale(${gateMotion.scale})`;
  const gust = smoothRange(progress, .305, .35) * (1 - smoothRange(progress, .35, .415));
  snowVeil.style.opacity = reducedMotion ? 0 : gust * .38;

  if (pageVisible) experience?.update(progress, time, pointerX * 2, pointerY * -2, pointerActive);
  requestAnimationFrame(animate);
};

readScroll();
progress = targetProgress;
requestAnimationFrame(animate);
