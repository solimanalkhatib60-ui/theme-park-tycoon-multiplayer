import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './rooms/roomManager.js';

const PORT = Number(process.env.PORT) || 3001;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

const rooms = new RoomManager();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, activeParks: rooms.parksByCode.size, uptimeSec: Math.round(process.uptime()) });
});

app.get('/api/parks/public', (_req, res) => {
  res.json({ parks: rooms.listPublicParks() });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'] }
});

// Periodic rating-driven AI visitor population update for every independent park
setInterval(() => {
  for (const park of rooms.parksByCode.values()) {
    if (park.visitorsOnline.size === 0) continue;
    const { aiVisitors, rating } = rooms.tickAIPopulation(park);
    io.to(park.code).emit('park:ratingSync', { rating, aiVisitors });
  }
}, 8000);

io.on('connection', (socket) => {
  socket.on('park:openOwn', ({ playerId, name, appearance } = {}, ack) => {
    const res = rooms.getOrCreateOwnPark(socket.id, playerId, name, appearance);
    if (res.error) return ack?.({ ok: false, error: res.error });
    socket.join(res.park.code);
    socket.to(res.park.code).emit('player:joined', res.player);
    ack?.({ ok: true, state: rooms.serializePark(res.park), selfId: socket.id, isOwner: true, walletBalance: res.walletBalance });
  });

  socket.on('park:visit', ({ code, playerId, name, appearance, inviteCode } = {}, ack) => {
    const res = rooms.enterPark(socket.id, playerId, name, code, appearance, inviteCode);
    if (res.error) return ack?.({ ok: false, error: res.error });
    socket.join(res.park.code);
    socket.to(res.park.code).emit('player:joined', res.player);
    ack?.({ ok: true, state: rooms.serializePark(res.park), selfId: socket.id, isOwner: res.player.isOwner, walletBalance: res.walletBalance });
  });

  socket.on('park:setAccess', ({ access } = {}, ack) => {
    const res = rooms.setAccess(socket.id, access);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:accessChanged', { access: res.park.access });
    ack?.({ ok: true, access: res.park.access });
  });

  socket.on('park:setCreative', ({ enabled } = {}, ack) => {
    const res = rooms.setCreativeMode(socket.id, enabled);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:creativeChanged', { creativeMode: res.park.creativeMode });
    ack?.({ ok: true, creativeMode: res.park.creativeMode });
  });

  socket.on('park:createInvite', ({ targetPlayerId } = {}, ack) => {
    const res = rooms.createInvite(socket.id, targetPlayerId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    ack?.({ ok: true, inviteCode: res.inviteCode, parkCode: res.park.code });
  });

  socket.on('park:addFriend', ({ friendPlayerId } = {}, ack) => {
    const res = rooms.addFriend(socket.id, friendPlayerId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    ack?.({ ok: true, approvedFriends: res.approvedFriends });
  });

  socket.on('park:removeFriend', ({ friendPlayerId } = {}, ack) => {
    const res = rooms.removeFriend(socket.id, friendPlayerId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    ack?.({ ok: true, approvedFriends: res.approvedFriends });
  });

  socket.on('park:setPrice', ({ entityId, price } = {}, ack) => {
    const res = rooms.setEntityPrice(socket.id, entityId, price);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityUpdated', { entity: res.entity, rating: res.rating });
    ack?.({ ok: true, entity: res.entity, rating: res.rating });
  });

  socket.on('park:setFees', ({ entranceFee, vipPrice } = {}, ack) => {
    const res = rooms.setParkFees(socket.id, { entranceFee, vipPrice });
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:feesChanged', { entranceFee: res.park.entranceFee, vipPrice: res.park.vipPrice, rating: res.rating });
    ack?.({ ok: true, entranceFee: res.park.entranceFee, vipPrice: res.park.vipPrice, rating: res.rating });
  });

  socket.on('park:purchase', ({ serviceType, entityId, txId } = {}, ack) => {
    const res = rooms.purchaseService(socket.id, { serviceType, entityId, txId });
    if (res.error) return ack?.({ ok: false, error: res.error, duplicate: Boolean(res.duplicate) });
    io.to(res.park.code).emit('economy:transaction', {
      tx: res.tx,
      parkMoney: res.park.money
    });
    // Notify the buyer of their updated wallet balance
    socket.emit('park:walletSync', { balance: res.buyerBalance });
    ack?.({ ok: true, tx: res.tx, buyerBalance: res.buyerBalance, ownerBalance: res.ownerBalance });
  });

  socket.on('park:revenue', ({ amount } = {}, ack) => {
    const res = rooms.addRevenue(socket.id, amount);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:moneySync', { money: res.park.money });
    socket.emit('park:walletSync', { balance: res.walletBalance });
    ack?.({ ok: true, money: res.park.money, walletBalance: res.walletBalance });
  });

  socket.on('player:move', (payload) => {
    const res = rooms.updateTransform(socket.id, payload || {});
    if (!res) return;
    socket.to(res.park.code).emit('player:moved', {
      id: res.player.id, x: res.player.x, y: res.player.y, z: res.player.z,
      yaw: res.player.yaw, anim: res.player.anim
    });
  });

  socket.on('player:emote', ({ emote } = {}) => {
    const park = rooms.getParkBySocket(socket.id);
    if (!park) return;
    io.to(park.code).emit('player:emote', { id: socket.id, emote: String(emote || 'Wave').slice(0, 16) });
  });

  socket.on('chat:send', ({ text } = {}) => {
    const park = rooms.getParkBySocket(socket.id);
    const p = park?.visitorsOnline.get(socket.id);
    if (!park || !p) return;
    const msg = String(text || '').trim().slice(0, 160);
    if (!msg) return;
    io.to(park.code).emit('chat:message', { id: socket.id, name: p.name, text: msg, ts: Date.now() });
  });

  socket.on('park:place', (payload, ack) => {
    const res = rooms.placeEntity(socket.id, payload || {});
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityPlaced', { entity: res.entity, money: res.park.money, rating: res.rating });
    socket.emit('park:walletSync', { balance: res.walletBalance });
    ack?.({ ok: true, entity: res.entity, money: res.park.money, buildCost: res.buildCost, rating: res.rating });
  });

  socket.on('park:move', (payload, ack) => {
    const res = rooms.moveEntity(socket.id, payload || {});
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityUpdated', { entity: res.entity });
    ack?.({ ok: true, entity: res.entity });
  });

  socket.on('park:remove', ({ entityId } = {}, ack) => {
    const res = rooms.removeEntity(socket.id, entityId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityRemoved', { entityId: res.removedId, money: res.park.money, refund: res.refund, rating: res.rating });
    socket.emit('park:walletSync', { balance: res.walletBalance });
    ack?.({ ok: true, entityId: res.removedId, money: res.park.money, refund: res.refund, rating: res.rating });
  });

  socket.on('park:upgradeEntity', ({ entityId } = {}, ack) => {
    const res = rooms.upgradeEntity(socket.id, entityId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityUpdated', { entity: res.entity, rating: res.rating });
    io.to(res.park.code).emit('park:moneySync', { money: res.park.money });
    socket.emit('park:walletSync', { balance: res.walletBalance });
    ack?.({ ok: true, entity: res.entity, cost: res.cost, rating: res.rating, walletBalance: res.walletBalance });
  });

  socket.on('park:toggleEntityOpen', ({ entityId } = {}, ack) => {
    const res = rooms.toggleEntityOpen(socket.id, entityId);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:entityUpdated', { entity: res.entity });
    ack?.({ ok: true, entity: res.entity });
  });

  socket.on('park:toggleOpen', (_p, ack) => {
    const park = rooms.toggleParkOpen(socket.id);
    if (!park) return ack?.({ ok: false, error: 'Owner only.' });
    io.to(park.code).emit('park:openChanged', { parkOpen: park.parkOpen });
    ack?.({ ok: true, parkOpen: park.parkOpen });
  });

  socket.on('park:expand', (_p, ack) => {
    const res = rooms.expandLand(socket.id);
    if (res.error) return ack?.({ ok: false, error: res.error });
    io.to(res.park.code).emit('park:expanded', { expandTier: res.park.expandTier, money: res.park.money, rating: res.rating });
    socket.emit('park:walletSync', { balance: res.walletBalance });
    ack?.({ ok: true, expandTier: res.park.expandTier, money: res.park.money, rating: res.rating });
  });

  socket.on('disconnect', () => {
    const res = rooms.handleDisconnect(socket.id);
    if (res) io.to(res.code).emit('player:left', { id: socket.id });
  });
});

server.listen(PORT, () => {
  console.log(`[ThemeParkTycoon Server] Listening on http://localhost:${PORT}`);
});
