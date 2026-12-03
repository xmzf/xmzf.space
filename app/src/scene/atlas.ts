import * as THREE from 'three';

const STRIPS = 4;
const SAMPLES = 34;
const TAU = Math.PI * 2;
const START = -.46;
const TURN = TAU / STRIPS;
const DURATION = 570;
const NEUTRAL = 0;
const PALETTES = [
  { front: '#243fc0', back: '#a2a5fc', edge: '#594eea', pale: '#d7e0fd' },
  { front: '#324ad0', back: '#f3bd9f', edge: '#df5865', pale: '#eadbff' },
  { front: '#172d91', back: '#92b7f8', edge: '#627bea', pale: '#c6dcfa' },
  { front: '#4850cc', back: '#d1c2fc', edge: '#7264ea', pale: '#ebddfe' },
] as const;

// The cross section gives the folded sheet a full front, two hard edges and a visible lining.
const crossSection = [
  [-1, -.068], [-.94, .005], [-.83, .036], [-.73, .052],
  [-.13, .092], [.04, .119], [.88, -.014], [1, -.038],
  [.91, -.126], [.05, .023], [-.12, .031], [-.93, -.086],
] as const;
const SECTION = crossSection.length;

type Ribbon = { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhongMaterial>; poses: Float32Array[]; normals: Float32Array[] };

function center(t: number) {
  const radius = 1.73 + .72 * Math.cos(3 * t);
  return new THREE.Vector3(
    radius * Math.cos(2 * t) * 1.11,
    radius * Math.sin(2 * t),
    .76 * Math.sin(3 * t) + .19 * Math.cos(t * 2 + .2),
  );
}

function joinedSection(t: number) {
  const point = center(t);
  const tangent = center(t + .0005).sub(center(t - .0005)).normalize();
  const side = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
  const bank = .35 * Math.sin(3 * t + .6) + .57 * Math.sin(t * 2 - .7);
  side.applyAxisAngle(tangent, bank);
  return { point, side, up: tangent.cross(side).normalize() };
}

const spread = [
  { x: 1.94, y: .91, angle: .76, pitch: .25 },
  { x: -.65, y: 1.59, angle: -.28, pitch: -.07 },
  { x: -1.86, y: -.76, angle: .58, pitch: -.24 },
  { x: .86, y: -1.56, angle: -.22, pitch: .12 },
] as const;

function openSection(index: number, progress: number, selection: number) {
  const match = index === selection;
  const place = spread[index]!;
  const u = progress - .5;
  const scale = match ? 1.22 : .63;
  const tilt = match ? place.angle * .52 : place.angle;
  const rotation = new THREE.Euler(place.pitch, match ? -.25 : .42 * Math.sign(place.x), tilt);
  const offsetX = place.x * (match ? .54 : 1.30);
  const offsetY = place.y * (match ? .55 : 1.22);
  const fold = (Math.abs(u + .17) - Math.abs(u - .20)) * (match ? .97 : .61);
  const point = new THREE.Vector3(u * 3.75, Math.sin(u * Math.PI) * .31, fold).multiplyScalar(scale)
    .applyEuler(rotation).add(new THREE.Vector3(offsetX, offsetY, match ? .88 : -.31));
  const bank = -.54 * Math.cos(progress * Math.PI * 2 + index * .35);
  const side = new THREE.Vector3(0, Math.cos(bank), Math.sin(bank)).applyEuler(rotation);
  const up = new THREE.Vector3(0, -Math.sin(bank), Math.cos(bank)).applyEuler(rotation);
  return { point, side, up };
}

