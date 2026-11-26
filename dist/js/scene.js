import * as THREE from '../assets/vendor/three.module.min.js';

const { MathUtils } = THREE;
const stages = {
  platform: [0.04, 0.24],
  frame: [0.18, 0.44],
  walls: [0.35, 0.62],
  interior: [0.49, 0.73],
  details: [0.65, 0.86],
};

function surfaceTexture(wood = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(192, 192);
  let seed = 912349;
  for (let y = 0; y < 192; y += 1) {
    for (let x = 0; x < 192; x += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = (seed / 4294967296 - .5) * (wood ? 16 : 21);
      const vein = wood ? Math.sin(x * .53 + Math.sin(y * .042)) : Math.sin(x * .15 + y * .095 + Math.sin(y * .127) * 1.7) ** 7;
      const shade = (wood ? 133 : 218) + grain + vein * (wood ? 12 : 17);
      const index = (y * 192 + x) * 4;
      pixels.data.set([shade + 6, shade, shade - 7, 255], index);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  glow.addColorStop(0, 'rgba(3,1,7,0.9)');
  glow.addColorStop(.54, 'rgba(17,6,29,0.65)');
  glow.addColorStop(1, 'rgba(16,10,28,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makeBooth(scene, onTexture) {
  const standard = (color, roughness = .6, metalness = .05, options = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...options });
  const glow = (color, strength = 1.15) => standard(color, .35, 0, { emissive: color, emissiveIntensity: strength });
  const graphite = standard(0x262332, .48, .32);
  const frameMaterial = standard(0x393443, .42, .36);
  const backMaterial = standard(0x21172d, .65, .12);
  const leftMaterial = standard(0x5c4877, .47, .27);
  const floorMaterial = standard(0x827e8e, .78, .04);
  const stone = standard(0xece1d9, .55, .04, { map: surfaceTexture() });
  const oak = standard(0xe9d9be, .68, .05, { map: surfaceTexture(true) });
  const black = standard(0x141118, .6, .17);
  const foliage = standard(0x617e24, .9, 0);
  const stalk = standard(0x4f392d, .91, 0);
  const lime = glow(0xb6f85f, 1.35);
  const violet = glow(0x873de5, .95);
  const lavender = glow(0xb485f4, .72);
  const spot = glow(0xffe5bd, 1.6);
  const group = Object.fromEntries(Object.keys(stages).map((name) => [name, new THREE.Group()]));
  Object.values(group).forEach((part) => scene.add(part));
  const unit = new THREE.BoxGeometry(1, 1, 1);

  function box(parent, material, size, at, casts = true) {
    const mesh = new THREE.Mesh(unit, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, material, radii, height, at) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(...radii, height, 20), material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  box(group.platform, graphite, [8.45, .17, 5.6], [0, .11, 0]);
  for (let x = 0; x < 8; x += 1) {
    for (let z = 0; z < 5; z += 1) {
      box(group.platform, floorMaterial, [1.039, .027, 1.102], [(x - 3.5) * 1.047, .202, (z - 2) * 1.11], false);
    }
  }

  [-3.94, 3.94].forEach((x) => {
    [-2.52, 2.52].forEach((z) => box(group.frame, frameMaterial, [.27, 3.61, .28], [x, 2.005, z]));
    box(group.frame, frameMaterial, [.27, .29, 5.28], [x, 3.71, 0]);
  });
  [-2.52, 2.52].forEach((z) => box(group.frame, frameMaterial, [8.15, .29, .29], [0, 3.71, z]));
  box(group.frame, graphite, [7.82, .10, 5.02], [0, 3.69, 0]).name = 'canopy';
  box(group.walls, backMaterial, [7.76, 3.37, .13], [0, 1.91, -2.47]);
  box(group.walls, leftMaterial, [.13, 3.31, 4.82], [-3.88, 1.87, 0]);

  function fins(material, count, x, depth, start, spacing, width) {
    const slats = new THREE.InstancedMesh(unit, material, count);
    const shape = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      shape.position.set(x, 1.89, start + i * spacing);
      shape.scale.set(depth, 3.34, width);
      shape.updateMatrix();
      slats.setMatrixAt(i, shape.matrix);
    }
    slats.castShadow = true;
    slats.receiveShadow = true;
    group.walls.add(slats);
  }

  fins(frameMaterial, 14, 3.93, .21, -2.30, .355, .070);
  fins(leftMaterial, 27, -3.77, .12, -2.29, .175, .052);
  [-2.58, .05, 2.59].forEach((x) => box(group.walls, graphite, [.022, 3.27, .015], [x, 1.86, -2.397], false));

  box(group.interior, black, [2.38, .085, .96], [-1.97, .256, .85]);
  box(group.interior, stone, [2.52, .92, 1.04], [-1.97, .747, .85]);
  box(group.interior, stone, [2.57, .062, 1.084], [-1.97, 1.23, .85]);
  [-2.05, -1.20].forEach((x) => {
    cylinder(group.interior, oak, [.15, .27], .57, [x, .51, 1.91]);
    cylinder(group.interior, stone, [.30, .19], .095, [x, .837, 1.91]);
  });

  function plant(x, z, size, base) {
    box(group.interior, stone, [size * .45, size * .39, size * .45], [x, base + size * .195, z]);
    cylinder(group.interior, stalk, [.015 * size, .036 * size], size * .63, [x, base + size * .59, z]);
    const leafGeometry = new THREE.IcosahedronGeometry(.12 * size, 1);
    const leaves = new THREE.InstancedMesh(leafGeometry, foliage, 38);
    const shape = new THREE.Object3D();
    for (let i = 0; i < 38; i += 1) {
      const angle = i * 2.39996;
      const radius = Math.sqrt(i / 38) * size * .43;
      shape.position.set(x + Math.sin(angle) * radius, base + size * (.96 - radius / size * .39 + .12 * Math.cos(i * 1.6)), z + Math.cos(angle) * radius);
      shape.rotation.set(i * .3, angle, i * .5);
      shape.scale.set(1.1, .44, .86);
      shape.updateMatrix();
      leaves.setMatrixAt(i, shape.matrix);
    }
    leaves.castShadow = true;
    group.interior.add(leaves);
  }

  plant(2.66, -1.66, 1.35, .215);
  plant(-2.61, .82, .63, 1.26);

  box(group.details, lime, [7.87, .033, .027], [0, 3.59, 2.66], false);
  box(group.details, lime, [.028, .033, 5.04], [4.09, 3.59, .01], false);
  box(group.details, lime, [.025, 3.365, .024], [4.087, 1.90, 2.66], false);
  box(group.details, lavender, [.034, .043, 4.87], [-3.68, 3.54, -.01], false);
  box(group.details, violet, [7.5, .025, .045], [0, .23, -2.36], false);
  for (const x of [-2.55, -.85, .85, 2.55]) {
    for (const z of [-1.2, 1.3]) cylinder(group.details, spot, [.085, .085], .018, [x, 3.626, z]);
  }

  box(group.details, black, [2.4, 1.28, .095], [-1.38, 2.26, -2.34]);
  box(group.details, violet, [2.29, 1.16, .019], [-1.38, 2.26, -2.28], false);
  box(group.details, stone, [2.60, 1.10, .082], [1.31, 2.26, -2.345]);
  const loader = new THREE.TextureLoader();
  loader.load(new URL('../assets/mark.webp', import.meta.url).href, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(.69, .69), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
    logo.position.set(1.31, 2.26, -2.289);
    group.details.add(logo);
    onTexture();
  });
  return group;
}

export function createBoothScene(host, { assembly = false, onLoss } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3.4, -3.4, .1, 70);
  const target = new THREE.Vector3(0, 1.49, 0);
  const pointer = new THREE.Vector2();
  const pointerGoal = new THREE.Vector2();
  const booth = makeBooth(scene, requestRender);
  const canopy = booth.frame.getObjectByName('canopy');
  let view = 'perspective';
  const grid = new THREE.GridHelper(18, 36, 0x8f79ab, 0x4c3b62);
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  scene.add(grid);

  const contact = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: .75 }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = .009;
  scene.add(contact);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(17, 13), new THREE.ShadowMaterial({ color: 0x090411, opacity: .32 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .02;
  shadow.receiveShadow = true;
  scene.add(shadow);

  const hemisphere = new THREE.HemisphereLight(0xe8dcff, 0x423451, 1.63);
  scene.add(hemisphere);
  const key = new THREE.DirectionalLight(0xffebdc, 2.7);
  key.position.set(-4.5, 8, 5.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .2, far: 23 });
  key.shadow.bias = -.00028;
  key.shadow.normalBias = .025;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa881ff, 2.25);
  rim.position.set(4, 4.6, -6);
  scene.add(rim);
  const purple = new THREE.PointLight(0x9d52ff, 18, 7, 2);
  purple.position.set(-2.7, 1.8, -.5);
  const warm = new THREE.PointLight(0xffd6a1, 18, 6, 2);
  warm.position.set(.8, 3.37, 1.16);
  scene.add(purple, warm);

  let progress = assembly ? 0 : 1;
  let progressGoal = progress;
  let frame = 0;
  let visible = !assembly;
  let lost = false;
  let lastTime = 0;
  host.append(renderer.domElement);

  function resize() {
    if (lost || host.clientWidth === 0 || host.clientHeight === 0) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    const aspect = width / height;
    const vertical = Math.max(assembly ? 6.5 : 6.4, 10.35 / aspect);
    camera.top = vertical / 2;
    camera.bottom = -camera.top;
    camera.left = -vertical * aspect / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    requestRender();
  }

  function requestRender() {
    if (visible && !lost && !frame) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    if (lost || !visible) return;
    const elapsed = lastTime ? Math.min(70, now - lastTime) : 16;
    const blend = 1 - Math.exp(-elapsed / 82);
    lastTime = now;
    progress = Math.abs(progressGoal - progress) < .001 ? progressGoal : MathUtils.lerp(progress, progressGoal, blend);
    pointer.lerp(pointerGoal, blend);
    const finish = MathUtils.smoothstep(progress, .73, 1);
    Object.entries(stages).forEach(([name, range]) => {
      const amount = MathUtils.smoothstep(progress, ...range);
      booth[name].visible = amount > .004;
      booth[name].scale.y = Math.max(.003, amount);
      if (name === 'details') booth[name].position.y = (1 - amount) * 1.28;
    });
    const light = MathUtils.smoothstep(progress, .52, .94);
    grid.material.opacity = assembly ? MathUtils.lerp(.58, .12, finish) : .085;
    contact.material.opacity = MathUtils.smoothstep(progress, .04, .5) * .75;
    purple.intensity = light * 18;
    warm.intensity = light * 18;

    canopy.visible = view !== 'top';
    if (view === 'top') camera.position.set(0, target.y + 16, .001);
    else if (view === 'front') camera.position.set(0, target.y, 16);
    else if (view === 'side') camera.position.set(16, target.y, 0);
    else {
      const azimuth = (assembly ? MathUtils.lerp(.65, .39, finish) : .40) + pointer.x * .075;
      const pitch = (assembly ? MathUtils.lerp(.51, .32, finish) : .25) + pointer.y * .048;
      camera.position.set(Math.sin(azimuth) * 16, target.y + Math.sin(pitch) * 16, Math.cos(azimuth) * 16);
    }
    camera.lookAt(target);
    renderer.render(scene, camera);
    if (progress !== progressGoal || pointer.distanceToSquared(pointerGoal) > .00001) requestRender();
    else lastTime = 0;
  }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize', resize, { passive: true });
  renderer.domElement.addEventListener('webglcontextlost', () => {
    visible = false;
    lost = true;
    renderer.domElement.remove();
    onLoss?.();
  });
  resize();

  return {
    setProgress(value) {
      if (progressGoal === value) return;
      progressGoal = value;
      if (!visible) progress = value;
      requestRender();
    },
    setPointer(x, y) {
      pointerGoal.set(x, y);
      requestRender();
    },
    setView(value) {
      view = value;
      requestRender();
    },
    setVisible(value) {
      if (visible === value || lost) return;
      visible = value;
      if (value) requestRender();
    },
  };
}
