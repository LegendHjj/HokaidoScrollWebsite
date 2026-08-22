import './styles.css';
import { createExperience } from './experience.js';
import { clamp01, getChapterState, getChapterVisibility, getSapporoTowerMotion } from './scene-state.js';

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
const lanterns = document.querySelector('#lanterns');
const sakura = document.querySelector('#sakura');
const petals = document.querySelector('#petals');
const aurora = document.querySelector('.scene__aurora');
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

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => entry.target.querySelector('.chapter__content')?.classList.toggle('is-visible', entry.isIntersecting));
}, { threshold: .3 });
chapters.forEach((chapter) => observer.observe(chapter));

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
document.querySelector('#restart').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));

menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.querySelector('.sr-only').textContent = open ? 'Close chapter menu' : 'Open chapter menu';
  mobileNav.classList.toggle('is-open', open);
});

mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', 'false');
  mobileNav.classList.remove('is-open');
}));

const animate = (time) => {
  progress += (targetProgress - progress) * (reducedMotion ? 1 : .065);
  const state = getChapterState(progress);
  const weights = Array.from({ length: 6 }, (_, index) => getChapterVisibility(progress, index));
  const depthY = (progress - .5) * 18;

  progressLine.style.transform = `scaleY(${progress})`;
  currentChapter.textContent = String(state.index).padStart(2, '0');
  navLinks.forEach((link) => link.classList.toggle('is-active', Number(link.dataset.nav) === state.index));

  plates.forEach((plate) => {
    const depth = Number(plate.dataset.depth);
    const strength = Number(plate.dataset.strength || 1);
    plate.style.opacity = weights[Number(plate.dataset.chapter)] * strength;
    plate.style.transform = `translate3d(${pointerX * depth * 34}px,${pointerY * depth * 22 + depthY * depth}px,0) scale(${1.045 + depth * .1})`;
  });

  const towerMotion = getSapporoTowerMotion(reducedMotion ? 0.25 : progress);
  sapporoTower.style.opacity = weights[1] * .88;
  sapporoTower.style.transform = `translate3d(calc(${towerMotion.x}vw + ${pointerX * 10}px),calc(${towerMotion.y}vh + ${pointerY * 6}px),0) scale(${towerMotion.scale})`;
  odori.style.opacity = weights[1] * .84;
  odori.style.transform = `translate3d(${pointerX * 22}px,${pointerY * 10}px,0) scale(1.04)`;
  lanterns.style.opacity = weights[1] * .48;
  lanterns.style.transform = `translate3d(${pointerX * 31}px,${pointerY * 18}px,0) scale(1.05)`;
  forest.style.opacity = weights[2] * .88;
  forest.style.transform = `translate3d(${pointerX * 26}px,${pointerY * 16 + (state.index === 2 ? state.localProgress * 12 : 0)}px,0) scale(1.06)`;
  birch.style.opacity = Math.max(weights[2] * .72, weights[3] * .2);
  birch.style.transform = `translate3d(${pointerX * 36}px,${pointerY * 19}px,0) scale(1.08)`;
  sakura.style.opacity = weights[3] * .94;
  sakura.style.transform = `translate3d(${pointerX * 42 + (1 - weights[3]) * 60}px,${pointerY * 24}px,0) scale(1.03)`;
  petals.style.opacity = weights[3] * .24;
  petals.style.transform = `translate3d(${pointerX * 50 + state.localProgress * 22}px,${pointerY * 25 - state.localProgress * 12}px,0) rotate(${state.localProgress * 1.5}deg)`;
  aurora.style.opacity = weights[4] * .46;

  if (pageVisible) experience?.update(progress, time, pointerX * 2, pointerY * -2, pointerActive);
  requestAnimationFrame(animate);
};

readScroll();
progress = targetProgress;
requestAnimationFrame(animate);
