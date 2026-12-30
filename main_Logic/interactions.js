import * as THREE from "three";
import { showHUD, hideHUD, playHUDAnimation } from "../Detector/Detector.js";
import { openInfoPanel } from "../TAb_UI/logic/infoPanel.js";

const STATE = {
  IDLE: "idle",
  ROTATING: "rotating",
  WAITING: "waiting",
  TRAVELLING: "travelling",
  FOCUSED: "focused",
  RETURNING: "returning",
}; // manages the state flow of the camera

// Only this controller writes camera transforms. A redirect replaces the queued intent.
export function setupInteractions(camera, canvas, planets) {
  const origin = camera.position.clone(),
    home = camera.quaternion.clone();
  const from = new THREE.Vector3(),
    start = new THREE.Quaternion(),
    target = new THREE.Quaternion(),
    end = new THREE.Vector3();
  const matrix = new THREE.Matrix4(),
    direction = new THREE.Vector3();
  const ray = new THREE.Raycaster(),
    mouse = new THREE.Vector2(),
    sphere = new THREE.Sphere(),
    hit = new THREE.Vector3();
  let state = STATE.IDLE,
    active = null,
    pending = null,
    elapsed = 0,
    looking = false,
    drag = null,
    hover = null,
    dirty = false,
    inside = false,
    yaw = 0;
  const keys = new Set();
  const blocked = () =>
    document.querySelector("dialog[open]") ||
    document.body.classList.contains("quick");
  function clear() {
    if (hover) hideHUD();
    hover = null;
    canvas.style.cursor = "";
  }
  function enter(next) {
    state = next;
    elapsed = 0;
    start.copy(camera.quaternion);
    from.copy(camera.position);
    clear();
    keys.clear();
    yaw = 0;
    drag = null;
    window.dispatchEvent(
      new CustomEvent("flight", {
        detail: {
          state,
          name: active?.userData.name,
          looking,
          pending: pending?.name,
        },
      }),
    );
  }
  function homeward(intent = null) {
    pending = intent;
    looking = false;
    enter(STATE.RETURNING);
  }
  function route(name, look = false) {
    const planet = planets.find((p) => p.userData.name === name);
    if (!planet) return;
    if (state === STATE.RETURNING) {
      pending = { name, look };
      window.dispatchEvent(
        new CustomEvent("flight", { detail: { state, pending: name } }),
      );
      return;
    }
    if (state === STATE.TRAVELLING || state === STATE.FOCUSED) {
      if (active === planet && !look) return;
      return homeward({ name, look });
    }
    active = planet;
    looking = look;
    matrix.lookAt(camera.position, planet.position, camera.up);
    target.setFromRotationMatrix(matrix);
    direction.subVectors(planet.position, camera.position).normalize();
    end
      .copy(planet.position)
      .addScaledVector(direction, -(planet.userData.approachDistance || 10));
    enter(STATE.ROTATING);
  }
  function manual(delta) {
    if (state !== STATE.IDLE) return;
    if (active) {
      active = null;
      looking = false;
      enter(STATE.IDLE);
    }
    yaw += delta;
    dirty = true;
  }
  function pick(e) {
    if (e)
      mouse.set(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      );
    camera.updateMatrixWorld();
    ray.setFromCamera(mouse, camera);
    let best = null,
      min = Infinity;
    for (const planet of planets) {
      sphere.set(planet.position, planet.userData.size * 1.04);
      if (
        ray.ray.intersectSphere(sphere, hit) &&
        hit.distanceToSquared(camera.position) < min
      ) {
        min = hit.distanceToSquared(camera.position);
        best = planet;
      }
    }
    return best;
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    manual(-e.deltaY * 0.002);
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      planet: pick(e),
      x: e.clientX,
      y: e.clientY,
      last: e.clientX,
      moved: false,
    };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    inside = true;
    dirty = true;
    mouse.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    if (!drag) return;
    drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
    if (drag.moved) manual((e.clientX - drag.last) * 0.005);
    drag.last = e.clientX;
  };
  canvas.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (
      drag &&
      !drag.moved &&
      document.elementFromPoint(e.clientX, e.clientY) === canvas
    ) {
      const p = drag.planet;
      if (p) route(p.userData.name);
    }
    drag = null;
  };
  canvas.onlostpointercapture = () => (drag = null);
  window.addEventListener("resize", () => {
    dirty = true;
  });
  canvas.onpointerleave = () => {
    inside = false;
    clear();
  };
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("keydown", (e) => {
    if (
      blocked() ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest("select,input,textarea")
    )
      return;
    if (
      ["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key) &&
      state === STATE.IDLE
    ) {
      manual(0);
      keys.add(e.key);
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key));
  function update(dt, reduced) {
    elapsed += dt;
    const ease = (duration) => {
      const t = reduced ? 1 : Math.min(1, elapsed / duration);
      return t * t * (3 - 2 * t);
    };
    switch (state) {
      case STATE.ROTATING: {
        const t = ease(0.68);
        camera.quaternion.slerpQuaternions(start, target, t);
        if (t === 1) enter(looking ? STATE.IDLE : STATE.WAITING);
        break;
      }
      case STATE.WAITING:
        if (reduced || elapsed >= 0.22) enter(STATE.TRAVELLING);
        break;
      case STATE.TRAVELLING: {
        const t = ease(1.22);
        camera.position.lerpVectors(from, end, t);
        if (t === 1) {
          enter(STATE.FOCUSED);
          openInfoPanel(active.userData.name, () => homeward());
        }
        break;
      }
      case STATE.RETURNING: {
        const t = ease(0.9);
        camera.position.lerpVectors(from, origin, t);
        camera.quaternion.slerpQuaternions(start, home, t);
        if (t === 1) {
          const next = pending;
          pending = null;
          active = null;
          enter(STATE.IDLE);
          if (next) route(next.name, next.look);
        }
        break;
      }
      case STATE.IDLE: {
        if (blocked()) {
          keys.clear();
          clear();
          break;
        }
        if (keys.has("a") || keys.has("ArrowLeft")) yaw += dt * 1.25;
        if (keys.has("d") || keys.has("ArrowRight")) yaw -= dt * 1.25;
        if (Math.abs(yaw) > 0.00001) {
          const step = yaw * (reduced ? 1 : 1 - Math.exp(-12 * dt));
          camera.rotateOnWorldAxis(camera.up, step);
          yaw -= step;
          dirty = true;
        }
        if (!dirty || !inside || drag) break;
        dirty = false;
        const p = pick();
        if (p !== hover) {
          clear();
          hover = p;
          if (p) {
            playHUDAnimation(p);
            canvas.style.cursor = "pointer";
          }
        }
        if (p) showHUD(p, camera);
        break;
      }
    }
  }
  return {
    route,
    update,
    home: () => homeward(),
    reset() {
      camera.position.copy(origin);
      camera.quaternion.copy(home);
      active = pending = null;
      looking = false;
      enter(STATE.IDLE);
    },
  };
}
