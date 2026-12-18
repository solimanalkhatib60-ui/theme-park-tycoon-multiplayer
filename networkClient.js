import { io } from 'socket.io-client';

export class NetworkClient {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.socket = null;
    this.serverUrl = null;
    this.selfId = null;
    this.roomCode = null;
    this.isOwner = false;
  }

  connect(serverUrl = import.meta.env.VITE_SERVER_URL || window.location.origin) {
    this.serverUrl = serverUrl;
    if (this.socket) return this.socket;
    this.socket = io(serverUrl, {
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    this.socket.on('player:joined', (p) => this.handlers.onPlayerJoined?.(p));
    this.socket.on('player:moved', (p) => this.handlers.onPlayerMoved?.(p));
    this.socket.on('player:left', (p) => this.handlers.onPlayerLeft?.(p));
    this.socket.on('player:emote', (e) => this.handlers.onEmote?.(e));
    this.socket.on('chat:message', (m) => this.handlers.onChat?.(m));
    this.socket.on('park:entityPlaced', (d) => this.handlers.onEntityPlaced?.(d));
    this.socket.on('park:entityUpdated', (d) => this.handlers.onEntityUpdated?.(d));
    this.socket.on('park:entityRemoved', (d) => this.handlers.onEntityRemoved?.(d));
    this.socket.on('park:openChanged', (d) => this.handlers.onOpenChanged?.(d));
    this.socket.on('park:accessChanged', (d) => this.handlers.onAccessChanged?.(d));
    this.socket.on('park:creativeChanged', (d) => this.handlers.onCreativeChanged?.(d));
    this.socket.on('park:feesChanged', (d) => this.handlers.onFeesChanged?.(d));
    this.socket.on('park:expanded', (d) => this.handlers.onExpanded?.(d));
    this.socket.on('park:moneySync', (d) => this.handlers.onMoneySync?.(d));
    this.socket.on('park:walletSync', (d) => this.handlers.onWalletSync?.(d));
    this.socket.on('park:ratingSync', (d) => this.handlers.onRatingSync?.(d));
    this.socket.on('economy:transaction', (d) => this.handlers.onTransaction?.(d));
    return this.socket;
  }

  openOwnPark({ playerId, name, appearance }) {
    return new Promise((resolve) => {
      this.socket.emit('park:openOwn', { playerId, name, appearance }, (res) => {
        if (res?.ok) {
          this.selfId = res.selfId;
          this.roomCode = res.state.code;
          this.isOwner = true;
        }
        resolve(res);
      });
    });
  }

  visitPark({ code, playerId, name, appearance, inviteCode = null }) {
    return new Promise((resolve) => {
      this.socket.emit('park:visit', { code, playerId, name, appearance, inviteCode }, (res) => {
        if (res?.ok) {
          this.selfId = res.selfId;
          this.roomCode = res.state.code;
          this.isOwner = Boolean(res.isOwner);
        }
        resolve(res);
      });
    });
  }

  async fetchPublicParks() {
    const base = this.serverUrl || import.meta.env.VITE_SERVER_URL || window.location.origin;
    try {
      const res = await fetch(`${base.replace(/\/$/, '')}/api/parks/public`);
      const data = await res.json();
      return Array.isArray(data.parks) ? data.parks : [];
    } catch {
      return [];
    }
  }

  setAccess(access) {
    return new Promise((resolve) => this.socket.emit('park:setAccess', { access }, resolve));
  }

  setCreative(enabled) {
    return new Promise((resolve) => this.socket.emit('park:setCreative', { enabled }, resolve));
  }

  createInvite(targetPlayerId = null) {
    return new Promise((resolve) => this.socket.emit('park:createInvite', { targetPlayerId }, resolve));
  }

  addFriend(friendPlayerId) {
    return new Promise((resolve) => this.socket.emit('park:addFriend', { friendPlayerId }, resolve));
  }

  removeFriend(friendPlayerId) {
    return new Promise((resolve) => this.socket.emit('park:removeFriend', { friendPlayerId }, resolve));
  }

  setPrice(entityId, price) {
    return new Promise((resolve) => this.socket.emit('park:setPrice', { entityId, price }, resolve));
  }

  setFees({ entranceFee, vipPrice }) {
    return new Promise((resolve) => this.socket.emit('park:setFees', { entranceFee, vipPrice }, resolve));
  }

  purchaseService({ serviceType, entityId = null, txId = null }) {
    const id = txId || `tx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    return new Promise((resolve) => this.socket.emit('park:purchase', { serviceType, entityId, txId: id }, resolve));
  }

  sendTransform(transform) {
    if (this.socket?.connected && this.roomCode) {
      this.socket.emit('player:move', transform);
    }
  }

  placeEntity(payload) {
    return new Promise((resolve) => this.socket.emit('park:place', payload, resolve));
  }

  moveEntity(payload) {
    return new Promise((resolve) => this.socket.emit('park:move', payload, resolve));
  }

  removeEntity(entityId) {
    return new Promise((resolve) => this.socket.emit('park:remove', { entityId }, resolve));
  }

  upgradeEntity(entityId) {
    return new Promise((resolve) => this.socket.emit('park:upgradeEntity', { entityId }, resolve));
  }

  toggleEntityOpen(entityId) {
    return new Promise((resolve) => this.socket.emit('park:toggleEntityOpen', { entityId }, resolve));
  }

  toggleOpen() {
    return new Promise((resolve) => this.socket.emit('park:toggleOpen', {}, resolve));
  }

  expandLand() {
    return new Promise((resolve) => this.socket.emit('park:expand', {}, resolve));
  }

  reportRevenue(amount) {
    if (this.socket?.connected && this.isOwner && amount > 0) {
      this.socket.emit('park:revenue', { amount });
    }
  }

  sendChat(text) {
    this.socket?.emit('chat:send', { text });
  }

  sendEmote(emote) {
    this.socket?.emit('player:emote', { emote });
  }
}
