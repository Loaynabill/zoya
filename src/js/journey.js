import * as THREE from '../assets/vendor/three.module.min.js';

const { MathUtils } = THREE;

function addBox(parent, wireParent, size, pos, material, wireMat, explodeOffset = [0, 0, 0]) {
  const geo = new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...pos);
  mesh.userData.basePos = new THREE.Vector3(...pos);
  mesh.userData.explode = new THREE.Vector3(...explodeOffset);
  parent.add(mesh);

  const edges = new THREE.EdgesGeometry(geo);
  const line = new THREE.LineSegments(edges, wireMat);
  line.position.copy(mesh.position);
  line.userData.basePos = mesh.userData.basePos.clone();
  line.userData.explode = mesh.userData.explode.clone();
  wireParent.add(line);

  return { mesh, line };
}

export function createJourneyScene(container, { onLoss } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 60);
  camera.position.set(6.2, 4.1, 6.4);
  camera.lookAt(0, 0.85, 0);

  // Studio & exhibition lighting
  const ambient = new THREE.AmbientLight(0xd9c8ff, 0.65);
  const keyLight = new THREE.DirectionalLight(0xfff4e8, 2.1);
  keyLight.position.set(5, 8, 6);
  const rimLight = new THREE.DirectionalLight(0x9c5cff, 1.5);
  rimLight.position.set(-6, 4, -5);
  const accentSpot = new THREE.PointLight(0xa8ed70, 2.4, 12, 1.6);
  accentSpot.position.set(0, 2.75, 0.5);
  scene.add(ambient, keyLight, rimLight, accentSpot);

  const root = new THREE.Group();
  const solidGroup = new THREE.Group();
  const wireGroup = new THREE.Group();
  root.add(wireGroup, solidGroup);
  scene.add(root);

  // Subtle architectural floor grid
  const grid = new THREE.GridHelper(12, 24, 0x8300d4, 0x2e1f47);
  grid.position.y = -0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  root.add(grid);

  // Materials
  const wireMat = new THREE.LineBasicMaterial({ color: 0xa8ed70, transparent: true, opacity: 0.9 });
  const wireAccentMat = new THREE.LineBasicMaterial({ color: 0xb788ff, transparent: true, opacity: 0.85 });

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1228, roughness: 0.45, metalness: 0.35, transparent: true, opacity: 0 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x16121e, roughness: 0.38, metalness: 0.62, transparent: true, opacity: 0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x2a144d, emissive: 0x6f26c8, emissiveIntensity: 0.9, roughness: 0.2, transparent: true, opacity: 0 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xa8ed70, emissive: 0x93e34d, emissiveIntensity: 1.4, roughness: 0.2, transparent: true, opacity: 0 });

  const solidMaterials = [floorMat, darkFrameMat, woodMat, screenMat, ledMat];
  const parts = [];

  // 1. Platform base
  parts.push(addBox(solidGroup, wireGroup, [4.6, 0.14, 3.4], [0, 0.07, 0], floorMat, wireAccentMat, [0, -0.35, 0]));
  parts.push(addBox(solidGroup, wireGroup, [4.66, 0.04, 3.46], [0, 0.02, 0], ledMat, wireMat, [0, -0.4, 0]));

  // 2. Back architectural wall + LED screen
  parts.push(addBox(solidGroup, wireGroup, [4.2, 2.5, 0.18], [0, 1.39, -1.42], darkFrameMat, wireAccentMat, [0, 0.15, -1.05]));
  parts.push(addBox(solidGroup, wireGroup, [2.4, 1.45, 0.06], [0, 1.48, -1.3], screenMat, wireMat, [0, 0.2, -1.25]));

  // 3. Structural pillars (left & right)
  parts.push(addBox(solidGroup, wireGroup, [0.22, 2.7, 0.22], [-2.05, 1.49, 1.4], darkFrameMat, wireAccentMat, [-0.65, 0, 0.55]));
  parts.push(addBox(solidGroup, wireGroup, [0.22, 2.7, 0.22], [2.05, 1.49, 1.4], darkFrameMat, wireAccentMat, [0.65, 0, 0.55]));
  parts.push(addBox(solidGroup, wireGroup, [0.22, 2.7, 0.22], [-2.05, 1.49, -1.4], darkFrameMat, wireAccentMat, [-0.65, 0, -0.55]));
  parts.push(addBox(solidGroup, wireGroup, [0.22, 2.7, 0.22], [2.05, 1.49, -1.4], darkFrameMat, wireAccentMat, [0.65, 0, -0.55]));

  // 4. Overhead canopy fascia + light strip
  parts.push(addBox(solidGroup, wireGroup, [4.45, 0.26, 3.15], [0, 2.95, 0], darkFrameMat, wireAccentMat, [0, 1.15, 0]));
  parts.push(addBox(solidGroup, wireGroup, [4.25, 0.05, 2.95], [0, 2.8, 0], ledMat, wireMat, [0, 0.98, 0]));

  // 5. Reception counter (front right)
  parts.push(addBox(solidGroup, wireGroup, [1.55, 0.92, 0.58], [0.85, 0.6, 0.85], woodMat, wireMat, [0.35, 0, 0.95]));
  parts.push(addBox(solidGroup, wireGroup, [1.62, 0.06, 0.64], [0.85, 1.08, 0.85], darkFrameMat, wireAccentMat, [0.35, 0.15, 0.95]));

  // 6. Lounge seating & display plinth (left)
  parts.push(addBox(solidGroup, wireGroup, [1.25, 0.42, 0.72], [-1.05, 0.35, 0.35], darkFrameMat, wireAccentMat, [-0.85, 0, 0.45]));
  parts.push(addBox(solidGroup, wireGroup, [0.62, 0.88, 0.62], [-1.35, 0.58, -0.55], woodMat, wireMat, [-0.85, 0.2, -0.35]));

  let progress = 0;
  let visible = false;
  let rafId = 0;
  let clock = 0;
  let lost = false;

  const resize = () => {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  const onContextLost = (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(rafId);
    onLoss?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  function applyProgress(p, time) {
    // Stage 1 (0..0.28): Wireframe blueprint appears
    // Stage 2 (0.25..0.56): Solid 3D materials fade in
    // Stage 3 (0.52..0.80): Exploded fabrication view
    // Stage 4 (0.75..1.00): Reassemble & match-cut settle
    const wireReveal = MathUtils.smoothstep(p, 0.0, 0.12);
    const wireFadeOut = 1 - MathUtils.smoothstep(p, 0.34, 0.55) * 0.78;
    const explodeAmount = MathUtils.smoothstep(p, 0.50, 0.64) * (1 - MathUtils.smoothstep(p, 0.74, 0.88));
    const solidOpacity = MathUtils.smoothstep(p, 0.22, 0.44) * (1 - MathUtils.smoothstep(p, 0.84, 0.97));
    const gridOpacity = 0.42 * (1 - MathUtils.smoothstep(p, 0.72, 0.92));

    wireMat.opacity = wireReveal * (wireFadeOut + explodeAmount * 0.45);
    wireAccentMat.opacity = wireReveal * (wireFadeOut * 0.85 + explodeAmount * 0.4);
    grid.material.opacity = gridOpacity;

    for (const mat of solidMaterials) {
      mat.opacity = solidOpacity;
    }

    const blueprintScale = 0.88 + 0.12 * MathUtils.smoothstep(p, 0.0, 0.18);
    root.scale.setScalar(blueprintScale);

    for (const { mesh, line } of parts) {
      const targetPos = mesh.userData.basePos.clone().addScaledVector(mesh.userData.explode, explodeAmount);
      mesh.position.copy(targetPos);
      line.position.copy(targetPos);
    }

    // Smooth camera choreography across the 4 chapters
    const orbitAngle = MathUtils.lerp(-0.62, 0.38, p) + Math.sin(time * 0.45) * 0.03;
    const radius = MathUtils.lerp(8.2, 6.1, MathUtils.smoothstep(p, 0.0, 0.9));
    const camY = MathUtils.lerp(4.4, 2.25, MathUtils.smoothstep(p, 0.05, 0.85));

    camera.position.set(
      Math.sin(orbitAngle) * radius,
      camY,
      Math.cos(orbitAngle) * radius
    );
    camera.lookAt(0, MathUtils.lerp(0.9, 1.15, p), 0);

    accentSpot.intensity = 1.6 + solidOpacity * 1.4;
  }

  function renderFrame() {
    rafId = 0;
    if (!visible || lost) return;
    clock += 0.016;
    applyProgress(progress, clock);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderFrame);
  }

  return {
    setProgress(value) {
      progress = MathUtils.clamp(value, 0, 1);
      if (visible && !lost && !rafId) {
        rafId = requestAnimationFrame(renderFrame);
      }
    },
    setVisible(nextVisible) {
      visible = Boolean(nextVisible) && !lost;
      if (visible && !rafId) {
        rafId = requestAnimationFrame(renderFrame);
      } else if (!visible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    destroy() {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose();
    },
  };
}

