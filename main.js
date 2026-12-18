import { ParkWorld } from './systems/parkWorld.js';
import { AssetLoader } from './systems/assetLoader.js';
import { PhysicsWorld } from './systems/physics.js';
import { RideSystem } from './systems/rideSystem.js';
import { VisitorAI } from './systems/visitorAI.js';
import { HumanCharacterSystem } from './systems/humanCharacterSystem.js';
import { EconomySystem } from './systems/economy.js';
import { SpatialAudio } from './systems/audio.js';
import { NetworkClient } from './multiplayer/networkClient.js';
import { PlayerController } from './player/playerController.js';
import { ControlsEditor } from './ui/controlsEditor.js';
import { mountHUD } from './ui/hud.js';
import { CATALOG_MAP, EXPAND_TIERS } from './config/catalog.js';
import { isRideCategory, FOOD_CATEGORIES, SHOP_CATEGORIES_SET } from './config/assetRegistry.js';

function getOrCreatePlayerId() {
  const key = 'tpt3d_player_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

const playerId = getOrCreatePlayerId();
const world = new ParkWorld(document.getElementById('canvas-root'));
const assets = new AssetLoader();
const physics = new PhysicsWorld();
const rides = new RideSystem();
const humanChars = new HumanCharacterSystem(world.visitorsGroup);
const visitors = new VisitorAI(world, assets, humanChars);
const economy = new EconomySystem();
const audio = new SpatialAudio(world.camera);
const player = new PlayerController(world, physics, assets);
const controlsEditor = new ControlsEditor();

const remotePlayers = new Map();
const entities = [];
let transactions = [];
let currentRating = { score: 1.0, stars: 1, satisfaction: 24, cleanliness: 62, reputation: 200, targetVisitors: 4, reasons: [] };
let expandTier = 0;
let parkOpen = true;
let isOwner = true;
let creativeMode = true;
let vipPrice = 45;
let walletBalance = economy.money;
let lastPlayerName = 'Owner';
let lastGender = 'male';
let timeOfDay = 9.5;
let started = false;

async function spawnRemotePlayer(p) {
  if (remotePlayers.has(p.id)) return;
  const avatarId = p.appearance?.avatarId || p.avatarId || 'male';
  const loaded = await assets.loadCharacterVariant('man', {
    characterId: avatarId,
    gender: String(avatarId).includes('female') ? 'female' : 'male'
  });
  loaded.scene.position.set(p.x, p.y, p.z);
  world.playersGroup.add(loaded.scene);
  remotePlayers.set(p.id, { ...p, ...loaded });
  updateUI();
}

function removeRemotePlayer(id) {
  const rp = remotePlayers.get(id);
  if (!rp) return;
  world.playersGroup.remove(rp.scene);
  assets.disposeObject(rp.scene);
  remotePlayers.delete(id);
  updateUI();
}

function clearParkScene() {
  for (const ent of entities) {
    physics.removeEntity(ent.id);
    if (ent.mesh) {
      world.entitiesGroup.remove(ent.mesh);
      assets.disposeObject(ent.mesh);
    }
  }
  entities.length = 0;
  for (const id of Array.from(remotePlayers.keys())) removeRemotePlayer(id);
  for (const v of visitors.visitors) {
    world.visitorsGroup.remove(v.scene);
    assets.disposeObject(v.scene);
  }
  visitors.visitors.length = 0;
  visitors.groups.clear();
  humanChars.removeAll();
}

async function renderPlacedEntity(e) {
  const def = CATALOG_MAP[e.defId];
  if (!def) return;
  const pos = world.tileToWorld(e.gx, e.gz, def.size[0], def.size[1]);
  const loaded = def.glb
    ? (await assets.loadModel(def.glb) || assets.createMissingSlotMarker(def.glb, def.size[0] * 3.5, 4, def.size[1] * 3.5))
    : assets.createMissingSlotMarker(def.name, 3.8, 0.15, 3.8, 0x94a3b8);
  loaded.scene.position.set(pos.x, 0, pos.z);
  loaded.scene.rotation.y = e.rot * (Math.PI / 2);
  world.entitiesGroup.add(loaded.scene);
  const ent = { ...e, x: pos.x, z: pos.z, mesh: loaded.scene };
  rides.initEntityRideState(ent);
  entities.push(ent);
  physics.addEntityBox(ent.id, pos.x, pos.z, def.size[0] * 1.8, 2, def.size[1] * 1.8);
}

function removePlacedEntityLocal(entityId) {
  const idx = entities.findIndex((e) => e.id === entityId);
  if (idx === -1) return;
  const [ent] = entities.splice(idx, 1);
  physics.removeEntity(ent.id);
  if (ent.mesh) {
    world.entitiesGroup.remove(ent.mesh);
    assets.disposeObject(ent.mesh);
  }
}

function appendChatMessage(name, text) {
  const log = document.getElementById('chat-log');
  if (!log) return;
  const row = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = `${name}: `;
  b.style.color = '#fbbf24';
  row.appendChild(b);
  row.appendChild(document.createTextNode(text));
  log.appendChild(row);
  log.scrollTop = log.scrollHeight;
}

function renderEconomyPanel() {
  const rSum = document.getElementById('rating-summary');
  if (rSum) {
    const reasonsHtml = (currentRating.reasons || []).map((r) => `<div>${r}</div>`).join('') || '<div>Build attractions and decor to earn stars.</div>';
    rSum.innerHTML = `
      <div><b>Rating:</b> ★ ${currentRating.score} (${currentRating.stars}/5) &nbsp;|&nbsp; <b>Satisfaction:</b> ${currentRating.satisfaction}% &nbsp;|&nbsp; <b>Cleanliness:</b> ${currentRating.cleanliness}% &nbsp;|&nbsp; <b>Reputation:</b> ${currentRating.reputation}</div>
      <div><b>AI Target Population:</b> ${currentRating.targetVisitors} &nbsp;|&nbsp; <b>Current AI Guests:</b> ${visitors.visitors.length} &nbsp;|&nbsp; <b>Real Players Online:</b> ${remotePlayers.size + 1}</div>
      <div style="margin-top:4px;color:#cbd5e1;">${reasonsHtml}</div>
    `;
  }
  const entInp = document.getElementById('inp-entrance-fee');
  const vipInp = document.getElementById('inp-vip-fee');
  if (entInp) entInp.value = economy.entranceFee;
  if (vipInp) vipInp.value = vipPrice;
  document.getElementById('btn-save-fees').classList.toggle('hidden', !isOwner);
  document.getElementById('btn-buy-vip').classList.toggle('hidden', isOwner);
  document.getElementById('btn-buy-vip').textContent = `Buy VIP Pass ($${vipPrice})`;

  const listEl = document.getElementById('entity-econ-list');
  if (listEl) {
    const items = entities.filter((e) => {
      const d = CATALOG_MAP[e.defId];
      return d && (isRideCategory(d.category) || FOOD_CATEGORIES.has(d.category) || SHOP_CATEGORIES_SET.has(d.category));
    });
    if (!items.length) {
      listEl.innerHTML = '<div style="color:#94a3b8;">No rides or shops placed yet.</div>';
    } else {
      listEl.innerHTML = items.map((e) => {
        const d = CATALOG_MAP[e.defId];
        const sType = isRideCategory(d.category) ? 'ride' : (FOOD_CATEGORIES.has(d.category) ? 'food' : 'shop');
        if (isOwner) {
          const isOpen = e.open !== false;
          const badge = isOpen ? '<b style="color:#34d399;">OPEN</b>' : '<b style="color:#fb7185;">CLOSED</b>';
          return `<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:5px 8px;border-radius:6px;gap:6px;">
            <span>${d.name} <b>Lv.${e.level || 1}</b> ${badge} (rev: $${e.revenue || 0})</span>
            <span style="display:flex;gap:4px;align-items:center;">$<input data-price-inp="${e.id}" type="number" min="0" max="200" value="${e.price ?? d.defaultPrice}" style="width:48px;background:#0f172a;color:#fff;border:1px solid #334155;border-radius:5px;padding:2px 4px;" />
            <button data-save-price="${e.id}" class="btn btn-amber" style="padding:2px 7px;font-size:11px;">Set</button>
            <button data-upgrade-entity="${e.id}" class="btn btn-amber" style="padding:2px 7px;font-size:11px;" ${(e.level || 1) >= 5 ? 'disabled' : ''}>Up</button>
            <button data-toggle-entity="${e.id}" class="btn ${isOpen ? 'btn-ghost' : 'btn-emerald'}" style="padding:2px 7px;font-size:11px;">${isOpen ? 'Close Shop' : 'Reopen'}</button></span>
          </div>`;
        }
        return `<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,0.05);padding:5px 8px;border-radius:6px;">
          <span>${d.name} — <b>${(e.price ?? 0) === 0 ? 'FREE' : `$${e.price}`}</b></span>
          <button data-pay-entity="${e.id}" data-pay-type="${sType}" class="btn btn-emerald" style="padding:3px 10px;font-size:11px;">${(e.price ?? 0) === 0 ? 'Enjoy Free' : `Pay $${e.price}`}</button>
        </div>`;
      }).join('');
      listEl.querySelectorAll('[data-upgrade-entity]').forEach((btn) => {
        btn.onclick = async () => {
          const res = await net.upgradeEntity(btn.dataset.upgradeEntity);
          if (!res?.ok) alert(res?.error || 'Could not upgrade');
          else audio.chime(1040, 0.2);
        };
      });
      listEl.querySelectorAll('[data-toggle-entity]').forEach((btn) => {
        btn.onclick = async () => {
          const res = await net.toggleEntityOpen(btn.dataset.toggleEntity);
          if (!res?.ok) alert(res?.error || 'Could not toggle shop');
        };
      });
      listEl.querySelectorAll('[data-save-price]').forEach((btn) => {
        btn.onclick = async () => {
          const eid = btn.dataset.savePrice;
          const val = Number(listEl.querySelector(`[data-price-inp="${eid}"]`).value);
          const res = await net.setPrice(eid, val);
          if (!res?.ok) alert(res?.error || 'Could not update price');
        };
      });
      listEl.querySelectorAll('[data-pay-entity]').forEach((btn) => {
        btn.onclick = async () => {
          const res = await net.purchaseService({ serviceType: btn.dataset.payType, entityId: btn.dataset.payEntity });
          if (!res?.ok) alert(res?.error || 'Payment failed');
          else { audio.chime(780, 0.14); alert(`Paid $${res.tx.amount} for ${res.tx.serviceName}! Wallet: $${res.buyerBalance}`); }
        };
      });
    }
  }

  const txEl = document.getElementById('tx-history');
  if (txEl) {
    if (!transactions.length) {
      txEl.innerHTML = '<div style="color:#94a3b8;">No transactions yet.</div>';
    } else {
      txEl.innerHTML = transactions.slice(0, 25).map((t) =>
        `<div style="padding:4px 6px;background:rgba(255,255,255,0.04);border-radius:5px;">
          <b>${t.payerName}</b> → <b>${t.receiverName}</b>: <span style="color:#34d399;">$${t.amount}</span> (${t.serviceName})
        </div>`
      ).join('');
    }
  }
}

const net = new NetworkClient({
  onPlayerJoined: (p) => spawnRemotePlayer(p),
  onPlayerMoved: (p) => {
    const rp = remotePlayers.get(p.id);
    if (rp) {
      rp.scene.position.set(p.x, p.y, p.z);
      rp.scene.rotation.y = p.yaw;
    }
  },
  onPlayerLeft: ({ id }) => removeRemotePlayer(id),
  onEmote: ({ id, emote }) => {
    if (id === net.selfId) player.playAnim(emote);
    else {
      const rp = remotePlayers.get(id);
      if (rp?.actions?.[emote]) rp.actions[emote].reset().play();
    }
  },
  onChat: ({ name, text }) => appendChatMessage(name, text),
  onEntityPlaced: ({ entity, money, rating }) => {
    economy.money = money;
    if (rating) { currentRating = rating; visitors.setTargetPopulation(rating.targetVisitors); }
    renderPlacedEntity(entity);
    updateUI();
  },
  onEntityUpdated: ({ entity, rating }) => {
    const local = entities.find((e) => e.id === entity.id);
    if (local) {
      Object.assign(local, entity);
      if (local.mesh) {
        const d = CATALOG_MAP[local.defId];
        if (d) {
          const pos = world.tileToWorld(entity.gx, entity.gz, d.size[0], d.size[1]);
          local.mesh.position.set(pos.x, 0, pos.z);
          local.mesh.rotation.y = entity.rot * (Math.PI / 2);
          local.x = pos.x; local.z = pos.z;
        }
        const isClosed = entity.open === false;
        local.mesh.traverse((child) => {
          if (child.isMesh && child.material && 'opacity' in child.material) {
            child.material.transparent = isClosed;
            child.material.opacity = isClosed ? 0.52 : 1.0;
            child.material.needsUpdate = true;
          }
        });
      }
    }
    if (rating) { currentRating = rating; visitors.setTargetPopulation(rating.targetVisitors); }
    updateUI();
    renderEconomyPanel();
  },
  onEntityRemoved: ({ entityId, money, rating }) => {
    economy.money = money;
    if (rating) { currentRating = rating; visitors.setTargetPopulation(rating.targetVisitors); }
    removePlacedEntityLocal(entityId);
    updateUI();
  },
  onOpenChanged: ({ parkOpen: open }) => { parkOpen = open; updateUI(); },
  onAccessChanged: ({ access }) => {
    const sel = document.getElementById('sel-access');
    if (sel) sel.value = access;
  },
  onCreativeChanged: ({ creativeMode: mode }) => { creativeMode = mode; updateUI(); },
  onFeesChanged: ({ entranceFee, vipPrice: vp, rating }) => {
    economy.entranceFee = entranceFee;
    vipPrice = vp;
    if (rating) { currentRating = rating; visitors.setTargetPopulation(rating.targetVisitors); }
    renderEconomyPanel();
    updateUI();
  },
  onExpanded: ({ expandTier: tier, money, rating }) => {
    expandTier = tier;
    economy.money = money;
    if (rating) { currentRating = rating; visitors.setTargetPopulation(rating.targetVisitors); }
    world.rebuildBorder(expandTier);
    updateUI();
  },
  onMoneySync: ({ money }) => { economy.money = money; updateUI(); },
  onWalletSync: ({ balance }) => { walletBalance = balance; updateUI(); },
  onRatingSync: ({ rating }) => {
    if (rating) {
      currentRating = rating;
      visitors.setTargetPopulation(rating.targetVisitors);
      if (visitors.visitors.length > rating.targetVisitors) visitors.requestExcessDeparture();
      updateUI();
      if (!document.getElementById('economy-panel').classList.contains('hidden')) renderEconomyPanel();
    }
  },
  onTransaction: ({ tx, parkMoney }) => {
    if (tx) transactions.unshift(tx);
    if (parkMoney !== undefined) economy.money = parkMoney;
    if (tx?.entityId) {
      const local = entities.find((e) => e.id === tx.entityId);
      if (local && tx.amount > 0) local.revenue = (local.revenue || 0) + tx.amount;
    }
    updateUI();
    renderEconomyPanel();
  }
});

function updateUI() {
  document.getElementById('ui-wallet').textContent = Math.floor(walletBalance).toLocaleString();
  document.getElementById('ui-rating').textContent = `★ ${currentRating.score}`;
  document.getElementById('ui-room').textContent = net.roomCode || 'Offline';
  document.getElementById('ui-role').textContent = isOwner ? '(Owner)' : '(Visitor)';
  document.getElementById('ui-visitors').textContent = `AI: ${visitors.visitors.length}/${currentRating.targetVisitors} | Online: ${remotePlayers.size + 1}`;
  document.getElementById('btn-toggle-open').textContent = parkOpen ? 'CLOSE PARK' : 'OPEN PARK';
  document.getElementById('btn-creative').textContent = creativeMode ? 'Build: FREE' : 'Build: PAID';
  const nextLand = EXPAND_TIERS[expandTier + 1];
  const expBtn = document.getElementById('btn-expand');
  if (expBtn) expBtn.textContent = nextLand ? `Expand ${nextLand.size}×${nextLand.size} ($${nextLand.cost.toLocaleString()})` : 'Max Land';
  document.getElementById('btn-return-own').classList.toggle('hidden', isOwner);
  const miss = assets.missingAssets.size;
  document.getElementById('ui-missing').textContent = miss ? `${miss} GLB missing` : '';
  ['sel-access', 'btn-creative', 'btn-invite', 'btn-toggle-open', 'btn-expand', 'btn-remove', 'btn-shop', 'pad-shop'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = !isOwner;
  });
}

