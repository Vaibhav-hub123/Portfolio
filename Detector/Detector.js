import * as THREE from "three";
import { cacheBounds, projectBounds } from "./projection.js";

const hud = document.querySelector("#planetHUD");
const rings = hud.querySelector("#hud"),
  line = hud.querySelector(".connectorPath");
const connector = hud.querySelector(".connector");
let preferred = 0;
const dot = hud.querySelector(".connector circle"),
  title = hud.querySelector(".labelTitle");
const marker = document.querySelector("#marker");
const controls = document.querySelectorAll(
  "header,#identity,#marker,#route,#options,#help,#companion,.radar,.planet-gauge",
);
const reduced = () => document.documentElement.classList.contains("still");

function overlaps(x, y, w, h, rect) {
  return (
    x < rect.right + 8 &&
    x + w > rect.left - 8 &&
    y < rect.bottom + 8 &&
    y + h > rect.top - 8
  );
}
function placeLabel({ x, y }, r, nearby) {
  const width = title.offsetWidth,
    height = title.offsetHeight;
  const obstacles = [];
  for (const el of controls) {
    const rect = el.getBoundingClientRect();
    if (rect.width && rect.height) obstacles.push(rect);
  }
  if (!preferred) preferred = x > innerWidth / 2 ? -1 : 1;
  const length = THREE.MathUtils.clamp(r * 0.43, 24, 76);
  // Try both sides and progressively steeper radial leads. Near an edge the
  // label can sit above or below the target, even on a narrow phone.
  for (const scale of [1, 0.65, 1.45]) {
    for (const angle of [-28, 28, -50, 50, -12, 12, -74, 74, -90, 90]) {
      const sin = Math.sin((angle * Math.PI) / 180),
        cos = Math.cos((angle * Math.PI) / 180);
      for (const side of [preferred, -preferred]) {
        const x1 = x + side * cos * r,
          y1 = y + sin * r;
        const x2 = x + side * cos * (r + length * scale),
          y2 = y + sin * (r + length * scale);
        const x3 = x2 + side * (width + 6);
        const left = Math.min(x2, x3),
          top = y2 + (angle < 0 ? -height - 4 : 4);
        const l = Math.min(left, x1),
          t = Math.min(top, y1, y2);
        const w = Math.abs(x3 - x1),
          h = Math.max(top + height, y1, y2) - t;
        if (l < 9 || l + w > innerWidth - 9 || t < 9 || t + h > innerHeight - 9)
          continue;
        if (obstacles.some((rect) => overlaps(l, t, w, h, rect))) continue;
        if (
          nearby.some(
            (p) =>
              Math.hypot(
                p.x - THREE.MathUtils.clamp(p.x, l, l + w),
                p.y - THREE.MathUtils.clamp(p.y, t, t + h),
              ) <
              p.radius + 7,
          )
        )
          continue;
        const path = `M${x1} ${y1} L${x2} ${y2} H${x3}`;
        if (line.getAttribute("d") === path) return true;
        line.setAttribute("d", path);
        dot.setAttribute("cx", x1);
        dot.setAttribute("cy", y1);
        title.style.transform = `translate(${left + 3}px,${top}px)`;
        return true;
      }
    }
  }
  return false;
}

let current = null,
  leaving = false,
  fade;
const animations = [];
function cancelMotion() {
  for (const anim of animations) anim.cancel();
  animations.length = 0;
  if (fade) {
    fade.onfinish = null;
    fade.cancel();
    fade = null;
  }
}
function show(planet) {
  if (current === planet && !leaving) return;
  const reenter = current === planet;
  const opacity = reenter ? getComputedStyle(hud).opacity : 0;
  cancelMotion();
  if (!reenter) preferred = 0;
  current = planet;
  leaving = false;
  hud.hidden = false;
  title.textContent = planet.userData.title;
  marker.classList.toggle("detected", planet.userData.name === "origin");
  if (reduced()) return;
  const reveal = (el, frames, duration, delay = 0) =>
    animations.push(
      el.animate(frames, {
        duration,
        delay,
        fill: "backwards",
        easing: "cubic-bezier(.22,.65,.32,1)",
      }),
    );
  reveal(hud, [{ opacity }, { opacity: 1 }], reenter ? 120 : 270);
  if (reenter) return;
  const draw = [{ strokeDashoffset: "1px" }, { strokeDashoffset: "0px" }];
  reveal(hud.querySelector("#outerCircle"), draw, 310);
  reveal(
    hud.querySelector("#outerRing"),
    [{ opacity: 0 }, { opacity: 1 }],
    220,
    60,
  );
  reveal(
    hud.querySelector("#innerRing"),
    [{ opacity: 0 }, { opacity: 0.8 }],
    240,
    100,
  );
  reveal(line, draw, 245, 80);
  reveal(title, [{ opacity: 0 }, { opacity: 1 }], 190, 170);
}
function hide() {
  if (!current || leaving) return;
  leaving = true;
  const finish = () => {
    if (!leaving) return;
    hud.hidden = true;
    current = null;
    leaving = false;
    marker.classList.remove("detected");
    cancelMotion();
  };
  if (reduced()) return finish();
  const opacity = getComputedStyle(hud).opacity;
  fade = hud.animate([{ opacity }, { opacity: 0 }], {
    duration: 175,
    easing: "ease-out",
    fill: "forwards",
  });
  fade.onfinish = finish;
}

