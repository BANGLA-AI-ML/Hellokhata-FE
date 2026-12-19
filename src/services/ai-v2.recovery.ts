import type { GenericChatState } from "../types/ai-integration/generic-chat.state";
import type { PublicUserRequest } from "../types/ai-integration/generic-tool.contract";
import type { RecoveryTarget } from "./ai-v2.state-client";

const id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function hasUnresolvedV2Recovery(
  state: Pick<GenericChatState, "kind"> & { retryable?: boolean },
  recoveryTarget?: Pick<
    RecoveryTarget,
    "actionId" | "operationKey" | "clientRequestId"
  >,
): boolean {
  return (
    Boolean(recoveryTarget?.actionId) ||
    Boolean(recoveryTarget?.operationKey) ||
    (state.kind === "FAILED" &&
      state.retryable === true &&
      Boolean(recoveryTarget?.clientRequestId))
  );
}

export function canStartNewV2Chat(input: {
  busy: boolean;
  contextChanged: boolean;
  audioState: "IDLE" | "STARTING" | "RECORDING" | "TRANSCRIBING";
  state: Pick<GenericChatState, "kind"> & { retryable?: boolean };
  expired: boolean;
  recoveryTarget?: Pick<
    RecoveryTarget,
    "actionId" | "operationKey" | "clientRequestId"
  >;
}): boolean {
  const unresolved = hasUnresolvedV2Recovery(input.state, input.recoveryTarget);
  return (
    !input.busy &&
    !input.contextChanged &&
    input.audioState === "IDLE" &&
    ((["IDLE", "ANSWER", "COMPLETED", "ACTION_CLOSED", "FAILED"].includes(
      input.state.kind,
    ) &&
      !unresolved) ||
      (input.state.kind === "ACTION_REVIEW" && input.expired))
  );
}

function isValidPendingRequest(value: unknown): value is PublicUserRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const req = value as Partial<PublicUserRequest>;
  if (
    req.contractVersion !== "2.0.0" ||
    typeof req.clientRequestId !== "string" ||
    !id.test(req.clientRequestId) ||
    !req.input ||
    typeof req.input !== "object" ||
    typeof req.input.modality !== "string" ||
    !["text", "voice"].includes(req.input.modality) ||
    typeof req.input.text !== "string" ||
    req.input.text.length === 0 ||
    req.input.text.length > 4000
  ) {
    return false;
  }
  if (
    req.conversationId !== undefined &&
    (typeof req.conversationId !== "string" || !id.test(req.conversationId))
  ) {
    return false;
  }
  if (
    req.clarificationId !== undefined &&
    (typeof req.clarificationId !== "string" || !id.test(req.clarificationId))
  ) {
    return false;
  }
  return true;
}

export function saveRecovery(
  context: string,
  target: RecoveryTarget | undefined,
) {
  try {
    const key = "ai-v2-recovery:" + context;
    if (!target) {
      sessionStorage.removeItem(key);
      return;
    }
    sessionStorage.setItem(
      key,
      JSON.stringify({ target, savedAt: Date.now() }),
    );
  } catch {
    /* UI still works if session storage is unavailable. */
  }
}

export function loadRecovery(context: string): RecoveryTarget | undefined {
  try {
    const text = sessionStorage.getItem("ai-v2-recovery:" + context);
    if (!text || text.length > 8192) return;
    const data = JSON.parse(text) as {
      target?: RecoveryTarget;
      savedAt?: number;
    };
    if (
      !data.target ||
      typeof data.savedAt !== "number" ||
      data.savedAt > Date.now() ||
      Date.now() - data.savedAt > 86400000
    ) {
      return;
    }
    const { pendingRequest, ...idFields } = data.target;
    if (
      !Object.keys(idFields).every((k) =>
        ["requestId", "actionId", "clientRequestId", "operationKey"].includes(k),
      ) ||
      !Object.values(idFields).every(
        (v) => typeof v === "string" && id.test(v),
      )
    ) {
      return;
    }
    if (pendingRequest !== undefined && !isValidPendingRequest(pendingRequest)) {
      return;
    }
    return data.target;
  } catch {
    return;
  }
}
