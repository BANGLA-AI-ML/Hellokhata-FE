"use client";
import Ajv from "ajv";
import type { SchemaCompiler } from "../types/ai-integration/generic-tool.contract";
import { useSessionStore } from "../stores/sessionStore";
import { useBranchStore } from "../stores/branchStore";
import { WEB_API_BASE_URL, WEB_API_ORIGIN } from "../lib/api-url";
import { fetchWithSessionRefresh } from "./ai-v2.auth";

const validator = new Ajv({
  allErrors: false,
  coerceTypes: false,
  useDefaults: false,
  removeAdditional: false,
});
export const compileBrowserContract: SchemaCompiler = (schema) => {
  const validate = validator.compile(schema);
  return (value: unknown) => validate(value) === true;
};

/** Public STT proxy only: browser never receives the AI engine API key.
 * For BASIC_SHOP mode, posts to /ai/v2/speech-to-text with x-app-mode header.
 * Explicit Send always submits reviewed text. */
export async function transcribeRecordedAudio(
  audio: Blob,
  signal: AbortSignal,
  appMode?: "BASIC_SHOP" | "ERP",
): Promise<string> {
  if (!audio.size || audio.size > 25 * 1024 * 1024)
    throw new Error("INVALID_AUDIO_SIZE");
  const session = useSessionStore.getState();
  if (!session.isAuthenticated && !session.token) throw new Error("AUTH_REQUIRED");
  const branch = useBranchStore.getState().currentBranchId;
  const body = new FormData();
  const mime = audio.type.split(";")[0];
  const suffix =
    mime === "audio/ogg"
      ? "ogg"
      : mime === "audio/mpeg"
        ? "mp3"
        : mime === "audio/wav"
          ? "wav"
          : "webm";
  body.append("file", new File([audio], "recording." + suffix, { type: mime }));
  body.append("language", "bn-BD");
  const endpoint =
    appMode === "BASIC_SHOP" ? "/ai/v2/speech-to-text" : "/ai/speech-to-text";
  const response = await fetchWithSessionRefresh(
    WEB_API_BASE_URL.replace(/\/$/, "") + endpoint,
    {
      method: "POST",
      headers: {
        ...(session.token ? { Authorization: "Bearer " + session.token } : {}),
        ...(appMode === "BASIC_SHOP" ? { "x-app-mode": "basic-shop" } : {}),
        ...(branch === undefined ? {} : { "x-branch-id": branch ?? "" }),
      },
      body,
      signal,
    },
  );
  if (!response.ok) throw new Error("STT_REQUEST_FAILED_" + response.status);
  const reader = response.body?.getReader();
  if (!reader) throw new Error("EMPTY_STT_RESPONSE");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 65536) {
        await reader.cancel();
        throw new Error("STT_RESPONSE_TOO_LARGE");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const raw: unknown = JSON.parse(new TextDecoder().decode(bytes));
  if (
    !raw ||
    typeof raw !== "object" ||
    !("success" in raw) ||
    raw.success !== true ||
    !("data" in raw) ||
    !raw.data ||
    typeof raw.data !== "object" ||
    !("transcript" in raw.data) ||
    typeof raw.data.transcript !== "string" ||
    !raw.data.transcript.trim() ||
    [...raw.data.transcript].length > 4000
  )
    throw new Error("INVALID_STT_RESPONSE");
  return raw.data.transcript.trim();
}

