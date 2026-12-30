import * as THREE from "three";

// Radius in scene units. The scene spins the group, drift is relative rad/s.
// Coverage sets the weather threshold (higher values give clearer skies).
export const originPreset = {
  radius: 6,
  seed: 2731,
  scale: 3.4,
  relief: 0.003,
  deep: 0x101d44,
  shelf: 0x20528c,
  lagoon: 0x68c6df,
  forest: 0x337468,
  rock: 0x929592,
  cloud: 0xd5e8ed,
  air: 0x68caff,
  coverage: 0.09,
  drift: 0.004,
  haze: 0.52,
};

// Palette stops run from basin to summit, or from dark jets to bright
// cloud tops on Skills. All colors are sRGB, converted by THREE.Color.
export const planetPresets = {
  origin: originPreset,
  about: {
    kind: "desert",
    seed: 1483,
    scale: 3.1,
    relief: 0.004,
    deep: 0x432734,
    shelf: 0x955042,
    lagoon: 0xc17853,
    forest: 0xe1a46e,
    rock: 0xffdfa9,
    cloud: 0xffdfc2,
    air: 0xffad7a,
    coverage: 0.21,
    drift: -0.006,
    haze: 0.28,
  },
  projects: {
    kind: "archipelago",
    seed: 9381,
    scale: 4.3,
    relief: 0.0036,
    deep: 0x092639,
    shelf: 0x127477,
    lagoon: 0x86ebc6,
    forest: 0x488052,
    rock: 0xb7c077,
    cloud: 0xeaffee,
    air: 0x65dfcc,
    coverage: 0.13,
    drift: 0.005,
    haze: 0.4,
  },
  skills: {
    kind: "giant",
    seed: 694,
    scale: 5,
    deep: 0x211e56,
    shelf: 0x494483,
    lagoon: 0x527fbc,
    forest: 0x80c9df,
    rock: 0xd7e9ff,
    cloud: 0xc5dcff,
    air: 0x87acff,
    coverage: 0.17,
    drift: 0.012,
    haze: 0.46,
  },
};

