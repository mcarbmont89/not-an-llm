
import { Blob } from '@google/genai';

// --- Encoding ---

function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

// --- Decoding ---

export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


// --- Playback ---

let outputAudioContext: AudioContext | null = null;
let nextStartTime = 0;

function getOutputAudioContext(): AudioContext {
    if (!outputAudioContext || outputAudioContext.state === 'closed') {
        outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        nextStartTime = 0;
    }
    return outputAudioContext;
}

export async function playAudio(base64EncodedAudioString: string) {
  const ctx = getOutputAudioContext();
  const outputNode = ctx.createGain();
  outputNode.connect(ctx.destination);
  
  nextStartTime = Math.max(nextStartTime, ctx.currentTime);
  
  const audioBuffer = await decodeAudioData(
    decode(base64EncodedAudioString),
    ctx,
    24000,
    1,
  );

  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(outputNode);
  source.start(nextStartTime);
  nextStartTime += audioBuffer.duration;
}
