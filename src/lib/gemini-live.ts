export interface GeminiTokenUsage {
  input: number;
  output: number;
  total: number;
}

interface LiveUsageMetadata {
  promptTokenCount?: number;
  responseTokenCount?: number;
  totalTokenCount?: number;
}

interface LiveCallbacks {
  ready(): void;
  error(message: string): void;
  input(text: string, phase: string): void;
  output(text: string): void;
  speaking(active: boolean): void;
  complete(): void;
  phase(): string;
  interrupted?(): void;
  micLevel?(rms: number): void;
  usage?(tokens: GeminiTokenUsage): void;
}

interface TokenPayload {
  token: string;
  setup: unknown;
  expiresAt: number;
}

const TOKEN_TTL_MS = 45000;
const INITIAL_BUFFER_SEC = 0.28;
const MAX_BUFFER_WAIT_MS = 320;

const tokenCache: Partial<Record<"mock" | "practice", TokenPayload>> = {};
const tokenInFlight: Partial<Record<"mock" | "practice", Promise<TokenPayload | null>>> = {};

async function fetchToken(mock: boolean, signal?: AbortSignal): Promise<TokenPayload> {
  const response = await fetch("/api/gemini-live-token?mode=" + (mock ? "mock" : "practice"), {
    method: "POST",
    signal,
  });
  if (!response.ok) throw new Error("Gemini Live tokenini olish imkoni bo‘lmadi.");
  const data = (await response.json()) as { token: string; setup: unknown };
  return { token: data.token, setup: data.setup, expiresAt: Date.now() + TOKEN_TTL_MS };
}

export function prefetchLiveToken(mock: boolean): void {
  const key = mock ? "mock" : "practice";
  const cached = tokenCache[key];
  if (cached && cached.expiresAt > Date.now()) return;
  if (tokenInFlight[key]) return;
  tokenInFlight[key] = fetchToken(mock)
    .then((payload) => {
      tokenCache[key] = payload;
      return payload;
    })
    .catch(() => null)
    .finally(() => {
      delete tokenInFlight[key];
    });
}

async function consumeLiveToken(mock: boolean, signal: AbortSignal): Promise<{ token: string; setup: unknown }> {
  const key = mock ? "mock" : "practice";
  const cached = tokenCache[key];
  if (cached && cached.expiresAt > Date.now()) {
    delete tokenCache[key];
    setTimeout(() => prefetchLiveToken(mock), 200);
    return { token: cached.token, setup: cached.setup };
  }
  if (tokenInFlight[key]) {
    const awaited = await tokenInFlight[key];
    if (awaited && awaited.expiresAt > Date.now()) {
      delete tokenCache[key];
      setTimeout(() => prefetchLiveToken(mock), 200);
      return { token: awaited.token, setup: awaited.setup };
    }
  }
  const fresh = await fetchToken(mock, signal);
  return { token: fresh.token, setup: fresh.setup };
}

function encodeBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export class GeminiLive {
  private captureAudio = new AudioContext();
  private playbackAudio = new AudioContext({ sampleRate: 24000 });
  private socket?: WebSocket;
  private mic?: MediaStream;
  private micSource?: MediaStreamAudioSourceNode;
  private capture?: AudioWorkletNode;
  private muteGain?: GainNode;
  private sources = new Set<AudioBufferSourceNode>();
  private pendingBuffers: AudioBuffer[] = [];
  private pendingDuration = 0;
  private buffering = true;
  private flushTimer?: ReturnType<typeof setTimeout>;
  private nextPlay = 0;
  private closed = false;
  private ready = false;
  private abort = new AbortController();
  private candidatePhase = "";
  private candidateDone?: () => void;
  private ending?: Promise<void>;
  private turnComplete = false;
  private timeout?: ReturnType<typeof setTimeout>;
  private completedUsage: GeminiTokenUsage = { input: 0, output: 0, total: 0 };
  private currentUsage: GeminiTokenUsage = { input: 0, output: 0, total: 0 };

  constructor(private mock: boolean, private events: LiveCallbacks) {}

  async start() {
    try {
      const [, , stream, , tokenData] = await Promise.all([
        this.captureAudio.resume(),
        this.playbackAudio.resume(),
        navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        }),
        this.captureAudio.audioWorklet.addModule("/audio/live-pcm.js"),
        consumeLiveToken(this.mock, this.abort.signal),
      ]);

      if (this.closed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.mic = stream;
      const { token, setup } = tokenData;
      const ws = new WebSocket(
        "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=" +
          encodeURIComponent(token)
      );
      this.socket = ws;
      ws.binaryType = "arraybuffer";
      this.timeout = setTimeout(() => this.fail("Gemini Live ulanish vaqti tugadi."), 15000);
      ws.onopen = () => this.send({ setup });
      ws.onmessage = ({ data }) => {
        if (this.closed) return;
        try {
          const packet = JSON.parse(typeof data === "string" ? data : new TextDecoder().decode(data));
          if (packet.usageMetadata) this.updateUsage(packet.usageMetadata);
          if (packet.serverContent?.turnComplete) {
            this.completedUsage = this.sessionUsage();
            this.currentUsage = { input: 0, output: 0, total: 0 };
          }
          if (packet.setupComplete && !this.ready) {
            clearTimeout(this.timeout);
            this.ready = true;
            if (this.captureAudio.state === "suspended") {
              void this.captureAudio.resume();
            }
            this.micSource = this.captureAudio.createMediaStreamSource(stream);
            this.capture = new AudioWorkletNode(this.captureAudio, "live-pcm");
            this.muteGain = this.captureAudio.createGain();
            this.muteGain.gain.value = 0;
            this.micSource.connect(this.capture);
            this.capture.connect(this.muteGain);
            this.muteGain.connect(this.captureAudio.destination);
            this.capture.port.onmessage = ({ data: payload }) => {
              const { pcm, rms } = payload as { pcm: ArrayBuffer; rms: number };
              this.events.micLevel?.(rms);
              this.sendAudio(pcm);
            };
            this.events.ready();
          }
          const content = packet.serverContent;
          if (!content) return;
          if (content.interrupted) {
            this.clearPlayback();
            this.events.interrupted?.();
          }
          if (content.inputTranscription?.text) {
            this.events.input(content.inputTranscription.text, this.candidatePhase);
          }
          if (!this.candidatePhase) {
            if (content.outputTranscription?.text) {
              this.events.output(content.outputTranscription.text);
            }
            for (const part of content.modelTurn?.parts || []) {
              const audio = part.inlineData;
              if (audio?.mimeType.startsWith("audio/pcm")) {
                this.play(audio.data, Number(/rate=(\d+)/.exec(audio.mimeType)?.[1] || 24000));
              }
            }
          }
          if (content.turnComplete) {
            if (this.candidatePhase) {
              this.candidatePhase = "";
              this.candidateDone?.();
              this.candidateDone = undefined;
              this.ending = undefined;
            } else {
              this.turnComplete = true;
              if (this.pendingBuffers.length > 0) {
                this.flushPendingBuffers();
              }
              this.finishPlayback();
            }
          }
        } catch {
          this.fail("Gemini Live audio javobini o‘qib bo‘lmadi.");
        }
      };
      ws.onerror = () => this.fail("Gemini Live bilan aloqa o‘rnatilmadi.");
      ws.onclose = (event) => {
        console.warn("Gemini Live WebSocket closed:", event.code, event.reason);
        this.fail("Gemini Live seansi yopildi. Qayta ulaning.");
      };
    } catch (error) {
      this.fail(error instanceof Error ? error.message : "Mikrofon yoki Gemini Live bilan ulanishda xato.");
    }
  }

  private send(packet: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(packet));
  }

  private sessionUsage(): GeminiTokenUsage {
    return {
      input: this.completedUsage.input + this.currentUsage.input,
      output: this.completedUsage.output + this.currentUsage.output,
      total: this.completedUsage.total + this.currentUsage.total,
    };
  }

  private updateUsage(metadata: LiveUsageMetadata) {
    // Counts are snapshots for one generation. Replace partial updates, then
    // settle once at turnComplete so repeated snapshots cannot inflate totals.
    const count = (value: number | undefined, fallback: number) =>
      typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.trunc(value) : fallback;
    const input = count(metadata.promptTokenCount, this.currentUsage.input);
    const output = count(metadata.responseTokenCount, this.currentUsage.output);
    this.currentUsage = {
      input,
      output,
      total: count(metadata.totalTokenCount, input + output),
    };
    this.events.usage?.(this.sessionUsage());
  }

  text(text: string) {
    if (!this.ready || this.closed) return;
    this.turnComplete = false;
    this.buffering = true;
    this.send({ realtimeInput: { text } });
  }

  private sendAudio(frame: ArrayBuffer) {
    if (this.closed || !this.ready || this.ending) return;
    if (this.mock) {
      const phase = this.events.phase();
      if (!phase.endsWith("_speak")) return;
      if (!this.candidatePhase) {
        this.candidatePhase = phase;
        this.send({ realtimeInput: { activityStart: {} } });
      }
    }
    this.send({
      realtimeInput: {
        audio: {
          mimeType: "audio/pcm;rate=16000",
          data: encodeBase64(frame),
        },
      },
    });
  }

  finishAnswer() {
    if (!this.candidatePhase) return Promise.resolve();
    if (!this.ending) {
      this.ending = new Promise<void>((resolve) => {
        this.candidateDone = resolve;
      });
      this.send({ realtimeInput: { activityEnd: {} } });
      this.timeout = setTimeout(() => this.fail("Gemini Live transkriptni yakunlamadi."), 15000);
      this.ending.then(() => clearTimeout(this.timeout));
    }
    return this.ending;
  }

  private scheduleBuffer(buffer: AudioBuffer) {
    const source = this.playbackAudio.createBufferSource();
    source.buffer = buffer;
    source.connect(this.playbackAudio.destination);
    this.sources.add(source);
    this.events.speaking(true);
    const start = Math.max(this.nextPlay, this.playbackAudio.currentTime);
    this.nextPlay = start + buffer.duration;
    source.onended = () => {
      this.sources.delete(source);
      source.disconnect();
      this.finishPlayback();
    };
    source.start(start);
  }

  private flushPendingBuffers() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
    this.buffering = false;
    if (!this.pendingBuffers.length || this.closed) {
      this.pendingBuffers = [];
      this.pendingDuration = 0;
      return;
    }
    if (this.nextPlay < this.playbackAudio.currentTime + 0.04) {
      this.nextPlay = this.playbackAudio.currentTime + 0.04;
    }
    const queue = this.pendingBuffers;
    this.pendingBuffers = [];
    this.pendingDuration = 0;
    for (const buf of queue) {
      this.scheduleBuffer(buf);
    }
  }

  private play(data: string, rate: number) {
    if (this.playbackAudio.state === "suspended") {
      void this.playbackAudio.resume();
    }
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const pcm = new Int16Array(bytes.buffer);
    if (!pcm.length) return;
    const buffer = this.playbackAudio.createBuffer(1, pcm.length, rate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;

    if (!this.buffering && this.nextPlay < this.playbackAudio.currentTime - 0.02) {
      this.buffering = true;
    }

    if (this.buffering) {
      this.pendingBuffers.push(buffer);
      this.pendingDuration += buffer.duration;
      if (!this.flushTimer) {
        this.flushTimer = setTimeout(() => this.flushPendingBuffers(), MAX_BUFFER_WAIT_MS);
      }
      if (this.pendingDuration >= INITIAL_BUFFER_SEC || this.turnComplete) {
        this.flushPendingBuffers();
      }
      return;
    }

    this.scheduleBuffer(buffer);
  }

  private finishPlayback() {
    if (!this.closed && this.turnComplete && !this.sources.size && !this.pendingBuffers.length) {
      this.turnComplete = false;
      this.buffering = true;
      this.events.speaking(false);
      this.events.complete();
    }
  }

  clearPlayback() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
    this.pendingBuffers = [];
    this.pendingDuration = 0;
    this.buffering = true;
    for (const s of this.sources) {
      s.onended = null;
      s.stop();
      s.disconnect();
    }
    this.sources.clear();
    this.nextPlay = 0;
    this.events.speaking(false);
  }

  private fail(message: string) {
    if (this.closed) return;
    this.close();
    this.events.error(message);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.timeout);
    this.abort.abort();
    this.candidateDone?.();
    this.clearPlayback();
    this.micSource?.disconnect();
    this.capture?.disconnect();
    this.muteGain?.disconnect();
    this.capture?.port.close();
    this.mic?.getTracks().forEach((t) => t.stop());
    this.socket?.close();
    void this.captureAudio.close();
    void this.playbackAudio.close();
  }
}
