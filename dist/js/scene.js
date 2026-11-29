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

function displayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 512, 256);
  background.addColorStop(0, '#1d1030');
  background.addColorStop(1, '#461c68');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 256);

  // Draw a simple floor plan for the display built into the booth.
  ctx.strokeStyle = '#936bb4';
  ctx.lineWidth = 2;
  ctx.strokeRect(296, 44, 174, 168);
  ctx.strokeRect(311, 60, 62, 62);
  ctx.strokeRect(389, 60, 66, 100);
  ctx.strokeRect(311, 138, 62, 59);
  ctx.fillStyle = '#b6f85f';
  ctx.fillRect(389, 175, 66, 22);
  ctx.fillRect(39, 70, 33, 5);
  ctx.fillStyle = '#f7f1ff';
  ctx.font = '700 74px Arial, sans-serif';
  ctx.fillText('ZOYA', 35, 150);
  ctx.font = '600 25px Arial, sans-serif';
  ctx.fillText('PORTAL', 40, 188);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
  const bronze = standard(0xa17a52, .44, .45);
  const upholstery = standard(0x77708b, .96, 0);
  const rug = standard(0x343643, .98, 0);
  const black = standard(0x141118, .6, .17);
  const foliage = standard(0x617e24, .9, 0);
  const stalk = standard(0x4f392d, .91, 0);
  const lime = glow(0xb6f85f, 1.35);
  const violet = glow(0x873de5, .95);
  const lavender = glow(0xb485f4, .72);
  const spot = glow(0xffe5bd, 1.6);
  const display = new THREE.MeshBasicMaterial({ map: displayTexture(), toneMapped: false });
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

  function cylinder(parent, material, radii, height, at, casts = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(...radii, height, 20), material);
    mesh.position.set(...at);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function plane(parent, material, size, at) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), material);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  }

  function boxInstances(parent, material, size, positions, casts = true) {
    const instances = new THREE.InstancedMesh(unit, material, positions.length);
    const shape = new THREE.Object3D();
    shape.scale.set(...size);
    positions.forEach((position, index) => {
      shape.position.set(...position);
      shape.updateMatrix();
      instances.setMatrixAt(index, shape.matrix);
    });
    instances.castShadow = casts;
    instances.receiveShadow = true;
    parent.add(instances);
  }

  function zone(parent, name, at = [0, 0, 0]) {
    const component = new THREE.Group();
    component.name = name;
    component.position.set(...at);
    parent.add(component);
    return component;
  }

  box(group.platform, graphite, [8.45, .17, 5.6], [0, .11, 0]);
  box(group.platform, bronze, [8.38, .025, .022], [0, .153, 2.795], false);
  const tiles = Array.from({ length: 40 }, (_, i) => [(i % 8 - 3.5) * 1.047, .202, (Math.floor(i / 8) - 2) * 1.11]);
  boxInstances(group.platform, floorMaterial, [1.039, .027, 1.102], tiles, false);

  [-3.94, 3.94].forEach((x) => {
    [-2.52, 2.52].forEach((z) => box(group.frame, frameMaterial, [.27, 3.61, .28], [x, 2.005, z]));
    box(group.frame, frameMaterial, [.27, .29, 5.28], [x, 3.71, 0]);
  });
  [-2.52, 2.52].forEach((z) => box(group.frame, frameMaterial, [8.15, .29, .29], [0, 3.71, z]));
  const canopy = zone(group.frame, 'canopy');
  box(canopy, graphite, [7.82, .10, 1.20], [0, 3.69, -1.89]);
  box(canopy, graphite, [7.82, .10, .88], [0, 3.69, 1.95]);
  boxInstances(canopy, frameMaterial, [.085, .07, 5.02], [-2.55, -.85, .85, 2.55].map((x) => [x, 3.66, 0]));
  boxInstances(canopy, graphite, [7.82, .085, .11], [-1.2, 1.3].map((z) => [0, 3.66, z]));

  box(group.walls, backMaterial, [7.76, 3.37, .13], [0, 1.91, -2.47]);
  box(group.walls, leftMaterial, [.13, 3.31, 4.82], [-3.88, 1.87, 0]);
  boxInstances(group.walls, frameMaterial, [.21, 3.34, .07], Array.from({ length: 8 }, (_, i) => [3.93, 1.89, -2.30 + i * .32]));
  boxInstances(group.walls, leftMaterial, [.12, 3.34, .052], Array.from({ length: 27 }, (_, i) => [-3.77, 1.89, -2.29 + i * .175]));
  [-2.58, .05, 2.59].forEach((x) => box(group.walls, graphite, [.022, 3.27, .015], [x, 1.86, -2.397], false));
  box(group.walls, graphite, [2.42, 3.22, .07], [2.45, 1.83, -2.362], false);
  boxInstances(group.walls, oak, [.057, 3.16, .065], Array.from({ length: 15 }, (_, i) => [1.34 + i * .15, 1.83, -2.29]), false);

  const reception = zone(group.interior, 'reception-counter', [-1.97, .215, .85]);
  box(reception, black, [2.38, .085, .96], [0, .041, 0]);
  box(reception, stone, [2.52, .92, 1.04], [0, .532, 0]);
  box(reception, stone, [2.57, .062, 1.084], [0, 1.015, 0]);
  box(reception, graphite, [2.20, .67, .025], [0, .52, .528], false);
  boxInstances(reception, oak, [.048, .65, .055], Array.from({ length: 18 }, (_, i) => [-1.02 + i * .12, .52, .56]), false);
  box(reception, bronze, [2.20, .034, .043], [0, .86, .568], false);
  box(reception, graphite, [.53, .035, .28], [.72, 1.064, .03], false);
  box(reception, black, [.49, .025, .25], [.72, 1.09, .02], false).rotation.x = -.12;
  [-2.05, -1.20].forEach((x) => {
    cylinder(group.interior, oak, [.15, .27], .57, [x, .51, 1.91]);
    cylinder(group.interior, stone, [.30, .19], .095, [x, .837, 1.91]);
  });

  const shelving = zone(group.interior, 'product-display', [-3.13, .215, -2.12]);
  box(shelving, oak, [.92, 2.28, .065], [0, 1.14, -.24]);
  boxInstances(shelving, graphite, [.065, 2.29, .52], [-.46, .46].map((x) => [x, 1.145, 0]));
  const shelves = [.10, .75, 1.40, 2.27];
  boxInstances(shelving, graphite, [.93, .055, .52], shelves.map((y) => [0, y, 0]));
  [.13, .78, 1.43].forEach((y, index) => {
    const sample = index === 1 ? lavender : stone;
    box(shelving, sample, [.22, .31, .20], [-.19, y + .155, .04]);
    cylinder(shelving, bronze, [.075, .092], .24, [.19, y + .12, .025], false);
  });
  box(group.interior, oak, [2.0, .51, .63], [-1.40, .528, -2.028]);
  box(group.interior, stone, [2.06, .055, .68], [-1.40, .81, -2.028]);
  boxInstances(group.interior, graphite, [.026, .43, .018], [-1.92, -1.40, -.88].map((x) => [x, .529, -1.705]), false);

  const meeting = zone(group.interior, 'meeting-area', [2.10, .215, .25]);
  box(meeting, rug, [2.80, .018, 2.51], [0, .012, .11], false);
  cylinder(meeting, bronze, [.10, .23], .73, [0, .382, 0]);
  cylinder(meeting, oak, [.53, .53], .075, [0, .792, 0]);
  cylinder(meeting, stone, [.063, .087], .13, [0, .895, 0], false);
  const chairs = [[-.86, .06, -Math.PI / 2], [.86, .06, Math.PI / 2], [0, .96, 0]];
  chairs.forEach(([x, z, angle]) => {
    const chair = zone(meeting, 'chair', [x, 0, z]);
    chair.rotation.y = angle;
    box(chair, upholstery, [.54, .13, .50], [0, .438, 0]);
    box(chair, upholstery, [.54, .38, .115], [0, .658, .22]).rotation.x = -.10;
    const feet = [-.19, .19].flatMap((x) => [-.18, .18].map((z) => [x, .19, z]));
    boxInstances(chair, bronze, [.031, .38, .031], feet, false);
  });

  const kiosk = zone(group.interior, 'interactive-kiosk', [3.55, .215, 1.75]);
  kiosk.rotation.y = -.17;
  box(kiosk, graphite, [.59, .085, .52], [0, .043, 0]);
  box(kiosk, bronze, [.15, 1.0, .18], [0, .54, 0]);
  const kioskScreen = zone(kiosk, 'kiosk-screen', [0, 1.12, .04]);
  kioskScreen.rotation.x = -.15;
  box(kioskScreen, graphite, [.47, .56, .07], [0, 0, 0]);
  plane(kioskScreen, display, [.40, .42], [0, -.02, .037]);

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
  const overhead = zone(group.details, 'ceiling-lights');
  for (const x of [-2.55, -.85, .85, 2.55]) {
    for (const z of [-1.2, 1.3]) {
      cylinder(overhead, graphite, [.105, .105], .095, [x, 3.59, z], false);
      cylinder(overhead, spot, [.081, .081], .018, [x, 3.533, z], false);
    }
  }
  box(overhead, graphite, [.095, .04, 2.52], [2.10, 3.63, .05], false);
  cylinder(overhead, bronze, [.012, .012], .47, [2.10, 3.375, .25], false);
  cylinder(overhead, graphite, [.24, .60], .09, [2.10, 3.105, .25], false);
  cylinder(overhead, spot, [.53, .53], .015, [2.10, 3.051, .25], false);
  const shelfLights = [.70, 1.35, 2.22].map((y) => [-3.13, y + .215, -1.925]);
  boxInstances(group.details, spot, [.80, .016, .020], shelfLights, false);

  box(group.details, black, [2.4, 1.28, .095], [-1.38, 2.26, -2.34]);
  plane(group.details, display, [2.29, 1.16], [-1.38, 2.26, -2.289]);
  box(group.details, graphite, [1.35, .82, .081], [2.03, 2.45, -2.211]);
  const loader = new THREE.TextureLoader();
  loader.load(new URL('../assets/mark.webp', import.meta.url).href, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    plane(group.details, logo, [.54, .54], [2.03, 2.45, -2.161]);
    box(group.details, graphite, [.49, .49, .018], [-1.97, .75, 1.451], false);
    plane(group.details, logo, [.33, .33], [-1.97, .75, 1.463]);
    onTexture();
  });
  return group;
}

