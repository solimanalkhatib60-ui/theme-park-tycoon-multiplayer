import { CHARACTER_ROSTER } from '../config/characters.js';
import { CATALOG_MAP } from '../config/catalog.js';
import { isRideCategory, FOOD_CATEGORIES, SHOP_CATEGORIES_SET } from '../config/assetRegistry.js';

function getDeviceNpcCap() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const mem = typeof navigator !== 'undefined' ? (navigator.deviceMemory || 4) : 4;
  if (/Android|iPad|iPhone/i.test(ua) && mem <= 4) return 30;
  if (mem <= 6) return 48;
  return 72;
}

export class VisitorAI {
  constructor(world, assetLoader, humanChars = null) {
    this.world = world;
    this.assetLoader = assetLoader;
    this.humanChars = humanChars;
    this.visitors = [];
    this.groups = new Map();
    this.nextId = 1;
    this.totalArrived = 0;
    this.totalDeparted = 0;
    this.recentIds = [];
    this.maxActiveNpc = getDeviceNpcCap();
    this.targetPopulation = 4;
  }

  setTargetPopulation(target) {
    this.targetPopulation = Math.max(0, Math.min(this.maxActiveNpc, Math.round(Number(target) || 0)));
  }

  pickUniqueCharacter(groupFilter) {
    const pool = CHARACTER_ROSTER.filter(
      (c) => c.role === 'visitor' && (!groupFilter || c.group === groupFilter)
    );
    const fresh = pool.filter((c) => !this.recentIds.includes(c.id));
    const list = fresh.length ? fresh : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    if (pick) {
      this.recentIds.push(pick.id);
      if (this.recentIds.length > 16) this.recentIds.shift();
    }
    return pick;
  }

  async spawnGroup(kind = 'family', entranceZ = 24, onAdmissionFee = null, entranceFee = 12) {
    if (this.visitors.length >= Math.min(this.maxActiveNpc, this.targetPopulation + 1)) return;
    const groupFilters = kind === 'family'
      ? ['adult_man', 'adult_woman', 'child']
      : kind === 'couple'
        ? ['adult_man', 'adult_woman']
        : ['adult_man', 'adult_woman', 'teen'];

    const groupId = `grp_${this.nextId}`;
    this.groups.set(groupId, { sharedTargetId: null, kind, memberIds: [] });

    for (let i = 0; i < groupFilters.length; i++) {
      const groupFilter = groupFilters[i];
      const charDef = this.pickUniqueCharacter(groupFilter);
      const role = groupFilter === 'adult_woman' ? 'woman'
        : groupFilter === 'adult_man' ? 'man'
          : groupFilter;
      const loaded = await this.assetLoader.loadCharacterVariant(role, {
        characterId: charDef?.id,
        gender: charDef?.fallback === 'female.glb' ? 'female' : 'male',
        heightScale: charDef?.heightScale
      });
      const offsetX = (i - (groupFilters.length - 1) / 2) * 1.1;
      loaded.scene.position.set(offsetX, 0, entranceZ);
      this.world.visitorsGroup.add(loaded.scene);
      const humanId = this.humanChars ? this.humanChars.createCharacter(charDef?.id || role, loaded.scene.position, {
        externalScene: loaded.scene,
        externalMixer: loaded.mixer,
        externalActions: loaded.actions,
        heightScale: 1,
        applyVariation: false
      }) : null;

      const startingBudget = 75 + Math.floor(Math.random() * 90);
      const paidFee = Math.min(entranceFee, startingBudget);
      if (onAdmissionFee && paidFee > 0) onAdmissionFee(paidFee, 'gate');
      const vid = this.nextId++;
      this.groups.get(groupId).memberIds.push(vid);
      this.visitors.push({
        id: vid,
        characterId: charDef?.id || role,
        groupId,
        groupOffsetX: offsetX,
        role,
        x: offsetX,
        y: 0,
        z: entranceZ,
        tx: offsetX,
        tz: entranceZ - 6,
        exitZ: entranceZ + 4,
        state: 'entering',
        targetEntityId: null,
        happiness: 78,
        hunger: 20,
        thirst: 20,
        money: startingBudget - paidFee,
        ridesTaken: 0,
        targetRides: 2 + (Math.random() * 2 | 0),
        ageInPark: 0,
        maxStayTime: 90 + Math.random() * 60,
        humanId,
        anim: 'Walk',
        lodTick: 0,
        ...loaded
      });
      this.totalArrived += 1;
    }
  }

  requestExcessDeparture() {
    if (this.visitors.length <= this.targetPopulation) return;
    const candidate = this.visitors.find((v) => v.state === 'wandering' || v.state === 'entering');
    if (candidate) {
      candidate.state = 'leaving';
      candidate.tx = 0;
      candidate.tz = candidate.exitZ;
    }
  }

