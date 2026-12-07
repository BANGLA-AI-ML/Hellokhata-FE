// Hello Khata OS - Custom Hooks Index
// হ্যালো খাতা - কাস্টম হুক ইনডেক্স

'use client';

import { useUiStore } from '@/stores/uiStore';
import {
  formatMoney as formatMoneyUtil,
  formatNumber as formatNumberUtil,
  formatPercent as formatPercentUtil,
  formatDate as formatDateUtil,
  formatTime as formatTimeUtil,
  formatDateTime as formatDateTimeUtil,
  type DateFormatStyle,
} from '@/utils/formatters';

// Import translations
import bnTranslations from '@/../public/locales/bn/translation.json';
import enTranslations from '@/../public/locales/en/translation.json';

const translations: Record<string, Record<string, unknown>> = {
  bn: bnTranslations,
  en: enTranslations,
};

// Helper function to get nested value from object using dot notation
function getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
  const keys = path.split('.');
  let current: unknown = obj;
  
  for (const key of keys) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return undefined;
    }
  }
  
  return typeof current === 'string' ? current : undefined;
}

// Translation hook with language switching
export function useAppTranslation() {
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);

  const changeLanguage = (lang: 'bn' | 'en') => {
    setLanguage(lang);
  };

  // Translation function that looks up the key in the translation files
  const t = (key: string): string => {
    const translation = getNestedValue(translations[language], key);
    if (translation) {
      return translation;
    }
    // Fallback to English if not found in current language
    const fallback = getNestedValue(translations['en'], key);
    if (fallback) {
      return fallback;
    }
    // Return the key itself if no translation found
    return key;
  };

  return {
    t,
    language,
    changeLanguage,
    isBangla: language === 'bn',
    isEnglish: language === 'en',
  };
}

// Format currency & numbers in BDT
export function useCurrency() {
  const { isBangla } = useAppTranslation();

  const formatMoney = (amount: number | string | null | undefined): string =>
    formatMoneyUtil(amount, isBangla);

  const formatCurrency = formatMoney;

  const formatNumber = (num: number | string | null | undefined): string =>
    formatNumberUtil(num, isBangla);

  const formatPercent = (num: number | string | null | undefined): string =>
    formatPercentUtil(num, isBangla);

  return { formatMoney, formatCurrency, formatNumber, formatPercent };
}

// Format date
export function useDateFormat() {
  const { isBangla } = useAppTranslation();

  const formatDate = (
    date: Date | string | null | undefined,
    format: DateFormatStyle = 'short',
  ): string => formatDateUtil(date, isBangla, format);

  const formatTime = (date: Date | string | null | undefined): string =>
    formatTimeUtil(date, isBangla);

  const formatDateTime = (date: Date | string | null | undefined): string =>
    formatDateTimeUtil(date, isBangla);

  return { formatDate, formatTime, formatDateTime };
}

// Unified hook combining money, number, and date formatters
export function useFormatters() {
  const currency = useCurrency();
  const date = useDateFormat();
  return { ...currency, ...date };
}

