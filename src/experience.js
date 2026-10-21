import * as THREE from 'three';
import { getChapterState, getChapterVisibility, smoothRange } from './scene-state.js';

const SNOW_LEVELS = [0.28, 0.78, 1, 0.58, 0.36, 0.12];
const WIND_LEVELS = [0.04, 0.16, 0.48, 0.22, 0.08, 0.02];
const TRAIL_DEPTH = 3.4;

export function projectPointerToPlane(nx, ny, fov, aspect, depth) {
  const halfHeight = Math.tan(fov * Math.PI / 360) * depth;
  return {
    x: Number((nx * halfHeight * aspect).toFixed(10)),
    y: Number((ny * halfHeight).toFixed(10)),
    z: -depth,
  };
}

export function consumeTrailDistance(distance, remainder, spacing, limit) {
  const total = Math.max(0, distance) + Math.max(0, remainder);
  const count = Math.min(limit, Math.floor(total / spacing));
  return {
    count,
    remainder: count === limit ? 0 : Number((total - count * spacing).toFixed(10)),
  };
}

function makeFlakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(.2, 'rgba(226,241,255,.9)');
  gradient.addColorStop(1, 'rgba(226,241,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makePoints(count, size, opacity, texture, color = 0xe6f2ff) {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = THREE.MathUtils.randFloatSpread(34);
    positions[index * 3 + 1] = THREE.MathUtils.randFloat(-10, 13);
    positions[index * 3 + 2] = THREE.MathUtils.randFloat(-8, 8);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color, map: texture, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  return { points: new THREE.Points(geometry, material), positions };
}

function makePointerTrail(texture, camera, enabled) {
  if (!enabled) return null;
  const count = 150;
  const positions = new Float32Array(count * 3);
  const alphas = new Float32Array(count);
  const sizes = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: texture } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aAlpha; attribute float aSize; varying float vAlpha; void main(){vAlpha=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*4.0/max(-mv.z,1.0);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D map; varying float vAlpha; void main(){vec4 glow=texture2D(map,gl_PointCoord);gl_FragColor=vec4(glow.rgb*vec3(.7,1.05,1.35),glow.a*vAlpha);}',
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 20;
  camera.add(points);
  return {
    points, positions, alphas, sizes,
    particles: Array.from({ length: count }, () => ({ age: 1, life: 0, vx: 0, vy: 0, baseSize: 0, phase: 0 })),
    next: 0, remainder: 0, seen: false, lastTime: 0,
    emitter: { x: 0, y: 0 }, sample: { x: 0, y: 0 },
  };
}

function updatePointerTrail(trail, camera, nx, ny, active, time) {
  if (!trail) return;
  const dt = trail.lastTime ? Math.min((time - trail.lastTime) * .001, .05) : 1 / 60;
  trail.lastTime = time;

  if (active) {
    const target = projectPointerToPlane(nx, ny, camera.fov, camera.aspect, TRAIL_DEPTH);
    if (!trail.seen) {
      trail.emitter.x = trail.sample.x = target.x;
      trail.emitter.y = trail.sample.y = target.y;
      trail.seen = true;
    } else {
      const follow = 1 - Math.exp(-18 * dt);
      trail.emitter.x += (target.x - trail.emitter.x) * follow;
      trail.emitter.y += (target.y - trail.emitter.y) * follow;
      const dx = trail.emitter.x - trail.sample.x;
      const dy = trail.emitter.y - trail.sample.y;
      const distance = Math.hypot(dx, dy);
      const carry = trail.remainder;
      const emission = consumeTrailDistance(distance, carry, .045, 12);
      trail.remainder = emission.remainder;

      for (let index = 0; index < emission.count; index += 1) {
        const slot = trail.next;
        trail.next = (slot + 1) % trail.particles.length;
        const particle = trail.particles[slot];
        const offset = slot * 3;
        const along = distance ? THREE.MathUtils.clamp((.045 * (index + 1) - carry) / distance, 0, 1) : 1;
        trail.positions[offset] = THREE.MathUtils.lerp(trail.sample.x, trail.emitter.x, along) + THREE.MathUtils.randFloatSpread(.13);
        trail.positions[offset + 1] = THREE.MathUtils.lerp(trail.sample.y, trail.emitter.y, along) + THREE.MathUtils.randFloatSpread(.13);
        trail.positions[offset + 2] = -TRAIL_DEPTH + THREE.MathUtils.randFloatSpread(.5);
        particle.age = 0;
        particle.life = THREE.MathUtils.randFloat(1, 1.9);
        particle.vx = (distance ? -dx / distance : 0) * .08 + THREE.MathUtils.randFloatSpread(.22);
        particle.vy = (distance ? -dy / distance : 0) * .08 + THREE.MathUtils.randFloatSpread(.18) + .025;
        particle.baseSize = THREE.MathUtils.randFloat(5, 10);
        particle.phase = Math.random() * Math.PI * 2;
      }
      trail.sample.x = trail.emitter.x;
      trail.sample.y = trail.emitter.y;
    }
  }

  trail.particles.forEach((particle, index) => {
    if (particle.age >= particle.life) {
      trail.alphas[index] = 0;
      return;
    }
    particle.age += dt;
    const life = THREE.MathUtils.clamp(particle.age / particle.life, 0, 1);
    const offset = index * 3;
    trail.positions[offset] += particle.vx * dt;
    trail.positions[offset + 1] += particle.vy * dt;
    trail.alphas[index] = (1 - life) * (.48 + .52 * Math.sin(time * .007 + particle.phase) ** 2);
    trail.sizes[index] = particle.baseSize * (1 - life * .35);
  });
  trail.points.geometry.attributes.position.needsUpdate = true;
  trail.points.geometry.attributes.aAlpha.needsUpdate = true;
  trail.points.geometry.attributes.aSize.needsUpdate = true;
}

