import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowUpRight, ChevronDown, ChevronUp, Compass, Pause, Play, RotateCcw } from 'lucide-react';
import { PageRoute } from '../types/roamora';

type BiomeKey = 'himalaya' | 'tea-hills' | 'lagoon';
type LightingKey = 'day' | 'golden' | 'night';

interface BiomeMeta {
  key: BiomeKey;
  label: string;
  region: string;
  destinationId: string;
  destinationLabel: string;
  summary: string;
  elevation: string;
}

const BIOMES: BiomeMeta[] = [
  {
    key: 'himalaya',
    label: 'Himalayan Valley',
    region: 'Tirthan & Spiti Relief',
    destinationId: 'tirthan-valley',
    destinationLabel: 'Explore Tirthan Valley',
    summary: 'Snow-dusted granite ridges, cedar timber lodge, glacial river bend, and alpine pine clusters.',
    elevation: '1,600 – 4,200 m',
  },
  {
    key: 'tea-hills',
    label: 'Tea Estate Hills',
    region: 'Munnar & Coorg Relief',
    destinationId: 'munnar',
    destinationLabel: 'Explore Munnar',
    summary: 'Soft rolling Western Ghats slopes, manicured estate contours, mist pond, and veranda cottage.',
    elevation: '1,100 – 2,100 m',
  },
  {
    key: 'lagoon',
    label: 'Tropical Lagoon',
    region: 'Fulidhoo & Gokarna Relief',
    destinationId: 'fulidhoo-maldives',
    destinationLabel: 'Explore Fulidhoo',
    summary: 'Warm coral sand cay, translucent turquoise shallows, jetty pavilion, and swaying coastal palms.',
    elevation: '0 – 18 m',
  },
];

interface Explore3DPageProps {
  theme: 'light' | 'dark';
  onSelectDestination: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa offscreen|angle.*swiftshader/i.test(renderer);
  } catch {
    return true;
  }
}

function createCompassDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#0F2C27';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#C99E48';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(c, c, c - 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(216,199,167,0.45)';
  ctx.beginPath();
  ctx.arc(c, c, c - 44, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 9 === 0;
    const r1 = c - (major ? 50 : 34);
    const r2 = c - 22;
    ctx.strokeStyle = major ? '#D8C7A7' : 'rgba(216,199,167,0.35)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.stroke();
  }

  ctx.fillStyle = '#F7F5EF';
  ctx.font = '600 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = [
    { t: 'N', x: c, y: 68 },
    { t: 'E', x: size - 68, y: c },
    { t: 'S', x: c, y: size - 68 },
    { t: 'W', x: 68, y: c },
  ];
  labels.forEach((l) => ctx.fillText(l.t, l.x, l.y));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createTerrainRoughnessTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(175 + rand() * 68);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function terrainHeight(biome: BiomeKey, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const radius = 8.4;
  if (r > radius) return -0.6;
  const edgeFade = Math.max(0, 1 - Math.pow(r / radius, 3.2));

  if (biome === 'himalaya') {
    const ridge1 = Math.exp(-Math.pow((x + 3.2) * 0.34, 2) - Math.pow((z + 2.8) * 0.36, 2)) * 4.7;
    const ridge2 = Math.exp(-Math.pow((x - 3.6) * 0.38, 2) - Math.pow((z + 3.0) * 0.34, 2)) * 3.9;
    const ridge3 = Math.exp(-Math.pow((x + 0.3) * 0.35, 2) - Math.pow((z + 4.4) * 0.42, 2)) * 5.3;
    const crag =
      Math.sin(x * 1.15) * Math.cos(z * 1.05) * 0.42 +
      Math.sin(x * 2.4 + z * 1.7) * 0.16;
    const riverChannel = Math.exp(-Math.pow((x - Math.sin(z * 0.42) * 1.4) * 0.85, 2)) * (z > -2.5 ? 1.35 : 0.25);
    const lodgePad = Math.exp(-Math.pow((x - 2.1) * 0.65, 2) - Math.pow((z - 1.6) * 0.65, 2));
    const h = (0.75 + ridge1 + ridge2 + ridge3 + crag - riverChannel) * edgeFade;
    return h * (1 - lodgePad * 0.65) + 0.92 * lodgePad;
  }

  if (biome === 'tea-hills') {
    const hill1 = Math.exp(-Math.pow((x + 2.6) * 0.28, 2) - Math.pow((z + 2.2) * 0.3, 2)) * 3.1;
    const hill2 = Math.exp(-Math.pow((x - 3.0) * 0.3, 2) - Math.pow((z + 1.5) * 0.32, 2)) * 2.65;
    const hill3 = Math.exp(-Math.pow((x - 0.6) * 0.32, 2) - Math.pow((z - 2.7) * 0.34, 2)) * 1.4;
    const raw = (0.6 + hill1 + hill2 + hill3 + Math.sin(x * 0.7) * Math.cos(z * 0.7) * 0.35) * edgeFade;
    // Gentle terraced contour stepping
    const terraced = raw * 0.72 + (Math.round(raw * 4.5) / 4.5) * 0.28;
    const pond = Math.exp(-Math.pow((x + 2.2) * 0.62, 2) - Math.pow((z - 2.2) * 0.62, 2)) * 1.45;
    return terraced - pond;
  }

  // Lagoon biome
  const mainIsland = Math.exp(-Math.pow((x + 1.1) * 0.31, 2) - Math.pow((z + 0.8) * 0.34, 2)) * 1.45;
  const sandbar = Math.exp(-Math.pow((x - 3.1) * 0.45, 2) - Math.pow((z - 1.8) * 0.45, 2)) * 0.75;
  const dune = Math.sin(x * 0.9 + z * 0.6) * 0.08;
  return (-0.42 + mainIsland + sandbar + dune) * edgeFade;
}