function makeAssemblyBooth(scene, onTexture) {
  const standard = (color, roughness = .55, metalness = .12, options = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...options });
  const glow = (color, strength = 1.25) => standard(color, .3, 0, { emissive: color, emissiveIntensity: strength });
  const obsidian = standard(0x181324, .42, .45);
  const slate = standard(0x2d263d, .5, .28);
  const stone = standard(0xf0e7df, .48, .05, { map: surfaceTexture() });
  const oak = standard(0xd8b994, .62, .06, { map: surfaceTexture(true) });
  const bronze = standard(0xb5895a, .35, .58);
  const teal = glow(0x06b4c7, 1.15);
  const lime = glow(0xa8ed70, 1.35);
  const spot = glow(0xffe7c2, 1.6);
  const display = new THREE.MeshBasicMaterial({ map: displayTexture(), toneMapped: false });

  const group = Object.fromEntries(Object.keys(stages).map((name) => [name, new THREE.Group()]));
  Object.values(group).forEach((part) => scene.add(part));

  const addMesh = (parent, geometry, material, at, rot = [0, 0, 0], casts = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.rotation.set(...rot);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const zone = (parent, name, at = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...at);
    parent.add(g);
    return g;
  };

  // 1. Platform: Circular two-tier island stage
  addMesh(group.platform, new THREE.CylinderGeometry(4.55, 4.7, .16, 48), obsidian, [0, .08, 0]);
  addMesh(group.platform, new THREE.CylinderGeometry(4.15, 4.2, .12, 48), slate, [0, .22, 0]);
  addMesh(group.platform, new THREE.TorusGeometry(4.58, .026, 12, 64), teal, [0, .15, 0], [Math.PI / 2, 0, 0], false);

  // 2. Frame: Four angled architectural pylons + floating circular halo canopy
  const pylonAngles = [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78];
  pylonAngles.forEach((angle) => {
    const px = Math.sin(angle) * 3.15;
    const pz = Math.cos(angle) * 2.75;
    addMesh(group.frame, new THREE.BoxGeometry(.22, 3.55, .22), obsidian, [px, 1.95, pz], [0, angle, 0]);
    addMesh(group.frame, new THREE.BoxGeometry(.08, 3.45, .08), bronze, [px * .94, 1.95, pz * .94], [0, angle, 0]);
  });

  const canopy = zone(group.frame, 'canopy');
  addMesh(canopy, new THREE.TorusGeometry(2.55, .16, 16, 64), obsidian, [0, 3.65, 0], [Math.PI / 2, 0, 0]);
  addMesh(canopy, new THREE.CylinderGeometry(1.15, 1.15, .14, 40), slate, [0, 3.66, 0]);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    addMesh(canopy, new THREE.BoxGeometry(.1, .1, 2.5), bronze, [Math.sin(a) * 1.3, 3.65, Math.cos(a) * 1.3], [0, a, 0]);
  }

  // 3. Walls: Staggered curved fin wings at the rear
  for (let i = -7; i <= 7; i += 1) {
    const t = i / 7;
    const angle = t * 0.82;
    const wx = Math.sin(angle) * 3.45;
    const wz = -Math.cos(angle) * 2.55;
    const height = 2.85 - Math.abs(t) * 0.65;
    const mat = i % 2 === 0 ? oak : slate;
    addMesh(group.walls, new THREE.BoxGeometry(.14, height, .34), mat, [wx, .28 + height / 2, wz], [0, -angle, 0]);
  }

  // 4. Interior: Central circular reception island + 3 display vitrines + lounge pods
  const island = zone(group.interior, 'island-bar', [0, .28, .85]);
  addMesh(island, new THREE.CylinderGeometry(1.15, 1.05, .92, 36), stone, [0, .46, 0]);
  addMesh(island, new THREE.CylinderGeometry(1.24, 1.24, .06, 36), obsidian, [0, .95, 0]);
  addMesh(island, new THREE.TorusGeometry(1.14, .02, 10, 48), bronze, [0, .86, 0], [Math.PI / 2, 0, 0], false);
  [-.68, .68].forEach((sx) => {
    addMesh(island, new THREE.CylinderGeometry(.06, .16, .62, 16), bronze, [sx, .31, .95]);
    addMesh(island, new THREE.CylinderGeometry(.24, .20, .08, 20), obsidian, [sx, .65, .95]);
  });

  // 3 illuminated showcase pedestals
  [[-2.25, .28, .95], [2.25, .28, .95], [-1.75, .28, -1.05]].forEach(([vx, vy, vz], idx) => {
    addMesh(group.interior, new THREE.CylinderGeometry(.42, .46, 1.05, 24), obsidian, [vx, vy + .525, vz]);
    addMesh(group.interior, new THREE.CylinderGeometry(.38, .38, .05, 24), bronze, [vx, vy + 1.07, vz]);
    const itemMat = idx === 1 ? teal : stone;
    addMesh(group.interior, new THREE.OctahedronGeometry(.22, 0), itemMat, [vx, vy + 1.35, vz], [0, idx, 0]);
  });

  // Lounge bench on right
  const lounge = zone(group.interior, 'lounge-pod', [1.85, .28, -.75]);
  addMesh(lounge, new THREE.CylinderGeometry(.95, .95, .38, 24, 1, false, 0, Math.PI), slate, [0, .19, 0], [0, -.5, 0]);
  addMesh(lounge, new THREE.CylinderGeometry(.38, .38, .44, 24), oak, [-.35, .22, .45]);

  // 5. Details: Glowing halo ring, LED digital totem, & spotlights
  addMesh(group.details, new THREE.TorusGeometry(2.55, .032, 12, 64), lime, [0, 3.49, 0], [Math.PI / 2, 0, 0], false);
  addMesh(group.details, new THREE.TorusGeometry(1.15, .025, 10, 48), teal, [0, 3.57, 0], [Math.PI / 2, 0, 0], false);

  addMesh(group.details, new THREE.BoxGeometry(2.5, 1.55, .12), obsidian, [0, 2.05, -2.05]);
  addMesh(group.details, new THREE.PlaneGeometry(2.34, 1.38), display, [0, 2.05, -1.98], [0, 0, 0], false);

  const overhead = zone(group.details, 'ceiling-lights');
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    addMesh(overhead, new THREE.CylinderGeometry(.09, .09, .08, 16), obsidian, [Math.sin(a) * 2.55, 3.47, Math.cos(a) * 2.55], [0, 0, 0], false);
    addMesh(overhead, new THREE.CylinderGeometry(.07, .07, .02, 16), spot, [Math.sin(a) * 2.55, 3.42, Math.cos(a) * 2.55], [0, 0, 0], false);
  }

  const loader = new THREE.TextureLoader();
  loader.load(new URL('../assets/mark.webp', import.meta.url).href, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    addMesh(group.details, new THREE.PlaneGeometry(.58, .58), logo, [0, 3.66, 1.16], [0, 0, 0], false);
    addMesh(group.details, new THREE.PlaneGeometry(.36, .36), logo, [0, .74, 2.01], [0, 0, 0], false);
    onTexture();
  });

  return group;
}

