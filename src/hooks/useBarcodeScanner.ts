"use client";

import { useEffect, useRef } from "react";

export type BarcodeScanHandler = (barcode: string) => void;

export interface UseBarcodeScannerOptions {
  onScan: BarcodeScanHandler;
}

/**
 * Clean, lightweight hook to capture physical USB & Bluetooth barcode scanner input.
 * Hardware scanners act as fast keyboards that type characters (< 50ms) and end with 'Enter'.
 *
 * Usage:
 *   useBarcodeScanner((barcode) => handleScan(barcode));
 */
export function useBarcodeScanner(
  optionsOrHandler: BarcodeScanHandler | UseBarcodeScannerOptions
) {
  const handler =
    typeof optionsOrHandler === "function"
      ? optionsOrHandler
      : optionsOrHandler?.onScan;

  const onScanRef = useRef(handler);
  useEffect(() => {
    onScanRef.current = handler;
  }, [handler]);

  useEffect(() => {
    let barcode = "";
    let lastKeyTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();
      const isFastKeystroke = now - lastKeyTime < 50; // Scanner keys arrive < 50ms apart
      lastKeyTime = now;

      // 1. Scanner finishes transmission with 'Enter'
      if (e.key === "Enter" || e.key === 'Tab') {
        if (barcode.length >= 3) {
          e.preventDefault();
          onScanRef.current?.(barcode.trim());
        }
        barcode = "";
        return;
      }

      // 2. If keystroke interval > 50ms, it's manual human typing — reset buffer
      if (!isFastKeystroke) {
        barcode = "";
      }

      // 3. Collect printable characters
      if (e.key.length === 1) {
        barcode += e.key;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
