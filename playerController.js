import * as THREE from 'three';

export class PlayerController {
  constructor(world, physics, assetLoader) {
    this.world = world;
    this.physics = physics;
    this.assetLoader = assetLoader;
    this.x = 0; this.y = 0; this.z = 20; this.vy = 0;
    this.grounded = true;
    this.camYaw = 0; this.camPitch = 0.2; this.facingYaw = Math.PI;
    this.anim = 'Idle';
    this.keys = {};
    this.joy = { x: 0, y: 0 };
    this.sensitivity = 1.0;
    this.runToggle = false;
    this.firstPerson = false;
    this.mesh = null;
    this.mixer = null;
    this.actions = {};
    this.rapier = null;
  }

  async spawn(avatarId = 'male') {
    if (this.mesh) {
      this.world.playersGroup.remove(this.mesh);
      this.assetLoader.disposeObject?.(this.mesh);
      this.mesh = null;
    }
    const isFemale = String(avatarId || '').toLowerCase().includes('female');
    const loaded = await this.assetLoader.loadCharacterVariant('owner', {
      characterId: isFemale ? 'female' : 'male',
      gender: isFemale ? 'female' : 'male'
    });
    this.mesh = loaded.scene;
    this.mixer = loaded.mixer;
    this.actions = loaded.actions || {};
    this.mesh.position.set(this.x, this.y, this.z);
    this.world.playersGroup.add(this.mesh);
    this.rapier = this.physics.createPlayerController(this.x, this.y, this.z);
  }

  jump() {
    if (this.grounded) { this.vy = 8.5; this.grounded = false; }
  }

  playAnim(name) {
    if (this.anim === name) return;
    this.anim = name;
    if (this.actions[name]) {
      Object.values(this.actions).forEach((a) => a.fadeOut(0.15));
      this.actions[name].reset().fadeIn(0.15).play();
    }
  }

  update(dt, bounds) {
    if (!this.mesh) return;
    const mx = (this.keys.KeyD ? 1 : 0) - (this.keys.KeyA ? 1 : 0) + this.joy.x * this.sensitivity;
    const mz = (this.keys.KeyS ? 1 : 0) - (this.keys.KeyW ? 1 : 0) + this.joy.y * this.sensitivity;
    const mag = Math.hypot(mx, mz);
    const running = this.runToggle || !!this.keys.ShiftLeft || !!this.keys.ShiftRight;

    if (mag > 0.06) {
      const spd = running ? 11.2 : 6.2;
      const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
      const rx = Math.cos(this.camYaw), rz = -Math.sin(this.camYaw);
      const dx = (rx * mx - fx * mz) / Math.max(1, mag);
      const dz = (rz * mx - fz * mz) / Math.max(1, mag);
      this.x = THREE.MathUtils.clamp(this.x + dx * spd * dt, bounds.minX + 1, bounds.maxX - 1);
      this.z = THREE.MathUtils.clamp(this.z + dz * spd * dt, bounds.minZ + 1, bounds.maxZ + 4);
      this.facingYaw = Math.atan2(dx, dz);
      this.playAnim(running ? 'Run' : 'Walk');
    } else {
      this.playAnim(this.grounded ? 'Idle' : 'Jump');
    }

    if (!this.grounded || this.vy > 0) {
      this.vy -= 22 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.grounded = true; }
    }

    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.facingYaw;
    if (this.mixer) this.mixer.update(dt);

    if (this.firstPerson) {
      this.mesh.visible = false;
      this.world.camera.position.set(this.x, this.y + 1.7, this.z);
      this.world.camera.lookAt(
        this.x - Math.sin(this.camYaw) * 10,
        this.y + 1.7 - Math.sin(this.camPitch) * 10,
        this.z - Math.cos(this.camYaw) * 10
      );
    } else {
      this.mesh.visible = true;
      this.world.camera.position.set(
        this.x + Math.sin(this.camYaw) * 8.2,
        Math.max(1.8, this.y + 3.4 + this.camPitch * 4),
        this.z + Math.cos(this.camYaw) * 8.2
      );
      this.world.camera.lookAt(this.x, this.y + 1.5, this.z);
    }
  }
}