function handleAIRevenue(amt, bucket = 'rides') {
  if (!isOwner) return;
  economy.addIncome(bucket, amt);
  net.reportRevenue(amt);
  updateUI();
}

async function enterRoom(res, gender = 'male') {
  if (!res?.ok) {
    document.getElementById('lobby-err').textContent = res?.error || 'Could not connect to server.';
    return;
  }
  await physics.init();
  clearParkScene();
  economy.money = res.state.money;
  economy.entranceFee = res.state.entranceFee ?? 12;
  vipPrice = res.state.vipPrice ?? 45;
  walletBalance = res.walletBalance ?? res.state.money;
  expandTier = res.state.expandTier;
  parkOpen = res.state.parkOpen;
  isOwner = Boolean(res.isOwner);
  creativeMode = Boolean(res.state.creativeMode);
  transactions = Array.isArray(res.state.transactions) ? [...res.state.transactions] : [];
  if (res.state.rating) {
    currentRating = res.state.rating;
    visitors.setTargetPopulation(currentRating.targetVisitors);
  }
  const accessSel = document.getElementById('sel-access');
  if (accessSel && res.state.access) accessSel.value = res.state.access;
  world.rebuildBorder(expandTier);
  await world.applyOptionalPBRTextures(assets);
  await player.spawn(gender);
  for (const e of res.state.entities) await renderPlacedEntity(e);
  for (const p of res.state.players) if (p.id !== res.selfId) await spawnRemotePlayer(p);
  document.getElementById('lobby').classList.add('hidden');
  document.getElementById('topbar').classList.remove('hidden');
  document.getElementById('joystick').classList.remove('hidden');
  document.getElementById('action-pad').classList.remove('hidden');
  controlsEditor.apply();
  started = true;
  if (parkOpen) {
    visitors.spawnGroup('couple', world.getBounds(expandTier).maxZ + 2, handleAIRevenue, economy.entranceFee);
  }
  updateUI();
  renderEconomyPanel();
}