// One repeating lattice shared by both shaders. Sampling in object space
// makes the longitude seam and the polar UV singularities irrelevant.
function lattice(seed) {
  const bytes = new Uint8Array(64 ** 3);
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const t = new THREE.Data3DTexture(bytes, 64, 64, 64);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

const vertexShader = `
varying vec3 localDir, eye;
void main(){
  localDir = normal;
  vec4 mv = modelViewMatrix * vec4(position,1.);
  eye = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const common = `
#include <common>
#include <lights_pars_begin>
varying vec3 localDir, eye;
uniform mat3 normalMatrix;
uniform highp sampler3D field;
uniform vec3 deep, shelf, lagoon, forest, rock, cloud, air;
uniform float scale, relief, coverage, haze;
float noise3(vec3 p){
  vec3 f=fract(p);
  return texture(field,(floor(p)+smoothstep(0.,1.,f)+.5)/64.).r*2.-1.;
}
float fractal(vec3 p){
  float a=.55, sum=0.;
  for(int i=0;i<OCTAVES;i++){
    sum+=a*noise3(p);
    p=p.yzx*2.09+vec3(13.,3.,7.);
    a*=.53;
  }
  return sum;
}
void main(){
  vec3 p=normalize(localDir), N=normalize(normalMatrix*p), V=normalize(eye);
  // Three supplies view-space directions and linear intensity-scaled colors.
  DirectionalLight sun=directionalLights[0], rim=directionalLights[1];
  float mu=dot(N,sun.direction);
  float day=smoothstep(-.28,.45,mu);
  float edge=pow(1.-abs(clamp(dot(N,V),-1.,1.)),3.);
  vec3 key=sun.color/PI;
  vec3 bounce=rim.color*.19*max(dot(N,rim.direction),0.);
  vec3 fill=vec3(.038,.062,.115)+bounce;
`;

const terrain = `
  vec3 q=p*scale;
  vec3 warp=vec3(fractal(q*.85),fractal(q*.85+7.),fractal(q*.85-9.));
  q+=warp*.72;
  float h=fractal(q)+.24*fractal(q*4.7)-.085;
  #ifdef ARCHIPELAGO
    // Broken chains of islands along a broad submerged ridge.
    h+=.105-.33*abs(fractal(q*.52+13.))+.13*fractal(q*9.);
  #endif
  float land=smoothstep(-.012,.018,h);
  float ridge=1.-abs(fractal(q*6.));
  float upland=smoothstep(.01,.32,h)*ridge*ridge;
  float grain=fractal(q*22.);
  vec3 water=mix(deep,shelf,smoothstep(-.54,.0,h));
  water=mix(water,lagoon,.55*smoothstep(-.085,.0,h));
  vec3 soil=mix(forest,rock,clamp(.18+upland+.42*grain+.4*warp.x,0.,1.));
  soil=mix(soil,cloud,smoothstep(.82,1.09,upland+grain*.25));
  vec3 base=mix(water,soil,land);
  // Screen-space surface gradient keeps the limb geometrically smooth.
  float height=relief*(upland+.16*grain)*land;
`;

const desert = `
  vec3 q=p*scale;
  q+=.86*vec3(fractal(q),fractal(q+5.),fractal(q-7.));
  float h=fractal(q)+.2*fractal(q*4.);
  float grain=fractal(q*25.);
  float strata=sin(32.*h+2.*grain);
  float mesa=smoothstep(.04,.095,h);
  float chasm=1.-smoothstep(.0,.055,abs(h+.13));
  vec3 base=mix(shelf,lagoon,smoothstep(-.44,.06,h));
  base=mix(base,forest,mesa*.68);
  base=mix(base,deep,chasm*.54);
  base=mix(base,rock,smoothstep(.3,.66,h+.16*grain));
  base*=1.+.08*strata+.33*grain;
  float height=relief*(h+.34*mesa-.2*chasm+.11*grain);
`;

const giant = `
  // Shear the turbulent flow along the tilted local equator.
  vec3 q=p*scale;
  float eddy=fractal(q*.66);
  float lat=p.y+.046*eddy+.016*fractal(q*2.);
  vec3 jet=vec3(q.x,lat*48.,q.z);
  float fine=fractal(jet*2.);
  float bands=.45*sin(lat*23.+eddy)+.24*sin(lat*53.)+.55*fractal(jet);
  vec3 base=mix(deep,shelf,smoothstep(-.8,-.15,bands));
  base=mix(base,lagoon,smoothstep(-.25,.24,bands));
  base=mix(base,forest,smoothstep(.2,.65,bands));
  base=mix(base,rock,smoothstep(.48,.96,bands+fine*.46));
  base*=1.+fine*.32;
  float height=0.;
`;

const lighting = `
  #ifdef GIANT
  vec3 normalBump=N;
  #else
  vec3 dx=dFdx(-eye), dy=dFdy(-eye);
  vec3 a=cross(dy,N), b=cross(N,dx);
  vec3 grad=(a*dFdx(height)+b*dFdy(height))/max(dot(dx,a),1.e-9);
  vec3 normalBump=normalize(N-grad*length(eye)*.55);
  #endif
  float diffuse=max(0.,dot(normalBump,sun.direction)*.88+.12);
  vec3 color=base*(fill+key*diffuse*day);
  #ifdef OCEAN
  float gloss=pow(max(dot(N,normalize(V+sun.direction)),0.),48.+22.*warp.z);
  color+=key*vec3(.42,.65,.85)*gloss*day*(1.-land)*(.23+.09*grain);
  #endif
  color+=air*haze*(.065*day+edge*(.14+1.42*day))+bounce*edge*.42;
  gl_FragColor=vec4(color,1.);
`;

const cloudShader = `
  vec3 q=p*5.;
  float flow=fractal(q*.6);
  q+=vec3(flow,-.42*flow,fractal(q+11.))*.95;
  q.y+=.35*sin(q.x+q.z);
  q.y*=1.65;
  #ifdef GIANT
    q.y=p.y*32.+flow;
  #endif
  float mist=fractal(q)+.48*fractal(q*5.4)+.23*fractal(q*17.);
  float density=smoothstep(coverage,.66,mist);
  gl_FragColor=vec4(cloud*(fill+key*day*(.26+.84*max(mu,0.))),density*.95);
`;

const skyShader = `
  // Back faces are occluded by the globe except at the outer limb.
  float fade=smoothstep(.0,.25,abs(dot(N,V)));
  gl_FragColor=vec4(air,haze*fade*(.13+.86*day));
`;

export function createProceduralPlanet(options = {}) {
  const config = { ...originPreset, ...options };
  const isGiant = config.kind === "giant";
  const surfaceShader =
    (isGiant ? giant : config.kind === "desert" ? desert : terrain) + lighting;
  const group = new THREE.Group();
  const uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  uniforms.field = { value: lattice(config.seed) };
  for (const name of [
    "deep",
    "shelf",
    "lagoon",
    "forest",
    "rock",
    "cloud",
    "air",
  ])
    uniforms[name] = { value: new THREE.Color(config[name]) };
  for (const name of ["scale", "relief", "coverage", "haze"])
    uniforms[name] = { value: config[name] };

  let geometry = new THREE.SphereGeometry(config.radius, 96, 64);
  function layer(shader, size, order) {
    const material = new THREE.ShaderMaterial({
      lights: true,
      uniforms: { ...uniforms },
      vertexShader,
      defines: {
        OCTAVES: 5,
        GIANT: isGiant,
        ARCHIPELAGO: config.kind === "archipelago",
        OCEAN: !isGiant && config.kind !== "desert",
      },
      fragmentShader:
        common +
        shader +
        `
        #include <colorspace_fragment>
      }`,
      transparent: !!order,
      depthWrite: !order,
      side: order === 2 ? THREE.BackSide : THREE.FrontSide,
      blending: order === 2 ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(size);
    mesh.renderOrder = order;
    if (order) mesh.raycast = () => {};
    group.add(mesh);
    return mesh;
  }
  const surface = layer(surfaceShader, 1, 0);
  const clouds = layer(cloudShader, 1.007, 1);
  layer(skyShader, 1.028, 2);
  return {
    group,
    surface,
    update(dt) {
      clouds.rotation.y += config.drift * dt;
    },
    setQuality(full) {
      const segments = full ? 192 : 96;
      if (geometry.parameters.widthSegments === segments) return;
      geometry.dispose();
      geometry = new THREE.SphereGeometry(
        config.radius,
        segments,
        full ? 128 : 64,
      );
      for (const mesh of group.children) {
        mesh.geometry = geometry;
        mesh.material.defines.OCTAVES = full ? 7 : 5;
        mesh.material.needsUpdate = true;
      }
    },
  };
}
