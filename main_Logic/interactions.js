import * as THREE from "three";
import { createDirector } from "./director.js";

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
export function setupInteractions(camera, canvas, planets, detector) {
  const director = createDirector(camera, planets);
  let guided = true;
  const origin = camera.position.clone(),
    home = camera.quaternion.clone();
  const from = new THREE.Vector3(),
    start = new THREE.Quaternion(),
    target = new THREE.Quaternion(),
    end = new THREE.Vector3();
  const matrix = new THREE.Matrix4(),
    direction = new THREE.Vector3();
  let state = STATE.IDLE,
    active = null,
    pending = null,
    elapsed = 0,
    looking = false,
    drag = null,
    turnDuration = 0.68,
    keySpeed = 0,
    yaw = 0;
  const keys = new Set();
  const blocked = () =>
    document.querySelector("dialog[open]") ||
    document.body.classList.contains("quick");
  function enter(next) {
    state = next;
    elapsed = 0;
    start.copy(camera.quaternion);
    from.copy(camera.position);
    if (next !== STATE.IDLE || blocked()) detector.hide();
    keys.clear();
    yaw = 0;
    if (next !== STATE.IDLE) drag = null;
    keySpeed = 0;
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
    if (state !== STATE.RETURNING) enter(STATE.RETURNING);
    else window.dispatchEvent(new CustomEvent("flight", { detail: { state } }));
  }
  function route(name, look = false) {
    if (director.busy) {
      pending = { name, look };
      return;
    }
    const planet = planets.find((p) => p.userData.name === name);
    if (!planet) return;
    if (
      active === planet &&
      looking === look &&
      (state === STATE.ROTATING || state === STATE.WAITING)
    )
      return;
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
    const angle = camera.quaternion.angleTo(target);
    turnDuration =
      angle < 0.001 ? 0 : Math.min(0.83, 0.22 + 0.28 * Math.sqrt(angle));
    enter(STATE.ROTATING);
  }
  function manual(delta) {
    if (guided || director.busy || state !== STATE.IDLE) return;
    if (active) {
      active = null;
      looking = false;
      enter(STATE.IDLE);
    }
    yaw += delta;
  }
  canvas.onwheel = (e) => {
    if (guided) return;
    e.preventDefault();
    manual(-e.deltaY * 0.002);
  };
  canvas.onpointerdown = (e) => {
    if (guided || director.busy || state !== STATE.IDLE) return;
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      planet: detector.click(e),
      x: e.clientX,
      y: e.clientY,
      last: e.clientX,
      moved: false,
    };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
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
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("keydown", (e) => {
    if (
      guided ||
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
    if (director.update(dt, reduced)) {
      if (!director.busy && pending) {
        const next = pending;
        pending = null;
        route(next.name, next.look);
      }
      return;
    }
    if (guided) return;
    elapsed += dt;
    const ease = (duration) => {
      const t = reduced ? 1 : Math.min(1, elapsed / duration);
      return t * t * (3 - 2 * t);
    };
    switch (state) {
      case STATE.ROTATING: {
        const t = turnDuration ? ease(turnDuration) : 1;
        camera.quaternion.slerpQuaternions(start, target, t);
        if (t === 1) {
          const remaining = elapsed - turnDuration;
          enter(looking ? STATE.IDLE : STATE.WAITING);
          if (!looking) elapsed = Math.max(0, remaining);
        }
        break;
      }
      case STATE.WAITING:
        if (reduced || elapsed >= 0.065) {
          const remaining = elapsed - 0.065;
          enter(STATE.TRAVELLING);
          elapsed = Math.max(0, remaining);
        }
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
          detector.hide();
          break;
        }
        const input =
          Number(keys.has("a") || keys.has("ArrowLeft")) -
          Number(keys.has("d") || keys.has("ArrowRight"));
        // Integrate smoothed key velocity analytically, independent of frame rate.
        const speed = input * 1.25,
          gain = reduced ? 1 : -Math.expm1(-16 * dt);
        const keyStep =
          speed * dt + (reduced ? 0 : ((keySpeed - speed) * gain) / 16);
        keySpeed += (speed - keySpeed) * gain;
        const step = yaw * gain;
        yaw -= step;
        if (Math.abs(step + keyStep) > 1e-8)
          camera.rotateOnWorldAxis(camera.up, step + keyStep);
        break;
      }
    }
  }
  return {
    compose(free, name) {
      guided = !free;
      active = pending = drag = null;
      looking = false;
      enter(STATE.IDLE);
      detector.hide();
      director.compose(free, name);
    },
    resize: () => director.resize(),
    route,
    update,
    canHover: () =>
      !guided && !director.busy && state === STATE.IDLE && !blocked(),
    home() {
      if (director.busy) {
        pending = null;
        director.compose(true, "origin");
      } else homeward();
    },
  };
}