mountHUD(document.getElementById('ui-root'), {
  onOpenOwn: async (name, gender) => {
    lastPlayerName = name; lastGender = gender;
    audio.unlock(); net.connect();
    enterRoom(await net.openOwnPark({ playerId, name, appearance: { avatarId: gender } }), gender);
  },
  onVisit: async (code, name, gender, inviteCode) => {
    lastPlayerName = name; lastGender = gender;
    audio.unlock(); net.connect();
    enterRoom(await net.visitPark({ code, playerId, name, appearance: { avatarId: gender }, inviteCode }), gender);
  },
  onReturnOwn: async () => {
    const res = await net.openOwnPark({ playerId, name: lastPlayerName, appearance: { avatarId: lastGender } });
    enterRoom(res, lastGender);
  },
  onBrowsePublic: async () => { net.connect(); return net.fetchPublicParks(); },
  onSetAccess: (access) => net.setAccess(access),
  onToggleCreative: async () => {
    const res = await net.setCreative(!creativeMode);
    if (!res?.ok) alert(res?.error || 'Owner only');
  },
  onCreateInvite: async () => {
    const res = await net.createInvite();
    if (!res?.ok) alert(res?.error || 'Owner only');
    else prompt('Share this Park + Invite code with your friend:', `${res.parkCode}  |  Invite: ${res.inviteCode}`);
  },
  onRefreshEconomy: () => renderEconomyPanel(),
  onSaveFees: async (entFee, vp) => {
    const res = await net.setFees({ entranceFee: entFee, vipPrice: vp });
    if (!res?.ok) alert(res?.error || 'Owner only');
  },
  onBuyService: async (serviceType, entityId) => {
    const res = await net.purchaseService({ serviceType, entityId });
    if (!res?.ok) alert(res?.error || 'Payment failed');
    else { audio.chime(780, 0.14); alert(`Paid $${res.tx.amount} for ${res.tx.serviceName}! Wallet: $${res.buyerBalance}`); }
  },
  onToggleOpen: () => net.toggleOpen(),
  onExpand: async () => {
    const res = await net.expandLand();
    if (!res?.ok) alert(res?.error || 'Could not expand park');
    else audio.chime(980, 0.22);
  },
  onRemoveLast: async () => {
    if (!entities.length) return;
    const res = await net.removeEntity(entities[entities.length - 1].id);
    if (!res?.ok) alert(res?.error || 'Could not remove item');
  },
  onSendChat: (text) => net.sendChat(text),
  onEmote: (em) => net.sendEmote(em),
  onJump: () => player.jump(),
  onToggleRun: () => { player.runToggle = !player.runToggle; },
  onBuy: async (defId) => {
    const gx = Math.round(player.x / 4 + 12);
    const gz = Math.round((player.z - 8) / 4 + 12);
    const res = await net.placeEntity({ defId, gx, gz, rot: 0 });
    if (!res?.ok) alert(res?.error || 'Cannot place here');
    else audio.chime(620, 0.12);
  }
});

