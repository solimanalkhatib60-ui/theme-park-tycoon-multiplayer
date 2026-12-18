import * as THREE from 'three';
import { TILE_SIZE, GRID_MAX, EXPAND_TIERS } from '../config/catalog.js';

function createPaintedGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e8d3e';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle mowed lawn stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  // Fine blade & soil speckles
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = Math.random();
    ctx.fillStyle = shade > 0.6 ? 'rgba(134,197,94,0.28)' : (shade > 0.25 ? 'rgba(63,115,48,0.25)' : 'rgba(101,84,56,0.12)');
    ctx.fillRect(x, y, 2, 4 + Math.random() * 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParkWorld {
  constructor(container) {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    this.isMobile = /Android|iPad|iPhone/i.test(ua);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#78b7f0');
    this.scene.fog = new THREE.Fog('#8ec5fc', 75, 220);

    // Reusable colors to avoid per-frame GC allocation on mobile/tablet
    this._nightCol = new THREE.Color('#0b1120');
    this._sunsetCol = new THREE.Color('#f97316');
    this._dayCol = new THREE.Color('#78b7f0');
    this._skyCol = new THREE.Color();

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.2, 360);
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.isMobile, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(this.renderer.domElement);

    this.hemi = new THREE.HemisphereLight('#e0f2fe', '#4d7c3f', 0.78);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#fff6e0', 1.32);
    this.sun.position.set(48, 68, 36);
    this.sun.castShadow = true;
    const shadowRes = this.isMobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 190;
    this.sun.shadow.camera.left = -65;
    this.sun.shadow.camera.right = 65;
    this.sun.shadow.camera.top = 65;
    this.sun.shadow.camera.bottom = -65;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun);

    const baseGrassTex = createPaintedGrassTexture();
    this.groundMat = new THREE.MeshStandardMaterial({
      map: baseGrassTex,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0
    });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), this.groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.addInstancedGrassTufts(this.isMobile ? 260 : 420);
    this.clouds = this.createDriftingClouds(this.isMobile ? 8 : 14);
    this.createWaterfrontAndSkyline();

    this.entitiesGroup = new THREE.Group();
    this.playersGroup = new THREE.Group();
    this.visitorsGroup = new THREE.Group();
    this.fenceGroup = new THREE.Group();
    this.scene.add(this.fenceGroup, this.entitiesGroup, this.visitorsGroup, this.playersGroup);

    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._onResize);
  }

  addInstancedGrassTufts(count) {
    const geom = new THREE.ConeGeometry(0.16, 0.42, 4);
    geom.translate(0, 0.21, 0);
    const mat = new THREE.MeshLambertMaterial({ color: 0x5da142 });
    const mesh = new THREE.InstancedMesh(geom, mat, count);
    mesh.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 90;
      const a = Math.random() * Math.PI * 2;
      dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      dummy.rotation.y = Math.random() * Math.PI;
      const s = 0.7 + Math.random() * 0.9;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(mesh);
  }

  createDriftingClouds(count) {
    const group = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
    const puffGeo = new THREE.SphereGeometry(2.6, 8, 6);
    const list = [];
    for (let i = 0; i < count; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(puffGeo, mat);
        puff.position.set((j - 1) * 2.2, (j === 1 ? 0.8 : 0), (Math.random() - 0.5) * 1.2);
        puff.scale.set(1.2, 0.55, 0.9);
        cloud.add(puff);
      }
      cloud.position.set((Math.random() - 0.5) * 220, 42 + Math.random() * 18, (Math.random() - 0.5) * 220);
      group.add(cloud);
      list.push({ obj: cloud, speed: 0.7 + Math.random() * 0.9 });
    }
    this.scene.add(group);
    return list;
  }


  createWaterfrontAndSkyline() {
    // Scenic reflective waterfront lagoon along north horizon (z < -62)
    const waterGeo = new THREE.PlaneGeometry(340, 120);
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.14,
      metalness: 0.55,
      transparent: true,
      opacity: 0.86
    });
    this.water = new THREE.Mesh(waterGeo, this.waterMat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(0, 0.08, -118);
    this.water.receiveShadow = true;
    this.scene.add(this.water);

    // Distant stone promenade embankment
    const bank = new THREE.Mesh(
      new THREE.BoxGeometry(340, 0.8, 4),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
    );
    bank.position.set(0, 0.2, -58);
    bank.receiveShadow = true;
    this.scene.add(bank);

    // Distant skyline silhouettes with warm night glow
    const skyGroup = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.25 });
    for (let i = 0; i < 20; i++) {
      const h = 14 + ((i * 19) % 34);
      const w = 6 + ((i * 7) % 8);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), towerMat);
      tower.position.set(-130 + i * 13.5, h / 2, -162 - ((i * 11) % 24));
      skyGroup.add(tower);
    }
    this.scene.add(skyGroup);

    // Instanced perimeter palm trees (zero extra draw-call pressure on Galaxy Tab A8)
    const palmCount = this.isMobile ? 16 : 26;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 5.4, 6);
    trunkGeo.translate(0, 2.7, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmCount);
    const canopyGeo = new THREE.ConeGeometry(2.1, 1.5, 6);
    canopyGeo.translate(0, 5.6, 0);
    const canopyMat = new THREE.MeshLambertMaterial({ color: 0x2f855a });
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, palmCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < palmCount; i++) {
      const sideX = -110 + (i / (palmCount - 1)) * 220;
      dummy.position.set(sideX, 0, -54 + Math.sin(i * 1.4) * 1.5);
      dummy.rotation.set(0, i * 0.7, (Math.sin(i) * 0.08));
      const sc = 0.85 + ((i * 3) % 5) * 0.08;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      canopies.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    this.scene.add(trunks, canopies);
  }

  /** Automatically upgrades ground material with Poly Haven PBR textures if present in /assets/textures/ */
  async applyOptionalPBRTextures(assetLoader) {
    const grassSet = await assetLoader.loadPBRTextureSet('grass', 28, 28);
    if (grassSet) {
      if (this.groundMat.map) this.groundMat.map.dispose();
      this.groundMat.color.setHex(0xffffff);
      if (grassSet.map) this.groundMat.map = grassSet.map;
      if (grassSet.normalMap) this.groundMat.normalMap = grassSet.normalMap;
      if (grassSet.roughnessMap) this.groundMat.roughnessMap = grassSet.roughnessMap;
      this.groundMat.needsUpdate = true;
    }
  }

  getBounds(expandTier = 0) {
    const size = EXPAND_TIERS[expandTier]?.size ?? 10;
    const minTile = Math.floor((GRID_MAX - size) / 2);
    const maxTile = minTile + size - 1;
    return {
      size, minTile, maxTile,
      minX: (minTile - GRID_MAX / 2) * TILE_SIZE,
      maxX: (maxTile + 1 - GRID_MAX / 2) * TILE_SIZE,
      minZ: (minTile - GRID_MAX / 2) * TILE_SIZE,
      maxZ: (maxTile + 1 - GRID_MAX / 2) * TILE_SIZE
    };
  }

  tileToWorld(gx, gz, w = 1, h = 1) {
    return {
      x: (gx + w / 2 - GRID_MAX / 2) * TILE_SIZE,
      z: (gz + h / 2 - GRID_MAX / 2) * TILE_SIZE
    };
  }

  rebuildBorder(expandTier) {
    while (this.fenceGroup.children.length) {
      const child = this.fenceGroup.children.pop();
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
    const b = this.getBounds(expandTier);
    const borderMat = new THREE.LineBasicMaterial({ color: 0xfef3c7 });
    const pts = [
      new THREE.Vector3(b.minX, 0.15, b.minZ),
      new THREE.Vector3(b.maxX, 0.15, b.minZ),
      new THREE.Vector3(b.maxX, 0.15, b.maxZ),
      new THREE.Vector3(b.minX, 0.15, b.maxZ),
      new THREE.Vector3(b.minX, 0.15, b.minZ)
    ];
    this.fenceGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), borderMat));
  }

  updateDayNight(timeOfDay, dt = 0.016) {
    const angle = ((timeOfDay - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(angle);
    this.sun.position.set(Math.cos(angle) * 65, Math.max(8, sunY * 68), 32);
    const dayF = THREE.MathUtils.clamp((sunY + 0.15) / 0.5, 0, 1);
    const duskF = THREE.MathUtils.clamp(1 - Math.abs(sunY) * 4.5, 0, 1) * 0.45;
    this._skyCol.copy(this._nightCol).lerp(this._dayCol, dayF).lerp(this._sunsetCol, duskF);
    this.scene.background.copy(this._skyCol);
    this.scene.fog.color.copy(this._skyCol);
    this.sun.intensity = dayF * 1.32;
    this.hemi.intensity = 0.25 + dayF * 0.55;

    for (const c of this.clouds) {
      c.obj.position.x += c.speed * dt;
      if (c.obj.position.x > 120) c.obj.position.x = -120;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