export function createDetector(camera, canvas) {
  const bounds = new Map();
  const pointer = new THREE.Vector2(),
    ray = new THREE.Raycaster(),
    hit = new THREE.Vector3(),
    sphere = new THREE.Sphere();
  let inside = false;
  function register(planet, model) {
    bounds.set(planet, cacheBounds(model));
  }
  function refresh() {
    const rect = canvas.getBoundingClientRect();
    for (const [planet, b] of bounds) {
      planet.updateWorldMatrix(true, true);
      projectBounds(b, camera, rect);
      if (!planet.visible || !planet.parent) b.visible = false;
    }
    return rect;
  }
  function pick(x, y, rect, sticky = false) {
    pointer.set(
      (2 * (x - rect.left)) / rect.width - 1,
      1 - (2 * (y - rect.top)) / rect.height,
    );
    ray.setFromCamera(pointer, camera);
    let chosen = null,
      nearest = Infinity;
    for (const [planet, b] of bounds) {
      if (!b.visible) continue;
      sphere.copy(b.world);
      if (sticky && planet === current && !leaving)
        sphere.radius *= 1 + Math.min(0.08, 3 / b.radius);
      if (!ray.ray.intersectSphere(sphere, hit)) continue;
      const d = hit.distanceToSquared(camera.position);
      if (d < nearest) {
        chosen = planet;
        nearest = d;
      }
    }
    return chosen;
  }
  let px = 0,
    py = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (!e.isPrimary || e.pointerType === "touch") return;
    inside = true;
    px = e.clientX;
    py = e.clientY;
  });
  canvas.addEventListener("pointerleave", () => {
    inside = false;
    canvas.style.cursor = "";
    hide();
  });
  function update(enabled) {
    if (!inside && !current) return;
    if (leaving && reduced()) fade?.finish();
    const rect = refresh();
    const planet =
      enabled && inside && document.elementFromPoint(px, py) === canvas
        ? pick(px, py, rect, true)
        : null;
    if (planet) show(planet);
    else hide();
    const cursor = planet ? "pointer" : "";
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
    if (!current) return;
    const b = bounds.get(current);
    if (!b?.visible) {
      connector.style.visibility = title.style.visibility = "hidden";
      return;
    }
    // Tighten only the clearance when the silhouette nearly fills the viewport.
    const room = Math.min(b.x, innerWidth - b.x, b.y, innerHeight - b.y) - 3;
    const r = THREE.MathUtils.clamp(room, b.radius * 1.045, b.radius * 1.085);
    const inset = (r - b.radius) * 0.48;
    const near = [];
    for (const other of bounds.values())
      if (other !== b && other.visible) near.push(other);
    const fits = placeLabel(b, r, near);
    title.style.visibility = fits ? "visible" : "hidden";
    connector.style.visibility = fits ? "visible" : "hidden";
    rings.classList.toggle("compact", r < 60);
    rings.style.setProperty("--unit", 100 / r);
    rings.style.setProperty("--inner-radius", (100 * (r - inset)) / r + "px");
    rings.style.width = rings.style.height = 2 * r + "px";
    rings.style.transform = `translate(${b.x - r}px,${b.y - r}px)`;
  }
  return {
    register,
    update,
    hide,
    click(e) {
      camera.updateMatrixWorld();
      return pick(e.clientX, e.clientY, refresh());
    },
  };
}
