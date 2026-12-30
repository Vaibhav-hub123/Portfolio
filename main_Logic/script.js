import * as THREE from "three"; // importing three js
import { createStars } from "../world/stars.js";
import {
  createAmbientDetails,
  updateAmbientDetails,
  loadMeteorModel,
} from "../world/ambient.js";
import { createPlanet } from "../world/planets.js";
import { createSkillsPlanet } from "../world/skillsPlanet.js";
import { setupInteractions } from "./interactions.js";
import { initHUD } from "../Detector/Detector.js";
import { createNebulas, updateNebulas } from "../world/nebulas.js";
import { initRadarPlanets, updateRadarPlanets } from "../scanner/scanner.js";

const planetData = [
  {
    name: "origin",
    title: "ORIGIN",
    about: "The story behind the developer",
    model: "./assets/3dPlanets/planet1.glb",
    size: 6,
    rotationSpeed: 0.00072,
    position: [0, 0, -19],
  },
  {
    name: "about",
    title: "ABOUT",
    about: "A closer look at the person behind the code",
    model: "./assets/3dPlanets/planet2.glb",
    size: 6,
    rotationSpeed: -0.00048,
    position: [-38, 29, -93],
  },
  {
    name: "projects",
    title: "PROJECTS",
    about: "Selected builds, experiments, and ideas",
    model: "./assets/3dPlanets/planet3.glb",
    size: 10,
    rotationSpeed: 0.00034,
    approachDistance: 15.5,
    position: [100, -20, 80],
  },
  {
    name: "skills",
    title: "SKILLS",
    about: "Tools, technologies, and strengths",
    procedural: true,
    size: 4.5,
    rotationSpeed: 0.00135,
    approachDistance: 10,
    position: [-100, -5, 107],
  },
];
export function startScene(onLoss) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030916);
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 6000);
  const renderer = new THREE.WebGLRenderer({
    antialias: innerWidth > 800,
    powerPreference: "low-power",
  });
  const canvas = renderer.domElement;
  canvas.setAttribute(
    "aria-label",
    "Space view. Drag to rotate or select a planet to travel.",
  );
  document.querySelector("#universe").append(canvas);
  initHUD();
  initRadarPlanets(planetData);
  const stars = [
    createStars(scene, 8500, 0.8, 1.6, 0xcadfff),
    createStars(scene, 1700, 2, 3, 0xffffff),
    createStars(scene, 170, 4, 7, 0xb4d6ff),
    createStars(scene, 65, 6, 8, 0xffead1),
  ];
  createAmbientDetails(scene);
  createNebulas(scene);
  const sun = new THREE.DirectionalLight(0xfff2e2, 3.3);
  sun.position.set(-8, 6, 3);
  const rim = new THREE.DirectionalLight(0x72baff, 2.6);
  rim.position.set(4, 2, -7);
  scene.add(sun, rim, new THREE.HemisphereLight(0xc3dcff, 0x30477d, 0.68));
  const planets = planetData.map((data) => {
    const root = new THREE.Group();
    root.position.set(...data.position);
    root.userData = { ...data };
    scene.add(root);
    if (data.procedural)
      createSkillsPlanet(root, { ...data, position: [0, 0, 0] });
    else
      createPlanet(root, data.model, data.size, 0, 0, 0, (model) => {
        if (data.name === "origin") document.body.classList.add("loaded");
      });
    return root;
  });
  const flight = setupInteractions(camera, canvas, planets);
  let quality = "auto",
    ratio = 1,
    full = true,
    previous = 0,
    time = 0,
    frame = 0,
    lost = false,
    slow = 0,
    previousIntro = -1;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    full =
      quality === "high" ||
      (quality === "auto" && w > 800 && navigator.hardwareConcurrency > 4);
    ratio = Math.min(
      devicePixelRatio,
      full ? 1.5 : 1,
      Math.sqrt((full ? 3200000 : 980000) / (w * h)),
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    previousIntro = -1;
    camera.updateProjectionMatrix();
    stars[0].geometry.setDrawRange(0, full ? 8500 : 4300);
  }
  window.addEventListener("resize", resize);
  resize();
  let intro = 1;
  function draw(now) {
    const dt = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
    previous = now;
    const still = document.documentElement.classList.contains("still");
    const target = document.body.classList.contains("intro") ? 1 : 0;
    intro = still ? target : THREE.MathUtils.damp(intro, target, 9, dt);
    if (Math.abs(intro - target) < 0.001) intro = target;
    const portrait = innerWidth <= 760 && innerHeight > innerWidth;
    const w = innerWidth,
      h = innerHeight;
    const zoom = portrait
      ? Math.min(1, (w / h) * 1.26)
      : Math.min(1, (w / h) * 0.72);
    if (previousIntro !== intro) {
      previousIntro = intro;
      if (intro) {
        camera.zoom = 1 + (zoom - 1) * intro;
        camera.setViewOffset(
          w,
          h,
          -w * (portrait ? 0 : 0.216) * intro,
          h * (portrait ? 0.238 : 0.032) * intro,
          w,
          h,
        );
      } else if (camera.view?.enabled) {
        camera.zoom = 1;
        camera.clearViewOffset();
      }
    }
    flight.update(dt, still);
    if (!still) {
      time += dt;
      if (full && time > 6) loadMeteorModel();
      stars.forEach((field, i) => {
        field.rotation.y = time * (i + 1) * 0.00049;
        field.material.opacity = 0.83 + 0.15 * Math.sin(time * 0.65 + i);
      });
      planets.forEach((root) => {
        const obj = root.children[0];
        if (!obj) return;
        const { spinGroup, ringGroup } = obj.userData;
        const spin = root.userData.rotationSpeed * dt * 60;
        (spinGroup || obj).rotation.y += spin;
        if (ringGroup) ringGroup.rotation.y += spin * 0.12;
      });
    }
    updateNebulas(time, camera, dt);
    updateAmbientDetails(time, full && !still);
    updateRadarPlanets(camera);
    renderer.render(scene, camera);
    if (quality === "auto" && ratio > 0.75) {
      slow = dt > 0.033 ? slow + 1 : 0;
      if (slow >= 30) {
        ratio = Math.max(0.75, ratio * 0.8);
        renderer.setPixelRatio(ratio);
        slow = 0;
      }
    }
    frame = requestAnimationFrame(draw);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!document.hidden && !lost && !document.body.classList.contains("quick"))
      frame = requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", resume);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lost = true;
    resume();
    onLoss(true);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    onLoss(false);
    resume();
  });
  resume();
  return {
    ...flight,
    resume,
    quality(value) {
      quality = value;
      resize();
    },
  };
}
