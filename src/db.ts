import { emptyLedger } from './insights';
import type { DB, Lang, Ledger, Purpose, Role, User } from './types';

const KEY = 'voicemunshi.v1';

function ago(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export async function hashPin(id: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`${id}:${pin}:voicemunshi`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fill(partial: Partial<Ledger> | undefined): Ledger {
  const base = emptyLedger();
  if (!partial) return base;
  return {
    sales: partial.sales ?? [],
    expenses: partial.expenses ?? [],
    loans: partial.loans ?? [],
    loanPayments: partial.loanPayments ?? [],
    items: partial.items ?? [],
    crops: partial.crops ?? [],
    works: partial.works ?? [],
    reminders: partial.reminders ?? [],
  };
}

async function seed(): Promise<DB> {
  const [raviPin, lakshmiPin, kumarPin] = await Promise.all([
    hashPin('ravi', '1234'),
    hashPin('lakshmi', '1234'),
    hashPin('kumar', '1234'),
  ]);
  const users: User[] = [
    {
      id: 'ravi',
      name: 'రవి',
      pin: raviPin,
      role: 'farmer',
      lang: 'te',
      purposes: ['crop-analysis', 'crop-videos', 'crop-rotation', 'farm-money'],
      voicePrint: null,
      onlyOwner: true,
    },
    {
      id: 'lakshmi',
      name: 'लक्ष्मी',
      pin: lakshmiPin,
      role: 'shop',
      lang: 'hi',
      purposes: ['profit-loss', 'stock', 'loans', 'audio-bills'],
      voicePrint: null,
      onlyOwner: true,
    },
    {
      id: 'kumar',
      name: 'குமார்',
      pin: kumarPin,
      role: 'labour',
      lang: 'ta',
      purposes: ['work-log', 'wages', 'attendance'],
      voicePrint: null,
      onlyOwner: true,
    },
  ];
  const books: Record<string, Ledger> = {
    ravi: {
      ...emptyLedger(),
      crops: [
        { id: 'c1', name: 'paddy', stage: 'harvest', problem: '', at: ago(110) },
        { id: 'c2', name: 'tomato', stage: 'growing', problem: 'leaves wilting', at: ago(12) },
      ],
      sales: [
        { id: 's1', item: 'paddy', amount: 12000, at: ago(2) },
        { id: 's2', item: 'tomato', amount: 3500, at: ago(1) },
      ],
      expenses: [
        { id: 'e1', item: 'fertilizer', amount: 2800, at: ago(3) },
        { id: 'e2', item: 'seed', amount: 900, at: ago(4) },
      ],
    },
    lakshmi: {
      ...emptyLedger(),
      items: [
        { id: 'i1', name: 'rice', qty: 40, price: 54 },
        { id: 'i2', name: 'oil', qty: 12, price: 160 },
        { id: 'i3', name: 'tomato', qty: 25, price: 30 },
        { id: 'i4', name: 'sugar', qty: 18, price: 42 },
      ],
      sales: [
        { id: 's3', item: 'rice', amount: 4200, at: ago(1) },
        { id: 's4', item: 'oil', amount: 1800, at: ago(2) },
        { id: 's5', item: 'tomato', amount: 960, at: ago(0) },
      ],
      expenses: [
        { id: 'e3', item: 'transport', amount: 500, at: ago(2) },
        { id: 'e4', item: 'bags', amount: 400, at: ago(1) },
      ],
      loans: [
        { id: 'l1', person: 'Ramesh', item: 'rice', amount: 1500, note: '', at: ago(6) },
        { id: 'l2', person: 'Sita', item: 'oil', amount: 800, note: '', at: ago(2) },
      ],
    },
    kumar: {
      ...emptyLedger(),
      works: [
        { id: 'w1', task: 'masonry', hours: 8, wage: 700, paid: true, at: ago(1) },
        { id: 'w2', task: 'painting', hours: 6, wage: 600, paid: false, at: ago(0) },
        { id: 'w3', task: 'loading', hours: 5, wage: 450, paid: false, at: ago(3) },
      ],
    },
  };
  return { users, books, youtubeKey: '' };
}

export async function loadDB(): Promise<DB> {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DB;
      parsed.users = parsed.users || [];
      parsed.books = parsed.books || {};
      parsed.youtubeKey = parsed.youtubeKey || '';
      for (const user of parsed.users) {
        parsed.books[user.id] = fill(parsed.books[user.id]);
        user.purposes = user.purposes || [];
        user.voicePrint = user.voicePrint ?? null;
        user.onlyOwner = user.onlyOwner ?? true;
      }
      return parsed;
    } catch {
      /* fall through to a fresh book */
    }
  }
  const db = await seed();
  localStorage.setItem(KEY, JSON.stringify(db));
  return db;
}

export function saveDB(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}

export async function matchLogin(db: DB, id: string, pin: string): Promise<User | null> {
  const key = id.trim().toLowerCase();
  const user = db.users.find((u) => u.id === key);
  if (!user || pin.length !== 4) return null;
  const hashed = await hashPin(key, pin);
  return hashed === user.pin ? user : null;
}

export async function createUser(
  db: DB,
  input: { id: string; name: string; pin: string; role: Role; lang: Lang; purposes: Purpose[] },
): Promise<{ db: DB; user: User } | { error: 'taken' | 'bad' }> {
  const id = input.id.trim().toLowerCase();
  if (!/^[a-z0-9]{3,16}$/.test(id) || !input.name.trim() || !/^\d{4}$/.test(input.pin)) {
    return { error: 'bad' };
  }
  if (db.users.some((u) => u.id === id)) return { error: 'taken' };
  const user: User = {
    id,
    name: input.name.trim(),
    pin: await hashPin(id, input.pin),
    role: input.role,
    lang: input.lang,
    purposes: input.purposes,
    voicePrint: null,
    onlyOwner: true,
  };
  return {
    user,
    db: { ...db, users: [...db.users, user], books: { ...db.books, [id]: emptyLedger() } },
  };
}