window.addEventListener('keydown', (e) => {
  player.keys[e.code] = true;
  if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') player.jump();
});
window.addEventListener('keyup', (e) => { player.keys[e.code] = false; });

let last = performance.now();
let netTick = 0;
let visitTick = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (started) {
    physics.step();
    player.update(dt, world.getBounds(expandTier));
    rides.update(entities, visitors.visitors, dt, handleAIRevenue);
    visitors.update(dt, entities, handleAIRevenue);
    humanChars.update(dt, world.camera?.position);
    timeOfDay = (timeOfDay + dt * 0.08) % 24;
    world.updateDayNight(timeOfDay, dt);

    netTick += dt;
    if (netTick >= 0.08) {
      netTick = 0;
      net.sendTransform({ x: player.x, y: player.y, z: player.z, yaw: player.facingYaw, anim: player.anim });
    }
    visitTick += dt;
    if (parkOpen && visitTick >= 7) {
      visitTick = 0;
      if (visitors.visitors.length < currentRating.targetVisitors) {
        visitors.spawnGroup(
          Math.random() > 0.45 ? 'family' : (Math.random() > 0.5 ? 'couple' : 'friends'),
          world.getBounds(expandTier).maxZ + 2,
          handleAIRevenue,
          economy.entranceFee
        );
      } else if (visitors.visitors.length > currentRating.targetVisitors) {
        visitors.requestExcessDeparture();
      }
      updateUI();
    }
  }
  world.render();
}

