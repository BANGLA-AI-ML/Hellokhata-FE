// Hello Khata SME Store - Utility & Helper Functions
// বাংলা সংখ্যা, মুদ্রা, গ্রামার ও ভয়েস কমান্ড পার্সার

export const BN = '০১২৩৪৫৬৭৮৯';

export const bn = (s: string | number): string =>
  String(s ?? '').replace(/[0-9]/g, (d) => BN[Number(d)]);

export const en = (s: string | number | null | undefined): string =>
  String(s ?? '').replace(/[০-৯]/g, (c) => String(BN.indexOf(c)));

export const num = (s: string | number | null | undefined): number => {
  const t = en(s).replace(/[,৳\s]/g, '');
  if (t === '') return NaN;
  const v = Number(t);
  return isFinite(v) ? v : NaN;
};

export const money = (n: number | null | undefined): string => {
  const r = Math.round(n || 0);
  return (r < 0 ? '−' : '') + '৳' + bn(Math.abs(r).toLocaleString('en-IN'));
};

export const qn = (q: number): string => bn(String(Math.round(q * 100) / 100));

export const uid = (): string => Math.random().toString(36).slice(2, 10);

export const sum = <T>(a: T[], f: (x: T) => number): number =>
  a.reduce((s, x) => s + (f(x) || 0), 0);

// Bangla grammar: রহিম → রহিমের / রহিমকে, সালমা আপা → সালমা আপার
export const poss = (n: string): string => {
  n = String(n || '').trim();
  if (/[)\]]$/.test(n)) return n + '-এর';
  return /[া-ৌ]$/.test(n) ? n + 'র' : n + 'ের';
};

export const obj = (n: string): string => {
  n = String(n || '').trim();
  return /[)\]]$/.test(n) ? n + '-কে' : n + 'কে';
};

const RAW_QWORDS: [string, number][] = [
  ['সোয়া', 1.25],
  ['দেড়', 1.5],
  ['আড়াই', 2.5],
  ['পৌনে', 0.75],
  ['আধা', 0.5],
  ['এক', 1],
  ['দুই', 2],
  ['তিন', 3],
  ['চার', 4],
  ['পাঁচ', 5],
  ['ছয়', 6],
  ['সাত', 7],
  ['আট', 8],
  ['নয়', 9],
  ['দশ', 10],
];

export const QWORDS: [string, number][] = RAW_QWORDS.map(([w, v]) => [w.normalize('NFC'), v]);

export const qtyNum = (s: string | number): number => {
  const n = num(s);
  if (!isNaN(n)) return n;
  const t = String(s || '').normalize('NFC').trim();
  const hit = QWORDS.find(([w]) => t === w);
  return hit ? hit[1] : NaN;
};

export const norm = (s: string): string =>
  en(s).normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

export const startOfDay = (d: number | string | Date): number => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

export const MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

export const fmtDate = (d: string | number | Date): string => {
  const x = new Date(d);
  return bn(x.getDate()) + ' ' + MONTHS[x.getMonth()];
};

export const daysSince = (d: string | number | Date): number =>
  Math.round((startOfDay(Date.now()) - startOfDay(d)) / 864e5);

export const METHOD_LABELS: Record<string, string> = {
  cash: 'নগদ',
  bkash: 'বিকাশ',
  nagad: 'Nagad',
  bank: 'ব্যাংক',
};

export const EXPENSE_CATEGORIES: [string, string[]][] = [
  ['ভাড়া', ['ভাড়া', 'rent']],
  ['বিদ্যুৎ', ['বিদ্যুৎ', 'কারেন্ট', 'বিল']],
  ['বেতন', ['বেতন', 'মজুরি']],
  ['চা-নাস্তা', ['চা', 'নাস্তা', 'খাবার']],
  ['যাতায়াত', ['ভ্যান', 'রিকশা', 'গাড়ি', 'যাতায়াত', 'পরিবহন']],
  ['মোবাইল', ['মোবাইল', 'রিচার্জ', 'ইন্টারনেট']],
  ['অন্যান্য', []],
];

export const guessCat = (t: string): string => {
  const s = norm(t);
  for (const [c, ws] of EXPENSE_CATEGORIES) {
    if (ws.some((w) => s.includes(norm(w)))) return c;
  }
  return 'অন্যান্য';
};

export const guessUnit = (name: string): string => {
  const s = norm(name);
  if (/চাল|ডাল|চিনি|আলু|পেঁয়াজ|পেয়াজ|রসুন|আদা|মরিচ|ময়দা/.test(s)) return 'কেজি';
  if (/তেল/.test(s)) return 'লিটার';
  if (/ডিম/.test(s)) return 'হালি';
  return 'পিস';
};

export const SMS_DEF_TPL: Record<string, string> = {
  reminder: '{shop}: আপনার বাকি {due}। সুবিধামতো দিয়ে যাবেন। ধন্যবাদ।',
  due: '{shop}: আজ {amount} বাকি যোগ হলো। মোট বাকি {due}।',
  payment: '{shop}: {amount} জমা পেয়েছি। বাকি {due}। ধন্যবাদ।',
  receipt: '{shop}: {amount} কেনাকাটার জন্য ধন্যবাদ।',
};

export const SMS_KIND: Record<string, string> = {
  reminder: 'বাকির রিমাইন্ডার',
  due: 'বাকির রসিদ',
  payment: 'জমার রসিদ',
  receipt: 'বিক্রির রসিদ',
};

export const SMS_PACKS: [number, number][] = [
  [100, 50],
  [500, 230],
  [1000, 440],
];

export const BLOCK_WORDS = [
  'মামলা', 'পুলিশ', 'হুমকি', 'শেষ সুযোগ', 'নইলে', 'নাইলে',
  'খবর আছে', 'বাড়িতে আসব', 'বাড়িতে আসবো', 'ইজ্জত', 'অপমান', 'দেখে নেব', 'দেখে নিব'
].map((w) => w.normalize('NFC'));

export const smsParts = (text: string) => {
  const uni = /[^\x00-\x7F]/.test(text);
  const n = text.length;
  const single = uni ? 70 : 160;
  const multi = uni ? 67 : 153;
  return {
    n,
    uni,
    single,
    parts: n === 0 ? 0 : n <= single ? 1 : Math.ceil(n / multi),
  };
};

export const validPhone = (ph: string): boolean => /^01[3-9]\d{8}$/.test(ph || '');

export const isNight = (d?: Date): boolean => {
  const h = (d || new Date()).getHours();
  return h >= 21 || h < 9;
};

export const nextMorning = (): string => {
  const d = new Date();
  if (d.getHours() >= 21) d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d.toISOString();
};

export const smsBadWords = (text: string): string[] => {
  const t = text.normalize('NFC');
  return BLOCK_WORDS.filter((w) => t.includes(w));
};

export const greetTime = (): string => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'শুভ সকাল';
  if (h < 17 && h >= 12) return 'শুভ দুপুর';
  if (h >= 17 && h < 21) return 'শুভ সন্ধ্যা';
  return 'শুভ রাত্রি';
};
