import { Peer } from 'peerjs';
import { createRooms, roomCode } from './rooms.js';

// A remote host controls its snapshots. Only escaped names, chat text and
// WebRTC signalling may contain free text. Other strings are protocol IDs.
function readSnapshot(data, code) {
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
    if (message.state.code !== code || !Array.isArray(people) || people.length > 2)
      throw Error('Invalid room');
    if (
      game &&
      (game.players.length !== 2 ||
        game.dice.length !== 2 ||
        !game.dice.every((n) => Number.isInteger(n) && n >= 1 && n <= 6))
    )
      throw Error('Invalid game');
  }
  return message;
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
  const address = 'nogordaddy-v1-' + code;
  const peer = new Peer(hosting ? address : crypto.randomUUID(), { secure: true });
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
    try {
      socket.onmessage({ message: readSnapshot(data, code) });
    } catch {
      close(4004);
    }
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
