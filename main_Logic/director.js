import * as THREE from "three";

// Screen coordinates and apparent radii are fractions of the viewport.
// Radius uses viewport height, so the sphere tangent fixes the shot distance.
function framing(name, aspect, portrait) {
  switch (name) {
    case "about":
      return {
        x: portrait ? 0.36 : 0.09,
        y: portrait ? 0.12 : 0.52,
        radius: portrait ? 0.25 : Math.min(0.68, aspect * 0.39),
        fov: 59,
        zoom: 1.05,
        side: [-0.48, 0.22, 1],
        duration: 1.42,
      };
    case "projects": {
      const radius = portrait
        ? 0.82
        : THREE.MathUtils.clamp(aspect * 1.25, 1.6, 3.6);
      return {
        x: 0.5,
        y: radius + (portrait ? 0.77 : 0.69),
        radius,
        fov: 36,
        zoom: 1.6,
        side: [-1, 0.4, -0.68],
        duration: 1.76,
      };
    }
    case "skills":
      return {
        x: portrait ? 0.56 : 0.756,
        y: portrait ? 0.23 : 0.43,
        radius: portrait
          ? Math.min(0.105, aspect * 0.22)
          : Math.min(0.202, aspect * 0.121),
        fov: 64,
        zoom: 1.09,
        side: [1, 0.33, -0.66],
        duration: 1.65,
      };
    default:
      return {
        x: portrait ? 0.5 : 0.716,
        y: portrait ? 0.262 : 0.468,
        fov: 75,
        zoom: Math.min(portrait ? 0.75 : 1, aspect * (portrait ? 1.17 : 0.72)),
        duration: 1.42,
      };
  }
}

export function createDirector(camera, planets) {
  const matrix = new THREE.Matrix4();
  let current,
    path,
    elapsed = 0;
  const mixed = {
    position: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
  };
  const radial = new THREE.Vector3();
  const ocean = planets.find((p) => p.userData.name === "projects");
  const horizonLook = new THREE.Quaternion();
  function apparentRadius(pose) {
    const r = ocean.userData.size;
    const tangent = Math.sqrt(
      Math.max(0.01, pose.position.distanceToSquared(ocean.position) - r * r),
    );
    return (
      (r * pose.zoom) /
      (2 * tangent * Math.tan(THREE.MathUtils.degToRad(pose.fov / 2)))
    );
  }
  const lerp = THREE.MathUtils.lerp;
  let x = 0.5,
    y = 0.5;
  function shot(free, name) {
    const planet = planets.find((p) => p.userData.name === name);
    const aspect = innerWidth / innerHeight;
    const spec = framing(free ? "origin" : name, aspect, aspect <= 1);
    const position = new THREE.Vector3();
    if (free) Object.assign(spec, { x: 0.5, y: 0.5, zoom: 1, duration: 1.12 });
    if (spec.radius) {
      const focal =
        spec.zoom / (2 * Math.tan(THREE.MathUtils.degToRad(spec.fov / 2)));
      const distance =
        planet.userData.size * Math.hypot(1, focal / spec.radius);
      position.fromArray(spec.side).setLength(distance).add(planet.position);
    }
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(
      matrix.lookAt(position, planet.position, camera.up),
    );
    return { ...spec, position, quaternion, free, name };
  }
  function apply(pose) {
    x = pose.x;
    y = pose.y;
    camera.position.copy(pose.position);
    camera.quaternion.copy(pose.quaternion);
    camera.zoom = pose.zoom;
    camera.fov = pose.fov;
    const w = innerWidth,
      h = innerHeight;
    camera.setViewOffset(w, h, (0.5 - pose.x) * w, (0.5 - pose.y) * h, w, h);
  }
  function compose(free, name, instant = false) {
    const next = shot(free, name);
    const first = !current;
    current = next;
    elapsed = 0;
    if (first || instant) {
      path = null;
      apply(next);
      document.body.classList.remove("moving");
      return;
    }
    // Start at the displayed pose, even when redirecting an unfinished flight.
    const start = {
      position: camera.position.clone(),
      quaternion: camera.quaternion.clone(),
      zoom: camera.zoom,
      fov: camera.fov,
      x,
      y,
    };
    if (y > 1) start.horizon = apparentRadius(start);
    const distance = start.position.distanceTo(next.position);
    const handle = (pose) =>
      new THREE.Vector3(0, 0, 1)
        .applyQuaternion(pose.quaternion)
        .multiplyScalar(Math.min(36, distance * 0.26))
        .add(pose.position);
    const curve = new THREE.CubicBezierCurve3(
      start.position,
      handle(start),
      handle(next),
      next.position,
    );
    path = { start, curve, duration: distance < 1 ? 0.65 : next.duration };
    document.body.classList.add("moving");
  }
  function update(dt, reduced) {
    if (!path) return false;
    elapsed += dt;
    const { start, curve, duration } = path;
    const u = reduced ? 1 : Math.min(1, elapsed / duration);
    const t = u * u * u * (10 + u * (6 * u - 15));
    curve.getPoint(t, mixed.position);
    // Guard arbitrary cross-chapter shortcuts and mid-flight redirects.
    for (const planet of planets) {
      const clearance =
        planet.userData.name === "skills" ? 9.2 : planet.userData.size * 1.13;
      radial.subVectors(mixed.position, planet.position);
      if (radial.lengthSq() < clearance * clearance) {
        if (radial.lengthSq() < 1e-8) radial.set(0, 1, 0);
        mixed.position.copy(planet.position).add(radial.setLength(clearance));
      }
    }
    mixed.quaternion.slerpQuaternions(start.quaternion, current.quaternion, t);
    mixed.fov = lerp(start.fov, current.fov, t);
    mixed.zoom = lerp(start.zoom, current.zoom, t);
    // Release the off-axis lens early, then recompose on final approach.
    const out = (1 - t) ** 3,
      arrive = t ** 3;
    mixed.x = 0.5 + (start.x - 0.5) * out + (current.x - 0.5) * arrive;
    mixed.y = 0.5 + (start.y - 0.5) * out + (current.y - 0.5) * arrive;
    // Track the globe as it grows into a horizon. A linear offset would
    // put the entire body below the frame until the very end of the dive.
    if (start.horizon || current.y > 1) {
      const radius = apparentRadius(mixed);
      if (start.horizon)
        mixed.y += (start.y - 0.5) * out * (radius / start.horizon - 1);
      if (current.y > 1)
        mixed.y += (current.y - 0.5) * arrive * (radius / current.radius - 1);
      const weight =
        current.y > 1
          ? THREE.MathUtils.smoothstep(t, 0.42, 0.82)
          : 1 - THREE.MathUtils.smoothstep(t, 0.18, 0.58);
      horizonLook.setFromRotationMatrix(
        matrix.lookAt(mixed.position, ocean.position, camera.up),
      );
      mixed.quaternion.slerp(
        horizonLook,
        weight * THREE.MathUtils.smoothstep(u, 0, 0.18),
      );
    }
    apply(mixed);
    if (u === 1) {
      path = null;
      document.body.classList.remove("moving");
    }
    return true;
  }
  return {
    compose,
    update,
    get busy() {
      return !!path;
    },
    resize() {
      if (!current) return;
      if (path) {
        const next = shot(current.free, current.name);
        path.curve.v2.sub(current.position).add(next.position);
        path.curve.v3.copy(next.position);
        current = next;
      } else if (!current.free) compose(false, current.name, true);
      else camera.clearViewOffset();
    },
  };
}
