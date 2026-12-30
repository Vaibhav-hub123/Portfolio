import * as THREE from "three";

const hud = document.getElementById("planetHUD");

const worldPos = new THREE.Vector3();
const label = document.querySelector(".planetLabel"),
  connector = document.querySelector(".connector");
const centerVec = new THREE.Vector3();

export function showHUD(planet, camera) {
  const radius = planet.userData.size;
  planet.getWorldPosition(centerVec);
  worldPos.copy(centerVec).project(camera);

  const x = (worldPos.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-worldPos.y * 0.5 + 0.5) * window.innerHeight;
  hud.style.left = Math.round(x) + "px";
  hud.style.top = Math.round(y) + "px";

  const distance = camera.position.distanceTo(centerVec);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const pixelsPerUnit = window.innerHeight / (2 * Math.tan(fov / 2) * distance);
  const worldRadius = radius * camera.zoom;
  const hudSize = worldRadius * 2 * pixelsPerUnit * 2;
  hud.style.width = hudSize + "px";
  hud.style.height = hudSize + "px";
  hud.style.opacity = 1;

  const labelOffset = hudSize * 0.3125;
  if (x < window.innerWidth / 2) {
    label.style.left = `calc(50% + ${labelOffset}px)`;
    label.style.right = "auto";
    label.classList.add("right");
    label.classList.remove("left");
    connector.style.transform = "scaleX(-1)";
  } else {
    label.style.right = `calc(50% + ${labelOffset}px)`;
    label.style.left = "auto";
    label.classList.add("left");
    label.classList.remove("right");
    connector.style.transform = "scaleX(1)";
  }
}

export function hideHUD() {
  hud.style.opacity = 0;
  label.style.opacity = 0;
  labelTitle.textContent = "";
  hud.hidden = true;
}
export function initHUD() {
  hideHUD();
}
export function playHUDAnimation(planet) {
  hud.hidden = false;
  label.style.opacity = 1;
  labelTitle.textContent = planet.userData.title;
  if (!document.documentElement.classList.contains("still"))
    hud.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
}
const labelTitle = document.querySelector(".labelTitle");