function attachTouchControls() {
  const joyEl = document.getElementById('joystick');
  const knobEl = document.getElementById('joystick-knob');
  if (joyEl && knobEl) {
    let activeId = null;
    let rect = null;
    const resetJoy = () => {
      activeId = null;
      player.joy.x = 0;
      player.joy.y = 0;
      knobEl.style.transform = 'translate3d(0px, 0px, 0)';
    };
    const updateJoy = (clientX, clientY) => {
      if (!rect) rect = joyEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(18, rect.width * 0.36);
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const nx = dist > 0 ? dx / dist : 0;
      const ny = dist > 0 ? dy / dist : 0;
      player.joy.x = (nx * clamped) / maxR;
      player.joy.y = (ny * clamped) / maxR;
      knobEl.style.transform = `translate3d(${nx * clamped}px, ${ny * clamped}px, 0)`;
    };
    joyEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      activeId = e.pointerId;
      rect = joyEl.getBoundingClientRect();
      joyEl.setPointerCapture?.(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    joyEl.addEventListener('pointermove', (e) => {
      if (e.pointerId === activeId) {
        e.preventDefault();
        updateJoy(e.clientX, e.clientY);
      }
    });
    joyEl.addEventListener('pointerup', (e) => { if (e.pointerId === activeId) resetJoy(); });
    joyEl.addEventListener('pointercancel', resetJoy);
  }

  // Canvas drag-to-look (camera rotation on touch tablet or mouse)
  const dom = world.renderer.domElement;
  let camPid = null;
  let lastX = 0;
  let lastY = 0;
  dom.addEventListener('pointerdown', (e) => {
    if (!started) return;
    camPid = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  dom.addEventListener('pointermove', (e) => {
    if (e.pointerId !== camPid) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    player.camYaw -= dx * 0.0065;
    player.camPitch = Math.max(-0.35, Math.min(0.65, player.camPitch + dy * 0.0045));
  });
  dom.addEventListener('pointerup', (e) => { if (e.pointerId === camPid) camPid = null; });
  dom.addEventListener('pointercancel', () => { camPid = null; });
}
attachTouchControls();

world.rebuildBorder(0);
requestAnimationFrame(loop);
