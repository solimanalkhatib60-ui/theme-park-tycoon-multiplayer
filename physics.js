import RAPIER from '@dimforge/rapier3d-compat';

export class PhysicsWorld {
  constructor() {
    this.world = null;
    this.entityBodies = new Map();
  }

  async init() {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -22, z: 0 });
    // Static park ground collider
    const groundDesc = RAPIER.RigidBodyDesc.fixed();
    const groundBody = this.world.createRigidBody(groundDesc);
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(120, 0.5, 120).setTranslation(0, -0.5, 0), groundBody);
  }

  addEntityBox(entityId, x, z, halfW, halfH, halfD) {
    if (!this.world) return;
    this.removeEntity(entityId);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, halfH, z));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(halfW, halfH, halfD), body);
    this.entityBodies.set(entityId, body);
  }

  removeEntity(entityId) {
    const b = this.entityBodies.get(entityId);
    if (b && this.world) {
      this.world.removeRigidBody(b);
      this.entityBodies.delete(entityId);
    }
  }

  createPlayerController(x, y, z) {
    if (!this.world) return null;
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + 0.9, z)
    );
    const collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(0.55, 0.35), body);
    const controller = this.world.createCharacterController(0.08);
    controller.enableAutostep(0.35, 0.25, true);
    return { body, collider, controller };
  }

  step() {
    if (this.world) this.world.step();
  }
}
