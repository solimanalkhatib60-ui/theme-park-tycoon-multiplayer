import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const uuidv4 = () => crypto.randomUUID();
import { computeParkRating } from '../systems/ratingSystem.js';

const DATA_ROOT = path.resolve(process.cwd(), 'data');
const PARKS_DIR = path.join(DATA_ROOT, 'parks');
const WALLETS_DIR = path.join(DATA_ROOT, 'wallets');
fs.mkdirSync(PARKS_DIR, { recursive: true });
fs.mkdirSync(WALLETS_DIR, { recursive: true });

const STARTING_MONEY = 5000;
const EXPAND_COSTS = [0, 2500, 6000, 11000, 17500];
const CATALOG_META = {
  drop_tower: { name: 'Drop Tower', cost: 4200, defaultPrice: 14 },
  pirate_ship: { name: 'Pirate Ship', cost: 3600, defaultPrice: 12 },
  roller_coaster: { name: 'Roller Coaster', cost: 7500, defaultPrice: 20 },
  hyper_coaster: { name: 'Hyper Coaster', cost: 14500, defaultPrice: 28 },
  giant_pendulum: { name: 'Giant Pendulum', cost: 8800, defaultPrice: 22 },
  sling_shot: { name: 'Slingshot Launch', cost: 6400, defaultPrice: 24 },
  carousel: { name: 'Grand Carousel', cost: 1400, defaultPrice: 6 },
  bumper_cars: { name: 'Bumper Cars', cost: 1850, defaultPrice: 8 },
  spinning_teacups: { name: 'Spinning Teacups', cost: 1600, defaultPrice: 7 },
  swing_ride: { name: 'Wave Swinger', cost: 2200, defaultPrice: 9 },
  ferris_wheel: { name: 'Ferris Wheel', cost: 3400, defaultPrice: 11 },
  scenic_train: { name: 'Park Train Station', cost: 2900, defaultPrice: 6 },
  mini_planes: { name: 'Mini Airplanes', cost: 900, defaultPrice: 4 },
  kiddie_coaster: { name: 'Junior Coaster', cost: 1650, defaultPrice: 6 },
  playground: { name: 'Kids Playground', cost: 750, defaultPrice: 2 },
  frog_hopper: { name: 'Frog Hopper', cost: 1100, defaultPrice: 4 },
  water_slides: { name: 'Spiral Water Slides', cost: 3900, defaultPrice: 12 },
  log_flume: { name: 'Log Flume', cost: 4800, defaultPrice: 14 },
  lazy_river: { name: 'Lazy River', cost: 3100, defaultPrice: 8 },
  splash_pads: { name: 'Splash Fountain Zone', cost: 1300, defaultPrice: 3 },
  restaurant: { name: 'Bistro Restaurant', cost: 1800, defaultPrice: 16 },
  pizza_place: { name: 'Pizza Restaurant', cost: 1450, defaultPrice: 13 },
  burger_rest: { name: 'Burger Diner', cost: 1250, defaultPrice: 11 },
  food_court: { name: 'Grand Food Court', cost: 3200, defaultPrice: 15 },
  coffee_shop: { name: 'Coffee Shop', cost: 950, defaultPrice: 7 },
  outdoor_cafe: { name: 'Outdoor Garden Cafe', cost: 1350, defaultPrice: 10 },
  ice_cream: { name: 'Ice Cream Shop', cost: 720, defaultPrice: 6 },
  juice_shop: { name: 'Juice Bar', cost: 680, defaultPrice: 6 },
  snack_stand: { name: 'Popcorn & Snack Stand', cost: 480, defaultPrice: 5 },
  dessert_shop: { name: 'Dessert Bakery', cost: 880, defaultPrice: 8 },
  gift_shop: { name: 'Gift Shop', cost: 1100, defaultPrice: 14 },
  toy_shop: { name: 'Toy Store', cost: 1200, defaultPrice: 18 },
  clothing_store: { name: 'Apparel Boutique', cost: 1400, defaultPrice: 22 },
  souvenir_shop: { name: 'Souvenir Kiosk', cost: 750, defaultPrice: 10 },
  candy_shop: { name: 'Candy Emporium', cost: 920, defaultPrice: 9 },
  photo_shop: { name: 'Photography Studio', cost: 980, defaultPrice: 12 },
  toilets: { name: 'Restroom Pavilion', cost: 520, defaultPrice: 0 },
  first_aid: { name: 'First-Aid Center', cost: 850, defaultPrice: 0 },
  ticket_booth: { name: 'Ticket Office', cost: 450, defaultPrice: 0 },
  info_desk: { name: 'Information Center', cost: 600, defaultPrice: 0 },
  parking: { name: 'Parking Area', cost: 900, defaultPrice: 0 },
  picnic_area: { name: 'Picnic Area', cost: 420, defaultPrice: 0 },
  staff_room: { name: 'Employee Lounge', cost: 780, defaultPrice: 0 },
  workshop: { name: 'Maintenance Workshop', cost: 1150, defaultPrice: 0 },
  path: { name: 'Cobblestone Path', cost: 25, defaultPrice: 0 },
  road: { name: 'Park Asphalt Road', cost: 35, defaultPrice: 0 },
  bench: { name: 'Wooden Bench', cost: 80, defaultPrice: 0 },
  lamp: { name: 'Victorian Streetlight', cost: 110, defaultPrice: 0 },
  tree: { name: 'Oak Tree', cost: 120, defaultPrice: 0 },
  palm_tree: { name: 'Palm Tree', cost: 140, defaultPrice: 0 },
  flowers: { name: 'Flower Garden Bed', cost: 65, defaultPrice: 0 },
  fountain: { name: 'Plaza Fountain', cost: 820, defaultPrice: 0 },
  garden_arch: { name: 'Floral Garden Arch', cost: 340, defaultPrice: 0 }
};

