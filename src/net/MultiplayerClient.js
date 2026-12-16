// Zero-backend static-host MultiplayerClient:
// Combines pure-JS MQTT 3.1.1 over WSS (for internet friends on GitHub Pages)
// with BroadcastChannel (for instant local multi-tab sync).

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const enc = new TextEncoder();
const dec = new TextDecoder();

function utf8Str(str) {
  const bytes = enc.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function encodeRemainingLength(len) {
  const bytes = [];
  let x = len;
  do {
    let d = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) d |= 0x80;
    bytes.push(d);
  } while (x > 0);
  return new Uint8Array(bytes);
}

function buildPacket(headerByte, bodyParts) {
  let bodyLen = 0;
  for (const p of bodyParts) bodyLen += p.length;
  const rem = encodeRemainingLength(bodyLen);
  const pkt = new Uint8Array(1 + rem.length + bodyLen);
  pkt[0] = headerByte;
  pkt.set(rem, 1);
  let offset = 1 + rem.length;
  for (const p of bodyParts) {
    pkt.set(p, offset);
    offset += p.length;
  }
  return pkt;
}

class WssMqttClient {
  constructor(onMessage, onStatus) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
    this.ws = null;
    this.brokerIdx = 0;
    this.rxBuf = new Uint8Array(0);
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.topics = [];
    this.connected = false;
    this.disposed = false;
    this.clientId = 'm3d_' + Math.random().toString(36).slice(2, 12);
    this.packetId = 1;
  }

  connect(topics) {
    this.topics = topics;
    this.disposed = false;
    this.openSocket();
  }

  openSocket() {
    if (this.disposed) return;
    this.cleanupSocket();
    const url = BROKERS[this.brokerIdx % BROKERS.length];
    this.onStatus('connecting', url);

    try {
      this.ws = new WebSocket(url, 'mqtt');
      this.ws.binaryType = 'arraybuffer';
    } catch {
      this.scheduleReconnect();
      return;
    }

    const socket=this.ws;
    const timeout = this.connectTimer = setTimeout(() => {
      if (!this.connected && this.ws===socket) {
        try { this.ws.close(); } catch {}
      }
    }, 6000);

    this.ws.onopen = () => {
      // MQTT 3.1.1 CONNECT packet
      const varHdr = new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c]);
      const payload = utf8Str(this.clientId);
      this.sendRaw(buildPacket(0x10, [varHdr, payload]));
    };

    this.ws.onmessage = (ev) => {
      const chunk = new Uint8Array(ev.data);
      const merged = new Uint8Array(this.rxBuf.length + chunk.length);
      merged.set(this.rxBuf, 0);
      merged.set(chunk, this.rxBuf.length);
      this.rxBuf = merged;
      this.parseBuffer(timeout);
    };

    this.ws.onerror = () => {};

    this.ws.onclose = () => {
      clearTimeout(timeout);
      const wasLive=this.connected;
      this.connected = false;
      clearInterval(this.pingTimer);
      if (!this.disposed) {
        this.onStatus('reconnecting');
        this.scheduleReconnect(wasLive);
      }
    };
  }

  parseBuffer(connectTimeout) {
    while (this.rxBuf.length >= 2) {
      let mult = 1;
      let remLen = 0;
      let pos = 1;
      let encodedByte = 0;
      let completeVarLen = true;
      do {
        if (pos >= this.rxBuf.length) {
          completeVarLen = false;
          break;
        }
        encodedByte = this.rxBuf[pos++];
        remLen += (encodedByte & 127) * mult;
        mult *= 128;
      } while ((encodedByte & 128) !== 0 && pos < 5);

      if (!completeVarLen || this.rxBuf.length < pos + remLen) break;

      const headerByte = this.rxBuf[0];
      const pktBody = this.rxBuf.slice(pos, pos + remLen);
      this.rxBuf = this.rxBuf.slice(pos + remLen);

      const pktType = headerByte >> 4;
      if (pktType === 2) {
        // CONNACK
        clearTimeout(connectTimeout);
        if (pktBody[1] === 0) {
          this.connected = true;
          this.onStatus('connected');
          this.subscribeAll();
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.connected) this.sendRaw(new Uint8Array([0xc0, 0x00]));
          }, 25000);
        } else this.ws.close();
      } else if (pktType === 3 && pktBody.length >= 2) {
        // PUBLISH
        const qos = (headerByte >> 1) & 3;
        const topicLen = (pktBody[0] << 8) | pktBody[1];
        let p = 2 + topicLen;
        if (p <= pktBody.length) {
          const topic = dec.decode(pktBody.slice(2, p));
          if (qos > 0) p += 2;
          const payloadStr = dec.decode(pktBody.slice(p));
          this.onMessage(topic, payloadStr);
        }
      }
    }
  }

  subscribeAll() {
    if (!this.connected || !this.topics.length) return;
    const pid = this.packetId++;
    const parts = [new Uint8Array([(pid >> 8) & 0xff, pid & 0xff])];
    for (const t of this.topics) {
      parts.push(utf8Str(t));
      parts.push(new Uint8Array([0x00]));
    }
    this.sendRaw(buildPacket(0x82, parts));
  }

  publish(topic, payloadStr) {
    if (!this.connected || this.ws?.readyState!==WebSocket.OPEN) return false;
    const tBytes = utf8Str(topic);
    const pBytes = enc.encode(payloadStr);
    this.sendRaw(buildPacket(0x30, [tBytes, pBytes]));
    return true;
  }

  sendRaw(bytes) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(bytes);
    }
  }

  scheduleReconnect(wasLive=false) {
    clearTimeout(this.reconnectTimer);
    if (this.primaryProbe) {
      this.reconnectTimer = setTimeout(() => this.openSocket(), 15000);
      return;
    }
    // Brokers have independent rooms. Retry a working route before switching.
    if (!wasLive) this.brokerIdx = (this.brokerIdx + 1) % BROKERS.length;
    this.reconnectTimer = setTimeout(() => this.openSocket(), wasLive ? 500 : 2500);
  }

  // Keep the fallback usable while checking whether the main island is reachable.
  probePrimary(promote) {
    if (this.brokerIdx === 0 || this.probe || this.probeTimer) return;
    this.probeTimer = setTimeout(() => {
      this.probeTimer = null;
      const probe = this.probe = new WssMqttClient(this.onMessage, status => {
        if (status !== 'connected' || this.disposed || this.probe !== probe) return;
        this.probe = null;
        probe.primaryProbe = false;
        probe.onStatus = this.onStatus;
        this.dispose();
        promote(probe);
        probe.onStatus('connected');
      });
      probe.primaryProbe = true;
      probe.connect(this.topics);
    }, 4000);
  }

  cleanupSocket() {
    clearTimeout(this.probeTimer);
    this.probeTimer = null;
    this.probe?.dispose();
    this.probe = null;
    clearTimeout(this.connectTimer);
    clearInterval(this.pingTimer);
    clearTimeout(this.reconnectTimer);
    this.rxBuf = new Uint8Array(0);
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(new Uint8Array([0xe0, 0x00]));
        }
        this.ws.onopen = this.ws.onmessage = this.ws.onclose = null;
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.connected = false;
  }

  dispose() {
    this.disposed = true;
    this.cleanupSocket();
  }
}