export function createExperience(canvas, { reducedMotion = false } = {}) {
  const mobile = window.innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x071321, .027);
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, .1, 100);
  camera.position.set(0, 0, 14);
  scene.add(camera);

  const texture = makeFlakeTexture();
  const multiplier = reducedMotion ? 0 : mobile ? .42 : 1;
  const layers = [
    makePoints(Math.round(620 * multiplier), .1, .42, texture),
    makePoints(Math.round(290 * multiplier), .19, .58, texture),
    makePoints(Math.round(90 * multiplier), .36, .72, texture),
  ];
  layers.forEach(({ points }) => scene.add(points));
  const pointerTrail = makePointerTrail(texture, camera, !mobile && !reducedMotion && window.matchMedia('(pointer: fine)').matches);

  const lightPoints = makePoints(Math.round(72 * (mobile ? .5 : 1)), .12, 0, texture, 0xf2ad55);
  lightPoints.points.scale.set(1.2, .22, 1);
  lightPoints.points.position.y = -4.7;
  scene.add(lightPoints.points);

  const resize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };

  let lastTime = 0;
  let lastProgress;
  const update = (progress, time = 0, pointerX = 0, pointerY = 0, pointerActive = false) => {
    const { index, localProgress } = getChapterState(progress);
    const dt = lastTime ? Math.min((time - lastTime) / 16.67, 3) : 1;
    const travel = lastProgress === undefined ? 0 : THREE.MathUtils.clamp(progress - lastProgress, -.015, .015);
    lastTime = time;
    lastProgress = progress;
    const weights = SNOW_LEVELS.map((_, i) => getChapterVisibility(progress, i));
    const snow = SNOW_LEVELS.reduce((value, level, i) => value + level * weights[i], 0);
    const wind = WIND_LEVELS.reduce((value, level, i) => value + level * weights[i], 0);
    const passage = smoothRange(progress, .25, .35) * (1 - smoothRange(progress, .35, .42));
    scene.fog.density = THREE.MathUtils.lerp(.018, .045, snow);
    camera.position.x = Math.sin(progress * Math.PI * 1.6) * 1.1;
    camera.position.y = THREE.MathUtils.lerp(-.7, 1.2, progress) + Math.sin(progress * Math.PI * 6) * .18;
    camera.position.z = 14 - progress * 1.1;
    camera.rotation.z = Math.sin(progress * Math.PI * 4) * .006;
    layers.forEach((layer, layerIndex) => {
      const speed = (.012 + layerIndex * .014) * (1 + snow) * dt;
      for (let offset = 0; offset < layer.positions.length; offset += 3) {
        layer.positions[offset] += wind * speed;
        layer.positions[offset + 1] -= speed;
        layer.positions[offset + 2] += travel * (95 + passage * 95);
        if (layer.positions[offset + 1] < -10) layer.positions[offset + 1] = 13;
        if (layer.positions[offset] > 18) layer.positions[offset] = -18;
        if (layer.positions[offset + 2] > 10) layer.positions[offset + 2] -= 18;
        if (layer.positions[offset + 2] < -8) layer.positions[offset + 2] += 18;
      }
      layer.points.geometry.attributes.position.needsUpdate = true;
      layer.points.material.opacity = snow * (.3 + layerIndex * .17);
      layer.points.rotation.z = -wind * .2;
    });

    lightPoints.points.material.opacity = index === 1 ? Math.sin(localProgress * Math.PI) * .65 : 0;
    updatePointerTrail(pointerTrail, camera, pointerX, pointerY, pointerActive, time);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    layers.concat(lightPoints).forEach(({ points }) => { points.geometry.dispose(); points.material.dispose(); });
    if (pointerTrail) {
      camera.remove(pointerTrail.points);
      pointerTrail.points.geometry.dispose();
      pointerTrail.points.material.dispose();
    }
    texture.dispose();
    renderer.dispose();
  };

  return { update, resize, dispose };
}