// Retain the exact same vertices through every pose so that a cut or a repeated click never
// causes the outgoing shape to disappear. Split transverse facets keep the scored edges crisp.
function makeRibbon(index: number): Ribbon {
  const count = (SAMPLES + 1) * SECTION * 2;
  const poses = Array.from({ length: 5 }, () => new Float32Array(count * 3));
  const colors = new Float32Array(count * 3);
  const indices = new Uint16Array(SAMPLES * SECTION * 6);
  const palette = PALETTES[index]!;
  const faceColors = [palette.edge, palette.pale, palette.front, palette.front, palette.front, palette.front,
    palette.edge, palette.edge, palette.back, palette.back, palette.back, palette.edge].map(color => new THREE.Color(color));

  function poseVertices(pose: number) {
    const rows: THREE.Vector3[][] = [];
    for (let sample = 0; sample <= SAMPLES; sample++) {
      const progress = sample / SAMPLES;
      const t = START + (index + progress) * TURN;
      const section = pose === NEUTRAL ? joinedSection(t) : openSection(index, progress, pose - 1);
      const wave = Math.sin(t * 3 + .9) * .079;
      const openWidth = index === pose - 1 ? .73 : .56;
      const width = pose === NEUTRAL ? .57 + wave : openWidth;
      const ridge = pose === NEUTRAL ? .92 + .36 * Math.cos(t * 3 - .7) : .78 + .31 * Math.sin(progress * TAU);
      rows.push(crossSection.map(([distance, height]) => section.point.clone()
        .addScaledVector(section.side, distance * width).addScaledVector(section.up, height * ridge)));
    }
    return rows;
  }

  const grids = poses.map((_, pose) => poseVertices(pose));
  let v = 0, face = 0;
  const rowStride = SECTION * 2;
  for (let i = 0; i <= SAMPLES; i++) {
    for (let side = 0; side < SECTION; side++) {
      const next = (side + 1) % SECTION;
      // Restrict the color modulation to the facet itself; avoiding time-dependent texture noise.
      const turn = (index + i / SAMPLES) * TURN;
      const pigment = faceColors[side]!.clone().multiplyScalar(.95 + .075 * Math.cos(turn * 2 + side * .41));
      for (const column of [side, next]) {
        grids.forEach((grid, pose) => grid[i]![column]!.toArray(poses[pose], v));
        pigment.toArray(colors, v);
        v += 3;
      }
      // Longitudinally connected vertices share smooth normals. Each transverse crease owns its edge.
      if (i < SAMPLES) {
        const first = i * rowStride + side * 2;
        indices.set([first, first + rowStride, first + 1, first + 1, first + rowStride, first + rowStride + 1], face);
        face += 6;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(poses[NEUTRAL]!.slice(), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const normalArray = new Float32Array(positions.array.length);
  const normal = new THREE.BufferAttribute(normalArray, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('normal', normal);
  const normals = poses.map(pose => {
    positions.array.set(pose);
    geometry.computeVertexNormals();
    return normalArray.slice();
  });
  positions.array.set(poses[NEUTRAL]!);
  normalArray.set(normals[NEUTRAL]!);
  const material = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 27, specular: '#665f97' });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, poses, normals };
}

function galleryShadow() {
  const size = 64;
  const rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const radius = Math.hypot((x + .5) * 2 / size - 1, (y + .5) * 2 / size - 1);
      const offset = (y * size + x) * 4;
      rgba[offset] = 41;
      rgba[offset + 1] = 40;
      rgba[offset + 2] = 94;
      rgba[offset + 3] = Math.round(Math.max(0, 1 - radius) ** 2.4 * 105);
    }
  }
  const texture = new THREE.DataTexture(rgba, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.25), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false,
  }));
  shadow.position.set(-.16, -2.62, -1.52);
  shadow.rotation.x = -Math.PI * .30;
  return { shadow, texture };
}

