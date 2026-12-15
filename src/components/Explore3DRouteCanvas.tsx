import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface RouteMapPoint {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

interface Explore3DRouteCanvasProps {
  origin: RouteMapPoint;
  destination: RouteMapPoint;
  enRoutePoints: RouteMapPoint[];
  allPins: RouteMapPoint[];
  onSelectPin?: (id: string) => void;
}

const GLOBE_RADIUS = 2.35;

function latLngToVec3(lat: number, lng: number, radius = GLOBE_RADIUS): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Generates a rich procedural equirectangular canvas texture (zero external 404s)
 * depicting stylized ocean bathymetry, major Eurasian/Indian/SE-Asian/Oceanic landmasses,
 * Himalayan elevation relief, and subtle cartographic graticules in ROAMORA's palette.
 */
function createProceduralEarthTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const project = (lat: number, lng: number): [number, number] => [
    ((lng + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  // Deep forest-teal ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0D2926');
  grad.addColorStop(0.5, '#113A34');
  grad.addColorStop(1, '#0A211E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle bathymetry bands
  ctx.strokeStyle = 'rgba(216, 199, 167, 0.08)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 15) {
    const [, y] = project(lat, 0);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let lng = -180; lng <= 180; lng += 15) {
    const [x] = project(0, lng);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const drawPoly = (coords: [number, number][], fill: string, stroke?: string) => {
    ctx.beginPath();
    coords.forEach(([lat, lng], i) => {
      const [x, y] = project(lat, lng);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  };

  const land = '#265E4D';
  const landStroke = 'rgba(216, 199, 167, 0.35)';

  // Broad Eurasia & Middle East
  drawPoly(
    [
      [36, -9], [44, -8], [50, 2], [58, 10], [66, 22], [70, 60], [68, 120],
      [62, 160], [50, 140], [40, 124], [32, 122], [22, 114], [20, 106],
      [10, 105], [13, 101], [8, 99], [16, 97], [22, 91], [22, 88],
      [27, 88], [30, 80], [35, 74], [32, 69], [25, 66], [26, 56],
      [14, 48], [13, 43], [28, 35], [32, 34], [37, 27], [40, 20], [42, 10],
    ],
    '#1D4B3E',
    'rgba(216, 199, 167, 0.2)',
  );

  // Detailed Indian Subcontinent
  drawPoly(
    [
      [35.5, 74.5], [34.5, 78.5], [31.5, 79.0], [28.0, 88.2], [29.0, 96.5],
      [26.5, 95.5], [23.8, 93.2], [22.0, 91.5], [22.2, 88.3], [19.8, 86.2],
      [16.0, 81.2], [13.0, 80.3], [9.2, 79.2], [8.0, 77.5], [10.0, 76.1],
      [12.9, 74.8], [15.4, 73.8], [19.1, 72.8], [21.6, 72.6], [20.9, 70.3],
      [23.2, 68.7], [24.8, 70.8], [28.5, 70.5], [32.3, 74.2],
    ],
    land,
    landStroke,
  );

  // Himalayan ridge relief highlight
  drawPoly(
    [
      [35, 74], [33, 78], [30, 82], [28, 88], [28.5, 95],
      [26.8, 94], [26.8, 88], [28.5, 81], [31.5, 76], [33.5, 73.5],
    ],
    '#D8C7A7',
    'rgba(247, 245, 239, 0.45)',
  );

  // Western Ghats lush ridge
  drawPoly(
    [
      [19.5, 73.4], [15.5, 74.3], [12.8, 75.6], [10.0, 77.0],
      [8.6, 77.5], [9.8, 76.5], [12.5, 75.0], [15.2, 73.9], [19.0, 73.0],
    ],
    '#347A63',
  );

  // Sri Lanka
  drawPoly(
    [[9.7, 80.0], [8.5, 81.2], [6.1, 81.1], [6.0, 80.1], [7.8, 79.8]],
    land,
    landStroke,
  );

  // Maldives Atoll chain glow
  ctx.fillStyle = '#53B49E';
  for (let lat = -0.5; lat <= 6.8; lat += 1.1) {
    const [x, y] = project(lat, 73.3);
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Andaman & Nicobar chain
  for (let lat = 7.2; lat <= 13.4; lat += 1.0) {
    const [x, y] = project(lat, 92.8);
    ctx.beginPath();
    ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vietnam & Indochina highlight
  drawPoly(
    [[23, 102], [22.8, 106.5], [16, 108.2], [11, 109], [9, 105], [13, 102], [19, 101]],
    land,
    landStroke,
  );

  // Sumatra, Java, Bali & Lombok
  drawPoly([[5.5, 95.3], [1, 100.5], [-5.8, 105.5], [-3, 102], [2, 97.5]], land, landStroke);
  drawPoly([[-6.2, 106], [-7.5, 114.2], [-8.4, 114], [-7.6, 106.4]], land, landStroke);
  drawPoly([[-8.1, 114.5], [-8.8, 115.8], [-8.9, 115.0], [-8.3, 114.4]], '#347A63', landStroke);
  // Borneo & Sulawesi
  drawPoly([[6.5, 116.5], [1, 118.5], [-3.5, 114.5], [-2, 109.5], [2, 110]], '#1F5243', landStroke);

  // Japan (Kyushu, Honshu, Hokkaido)
  drawPoly([[31.5, 130.5], [34.5, 135.5], [36.5, 140.6], [40.8, 141], [38, 138.8], [34, 132]], land, landStroke);
  drawPoly([[42, 140.5], [44.8, 145], [43, 145.2], [41.5, 141.5]], land, landStroke);

  // Africa & Australia silhouettes for full 3D rotation
  drawPoly(
    [[35, -5], [32, 32], [11, 50], [-25, 34], [-34, 19], [-5, 12], [6, -8], [20, -17]],
    '#1A4338',
  );
  drawPoly(
    [[-12, 131], [-18, 146], [-37, 150], [-35, 115], [-21, 114], [-14, 126]],
    '#1A4338',
  );
  // Americas soft silhouettes
  drawPoly(
    [[60, -140], [55, -60], [25, -80], [10, -84], [32, -117], [48, -125]],
    '#173B31',
  );
  drawPoly(
    [[10, -75], [-5, -35], [-52, -68], [-40, -73], [-5, -81]],
    '#173B31',
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function Explore3DRouteCanvas({
  origin,
  destination,
  enRoutePoints,
  allPins,
  onSelectPin,
}: Explore3DRouteCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091A17');

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const midLat = (origin.lat + destination.lat) / 2;
    const midLng = (origin.lng + destination.lng) / 2;
    const angularSpan = Math.hypot(origin.lat - destination.lat, origin.lng - destination.lng);
    const camDist = THREE.MathUtils.clamp(3.65 + angularSpan * 0.055, 3.8, 6.2);
    const targetCamPos = latLngToVec3(midLat - 6, midLng + 4, camDist);
    camera.position.copy(targetCamPos);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment reflection
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Lighting
    const ambient = new THREE.AmbientLight(0xf7f5ef, 0.7);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.7);
    keyLight.position.set(6, 5, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x52c4a8, 0.6);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    const disposables: { dispose: () => void }[] = [envRT];

    // Globe sphere with procedural Earth canvas texture
    const earthTex = createProceduralEarthTexture();
    disposables.push(earthTex);
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const globeMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.72,
      metalness: 0.08,
    });
    disposables.push(globeGeo, globeMat);
    const globe = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globe);

    // Subtle atmospheric outer halo
    const haloGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.035, 48, 36);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x3b8c76,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
    });
    disposables.push(haloGeo, haloMat);
    scene.add(new THREE.Mesh(haloGeo, haloMat));

    // Faint starfield backdrop
    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + (i % 7) * 2.2;
      const a = i * 2.39996;
      const b = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      starPositions[i * 3] = r * Math.sin(b) * Math.cos(a);
      starPositions[i * 3 + 1] = r * Math.cos(b);
      starPositions[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xd8c7a7, size: 0.06, transparent: true, opacity: 0.65 });
    disposables.push(starGeo, starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // Clickable destination pins
    const pinMeshes: THREE.Mesh[] = [];
    const pinGeo = new THREE.SphereGeometry(0.032, 14, 14);
    const pinMatDefault = new THREE.MeshStandardMaterial({
      color: 0xd8c7a7,
      emissive: 0x6b5d40,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    disposables.push(pinGeo, pinMatDefault);

    allPins.forEach((pin) => {
      if (pin.id === destination.id) return;
      const mesh = new THREE.Mesh(pinGeo, pinMatDefault);
      mesh.position.copy(latLngToVec3(pin.lat, pin.lng, GLOBE_RADIUS + 0.025));
      mesh.userData = { pinId: pin.id };
      scene.add(mesh);
      pinMeshes.push(mesh);
    });

    // Helper to build a composite beacon pin (base ring + vertical mast + glowing crown)
    const addBeacon = (lat: number, lng: number, colorHex: number, scale = 1, pinId?: string) => {
      const group = new THREE.Group();
      const surfacePos = latLngToVec3(lat, lng, GLOBE_RADIUS + 0.005);
      const normal = surfacePos.clone().normalize();
      group.position.copy(surfacePos);
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const ringGeo = new THREE.RingGeometry(0.035 * scale, 0.062 * scale, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      group.add(ring);

      const stemGeo = new THREE.CylinderGeometry(0.008 * scale, 0.008 * scale, 0.14 * scale, 10);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.3, metalness: 0.5 });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.07 * scale;
      group.add(stem);

      const headGeo = new THREE.SphereGeometry(0.036 * scale, 18, 18);
      const headMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.145 * scale;
      if (pinId) {
        head.userData = { pinId };
        pinMeshes.push(head);
      }
      group.add(head);

      disposables.push(ringGeo, ringMat, stemGeo, stemMat, headGeo, headMat);
      scene.add(group);
      return head;
    };

    // Origin beacon (Emerald green)
    addBeacon(origin.lat, origin.lng, 0x34d399, 1.05);
    // Destination beacon (Sunset orange)
    addBeacon(destination.lat, destination.lng, 0xd98254, 1.3, destination.id);
    // En-route stopover beacons (Sand gold)
    enRoutePoints.forEach((stop) => {
      addBeacon(stop.lat, stop.lng, 0xf2cf8d, 0.82, stop.id.startsWith('dest:') ? stop.id.slice(5) : undefined);
    });

    // Build smooth 3D elevated route arc (Origin -> En-route points -> Destination)
    const waypoints = [origin, ...enRoutePoints, destination];
    const arcCurves: THREE.Curve<THREE.Vector3>[] = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const pA = latLngToVec3(waypoints[i].lat, waypoints[i].lng, GLOBE_RADIUS + 0.03);
      const pB = latLngToVec3(waypoints[i + 1].lat, waypoints[i + 1].lng, GLOBE_RADIUS + 0.03);
      const segDist = pA.distanceTo(pB);
      const lift = Math.min(0.82, Math.max(0.11, segDist * 0.28));
      const mid = pA.clone().add(pB).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + lift);
      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      arcCurves.push(curve);

      const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.014, 10, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0xd98254,
        emissive: 0xd98254,
        emissiveIntensity: 0.7,
        roughness: 0.25,
      });
      disposables.push(tubeGeo, tubeMat);
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    // Animated traveller pulse marker gliding along the 3D arc
    const pulseGeo = new THREE.SphereGeometry(0.032, 16, 16);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    disposables.push(pulseGeo, pulseMat);
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    scene.add(pulse);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.95;
    controls.maxDistance = 8.0;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.6;

    // Raycasting for pin clicks
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pinMeshes, false);
      const hitId = hits[0]?.object?.userData?.pinId as string | undefined;
      if (hitId && onSelectRef.current) {
        onSelectRef.current(hitId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(container.clientWidth, 320);
      const nh = Math.max(container.clientHeight, 360);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (isSoftwareGl) renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation / on-demand render
    let rafId = 0;
    let t = 0;
    const renderOnce = () => {
      if (arcCurves.length > 0) {
        const total = arcCurves.length;
        const scaled = (t % 1) * total;
        const idx = Math.min(total - 1, Math.floor(scaled));
        const localT = scaled - idx;
        pulse.position.copy(arcCurves[idx].getPoint(localT));
      }
      renderer.render(scene, camera);
    };

    if (isSoftwareGl) {
      t = 0.5;
      renderOnce();
      controls.addEventListener('change', renderOnce);
    } else {
      const clock = new THREE.Clock();
      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        t = (t + dt * 0.22) % 1;
        controls.update();
        renderOnce();
      };
      animate();
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [origin, destination, enRoutePoints, allPins]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[380px] sm:h-[460px] lg:h-[520px] rounded-xl overflow-hidden cursor-grab active:cursor-grabbing"
      aria-label={`Interactive 3D route globe from ${origin.label} to ${destination.label}`}
    />
  );
}
