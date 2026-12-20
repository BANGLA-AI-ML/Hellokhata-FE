"use client";
import { useEffect, useRef, useState } from "react";
import type { GenericChatState } from "../../types/ai-integration/generic-chat.state";
import type { JsonObject } from "../../types/ai-integration/generic-tool.contract";
import { createErpV2Transport } from "../../services/ai-v2.services";
import { createV2StateClient } from "../../services/ai-v2.state-client";
import {
  compileBrowserContract,
  createLivePcmAudio,
  createRecordedAudio,
  openWebSpeechStream,
  transcribeRecordedAudio,
  type WebLiveSpeechStream,
} from "../../services/ai-v2.browser";
import { useSessionStore } from "../../stores/sessionStore";
import { useBranchStore } from "../../stores/branchStore";
import { ActionReviewCard } from "./ActionReviewCard";
import { ChatComposer } from "./ChatComposer";
import {
  ChatMessage,
  ErrorNotice,
  WelcomeScreen,
  type ChatEntry,
} from "./ChatCards";
import { Button } from "../ui/button";
import {
  ArrowDown,
  Bot,
  ChevronDown,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";
import { getReviewSchema } from "../../services/ai-v2.schema";
import {
  canStartNewV2Chat,
  loadRecovery,
  saveRecovery,
} from "../../services/ai-v2.recovery";
import type { RecoveryTarget } from "../../services/ai-v2.state-client";
import type {
  PublicChatResponse,
  ToolSchema,
} from "../../types/ai-integration/generic-tool.contract";

/** Canonical ERP assistant: voice is preview-only; all execution is ERP-authorized. */
export function V2InvoiceChat({
  appMode = "ERP",
}: {
  appMode?: "BASIC_SHOP" | "ERP";
} = {}) {
  const [state, setState] = useState<GenericChatState>({ kind: "IDLE" });
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [audioState, setAudioState] = useState<
    "IDLE" | "STARTING" | "RECORDING" | "TRANSCRIBING"
  >("IDLE");
  const [clarification, setClarification] = useState("");
  const [candidates, setCandidates] = useState<{ id: string; label: string }[]>(
    [],
  );
  const [reviewSchema, setReviewSchema] = useState<ToolSchema>();
  const [recoveryTarget, setRecoveryTarget] = useState<RecoveryTarget>();
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [showEdit, setShowEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const operationBusy = useRef(false);
  const [transcriptReady, setTranscriptReady] = useState(false);
  const [liveInterim, setLiveInterim] = useState("");
  const recordingDraft = useRef("");
  const recordingStarted = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const [draftJson, setDraftJson] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const session = useSessionStore((s) => s.user?.id + ":" + s.business?.id);
  const branch = useBranchStore((s) => s.currentBranchId);
  const assignedBranchId = useSessionStore((s) => s.user?.branchId);
  const branchName = useBranchStore((s) => s.currentBranch?.name);
  const branchLabel =
    branchName ??
    (branch && branch === assignedBranchId
      ? "Your assigned branch"
      : branch
        ? "Selected branch"
        : "All branches");
  const context = session + ":" + branch;
  const contextRef = useRef(context);
  contextRef.current = context;
  const requestContext = useRef<string | undefined>(undefined);
  const restoredContext = useRef<string | undefined>(undefined);
  const [submittedContext, setSubmittedContext] = useState<string | undefined>(
    undefined,
  );
  const recordingContext = useRef<string | undefined>(undefined);
  const clientRef = useRef<ReturnType<typeof createV2StateClient> | null>(null);
  const audioRef = useRef<ReturnType<typeof createRecordedAudio> | null>(null);
  const liveAudioRef = useRef<ReturnType<typeof createLivePcmAudio> | null>(null);
  const liveStreamRef = useRef<WebLiveSpeechStream | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);
  const liveFinalRef = useRef<string | null>(null);
  const livePcmBacklogRef = useRef<ArrayBuffer[]>([]);
  const audioAbort = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const sequence = useRef(0);
  const [responseDetails, setResponseDetails] = useState("");
  // A conversation's durable identity is not a request generation or transcript.
  const conversation = useRef<string | undefined>(undefined);
  useEffect(() => {
    mounted.current = true;
    const transport = createErpV2Transport(compileBrowserContract, { appMode });
    clientRef.current = createV2StateClient(
      transport,
      (next) => {
        if (
          mounted.current &&
          (!requestContext.current ||
            requestContext.current === contextRef.current)
        ) {
          setState(next);
          if (next.kind === "ACTION_REVIEW") {
            setDraftJson(JSON.stringify(next.action.call.arguments, null, 2));
            setShowEdit(false);
          }
        }
      },
      undefined,
      (response) => {
        if (!mounted.current || requestContext.current !== contextRef.current)
          return;
        conversation.current = response.conversationId;
        if (response.kind !== "ERROR") {
          const id =
            response.kind === "PENDING_ACTION"
              ? "action:" + response.action.actionId
              : response.kind === "RECEIPT"
                ? "receipt:" + response.receipt.operationId
                : response.kind === "CLARIFICATION"
                  ? "clarification:" + response.clarificationId
                  : "response:" + response.requestId;
          setMessages((previous) => {
            const existing = previous.find((entry) => entry.id === id);
            const entry: ChatEntry = {
              id,
              role: "assistant",
              response,
              ...(response.kind === "CLARIFICATION"
                ? { text: response.question }
                : {}),
              createdAt: existing?.createdAt ?? Date.now(),
            };
            return existing
              ? previous.map((item) => (item.id === id ? entry : item))
              : [...previous, entry];
          });
        }
        setResponseDetails(JSON.stringify(response, null, 2));
        if (response.kind === "CLARIFICATION") {
          setClarification(response.question);
          setCandidates(response.candidates);
        }
      },
      (target) => {
        setRecoveryTarget(target);
        saveRecovery(requestContext.current ?? contextRef.current, target);
      },
    );
    const finalizeAudioBlob = async (audio: Blob) => {
      const attempt = ++sequence.current,
        capturedContext = recordingContext.current;
      if (capturedContext !== contextRef.current) {
        setAudioState("IDLE");
        setLiveInterim("");
        setError("RECORDING_CONTEXT_CHANGED");
        return;
      }
      const activeLive = liveStreamRef.current;
      const preCapturedFinal = liveFinalRef.current;
      liveStreamRef.current = null;
      liveFinalRef.current = null;
      liveAbortRef.current?.abort();
      liveAbortRef.current = null;
      livePcmBacklogRef.current = [];
      setAudioState("TRANSCRIBING");
      try {
        if (activeLive || preCapturedFinal) {
          let liveFinal: string | null = preCapturedFinal || null;
          if (!liveFinal && activeLive) {
            try {
              activeLive.finish();
              liveFinal = await activeLive.waitForFinal(2500);
            } catch {
              liveFinal = null;
            }
          }
          try {
            activeLive?.close();
          } catch {}
          if (
            mounted.current &&
            attempt === sequence.current &&
            capturedContext === contextRef.current &&
            liveFinal &&
            liveFinal.trim()
          ) {
            setLiveInterim("");
            setText(
              [recordingDraft.current, liveFinal.trim()]
                .filter(Boolean)
                .join("\n"),
            );
            setTranscriptReady(true);
            setAudioState("IDLE");
            return;
          }
        }
      } catch {
        try {
          activeLive?.close();
        } catch {}
      }
      setLiveInterim("");
      audioAbort.current?.abort();
      audioAbort.current = new AbortController();
      const controller = audioAbort.current;
      const timeout = setTimeout(() => controller.abort(), 45000);
      try {
        const transcript = await transcribeRecordedAudio(
          audio,
          controller.signal,
          appMode,
        );
        if (
          mounted.current &&
          attempt === sequence.current &&
          capturedContext === contextRef.current
        ) {
          setText(
            [recordingDraft.current, transcript].filter(Boolean).join("\n"),
          );
          setTranscriptReady(true);
        }
      } catch (failure) {
        if (mounted.current && attempt === sequence.current)
          setError(
            failure instanceof Error
              ? failure.message
              : "TRANSCRIPTION_FAILED",
          );
      } finally {
        clearTimeout(timeout);
        if (mounted.current && attempt === sequence.current)
          setAudioState("IDLE");
      }
    };
    audioRef.current = createRecordedAudio(finalizeAudioBlob, (code) => {
      if (mounted.current) {
        setError(code);
        setLiveInterim("");
        setAudioState("IDLE");
      }
    });
    liveAudioRef.current = createLivePcmAudio(
      (frame) => {
        const activeLive = liveStreamRef.current;
        if (activeLive) {
          activeLive.sendPcmChunk(frame);
        } else {
          livePcmBacklogRef.current.push(frame);
          if (livePcmBacklogRef.current.length > 20) {
            livePcmBacklogRef.current.shift();
          }
        }
      },
      finalizeAudioBlob,
      (code) => {
        if (mounted.current) {
          setError(code);
          setLiveInterim("");
          setAudioState("IDLE");
        }
      },
    );
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      mounted.current = false;
      restoredContext.current = undefined;
      sequence.current++;
      clearInterval(clock);
      audioAbort.current?.abort();
      liveAbortRef.current?.abort();
      liveStreamRef.current?.close();
      liveStreamRef.current = null;
      liveAudioRef.current?.dispose();
      audioRef.current?.dispose();
      clientRef.current?.cancel();
    };
  }, [appMode]);
  useEffect(() => {
    if (session.includes("undefined")) return;
    const previousContext = requestContext.current;
    const confirmationMayBeInFlight =
      state.kind === "PROCESSING" ||
      state.kind === "CONFIRMING" ||
      state.kind === "RECOVERING" ||
      (state.kind === "FAILED" && Boolean(recoveryTarget?.actionId));
    if (previousContext && previousContext !== context) {
      // Never move an uncertain request across a business/branch boundary.
      if (confirmationMayBeInFlight) return;
      clientRef.current?.cancel();
      requestContext.current = undefined;
      conversation.current = undefined;
      setSubmittedContext(undefined);
      setState({ kind: "IDLE" });
      setText("");
      setError("");
      setClarification("");
      setCandidates([]);
      setReviewSchema(undefined);
      setRecoveryTarget(undefined);
      setMessages([]);
      setDraftJson("");
      setResponseDetails("");
      setTranscriptReady(false);
      setShowEdit(false);
    }
    // Restore only on mount/context entry, not on every state transition.
    // Otherwise saving a new request aborts its POST and starts GET recovery
    // before the ERP has finished processing it.
    if (restoredContext.current === context) return;
    restoredContext.current = context;
    const saved = loadRecovery(context);
    if (!saved || !clientRef.current) return;
    requestContext.current = context;
    setSubmittedContext(context);
    void clientRef.current.restore(saved);
  }, [context, session, state.kind, recoveryTarget?.actionId]);
  const contextChanged =
    submittedContext !== undefined && submittedContext !== context;
  const idle =
    [
      "IDLE",
      "ANSWER",
      "COMPLETED",
      "FAILED",
      "ACTION_CLOSED",
      "CLARIFICATION",
    ].includes(state.kind) &&
    !(state.kind === "FAILED" && Boolean(recoveryTarget?.actionId));
  const run = async (work: () => Promise<unknown>) => {
    if (operationBusy.current) return;
    operationBusy.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "REQUEST_FAILED");
    } finally {
      operationBusy.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const submit = () =>
    run(async () => {
      if (
        !idle ||
        audioState !== "IDLE" ||
        !text.trim() ||
        text.length > 4000 ||
        contextChanged ||
        !clientRef.current
      )
        return;
      requestContext.current = context;
      setSubmittedContext(context);
      const input = text.trim();
      setCandidates([]);
      setMessages((previous) => [
        ...previous,
        {
          role: "user" as const,
          text: input,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
        },
      ]);
      await clientRef.current.submit({
        contractVersion: "2.0.0",
        clientRequestId: crypto.randomUUID(),
        ...(conversation.current
          ? { conversationId: conversation.current }
          : {}),
        ...(state.kind === "CLARIFICATION"
          ? {
              conversationId: state.conversationId,
              clarificationId: state.clarificationId,
            }
          : {}),
        input: { modality: "text", text: input, language: "bn-BD" },
      });
      if (clientRef.current.getState().kind !== "FAILED") {
        setText("");
        setTranscriptReady(false);
      }
    });
  const cancelVoice = () => {
    sequence.current++;
    audioAbort.current?.abort();
    liveAbortRef.current?.abort();
    liveAbortRef.current = null;
    const activeLive = liveStreamRef.current;
    liveStreamRef.current = null;
    if (activeLive) activeLive.cancel();
    liveFinalRef.current = null;
    livePcmBacklogRef.current = [];
    liveAudioRef.current?.cancel();
    if (appMode !== "BASIC_SHOP") {
      audioRef.current?.cancel();
    }
    setLiveInterim("");
    setAudioState("IDLE");
  };
  const start = () =>
    run(async () => {
      if (!idle || audioState !== "IDLE" || contextChanged) return;
      setAudioState("STARTING");
      setLiveInterim("");
      liveFinalRef.current = null;
      livePcmBacklogRef.current = [];
      recordingContext.current = context;
      recordingDraft.current = text;
      const attempt = ++sequence.current;
      try {
        if (appMode === "BASIC_SHOP" && liveAudioRef.current) {
          await liveAudioRef.current.start();
          if (mounted.current) {
            recordingStarted.current = Date.now();
            setAudioState("RECORDING");
            const liveAbort = new AbortController();
            liveAbortRef.current = liveAbort;
            void openWebSpeechStream(
              "bn",
              (event) => {
                if (!mounted.current || attempt !== sequence.current) return;
                if (event.type === "interim") {
                  setLiveInterim(event.text);
                } else if (event.type === "final") {
                  liveFinalRef.current = event.text;
                  setLiveInterim(event.text);
                } else if (event.type === "error") {
                  liveFinalRef.current = null;
                  liveStreamRef.current = null;
                  setLiveInterim("");
                }
              },
              liveAbort.signal,
            )
              .then((ws) => {
                if (
                  !mounted.current ||
                  attempt !== sequence.current ||
                  liveAbort.signal.aborted
                ) {
                  ws.close();
                  return;
                }
                liveStreamRef.current = ws;
                const backlog = livePcmBacklogRef.current;
                livePcmBacklogRef.current = [];
                for (const frame of backlog) {
                  ws.sendPcmChunk(frame);
                }
              })
              .catch(() => {
                // Graceful fallback to batch WAV upload on stop.
              });
          }
        } else {
          await audioRef.current?.start();
          if (mounted.current) {
            recordingStarted.current = Date.now();
            setAudioState("RECORDING");
          }
        }
      } catch (failure) {
        setAudioState("IDLE");
        throw failure;
      }
    });
  const review = "action" in state ? state.action : undefined;
  const expired = review ? review.expiresAtMs <= now : false;
  const editedDraft = Boolean(
    review &&
    JSON.stringify(JSON.parse(draftJson || "{}")) !==
      JSON.stringify(review.call.arguments),
  );
  useEffect(() => {
    setReviewSchema(undefined);
    if (!review || contextChanged) return;
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 10000);
    void getReviewSchema(
      review.call.name,
      review.call.version,
      abort.signal,
      appMode,
    )
      .then((value) => {
        if (!abort.signal.aborted) setReviewSchema(value);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError("REVIEW_FORM_UNAVAILABLE");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [review, contextChanged, appMode]);
  const scrollToLatest = () => {
    if (scrollRef.current)
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "auto",
      });
    nearBottom.current = true;
    setShowJump(false);
  };
  useEffect(() => {
    if (nearBottom.current && scrollRef.current)
      scrollRef.current.scrollTop =
        messages.length || state.kind !== "IDLE"
          ? scrollRef.current.scrollHeight
          : 0;
  }, [messages, state.kind, audioState, showEdit]);
  const canNewChat = canStartNewV2Chat({
    busy,
    contextChanged,
    audioState,
    state,
    expired,
    recoveryTarget,
  });
  const newChat = () => {
    if (!canNewChat) return;
    clientRef.current?.cancel();
    saveRecovery(context, undefined);
    setRecoveryTarget(undefined);
    conversation.current = undefined;
    requestContext.current = undefined;
    setSubmittedContext(undefined);
    setMessages([]);
    setText("");
    setError("");
    setCandidates([]);
    setClarification("");
    setResponseDetails("");
    setTranscriptReady(false);
    setShowEdit(false);
    nearBottom.current = true;
    setShowJump(false);
  };
  const chooseDraft = (value: string) => {
    if (!idle || busy || audioState !== "IDLE" || contextChanged) return;
    setText(value);
    setTranscriptReady(false);
  };
  const chooseAssignedBranch = () => {
    if (!canNewChat || !assignedBranchId) return;
    newChat();
    const targetContext = session + ":" + assignedBranchId;
    const target = loadRecovery(targetContext);
    // Preserve any unresolved action, operation-key, or client-request recovery target.
    if (!target?.actionId && !target?.operationKey && !target?.clientRequestId)
      saveRecovery(targetContext, undefined);
    useBranchStore.getState().setCurrentBranch(assignedBranchId);
    useBranchStore.getState().setViewAllBranches(false);
  };
  const statusText =
    state.kind === "CONFIRMING"
      ? "Submitting your action…"
      : state.kind === "RECOVERING"
        ? "Checking the transaction status…"
        : "Working on your request…";
  const activeReview =
    review && !contextChanged ? (
      <ActionReviewCard
        action={review}
        schema={reviewSchema}
        draft={JSON.parse(draftJson || "{}") as JsonObject}
        editing={showEdit}
        changed={editedDraft}
        expired={expired}
        pending={state.kind === "ACTION_REVIEW"}
        busy={busy}
        canFresh={canNewChat}
        onFresh={newChat}
        onDraft={(value) => setDraftJson(JSON.stringify(value))}
        onEdit={() => {
          setShowEdit(!showEdit);
          if (showEdit) setDraftJson(JSON.stringify(review.call.arguments));
        }}
        onConfirm={() =>
          run(() => clientRef.current!.confirm(crypto.randomUUID()))
        }
        onReject={() =>
          run(() => clientRef.current!.reject(crypto.randomUUID()))
        }
        onSave={() =>
          run(async () => {
            const edited: unknown = JSON.parse(draftJson);
            if (
              !reviewSchema ||
              !compileBrowserContract(reviewSchema)(edited) ||
              !edited ||
              typeof edited !== "object" ||
              Array.isArray(edited)
            )
              throw new Error("INVALID_DRAFT_ARGUMENTS");
            await clientRef.current!.edit(
              edited as JsonObject,
              crypto.randomUUID(),
            );
          })
        }
      />
    ) : undefined;
  const renderExtra = (response?: PublicChatResponse) => {
    if (
      response?.kind === "PENDING_ACTION" &&
      response.action.actionId === review?.actionId
    )
      return activeReview;
    if (
      response?.kind === "CLARIFICATION" &&
      state.kind === "CLARIFICATION" &&
      response.clarificationId === state.clarificationId
    )
      return (
        <div className="mt-3 flex flex-wrap gap-2">
          {candidates.map((candidate) => (
            <Button
              key={candidate.id}
              variant="outline"
              className="h-auto max-w-full whitespace-normal py-2 text-left"
              disabled={contextChanged || busy || audioState !== "IDLE"}
              onClick={() =>
                chooseDraft(candidate.label + " [" + candidate.id + "]")
              }
            >
              {candidate.label}
            </Button>
          ))}
        </div>
      );
    return undefined;
  };
  const waiting = ["PROCESSING", "CONFIRMING", "RECOVERING"].includes(
    state.kind,
  );
  return (
    <section
      className="-m-4 md:-m-6 lg:-m-8 -mb-6 md:-mb-8 flex h-[calc(100dvh-4rem)] flex-col bg-background overflow-hidden relative"
      aria-label="ERP AI assistant"
    >
      <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 border-b border-border/40 bg-background/80 backdrop-blur-md px-4 py-2.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-xs">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              AI Assistant
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="flex items-center gap-1 text-[11px] sm:text-xs text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0 text-primary/70" />
                <span className="truncate">{branchLabel}</span>
              </p>
              {assignedBranchId && (!branch || branch === "main") && (
                <button
                  type="button"
                  disabled={!canNewChat}
                  onClick={chooseAssignedBranch}
                  className="text-[11px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                >
                  Use assigned branch
                </button>
              )}
            </div>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!canNewChat}
          onClick={newChat}
          className="rounded-xl h-8 px-3 text-xs gap-1.5 border-border/60 hover:bg-card hover:border-primary/40 transition-all font-medium shadow-xs active:scale-95 cursor-pointer"
          title={
            canNewChat
              ? "Start a new conversation"
              : "Resolve the current action before starting a new conversation"
          }
        >
          <Plus className="h-3.5 w-3.5 text-primary" />
          <span className="hidden sm:inline">New chat</span>
          <span className="sm:hidden">New</span>
        </Button>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          ref={scrollRef}
          onScroll={() => {
            const element = scrollRef.current;
            if (!element) return;
            nearBottom.current =
              element.scrollHeight - element.scrollTop - element.clientHeight <
              100;
            setShowJump(!nearBottom.current);
          }}
          className="h-full overflow-y-auto overscroll-contain px-4 sm:px-6 scroll-smooth"
        >
          <div className="mx-auto w-full max-w-[800px] space-y-6 pt-4 sm:pt-6 pb-28">
            {contextChanged ? (
              <div
                role="alert"
                className="rounded-2xl border border-[color:var(--warning)]/25 bg-[var(--warning-subtle)] p-4 text-sm text-[var(--warning)] shadow-xs"
              >
                Your business or branch changed during an active request. Return
                to the original business and branch to check its status.
              </div>
            ) : (
              <>
                {!messages.length && !waiting && !review && (
                  <WelcomeScreen
                    suggest={chooseDraft}
                    disabled={!idle || busy || audioState !== "IDLE"}
                  />
                )}
                <div
                  role="log"
                  aria-label="Conversation"
                  aria-live="polite"
                  aria-relevant="additions"
                  className="space-y-6 sm:space-y-7"
                >
                  {messages.map((entry) => (
                    <ChatMessage
                      key={entry.id}
                      entry={entry}
                      reviewedAction={
                        entry.response?.kind === "RECEIPT"
                          ? messages.flatMap((message) =>
                              message.response?.kind === "PENDING_ACTION" &&
                              message.response.action.actionId ===
                                (entry.response?.kind === "RECEIPT"
                                  ? entry.response.receipt.actionId
                                  : undefined) &&
                              message.response.action.version ===
                                (entry.response?.kind === "RECEIPT"
                                  ? entry.response.receipt.actionVersion
                                  : undefined)
                                ? [message.response.action]
                                : [],
                            )[0]
                          : undefined
                      }
                      followUp={chooseDraft}
                      disabled={
                        !idle || busy || audioState !== "IDLE" || contextChanged
                      }
                    >
                      {renderExtra(entry.response)}
                    </ChatMessage>
                  ))}
                </div>
                {review &&
                  !messages.some(
                    (entry) =>
                      entry.response?.kind === "PENDING_ACTION" &&
                      entry.response.action.actionId === review.actionId,
                  ) &&
                  activeReview}
                {state.kind === "CLARIFICATION" &&
                  !messages.some(
                    (entry) =>
                      entry.response?.kind === "CLARIFICATION" &&
                      entry.response.clarificationId === state.clarificationId,
                  ) && <p className="text-sm font-medium">{clarification}</p>}
                {waiting && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-3 text-sm text-muted-foreground animate-in fade-in duration-200"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary shadow-xs">
                      <Bot className="h-4 w-4" />
                    </span>
                    <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card px-3.5 py-2 shadow-xs">
                      <div className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="h-2 w-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span className="text-xs text-muted-foreground ml-1 font-medium">{statusText}</span>
                    </div>
                  </div>
                )}
                {(error || state.kind === "FAILED") && (
                  <ErrorNotice
                    code={
                      error ||
                      (state.kind === "FAILED" ? state.code : "REQUEST_FAILED")
                    }
                  />
                )}
                {(state.kind === "RECOVERING" ||
                  state.kind === "PROCESSING" ||
                  (state.kind === "FAILED" && recoveryTarget)) && (
                  <Button
                    variant="outline"
                    disabled={contextChanged || busy}
                    onClick={() => run(() => clientRef.current!.recover())}
                    className="rounded-xl"
                  >
                    Check request status
                  </Button>
                )}
                {responseDetails && (
                  <details className="text-xs text-muted-foreground">
                    <summary className="flex cursor-pointer list-none items-center gap-1 font-medium hover:text-foreground transition-colors">
                      <ChevronDown className="h-3 w-3" />
                      Technical details
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-border/70 bg-card p-3 font-mono text-xs shadow-xs">
                      {responseDetails}
                    </pre>
                  </details>
                )}
              </>
            )}
          </div>
        </div>

        {/* Floating Jump to Latest Button */}
        {showJump && !contextChanged && (
          <Button
            variant="outline"
            size="sm"
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 rounded-full shadow-lg border border-border/80 bg-card hover:bg-card/90 text-foreground px-4 py-2 text-xs font-medium gap-1.5 flex items-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            onClick={scrollToLatest}
          >
            <ArrowDown className="h-3.5 w-3.5 text-primary" />
            <span>Jump to latest</span>
          </Button>
        )}
      </div>
      <ChatComposer
        text={text}
        onChange={(value) => {
          setText(value);
        }}
        onSend={submit}
        onRecord={start}
        onStop={() => {
          if (appMode === "BASIC_SHOP") {
            liveAudioRef.current?.stop();
          } else {
            audioRef.current?.stop();
          }
        }}
        onCancel={cancelVoice}
        disabled={!idle || busy || contextChanged}
        audioState={audioState}
        recordingSeconds={Math.max(
          0,
          Math.floor((now - recordingStarted.current) / 1000),
        )}
        transcript={transcriptReady}
        liveInterim={liveInterim}
      />
    </section>
  );
}