export function createRecordedAudio(
  onAudio: (audio: Blob) => void,
  onError: (code: string) => void,
) {
  let recorder: MediaRecorder | undefined,
    stream: MediaStream | undefined,
    timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0,
    disposed = false,
    starting = false;
  const cleanup = () => {
    if (timer) clearTimeout(timer);
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
  };
  return {
    async start() {
      if (starting || recorder) throw new Error("RECORDING_ALREADY_STARTED");
      starting = true;
      try {
        const current = ++generation;
        if (
          disposed ||
          !navigator.mediaDevices?.getUserMedia ||
          typeof MediaRecorder === "undefined"
        )
          throw new Error("AUDIO_RECORDING_UNAVAILABLE");
        const captured = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (disposed || current !== generation) {
          captured.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = captured;
        const mimeType = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/ogg;codecs=opus",
        ].find((mime) => MediaRecorder.isTypeSupported(mime));
        if (!mimeType) {
          cleanup();
          throw new Error("SUPPORTED_AUDIO_FORMAT_UNAVAILABLE");
        }
        recorder = new MediaRecorder(captured, { mimeType });
        const chunks: Blob[] = [];
        let size = 0,
          rejected = false;
        recorder.ondataavailable = (event) => {
          if (!event.data.size || rejected) return;
          size += event.data.size;
          if (size > 25 * 1024 * 1024) {
            rejected = true;
            recorder?.stop();
            cleanup();
            if (!disposed && current === generation) onError("AUDIO_TOO_LARGE");
            return;
          }
          chunks.push(event.data);
        };
        recorder.onerror = () => {
          rejected = true;
          const failedRecorder = recorder;
          cleanup();
          recorder = undefined;
          if (failedRecorder?.state === "recording") failedRecorder.stop();
          if (!disposed && current === generation) onError("RECORDING_FAILED");
        };
        recorder.onstop = () => {
          if (current !== generation) {
            captured.getTracks().forEach((track) => track.stop());
            return;
          }
          cleanup();
          recorder = undefined;
          if (!rejected && !disposed && current === generation)
            onAudio(new Blob(chunks, { type: mimeType.split(";")[0] }));
        };
        recorder.start(1000);
        timer = setTimeout(() => {
          if (recorder?.state === "recording") recorder.stop();
        }, 120000);
      } catch (failure) {
        cleanup();
        recorder = undefined;
        throw failure;
      } finally {
        starting = false;
      }
    },
    stop() {
      if (recorder?.state === "recording") recorder.stop();
    },
    cancel() {
      generation++;
      const activeRecorder = recorder;
      recorder = undefined;
      if (activeRecorder?.state === "recording") activeRecorder.stop();
      cleanup();
    },
    dispose() {
      disposed = true;
      generation++;
      if (recorder?.state === "recording") recorder.stop();
      cleanup();
    },
  };
}

export type WebLiveSpeechEvent =
  | { type: "interim" | "final"; text: string }
  | { type: "error"; code: string };

export interface WebLiveSpeechStream {
  sendPcmChunk(data: ArrayBuffer): boolean;
  finish(): void;
  cancel(): void;
  waitForFinal(timeoutMs: number): Promise<string | null>;
  close(): void;
}

const TARGET_SAMPLE_RATE = 16000;
const PCM_FRAME_SAMPLES = 1600; // 100 ms @ 16 kHz (3,200 bytes int16 mono)
const WORKLET_PROCESSOR_NAME = "hk-fe-pcm-capture";
const WORKLET_SOURCE = `
class HkFePcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      this.port.postMessage(new Float32Array(input[0]));
    }
    return true;
  }
}
registerProcessor("${WORKLET_PROCESSOR_NAME}", HkFePcmCaptureProcessor);
`;

function downsampleFloat32ToPcm16(
  chunk: Float32Array,
  inputSampleRate: number,
): Int16Array {
  const ratio =
    inputSampleRate > TARGET_SAMPLE_RATE
      ? inputSampleRate / TARGET_SAMPLE_RATE
      : 1;
  const outLength = Math.max(1, Math.floor(chunk.length / ratio));
  const out = new Int16Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(chunk.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, chunk[srcIdx] ?? 0));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out;
}

function encodeChunksToWavBlob(
  chunks: Float32Array[],
  inputSampleRate: number,
): Blob {
  let totalLen = 0;
  for (const chunk of chunks) totalLen += chunk.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  const ratio =
    inputSampleRate > TARGET_SAMPLE_RATE
      ? inputSampleRate / TARGET_SAMPLE_RATE
      : 1;
  const outLength = Math.max(1, Math.floor(merged.length / ratio));
  const outRate =
    inputSampleRate > TARGET_SAMPLE_RATE ? TARGET_SAMPLE_RATE : inputSampleRate;
  const buffer = new ArrayBuffer(44 + outLength * 2);
  const view = new DataView(buffer);
  const writeStr = (pos: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(pos + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + outLength * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, outRate, true);
  view.setUint32(28, outRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, outLength * 2, true);
  let pos = 44;
  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(merged.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, merged[srcIdx] ?? 0));
    view.setInt16(
      pos,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true,
    );
    pos += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}