function makeCode(prefix = 'PARK-') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = prefix;
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function safeId(id) {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || uuidv4();
}

export class RoomManager {
  constructor() {
    this.parksByCode = new Map();
    this.ownerToCode = new Map();
    this.wallets = new Map();       // playerId -> { playerId, balance, name }
    this.socketInfo = new Map();    // socketId -> { playerId, parkCode, name }
    this.processedTxIds = new Set();
  }

  // --- Independent persistent player wallets ---
  getOrCreateWallet(playerId, name = 'Player') {
    const pid = safeId(playerId);
    let w = this.wallets.get(pid);
    if (!w) {
      const file = path.join(WALLETS_DIR, `${pid}.json`);
      if (fs.existsSync(file)) {
        try {
          w = JSON.parse(fs.readFileSync(file, 'utf-8'));
        } catch {
          w = null;
        }
      }
      if (!w) {
        w = { playerId: pid, balance: STARTING_MONEY, name: String(name || 'Player').slice(0, 20) };
      }
      this.wallets.set(pid, w);
      this.saveWalletToDisk(w);
    } else if (name && name !== 'Player') {
      w.name = String(name).slice(0, 20);
    }
    return w;
  }

  saveWalletToDisk(wallet) {
    try {
      const file = path.join(WALLETS_DIR, `${safeId(wallet.playerId)}.json`);
      fs.writeFileSync(file, JSON.stringify(wallet, null, 2), 'utf-8');
    } catch (err) {
      console.error('[RoomManager] Wallet save error:', err.message);
    }
  }

  saveParkToDisk(park) {
    try {
      const file = path.join(PARKS_DIR, `${safeId(park.ownerId)}.json`);
      fs.writeFileSync(file, JSON.stringify({
        code: park.code,
        ownerId: park.ownerId,
        ownerName: park.ownerName,
        access: park.access,
        creativeMode: park.creativeMode,
        parkOpen: park.parkOpen,
        money: park.money,
        expandTier: park.expandTier,
        entranceFee: park.entranceFee,
        vipPrice: park.vipPrice,
        day: park.day,
        entities: park.entities,
        ownerAppearance: park.ownerAppearance,
        approvedFriends: Array.from(park.approvedFriends),
        invitedIds: Array.from(park.invitedIds),
        inviteCodes: Array.from(park.inviteCodes),
        transactions: park.transactions.slice(0, 100),
        aiVisitors: park.aiVisitors,
        totalVisitorVisits: park.totalVisitorVisits
      }, null, 2), 'utf-8');
    } catch (err) {
      console.error('[RoomManager] Park save error:', err.message);
    }
  }

  loadParkFromDisk(playerId) {
    const file = path.join(PARKS_DIR, `${safeId(playerId)}.json`);
    if (!fs.existsSync(file)) return null;
    try {
      return JSON.parse(fs.readFileSync(file, 'utf-8'));
    } catch {
      return null;
    }
  }

  refreshRating(park) {
    park.rating = computeParkRating(park);
    return park.rating;
  }

