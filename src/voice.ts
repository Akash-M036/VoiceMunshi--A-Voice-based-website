import { LANG_TAG } from './catalog';
import type { Lang, VoicePrint } from './types';

type RecResult = { transcript: string; confidence: number };
type RecEvent = { results: ArrayLike<{ 0: RecResult; isFinal: boolean }> };
type RecError = { error: string };
type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: RecEvent) => void) | null;
  onerror: ((ev: RecError) => void) | null;
  onend: (() => void) | null;
};

function recognition(): Rec | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function autoCorrelate(buf: Float32Array, sampleRate: number): number {
  const size = buf.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.02) return -1;
  const corr = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) corr[i] += buf[j] * buf[j + i];
  }
  let d = 0;
  while (d < size - 1 && corr[d] > corr[d + 1]) d++;
  let max = -1;
  let at = -1;
  for (let i = d; i < size; i++) {
    if (corr[i] > max) {
      max = corr[i];
      at = i;
    }
  }
  if (at <= 0) return -1;
  const pitch = sampleRate / at;
  if (pitch < 70 || pitch > 400) return -1;
  return pitch;
}

function centroid(freq: Uint8Array, sampleRate: number): number {
  let num = 0;
  let den = 0;
  const bin = sampleRate / 2 / freq.length;
  for (let i = 0; i < freq.length; i++) {
    num += i * bin * freq[i];
    den += freq[i];
  }
  return den ? num / den : 0;
}

async function collectVoice(shouldStop: () => boolean, maxMs: number): Promise<VoicePrint | null> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true },
  });
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const time = new Float32Array(analyser.fftSize);
  const freq = new Uint8Array(analyser.frequencyBinCount);
  const pitches: number[] = [];
  const centroids: number[] = [];
  const started = performance.now();
  return new Promise((resolve) => {
    const timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(time);
      const pitch = autoCorrelate(time, ctx.sampleRate);
      analyser.getByteFrequencyData(freq);
      const center = centroid(freq, ctx.sampleRate);
      if (pitch > 0) pitches.push(pitch);
      if (center > 0) centroids.push(center);
      if (shouldStop() || performance.now() - started > maxMs) {
        window.clearInterval(timer);
        stream.getTracks().forEach((track) => track.stop());
        void ctx.close();
        if (pitches.length < 4) resolve(null);
        else resolve({ pitch: median(pitches), centroid: median(centroids) });
      }
    }, 90);
  });
}

export function voiceMatches(print: VoicePrint, sample: VoicePrint): boolean {
  if (!print.pitch || !sample.pitch) return true;
  const pitchRatio = sample.pitch / print.pitch;
  const toneRatio = sample.centroid && print.centroid ? sample.centroid / print.centroid : 1;
  return pitchRatio > 0.72 && pitchRatio < 1.38 && toneRatio > 0.62 && toneRatio < 1.6;
}

export async function enrollVoice(): Promise<VoicePrint | null> {
  return collectVoice(() => false, 2800);
}

export async function listenOnce(
  lang: Lang,
  print: VoicePrint | null,
  onlyOwner: boolean,
): Promise<{ text: string; confidence: number; owner: boolean }> {
  const rec = recognition();
  if (!rec) throw new Error('no-speech-api');
  window.speechSynthesis?.cancel();
  let stop = false;
  const sampled = print && onlyOwner
    ? collectVoice(() => stop, 9000).catch(() => null)
    : Promise.resolve(null);
  rec.lang = LANG_TAG[lang];
  rec.continuous = false;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  try {
    const heard = await new Promise<{ text: string; confidence: number }>((resolve, reject) => {
      let settled = false;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        fn();
      };
      const timer = window.setTimeout(() => finish(() => reject(new Error('no-speech'))), 8000);
      rec.onresult = (ev) => {
        const res = ev.results[ev.results.length - 1];
        finish(() => resolve({ text: res[0]?.transcript || '', confidence: res[0]?.confidence || 0 }));
      };
      rec.onerror = (ev) => finish(() => reject(new Error(ev.error || 'speech')));
      rec.onend = () => window.setTimeout(() => finish(() => reject(new Error('no-speech'))), 250);
      try {
        rec.start();
      } catch (err) {
        finish(() => reject(err instanceof Error ? err : new Error('speech')));
      }
    });
    stop = true;
    const sample = await sampled;
    const owner = !onlyOwner || !print || Boolean(sample && voiceMatches(print, sample));
    return { ...heard, owner };
  } catch (err) {
    stop = true;
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
    throw err;
  }
}

export function speak(text: string, lang: Lang, rate = 0.92) {
  if (!text || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = LANG_TAG[lang];
  utterance.rate = rate;
  window.setTimeout(() => window.speechSynthesis.speak(utterance), 40);
}
