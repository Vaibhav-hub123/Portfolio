import * as THREE from "three";

// Cache local mesh bounds once. Each sphere follows its own node, including
// translated GLTF meshes and the tilted, spinning bands on the Skills world.
export function cacheBounds(model) {
  const parts = [];
  model.traverseVisible((node) => {
    if (!node.isMesh) return;
    // GLTFLoader seeds a conservative half-box diagonal (sqrt(3) on a
    // unit globe). Refit to vertex positions once, without changing culling.
    const geometry = node.geometry;
    const local = new THREE.Sphere();
    const position = geometry.getAttribute("position");
    new THREE.Box3().setFromBufferAttribute(position).getCenter(local.center);
    const vertex = new THREE.Vector3();
    let maxSq = 0;
    for (let i = 0; i < position.count; i++) {
      maxSq = Math.max(
        maxSq,
        vertex.fromBufferAttribute(position, i).distanceToSquared(local.center),
      );
    }
    local.radius = Math.sqrt(maxSq);
    parts.push({ node, local });
  });
  return {
    parts,
    world: new THREE.Sphere(),
    x: 0,
    y: 0,
    radius: 0,
    visible: false,
  };
}
const part = new THREE.Sphere();
const center = new THREE.Vector3();

// Tangents to a sphere project to an ellipse. Project its conic center
// (not its 3D midpoint) and take the major semiaxis for the enclosing circle.
// The asymmetric frustum terms e[8:10] include Three's setViewOffset.
export function projectBounds(bounds, camera, rect) {
  const { world, parts } = bounds;
  world.makeEmpty();
  for (const { node, local } of parts) {
    if (node.visible)
      world.union(part.copy(local).applyMatrix4(node.matrixWorld));
  }
  bounds.visible = false;
  const { x, y, z } = center
    .copy(world.center)
    .applyMatrix4(camera.matrixWorldInverse);
  const depth = -z,
    r = world.radius;
  if (r <= 0 || depth <= r || depth + r < camera.near || depth - r > camera.far)
    return;
  const e = camera.projectionMatrix.elements;
  const fx = (rect.width * e[0]) / 2,
    fy = (rect.height * e[5]) / 2;
  const q = depth * depth - r * r;
  bounds.x = rect.left + (rect.width * (1 - e[8])) / 2 + (fx * x * depth) / q;
  bounds.y = rect.top + (rect.height * (1 + e[9])) / 2 - (fy * y * depth) / q;
  // Largest eigenvalue of the ellipse shape matrix in CSS pixel units.
  const a = fx * fx * (q + x * x),
    b = fy * fy * (q + y * y),
    c = fx * fy * x * y;
  const radius = (bounds.radius =
    (r * Math.sqrt((a + b + Math.hypot(a - b, 2 * c)) / 2)) / q);
  bounds.visible =
    bounds.x + radius > rect.left &&
    bounds.x - radius < rect.right &&
    bounds.y + radius > rect.top &&
    bounds.y - radius < rect.bottom;
}
