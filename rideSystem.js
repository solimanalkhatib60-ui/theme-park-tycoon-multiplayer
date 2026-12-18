import { CATALOG_MAP } from '../config/catalog.js';
import { isRideCategory } from '../config/assetRegistry.js';

/**
 * 6-phase ride state machine:
 * WAITING -> BOARDING -> SAFETY_CHECK -> RUNNING -> FINISHING -> EXITING
 * Uses monotonic ridePhase accumulation so speed changes never jump animations backward.
 * Keeps seated visitors VISIBLE and transforms their position with the moving ride.
 */
export class RideSystem {
  initEntityRideState(ent) {
    ent.phase = 'WAITING';
    ent.phaseTimer = 0;
    ent.ridePhase = 0;
    ent.queue = [];
    ent.seatedIds = [];
    ent.restraintsClosed = false;
    ent.speedFactor = 0;
    ent.condition = ent.condition ?? 100;
    ent.broken = ent.broken ?? false;
  }

  getEstimatedWait(ent) {
    const def = CATALOG_MAP[ent.defId];
    if (!def || def.capacity <= 0) return 0;
    return Math.ceil((ent.queue?.length || 0) / def.capacity) * (def.duration + 4);
  }

  /**
   * Computes world-space seat position & yaw so seated visitors visibly ride the attraction.
   */
  positionSeatedVisitors(ent, def, visitors) {
    const count = ent.seatedIds.length;
    if (!count) return;
    const baseRot = ent.mesh ? ent.mesh.rotation.y : 0;
    const baseY = ent.mesh ? ent.mesh.position.y : 0;
    const phase = ent.ridePhase || 0;

    for (let s = 0; s < count; s++) {
      const vid = ent.seatedIds[s];
      const v = visitors.find((x) => x.id === vid);
      if (!v) continue;

      const angle = (s / Math.max(1, count)) * Math.PI * 2;
      let sx = ent.x;
      let sy = baseY + 0.45;
      let sz = ent.z;
      let yaw = baseRot + angle;

      if (def.id === 'carousel' || def.id === 'spinning_teacups' || def.id === 'swing_ride' || def.id === 'mini_planes') {
        const radius = def.id === 'swing_ride' ? 2.6 + ent.speedFactor * 0.9 : 2.2;
        const a = angle + baseRot;
        sx = ent.x + Math.cos(a) * radius;
        sz = ent.z + Math.sin(a) * radius;
        sy = 0.55 + Math.sin(phase * 2.4 + s) * 0.25 * ent.speedFactor;
        yaw = -a + Math.PI / 2;
      } else if (def.id === 'ferris_wheel') {
        const radius = 3.2;
        const a = angle + phase * 0.35;
        sx = ent.x + Math.cos(a) * radius;
        sy = 3.6 + Math.sin(a) * radius;
        sz = ent.z + ((s % 2 === 0) ? -0.35 : 0.35);
        yaw = Math.PI / 2;
      } else if (def.id === 'pirate_ship' || def.id === 'giant_pendulum') {
        const swing = Math.sin(phase * 1.3) * 0.65 * ent.speedFactor;
        const seatOffset = (s - (count - 1) / 2) * 0.55;
        sx = ent.x + Math.cos(swing) * seatOffset;
        sy = 1.6 + Math.sin(swing) * Math.abs(seatOffset) * 1.1;
        sz = ent.z + ((s % 2 === 0) ? -0.35 : 0.35);
        yaw = 0;
      } else if (def.id === 'drop_tower' || def.id === 'frog_hopper') {
        const radius = 1.25;
        sx = ent.x + Math.cos(angle) * radius;
        sz = ent.z + Math.sin(angle) * radius;
        sy = 0.55 + Math.max(0, Math.sin(phase * 1.1) * 4.5 * ent.speedFactor);
        yaw = Math.atan2(Math.cos(angle), Math.sin(angle));
      } else {
        sx = ent.x + (s - (count - 1) / 2) * 0.6;
        sz = ent.z;
        sy = 0.55;
      }

      v.x = sx;
      v.y = sy;
      v.z = sz;
      if (v.scene) {
        v.scene.visible = true;
        v.scene.position.set(sx, sy, sz);
        v.scene.rotation.y = yaw;
      }
    }
  }

