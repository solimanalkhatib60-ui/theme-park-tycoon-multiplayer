import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ASSET_PATHS, BASE_HUMANS, CHARACTER_PACK, resolveCharacterEntry, resolveModelPath } from '../config/assetRegistry.js';

const OUTFIT_PALETTE = [0xe11d48, 0x2563eb, 0x10b981, 0xf59e0b, 0x9333ea, 0x06b6d4, 0xf97316, 0xec4899, 0x14b8a6, 0x334155];
const SKIN_PALETTE = [0xf5d0b5, 0xe8be9e, 0xd49c74, 0xaa724b, 0x7a4e32];
const HAIR_PALETTE = [0x1c1917, 0x451a03, 0x713f12, 0xd97706, 0x57534e];

/**
 * Unified GLB/GLTF asset loader backed by client/src/config/assetRegistry.js.
 * - Resolves numbered 40-character roster GLBs from /assets/models/characters/.
 * - Falls back cleanly to /assets/models/characters/male.glb or female.glb.
 * - When no real GLB binary is present, returns a transparent wireframe slot marker
 *   (never pretends a primitive cube is a finished human character).
 */
export class AssetLoader {
  constructor() {
    this.gltf = new GLTFLoader();
    this.texLoader = new THREE.TextureLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltf.setDRACOLoader(draco);

    this.cache = new Map();
    this.missingAssets = new Set();
  }

  async loadModel(filenameOrId) {
    const url = resolveModelPath(filenameOrId);
    if (!url) return null;
    if (this.cache.has(url)) return this.cloneCached(url);
    if (this.missingAssets.has(url)) return null;

    try {
      const gltf = await this.gltf.loadAsync(url);
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      this.cache.set(url, gltf);
      return this.cloneCached(url);
    } catch {
      this.missingAssets.add(url);
      console.warn(`[AssetLoader] Missing ${url}`);
      return null;
    }
  }

  cloneCached(cacheKey) {
    const gltf = this.cache.get(cacheKey);
    const clonedScene = SkeletonUtils.clone(gltf.scene);
    const mixer = gltf.animations?.length ? new THREE.AnimationMixer(clonedScene) : null;
    const actions = {};
    if (mixer) {
      const mapClip = (rawName) => {
        const n = rawName.toLowerCase();
        if (n.includes('idle') || n.includes('stand')) return 'Idle';
        if (n.includes('walk')) return 'Walk';
        if (n.includes('run') || n.includes('sprint')) return 'Run';
        if (n.includes('turn')) return 'Turn';
        if (n.includes('stop')) return 'Stop';
        if (n.includes('jump')) return 'Jump';
        if (n.includes('sit')) return 'Sit';
        if (n.includes('standup') || n.includes('stand_up')) return 'StandUp';
        if (n.includes('wave') || n.includes('greet')) return 'Wave';
        if (n.includes('talk') || n.includes('chat')) return 'Talk';
        if (n.includes('eat')) return 'Eat';
        if (n.includes('drink')) return 'Drink';
        if (n.includes('photo') || n.includes('camera')) return 'Photo';
        if (n.includes('queue') || n.includes('wait')) return 'Queue';
        if (n.includes('board')) return 'Board';
        if (n.includes('cheer') || n.includes('clap') || n.includes('happy')) return 'Cheer';
        if (n.includes('celebrate')) return 'Celebrate';
        return rawName;
      };
      gltf.animations.forEach((clip) => {
        const action = mixer.clipAction(clip);
        actions[clip.name] = action;
        const canonical = mapClip(clip.name);
        if (!actions[canonical]) actions[canonical] = action;
      });
    }
    return { scene: clonedScene, mixer, actions, isRealGLB: true };
  }

  /**
   * Loads a specific roster character GLB if available, otherwise falls back
   * to base male.glb/female.glb with cloned per-instance PBR materials.
   */

