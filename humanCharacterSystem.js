import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { resolveCharacterEntry } from '../config/assetRegistry.js';

const OUTFIT_PALETTE = [0xe11d48, 0x2563eb, 0x10b981, 0xf59e0b, 0x9333ea, 0x06b6d4, 0xf97316, 0xec4899, 0x14b8a6, 0x334155];
const SKIN_PALETTE = [0xf5d0b5, 0xe8be9e, 0xd49c74, 0xaa724b, 0x7a4e32];
const HAIR_PALETTE = [0x1c1917, 0x451a03, 0x713f12, 0xd97706, 0x57534e];

const ANIM_ALIASES = {
  idle: ['idle', 'stand', 'breathing'],
  walk: ['walk', 'walking', 'strut'],
  run: ['run', 'running', 'sprint', 'jog'],
  talk: ['talk', 'talking', 'chat', 'speaking'],
  sit: ['sit', 'sitting', 'seated'],
  cheer: ['cheer', 'cheering', 'clap', 'happy', 'celebrate'],
  wave: ['wave', 'greet', 'hello'],
  eat: ['eat', 'eating'],
  drink: ['drink', 'drinking'],
  queue: ['queue', 'wait', 'idle']
};

/**
 * HUMAN CHARACTER SYSTEM
 * Three.js - GLB/GLTF Character Manager
 *
 * Integrated into Theme Park Tycoon 3D (Multiplayer Edition).
 * Fixes applied during integration:
 *  - Uses Vite-compatible `three/examples/jsm/...` imports.
 *  - Uses passed `deltaTime` in moveCharacter() instead of calling
 *    clock.getDelta() per character (which froze all NPCs after the 1st).
 *  - Adds fuzzy animation matching for Idle/Walk/Run/Talk/Sit/Cheer.
 *  - Adds per-instance PBR material variation & clean GPU disposal.
 */
