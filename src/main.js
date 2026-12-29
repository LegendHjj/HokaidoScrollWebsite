import {
  LAST, chapterPose, clamp01, crossing, follow, forestPose, gatePose,
  pair, sceneLayout, smoothRange, towerPose, trainPose,
} from './scene-state.js';
import { setupSound } from './sound.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const masks = CSS.supports('mask-image', 'linear-gradient(black, transparent)');
const menu = document.querySelector('#chapters');
const canvas = document.querySelector('#webgl');
const links = [...menu.querySelectorAll('a')];
const rail = document.querySelector('.rail');
const number = document.querySelector('#number');
const chapterLabel = document.querySelector('#place');
const line = document.querySelector('.line i');
const cue = document.querySelector('.cue');
const reveals = document.querySelectorAll('.reveal');
const mist = document.querySelector('.mist');
const railCamera = document.querySelector('.rail-camera');
const tracks = document.querySelector('.tracks');
const train = document.querySelector('#train');
const cityCamera = document.querySelector('.city-camera');
const tower = document.querySelector('#tower');
const forest = document.querySelector('#forest');
const gate = document.querySelector('#gate');
const stops = [...document.querySelectorAll('section')].map((section, index) => {
  const reveal = reveals[index];
  const link = links[index];
  const label = link.lastChild.textContent;
  const dot = document.createElement('a');
  dot.href = link.hash;
  dot.setAttribute('aria-label', label);
  rail.append(dot);
  return {
    section, link, label, dot, reveal, frame: reveal.firstElementChild,
    image: reveal.querySelector('img'), sky: reveal.classList.contains('reveal--sky'),
    story: section.firstElementChild,
    layers: [...reveal.querySelectorAll('img')],
  };
});
const ring = document.createElement('i');
ring.className = 'ring';
rail.append(ring);

let active = -1;
function select(index) {
  if (index === active) return;
  active = index;
  number.textContent = stops[index].link.firstElementChild.textContent;
  chapterLabel.textContent = stops[index].label;
  stops.forEach(({ section, link, dot }, i) => {
    section.inert = i !== index;
    for (const item of [link, dot]) {
      if (i === index) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    }
  });
  cue.hidden = index !== 0;
  // Warm the next layers before they enter the mask, especially on phones.
  for (const neighbor of [stops[index - 1], stops[index + 1]]) {
    if (!neighbor) continue;
    for (const image of neighbor.layers) image.decode().catch(() => {});
    if (neighbor === stops[2]) forest.decode().catch(() => {});
  }
}

let layout;
function place(element, box) {
  for (const [property, value] of Object.entries(box)) element.style[property] = value + 'px';
}

function compose() {
  layout = sceneLayout(innerWidth, innerHeight);
  const { railY, towerX, towerY, towerHeight, deckY, gateX, gateY, gateWidth, path } = layout;
  place(tracks, layout.tracks);
  railCamera.style.transformOrigin = `50% ${railY}px`;
  place(stops[1].image, layout.avenue);
  place(tower, { left: towerX, top: towerY, height: towerHeight });
  cityCamera.style.transformOrigin = `${towerX}px ${deckY}px`;
  place(stops[3].image, path);
  place(gate, { left: gateX, top: gateY, width: gateWidth });
  stops[3].image.style.transformOrigin = '61.1% 75.4%';
}

function revealScene({ reveal, frame, sky }, amount, throughGate) {
  const sweeping = masks && amount < 1 && !throughGate;
  const portal = masks && amount < 1 && throughGate;
  reveal.style.visibility = 'visible';
  reveal.classList.toggle('sweeping', sweeping);
  reveal.classList.toggle('portal', portal);
  reveal.style.opacity = !masks ? amount : portal ? smoothRange(amount, 0, .17) : 1;
  if (portal) {
    // Expand the view through the opening without scaling the aurora with it.
    const radius = .16 + 2.34 * amount * amount;
    reveal.style.transform = `scale(${radius})`;
    frame.style.transform = `scale(${1 / radius})`;
    return;
  }
  // The mask is two viewports tall. Counter its translation in the child
  // using the child's own (single viewport) height as the percentage base.
  const offset = sweeping ? (sky ? -2 + 2 * amount : 1 - 2 * amount) : 0;
  reveal.style.transform = sweeping ? `translate3d(0,${offset * 50}%,0)` : 'none';
  frame.style.transform = sweeping ? `translate3d(0,${-offset * 100}%,0)` : 'none';
}