  /**
   * Loads a multi-character GLB pack (e.g. 20_npc_characters_pack_-_lowpoly.glb)
   * and automatically extracts each individual character node for visitor variety.
   */
  async loadCharacterPack() {
    if (this.packEntries) return this.packEntries;
    if (this.packMissing) return null;
    try {
      const gltf = await this.gltf.loadAsync(CHARACTER_PACK.path);
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
      });
      let roots = gltf.scene.children.filter((c) => c.visible);
      if (roots.length === 1 && roots[0].children.length >= 2) {
        roots = roots[0].children.filter((c) => c.visible);
      }
      if (!roots.length) {
        this.packMissing = true;
        return null;
      }
      this.packGltf = gltf;
      this.packEntries = roots;
      this.packIndex = 0;
      console.log(`[AssetLoader] Loaded character pack with ${roots.length} characters from ${CHARACTER_PACK.file}`);
      return this.packEntries;
    } catch {
      this.packMissing = true;
      return null;
    }
  }

  clonePackCharacter(index = null) {
    if (!this.packEntries || !this.packEntries.length) return null;
    const idx = index != null ? (Math.abs(index) % this.packEntries.length) : (this.packIndex++ % this.packEntries.length);
    const src = this.packEntries[idx];
    const cloned = SkeletonUtils.clone(src);
    cloned.position.set(0, 0, 0);
    // Ground-align extracted character pivot safely at y = 0
    const box = new THREE.Box3().setFromObject(cloned);
    if (Number.isFinite(box.min.y)) {
      cloned.position.y -= box.min.y;
    }
    const wrapper = new THREE.Group();
    wrapper.add(cloned);
    const mixer = this.packGltf?.animations?.length ? new THREE.AnimationMixer(cloned) : null;
    const actions = {};
    if (mixer) {
      this.packGltf.animations.forEach((clip) => {
        actions[clip.name] = mixer.clipAction(clip);
        actions[clip.name.toLowerCase()] = actions[clip.name];
      });
    }
    return { scene: wrapper, mixer, actions, isRealGLB: true, packIndex: idx };
  }

  async loadCharacterVariant(roleOrId = 'man', customOpts = {}) {
    // 1. Prefer the bundled 20-character GLB pack if placed in /assets/models/characters/
    const pack = await this.loadCharacterPack();
    if (pack && pack.length && roleOrId !== 'owner') {
      const picked = this.clonePackCharacter(customOpts.packIndex);
      if (picked) return picked;
    }
    const entry = resolveCharacterEntry(
      customOpts.characterId || roleOrId,
      customOpts.gender === 'female' || roleOrId === 'woman' ? 'female' : 'male'
    );
    const fallbackFile = customOpts.gender === 'female' || roleOrId === 'woman'
      ? BASE_HUMANS.female.path
      : (entry.fallbackPath || BASE_HUMANS.male.path);

    let loaded = await this.loadModel(entry.path);
    if (!loaded && fallbackFile !== entry.path) {
      loaded = await this.loadModel(fallbackFile);
    }

    if (!loaded) {
      const missingName = entry.file || (customOpts.gender === 'female' ? 'female.glb' : 'male.glb');
      const isChild = roleOrId === 'child' || entry.group === 'child';
      return this.createMissingSlotMarker(
        `Missing characters/${missingName}`,
        0.72,
        isChild ? 1.25 : 1.78,
        0.52,
        roleOrId === 'owner' ? 0xf59e0b : 0x38bdf8
      );
    }

    const scale = customOpts.heightScale ?? entry.heightScale ?? (
      roleOrId === 'child' ? 0.72 : (roleOrId === 'teen' ? 0.90 : (roleOrId === 'woman' ? 0.95 : 1.0))
    );
    loaded.scene.scale.setScalar(scale);

    const outfitColor = customOpts.outfitColor ?? (
      roleOrId === 'cleaner' ? 0x10b981
        : roleOrId === 'mechanic' ? 0x2563eb
          : roleOrId === 'security' ? 0x1e1b4b
            : roleOrId === 'info' ? 0x0d9488
              : roleOrId === 'owner' ? 0x0ea5e9
                : OUTFIT_PALETTE[Math.floor(Math.random() * OUTFIT_PALETTE.length)]
    );
    const skinColor = customOpts.skinColor ?? SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)];
    const hairColor = customOpts.hairColor ?? HAIR_PALETTE[Math.floor(Math.random() * HAIR_PALETTE.length)];

    loaded.scene.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      obj.material = obj.material.clone();
      const name = `${obj.name} ${obj.material.name}`.toLowerCase();
      if (name.includes('skin') || name.includes('body') || name.includes('face') || name.includes('head')) {
        obj.material.color.setHex(skinColor);
      } else if (name.includes('hair')) {
        obj.material.color.setHex(hairColor);
      } else if (name.includes('shirt') || name.includes('top') || name.includes('jacket') || name.includes('cloth')) {
        obj.material.color.setHex(outfitColor);
      } else if (roleOrId !== 'owner' && !obj.material.map) {
        obj.material.color.setHex(outfitColor).lerp(new THREE.Color(skinColor), 0.35);
      }
      obj.material.needsUpdate = true;
    });

    if (loaded.actions.Idle) loaded.actions.Idle.play();
    return loaded;
  }

  /**
   * Loads optional Poly Haven PBR texture sets from /assets/textures/.
   */
  async loadPBRTextureSet(prefix, repeatX = 16, repeatY = 16) {
    const tryTex = (suffix) => new Promise((resolve) => {
      this.texLoader.load(
        `${ASSET_PATHS.texturesBase}/${prefix}_${suffix}.jpg`,
        (tex) => {
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repeatX, repeatY);
          if (suffix === 'diff') tex.colorSpace = THREE.SRGBColorSpace;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
    const [map, normalMap, roughnessMap] = await Promise.all([
      tryTex('diff'), tryTex('nor'), tryTex('rough')
    ]);
    if (!map && !normalMap && !roughnessMap) return null;
    return { map, normalMap, roughnessMap };
  }

  /**
   * Frees cloned per-instance geometries/materials to prevent GPU memory leaks.
   */
  disposeObject(obj) {
    if (!obj) return;
    obj.traverse((child) => {
      if (child.isMesh) {
        if (child.userData?.ownsGeometry && child.geometry) {
          child.geometry.dispose();
        }
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m?.dispose?.());
        } else if (child.material?.dispose) {
          child.material.dispose();
        }
      }
    });
  }

  /**
   * Honest diagnostic wireframe slot marker (never pretends a cube is a finished human).
   */
  createMissingSlotMarker(label, width = 1.6, height = 2.0, depth = 1.6, color = 0xf59e0b) {
    const group = new THREE.Group();
    const geom = new THREE.BoxGeometry(width, height, depth);
    const mat = new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.72 });
    const box = new THREE.Mesh(geom, mat);
    box.userData.ownsGeometry = true;
    box.position.y = height / 2;
    group.add(box);
    group.userData.missingAssetLabel = label;
    return { scene: group, mixer: null, actions: {}, isRealGLB: false };
  }
}