function makePreviewBooth(scene, onTexture) {
  const standard = (color, roughness = .55, metalness = .12, options = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...options });
  const glow = (color, strength = 1.25) => standard(color, .3, 0, { emissive: color, emissiveIntensity: strength });
  const charcoal = standard(0x1b1726, .46, .36);
  const plum = standard(0x35244d, .52, .22);
  const stone = standard(0xf2ebe3, .5, .04, { map: surfaceTexture() });
  const oak = standard(0xdfb98f, .62, .05, { map: surfaceTexture(true) });
  const bronze = standard(0xb88b58, .38, .55);
  const fabric = standard(0x615975, .92, 0);
  const lime = glow(0xa8ed70, 1.35);
  const violet = glow(0x9b51ff, 1.05);
  const spot = glow(0xffe6bf, 1.65);
  const display = new THREE.MeshBasicMaterial({ map: displayTexture(), toneMapped: false });

  const group = Object.fromEntries(Object.keys(stages).map((name) => [name, new THREE.Group()]));
  Object.values(group).forEach((part) => scene.add(part));

  const addBox = (parent, material, size, at, rot = [0, 0, 0], casts = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    mesh.rotation.set(...rot);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const addCyl = (parent, material, rTop, rBot, h, at, casts = true) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24), material);
    mesh.position.set(...at);
    mesh.castShadow = casts;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const zone = (parent, name, at = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...at);
    parent.add(g);
    return g;
  };

  // 1. Platform: L-stepped terrazzo/stone & dark trim
  addBox(group.platform, charcoal, [8.2, .16, 5.4], [0, .08, 0]);
  addBox(group.platform, stone, [7.95, .04, 5.15], [0, .18, 0], [0, 0, 0], false);
  addBox(group.platform, bronze, [8.22, .03, .03], [0, .14, 2.7], [0, 0, 0], false);

  // 2. Frame: Cantilevered L-shaped architectural portal + floating roof beam
  addBox(group.frame, charcoal, [.36, 3.65, 5.1], [-3.82, 2.02, -.05]);
  addBox(group.frame, charcoal, [7.95, .36, .42], [0, 3.72, -2.38]);
  addBox(group.frame, charcoal, [5.4, .28, .34], [-1.1, 3.72, 2.15]);
  addBox(group.frame, charcoal, [.34, 3.65, .34], [1.45, 2.02, 2.15]);

  const canopy = zone(group.frame, 'canopy');
  for (let i = 0; i < 6; i += 1) {
    addBox(canopy, oak, [.16, .18, 4.55], [-3.1 + i * .92, 3.66, -.12]);
  }
  addBox(canopy, charcoal, [5.6, .08, 4.65], [-1.1, 3.8, -.12]);

  // 3. Walls: Back showcase wall with 3 recessed lit niches + left monolith
  addBox(group.walls, plum, [7.7, 3.35, .24], [0, 1.88, -2.42]);
  addBox(group.walls, oak, [.18, 3.35, 4.75], [-3.62, 1.88, -.05]);
  // Recessed gallery arches / frames on back wall
  [-2.2, -.2, 1.8].forEach((nx) => {
    addBox(group.walls, stone, [1.42, 2.2, .08], [nx, 1.55, -2.26]);
    addBox(group.walls, bronze, [1.48, .06, .12], [nx, 2.68, -2.24]);
    addBox(group.walls, bronze, [1.48, .06, .12], [nx, .42, -2.24]);
  });

  // 4. Interior: Cantilevered reception desk (front-right) + lounge & meeting table (center-left)
  const desk = zone(group.interior, 'reception-desk', [2.15, .2, 1.15]);
  addBox(desk, stone, [2.35, .94, .82], [0, .47, 0]);
  addBox(desk, oak, [2.5, .08, .92], [-.08, .98, 0]);
  addBox(desk, bronze, [2.35, .12, .04], [0, .14, .42], [0, 0, 0], false);

  const lounge = zone(group.interior, 'gallery-lounge', [-1.55, .2, .65]);
  addBox(lounge, charcoal, [2.45, .02, 2.1], [0, .01, 0], [0, 0, 0], false);
  addBox(lounge, fabric, [1.85, .36, .78], [0, .2, -.62]);
  addBox(lounge, fabric, [1.85, .44, .16], [0, .56, -.93]);
  addBox(lounge, oak, [1.05, .06, .62], [0, .38, .25]);
  addCyl(lounge, bronze, .06, .12, .34, [0, .18, .25]);
  [-.85, .85].forEach((ax) => {
    addBox(lounge, fabric, [.62, .34, .62], [ax, .18, .35]);
  });

  // Display plinths in front of niches
  [-2.2, -.2, 1.8].forEach((nx, i) => {
    addBox(group.interior, charcoal, [.56, .68, .52], [nx, .54, -1.72]);
    addCyl(group.interior, i === 1 ? bronze : stone, .14, .18, .28, [nx, 1.02, -1.72]);
  });

  // 5. Details: Wide panoramic screen on left wall, neon accents, & linear pendant lights
  addBox(group.details, charcoal, [.12, 1.65, 2.95], [-3.48, 1.95, -.15]);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.48), display);
  screenMesh.position.set(-3.41, 1.95, -.15);
  screenMesh.rotation.y = Math.PI / 2;
  group.details.add(screenMesh);

  addBox(group.details, lime, [5.4, .035, .035], [-1.1, 3.55, 2.33], [0, 0, 0], false);
  addBox(group.details, violet, [7.65, .03, .03], [0, 3.52, -2.25], [0, 0, 0], false);
  [-2.2, -.2, 1.8].forEach((nx) => {
    addBox(group.details, spot, [1.2, .025, .03], [nx, 2.62, -2.2], [0, 0, 0], false);
  });

  const overhead = zone(group.details, 'ceiling-lights');
  [-2.5, -.8, .9].forEach((lx) => {
    addBox(overhead, charcoal, [.08, .06, 3.6], [lx, 3.54, -.1], [0, 0, 0], false);
    addBox(overhead, spot, [.04, .02, 3.4], [lx, 3.5, -.1], [0, 0, 0], false);
  });

  const loader = new THREE.TextureLoader();
  loader.load(new URL('../assets/mark.webp', import.meta.url).href, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const wallLogo = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), logo);
    wallLogo.position.set(2.15, .68, 1.58);
    group.details.add(wallLogo);
    const fasciaLogo = new THREE.Mesh(new THREE.PlaneGeometry(.56, .56), logo);
    fasciaLogo.position.set(-1.1, 3.72, 2.34);
    group.details.add(fasciaLogo);
    onTexture();
  });

  return group;
}