export function createAtlas(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software = debug ? /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))) : false;
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();
  const sculpture = new THREE.Group();
  const ribbons = Array.from({ length: STRIPS }, (_, index) => makeRibbon(index));
  sculpture.add(...ribbons.map(ribbon => ribbon.mesh));
  const key = new THREE.DirectionalLight('#fff3db', 1.48);
  key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight('#d3dfff', .86);
  rim.position.set(5, -1, -4);
  const fill = new THREE.HemisphereLight('#f8f2ff', '#c2ad9f', .93);
  const { shadow, texture } = galleryShadow();
  scene.add(sculpture, shadow, key, rim, fill);

  const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, .1, 30);
  camera.position.set(0, .06, 12);
  camera.lookAt(0, .06, 0);
  let target = NEUTRAL;
  let reduced = false;
  const current = [1, 0, 0, 0, 0];
  const origin = [...current];
  let started = -Infinity;
  let waitingForView = false;
  let width = 0;
  let height = 0;
  let frame = 0;
  let yaw = 0;
  let pitch = 0;
  let desiredYaw = 0;
  let desiredPitch = 0;
  let visible = true;
  let failed = false;
  let disposed = false;

  function requestFrame() {
    if (!frame && !failed && !disposed && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function stepTransform(now: number) {
    const t = reduced ? 1 : THREE.MathUtils.clamp((now - started) / DURATION, 0, 1);
    const progress = t ** 2 * (3 - 2 * t);
    let changed = false;
    current.forEach((previous, i) => {
      const value = THREE.MathUtils.lerp(origin[i]!, i === target ? 1 : 0, progress);
      if (value === previous) return;
      changed = true;
      current[i] = value;
    });
    if (!changed) return t;
    for (const ribbon of ribbons) {
      const position = ribbon.mesh.geometry.getAttribute('position');
      const normal = ribbon.mesh.geometry.getAttribute('normal');
      const [a, b, c, d, e] = ribbon.poses as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
      const [na, nb, nc, nd, ne] = ribbon.normals as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
      const [w, x, y, z, v] = current as [number, number, number, number, number];
      for (let i = 0; i < position.array.length; i++) {
        position.array[i] = a[i]! * w + b[i]! * x + c[i]! * y + d[i]! * z + e[i]! * v;
        normal.array[i] = na[i]! * w + nb[i]! * x + nc[i]! * y + nd[i]! * z + ne[i]! * v;
      }
      position.needsUpdate = true;
      normal.needsUpdate = true;
    }
    return t;
  }

  function draw(now: number) {
    frame = 0;
    if (!width || !height || !visible || failed || disposed || document.hidden) return;
    if (waitingForView) {
      started = now;
      waitingForView = false;
    }
    const progress = stepTransform(now);
    yaw = THREE.MathUtils.lerp(yaw, reduced ? 0 : desiredYaw, reduced ? 1 : .17);
    pitch = THREE.MathUtils.lerp(pitch, reduced ? 0 : desiredPitch, reduced ? 1 : .17);
    const spreadWeight = 1 - current[NEUTRAL]!;
    sculpture.rotation.set(.13 + pitch + spreadWeight * .08, -.31 + yaw + spreadWeight * .20,
      -.20 + current[1]! * .13 - current[2]! * .07 + current[3]! * .10 + current[4]! * .23);
    sculpture.position.y = .11;
    shadow.material.opacity = 1 - spreadWeight * .28;
    try { renderer.render(scene, camera); }
    catch { fail(); return; }
    canvas.dataset.ready = 'true';
    canvas.dataset.atlasSelection = target === NEUTRAL ? 'overview' : String(target - 1);
    canvas.dataset.atlasMoving = String(progress < 1);
    canvas.dataset.atlasProgress = progress.toFixed(3);
    if (progress < 1 || (!reduced && (Math.abs(desiredYaw - yaw) + Math.abs(desiredPitch - pitch) > .001))) requestFrame();
  }

  function fail() {
    if (failed) return;
    failed = true;
    cancelAnimationFrame(frame);
    frame = 0;
    canvas.dataset.ready = 'false';
    canvas.dispatchEvent(new Event('atlas-failed'));
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = Math.round(box.width);
    height = Math.round(box.height);
    if (!width || !height) return;
    const pixelBudget = software ? 155_000 : 830_000;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(pixelBudget / (width * height))));
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const vertical = Math.max(6.55, 7.55 / aspect);
    camera.left = -.5 * vertical * aspect;
    camera.right = -camera.left;
    camera.top = .5 * vertical;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    requestFrame();
  }

  function point(event: PointerEvent) {
    if (reduced || event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    desiredYaw = THREE.MathUtils.clamp((event.clientX - box.left) / box.width - .5, -.5, .5) * .24;
    desiredPitch = THREE.MathUtils.clamp(.5 - (event.clientY - box.top) / box.height, -.5, .5) * .16;
    requestFrame();
  }

  function settle() { desiredYaw = 0; desiredPitch = 0; requestFrame(); }
  function lost(event: Event) { event.preventDefault(); fail(); }
  function restored() { failed = false; resize(); }
  function visibilityChanged() { if (!document.hidden) requestFrame(); }

  const sizing = new ResizeObserver(resize);
  sizing.observe(canvas);
  const visibility = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) requestFrame();
  }, { rootMargin: '50px' });
  visibility.observe(canvas);
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerleave', settle);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  document.addEventListener('visibilitychange', visibilityChanged);
  resize();

  return {
    update(selection: number | null, reducedMotion: boolean) {
      reduced = reducedMotion;
      const next = selection === null ? NEUTRAL : selection + 1;
      if (next !== target && Number.isInteger(next) && next >= 0 && next <= STRIPS) {
        current.forEach((value, index) => { origin[index] = value; });
        target = next;
        // Snap a freshly opened deep link to its reading pose. Interaction uses the live frame.
        waitingForView = canvas.dataset.ready === 'true';
        started = -Infinity;
      }
      requestFrame();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);
      sizing.disconnect();
      visibility.disconnect();
      canvas.removeEventListener('pointermove', point);
      canvas.removeEventListener('pointerleave', settle);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      document.removeEventListener('visibilitychange', visibilityChanged);
      for (const ribbon of ribbons) { ribbon.mesh.geometry.dispose(); ribbon.mesh.material.dispose(); }
      shadow.geometry.dispose();
      shadow.material.dispose();
      texture.dispose();
      renderer.dispose();
      delete canvas.dataset.ready;
    },
  };
}
