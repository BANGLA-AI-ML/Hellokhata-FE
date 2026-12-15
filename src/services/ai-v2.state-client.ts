import {
  transitionGenericChat,
  type GenericChatEvent,
  type GenericChatState,
} from "../types/ai-integration/generic-chat.state";
import type {
  JsonObject,
  PublicChatResponse,
  PublicUserRequest,
} from "../types/ai-integration/generic-tool.contract";
import {
  V2TransportError,
  type V2Result,
  type V2Transport,
} from "./ai-v2.transport";

export interface RecoveryTarget {
  requestId?: string;
  actionId?: string;
  clientRequestId?: string;
  operationKey?: string;
  pendingRequest?: PublicUserRequest;
}
/** Shared headless state for the canonical chat and all gated entry points.
 * Every callback captures a local generation; confirmations are never retried
 * automatically. The UI must invoke recovery or explicit command actions. */
export function createV2StateClient(
  transport: V2Transport,
  changed: (state: GenericChatState) => void,
  uuid: () => string = () => crypto.randomUUID(),
  received?: (response: PublicChatResponse) => void,
  recoveryChanged?: (target: RecoveryTarget | undefined) => void,
) {
  let state: GenericChatState = { kind: "IDLE" };
  let controller: AbortController | undefined;
  let attempt = 0;
  let recovery: ({ requestKey: string } & RecoveryTarget) | undefined;
  let restoring = false;
  let lastSubmittedRequest: PublicUserRequest | undefined;
  let lastFailure: { code: string; status?: number; retryable: boolean } | undefined;
  const remember = () =>
    recoveryChanged?.(
      recovery
        ? {
            requestId: recovery.requestId,
            actionId: recovery.actionId,
            clientRequestId: recovery.clientRequestId,
            ...(recovery.operationKey
              ? { operationKey: recovery.operationKey }
              : {}),
            ...(recovery.pendingRequest
              ? { pendingRequest: recovery.pendingRequest }
              : {}),
          }
        : undefined,
    );
  const dispatch = (event: GenericChatEvent) => {
    state = transitionGenericChat(state, event);
    changed(state);
  };
  const active = (key: string) =>
    "requestKey" in state && state.requestKey === key;
  function deliver(result: V2Result, key: string) {
    if (!active(key)) return;
    if (result.status === 202) {
      const pendingReq = recovery?.pendingRequest ?? lastSubmittedRequest;
      recovery = {
        requestKey: key,
        ...(recovery?.clientRequestId
          ? { clientRequestId: recovery.clientRequestId }
          : {}),
        requestId: result.operation.requestId,
        ...("action" in state
          ? { actionId: state.action.actionId }
          : recovery?.actionId
            ? { actionId: recovery.actionId }
            : {}),
        ...(pendingReq && !("action" in state) && !recovery?.actionId
          ? { pendingRequest: pendingReq }
          : {}),
      };
      remember();
      if (state.kind === "CONFIRMING")
        dispatch({ kind: "FAIL", requestKey: key, code: "PROCESSING" });
      return;
    }
    if (result.status !== 200)
      throw new V2TransportError(
        "UNEXPECTED_EMPTY_RESPONSE",
        result.status,
        false,
      );
    const previous = state;
    dispatch({ kind: "RESPONSE", requestKey: key, response: result.data });
    // All accepted responses, including read-only recovery, reach the UI.
    // Canceled/superseded/cross-conversation results must not update metadata.
    if (state !== previous) received?.(result.data);
    if (
      state !== previous &&
      ["ANSWER", "COMPLETED", "ACTION_CLOSED"].includes(state.kind)
    ) {
      recovery = undefined;
      lastSubmittedRequest = undefined;
      lastFailure = undefined;
    }
    else if (state !== previous)
      recovery = {
        requestKey: key,
        requestId: result.data.requestId,
        ...(result.data.kind === "PENDING_ACTION"
          ? { actionId: result.data.action.actionId }
          : result.data.kind === "ERROR" && recovery?.actionId
            ? { actionId: recovery.actionId }
            : {}),
      };
    remember();
  }
  async function perform(
    key: string,
    work: (signal: AbortSignal) => Promise<V2Result>,
    acceptEditedPending = false,
  ) {
    const generation = ++attempt;
    controller?.abort();
    controller = new AbortController();
    const signal = controller.signal;
    try {
      const result = await work(signal);
      if (generation === attempt && !signal.aborted) {
        // Editing returns a new pending version. Enter recovery before accepting
        // it; the shared state contract intentionally forbids pending responses
        // from resolving an uncertain CONFIRM directly.
        if (
          acceptEditedPending &&
          result.status === 200 &&
          result.data.kind === "PENDING_ACTION" &&
          state.kind === "CONFIRMING"
        )
          dispatch({ kind: "FAIL", requestKey: key, code: "ACTION_REFRESH" });
        deliver(result, key);
      }
    } catch (error) {
      if (generation === attempt && !signal.aborted && active(key)) {
        const isTransport = error instanceof V2TransportError;
        const code = isTransport ? error.code : "INVALID_RESPONSE";
        const retryable = isTransport ? error.retryable : false;
        const status = isTransport ? error.status : undefined;
        lastFailure = { code, status, retryable };
        dispatch({
          kind: "FAIL",
          requestKey: key,
          code,
          retryable,
          ...(status !== undefined ? { status } : {}),
        });
      }
    }
  }
  async function reviewCommand(
    command: "EDIT" | "REJECT",
    idempotencyKey: string,
    argumentsValue?: JsonObject,
  ) {
    if (state.kind !== "ACTION_REVIEW")
      throw new Error("ACTION_REVIEW_REQUIRED");
    const action = state.action;
    const key = uuid();
    // CONFIRMING is the shared in-flight action fence, not permission to execute.
    // Only the actual command sent below decides EDIT/REJECT/CONFIRM on the ERP.
    dispatch({
      kind: "CONFIRM",
      requestKey: key,
      actionId: action.actionId,
      expectedVersion: action.version,
      nowMs: Date.now(),
    });
    if (!active(key)) throw new Error("ACTION_TRANSITION_REJECTED");
    recovery = { requestKey: key, actionId: action.actionId };
    remember();
    await perform(
      key,
      async (signal) => {
        const result = await transport.command(
          {
            contractVersion: "2.0.0",
            actionId: action.actionId,
            expectedVersion: action.version,
            idempotencyKey,
            ...(command === "EDIT"
              ? { command: "EDIT" as const, arguments: argumentsValue! }
              : { command: "REJECT" as const }),
          },
          signal,
        );
        // A 204 confirms rejection but has no state payload. GET is read-only;
        // never repeat the mutation when its outcome is uncertain.
        return result.status === 204
          ? transport.recoverAction(action.actionId, signal)
          : result;
      },
      command === "EDIT",
    );
  }
  return {
    getState: () => state,
    getRecoveryTarget: () => recovery,
    async restore(target: RecoveryTarget) {
      if (restoring) return;
      const validId =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const { pendingRequest, ...idOnlyTarget } = target;
      if (
        !Object.values(idOnlyTarget)
          .filter(Boolean)
          .every((v) => typeof v === "string" && validId.test(v)) ||
        ![
          target.actionId,
          target.requestId,
          target.clientRequestId,
          target.operationKey,
        ].some(Boolean)
      )
        throw new Error("INVALID_RECOVERY_TARGET");
      if (
        pendingRequest &&
        pendingRequest.clientRequestId === target.clientRequestId
      ) {
        lastSubmittedRequest = pendingRequest;
      }
      restoring = true;
      const key = uuid(),
        generation = ++attempt;
      controller?.abort();
      controller = new AbortController();
      state = { kind: "PROCESSING", requestKey: key };
      changed(state);
      recovery = { requestKey: key, ...target };
      remember();
      try {
        const result = target.actionId
          ? await transport.recoverAction(target.actionId, controller.signal)
          : target.operationKey
            ? await transport.recoverOperationByKey(
                target.operationKey,
                controller.signal,
              )
            : target.requestId
              ? await transport.recoverRequest(
                  target.requestId,
                  controller.signal,
                )
              : await transport.recoverClientRequest(
                  target.clientRequestId!,
                  controller.signal,
                );
        if (generation !== attempt || controller.signal.aborted) return;
        if (result.status === 200) {
          if (target.actionId) {
            const actual =
              result.data.kind === "RECEIPT"
                ? result.data.receipt.actionId
                : result.data.kind === "PENDING_ACTION"
                  ? result.data.action.actionId
                  : result.data.kind === "ACTION_TERMINAL"
                    ? result.data.outcome.actionId
                    : undefined;
            if (actual !== target.actionId)
              throw new Error("RECOVERY_ID_MISMATCH");
          } else if (
            target.requestId &&
            target.requestId !== result.data.requestId
          )
            throw new Error("RECOVERY_ID_MISMATCH");
          if (
            result.data.kind === "RECEIPT" ||
            result.data.kind === "ACTION_TERMINAL"
          ) {
            state =
              result.data.kind === "RECEIPT"
                ? { kind: "COMPLETED", receipt: result.data.receipt }
                : { kind: "ACTION_CLOSED", outcome: result.data.outcome };
            recovery = undefined;
            changed(state);
            received?.(result.data);
            remember();
          } else deliver(result, key);
        } else deliver(result, key);
      } catch (error) {
        if (generation === attempt) {
          const isTransport = error instanceof V2TransportError;
          const code = isTransport
            ? error.code
            : error instanceof Error
              ? error.message
              : "RECOVERY_FAILED";
          const retryable = isTransport ? error.retryable : false;
          const status = isTransport ? error.status : undefined;
          lastFailure = { code, status, retryable };
          state = {
            kind: "FAILED",
            code,
            retryable,
            ...(status !== undefined ? { status } : {}),
          };
          changed(state);
        }
      } finally {
        restoring = false;
      }
    },
    edit: (argumentsValue: JsonObject, idempotencyKey: string) =>
      reviewCommand("EDIT", idempotencyKey, argumentsValue),
    reject: (idempotencyKey: string) => reviewCommand("REJECT", idempotencyKey),
    /** Transcription alone never dispatches a text request. */
    dispatch,
    cancel: () => {
      attempt++;
      controller?.abort();
      if (state.kind === "CONFIRMING")
        dispatch({
          kind: "FAIL",
          requestKey: state.requestKey,
          code: "REQUEST_CANCELLED",
        });
      else if (state.kind !== "RECOVERING") dispatch({ kind: "CANCEL" });
    },
    async submit(input: PublicUserRequest) {
      const key = uuid();
      dispatch(
        input.clarificationId
          ? {
              kind: "SEND_CLARIFICATION",
              requestKey: key,
              clarificationId: input.clarificationId,
              text: input.input.text,
            }
          : {
              kind: "SEND_TEXT",
              requestKey: key,
              text: input.input.text,
              ...(input.conversationId
                ? { conversationId: input.conversationId }
                : {}),
            },
      );
      if (!active(key)) throw new Error("SEND_TRANSITION_REJECTED");
      lastSubmittedRequest = input;
      lastFailure = undefined;
      recovery = {
        requestKey: key,
        clientRequestId: input.clientRequestId,
        pendingRequest: input,
      };
      remember();
      await perform(key, (signal) => transport.submit(input, signal));
    },
    async confirm(idempotencyKey: string) {
      if (state.kind !== "ACTION_REVIEW")
        throw new Error("ACTION_REVIEW_REQUIRED");
      const action = state.action;
      const key = uuid();
      dispatch({
        kind: "CONFIRM",
        requestKey: key,
        actionId: action.actionId,
        expectedVersion: action.version,
        nowMs: Date.now(),
      });
      if (!active(key)) throw new Error("CONFIRM_TRANSITION_REJECTED");
      recovery = {
        requestKey: key,
        actionId: action.actionId,
        operationKey: idempotencyKey,
      };
      remember();
      await perform(key, (signal) =>
        transport.command(
          {
            contractVersion: "2.0.0",
            actionId: action.actionId,
            expectedVersion: action.version,
            idempotencyKey,
            command: "CONFIRM",
          },
          signal,
        ),
      );
    },
    async recover() {
      // Logical retry: if the backend reported RETRYABLE or WORKER_LEASE_EXPIRED
      // (409/503 with retryable=true) and we still hold the exact original request,
      // re-submit POST /requests with the SAME clientRequestId instead of looping GET -> 409.
      if (
        recovery?.clientRequestId &&
        !recovery.actionId &&
        lastFailure?.retryable &&
        lastSubmittedRequest?.clientRequestId === recovery.clientRequestId
      ) {
        return this.submit(lastSubmittedRequest);
      }
      if (
        recovery &&
        (state.kind === "FAILED" ||
          (!recovery.requestId &&
            !recovery.actionId &&
            !recovery.operationKey &&
            recovery.clientRequestId) ||
          (recovery.actionId && !("action" in state)))
      ) {
        const { requestKey: _key, ...target } = recovery;
        void _key;
        return this.restore(target);
      }
      if (!recovery || !active(recovery.requestKey))
        throw new Error("RECOVERY_NOT_AVAILABLE");
      const target = recovery;
      await perform(target.requestKey, (signal) =>
        target.actionId
          ? transport.recoverAction(target.actionId, signal)
          : transport.recoverRequest(target.requestId!, signal),
      );
    },
  };
}
