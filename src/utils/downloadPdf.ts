import { toast } from "sonner";

/**
 * Downloads an invoice DOM element directly as a high-resolution PDF file.
 * Uses html2canvas for canvas rasterization and jsPDF for vector container output.
 * Fully compatible with thermal receipt rolls (continuous height) and normal A4/A5 sheets.
 */
export const downloadInvoiceAsPdf = async (
  element: HTMLElement,
  filename: string = "Invoice",
  paperSize: "A4" | "A5" = "A4",
  printerType: "normal" | "thermal" = "normal",
  isBangla: boolean = true
) => {
  if (typeof window === "undefined" || !element) return;

  const safeFilename = (filename || "Invoice")
    .replace(/[\\/*?:"<>|#]/g, "-")
    .replace(/\s+/g, "_")
    .trim() || "Invoice";

  const toastId = toast.loading(
    isBangla ? "ইনভয়েস PDF তৈরি হচ্ছে..." : "Generating Invoice PDF...",
    {
      description: isBangla
        ? "অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।"
        : "Please wait a moment.",
    }
  );

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    // Dynamic imports to prevent SSR execution issues
    const html2canvasModule = await import("html2canvas");
    const html2canvas = html2canvasModule.default || html2canvasModule;
    const jspdfModule = await import("jspdf");
    const jsPDFConstructor =
      jspdfModule.jsPDF ||
      (typeof jspdfModule.default === "function"
        ? jspdfModule.default
        : (jspdfModule.default as any)?.jsPDF);

    if (!jsPDFConstructor) {
      throw new Error("jsPDF লাইব্রেরি লোড করতে ব্যর্থ হয়েছে।");
    }

    const isThermal =
      printerType === "thermal" ||
      element.classList.contains("thermal-receipt") ||
      Boolean(element.querySelector(".thermal-receipt"));

    const UNSUPPORTED_COLOR_FN = /\b(?:ok)?(?:lab|lch)\(|\bcolor\(/i;
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = 1;
    colorCanvas.height = 1;
    const colorCtx = colorCanvas.getContext("2d", { willReadFrequently: true });

    const toSafeRgba = (colorVal: string, fallback: string): string => {
      if (!colorCtx) return fallback;
      try {
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillStyle = "#000000";
        colorCtx.fillStyle = colorVal;
        colorCtx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = colorCtx.getImageData(0, 0, 1, 1).data;
        const alpha = Number((a / 255).toFixed(3));
        return alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
      } catch {
        return fallback;
      }
    };

    const prepareClone = (clonedDoc: Document) => {
      // Force safe root colors so Tailwind v4 lab()/oklch() tokens don't leak into html2canvas
      clonedDoc.documentElement.style.setProperty("background-color", "#ffffff", "important");
      clonedDoc.documentElement.style.setProperty("color", "#0f172a", "important");
      clonedDoc.body.style.setProperty("background-color", "#ffffff", "important");
      clonedDoc.body.style.setProperty("color", "#0f172a", "important");

      // Ensure white background and crisp styling in cloned environment
      const clonedEl = clonedDoc.querySelector(
        isThermal ? ".thermal-receipt" : ".normal-invoice"
      ) as HTMLElement | null;

      if (clonedEl) {
        clonedEl.style.backgroundColor = "#ffffff";
        clonedEl.style.color = "#0f172a";
        clonedEl.style.boxShadow = "none";
        clonedEl.style.border = "none";
        clonedEl.style.position = "static";
        clonedEl.style.margin = "0 auto";
        if (clonedEl.parentElement) {
          clonedEl.parentElement.style.position = "static";
          clonedEl.parentElement.style.left = "0";
          clonedEl.parentElement.style.top = "0";
          clonedEl.parentElement.style.opacity = "1";
          clonedEl.parentElement.style.visibility = "visible";
          clonedEl.parentElement.style.backgroundColor = "#ffffff";
        }
      }

      // Handle images to prevent cross-origin canvas security tainting
      clonedDoc.querySelectorAll("img").forEach((img) => {
        try {
          img.crossOrigin = "anonymous";
          img.onerror = () => {
            img.style.display = "none";
          };
          if (img.complete && img.naturalWidth === 0) {
            img.style.display = "none";
          }
        } catch {
          img.style.display = "none";
        }
      });

      // Convert any computed lab()/oklab()/oklch()/color() values to sRGB for html2canvas
      const view = clonedDoc.defaultView;
      const colorProps: [string, string][] = [
        ["color", "#0f172a"],
        ["background-color", "transparent"],
        ["border-top-color", "#e2e8f0"],
        ["border-right-color", "#e2e8f0"],
        ["border-bottom-color", "#e2e8f0"],
        ["border-left-color", "#e2e8f0"],
        ["outline-color", "transparent"],
        ["text-decoration-color", "#0f172a"],
        ["caret-color", "#0f172a"],
        ["column-rule-color", "transparent"],
        ["fill", "#0f172a"],
        ["stroke", "#0f172a"],
      ];

      clonedDoc.querySelectorAll<HTMLElement | SVGElement>("*").forEach((node) => {
        if (!view || !("style" in node)) return;
        const computed = view.getComputedStyle(node);

        for (const [prop, fallback] of colorProps) {
          const val = computed.getPropertyValue(prop);
          if (val && UNSUPPORTED_COLOR_FN.test(val)) {
            node.style.setProperty(prop, toSafeRgba(val, fallback), "important");
          }
        }

        const boxShadow = computed.getPropertyValue("box-shadow");
        if (boxShadow && UNSUPPORTED_COLOR_FN.test(boxShadow)) {
          node.style.setProperty("box-shadow", "none", "important");
        }

        const bgImage = computed.getPropertyValue("background-image");
        if (bgImage && UNSUPPORTED_COLOR_FN.test(bgImage)) {
          node.style.setProperty("background-image", "none", "important");
        }
      });
    };

    // Render high-DPI canvas from DOM element
    let canvas: HTMLCanvasElement;
    try {
      canvas = await html2canvas(element, {
        scale: isThermal ? 3 : 2.5,
        useCORS: true,
        allowTaint: false,
        imageTimeout: 4000,
        logging: false,
        backgroundColor: "#ffffff",
        onclone: prepareClone,
      });
    } catch (renderErr) {
      console.warn("Primary html2canvas render failed, retrying clean clone...", renderErr);
      canvas = await html2canvas(element, {
        scale: 2,
        useCORS: false,
        allowTaint: false,
        imageTimeout: 2000,
        logging: false,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc: Document) => {
          prepareClone(clonedDoc);
          clonedDoc.querySelectorAll("img").forEach((img) => {
            img.style.display = "none";
          });
        },
      });
    }

    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      throw new Error("ক্যানভাস রেন্ডার করতে ব্যর্থ হয়েছে।");
    }

    let imgData: string;
    try {
      imgData = canvas.toDataURL("image/jpeg", 0.98);
    } catch (taintErr) {
      console.warn("Canvas export tainted, generating clean fallback without external images...", taintErr);
      const cleanCanvas = await html2canvas(element, {
        scale: isThermal ? 3 : 2,
        useCORS: false,
        allowTaint: false,
        logging: false,
        backgroundColor: "#ffffff",
        onclone: (clonedDoc: Document) => {
          prepareClone(clonedDoc);
          clonedDoc.querySelectorAll("img").forEach((img) => {
            img.style.display = "none";
          });
        },
      });
      imgData = cleanCanvas.toDataURL("image/jpeg", 0.98);
    }

    if (isThermal) {
      // Continuous roll calculation: 80mm width with dynamic content height
      const pdfWidth = 80;
      const marginMm = 2;
      const contentWidth = pdfWidth - marginMm * 2;
      const contentHeight = (canvas.height * contentWidth) / canvas.width;
      const pdfHeight = Math.max(60, contentHeight + marginMm * 2);

      const pdf = new jsPDFConstructor({
        orientation: "portrait",
        unit: "mm",
        format: [pdfWidth, pdfHeight],
      });

      pdf.addImage(imgData, "JPEG", marginMm, marginMm, contentWidth, contentHeight);
      pdf.save(`${safeFilename}.pdf`);
    } else {
      // Standard A4 or A5 sheet calculation
      const isA5 = (paperSize || "A4").toUpperCase() === "A5";
      const pageWidth = isA5 ? 148 : 210;
      const pageHeight = isA5 ? 210 : 297;
      const marginMm = 8;
      const printableWidth = pageWidth - marginMm * 2;
      const printableHeight = pageHeight - marginMm * 2;
      const totalImgHeight = (canvas.height * printableWidth) / canvas.width;

      const pdf = new jsPDFConstructor({
        orientation: "portrait",
        unit: "mm",
        format: isA5 ? "a5" : "a4",
      });

      if (totalImgHeight <= printableHeight) {
        // Fits comfortably on 1 page
        pdf.addImage(imgData, "JPEG", marginMm, marginMm, printableWidth, totalImgHeight);
      } else if (totalImgHeight <= printableHeight * 1.45) {
        // Slightly taller than 1 page: scale down proportionally to stay on 1 crisp page
        const fitHeight = printableHeight;
        const fitWidth = (canvas.width * fitHeight) / canvas.height;
        const offsetX = (pageWidth - fitWidth) / 2;
        pdf.addImage(imgData, "JPEG", offsetX, marginMm, fitWidth, fitHeight);
      } else {
        // Truly long multi-page invoice: slice canvas cleanly along [data-pdf-block] boundaries (zero duplication)
        const rootRect = element.getBoundingClientRect();
        const scaleY = rootRect.height > 0 ? canvas.height / rootRect.height : 1;
        const blockRects = Array.from(
          element.querySelectorAll<HTMLElement>("[data-pdf-block='true']")
        ).map((block) => {
          const r = block.getBoundingClientRect();
          return {
            top: Math.max(0, Math.floor((r.top - rootRect.top) * scaleY)),
            bottom: Math.min(canvas.height, Math.ceil((r.bottom - rootRect.top) * scaleY)),
          };
        });

        const maxSlicePx = Math.floor((printableHeight * canvas.width) / printableWidth);
        const slices: { startY: number; endY: number }[] = [];
        let cursorY = 0;

        while (cursorY < canvas.height) {
          let targetEnd = Math.min(canvas.height, cursorY + maxSlicePx);

          if (targetEnd < canvas.height) {
            // Find any block that straddles targetEnd and break cleanly above it
            const crossing = blockRects.find(
              (b) => b.top > cursorY && b.top < targetEnd && b.bottom > targetEnd
            );
            if (crossing && crossing.top > cursorY + 40) {
              targetEnd = crossing.top;
            }
          }

          if (targetEnd <= cursorY) {
            targetEnd = Math.min(canvas.height, cursorY + maxSlicePx);
          }

          slices.push({ startY: cursorY, endY: targetEnd });
          cursorY = targetEnd;
        }

        slices.forEach((slice, idx) => {
          const sliceHeightPx = slice.endY - slice.startY;
          if (sliceHeightPx <= 0) return;

          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceHeightPx;
          const sCtx = sliceCanvas.getContext("2d");
          if (!sCtx) return;

          sCtx.fillStyle = "#ffffff";
          sCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
          sCtx.drawImage(
            canvas,
            0,
            slice.startY,
            canvas.width,
            sliceHeightPx,
            0,
            0,
            canvas.width,
            sliceHeightPx
          );

          const sliceImg = sliceCanvas.toDataURL("image/jpeg", 0.98);
          const sliceHeightMm = (sliceHeightPx * printableWidth) / canvas.width;

          if (idx > 0) pdf.addPage();
          pdf.addImage(sliceImg, "JPEG", marginMm, marginMm, printableWidth, sliceHeightMm);
        });
      }

      pdf.save(`${safeFilename}.pdf`);
    }

    toast.success(
      isBangla ? "PDF ডাউনলোড সম্পন্ন হয়েছে" : "PDF downloaded successfully",
      {
        id: toastId,
        description: isBangla
          ? `${safeFilename}.pdf ফাইলটি আপনার ডিভাইসে সেভ করা হয়েছে।`
          : `${safeFilename}.pdf has been saved to your device.`,
      }
    );
  } catch (error: any) {
    console.error("PDF Download Error:", error);
    toast.error(
      isBangla ? "PDF ডাউনলোড ব্যর্থ হয়েছে" : "PDF download failed",
      {
        id: toastId,
        description:
          error?.message ||
          (isBangla
            ? "ইনভয়েস PDF তৈরি করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।"
            : "Could not generate invoice PDF. Please try again."),
      }
    );
  }
};
