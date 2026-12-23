// Hello Khata SME Store - Type Definitions
// হ্যালো খাতা ক্ষুদ্র ব্যবসায়ী মুদি/রিটেইল স্টোর টাইপস

export type SmeView =
  | 'home'
  | 'sell'
  | 'khata'
  | 'party'
  | 'more'
  | 'products'
  | 'purchase'
  | 'dayclose'
  | 'reports'
  | 'fixit'
  | 'settings'
  | 'history'
  | 'sms'
  | 'smslog'
  | 'ai';

export type SmeSheetType =
  | 'checkout'
  | 'quick'
  | 'newProduct'
  | 'due'
  | 'payin'
  | 'payout'
  | 'expense'
  | 'draw'
  | 'product'
  | 'partyEdit'
  | 'remind'
  | 'bulk'
  | 'buySms'
  | 'cartLine'
  | 'discount'
  | 'return'
  | 'delTxn'
  | 'opening'
  | 'wallet'
  | 'backup'
  | 'restore'
  | 'bhai'
  | 'confirm'
  | 'setup';

export interface SmeProduct {
  id: string;
  name: string;
  unit: string;
  price: number;
  cost: number | null;
  low: number;
}

export type PartyType = 'customer' | 'supplier';

export interface SmeParty {
  id: string;
  type: PartyType;
  name: string;
  phone: string;
}

export type SmePaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank';

export interface SmeCartItem {
  pid: string;
  qty: number;
  price: number;
}

export interface SmeTxnLine {
  pid: string;
  qty: number;
  price?: number;
  cost?: number | null;
  delta?: number;
}

export type SmeTxnType =
  | 'sale'
  | 'purchase'
  | 'due'
  | 'payin'
  | 'payout'
  | 'expense'
  | 'draw'
  | 'return'
  | 'adjust'
  | 'dayclose'
  | 'close'
  | 'wset';

export interface SmeTransaction {
  id: string;
  type: SmeTxnType;
  date: string;
  partyId?: string | null;
  lines?: SmeTxnLine[];
  total?: number;
  paid?: number;
  amount?: number;
  method?: SmePaymentMethod;
  discount?: number;
  note?: string;
  category?: string;
  opening?: boolean;
  quick?: boolean;
  refund?: 'cash' | 'due';
  restock?: boolean;
  dir?: 'in' | 'out';
  expected?: number;
  counted?: number;
  reason?: string;
  originalSaleId?: string | null;
}

export type SmsDeliveryStatus =
  | 'scheduled'
  | 'queued'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'cancelled';

export interface SmsLogEntry {
  id: string;
  partyId: string;
  to: string;
  kind: 'reminder' | 'due' | 'payment' | 'receipt';
  text: string;
  parts: number;
  at: string;
  sendAt?: string;
  status: SmsDeliveryStatus;
  statusAt: string;
  txnId?: string | null;
  refunded?: boolean;
}

export interface SmsBuyRecord {
  at: string;
  qty: number;
  price: number;
}

export interface SmeSmsState {
  balance: number;
  autoDue: boolean;
  autoPay: boolean;
  tpl: Record<string, string>;
  log: SmsLogEntry[];
  buys: SmsBuyRecord[];
  optout: string[];
}

export interface SmeSettings {
  shop: string;
  openingCash: number;
}

export interface SmeDatabase {
  v: number;
  sample: boolean;
  settings: SmeSettings;
  products: SmeProduct[];
  parties: SmeParty[];
  txns: SmeTransaction[];
  sms: SmeSmsState;
}

export interface ToastAction {
  txns: string[];
  created: Array<{ kind: 'party' | 'product'; id: string }>;
  restore?: SmeTransaction;
}

export interface SmeToastState {
  msg: string;
  action?: ToastAction | null;
}

export interface AiParsedItem {
  pid: string;
  qty: number;
}

export interface AiParsedCommand {
  kind:
    | 'dueSale'
    | 'due'
    | 'payin'
    | 'quick'
    | 'cart'
    | 'expense'
    | 'draw'
    | 'ans'
    | 'needItems'
    | 'remindP'
    | 'bulk'
    | 'undo'
    | 'done'
    | 'err';
  name?: string;
  partyId?: string | null;
  items?: AiParsedItem[];
  amount?: number;
  dir?: 'in' | 'out';
  cat?: string;
  note?: string;
  isNew?: boolean;
  warn?: string;
  msg?: string;
  text?: string;
  go?: SmeView;
  rich?: {
    t: 'sales' | 'dues' | 'stock' | 'cash';
    pid?: string;
  };
  id?: string;
}

export interface AiMessage {
  who: 'me' | 'ai';
  text?: string;
  r?: AiParsedCommand;
  state?: 'pending' | 'done' | 'off' | null;
  phone?: string;
  err?: string;
  doneText?: string;
  justDone?: boolean;
  undone?: boolean;
  no?: boolean;
}