  // Gradual AI population adjustment toward rating target (never jumps suddenly)
  tickAIPopulation(park) {
    const rating = this.refreshRating(park);
    if (!park.parkOpen) {
      park.aiVisitors = Math.max(0, park.aiVisitors - 1);
      return { aiVisitors: park.aiVisitors, rating };
    }
    if (park.aiVisitors < rating.targetVisitors) {
      const step = Math.min(2, rating.targetVisitors - park.aiVisitors);
      park.aiVisitors += step;
      park.totalVisitorVisits += step;
    } else if (park.aiVisitors > rating.targetVisitors) {
      park.aiVisitors = Math.max(rating.targetVisitors, park.aiVisitors - 1);
    }
    return { aiVisitors: park.aiVisitors, rating };
  }

  getOrCreateOwnPark(socketId, playerId, name = 'Owner', appearance = {}) {
    const pid = safeId(playerId);
    const wallet = this.getOrCreateWallet(pid, name);
    let code = this.ownerToCode.get(pid);
    let park = code ? this.parksByCode.get(code) : null;

    if (!park) {
      const saved = this.loadParkFromDisk(pid);
      code = saved?.code || makeCode('PARK-');
      while (this.parksByCode.has(code)) code = makeCode('PARK-');
      park = {
        code,
        ownerId: pid,
        ownerName: String(name || saved?.ownerName || 'Owner').slice(0, 20),
        access: saved?.access || 'private', // private | friends | public
        creativeMode: saved?.creativeMode ?? true, // Owner builds freely by default
        parkOpen: saved?.parkOpen ?? true,
        money: saved?.money ?? wallet.balance,
        expandTier: saved?.expandTier ?? 0,
        entranceFee: saved?.entranceFee ?? 12,
        vipPrice: saved?.vipPrice ?? 45,
        day: saved?.day ?? 1,
        entities: saved?.entities || [],
        ownerAppearance: saved?.ownerAppearance || { avatarId: 'male', shirtColor: '#0ea5e9', hairStyle: 'short', ...appearance },
        approvedFriends: new Set(saved?.approvedFriends || []),
        invitedIds: new Set(saved?.invitedIds || []),
        inviteCodes: new Set(saved?.inviteCodes || []),
        transactions: Array.isArray(saved?.transactions) ? saved.transactions : [],
        aiVisitors: saved?.aiVisitors ?? 3,
        totalVisitorVisits: saved?.totalVisitorVisits ?? 3,
        visitorsOnline: new Map()
      };
      // Register historical transaction IDs to keep replay protection across restarts
      for (const tx of park.transactions) {
        if (tx.txId) this.processedTxIds.add(tx.txId);
      }
      this.refreshRating(park);
      this.parksByCode.set(code, park);
      this.ownerToCode.set(pid, code);
      this.saveParkToDisk(park);
    }
    return this.enterPark(socketId, pid, name, park.code, park.ownerAppearance, null);
  }

