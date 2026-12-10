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
  printerType: "normal" | "thermal" = "normal"
) => {
  if (typeof window === "undefined" || !element) return;

  const safeFilename = (filename || "Invoice")
    .replace(/[\\/*?:"<>|#]/g, "-")
    .replace(/\s+/g, "_")
    .trim() || "Invoice";

  const toastId = toast.loading("ইনভয়েস PDF তৈরি হচ্ছে...", {
    description: "অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।",
  });

  try {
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

    const prepareClone = (clonedDoc: Document) => {
      // Ensure white background and crisp styling in cloned environment
      const clonedEl = clonedDoc.querySelector(
        isThermal ? ".thermal-receipt" : ".normal-invoice"
      ) as HTMLElement | null;

      if (clonedEl) {
        clonedEl.style.backgroundColor = "#ffffff";
        clonedEl.style.color = "#0f172a";
        clonedEl.style.boxShadow = "none";
        clonedEl.style.position = "static";
        clonedEl.style.margin = "0 auto";
        if (clonedEl.parentElement) {
          clonedEl.parentElement.style.position = "static";
          clonedEl.parentElement.style.left = "0";
          clonedEl.parentElement.style.top = "0";
          clonedEl.parentElement.style.opacity = "1";
          clonedEl.parentElement.style.visibility = "visible";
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

      // Neutralize any inline style oklab/oklch values
      clonedDoc.querySelectorAll<HTMLElement>("*").forEach((node) => {
        if (node.style) {
          if (node.style.color?.includes("okl")) node.style.color = "#0f172a";
          if (node.style.backgroundColor?.includes("okl"))
            node.style.backgroundColor = "#ffffff";
          if (node.style.borderColor?.includes("okl"))
            node.style.borderColor = "#e2e8f0";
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
      } else {
        // Multi-page handling for extensive item tables
        let heightLeft = totalImgHeight;
        let position = marginMm;

        pdf.addImage(imgData, "JPEG", marginMm, position, printableWidth, totalImgHeight);
        heightLeft -= printableHeight;

        while (heightLeft > 0) {
          position = position - printableHeight;
          pdf.addPage();
          pdf.addImage(imgData, "JPEG", marginMm, position, printableWidth, totalImgHeight);
          heightLeft -= printableHeight;
        }
      }

      pdf.save(`${safeFilename}.pdf`);
    }

    toast.success("PDF ডাউনলোড সম্পন্ন হয়েছে", {
      id: toastId,
      description: `${safeFilename}.pdf ফাইলটি আপনার ডিভাইসে সেভ করা হয়েছে।`,
    });
  } catch (error: any) {
    console.error("PDF Download Error:", error);
    toast.error("PDF ডাউনলোড ব্যর্থ হয়েছে", {
      id: toastId,
      description: error?.message || "ইনভয়েস PDF তৈরি করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।",
    });
  }
};