export class MultiplayerClient {
  constructor() {
    this.listeners = new Map();
    this.peerId = 'p_' + Math.random().toString(36).slice(2, 10);
    this.room = this.parseRoomFromUrl();
    this.name = this.loadPlayerName();
    this.peers = new Map(); // peerId -> { ...data, lastSeen }
    this.pendingChat = [];
    this.chatLog = [];
    this.seenChatKeys = new Set();
    this.seenDirectIds = new Set();
    this.outbox = new Map();
    this.status = 'connecting';
    this.bc = null;
    this.mqtt = null;
    this.lastPayload = null;
    this.stateSeq = 0;

    setInterval(() => this.pruneStalePeers(), 3000);
    window.addEventListener('beforeunload', () => this.leave());
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) fn(payload);
  }

  sanitizeRoom(raw) {
    const clean = String(raw || 'melvor-isle').toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 24);
    return clean || 'melvor-isle';
  }

  parseRoomFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      return this.sanitizeRoom(params.get('room') || 'melvor-isle');
    } catch {
      return 'melvor-isle';
    }
  }

  loadPlayerName() {
    try {
      const saved = localStorage.getItem('melvor3d_player_name');
      if (saved && saved.trim()) return saved.trim().slice(0, 16);
    } catch {}
    return 'Hero-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  setName(newName) {
    const clean = String(newName || '').trim().slice(0, 16);
    if (!clean) return;
    this.name = clean;
    try { localStorage.setItem('melvor3d_player_name', clean); } catch {}
    this.emit('status_changed');
  }

  setRoom(newRoom) {
    const clean = this.sanitizeRoom(newRoom);
    if (clean === this.room) return;
    this.leave();
    this.peers.clear();
    this.chatLog = [];
    this.room = clean;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {}
    this.connectRoom(clean);
    this.emit('status_changed');
  }

  getInviteUrl() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('room', this.room);
      return url.toString();
    } catch {
      return `?room=${this.room}`;
    }
  }

  clearPending() {
    for (const queue of this.outbox.values()) clearTimeout(queue.timer);
    this.outbox.clear();
    this.pendingChat.length=0;
  }

  disconnect() {
    this.clearPending();
    this.leave();
    this.bc?.close();
    this.mqtt?.dispose();
    this.bc = this.mqtt = this.lastPayload = null;
    this.peers.clear();
    this.chatLog = [];
    this.status = 'offline';
  }

  connectRoom(room) {
    this.clearPending();
    if (this.bc) {
      try { this.bc.close(); } catch {}
    }
    if (this.mqtt) {
      this.mqtt.dispose();
    }

    if (typeof BroadcastChannel !== 'undefined') {
      this.bc = new BroadcastChannel(`melvor3d_room_${room}`);
      this.bc.onmessage = (ev) => {
        if (!ev.data) return;
        this.handleIncoming(ev.data.kind, ev.data.data);
      };
    }

    const baseTopic = `melvor3d/v1/${room}`;
    this.mqtt = new WssMqttClient(
      (topic, payloadStr) => {
        try {
          const data = JSON.parse(payloadStr);
          const kind = topic.endsWith('/chat') ? 'chat' : (topic.endsWith('/direct') ? 'direct' : 'state');
          this.handleIncoming(kind, data);
        } catch {}
      },
      (st) => {
        this.status = st;
        this.emit('status_changed');
        if (st === 'connected') {
          this.mqtt.probePrimary(primary=>{this.mqtt=primary});
          if (this.lastPayload) this.broadcastState(this.lastPayload);
          for (const packet of this.pendingChat.splice(0)) {
            if (Date.now()-packet.ts < 12000) this.mqtt.publish(baseTopic+'/chat', JSON.stringify(packet));
          }
        }
      }
    );
    this.mqtt.connect([`${baseTopic}/state`, `${baseTopic}/chat`, `${baseTopic}/direct`]);
  }

  handleIncoming(kind, data) {
    if (!data || data.id === this.peerId) return;
    if (kind === 'state') {
      if (data.type === 'leave') {
        if (this.peers.has(data.id)) {
          this.peers.delete(data.id);
          this.emit('peer_left', data.id);
          this.emit('status_changed');
        }
        return;
      }
      // Local tabs also hear MQTT echoes. Never rewind a pose on a late copy.
      const previous = this.peers.get(data.id);
      if (Number.isSafeInteger(data.stateSeq) && previous?.stateSeq >= data.stateSeq) return;
      const isNew = !previous;
      const entry = { ...data, lastSeen: Date.now() };
      this.peers.set(data.id, entry);
      this.emit('peer_update', entry);
      if (isNew) {
        this.emit('status_changed');
        if (this.lastPayload) this.broadcastState(this.lastPayload);
      }
    } else if (kind === 'chat') {
      const chatKey = `${data.id}:${data.ts || 0}:${data.text}`;
      if (this.seenChatKeys.has(chatKey)) return;
      this.seenChatKeys.add(chatKey);
      if (this.seenChatKeys.size > 120) {
        const first = this.seenChatKeys.values().next().value;
        this.seenChatKeys.delete(first);
      }
      this.pushChat(data.id, data.name, data.text, false, Boolean(data.isAdmin));
    } else if (kind === 'direct') {
      if (data.to !== this.peerId || data.from !== data.id) return;
      if (data.type === 'isle_ack') {
        const pending = this.outbox.get(data.id);
        if (pending?.[0]?.msgId === data.ack) {
          clearTimeout(pending.timer);
          pending.shift();
          this.flushDirect(data.id);
        }
        return;
      }
      // Acknowledge even duplicate deliveries in case the first acknowledgement was lost.
      if (data.reliable && typeof data.msgId === 'string' && data.msgId.length < 128)
        this.publishDirect({id:this.peerId,from:this.peerId,to:data.id,type:'isle_ack',ack:data.msgId});
      const msgId = data.msgId || `${data.id}:${data.type}:${data.ts || 0}`;
      if (this.seenDirectIds.has(msgId)) return;
      this.seenDirectIds.add(msgId);
      if (this.seenDirectIds.size > 200) {
        const first = this.seenDirectIds.values().next().value;
        this.seenDirectIds.delete(first);
      }
      this.emit('direct_message', data);
    }
  }

  sendDirect(targetPeerId, payload) {
    if (!targetPeerId) return;
    const msgId = `${this.peerId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const packet = {
      ...payload,
      id: this.peerId,
      from: this.peerId,
      fromName: this.name,
      to: targetPeerId,
      msgId,
      ts: Date.now(),
    };
    if (this.peers.get(targetPeerId)?.reliableDirect && payload.action !== 'move') {
      const queue = this.outbox.get(targetPeerId) || [];
      if (queue.length >= 64) return;
      this.outbox.set(targetPeerId,queue);
      queue.push({...packet,reliable:true});
      if (queue.length === 1) this.flushDirect(targetPeerId);
    } else this.publishDirect(packet);
  }

  flushDirect(id) {
    const queue = this.outbox.get(id);
    if (!queue) return;
    while (queue.length && Date.now() - queue[0].ts >= 4500) queue.shift();
    if (!queue.length) return this.outbox.delete(id);
    queue.timer = setTimeout(() => this.flushDirect(id), 500);
    this.publishDirect(queue[0]);
  }

  publishDirect(packet) {
    const json = JSON.stringify(packet);
    if (this.bc) {
      try { this.bc.postMessage({ kind: 'direct', data: packet }); } catch {}
    }
    if (this.mqtt) {
      this.mqtt.publish(`melvor3d/v1/${this.room}/direct`, json);
    }
  }

  broadcastState(payload) {
    const packet = { id: this.peerId, name: this.name, ...payload, reliableDirect:true, stateSeq: ++this.stateSeq };
    this.lastPayload = payload;
    const json = JSON.stringify(packet);
    if (this.bc) {
      try { this.bc.postMessage({ kind: 'state', data: packet }); } catch {}
    }
    if (this.mqtt) {
      this.mqtt.publish(`melvor3d/v1/${this.room}/state`, json);
    }
  }

  sendChat(text, isAdmin = false) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean) return;
    const packet = { id: this.peerId, name: this.name, text: clean, isAdmin: Boolean(isAdmin), ts: Date.now() };
    this.pushChat(this.peerId, this.name, clean, true, Boolean(isAdmin));
    if (this.bc) {
      try { this.bc.postMessage({ kind: 'chat', data: packet }); } catch {}
    }
    if (this.mqtt) {
      if (!this.mqtt.publish(`melvor3d/v1/${this.room}/chat`, JSON.stringify(packet))) {
        this.pendingChat.push(packet);
        if(this.pendingChat.length>10)this.pendingChat.shift();
        this.emit('chat_pending');
      }
    }
  }

  pushChat(id, name, text, isSelf, isAdmin = false) {
    const msg = { id, name, text, isSelf, isAdmin, ts: Date.now() };
    this.chatLog.push(msg);
    if (this.chatLog.length > 40) this.chatLog.shift();
    this.emit('chat_message', msg);
  }

  leave() {
    for(const pending of this.outbox.values()) clearTimeout(pending.timer);
    this.outbox.clear();
    const pkt = { id: this.peerId, type: 'leave' };
    if (this.bc) {
      try { this.bc.postMessage({ kind: 'state', data: pkt }); } catch {}
    }
    if (this.mqtt) {
      this.mqtt.publish(`melvor3d/v1/${this.room}/state`, JSON.stringify(pkt));
    }
  }

  pruneStalePeers() {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > 12000) {
        this.peers.delete(id);
        this.emit('peer_left', id);
        changed = true;
      }
    }
    if (changed) this.emit('status_changed');
  }

  getPeers() {
    return Array.from(this.peers.values());
  }

  getOnlineCount() {
    return 1 + this.peers.size;
  }
}