export function createBoothScene(host, { assembly = false, variant = assembly ? 'assembly' : 'hero', autoRotate = false, introBuild = false, onLoss } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 3.4, -3.4, .1, 70);
  const target = new THREE.Vector3(0, 1.49, 0);
  const pointer = new THREE.Vector2();
  const pointerGoal = new THREE.Vector2();
  const boothBuilders = { hero: makeBooth, assembly: makeAssemblyBooth, preview: makePreviewBooth };
  const booth = (boothBuilders[variant] || makeBooth)(scene, requestRender);
  const canopy = booth.frame.getObjectByName('canopy');
  const ceilingLights = booth.details.getObjectByName('ceiling-lights');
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

  let progress = assembly || introBuild ? 0 : 1;
  let progressGoal = progress;
  let building = introBuild;
  let frame = 0;
  let visible = !assembly;
  let lost = false;
  let lastTime = 0;
  let spin = 0;
  let pitchOffset = 0;
  let hovered = false;
  let shadowProgress = -1;
  let shadowView;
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
    if (building) {
      progressGoal = Math.min(1, progressGoal + elapsed / 2400);
    }
    progress = Math.abs(progressGoal - progress) < .001 ? progressGoal : MathUtils.lerp(progress, progressGoal, blend);
    if (building && progress >= .995) {
      building = false;
      progress = 1;
    }
    if (view === 'perspective') pointer.lerp(pointerGoal, blend);
    if (autoRotate && !building && view === 'perspective' && !hovered) spin = (spin + elapsed * .00028) % (Math.PI * 2);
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
    ceilingLights.visible = canopy.visible;
    if (view === 'top') camera.position.set(0, target.y + 16, .001);
    else if (view === 'front') camera.position.set(0, target.y, 16);
    else if (view === 'side') camera.position.set(16, target.y, 0);
    else {
      const azimuth = (assembly ? MathUtils.lerp(.65, .39, finish) : .40 + spin) + pointer.x * .075;
      const pitch = MathUtils.clamp((assembly ? MathUtils.lerp(.51, .32, finish) : .25 + pitchOffset) + pointer.y * .048, .08, 1.05);
      camera.position.set(Math.sin(azimuth) * 16, target.y + Math.sin(pitch) * 16, Math.cos(azimuth) * 16);
    }
    camera.lookAt(target);
    if (shadowProgress !== progress || shadowView !== view) {
      renderer.shadowMap.needsUpdate = true;
      shadowProgress = progress;
      shadowView = view;
    }
    renderer.render(scene, camera);
    const movingCamera = view === 'perspective' && pointer.distanceToSquared(pointerGoal) > .00001;
    const spinning = autoRotate && view === 'perspective' && !hovered;
    if (building || progress !== progressGoal || movingCamera || spinning) requestRender();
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
      if (view === 'perspective') requestRender();
    },
    setView(value) {
      view = value;
      requestRender();
    },
    setHovered(value) {
      if (hovered === value) return;
      hovered = value;
      if (!hovered) requestRender();
    },
    orbitBy(dx, dy) {
      if (view !== 'perspective') return;
      spin = (spin - dx * .008) % (Math.PI * 2);
      pitchOffset = MathUtils.clamp(pitchOffset + dy * .005, -.17, .75);
      requestRender();
    },
    setVisible(value) {
      if (visible === value || lost) return;
      visible = value;
      if (value) requestRender();
    },
  };
}