export class HumanCharacterSystem {
  constructor(scene) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.models = new Map();
    this.missingModels = new Set();
    this.characters = new Map();
    this.nextId = 1;
  }

  async loadModel(name, url) {
    if (this.models.has(name)) return this.models.get(name);
    if (this.missingModels.has(url)) return null;

    try {
      const gltf = await this.loader.loadAsync(url);
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) obj.material.needsUpdate = true;
        }
      });
      const data = { scene: model, animations: gltf.animations || [] };
      this.models.set(name, data);
      return data;
    } catch {
      this.missingModels.add(url);
      console.warn(`[HumanCharacterSystem] Missing GLB model: ${url}`);
      return null;
    }
  }

  /**
   * Resolves a roster character or base male/female GLB via assetRegistry.js.
   */
  async loadCharacterModel(idOrRole, gender = 'male') {
    const entry = resolveCharacterEntry(idOrRole, gender);
    let data = await this.loadModel(entry.id, entry.path);
    if (!data && entry.fallbackPath && entry.fallbackPath !== entry.path) {
      data = await this.loadModel(entry.fallback.replace(/\.glb$/i, ''), entry.fallbackPath);
    }
    return data ? { data, modelName: this.models.has(entry.id) ? entry.id : entry.fallback.replace(/\.glb$/i, ''), entry } : null;
  }

  /**
   * Registers an already-loaded GLTF scene (e.g. from AssetLoader) OR clones a cached model.
   */
  createCharacter(modelName, position = new THREE.Vector3(), options = {}) {
    const source = options.externalScene
      ? { scene: options.externalScene, animations: options.animations || [] }
      : this.models.get(modelName);
    if (!source) {
      console.error('Character model not loaded:', modelName);
      return null;
    }

    const character = options.externalScene ? source.scene : cloneSkinned(source.scene);
    character.position.copy(position);
    character.scale.setScalar(options.heightScale ?? 1);

    if (options.applyVariation !== false && !options.externalScene) {
      this.applyAppearanceVariation(character, options);
    }

    const mixer = options.externalMixer || (source.animations.length ? new THREE.AnimationMixer(character) : null);
    const actions = options.externalActions ? { ...options.externalActions } : {};

    if (!options.externalActions && mixer) {
      for (const clip of source.animations) {
        const action = mixer.clipAction(clip);
        actions[clip.name.toLowerCase()] = action;
      }
    }

    const id = this.nextId++;
    const record = {
      id,
      modelName,
      model: character,
      mixer,
      actions,
      currentAction: null,
      currentActionName: null,
      speed: options.speed ?? 1.5,
      lodTick: 0
    };

    this.characters.set(id, record);
    if (!character.parent) this.scene.add(character);
    this.playAnimation(id, 'idle');
    return id;
  }

  applyAppearanceVariation(character, options = {}) {
    const role = options.role || 'visitor';
    const outfitColor = options.outfitColor ?? (
      role === 'cleaner' ? 0x10b981
        : role === 'mechanic' ? 0x2563eb
          : role === 'security' ? 0x1e1b4b
            : role === 'info' ? 0x0d9488
              : OUTFIT_PALETTE[Math.floor(Math.random() * OUTFIT_PALETTE.length)]
    );
    const skinColor = options.skinColor ?? SKIN_PALETTE[Math.floor(Math.random() * SKIN_PALETTE.length)];
    const hairColor = options.hairColor ?? HAIR_PALETTE[Math.floor(Math.random() * HAIR_PALETTE.length)];

    character.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      obj.material = obj.material.clone();
      const name = `${obj.name} ${obj.material.name}`.toLowerCase();
      if (name.includes('skin') || name.includes('body') || name.includes('face') || name.includes('head')) {
        obj.material.color.setHex(skinColor);
      } else if (name.includes('hair')) {
        obj.material.color.setHex(hairColor);
      } else if (name.includes('shirt') || name.includes('top') || name.includes('jacket') || name.includes('cloth')) {
        obj.material.color.setHex(outfitColor);
      } else if (!obj.material.map) {
        obj.material.color.setHex(outfitColor).lerp(new THREE.Color(skinColor), 0.35);
      }
      obj.material.needsUpdate = true;
    });
  }

  resolveAction(actions, animationName) {
    const key = String(animationName || '').toLowerCase();
    if (actions[key]) return actions[key];
    // Also match TitleCase keys from AssetLoader
    const exactMatchKey = Object.keys(actions).find((k) => k.toLowerCase() === key);
    if (exactMatchKey) return actions[exactMatchKey];
    const aliases = ANIM_ALIASES[key] || [];
    for (const alias of aliases) {
      const found = Object.keys(actions).find((k) => k.toLowerCase().includes(alias));
      if (found) return actions[found];
    }
    return null;
  }

  playAnimation(id, animationName) {
    const character = this.characters.get(id);
    if (!character || !character.mixer) return false;

    const next = this.resolveAction(character.actions, animationName);
    if (!next) return false;
    if (character.currentAction === next) return true;

    if (character.currentAction) character.currentAction.fadeOut(0.2);
    next.reset();
    next.fadeIn(0.2);
    next.play();

    character.currentAction = next;
    character.currentActionName = String(animationName).toLowerCase();
    return true;
  }

  /**
   * Moves character toward destination using frame deltaTime (safe for multiple NPCs).
   */
  moveCharacter(id, destination, speed = 1.5, deltaTime = 0.016) {
    const character = this.characters.get(id);
    if (!character) return true;

    const direction = new THREE.Vector3().subVectors(destination, character.model.position);
    direction.y = 0;

    if (direction.length() < 0.08) {
      this.playAnimation(id, 'idle');
      return true;
    }

    direction.normalize();
    character.model.position.addScaledVector(direction, speed * deltaTime);
    character.model.rotation.y = Math.atan2(direction.x, direction.z);
    this.playAnimation(id, speed > 3.5 ? 'run' : 'walk');
    return false;
  }

  update(deltaTime, cameraPosition = null) {
    for (const character of this.characters.values()) {
      if (!character.mixer) continue;
      if (cameraPosition) {
        const dx = character.model.position.x - cameraPosition.x;
        const dz = character.model.position.z - cameraPosition.z;
        if (dx * dx + dz * dz > 1156) {
          character.lodTick = (character.lodTick || 0) + 1;
          if (character.lodTick % 3 === 0) character.mixer.update(deltaTime * 3);
          continue;
        }
      }
      character.mixer.update(deltaTime);
    }
  }

  removeCharacter(id) {
    const character = this.characters.get(id);
    if (!character) return;

    this.scene.remove(character.model);
    if (character.mixer) character.mixer.stopAllAction();
    character.model.traverse((obj) => {
      if (obj.isMesh) {
        if (obj.userData?.ownsGeometry && obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
        else if (obj.material?.dispose) obj.material.dispose();
      }
    });
    this.characters.delete(id);
  }

  removeAll() {
    for (const id of [...this.characters.keys()]) {
      this.removeCharacter(id);
    }
  }
}