export async function openWebSpeechStream(
  language: "bn" | "en",
  onEvent: (event: WebLiveSpeechEvent) => void,
  signal?: AbortSignal,
): Promise<WebLiveSpeechStream> {
  if (signal?.aborted) throw new Error("REQUEST_CANCELLED");
  const session = useSessionStore.getState();
  if (!session.isAuthenticated && !session.token) throw new Error("AUTH_REQUIRED");
  const branch = useBranchStore.getState().currentBranchId;
  const headers: Record<string, string> = {
    ...(session.token ? { Authorization: "Bearer " + session.token } : {}),
    "Content-Type": "application/json",
    "x-app-mode": "basic-shop",
  };
  if (typeof branch === "string" && branch.trim()) {
    headers["x-branch-id"] = branch.trim();
  }
  const response = await fetchWithSessionRefresh(
    WEB_API_BASE_URL.replace(/\/$/, "") + "/ai/v2/speech-to-text/ticket",
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        language: language === "bn" ? "bn-BD" : "en-US",
      }),
      signal,
    },
  );
  const rawText = await response.text().catch(() => "");
  let raw: unknown = null;
  try {
    raw = rawText ? JSON.parse(rawText) : null;
  } catch {
    raw = null;
  }
  const envelope =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const data =
    envelope?.data && typeof envelope.data === "object"
      ? (envelope.data as Record<string, unknown>)
      : null;
  if (
    !response.ok ||
    envelope?.success !== true ||
    typeof data?.ticket !== "string" ||
    data.wsPath !== "/api/ai/v2/speech-to-text/stream"
  ) {
    throw new Error(
      response.status === 401 ? "AUTH_REQUIRED" : "LIVE_STT_TICKET_FAILED",
    );
  }
  const wsBase =
    WEB_API_ORIGIN ||
    (typeof window !== "undefined"
      ? window.location.origin
      : "http://127.0.0.1:8000");
  const wsUrl = new URL(data.wsPath as string, wsBase);
  wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
  wsUrl.searchParams.set("ticket", data.ticket as string);
  const socket = new WebSocket(wsUrl.toString());
  let ready = false,
    closed = false,
    failed = false,
    finalText: string | null = null;
  let finalWaiter: ((value: string | null) => void) | null = null;
  let readyResolve!: () => void,
    readyReject!: (error: Error) => void;
  const readyPromise = new Promise<void>((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  const readyTimer = setTimeout(() => {
    readyReject(new Error("LIVE_STT_READY_TIMEOUT"));
    socket.close();
  }, 7000);
  const settleFinal = (value: string | null) => {
    if (finalWaiter) {
      const waiter = finalWaiter;
      finalWaiter = null;
      waiter(value);
    }
  };
  const abortHandler = () => {
    clearTimeout(readyTimer);
    failed = true;
    readyReject(new Error("REQUEST_CANCELLED"));
    settleFinal(null);
    try {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "cancel", v: "1" }));
      }
    } catch {}
    socket.close();
  };
  signal?.addEventListener("abort", abortHandler, { once: true });
  socket.onmessage = (message) => {
    let event: unknown;
    try {
      event = JSON.parse(
        typeof message.data === "string" ? message.data : String(message.data),
      );
    } catch {
      clearTimeout(readyTimer);
      failed = true;
      onEvent({ type: "error", code: "LIVE_STT_INVALID_EVENT" });
      readyReject(new Error("LIVE_STT_INVALID_EVENT"));
      settleFinal(null);
      socket.close();
      return;
    }
    if (!event || typeof event !== "object") return;
    const payload = event as Record<string, unknown>;
    if (payload.type === "ready") {
      clearTimeout(readyTimer);
      if (payload.provider !== "gemini-live") {
        failed = true;
        readyReject(new Error("LIVE_STT_NOT_ENABLED"));
        settleFinal(null);
        socket.close();
        return;
      }
      ready = true;
      readyResolve();
      return;
    }
    if (payload.type === "interim" && typeof payload.text === "string") {
      onEvent({ type: "interim", text: payload.text.slice(0, 4000) });
      return;
    }
    if (payload.type === "final" && typeof payload.text === "string") {
      const text = payload.text.trim();
      if (!text || [...text].length > 4000) {
        failed = true;
        onEvent({ type: "error", code: "INVALID_STT_RESPONSE" });
        settleFinal(null);
        return;
      }
      finalText = text;
      onEvent({ type: "final", text });
      settleFinal(text);
      return;
    }
    if (payload.type === "error") {
      clearTimeout(readyTimer);
      failed = true;
      const code =
        typeof payload.code === "string"
          ? payload.code.slice(0, 80)
          : "LIVE_STT_ERROR";
      onEvent({ type: "error", code });
      readyReject(new Error(code));
      settleFinal(null);
    }
  };
  socket.onerror = () => {
    clearTimeout(readyTimer);
    failed = true;
    onEvent({ type: "error", code: "LIVE_STT_SOCKET_ERROR" });
    readyReject(new Error("LIVE_STT_SOCKET_ERROR"));
    settleFinal(null);
  };
  socket.onclose = () => {
    clearTimeout(readyTimer);
    closed = true;
    signal?.removeEventListener("abort", abortHandler);
    if (!ready) readyReject(new Error("LIVE_STT_CLOSED_BEFORE_READY"));
    if (!finalText && !failed)
      onEvent({ type: "error", code: "LIVE_STT_CLOSED" });
    settleFinal(finalText);
  };
  try {
    await readyPromise;
  } catch (error) {
    clearTimeout(readyTimer);
    signal?.removeEventListener("abort", abortHandler);
    socket.close();
    throw error;
  }
  if (signal?.aborted || !ready) {
    clearTimeout(readyTimer);
    signal?.removeEventListener("abort", abortHandler);
    socket.close();
    throw new Error("REQUEST_CANCELLED");
  }
  return {
    sendPcmChunk(data) {
      if (
        !ready ||
        closed ||
        failed ||
        socket.readyState !== WebSocket.OPEN ||
        data.byteLength === 0 ||
        data.byteLength % 2 !== 0 ||
        data.byteLength > 64 * 1024
      ) {
        return false;
      }
      try {
        socket.send(data);
        return true;
      } catch {
        failed = true;
        settleFinal(null);
        return false;
      }
    },
    finish() {
      if (!ready || closed || failed || socket.readyState !== WebSocket.OPEN) {
        failed = true;
        settleFinal(null);
        return;
      }
      try {
        socket.send(JSON.stringify({ type: "finish", v: "1" }));
      } catch {
        failed = true;
        settleFinal(null);
      }
    },
    cancel() {
      if (closed) return;
      closed = true;
      failed = true;
      signal?.removeEventListener("abort", abortHandler);
      settleFinal(null);
      try {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: "cancel", v: "1" }));
        }
      } catch {}
      try {
        socket.close();
      } catch {}
    },
    waitForFinal(timeoutMs) {
      if (finalText) return Promise.resolve(finalText);
      if (failed || closed) return Promise.resolve(null);
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          finalWaiter = null;
          resolve(null);
        }, timeoutMs);
        finalWaiter = (value) => {
          clearTimeout(timer);
          resolve(value);
        };
      });
    },
    close() {
      if (closed) return;
      closed = true;
      failed = true;
      signal?.removeEventListener("abort", abortHandler);
      settleFinal(finalText);
      socket.close();
    },
  };
}

