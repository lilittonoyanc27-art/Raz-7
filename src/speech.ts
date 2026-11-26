import { getState } from './store';

let voice: SpeechSynthesisVoice | null = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'es-ES') ?? vs.find((v) => v.lang.startsWith('es')) ?? null;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

/** Speak Spanish text. force=true ignores the "voice off" setting (explicit 🔊 press). */
export function speak(text: string, opts: { rate?: number; force?: boolean } = {}) {
  const st = getState().settings;
  if (!opts.force && !st.voice) return;
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[—]/g, ','));
    u.lang = 'es-ES';
    if (voice) u.voice = voice;
    u.rate = opts.rate ?? st.rate;
    speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

// --- tiny WebAudio sfx ------------------------------------------------------
let ac: AudioContext | null = null;
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function sfx(kind: 'kick' | 'coin' | 'click' | 'goal' | 'whistle' | 'bad' | 'jump' | 'pop' | 'win') {
  if (!getState().settings.sfx) return;
  const c = ctx(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator(); const g = c.createGain();
  o.connect(g); g.connect(c.destination);
  const set = (type: OscillatorType, f0: number, f1: number, dur: number, vol = 0.15) => {
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur);
  };
  switch (kind) {
    case 'kick': set('triangle', 180, 60, 0.12, 0.3); break;
    case 'coin': set('square', 880, 1760, 0.15, 0.08); break;
    case 'click': set('sine', 600, 500, 0.05, 0.08); break;
    case 'jump': set('sine', 300, 600, 0.15, 0.08); break;
    case 'pop': set('sine', 400, 900, 0.08, 0.1); break;
    case 'bad': set('sawtooth', 200, 90, 0.3, 0.08); break;
    case 'whistle': set('sine', 2400, 2600, 0.5, 0.06); break;
    case 'goal': case 'win': {
      set('square', 520, 1040, 0.6, 0.08);
      const o2 = c.createOscillator(); const g2 = c.createGain(); o2.connect(g2); g2.connect(c.destination);
      o2.type = 'square'; o2.frequency.setValueAtTime(660, t + 0.15); g2.gain.setValueAtTime(0.0001, t); g2.gain.setValueAtTime(0.07, t + 0.15);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.8); o2.start(t); o2.stop(t + 0.8);
      break;
    }
  }
}

// Stadium crowd ambience (filtered noise)
let crowd: { src: AudioBufferSourceNode; g: GainNode } | null = null;
export function crowdAmbience(on: boolean, level = 0.04) {
  const c = ctx(); if (!c) return;
  if (!on || !getState().settings.music) { if (crowd) { crowd.src.stop(); crowd = null; } return; }
  if (crowd) { crowd.g.gain.value = level; return; }
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6;
  const g = c.createGain(); g.gain.value = level;
  src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  crowd = { src, g };
}
