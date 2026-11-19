"use client";

import { useEffect, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import type {
  JsonObject,
  JsonValue,
  PublicChatResponse,
  PendingAction,
} from "../../types/ai-integration/generic-tool.contract";
import { ReportTable } from "./ReportTable";
import {
  businessFields,
  readableSummary,
  reviewPresentation,
  operationTitle,
  reportSummary,
} from "./chat-presentation";
import { useSessionStore } from "../../stores/sessionStore";
import { cn } from "@/lib/utils";

export const humanize = (key: string) =>
  key
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/[_.-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

/** Render arbitrary ERP fields without interpreting them as HTML or authority. */
export function StructuredDetails({
  value,
  depth = 0,
  fieldKey = "",
}: {
  value: JsonValue;
  depth?: number;
  fieldKey?: string;
}) {
  const currency = useSessionStore(
    (state) => state.business?.currency ?? "BDT",
  );
  value = businessFields(value);
  if (Array.isArray(value))
    value = value.filter(
      (entry) =>
        entry !== null &&
        (typeof entry !== "object" || Object.keys(entry).length > 0),
    );
  if (value && typeof value === "object" && Object.keys(value).length === 0)
    return <span className="text-muted-foreground">No additional details</span>;
  if (value === null || value === undefined)
    return <span className="text-muted-foreground">Not specified</span>;
  if (depth > 6)
    return (
      <span className="text-muted-foreground">Additional nested details</span>
    );
  if (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (entry) =>
        entry &&
        typeof entry === "object" &&
        !Array.isArray(entry) &&
        Object.values(entry).every(
          (cell) => cell === null || typeof cell !== "object",
        ),
    )
  ) {
    const rows = value as JsonObject[];
    const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    return (
      <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Operation line items</caption>
          <thead className="bg-muted/40">
            <tr>
              {columns.map((key) => (
                <th
                  key={key}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-muted-foreground"
                >
                  {humanize(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {rows.map((row, index) => (
              <tr key={index} className="hover:bg-muted/20 transition-colors">
                {columns.map((key) => (
                  <td
                    key={key}
                    className="whitespace-nowrap px-3 py-2 text-sm text-foreground"
                  >
                    <StructuredDetails
                      value={row[key]}
                      depth={depth + 1}
                      fieldKey={key}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (Array.isArray(value)) {
    return (
      <ul className="space-y-1 pl-4 list-disc text-sm text-foreground">
        {value.map((entry, index) => (
          <li key={index}>
            <StructuredDetails
              value={entry}
              depth={depth + 1}
              fieldKey={fieldKey}
            />
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value);
    return (
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {entries.map(([key, entry]) => (
          <div key={key} className="flex flex-col">
            <dt className="text-xs font-medium text-muted-foreground">
              {humanize(key)}
            </dt>
            <dd className="mt-0.5 text-sm text-foreground font-medium">
              <StructuredDetails
                value={entry}
                depth={depth + 1}
                fieldKey={key}
              />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <span className="break-words">
      {typeof value === "number"
        ? new Intl.NumberFormat(
            "en-BD",
            /amount|price|total|cost|balance|rate/i.test(fieldKey) &&
              !/quantity|count|number/i.test(fieldKey)
              ? {
                  style: "currency",
                  currency: /^[A-Z]{3}$/.test(currency) ? currency : "BDT",
                }
              : { maximumFractionDigits: 3 },
          ).format(value)
        : typeof value === "boolean"
          ? value
            ? "Yes"
            : "No"
          : String(value)}
    </span>
  );
}

export function WelcomeScreen({
  suggest,
  disabled,
}: {
  suggest: (text: string) => void;
  disabled: boolean;
}) {
  const suggestions = [
    {
      icon: TrendingUp,
      title: "Sales overview",
      hint: "See how your business is doing",
      text: "Show today's sales report.",
    },
    {
      icon: Package,
      title: "Check inventory",
      hint: "Find products and available stock",
      text: "Show available rice stock.",
    },
    {
      icon: FileText,
      title: "Prepare a purchase",
      hint: "Start with your supplier and items",
      text: "Help me prepare a purchase.",
    },
    {
      icon: Users,
      title: "Find a customer",
      hint: "Look up details and balances",
      text: "Find a customer named Sabet.",
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-20rem)] py-6 sm:py-10 text-center w-full max-w-[800px] mx-auto animate-in fade-in duration-300">
      {/* Subtle Brand Badge */}
      <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary shadow-xs mb-4">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Hello Khata Assistant</span>
      </div>

      {/* Main Title */}
      <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-foreground max-w-[620px] leading-tight">
        Your business, one conversation away.
      </h2>

      {/* Description */}
      <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-[480px] leading-relaxed">
        Ask questions, review reports, or prepare a transaction. Type naturally
        or use your voice.
      </p>

      {/* Suggestion Cards Grid */}
      <div className="mt-8 grid w-full grid-cols-1 sm:grid-cols-2 gap-3.5">
        {suggestions.map(({ icon: Icon, title, hint, text }) => (
          <button
            key={title}
            type="button"
            disabled={disabled}
            onClick={() => suggest(text)}
            className="group relative flex items-start gap-3.5 p-4 rounded-2xl border border-border/70 bg-card hover:bg-card text-left transition-all duration-200 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-200 shadow-xs">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                  {title}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
              </div>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground line-clamp-1">
                {hint}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Trust & Review Assurance */}
      <p className="mt-7 flex items-center justify-center gap-1.5 text-xs text-muted-foreground/80">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <span>You review and confirm every change.</span>
      </p>
    </div>
  );
}

export interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text?: string;
  response?: PublicChatResponse;
  createdAt: number;
}

export function ChatMessage({
  entry,
  followUp,
  disabled,
  children,
  reviewedAction,
}: {
  entry: ChatEntry;
  followUp: (text: string) => void;
  disabled: boolean;
  children?: ReactNode;
  reviewedAction?: PendingAction;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const user = entry.role === "user";
  const currency = useSessionStore(
    (state) => state.business?.currency ?? "BDT",
  );
  const response = entry.response;
  const text =
    !user && response?.kind === "ANSWER" && response.reports?.length
      ? reportSummary(response.reports, currency)
      : (entry.text ??
        (response?.kind === "ANSWER" ? response.text : undefined));

  const copyText = () => {
    if (text) {
      navigator.clipboard.writeText(text);
      setCopied(true);
    }
  };

  return (
    <article
      className={cn(
        "flex w-full min-w-0 gap-3 sm:gap-4 transition-all duration-200 animate-in fade-in duration-200",
        user ? "justify-end" : "justify-start"
      )}
      aria-label={user ? "Your message" : "Assistant message"}
    >
      {/* Assistant Avatar */}
      {!user && (
        <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary shadow-xs mt-0.5">
          <Bot className="h-4 w-4" />
        </span>
      )}

      {/* Message Container */}
      <div
        className={cn(
          "min-w-0 flex flex-col",
          user ? "items-end max-w-[85%] sm:max-w-[75%]" : "flex-1"
        )}
      >
        {/* Meta Bar */}
        <div
          className={cn(
            "mb-1 flex items-center gap-2 text-[11px] text-muted-foreground/70",
            user ? "justify-end" : "justify-start"
          )}
        >
          <span className="font-medium text-muted-foreground">{user ? "You" : "HelloKhata AI"}</span>
          <span>·</span>
          <time dateTime={new Date(entry.createdAt).toISOString()}>
            {new Date(entry.createdAt).toLocaleTimeString("en-BD", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        </div>

        {/* Content Body */}
        {text && (
          <div
            className={cn(
              "w-full",
              user
                ? "rounded-2xl border border-border/80 bg-card px-4 py-3 text-sm leading-relaxed text-foreground shadow-xs whitespace-pre-wrap break-words"
                : "chat-markdown text-sm sm:text-base leading-7 sm:leading-8 text-foreground"
            )}
          >
            {user ? (
              <p>{text}</p>
            ) : (
              <ReactMarkdown
                skipHtml
                components={{
                  a: ({ children: content }) => (
                    <span className="text-primary underline decoration-primary/40 underline-offset-2 font-medium">
                      {content}
                    </span>
                  ),
                  p: ({ children: content }) => (
                    <p className="mb-3.5 whitespace-pre-wrap break-words last:mb-0">
                      {content}
                    </p>
                  ),
                  ul: ({ children: content }) => (
                    <ul className="mb-3.5 list-disc space-y-1.5 pl-5 marker:text-primary">
                      {content}
                    </ul>
                  ),
                  ol: ({ children: content }) => (
                    <ol className="mb-3.5 list-decimal space-y-1.5 pl-5 marker:text-primary font-medium">
                      {content}
                    </ol>
                  ),
                  li: ({ children: content }) => (
                    <li className="font-normal">{content}</li>
                  ),
                  code: ({ children: content }) => (
                    <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground font-semibold">
                      {content}
                    </code>
                  ),
                  pre: ({ children: content }) => (
                    <pre className="my-3 max-w-full overflow-auto rounded-xl border border-border/70 bg-card p-3.5 font-mono text-xs shadow-xs">
                      {content}
                    </pre>
                  ),
                  h1: ({ children: content }) => (
                    <h2 className="mb-2.5 mt-4 text-xl font-bold tracking-tight text-foreground first:mt-0">
                      {content}
                    </h2>
                  ),
                  h2: ({ children: content }) => (
                    <h3 className="mb-2 mt-3.5 text-lg font-semibold tracking-tight text-foreground first:mt-0">
                      {content}
                    </h3>
                  ),
                  h3: ({ children: content }) => (
                    <h4 className="mb-1.5 mt-3 text-base font-semibold text-foreground first:mt-0">
                      {content}
                    </h4>
                  ),
                  table: ({ children: content }) => (
                    <div className="my-3 overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
                      <table className="w-full text-left text-sm">{content}</table>
                    </div>
                  ),
                  th: ({ children: content }) => (
                    <th className="border-b border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground">
                      {content}
                    </th>
                  ),
                  td: ({ children: content }) => (
                    <td className="border-b border-border/40 px-3 py-2 text-sm last:border-b-0">
                      {content}
                    </td>
                  ),
                }}
              >
                {text}
              </ReactMarkdown>
            )}
          </div>
        )}

        {/* Copy / Actions Bar for Assistant */}
        {!user && text && (
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={copyText}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-muted-foreground hover:bg-card hover:text-foreground border border-transparent hover:border-border/60 transition-all cursor-pointer shadow-none hover:shadow-xs active:scale-95"
              title={copied ? "Copied" : "Copy response"}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[11px] font-medium text-primary">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Reports / Data Tables */}
        {response?.kind === "ANSWER" &&
          response.reports?.map((report) => (
            <div key={report.toolCallId} className="mt-4 w-full">
              <ReportTable
                report={report}
                followUp={followUp}
                disabled={disabled}
              />
            </div>
          ))}

        {/* Pending Action Review fallback */}
        {response?.kind === "PENDING_ACTION" && !children && (
          <div className="mt-3 w-full rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs">
            <p className="mb-2 text-sm font-semibold text-foreground">
              {operationTitle(response.action.call.name)}
            </p>
            <p className="whitespace-pre-wrap text-sm text-muted-foreground leading-relaxed">
              {readableSummary(response.action.summary)}
            </p>
            <details className="mt-3.5 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-medium hover:text-foreground transition-colors">
                Review details
              </summary>
              <div className="mt-3">
                <StructuredDetails
                  value={reviewPresentation(response.action)}
                />
              </div>
            </details>
            <p className="mt-3 text-xs text-muted-foreground/80 italic">
              Previous review. Use the current action status below.
            </p>
          </div>
        )}

        {/* Receipt / Completed Transaction */}
        {response?.kind === "RECEIPT" && (
          <div className="mt-3 w-full rounded-2xl border border-[color:var(--emerald)]/30 bg-card p-4 sm:p-5 shadow-xs">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--emerald)]">
              <CheckCircle2 className="h-5 w-5" />
              <span>Transaction completed</span>
            </p>
            <StructuredDetails value={response.receipt.result} />
            {reviewedAction && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-muted-foreground font-medium hover:text-foreground transition-colors">
                  Transaction items and payment
                </summary>
                <div className="mt-3">
                  <StructuredDetails
                    value={reviewPresentation(reviewedAction)}
                  />
                </div>
              </details>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Completed{" "}
              {new Date(response.receipt.completedAtMs).toLocaleString("en-BD")}
            </p>
          </div>
        )}

        {/* Terminal Outcome */}
        {response?.kind === "ACTION_TERMINAL" && (
          <div className="mt-3 w-full rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-xs">
            <p className="font-semibold text-sm text-foreground">
              {response.outcome.status === "REJECTED"
                ? "Action rejected"
                : response.outcome.status === "EXPIRED"
                  ? "Review expired"
                  : "Action could not be completed"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              The ERP confirmed that this action was not executed.
            </p>
          </div>
        )}

        {/* Children (e.g. Active ActionReviewCard or Candidate options) */}
        {children && <div className="mt-3 w-full">{children}</div>}
      </div>
    </article>
  );
}

export function ErrorNotice({ code }: { code: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive shadow-xs animate-in fade-in duration-200"
    >
      <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold">Unable to complete request</p>
        <p className="text-xs text-destructive/80 mt-0.5">{code}</p>
      </div>
    </div>
  );
}