function buildLodgePavilion(biome: BiomeKey): { group: THREE.Group; windowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f6c64, roughness: 0.92, metalness: 0.04 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: biome === 'lagoon' ? 0x9c764e : 0x5c3f28,
    roughness: 0.76,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: biome === 'tea-hills' ? 0xf2ede2 : biome === 'lagoon' ? 0xebe1cf : 0xdccbb2,
    roughness: 0.85,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: biome === 'tea-hills' ? 0x204d43 : biome === 'lagoon' ? 0xb88b52 : 0x354341,
    roughness: 0.62,
    metalness: biome === 'tea-hills' ? 0.18 : 0.06,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xffa63d,
    emissiveIntensity: 0.6,
    roughness: 0.2,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99e48, roughness: 0.3, metalness: 0.8 });

  // Stone foundation plinth (y bottom at 0)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 1.35), stoneMat);
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Extended timber veranda deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.07, 1.85), woodMat);
  deck.position.set(0, 0.275, 0.22);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Main cabin body
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.68, 1.02), wallMat);
  cabin.position.set(0, 0.65, -0.04);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Four veranda timber posts
  const postGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.68, 8);
  const postXs = [-0.78, -0.28, 0.28, 0.78];
  postXs.forEach((px) => {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 0.65, 0.92);
    post.castShadow = true;
    group.add(post);
  });

  // Door frame & warm glowing windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.04), woodMat);
  door.position.set(0, 0.55, 0.48);
  group.add(door);

  const winGeo = new THREE.BoxGeometry(0.26, 0.22, 0.04);
  [-0.4, 0.4].forEach((wx) => {
    const wFront = new THREE.Mesh(winGeo, windowMat);
    wFront.position.set(wx, 0.68, 0.48);
    group.add(wFront);
    const wBack = new THREE.Mesh(winGeo, windowMat);
    wBack.position.set(wx, 0.68, -0.56);
    group.add(wBack);
  });

  // Pitched 2-slope gable roof (composite)
  const slopeGeo = new THREE.BoxGeometry(2.14, 0.07, 1.24);
  const slopeL = new THREE.Mesh(slopeGeo, roofMat);
  slopeL.position.set(0, 1.21, -0.26);
  slopeL.rotation.x = -0.48;
  slopeL.castShadow = true;
  group.add(slopeL);

  const slopeR = new THREE.Mesh(slopeGeo, roofMat);
  slopeR.position.set(0, 1.21, 0.52);
  slopeR.rotation.x = 0.48;
  slopeR.castShadow = true;
  group.add(slopeR);

  // Brass ridge cap
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.18, 8), brassMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 1.46, 0.13);
  group.add(ridge);

  // Chimney for mountain / hill lodges
  if (biome !== 'lagoon') {
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), stoneMat);
    chimney.position.set(0.55, 1.48, -0.22);
    chimney.castShadow = true;
    group.add(chimney);
  } else {
    // Coastal wooden jetty leading into lagoon water
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 2.4), woodMat);
    jetty.position.set(0, 0.24, 2.15);
    jetty.receiveShadow = true;
    group.add(jetty);
    for (let i = 0; i < 3; i++) {
      [-0.2, 0.2].forEach((jx) => {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), woodMat);
        piling.position.set(jx, -0.1, 1.5 + i * 0.8);
        group.add(piling);
      });
    }
  }

  // Hanging lantern on veranda
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), windowMat);
  lantern.position.set(0, 0.92, 0.82);
  group.add(lantern);

  return { group, windowMat };
}

