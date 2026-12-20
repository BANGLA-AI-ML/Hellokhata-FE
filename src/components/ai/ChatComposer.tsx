"use client";

import { useEffect, useRef } from "react";
import {
  ArrowUp,
  AudioLines,
  Loader2,
  Mic,
  Sparkles,
  Square,
} from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "@/lib/utils";

export function ChatComposer({
  text,
  onChange,
  onSend,
  onRecord,
  onStop,
  onCancel,
  disabled,
  audioState,
  recordingSeconds,
  transcript,
  liveInterim,
}: {
  text: string;
  onChange: (text: string) => void;
  onSend: () => void;
  onRecord: () => void;
  onStop: () => void;
  onCancel?: () => void;
  disabled: boolean;
  audioState: "IDLE" | "STARTING" | "RECORDING" | "TRANSCRIBING";
  recordingSeconds: number;
  transcript: boolean;
  liveInterim?: string;
}) {
  const input = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea to fit content naturally
  useEffect(() => {
    if (input.current) {
      input.current.style.height = "auto";
      input.current.style.height = `${Math.min(input.current.scrollHeight, 140)}px`;
    }
  }, [text]);

  const recording = audioState === "RECORDING";
  const pending = audioState === "STARTING" || audioState === "TRANSCRIBING";

  return (
    <div className="relative z-20 w-full px-4 sm:px-6 pb-3 sm:pb-5 pt-2 bg-gradient-to-t from-background via-background/95 to-transparent shrink-0">
      <div className="mx-auto w-full max-w-[800px]">
        {/* Recording or Transcription Live Status */}
        {audioState !== "IDLE" && (
          <div
            role="status"
            aria-live="polite"
            className="mb-2 flex flex-col items-center gap-1.5 animate-in fade-in slide-in-from-bottom-1 duration-200"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs">
              {recording ? (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
                  </span>
                  <AudioLines className="h-3.5 w-3.5 text-destructive animate-pulse" />
                  <span>
                    Recording ·{" "}
                    {String(Math.floor(recordingSeconds / 60)).padStart(2, "0")}
                    :{String(recordingSeconds % 60).padStart(2, "0")}
                  </span>
                  {onCancel && (
                    <button
                      type="button"
                      onClick={onCancel}
                      className="ml-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                      aria-label="Cancel voice recording"
                    >
                      Cancel
                    </button>
                  )}
                </>
              ) : (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  <span>
                    {audioState === "STARTING"
                      ? "Connecting to microphone…"
                      : "Transcribing your voice…"}
                  </span>
                </>
              )}
            </div>
            {recording && liveInterim && (
              <div className="w-full max-w-[680px] rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs text-foreground break-words">
                {liveInterim}
              </div>
            )}
          </div>
        )}

        {/* Transcript Ready Notification */}
        {transcript && audioState === "IDLE" && (
          <div className="mb-2 flex items-center justify-center animate-in fade-in duration-200">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary shadow-xs">
              <Sparkles className="h-3 w-3" />
              <span>Transcript ready — review or edit, then send.</span>
            </div>
          </div>
        )}

        {/* Floating Input Pill */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (
              !disabled &&
              audioState === "IDLE" &&
              text.trim() &&
              text.length <= 4000
            ) {
              onSend();
            }
          }}
          className="relative flex items-end gap-2 rounded-2xl sm:rounded-3xl border border-border/80 bg-card p-2 sm:p-2.5 shadow-lg hover:shadow-xl transition-all duration-200 outline-none focus-within:outline-none focus-within:ring-0 focus-within:border-border/80"
          style={{ outline: "none" }}
        >
          <textarea
            ref={input}
            value={text}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                if (
                  !disabled &&
                  audioState === "IDLE" &&
                  text.trim() &&
                  text.length <= 4000
                ) {
                  onSend();
                }
              }
            }}
            disabled={disabled || audioState !== "IDLE"}
            maxLength={4000}
            rows={1}
            aria-label="Message or voice transcript"
            placeholder="Ask anything about sales, inventory, or customers…"
            className="block max-h-36 min-h-[36px] min-w-0 flex-1 resize-none overflow-y-auto border-0 border-none bg-transparent px-2.5 py-1.5 text-sm sm:text-base leading-relaxed text-foreground shadow-none outline-none focus:border-0 focus:border-none focus:outline-none focus:ring-0 focus:shadow-none focus-visible:border-0 focus-visible:border-none focus-visible:outline-none focus-visible:ring-0 focus-visible:shadow-none placeholder:text-muted-foreground/60 disabled:opacity-60"
            style={{ outline: "none", border: "none", boxShadow: "none" }}
          />

          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {recording ? (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={onStop}
                aria-label="Stop recording and transcribe"
                title="Stop recording"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl cursor-pointer shadow-xs active:scale-95 transition-all"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled || pending}
                onClick={onRecord}
                aria-label="Record voice"
                title="Voice input"
                className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer active:scale-95 transition-all"
              >
                <Mic className="h-4 w-4" />
              </Button>
            )}

            <Button
              type="submit"
              disabled={
                disabled ||
                audioState !== "IDLE" ||
                !text.trim() ||
                text.length > 4000
              }
              size="icon"
              className={cn(
                "h-9 w-9 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl cursor-pointer transition-all duration-200",
                text.trim() && !disabled && audioState === "IDLE"
                  ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm active:scale-95"
                  : "bg-muted text-muted-foreground/40 cursor-not-allowed hover:bg-muted",
              )}
              aria-label="Send message"
              title="Send message"
            >
              <ArrowUp className="h-4 w-4 stroke-[2.5]" />
            </Button>
          </div>
        </form>

        {/* Micro Disclaimer */}
        <p className="mt-2 text-center text-[11px] leading-4 text-muted-foreground/70 select-none">
          {text.length > 3600
            ? `${text.length}/4,000 characters`
            : "HelloKhata AI can make mistakes. Please verify critical financial and transaction details."}
        </p>
      </div>
    </div>
  );
}