  createInvite(socketId, targetPlayerId = null) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Only the park owner can create invites.' };
    const park = this.getParkBySocket(socketId);
    const inviteCode = makeCode('INV-');
    park.inviteCodes.add(inviteCode);
    if (targetPlayerId) park.invitedIds.add(safeId(targetPlayerId));
    this.saveParkToDisk(park);
    return { park, inviteCode, targetPlayerId: targetPlayerId ? safeId(targetPlayerId) : null };
  }

  addFriend(socketId, friendPlayerId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const fid = safeId(friendPlayerId);
    park.approvedFriends.add(fid);
    this.saveParkToDisk(park);
    return { park, approvedFriends: Array.from(park.approvedFriends) };
  }

  removeFriend(socketId, friendPlayerId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const fid = safeId(friendPlayerId);
    park.approvedFriends.delete(fid);
    this.saveParkToDisk(park);
    return { park, approvedFriends: Array.from(park.approvedFriends) };
  }

  enterPark(socketId, playerId, name, parkCode, appearance = {}, inviteCode = null) {
    const pid = safeId(playerId);
    const cleanCode = String(parkCode || '').trim().toUpperCase();
    const park = this.parksByCode.get(cleanCode);
    if (!park) return { error: `Park "${cleanCode}" not found.` };

    const isOwner = park.ownerId === pid;
    if (!isOwner) {
      const cleanInv = inviteCode ? String(inviteCode).trim().toUpperCase() : null;
      const hasInvite = park.invitedIds.has(pid) || (cleanInv && park.inviteCodes.has(cleanInv));
      if (park.access === 'private' && !hasInvite) {
        return { error: 'This park is Private. An invitation is required.' };
      }
      if (park.access === 'friends' && !park.approvedFriends.has(pid) && !hasInvite) {
        return { error: 'This park is Friends Only. Ask the owner to approve you or send an invite.' };
      }
    }

    const prev = this.socketInfo.get(socketId);
    if (prev && prev.parkCode !== cleanCode) {
      this.handleDisconnect(socketId);
    }

    const wallet = this.getOrCreateWallet(pid, name);
    const player = {
      id: socketId,
      playerId: pid,
      name: String(name || wallet.name || 'Visitor').slice(0, 20),
      isOwner,
      walletBalance: wallet.balance,
      appearance: { avatarId: 'male', shirtColor: '#10b981', hairStyle: 'short', ...appearance },
      x: (Math.random() - 0.5) * 4, y: 0, z: 20, yaw: Math.PI, anim: 'Idle'
    };
    park.visitorsOnline.set(socketId, player);
    this.socketInfo.set(socketId, { playerId: pid, parkCode: cleanCode, name: player.name });
    this.refreshRating(park);
    return { park, player, walletBalance: wallet.balance };
  }

  isOwnerSocket(socketId) {
    const info = this.socketInfo.get(socketId);
    if (!info) return false;
    const park = this.parksByCode.get(info.parkCode);
    return !!(park && park.ownerId === info.playerId);
  }

  getParkBySocket(socketId) {
    const info = this.socketInfo.get(socketId);
    return info ? this.parksByCode.get(info.parkCode) : null;
  }

  listPublicParks() {
    const out = [];
    for (const p of this.parksByCode.values()) {
      if (p.access === 'public') {
        const rating = this.refreshRating(p);
        out.push({
          code: p.code,
          ownerName: p.ownerName,
          playersOnline: p.visitorsOnline.size,
          aiVisitors: p.aiVisitors,
          stars: rating.stars,
          ratingScore: rating.score,
          rides: rating.ridesCount
        });
      }
    }
    return out;
  }

  serializePark(park) {
    const rating = this.refreshRating(park);
    return {
      code: park.code,
      ownerId: park.ownerId,
      ownerName: park.ownerName,
      access: park.access,
      creativeMode: park.creativeMode,
      parkOpen: park.parkOpen,
      money: park.money,
      expandTier: park.expandTier,
      entranceFee: park.entranceFee,
      vipPrice: park.vipPrice,
      day: park.day,
      entities: park.entities,
      players: Array.from(park.visitorsOnline.values()),
      aiVisitors: park.aiVisitors,
      rating,
      approvedFriends: Array.from(park.approvedFriends),
      transactions: park.transactions.slice(0, 40)
    };
  }

  // --- Owner Creative Mode & Building ---
  setCreativeMode(socketId, enabled) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    park.creativeMode = Boolean(enabled);
    this.saveParkToDisk(park);
    return { park };
  }

  placeEntity(socketId, { defId, gx, gz, rot = 0 }) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Only the park owner can build here.' };
    const park = this.getParkBySocket(socketId);
    const meta = CATALOG_META[defId];
    if (!meta) return { error: 'Unknown item.' };
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);

    // Owner Creative Building Mode: FREE placement in own park!
    const buildCost = park.creativeMode ? 0 : meta.cost;
    if (buildCost > 0) {
      if (ownerWallet.balance < buildCost) return { error: `Need $${buildCost}.` };
      ownerWallet.balance -= buildCost;
      park.money = ownerWallet.balance;
      this.saveWalletToDisk(ownerWallet);
    }

    const entity = {
      id: uuidv4(),
      defId,
      name: meta.name,
      gx: Math.round(gx),
      gz: Math.round(gz),
      rot: ((Math.round(rot) % 4) + 4) % 4,
      price: meta.defaultPrice ?? 0,
      open: true,
      level: 1,
      condition: 100,
      broken: false,
      revenue: 0,
      ridersCount: 0
    };
    park.entities.push(entity);
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, entity, buildCost, rating, walletBalance: ownerWallet.balance };
  }

  moveEntity(socketId, { entityId, gx, gz, rot }) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Only the park owner can move objects.' };
    const park = this.getParkBySocket(socketId);
    const ent = park.entities.find((e) => e.id === entityId);
    if (!ent) return { error: 'Item not found.' };
    ent.gx = Math.round(gx);
    ent.gz = Math.round(gz);
    if (rot !== undefined) ent.rot = ((Math.round(rot) % 4) + 4) % 4;
    this.saveParkToDisk(park);
    return { park, entity: ent };
  }

  removeEntity(socketId, entityId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Only the park owner can remove objects.' };
    const park = this.getParkBySocket(socketId);
    const idx = park.entities.findIndex((e) => e.id === entityId);
    if (idx === -1) return { error: 'Item not found.' };
    const [removed] = park.entities.splice(idx, 1);
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);
    const refund = park.creativeMode ? 0 : Math.floor((CATALOG_META[removed.defId]?.cost || 0) * 0.5);
    if (refund > 0) {
      ownerWallet.balance += refund;
      park.money = ownerWallet.balance;
      this.saveWalletToDisk(ownerWallet);
    }
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, removedId: entityId, refund, rating, walletBalance: ownerWallet.balance };
  }

  // --- Owner Pricing Controls ---
  upgradeEntity(socketId, entityId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const ent = park.entities.find((e) => e.id === entityId);
    if (!ent) return { error: 'Item not found.' };
    const curLevel = Math.max(1, ent.level || 1);
    if (curLevel >= 5) return { error: 'Already at max level (5).' };
    const cost = Math.round((CATALOG_META[ent.defId]?.cost || 600) * 0.35 * curLevel);
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);
    if (ownerWallet.balance < cost) return { error: `Need $${cost} to upgrade.` };
    ownerWallet.balance -= cost;
    park.money = ownerWallet.balance;
    ent.level = curLevel + 1;
    ent.condition = 100;
    ent.broken = false;
    this.saveWalletToDisk(ownerWallet);
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, entity: ent, cost, rating, walletBalance: ownerWallet.balance };
  }

  setEntityPrice(socketId, entityId, price) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const ent = park.entities.find((e) => e.id === entityId);
    if (!ent) return { error: 'Item not found.' };
    ent.price = Math.max(0, Math.min(200, Math.round(Number(price) || 0)));
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, entity: ent, rating };
  }

  setParkFees(socketId, { entranceFee, vipPrice }) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    if (entranceFee !== undefined) {
      park.entranceFee = Math.max(0, Math.min(100, Math.round(Number(entranceFee) || 0)));
    }
    if (vipPrice !== undefined) {
      park.vipPrice = Math.max(0, Math.min(250, Math.round(Number(vipPrice) || 0)));
    }
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, rating };
  }

  // --- Authoritative Friend-to-Friend Economy Transaction (Idempotent!) ---
  purchaseService(socketId, { serviceType, entityId = null, txId = null }) {
    const info = this.socketInfo.get(socketId);
    if (!info) return { error: 'Not inside a park.' };
    const park = this.parksByCode.get(info.parkCode);
    if (!park) return { error: 'Park not found.' };

    const cleanTxId = txId ? String(txId).slice(0, 80) : uuidv4();
    if (this.processedTxIds.has(cleanTxId)) {
      return { error: 'Duplicate transaction rejected.', duplicate: true };
    }

    const buyerWallet = this.getOrCreateWallet(info.playerId, info.name);
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);
    const isOwner = park.ownerId === info.playerId;

    let amount = 0;
    let serviceName = '';
    let ent = null;

    if (serviceType === 'entrance') {
      amount = park.entranceFee;
      serviceName = 'Park Entrance Ticket';
    } else if (serviceType === 'vip') {
      amount = park.vipPrice;
      serviceName = 'VIP Park Package';
    } else if (serviceType === 'ride' || serviceType === 'food' || serviceType === 'shop') {
      ent = park.entities.find((e) => e.id === entityId);
      if (!ent) return { error: 'Attraction or shop not found.' };
      if (ent.broken) return { error: 'This ride is currently broken.' };
      amount = Math.max(0, Number(ent.price) || 0);
      serviceName = ent.name || CATALOG_META[ent.defId]?.name || serviceType;
    } else {
      return { error: 'Invalid service type.' };
    }

    // Owners do not pay themselves
    if (isOwner) {
      amount = 0;
    }

    if (amount > 0 && buyerWallet.balance < amount) {
      return { error: `Insufficient funds. Need $${amount}, wallet has $${buyerWallet.balance}.` };
    }

    this.processedTxIds.add(cleanTxId);

    if (amount > 0) {
      buyerWallet.balance -= amount;
      ownerWallet.balance += amount;
      park.money = ownerWallet.balance;
      if (ent) {
        ent.revenue = (ent.revenue || 0) + amount;
        ent.ridersCount = (ent.ridersCount || 0) + 1;
      }
      this.saveWalletToDisk(buyerWallet);
      this.saveWalletToDisk(ownerWallet);
    } else if (ent) {
      ent.ridersCount = (ent.ridersCount || 0) + 1;
    }

    const tx = {
      txId: cleanTxId,
      ts: Date.now(),
      payerId: info.playerId,
      payerName: buyerWallet.name,
      receiverId: park.ownerId,
      receiverName: park.ownerName,
      serviceType,
      serviceName,
      entityId: ent ? ent.id : null,
      amount
    };
    park.transactions.unshift(tx);
    if (park.transactions.length > 100) park.transactions.length = 100;

    // Update online player snapshot balance
    const onlineBuyer = park.visitorsOnline.get(socketId);
    if (onlineBuyer) onlineBuyer.walletBalance = buyerWallet.balance;

    this.saveParkToDisk(park);
    return {
      park,
      tx,
      buyerBalance: buyerWallet.balance,
      ownerBalance: ownerWallet.balance
    };
  }

  // AI visitor revenue (admission, rides, food) credited to owner wallet & park
  addRevenue(socketId, amount) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const val = Math.max(0, Math.min(250, Math.round(Number(amount) || 0)));
    if (val <= 0) return { error: 'Invalid revenue amount.' };
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);
    ownerWallet.balance += val;
    park.money = ownerWallet.balance;
    this.saveWalletToDisk(ownerWallet);
    this.saveParkToDisk(park);
    return { park, walletBalance: ownerWallet.balance };
  }

  setAccess(socketId, access) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    if (!['private', 'friends', 'public'].includes(access)) return { error: 'Invalid access mode.' };
    park.access = access;
    this.saveParkToDisk(park);
    return { park };
  }

  toggleEntityOpen(socketId, entityId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const ent = park.entities.find((e) => e.id === entityId);
    if (!ent) return { error: 'Shop or attraction not found.' };
    ent.open = !(ent.open !== false);
    this.saveParkToDisk(park);
    return { park, entity: ent };
  }

  toggleParkOpen(socketId) {
    if (!this.isOwnerSocket(socketId)) return null;
    const park = this.getParkBySocket(socketId);
    park.parkOpen = !park.parkOpen;
    this.saveParkToDisk(park);
    return park;
  }

  expandLand(socketId) {
    if (!this.isOwnerSocket(socketId)) return { error: 'Owner only.' };
    const park = this.getParkBySocket(socketId);
    const next = park.expandTier + 1;
    if (next >= EXPAND_COSTS.length) return { error: 'Max size reached.' };
    const ownerWallet = this.getOrCreateWallet(park.ownerId, park.ownerName);
    const cost = EXPAND_COSTS[next]; // Progressive unlock: always requires earning money
    if (cost > 0) {
      if (ownerWallet.balance < cost) return { error: `Need $${cost}.` };
      ownerWallet.balance -= cost;
      park.money = ownerWallet.balance;
      this.saveWalletToDisk(ownerWallet);
    }
    park.expandTier = next;
    const rating = this.refreshRating(park);
    this.saveParkToDisk(park);
    return { park, rating, cost, walletBalance: ownerWallet.balance };
  }

  updateTransform(socketId, payload) {
    const park = this.getParkBySocket(socketId);
    const p = park?.visitorsOnline.get(socketId);
    if (!park || !p) return null;
    p.x = Math.max(-60, Math.min(60, Number(payload.x) || 0));
    p.y = Math.max(0, Math.min(20, Number(payload.y) || 0));
    p.z = Math.max(-60, Math.min(60, Number(payload.z) || 0));
    p.yaw = Number(payload.yaw) || 0;
    p.anim = ['Idle', 'Walk', 'Run', 'Jump', 'Wave', 'Talk', 'Sit', 'Celebrate', 'Eat', 'Drink', 'Photo', 'Queue', 'Board'].includes(payload.anim) ? payload.anim : 'Idle';
    return { park, player: p };
  }

  handleDisconnect(socketId) {
    const info = this.socketInfo.get(socketId);
    if (!info) return null;
    this.socketInfo.delete(socketId);
    const park = this.parksByCode.get(info.parkCode);
    if (!park) return null;
    park.visitorsOnline.delete(socketId);
    return { code: park.code, park };
  }
}