  playVisitorAnim(v, clipName) {
    if (this.humanChars && v.humanId != null) {
      if (this.humanChars.playAnimation(v.humanId, clipName)) {
        v.anim = clipName;
        return;
      }
    }
    if (!v.actions || v.anim === clipName) return;
    const target = v.actions[clipName];
    if (!target) return;
    if (v.actions[v.anim]) v.actions[v.anim].fadeOut(0.18);
    target.reset().fadeIn(0.18).play();
    v.anim = clipName;
  }

  pickPathWaypoint(v, paths) {
    if (!paths.length) return { x: (Math.random() - 0.5) * 28 + v.groupOffsetX, z: (Math.random() - 0.5) * 28 };
    const p = paths[Math.floor(Math.random() * paths.length)];
    return { x: p.x + v.groupOffsetX * 0.4, z: p.z + (Math.random() - 0.5) * 1.4 };
  }

  update(dt, entities, onRevenue = null) {
    const rides = entities.filter((e) => {
      const def = CATALOG_MAP[e.defId];
      return def && isRideCategory(def.category) && e.open && !e.broken;
    });
    const foods = entities.filter((e) => {
      const def = CATALOG_MAP[e.defId];
      return def && FOOD_CATEGORIES.has(def.category) && e.open !== false;
    });
    const shops = entities.filter((e) => {
      const def = CATALOG_MAP[e.defId];
      return def && SHOP_CATEGORIES_SET.has(def.category) && e.open !== false;
    });
    const benches = entities.filter((e) => e.defId === 'bench');
    const paths = entities.filter((e) => e.defId === 'path' || e.defId === 'road');

    // Graceful shop/restaurant/ride closing:
    // - Queued visitors leave the queue immediately & pick another activity.
    // - Visitors already inside finish their interaction and walk out the exit (never teleport/hide).
    const entityById = new Map(entities.map((e) => [e.id, e]));
    for (const ent of entities) {
      if (ent.open === false && Array.isArray(ent.queue) && ent.queue.length > 0) {
        ent.queue.length = 0;
      }
    }

    const cam = this.world.camera?.position;
    for (let i = this.visitors.length - 1; i >= 0; i--) {
      const v = this.visitors[i];
      v.ageInPark += dt;
      v.hunger = Math.min(100, v.hunger + dt * 0.45);
      v.thirst = Math.min(100, v.thirst + dt * 0.6);

      if (v.mixer && !(this.humanChars && v.humanId != null)) {
        const distSq = cam ? (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2 : 0;
        if (distSq > 1156) {
          v.lodTick = (v.lodTick || 0) + 1;
          if (v.lodTick % 3 === 0) v.mixer.update(dt * 3);
        } else {
          v.mixer.update(dt);
        }
      }

      // Seated on ride: remain VISIBLE — RideSystem updates exact seat x/y/z/yaw
      if (v.state === 'riding') {
        if (v.scene) v.scene.visible = true;
        this.playVisitorAnim(v, 'Sit');
        continue;
      }
      if (v.scene) v.scene.visible = true;

      const dx = v.tx - v.x;
      const dz = v.tz - v.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.3) {
        const speed = v.role === 'child' ? 2.8 : 2.4;
        v.x += (dx / d) * speed * dt;
        v.z += (dz / d) * speed * dt;
        if (v.scene) {
          v.scene.position.set(v.x, 0, v.z);
          v.scene.rotation.y = Math.atan2(dx, dz);
        }
        this.playVisitorAnim(v, 'Walk');
      } else if (v.state === 'leaving') {
        if (this.humanChars && v.humanId != null) this.humanChars.removeCharacter(v.humanId);
        else {
          this.world.visitorsGroup.remove(v.scene);
          this.assetLoader.disposeObject?.(v.scene);
        }
        const grp = this.groups.get(v.groupId);
        if (grp) {
          grp.memberIds = grp.memberIds.filter((id) => id !== v.id);
          if (!grp.memberIds.length) this.groups.delete(v.groupId);
        }
        this.visitors.splice(i, 1);
        this.totalDeparted += 1;
      } else if (v.state === 'queuing') {
        const tgt = entityById.get(v.targetEntityId);
        if (!tgt || tgt.open === false || tgt.broken) {
          v.targetEntityId = null;
          v.state = 'wandering';
          const wp = this.pickPathWaypoint(v, paths);
          v.tx = wp.x; v.tz = wp.z;
          this.playVisitorAnim(v, 'Walk');
        } else {
          this.playVisitorAnim(v, 'Queue');
        }
      } else if (v.state === 'exiting_shop') {
        v.state = 'wandering';
        const wp = this.pickPathWaypoint(v, paths);
        v.tx = wp.x; v.tz = wp.z;
        this.playVisitorAnim(v, 'Walk');
      } else if (v.state === 'talking') {
        v.talkTimer = (v.talkTimer || 0) - dt;
        this.playVisitorAnim(v, 'Talk');
        if (v.talkTimer <= 0) {
          const tgt = entityById.get(v.targetEntityId);
          v.targetEntityId = null;
          if (tgt && tgt.open === false) {
            v.state = 'exiting_shop';
            v.tx = tgt.x;
            v.tz = tgt.z + 4.2;
          } else {
            v.state = 'wandering';
          }
        }
      } else if (v.state === 'sitting') {
        v.sitTimer = (v.sitTimer || 0) - dt;
        this.playVisitorAnim(v, 'Sit');
        if (v.sitTimer <= 0) v.state = 'wandering';
      } else if (v.state === 'eating' || v.state === 'drinking') {
        v.eatTimer = (v.eatTimer || 0) - dt;
        this.playVisitorAnim(v, v.state === 'drinking' ? 'Drink' : 'Eat');
        if (v.eatTimer <= 0) {
          const tgt = entityById.get(v.targetEntityId);
          v.hunger = Math.max(0, v.hunger - 55);
          v.thirst = Math.max(0, v.thirst - 55);
          v.happiness = Math.min(100, v.happiness + 12);
          v.targetEntityId = null;
          if (tgt && tgt.open === false) {
            v.state = 'exiting_shop';
            v.tx = tgt.x;
            v.tz = tgt.z + 4.2;
          } else {
            v.state = 'wandering';
          }
        }
      } else if (v.state === 'entering' || v.state === 'wandering') {
        if (v.ridesTaken >= v.targetRides || v.ageInPark >= v.maxStayTime || v.money < 6) {
          v.state = 'leaving';
          v.tx = 0;
          v.tz = v.exitZ;
        } else if ((v.hunger > 55 || v.thirst > 60) && foods.length > 0) {
          const f = foods[Math.floor(Math.random() * foods.length)];
          const fDef = CATALOG_MAP[f.defId];
          const price = f.price ?? fDef.defaultPrice ?? 7;
          if (v.money >= price) {
            v.money -= price;
            v.targetEntityId = f.id;
            v.state = v.thirst > v.hunger ? 'drinking' : 'eating';
            v.eatTimer = 4.5;
            v.tx = f.x + v.groupOffsetX * 0.7;
            v.tz = f.z + 3.4;
            onRevenue?.(price, 'shops');
          } else {
            const wp = this.pickPathWaypoint(v, paths);
            v.tx = wp.x; v.tz = wp.z;
          }
        } else if (shops.length > 0 && Math.random() < 0.16) {
          const s = shops[Math.floor(Math.random() * shops.length)];
          const sDef = CATALOG_MAP[s.defId];
          const price = s.price ?? sDef.defaultPrice ?? 10;
          if (v.money >= price) {
            v.money -= price;
            v.targetEntityId = s.id;
            v.state = 'talking';
            v.talkTimer = 3.5;
            v.tx = s.x + v.groupOffsetX * 0.6;
            v.tz = s.z + 3.2;
            onRevenue?.(price, 'retail');
          }
        } else if (benches.length > 0 && Math.random() < 0.14) {
          const b = benches[Math.floor(Math.random() * benches.length)];
          v.state = 'sitting';
          v.sitTimer = 4.5;
          v.tx = b.x + v.groupOffsetX * 0.4;
          v.tz = b.z + 0.5;
        } else if (rides.length > 0 && Math.random() < 0.72) {
          const grp = this.groups.get(v.groupId);
          let chosen = grp?.sharedTargetId ? rides.find((r) => r.id === grp.sharedTargetId) : null;
          if (!chosen) {
            chosen = rides[Math.floor(Math.random() * rides.length)];
            if (grp) grp.sharedTargetId = chosen.id;
          }
          v.targetEntityId = chosen.id;
          v.state = 'queuing';
          if (!chosen.queue) chosen.queue = [];
          if (!chosen.queue.includes(v.id)) chosen.queue.push(v.id);
          const qi = chosen.queue.indexOf(v.id);
          v.tx = chosen.x - 1.5 + Math.floor(qi / 4) * 1.1;
          v.tz = chosen.z + 5 + (qi % 4) * 1.1;
        } else {
          const wp = this.pickPathWaypoint(v, paths);
          v.tx = wp.x;
          v.tz = wp.z;
          if (Math.random() < 0.2) {
            v.state = 'talking';
            v.talkTimer = 2.5;
          }
        }
      }
    }
  }
}
