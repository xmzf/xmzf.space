import * as T from 'three';

/** A die-cut sheet built in XZ; the upper face also has normalised print coordinates. */
export function sheet(group: T.Group, width: number, depth: number, thickness: number, edge: number) {
  const contour = new T.Shape();
  const l = -width / 2, r = width / 2, t = depth / 2, b = -t;
  const radius = .055;
  contour.moveTo(l + radius, b);
  contour.lineTo(r - radius, b); contour.quadraticCurveTo(r, b, r, b + radius);
  contour.lineTo(r, t - radius); contour.quadraticCurveTo(r, t, r - radius, t);
  contour.lineTo(l + radius, t); contour.quadraticCurveTo(l, t, l, t - radius);
  contour.lineTo(l, b + radius); contour.quadraticCurveTo(l, b, l + radius, b);
  const body = new T.ExtrudeGeometry(contour, { depth: thickness, bevelEnabled: false, curveSegments: 3 });
  body.rotateX(-Math.PI / 2);
  const material = new T.MeshLambertMaterial({ color: edge });
  group.add(new T.Mesh(body, material));
}

export function printSurface(group: T.Group, width: number, depth: number, texture: T.Texture, y: number) {
  const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false });
  const face = new T.Mesh(new T.PlaneGeometry(width, depth), material);
  face.rotation.x = -Math.PI / 2;
  face.position.y = y;
  group.add(face);
}

export function paperInk(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  return { ctx, texture };
}

export function contactShadow() {
  const { ctx, texture } = paperInk(128, 128);
  const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 63);
  gradient.addColorStop(0, 'rgba(49,40,35,0.60)');
  gradient.addColorStop(.50, 'rgba(49,40,35,0.38)');
  gradient.addColorStop(1, 'rgba(49,40,35,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  texture.needsUpdate = true;
  const shadow = new T.Mesh(new T.PlaneGeometry(8.6, 5.1), new T.MeshBasicMaterial({
    map: texture, transparent: true, opacity: .72, depthWrite: false, toneMapped: false
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(.16, -.23, .20);
  return shadow;
}

export function disposeExhibits(scene: T.Object3D) {
  const geometry = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  scene.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    geometry.add(object.geometry);
    for (const mat of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(mat);
      if (mat.map) textures.add(mat.map);
    }
  });
  for (const item of geometry) item.dispose();
  for (const item of textures) item.dispose();
  for (const item of materials) item.dispose();
}
