export type Lang = 'en' | 'hi' | 'te' | 'ta';
export type Role = 'farmer' | 'shop' | 'labour';
export type Purpose =
  | 'crop-analysis'
  | 'crop-videos'
  | 'crop-rotation'
  | 'farm-money'
  | 'profit-loss'
  | 'stock'
  | 'loans'
  | 'audio-bills'
  | 'work-log'
  | 'wages'
  | 'attendance';

export type Tab = 'home' | 'records' | 'learn' | 'help';
export type Stage = 'sowing' | 'growing' | 'harvest';

export type VoicePrint = { pitch: number; centroid: number };

export type User = {
  id: string;
  name: string;
  pin: string;
  role: Role;
  lang: Lang;
  purposes: Purpose[];
  voicePrint: VoicePrint | null;
  onlyOwner: boolean;
};

export type Sale = { id: string; item: string; amount: number; at: string };
export type Expense = { id: string; item: string; amount: number; at: string };
export type LoanDirection = 'lent' | 'borrowed';
export type Loan = {
  id: string;
  person: string;
  item: string;
  amount: number;
  note: string;
  at: string;
  direction?: LoanDirection;
};
export type LoanPayment = {
  id: string;
  person: string;
  amount: number;
  at: string;
  direction: LoanDirection;
};
export type Reminder = { id: string; person: string; amount: number; dueAt: string };
export type ShopItem = { id: string; name: string; qty: number; price: number };
export type Crop = {
  id: string;
  name: string;
  stage: Stage;
  problem: string;
  at: string;
};
export type Work = {
  id: string;
  task: string;
  hours: number;
  wage: number;
  paid: boolean;
  at: string;
};

export type Ledger = {
  sales: Sale[];
  expenses: Expense[];
  loans: Loan[];
  loanPayments: LoanPayment[];
  items: ShopItem[];
  crops: Crop[];
  works: Work[];
  reminders: Reminder[];
};

export type DB = {
  users: User[];
  books: Record<string, Ledger>;
  youtubeKey: string;
};

export type Insight = {
  sales: number;
  expenses: number;
  loanRepayments: number;
  profit: number;
  bestItem: string;
  bestAmount: number;
  topCost: string;
  topCostAmount: number;
  credit: number;
  wages: number;
  unpaid: number;
  hours: number;
  days: number;
};

export type ChatLink = { label: string; tab: Tab; focus?: 'language'; lang?: Lang };

export type Action =
  | { type: 'sale'; item: string; amount: number }
  | { type: 'expense'; item: string; amount: number }
  | { type: 'clear-ledger' }
  | { type: 'summary' }
  | { type: 'add-loan'; person: string; amount: number; item: string; note?: string; direction?: LoanDirection }
  | { type: 'repay-loan'; person: string; amount: number; direction: LoanDirection }
  | { type: 'add-reminder'; person: string; amount: number; dueAt: string }
  | { type: 'delete-reminder'; id: string }
  | { type: 'update-loan'; person: string; amount: number }
  | { type: 'delete-loan'; person: string }
  | { type: 'add-item'; name: string; qty: number; price: number }
  | { type: 'delete-item'; name: string }
  | { type: 'set-qty'; name: string; qty: number }
  | { type: 'add-crop'; name: string; problem: string; stage: Stage }
  | { type: 'delete-crop'; id?: string; name?: string }
  | { type: 'add-work'; task: string; hours: number; wage: number }
  | { type: 'delete-work'; id?: string; task?: string }
  | { type: 'pay-work'; id?: string; task?: string }
  | { type: 'videos'; query: string }
  | { type: 'speak-bill'; person: string }
  | { type: 'need'; field: 'amount' | 'person' | 'name'; repayment?: { amount?: number; direction?: LoanDirection } }
  | { type: 'chat'; text: string };

export type ChatMessage = {
  from: 'user' | 'munshi';
  text: string;
  link?: ChatLink;
  videoUrl?: string;
};

export type VideoHit = { id: string; title: string; channel: string };