  update(entities, visitors, dt, onRevenue) {
    for (const ent of entities) {
      const def = CATALOG_MAP[ent.defId];
      if (!def || !isRideCategory(def.category)) continue;
      if (!ent.phase) this.initEntityRideState(ent);
      if (!ent.open || ent.broken) {
        ent.speedFactor = Math.max(0, ent.speedFactor - dt);
        continue;
      }

      if (ent.phase === 'WAITING') {
        ent.restraintsClosed = false;
        ent.speedFactor = Math.max(0, ent.speedFactor - dt * 1.4);
        if (ent.queue.length > 0) {
          ent.phase = 'BOARDING';
          ent.phaseTimer = 0.6;
        }
      } else if (ent.phase === 'BOARDING') {
        ent.phaseTimer -= dt;
        if (ent.phaseTimer <= 0) {
          if (ent.queue.length > 0 && ent.seatedIds.length < def.capacity) {
            const vid = ent.queue.shift();
            const v = visitors.find((x) => x.id === vid);
            const price = ent.price ?? def.defaultPrice ?? 8;
            if (v && v.money >= price) {
              v.money -= price;
              ent.revenue = (ent.revenue || 0) + price;
              ent.ridersCount = (ent.ridersCount || 0) + 1;
              ent.seatedIds.push(v.id);
              v.state = 'riding';
              v.anim = 'Sit';
              onRevenue?.(price, 'rides');
            }
            ent.phaseTimer = 0.5;
          } else {
            ent.phase = ent.seatedIds.length > 0 ? 'SAFETY_CHECK' : 'WAITING';
            ent.phaseTimer = 1.5;
          }
        }
      } else if (ent.phase === 'SAFETY_CHECK') {
        ent.restraintsClosed = true;
        ent.phaseTimer -= dt;
        if (ent.phaseTimer <= 0) {
          ent.phase = 'RUNNING';
          ent.phaseTimer = def.duration || 10;
        }
      } else if (ent.phase === 'RUNNING') {
        ent.speedFactor = Math.min(1, ent.speedFactor + dt * 0.9);
        ent.ridePhase = (ent.ridePhase || 0) + dt * ent.speedFactor;
        ent.phaseTimer -= dt;
        ent.condition = Math.max(0, (ent.condition ?? 100) - dt * 0.12);
        if (ent.condition <= 0) {
          ent.broken = true;
          ent.speedFactor = 0;
        }
        if (ent.mesh) {
          if (def.id === 'carousel' || def.id === 'spinning_teacups' || def.id === 'swing_ride' || def.id === 'mini_planes') {
            ent.mesh.rotation.y += dt * 1.0 * ent.speedFactor;
          } else if (def.id === 'ferris_wheel') {
            ent.mesh.rotation.z = ent.ridePhase * 0.35;
          } else if (def.id === 'pirate_ship' || def.id === 'giant_pendulum') {
            ent.mesh.rotation.z = Math.sin(ent.ridePhase * 1.3) * 0.65 * ent.speedFactor;
          } else if (def.id === 'drop_tower' || def.id === 'frog_hopper') {
            ent.mesh.position.y = Math.max(0, Math.sin(ent.ridePhase * 1.1) * 1.4 * ent.speedFactor);
          }
        }
        if (ent.phaseTimer <= 0) {
          ent.phase = 'FINISHING';
          ent.phaseTimer = 2.0;
        }
      } else if (ent.phase === 'FINISHING') {
        ent.speedFactor = Math.max(0, ent.speedFactor - dt * 0.7);
        ent.ridePhase = (ent.ridePhase || 0) + dt * ent.speedFactor;
        ent.phaseTimer -= dt;
        if (ent.phaseTimer <= 0) {
          ent.speedFactor = 0;
          ent.restraintsClosed = false;
          ent.phase = 'EXITING';
          ent.phaseTimer = 0.4;
        }
      } else if (ent.phase === 'EXITING') {
        ent.phaseTimer -= dt;
        if (ent.phaseTimer <= 0) {
          if (ent.seatedIds.length > 0) {
            const vid = ent.seatedIds.shift();
            const v = visitors.find((x) => x.id === vid);
            if (v) {
              v.y = 0;
              v.x = ent.x + 2.2;
              v.z = ent.z + 3.4;
              v.tx = ent.x + 3.2;
              v.tz = ent.z + 5.2;
              if (v.scene) {
                v.scene.visible = true;
                v.scene.position.set(v.x, 0, v.z);
              }
              v.state = 'wandering';
              v.targetEntityId = null;
              v.ridesTaken = (v.ridesTaken || 0) + 1;
              v.anim = 'Cheer';
              v.happiness = Math.min(100, v.happiness + 15);
            }
            ent.phaseTimer = 0.35;
          } else {
            ent.phase = ent.queue.length > 0 ? 'BOARDING' : 'WAITING';
          }
        }
      }

      // Keep seated riders visibly attached and moving with the ride across BOARDING/SAFETY_CHECK/RUNNING/FINISHING
      if (ent.seatedIds.length > 0) {
        this.positionSeatedVisitors(ent, def, visitors);
      }
    }
  }
}
