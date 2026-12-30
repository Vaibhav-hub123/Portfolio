import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

export function createPlanet(scene, modelPath, size, x, y, z, callback) {
  loader.load(
    modelPath,
    (gltf) => {
      const planet = gltf.scene;
      planet.position.set(x, y, z);
      planet.scale.set(size, size, size);
      scene.add(planet);
      if (callback) callback(planet);
    },
    undefined,

    () => {
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(size, 40, 32),
        new THREE.MeshStandardMaterial({ color: 0x346496, roughness: 0.8 }),
      );
      planet.position.set(x, y, z);
      scene.add(planet);
      callback(planet);
    },
  );
}
