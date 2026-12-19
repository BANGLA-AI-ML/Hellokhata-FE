/**
 * Converts a numeric amount to English or Bengali words for financial invoices.
 */
export function amountToWords(amount: number, isBangla: boolean = false): string {
  const total = Math.max(0, amount);
  const num = Math.floor(total);
  const paisa = Math.round((total - num) * 100);

  if (num === 0 && paisa === 0) {
    return isBangla ? "শূন্য টাকা মাত্র" : "Zero Taka Only";
  }

  if (isBangla) {
    const ones = [
      "", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়", "দশ",
      "এগারো", "বারো", "তেরো", "চোদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ", "বিশ",
      "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ", "ত্রিশ",
      "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ", "চল্লিশ",
      "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ", "পঞ্চাশ",
      "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট", "ষাট",
      "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর", "সত্তর",
      "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি", "আশি",
      "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "অষ্টআশি", "ঊননব্বই", "নব্বই",
      "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
    ];

    const convertBn = (n: number): string => {
      if (n === 0) return "";
      if (n < 100) return ones[n];
      if (n < 1000) {
        const h = Math.floor(n / 100);
        const rem = n % 100;
        return `${ones[h]} শত ${rem > 0 ? convertBn(rem) : ""}`.trim();
      }
      if (n < 100000) {
        const th = Math.floor(n / 1000);
        const rem = n % 1000;
        return `${convertBn(th)} হাজার ${rem > 0 ? convertBn(rem) : ""}`.trim();
      }
      if (n < 10000000) {
        const l = Math.floor(n / 100000);
        const rem = n % 100000;
        return `${convertBn(l)} লাখ ${rem > 0 ? convertBn(rem) : ""}`.trim();
      }
      const c = Math.floor(n / 10000000);
      const rem = n % 10000000;
      return `${convertBn(c)} কোটি ${rem > 0 ? convertBn(rem) : ""}`.trim();
    };

    if (num === 0 && paisa > 0) {
      return `${convertBn(paisa)} পয়সা মাত্র`;
    }
    if (paisa > 0) {
      return `${convertBn(num)} টাকা ${convertBn(paisa)} পয়সা মাত্র`;
    }
    return `${convertBn(num)} টাকা মাত্র`;
  }

  const a = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
    "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const inWordsEn = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return a[n];
    if (n < 100) return `${b[Math.floor(n / 10)]} ${a[n % 10]}`.trim();
    if (n < 1000) {
      const h = Math.floor(n / 100);
      const rem = n % 100;
      return `${a[h]} Hundred ${rem > 0 ? inWordsEn(rem) : ""}`.trim();
    }
    if (n < 100000) {
      const th = Math.floor(n / 1000);
      const rem = n % 1000;
      return `${inWordsEn(th)} Thousand ${rem > 0 ? inWordsEn(rem) : ""}`.trim();
    }
    if (n < 10000000) {
      const l = Math.floor(n / 100000);
      const rem = n % 100000;
      return `${inWordsEn(l)} Lakh ${rem > 0 ? inWordsEn(rem) : ""}`.trim();
    }
    const c = Math.floor(n / 10000000);
    const rem = n % 10000000;
    return `${inWordsEn(c)} Crore ${rem > 0 ? inWordsEn(rem) : ""}`.trim();
  };

  if (num === 0 && paisa > 0) {
    return `${inWordsEn(paisa)} Paisa Only`;
  }
  if (paisa > 0) {
    return `${inWordsEn(num)} Taka and ${inWordsEn(paisa)} Paisa Only`;
  }
  return `${inWordsEn(num)} Taka Only`;
}
