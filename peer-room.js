import { Peer } from 'peerjs';
import { createRooms, roomCode } from './rooms.js';

const addressFor = (code) => 'nogorpoti-v2-' + code;

// A remote host controls its snapshots. Only escaped names, chat text and
// WebRTC signalling may contain free text. Other strings are protocol IDs.
function readSnapshot(data, code) {
  if (JSON.parse(data).ice) return {};
  const message = JSON.parse(data, (key, value) => {
    if (
      typeof value === 'string' &&
      !['name', 'message', 'sdp', 'candidate', 'usernameFragment'].includes(key) &&
      !/^[a-zA-Z0-9_-]*$/.test(value)
    )
      throw Error('Invalid field');
    return value;
  });
  if (message.welcome && message.welcome.code !== code) throw Error('Wrong room');
  if (message.state) {
    const { people, game } = message.state;
    const seats = message.state.capacity === 6 ? 6 : 2;
    if (
      message.state.code !== code ||
      !Array.isArray(people) ||
      people.length > (seats === 6 ? 18 : 2) ||
      people.filter((person) => !person.watch).length > seats
    )
      throw Error('Invalid room');
    if (
      game &&
      (!Array.isArray(game.players) ||
        game.players.length < 2 ||
        game.players.length > seats ||
        game.dice.length !== 2 ||
        !game.dice.every((n) => Number.isInteger(n) && n >= 1 && n <= 6))
    )
      throw Error('Invalid game');
  }
  return message;
}

// Each remote player gets an independent, same-origin WebSocket. Never reuse
// the host's socket or let a guest choose a server, create a room or switch rooms.
function connectServerGuest(channel, code, socketUrl) {
  if (channel.serialization !== 'raw') return channel.close();
  let socket,
    admitted = false;
  const timer = setTimeout(() => channel.close(), 20000);
  channel.on('close', () => {
    clearTimeout(timer);
    socket?.close();
  });
  channel.on('error', () => channel.close());
  channel.on('data', (data) => {
    if (typeof data !== 'string' || data.length > 16384) return channel.close();
    if (socket) {
      if (!admitted || socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 65536)
        return channel.close();
      socket.send(data);
      return;
    }
    let request;
    try {
      request = JSON.parse(data);
    } catch {
      return channel.close();
    }
    if (request?.code !== code || !['join', 'resume'].includes(request.type) || request.watch)
      return channel.close();
    socket = new WebSocket(socketUrl);
    socket.onopen = () => socket.send(data);
    socket.onmessage = (event) => {
      if (!channel.open) return;
      if (channel.dataChannel.bufferedAmount > 1024 * 1024) return channel.close();
      const response = JSON.parse(event.data);
      if (response.welcome?.code === code) {
        admitted = true;
        clearTimeout(timer);
      }
      // Also works with an already-running Node server from an earlier build.
      if (response.state) response.state.capacity = 6;
      channel.send(JSON.stringify(response));
    };
    socket.onclose = (event) => {
      if (event.code === 4001 && channel.open) channel.send('kicked');
      channel.close();
    };
  });
}

// Publish only this room while its creator keeps the tab open. Native Node
// clients can still play if the signalling service becomes unavailable.
export function shareServerRoom(code, socketUrl, status) {
  const peer = new Peer(addressFor(code), { secure: true });
  let retry,
    stopped = false;
  const timer = setTimeout(() => status('offline'), 15000);
  peer.on('open', () => {
    clearTimeout(timer);
    status('ready');
  });
  peer.on('call', (call) => call.close());
  peer.on('connection', (channel) => connectServerGuest(channel, code, socketUrl));
  peer.on('error', () => {
    if (!stopped && !peer.open) status('offline');
  });
  peer.on('disconnected', () => {
    if (stopped) return;
    status('offline');
    retry = setTimeout(() => {
      if (!peer.destroyed && peer.disconnected) peer.reconnect();
    }, 3000);
  });
  return () => {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(retry);
    peer.destroy();
  };
}

// A guest can submit the same requests as a WebSocket client. Only the host
// runs the room, chooses random outcomes and advances the turn clock.
function acceptGuest(rooms, channel) {
  if (channel.serialization !== 'raw') return channel.close();
  const guest = rooms.connect({
    send(data) {
      if (channel.open && channel.dataChannel.bufferedAmount < 1024 * 1024) channel.send(data);
    },
    close(code) {
      if (code === 4001 && channel.open) channel.send('kicked');
      channel.close();
    },
  });
  channel.on('data', (data) => {
    if (typeof data !== 'string' || data.length > 16384) return channel.close();
    guest.message(data);
  });
  channel.on('close', guest.disconnect);
  channel.on('error', () => channel.close());
}

// Adapt the ordered data channel to the existing client transport.
export function peerRoom(payload) {
  const hosting = payload.type === 'create';
  const code = hosting ? roomCode() : payload.code;
  const address = addressFor(code);
  const peer = new Peer(hosting ? address : (crypto.randomUUID?.() ?? roomCode() + roomCode()), {
    secure: true,
  });
  let tick, retry;
  const timeout = setTimeout(() => close(1006), 20000);
  const socket = { readyState: 0, close };

  function close(code = 1000) {
    if (socket.readyState === 3) return;
    socket.readyState = 3;
    clearTimeout(timeout);
    clearTimeout(retry);
    clearInterval(tick);
    peer.destroy();
    socket.onclose?.({ code });
  }
  function open(send) {
    if (socket.readyState !== 0) return;
    socket.readyState = 1;
    socket.send = send;
    socket.onopen();
  }
  function deliver(data) {
    if (socket.readyState !== 1) return;
    clearTimeout(timeout);
    if (hosting) return socket.onmessage({ data });
    let message;
    try {
      message = readSnapshot(data, code);
    } catch {
      return close(4002);
    }
    socket.onmessage({ message });
  }

  peer.on('error', (error) => {
    if (socket.readyState === 0) close(error.type === 'peer-unavailable' ? 4004 : 1006);
  });
  peer.on('disconnected', () => {
    // An established game can keep going while the signalling service is down.
    if (hosting && socket.readyState === 1) {
      retry = setTimeout(() => {
        if (!peer.destroyed && peer.disconnected) peer.reconnect();
      }, 3000);
    }
  });
  peer.on('call', (call) => call.close());
  if (hosting) {
    const rooms = createRooms({ peerCode: code });
    peer.on('connection', (channel) => acceptGuest(rooms, channel));
    peer.once('open', () => {
      const local = rooms.connect({ send: (data) => queueMicrotask(() => deliver(data)), close }, true);
      tick = setInterval(rooms.tick, 300);
      open(local.message);
    });
  } else {
    peer.on('connection', (channel) => channel.close());
    peer.once('open', () => {
      const channel = peer.connect(address, { reliable: true, serialization: 'raw' });
      channel.on('open', () => open((data) => channel.send(data)));
      channel.on('data', (data) => {
        if (data === 'kicked') return close(4001);
        if (typeof data !== 'string' || data.length > 131072) return close(1006);
        deliver(data);
      });
      channel.on('close', () => close(1006));
      channel.on('error', () => close(1006));
    });
  }
  return socket;
}
