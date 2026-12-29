/**
 * Soft paper-and-felt sounds, made on the spot rather than shipped as files, and
 * the haptic that goes with each.
 */

import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { GameEvent } from './game';
import type { Settings } from './storage';

export function feedback(event: GameEvent, settings: Settings): void {
  if (settings.sounds) SOUNDS[event]();
  if (settings.haptics && Capacitor.isNativePlatform()) void HAPTICS[event]();
}

const HAPTICS: Record<GameEvent, () => Promise<void>> = {
  place: () => Haptics.impact({ style: ImpactStyle.Light }),
  slide: () => Haptics.impact({ style: ImpactStyle.Light }),
  mill: () => Haptics.impact({ style: ImpactStyle.Medium }),
  take: () => Haptics.impact({ style: ImpactStyle.Medium }),
  over: () => Haptics.notification({ type: NotificationType.Success }),
};

const SOUNDS: Record<GameEvent, () => void> = {
  place: () => {
    brush(0, 0.05, 1100, 0.5);
    tone(0, 150, 0.09, 0.35);
  },
  slide: () => {
    brush(0, 0.17, 1700, 0.22);
    tone(0.15, 150, 0.08, 0.25);
  },
  mill: () => {
    brush(0, 0.05, 1100, 0.5);
    tone(0.06, 392, 0.3, 0.14);
    tone(0.17, 523, 0.4, 0.14);
  },
  take: () => {
    brush(0, 0.12, 2400, 0.3);
    tone(0.02, 110, 0.12, 0.35);
  },
  over: () => {
    [392, 494, 587, 784].forEach((hz, i) => tone(i * 0.12, hz, 0.55, 0.13));
  },
};

let shared: AudioContext | null = null;

/** Only ever reached from a tap, which is what iOS requires before any sound. */
function audio(): AudioContext {
  shared ??= new AudioContext();
  // iOS suspends it for a phone call or when the app goes to the background.
  if (shared.state !== 'running') void shared.resume();
  return shared;
}

/** A breath of filtered noise: card on cloth. */
function brush(delay: number, length: number, hz: number, level: number): void {
  const ctx = audio();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: hz });
  source.connect(filter).connect(fade(ctx, delay, length, level));
  source.start(ctx.currentTime + delay);
}

/** A rounded note that dies away: a piece settling, or a small chime. */
function tone(delay: number, hz: number, length: number, level: number): void {
  const ctx = audio();
  const source = new OscillatorNode(ctx, { type: 'sine', frequency: hz });
  source.connect(fade(ctx, delay, length, level));
  source.start(ctx.currentTime + delay);
  source.stop(ctx.currentTime + delay + length);
}

function fade(
  ctx: AudioContext,
  delay: number,
  length: number,
  level: number,
): GainNode {
  const start = ctx.currentTime + delay;
  const gain = new GainNode(ctx, { gain: 0 });
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(ctx.destination);
  return gain;
}
