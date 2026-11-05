"use client";

import { useEffect, useRef } from "react";

export interface UseBarcodeScannerOptions {
  /** Callback invoked when a complete barcode sequence is detected */
  onScan: (barcode: string) => void | Promise<void>;
  /** Whether the scanner listener is currently active (default: true) */
  enabled?: boolean;
  /** Minimum number of characters for a valid barcode (default: 3) */
  minChars?: number;
  /** Maximum millisecond interval between keystrokes to qualify as scanner wedge (default: 50ms) */
  maxKeyInterval?: number;
  /** Keys that denote the end of the barcode scan transmission (default: ['Enter']) */
  endKeys?: string[];
  /**
   * If true, ignore key events when focused on input/textarea unless it has data-barcode-input.
   * Default is false so scanners function globally anywhere on the POS screen.
   */
  ignoreInInputs?: boolean;
}

/**
 * Hook to capture physical USB & Bluetooth barcode scanner input via keyboard wedge.
 * Barcode guns type characters in rapid succession (<50ms) followed by an Enter key.
 */
export function useBarcodeScanner({
  onScan,
  enabled = true,
  minChars = 3,
  maxKeyInterval = 60,
  endKeys = ["Enter"],
  ignoreInInputs = false,
}: UseBarcodeScannerOptions) {
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let buffer = "";
    let lastKeyTime = 0;
    let keyIntervals: number[] = [];
    let resetTimer: ReturnType<typeof setTimeout> | null = null;

    const clearBuffer = () => {
      buffer = "";
      keyIntervals = [];
      lastKeyTime = 0;
      if (resetTimer) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isInput =
        tagName === "input" ||
        tagName === "textarea" ||
        target?.isContentEditable;

      // If ignoreInInputs is set, bypass when inside text fields unless marked as barcode receiver
      if (ignoreInInputs && isInput && !target?.hasAttribute("data-barcode-input")) {
        return;
      }

      // Ignore modifier keys alone
      if (
        event.key === "Shift" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Meta" ||
        event.key === "CapsLock"
      ) {
        return;
      }

      const now = Date.now();
      const interval = lastKeyTime > 0 ? now - lastKeyTime : 0;

      // Check for termination key (typically Enter)
      if (endKeys.includes(event.key)) {
        if (buffer.length >= minChars) {
          // Verify that keystroke intervals are characteristic of a scanner gun
          // Average interval should be low (scanners transmit keys at 5ms-30ms)
          const avgInterval =
            keyIntervals.length > 0
              ? keyIntervals.reduce((a, b) => a + b, 0) / keyIntervals.length
              : 0;

          // If intervals were sufficiently rapid or the buffer was accumulated quickly
          const isScannerSpeed = keyIntervals.length === 0 || avgInterval <= maxKeyInterval * 1.5;

          if (isScannerSpeed) {
            const scannedCode = buffer.trim();
            clearBuffer();

            // Prevent default form submission or newline
            event.preventDefault();
            event.stopPropagation();

            if (scannedCode) {
              onScanRef.current(scannedCode);
            }
            return;
          }
        }

        // If not a scanner burst, just reset the buffer
        clearBuffer();
        return;
      }

      // Only buffer printable characters
      if (event.key.length === 1) {
        // If interval since last key is too long, reset buffer (user is typing manually)
        if (lastKeyTime > 0 && interval > maxKeyInterval * 2) {
          buffer = event.key;
          keyIntervals = [];
        } else {
          buffer += event.key;
          if (lastKeyTime > 0) {
            keyIntervals.push(interval);
          }
        }

        lastKeyTime = now;

        // Auto-clear buffer if no key arrives for 300ms (end of stream without Enter)
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          clearBuffer();
        }, 300);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [enabled, minChars, maxKeyInterval, endKeys, ignoreInInputs]);
}