function paintStop(index, distance, revealAmount, throughGate) {
  const { image, story } = stops[index];
  const { zoom, opacity, lift, slide } = chapterPose(distance, index);
  revealScene(stops[index], revealAmount, throughGate);
  if (index === 0) {
    const pose = trainPose(distance, layout);
    train.style.transform = `translate3d(${pose.x}px,0,0)`;
    railCamera.style.transform = `translate3d(0,${pose.y}px,0) scale(${pose.zoom})`;
    cue.style.opacity = opacity;
  } else if (index === 1) {
    const pose = towerPose(distance, layout);
    cityCamera.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) scale(${pose.zoom})`;
  } else if (index === 3) {
    const pose = gatePose(distance, layout);
    image.style.transform = `translate3d(${pose.x}px,0,0) scale(${pose.backgroundScale})`;
    gate.style.transform = `translate3d(${pose.x}px,${pose.y}px,0) scale(${pose.scale})`;
  } else {
    image.style.transform = `scale(${zoom})`;
  }

  story.style.visibility = opacity ? 'visible' : 'hidden';
  story.style.opacity = opacity;
  const shift = layout.width > layout.height ? slide : 0;
  const rise = index === 0 ? 16 : 7;
  story.style.transform = `translate3d(${shift}vw,${-lift * rise}vh,0) scale(${1 + lift * .055})`;
  if (index === 2) {
    const pose = forestPose(distance);
    forest.style.visibility = pose.opacity ? 'visible' : 'hidden';
    forest.style.opacity = pose.opacity;
    forest.style.transform = `translate3d(0,${pose.y}vh,0) scale(${pose.scale})`;
  }
}

let showing = [];
let weather;
function paint({ lower, upper, fraction, sweep, index, progress }) {
  select(index);
  const visible = reduced.matches || sweep === 0 || sweep === 1 ? [index] : [lower, upper];
  for (const i of showing) {
    if (visible.includes(i)) continue;
    const { reveal, story } = stops[i];
    reveal.style.visibility = 'hidden';
    story.style.visibility = 'hidden';
    if (i === 2) forest.style.visibility = 'hidden';
  }
  showing = visible;

  for (const i of visible) {
    const distance = i === lower ? fraction : fraction - 1;
    paintStop(i, reduced.matches ? 0 : distance, reduced.matches || i === lower ? 1 : sweep, lower === 3 && i === upper);
  }

  const gust = 4 * sweep * (1 - sweep);
  const fromSky = stops[upper].sky;
  mist.style.opacity = gust * (lower === 3 ? .23 : upper === 2 ? .85 : .45);
  mist.style.transform = `translate3d(0,${(sweep - .5) * (fromSky ? 80 : -80)}%,0)`;
  const marker = reduced.matches ? index : progress;
  ring.style.transform = `translate3d(0,calc(var(--interval) * ${marker}),0)`;
  line.style.transform = `scaleX(${(marker + 1) / stops.length})`;
  weather = { lower, upper, sweep, gust, progress };
}

// The real section offsets are also the hash targets. Measure only on resize,
// so mobile toolbar changes and subpixel section heights can't skew the route.
let step;
let target;
let position;
let velocity = 0;
let flight;
let lastTime;
let request;
let atmosphere;
const pointer = { x: 0, y: 0, active: false };
const schedule = () => { request ??= requestAnimationFrame(tick); };
function scrollPosition() {
  const value = clamp01(scrollY / (step * LAST)) * LAST;
  // An anchor is rounded to a physical pixel when scrolled into view.
  return Math.abs(value - Math.round(value)) * step < 1 ? Math.round(value) : value;
}

function measure() {
  compose();
  const nextStep = stops[LAST].section.offsetTop / LAST;
  if (step && step !== nextStep) {
    window.scrollTo({ top: nextStep * target, behavior: 'instant' });
  }
  step = nextStep;
  target = scrollPosition();
  if (position === undefined || reduced.matches) {
    flight = null;
    velocity = 0;
    position = target;
  }
  if (!flight) paint(crossing(position));
  atmosphere?.resize();
  schedule();
}

function tick(time) {
  request = null;
  if (document.hidden || menu.open) {
    lastTime = undefined;
    return;
  }
  const dt = lastTime ? Math.min(time - lastTime, 64) : 16.67;
  lastTime = time;

  if (flight) {
    const { from, to, queued } = flight;
    flight.elapsed += dt * (queued != null || target !== to ? 3 : 1);
    const t = smoothRange(flight.elapsed, 0, 1550);
    if (Math.abs(to - from) > 1) {
      paint(pair(Math.min(from, to), Math.max(from, to), from < to ? t : 1 - t));
    } else {
      position = from + (to - from) * t;
      paint(crossing(position));
    }
    if (t === 1) {
      position = to;
      flight = null;
      if (queued != null) go(queued);
    }
  } else if (position !== target || velocity) {
    if (reduced.matches) position = target;
    else ({ position, velocity } = follow(position, velocity, target, dt));
    paint(crossing(position));
  }

  const snowing = atmosphere && !canvas.hidden && !reduced.matches;
  if (snowing) atmosphere.update(weather, time, pointer);
  if (flight || position !== target || velocity || snowing) schedule();
  else lastTime = undefined;
}

window.addEventListener('scroll', () => {
  const next = scrollPosition();
  if (next === target) return;
  target = next;
  if (flight) {
    flight.queued = null;
    if (Math.abs(flight.to - flight.from) <= 1) flight = null;
  }
  schedule();
}, { passive: true });
window.addEventListener('resize', measure);
document.addEventListener('visibilitychange', schedule);
window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  pointer.x = event.clientX / innerWidth * 2 - 1;
  pointer.y = 1 - event.clientY / innerHeight * 2;
  pointer.active = true;
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });

function go(index) {
  if (menu.open) menu.close();
  if (flight) {
    // Coalesce repeated arrow presses without jumping back to a resting frame.
    flight.queued = index === flight.to ? null : index;
    return;
  }
  const stop = stops[index];
  if (location.hash !== stop.link.hash) history.pushState(null, '', stop.link.hash);
  window.scrollTo({ top: stop.section.offsetTop, behavior: 'instant' });
  target = index;
  velocity = 0;
  if (reduced.matches) {
    position = target;
    paint(crossing(position));
  } else if (active !== index) {
    // Compose a direct transition instead of flashing every intervening title.
    const from = Math.abs(index - position) <= 1 ? position : active;
    flight = { from, to: index, elapsed: 0 };
  }
  schedule();
}

document.querySelectorAll('a[href^="#chapter-"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go(stops.findIndex(({ section }) => link.hash === '#' + section.id));
  });
});

const move = (delta) => go(((flight?.queued ?? flight?.to ?? active) + delta + stops.length) % stops.length);
document.querySelector('#prev').addEventListener('click', () => move(-1));
document.querySelector('#next').addEventListener('click', () => move(1));
document.addEventListener('keydown', (event) => {
  if (menu.open || event.altKey || event.metaKey || event.ctrlKey || event.repeat) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  }
});
document.querySelector('#menu-toggle').addEventListener('click', () => menu.showModal());
document.querySelector('#close').addEventListener('click', () => menu.close());
menu.addEventListener('click', (event) => {
  if (event.target === menu && event.clientX < menu.getBoundingClientRect().left) menu.close();
});
menu.addEventListener('close', schedule);

async function setupWeather() {
  measure();
  if (reduced.matches || atmosphere) return;
  if (!canvas.getContext('webgl2', { alpha: true, antialias: false })) return;
  try {
    const { createExperience } = await import('./experience.js');
    if (reduced.matches || atmosphere || canvas.hidden) return;
    atmosphere = createExperience(canvas);
    schedule();
  } catch {
    // The landscapes, motion and controls work independently of WebGL.
    canvas.hidden = true;
  }
}

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  canvas.hidden = true;
});
canvas.addEventListener('webglcontextrestored', () => {
  canvas.hidden = false;
  // Let Three.js finish restoring its buffers before the next draw.
  requestAnimationFrame(setupWeather);
});

setupSound();
const initial = stops.find(({ link }) => link.hash === location.hash);
if (initial && !scrollY) window.scrollTo(0, initial.section.offsetTop);
reduced.addEventListener('change', setupWeather);
setupWeather();