function buildCompassStar(): THREE.Group {
  const star = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44a,
    roughness: 0.26,
    metalness: 0.86,
  });
  const darkBrass = new THREE.MeshStandardMaterial({
    color: 0x153c35,
    roughness: 0.45,
    metalness: 0.4,
  });

  const pointGeo = new THREE.ConeGeometry(0.11, 0.48, 4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cone = new THREE.Mesh(pointGeo, i === 0 ? goldMat : i % 2 === 0 ? goldMat : darkBrass);
    cone.position.set(Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24);
    cone.rotation.z = -Math.sin(a) * (Math.PI / 2);
    cone.rotation.x = Math.cos(a) * (Math.PI / 2);
    star.add(cone);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), goldMat);
  star.add(hub);
  return star;
}

export function Explore3DPage({ theme, onSelectDestination, onNavigate }: Explore3DPageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const [biome, setBiome] = useState<BiomeKey>('himalaya');
  const [lighting, setLighting] = useState<LightingKey>(theme === 'dark' ? 'night' : 'day');
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const activeBiome = BIOMES.find((b) => b.key === biome) ?? BIOMES[0];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftGl = detectSoftwareWebGL();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lighting === 'night' ? 0.92 : lighting === 'golden' ? 1.08 : 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColors: Record<LightingKey, number> = {
      day: biome === 'lagoon' ? 0xddeee9 : 0xe9eee8,
      golden: 0xe6cbb2,
      night: 0x0d1816,
    };
    const skyHex = skyColors[lighting];
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, lighting === 'night' ? 0.028 : 0.02);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = lighting === 'night' ? 0.25 : 0.55;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 120);
    const defaultCamPos = new THREE.Vector3(11.5, 8.6, 13.5);
    const defaultTarget = new THREE.Vector3(0, 1.1, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 7;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minPolarAngle = 0.28;
    controls.update();

    resetCamRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight(
      lighting === 'night' ? 0x456b73 : lighting === 'golden' ? 0xffdfc2 : 0xf4f8f5,
      lighting === 'night' ? 0x101c1a : 0x5c6654,
      lighting === 'night' ? 0.55 : 0.85,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      lighting === 'night' ? 0x9ac6dc : lighting === 'golden' ? 0xffb370 : 0xfff4e0,
      lighting === 'night' ? 1.1 : lighting === 'golden' ? 2.4 : 2.15,
    );
    keyLight.position.set(
      lighting === 'golden' ? -13 : 10,
      lighting === 'golden' ? 7.5 : 14,
      lighting === 'golden' ? 9 : 10,
    );
    if (!isSoftGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 36;
      const d = 11;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      lighting === 'night' ? 0xd98254 : 0x9ec8c0,
      lighting === 'night' ? 0.55 : 0.45,
    );
    rimLight.position.set(-10, 6, -11);
    scene.add(rimLight);

    const diorama = new THREE.Group();
    scene.add(diorama);

    // Compass Plinth (multi-part pedestal under terrain)
    const dialTex = createCompassDialTexture();
    const roughTex = createTerrainRoughnessTexture();
    const baseRingMat = new THREE.MeshStandardMaterial({
      color: 0x153c35,
      roughness: 0.58,
      metalness: 0.16,
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc99e48,
      roughness: 0.28,
      metalness: 0.82,
    });

    const lowerBase = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.55, 0.72, 64), baseRingMat);
    lowerBase.position.y = -0.96;
    lowerBase.receiveShadow = true;
    diorama.add(lowerBase);

    const brassRim = new THREE.Mesh(new THREE.TorusGeometry(9.05, 0.11, 14, 72), brassTrimMat);
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = -0.58;
    diorama.add(brassRim);

    const dialDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(9.1, 9.1, 0.08, 64),
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.52, metalness: 0.25 }),
    );
    dialDisc.position.y = -0.6;
    dialDisc.receiveShadow = true;
    diorama.add(dialDisc);

    // Floating north compass marker at plinth edge
    const compassStar = buildCompassStar();
    compassStar.position.set(0, -0.42, 8.75);
    diorama.add(compassStar);

    // Subtle ground table plane for contact feel
    const shadowFloor = new THREE.Mesh(
      new THREE.CircleGeometry(42, 48),
      new THREE.MeshStandardMaterial({
        color: lighting === 'night' ? 0x0a1311 : lighting === 'golden' ? 0xd9bfa6 : 0xdbe2db,
        roughness: 0.96,
        metalness: 0,
      }),
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -1.33;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Sculpted Relief Terrain (radial disc mesh)
    const segs = isSoftGl ? 44 : 68;
    const terrainGeo = new THREE.PlaneGeometry(16.8, 16.8, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const cScratch = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i);
      let z = posAttr.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 8.35) {
        const s = 8.35 / r;
        x *= s;
        z *= s;
        posAttr.setX(i, x);
        posAttr.setZ(i, z);
      }
      const h = terrainHeight(biome, x, z);
      posAttr.setY(i, Math.max(-0.56, h));

      if (biome === 'himalaya') {
        if (h > 3.15) cScratch.setHex(0xf1efe9);
        else if (h > 2.15) cScratch.setHex(0x7c827d);
        else if (h > 0.65) cScratch.setHex(0x4a6953);
        else cScratch.setHex(0x8e8676);
      } else if (biome === 'tea-hills') {
        if (h > 2.1) cScratch.setHex(0x4c8256);
        else if (h > 1.1) cScratch.setHex(0x366945);
        else if (h > 0.25) cScratch.setHex(0x285237);
        else cScratch.setHex(0x6e6a59);
      } else {
        if (h > 0.62) cScratch.setHex(0x528258);
        else if (h > 0.08) cScratch.setHex(0xead9b7);
        else cScratch.setHex(0xc8be9e);
      }

      colors[i * 3] = cScratch.r;
      colors[i * 3 + 1] = cScratch.g;
      colors[i * 3 + 2] = cScratch.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      roughnessMap: roughTex,
      metalness: 0.02,
      flatShading: biome === 'himalaya',
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.castShadow = true;
    terrainMesh.receiveShadow = true;
    diorama.add(terrainMesh);

    // Animated Water Surface
    const waterY = biome === 'lagoon' ? 0.06 : biome === 'tea-hills' ? 0.14 : 0.24;
    const waterSegs = isSoftGl ? 20 : 32;
    const waterGeo = new THREE.CircleGeometry(8.22, waterSegs);
    waterGeo.rotateX(-Math.PI / 2);
    const waterPos = waterGeo.attributes.position as THREE.BufferAttribute;
    const waterBaseY = new Float32Array(waterPos.count);
    for (let i = 0; i < waterPos.count; i++) {
      waterBaseY[i] = waterPos.getY(i);
    }
    const waterMat = new THREE.MeshStandardMaterial({
      color: biome === 'lagoon' ? 0x26a5a1 : biome === 'tea-hills' ? 0x2d6d68 : 0x3f7b8a,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: biome === 'lagoon' ? 0.8 : 0.86,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = waterY;
    waterMesh.receiveShadow = true;
    diorama.add(waterMesh);

    // Hero Lodge / Pavilion placed flush on terrain
    const { group: lodge, windowMat } = buildLodgePavilion(biome);
    const lx = biome === 'himalaya' ? 2.1 : biome === 'tea-hills' ? 0.5 : -0.9;
    const lz = biome === 'himalaya' ? 1.6 : biome === 'tea-hills' ? 0.3 : -0.4;
    const ly = terrainHeight(biome, lx, lz);
    lodge.position.set(lx, ly - 0.05, lz);
    lodge.rotation.y = biome === 'himalaya' ? -0.6 : biome === 'lagoon' ? 0.45 : 0.35;
    diorama.add(lodge);

    windowMat.emissiveIntensity = lighting === 'night' ? 2.1 : lighting === 'golden' ? 1.2 : 0.35;

    let lodgePointLight: THREE.PointLight | null = null;
    if (lighting !== 'day') {
      lodgePointLight = new THREE.PointLight(0xffb45c, lighting === 'night' ? 4.2 : 1.8, 7.5, 1.8);
      lodgePointLight.position.set(lx, ly + 1.1, lz + 0.6);
      diorama.add(lodgePointLight);
    }

    // Deterministic RNG for InstancedMesh foliage & rocks
    let rng = biome === 'himalaya' ? 1031 : biome === 'tea-hills' ? 2089 : 3191;
    const nextRand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    const dummy = new THREE.Object3D();

    if (biome === 'himalaya') {
      const treeCoords: { x: number; y: number; z: number; s: number }[] = [];
      for (let i = 0; i < 260 && treeCoords.length < 72; i++) {
        const a = nextRand() * Math.PI * 2;
        const r = 1.2 + nextRand() * 6.4;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.hypot(x - lx, z - lz) < 1.9) continue;
        const y = terrainHeight(biome, x, z);
        if (y > 0.48 && y < 2.35) {
          treeCoords.push({ x, y, z, s: 0.72 + nextRand() * 0.62 });
        }
      }

      const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.04, 0.06, 0.36, 6),
        new THREE.MeshStandardMaterial({ color: 0x4f3827, roughness: 0.9 }),
        treeCoords.length,
      );
      const coneLow = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.28, 0.56, 7),
        new THREE.MeshStandardMaterial({ color: 0x1d4739, roughness: 0.84 }),
        treeCoords.length,
      );
      const coneHigh = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.2, 0.48, 7),
        new THREE.MeshStandardMaterial({ color: 0x265947, roughness: 0.82 }),
        treeCoords.length,
      );
      trunkInst.castShadow = !isSoftGl;
      coneLow.castShadow = !isSoftGl;
      coneHigh.castShadow = !isSoftGl;

      treeCoords.forEach((t, i) => {
        dummy.position.set(t.x, t.y + 0.16 * t.s, t.z);
        dummy.scale.setScalar(t.s);
        dummy.rotation.set(0, nextRand() * Math.PI, 0);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 0.5 * t.s, t.z);
        dummy.updateMatrix();
        coneLow.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 0.82 * t.s, t.z);
        dummy.updateMatrix();
        coneHigh.setMatrixAt(i, dummy.matrix);
      });
      diorama.add(trunkInst, coneLow, coneHigh);
    } else if (biome === 'tea-hills') {
      const bushCoords: { x: number; y: number; z: number; s: number }[] = [];
      for (let i = 0; i < 360 && bushCoords.length < 110; i++) {
        const a = nextRand() * Math.PI * 2;
        const r = 1.0 + nextRand() * 6.5;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.hypot(x - lx, z - lz) < 1.85) continue;
        const y = terrainHeight(biome, x, z);
        if (y > 0.36) {
          bushCoords.push({ x, y, z, s: 0.65 + nextRand() * 0.55 });
        }
      }
      const bushInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.26, 0),
        new THREE.MeshStandardMaterial({ color: 0x2e6c45, roughness: 0.88 }),
        bushCoords.length,
      );
      bushInst.castShadow = !isSoftGl;
      bushCoords.forEach((b, i) => {
        dummy.position.set(b.x, b.y + 0.1 * b.s, b.z);
        dummy.scale.set(b.s * 1.25, b.s * 0.68, b.s * 1.05);
        dummy.rotation.set(0, nextRand() * Math.PI, 0);
        dummy.updateMatrix();
        bushInst.setMatrixAt(i, dummy.matrix);
      });
      diorama.add(bushInst);
    } else {
      // Coastal palms
      const palmCoords: { x: number; y: number; z: number; s: number; lean: number }[] = [];
      for (let i = 0; i < 200 && palmCoords.length < 28; i++) {
        const a = nextRand() * Math.PI * 2;
        const r = 0.5 + nextRand() * 5.2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (Math.hypot(x - lx, z - lz) < 1.7) continue;
        const y = terrainHeight(biome, x, z);
        if (y > 0.28) {
          palmCoords.push({ x, y, z, s: 0.75 + nextRand() * 0.48, lean: (nextRand() - 0.5) * 0.34 });
        }
      }
      const pTrunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.045, 0.08, 1.25, 6),
        new THREE.MeshStandardMaterial({ color: 0x7c5f42, roughness: 0.88 }),
        palmCoords.length,
      );
      const pCrown = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.55, 0.35, 6),
        new THREE.MeshStandardMaterial({ color: 0x3c7d4d, roughness: 0.78 }),
        palmCoords.length,
      );
      pTrunk.castShadow = !isSoftGl;
      pCrown.castShadow = !isSoftGl;
      palmCoords.forEach((p, i) => {
        const yaw = nextRand() * Math.PI * 2;
        dummy.position.set(p.x, p.y + 0.58 * p.s, p.z);
        dummy.rotation.set(p.lean, yaw, p.lean * 0.5);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        pTrunk.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          p.x + Math.sin(p.lean) * 0.45 * p.s,
          p.y + 1.18 * p.s,
          p.z + Math.sin(p.lean) * 0.3 * p.s,
        );
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        pCrown.setMatrixAt(i, dummy.matrix);
      });
      diorama.add(pTrunk, pCrown);
    }

    // Instanced Rocks
    const rockCount = 34;
    const rockInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: biome === 'lagoon' ? 0xb5aa92 : 0x6f736e,
        roughness: 0.94,
        metalness: 0.03,
      }),
      rockCount,
    );
    for (let i = 0; i < rockCount; i++) {
      const a = nextRand() * Math.PI * 2;
      const r = 1.4 + nextRand() * 6.4;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = terrainHeight(biome, x, z);
      const s = 0.55 + nextRand() * 1.1;
      dummy.position.set(x, Math.max(waterY - 0.15, y + 0.04), z);
      dummy.scale.set(s * 1.2, s * 0.65, s);
      dummy.rotation.set(nextRand(), nextRand(), nextRand());
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
    diorama.add(rockInst);

    // Subtle night stars / warm fireflies
    let sparkPoints: THREE.Points | null = null;
    if (lighting === 'night') {
      const count = 90;
      const pts = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const a = nextRand() * Math.PI * 2;
        const r = 1.5 + nextRand() * 14;
        pts[i * 3] = Math.cos(a) * r;
        pts[i * 3 + 1] = 1.5 + nextRand() * 9.5;
        pts[i * 3 + 2] = Math.sin(a) * r;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      sparkPoints = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: 0xf7e3b5, size: 0.11, transparent: true, opacity: 0.85 }),
      );
      scene.add(sparkPoints);
    }

    // ResizeObserver
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Render loop (zero GC, paced for software WebGL)
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      if (isSoftGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(cb);
        }, 42);
      } else {
        rafId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (autoRotateRef.current) {
        diorama.rotation.y += dt * 0.16;
      }
      compassStar.rotation.y = -diorama.rotation.y;

      // Gentle water ripples
      for (let i = 0; i < waterPos.count; i++) {
        const wx = waterPos.getX(i);
        const wz = waterPos.getZ(i);
        const wave = Math.sin(wx * 0.85 + elapsed * 1.6) * Math.cos(wz * 0.75 + elapsed * 1.2) * 0.022;
        waterPos.setY(i, waterBaseY[i] + wave);
      }
      waterPos.needsUpdate = true;

      if (sparkPoints) {
        sparkPoints.rotation.y = elapsed * 0.03;
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(tick);
    };

    afterDraw(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      ro.disconnect();
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      dialTex.dispose();
      roughTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [biome, lighting]);

  return (
    <div className="bg-[#F7F5EF] dark:bg-[#0E1715]">
      <section className="relative w-full h-[calc(100vh-4rem)] min-h-[540px] max-h-[880px] overflow-hidden">
        {/* Stable Three.js Canvas Mount */}
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label={`Interactive 3D relief model of ${activeBiome.label}`}
        />

        {/* Lightweight Top-Left Title Overlay (solid/rgba surface, NO backdrop-blur over WebGL) */}
        <div
          className="pointer-events-none absolute top-5 left-5 sm:top-7 sm:left-8 max-w-sm rounded-xl px-4 py-3.5 border"
          style={{
            backgroundColor: lighting === 'night' ? 'rgba(13, 24, 22, 0.88)' : 'rgba(247, 245, 239, 0.92)',
            borderColor: lighting === 'night' ? 'rgba(216, 199, 167, 0.22)' : 'rgba(21, 60, 53, 0.14)',
          }}
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#D98254] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>3D Relief Explorer · {activeBiome.elevation}</span>
          </p>
          <h1
            className={`font-display text-xl sm:text-2xl font-semibold mt-0.5 ${
              lighting === 'night' ? 'text-[#F7F5EF]' : 'text-[#153C35]'
            }`}
          >
            {activeBiome.label}
          </h1>
          <p
            className={`text-xs mt-1 leading-relaxed ${
              lighting === 'night' ? 'text-[#EEF1ED]/78' : 'text-[#202522]/75'
            }`}
          >
            {activeBiome.summary}
          </p>
        </div>

        {/* Collapsible Bottom Control Dock (solid rgba, NO backdrop-filter over WebGL) */}
        <div className="absolute bottom-4 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-10 max-w-3xl w-auto sm:w-[92%]">
          <div
            className="rounded-xl border shadow-xl overflow-hidden"
            style={{
              backgroundColor: lighting === 'night' ? 'rgba(15, 29, 26, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              borderColor: lighting === 'night' ? 'rgba(255,255,255,0.14)' : 'rgba(21, 60, 53, 0.15)',
            }}
          >
            <div className="px-4 py-2 flex items-center justify-between gap-3">
              <span
                className={`text-xs font-medium truncate ${
                  lighting === 'night' ? 'text-[#D8C7A7]' : 'text-[#153C35]'
                }`}
              >
                {activeBiome.region} · Drag to orbit, scroll to zoom
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  aria-label={autoRotate ? 'Pause rotation' : 'Resume rotation'}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                    lighting === 'night'
                      ? 'border-white/15 text-[#EEF1ED] hover:bg-white/10'
                      : 'border-[#153C35]/15 text-[#153C35] hover:bg-[#F7F5EF]'
                  }`}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{autoRotate ? 'Pause' : 'Orbit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => resetCamRef.current?.()}
                  aria-label="Reset camera"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                    lighting === 'night'
                      ? 'border-white/15 text-[#EEF1ED] hover:bg-white/10'
                      : 'border-[#153C35]/15 text-[#153C35] hover:bg-[#F7F5EF]'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockOpen((o) => !o)}
                  aria-label={dockOpen ? 'Collapse controls' : 'Expand controls'}
                  className={`inline-flex items-center justify-center w-7 h-7 rounded-md cursor-pointer ${
                    lighting === 'night'
                      ? 'text-[#D8C7A7] hover:bg-white/10'
                      : 'text-[#153C35] hover:bg-[#F7F5EF]'
                  }`}
                >
                  {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {dockOpen && (
              <div
                className="px-4 py-3 border-t flex flex-wrap items-center justify-between gap-3"
                style={{
                  borderColor: lighting === 'night' ? 'rgba(255,255,255,0.1)' : 'rgba(21, 60, 53, 0.1)',
                }}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {BIOMES.map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setBiome(b.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        biome === b.key
                          ? 'bg-[#153C35] text-white'
                          : lighting === 'night'
                            ? 'bg-white/8 text-[#EEF1ED]/85 hover:bg-white/15'
                            : 'bg-[#F7F5EF] text-[#202522]/85 hover:bg-[#D8C7A7]/40'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'day', label: 'Day' },
                        { id: 'golden', label: 'Golden' },
                        { id: 'night', label: 'Night' },
                      ] as { id: LightingKey; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setLighting(m.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          lighting === m.id
                            ? 'bg-[#D98254] text-white'
                            : lighting === 'night'
                              ? 'bg-white/8 text-[#EEF1ED]/80 hover:bg-white/15'
                              : 'bg-[#F7F5EF] text-[#202522]/80 hover:bg-[#D8C7A7]/40'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDestination(activeBiome.destinationId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#153C35] text-white hover:bg-[#0F2C27] cursor-pointer whitespace-nowrap"
                  >
                    <span>{activeBiome.destinationLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#153C35]/10 dark:border-white/10">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-xl font-semibold text-[#153C35] dark:text-[#D8C7A7]">
            Procedural Topographic Dioramas
          </h2>
          <p className="text-sm text-[#202522]/75 dark:text-[#EEF1ED]/75">
            Each terrain is generated directly in WebGL with instanced regional foliage, multi-part
            lodge architecture, animated water, and ROAMORA&apos;s etched brass compass plinth.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('ai-studio')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#D98254] rounded-lg hover:bg-[#C57044] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <span>Open AI Travel Studio</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}