export function createLivePcmAudio(
  onPcmFrame: (frame: ArrayBuffer) => void,
  onFinished: (wavFallback: Blob) => void,
  onError: (code: string) => void,
) {
  let stream: MediaStream | undefined,
    audioCtx: AudioContext | undefined,
    worklet: AudioWorkletNode | undefined,
    processor: ScriptProcessorNode | undefined,
    source: MediaStreamAudioSourceNode | undefined,
    muteGain: GainNode | undefined,
    timer: ReturnType<typeof setTimeout> | undefined;
  let chunks: Float32Array[] = [];
  let pending: number[] = [];
  let sampleRate = TARGET_SAMPLE_RATE;
  let active = false;
  let disposed = false;

  const pushChunk = (chunk: Float32Array) => {
    if (!active) return;
    chunks.push(chunk);
    const pcm = downsampleFloat32ToPcm16(chunk, sampleRate);
    for (let i = 0; i < pcm.length; i++) {
      pending.push(pcm[i]!);
    }
    while (pending.length >= PCM_FRAME_SAMPLES) {
      const frame = Int16Array.from(pending.splice(0, PCM_FRAME_SAMPLES));
      onPcmFrame(frame.buffer);
    }
    if (pending.length > TARGET_SAMPLE_RATE * 2) {
      pending.splice(0, pending.length - TARGET_SAMPLE_RATE * 2);
    }
  };

  const cleanup = () => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (worklet) {
      try {
        worklet.port.onmessage = null;
        worklet.disconnect();
      } catch {}
      worklet = undefined;
    }
    if (processor) {
      try {
        processor.disconnect();
      } catch {}
      processor.onaudioprocess = null;
      processor = undefined;
    }
    if (source) {
      try {
        source.disconnect();
      } catch {}
      source = undefined;
    }
    if (muteGain) {
      try {
        muteGain.disconnect();
      } catch {}
      muteGain = undefined;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = undefined;
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      stream = undefined;
    }
  };

  return {
    async start() {
      if (active) throw new Error("RECORDING_ALREADY_STARTED");
      const AudioCtx =
        typeof window !== "undefined"
          ? window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext
          : undefined;
      if (disposed || !navigator.mediaDevices?.getUserMedia || !AudioCtx) {
        throw new Error("AUDIO_RECORDING_UNAVAILABLE");
      }
      const captured = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (disposed) {
        captured.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = captured;
      chunks = [];
      pending = [];
      const ctx = new AudioCtx();
      audioCtx = ctx;
      sampleRate = ctx.sampleRate;
      const src = ctx.createMediaStreamSource(captured);
      source = src;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      muteGain = gain;
      let attachedWorklet = false;
      if (typeof AudioWorkletNode !== "undefined" && Boolean(ctx.audioWorklet)) {
        let moduleUrl = "";
        try {
          moduleUrl = URL.createObjectURL(
            new Blob([WORKLET_SOURCE], { type: "application/javascript" }),
          );
          await ctx.audioWorklet.addModule(moduleUrl);
          if (disposed) {
            cleanup();
            return;
          }
          const node = new AudioWorkletNode(ctx, WORKLET_PROCESSOR_NAME, {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            channelCount: 1,
          });
          node.port.onmessage = (ev: MessageEvent<Float32Array>) => {
            if (ev.data && ev.data.length > 0) pushChunk(ev.data);
          };
          worklet = node;
          src.connect(node);
          node.connect(gain);
          gain.connect(ctx.destination);
          attachedWorklet = true;
        } catch {
          // Fall back to ScriptProcessorNode if AudioWorklet is blocked.
        } finally {
          if (moduleUrl) URL.revokeObjectURL(moduleUrl);
        }
      }
      if (!attachedWorklet) {
        const proc = ctx.createScriptProcessor(4096, 1, 1);
        processor = proc;
        proc.onaudioprocess = (ev) => {
          pushChunk(new Float32Array(ev.inputBuffer.getChannelData(0)));
        };
        src.connect(proc);
        proc.connect(gain);
        gain.connect(ctx.destination);
      }
      active = true;
      timer = setTimeout(() => {
        if (active) {
          this.stop();
        }
      }, 120000);
    },
    stop() {
      if (!active) return;
      active = false;
      if (pending.length > 0) {
        const tail = Int16Array.from(pending.splice(0, pending.length));
        onPcmFrame(tail.buffer);
      }
      const capturedChunks = chunks;
      const capturedRate = sampleRate;
      chunks = [];
      pending = [];
      cleanup();
      if (!disposed) {
        try {
          onFinished(encodeChunksToWavBlob(capturedChunks, capturedRate));
        } catch {
          onError("RECORDING_FAILED");
        }
      }
    },
    cancel() {
      active = false;
      chunks = [];
      pending = [];
      cleanup();
    },
    dispose() {
      disposed = true;
      active = false;
      chunks = [];
      pending = [];
      cleanup();
    },
  };
}
