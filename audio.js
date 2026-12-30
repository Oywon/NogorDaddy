let iceServers = [],
  voiceGeneration = 0;
export function configureVoice(servers) {
  iceServers = servers;
}
export function muteMic() {
  const track = stream?.getAudioTracks()[0];
  if (track) track.enabled = !track.enabled;
}
export const micMuted = () => stream?.getAudioTracks()[0]?.enabled === false;
export async function talking() {
  const active = [];
  for (const [id, v] of peers) {
    if (v.audio.muted) continue;
    const stats = await v.pc.getStats();
    stats.forEach((s) => {
      if (s.type === 'inbound-rtp' && s.audioLevel > 0.02) active.push(id);
      if (s.type === 'media-source' && s.audioLevel > 0.02 && !micMuted()) active.push(me);
    });
  }
  return active;
}
let ctx, fx, environment, ambient, stream, settings, send, me;
const music = new Audio();
music.loop = true;
music.preload = 'none';
const peers = new Map();
export function initSound(opts) {
  settings = opts;
  if (!music.src) music.src = 'assets/river.mp3';
  music.volume = (opts.master * opts.music) / 10000;
  if (opts.music) music.play().catch(() => {});
  else music.pause();
  if (!ctx && window.AudioContext) {
    ctx = new AudioContext();
    fx = ctx.createGain();
    fx.connect(ctx.destination);
    environment = ctx.createGain();
    environment.connect(ctx.destination);
  }
  if (ctx) {
    ctx.resume();
    fx.gain.value = (opts.master * opts.effects) / 10000;
    environment.gain.value = (opts.master * opts.environment) / 10000;
  }
  for (const v of peers.values()) v.audio.volume = (opts.master * opts.voice) / 10000;
}
function tone(f, duration, delay = 0, end = f, volume = 0.16, type = 'sine', output = fx) {
  if (!ctx) return;
  const o = ctx.createOscillator(),
    gain = ctx.createGain(),
    time = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(f, time);
  o.frequency.exponentialRampToValueAtTime(end, time + duration);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  o.connect(gain);
  gain.connect(output);
  o.start(time);
  o.stop(time + duration);
}
export function sound(name, token = 0) {
  if (!ctx) return;
  if (name === 'roll') {
    for (let i = 0; i < 12; i++) tone(140 + Math.random() * 240, 0.08, i * 0.049, 55, 0.27, 'triangle');
  } else if (name === 'train' || (name === 'land' && token === 9)) {
    tone(620, 0.68, 0, 800);
    tone(890, 0.65, 0.04, 1020);
  } else if (name === 'land' && token === 0) {
    tone(1790, 0.35);
    tone(2310, 0.42, 0.09);
  } else if (name === 'house' || name === 'upgrade') {
    for (let i = 0; i < 3; i++) tone(230, 0.16, i * 0.13, 44, 0.25, 'triangle');
  } else if (name === 'win') {
    [420, 630, 850, 1260, 1690].forEach((f, i) => tone(f, 1, i * 0.06, f * 1.01));
  } else if (name === 'buy' || name === 'income' || name === 'gift') {
    tone(960, 0.35);
    tone(1520, 0.45, 0.08);
  } else if (name === 'card') tone(180, 0.26, 0, 1350, 0.16, 'triangle');
  else if (name === 'land') tone(330 + token * 55, 0.2, 0, 480 + token * 50);
  else tone(510, 0.16, 0, 200, 0.17, 'triangle');
}
export function ambience(kind) {
  if (ambient?.kind === kind) return;
  ambient?.stop();
  ambient = null;
  if (!ctx || !kind) return;
  const n = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    data = n.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() - 0.5) * (0.7 + 0.3 * Math.sin((i * 2 * Math.PI) / data.length));
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  f.frequency.value = kind === 'rain' ? 4300 : kind === 'market' ? 680 : 300;
  gain.gain.value = 0.085;
  s.buffer = n;
  s.loop = true;
  s.connect(f);
  f.connect(gain);
  gain.connect(environment);
  s.start();
  let timer = setInterval(() => {
    if (kind === 'market') tone(160 + Math.random() * 230, 0.32, 0, 320, 0.025, 'sine', environment);
    if (kind === 'boat') tone(170, 0.5, 0, 150, 0.04, 'sine', environment);
  }, 3700);
  ambient = {
    kind,
    stop() {
      s.stop();
      clearInterval(timer);
    },
  };
}
export function leaveVoice() {
  voiceGeneration++;
  iceServers = [];
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  for (const [id] of peers) drop(id);
}
function drop(id) {
  let v = peers.get(id);
  v.pc.close();
  v.audio.srcObject = null;
  peers.delete(id);
}
export async function toggleVoice(uid, post) {
  me = uid;
  send = post;
  if (stream) leaveVoice();
  else {
    const revision = ++voiceGeneration;
    const audio = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } });
    if (revision !== voiceGeneration) {
      audio.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = audio;
  }
  send({ type: 'voice', on: !!stream });
}
export async function syncVoice(people, muted) {
  if (!stream) return;
  const ids = people.filter((p) => p.voice && p.uid !== me).map((p) => p.uid);
  for (const [id] of peers) if (!ids.includes(id)) drop(id);
  for (const id of ids) {
    if (!peers.has(id)) {
      const pc = new RTCPeerConnection({ iceServers }),
        audio = new Audio();
      peers.set(id, { pc, audio, queue: [] });
      audio.volume = (settings.voice * settings.master) / 10000;
      audio.autoplay = true;
      pc.ontrack = (e) => (audio.srcObject = e.streams[0]);
      pc.onicecandidate = (e) => {
        if (e.candidate) send({ type: 'signal', to: id, signal: { candidate: e.candidate } });
      };
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      if (me < id) {
        await pc.setLocalDescription(await pc.createOffer());
        send({ type: 'signal', to: id, signal: { description: pc.localDescription } });
      }
    }
    if (peers.has(id)) peers.get(id).audio.muted = muted.has(id);
  }
}
export async function signal(id, { description, candidate }) {
  const v = peers.get(id);
  if (!v) return;
  const { pc, queue } = v;
  if (description) {
    await pc.setRemoteDescription(description);
    if (description.type === 'offer') {
      await pc.setLocalDescription(await pc.createAnswer());
      send({ type: 'signal', to: id, signal: { description: pc.localDescription } });
    }
    while (queue.length) await pc.addIceCandidate(queue.shift());
  } else if (candidate) {
    if (pc.remoteDescription) await pc.addIceCandidate(candidate);
    else queue.push(candidate);
  }
}
