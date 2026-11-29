import { canonical, sameName } from './catalog';
import type { Insight, Ledger, LoanDirection } from './types';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export function inr(n: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n));
}

export function emptyLedger(): Ledger {
  return { sales: [], expenses: [], loans: [], loanPayments: [], items: [], crops: [], works: [], reminders: [] };
}

export type AggregatedLoanEntry = {
  person: string;
  direction: LoanDirection;
  netCashFlow: number;
  at: string;
};

export function aggregateLoanEntries(ledger: Ledger): AggregatedLoanEntry[] {
  const entries: AggregatedLoanEntry[] = [];
  const add = (person: string, direction: LoanDirection, amount: number, at: string) => {
    const existing = entries.find((entry) => entry.direction === direction && sameName(entry.person, person));
    if (existing) {
      existing.netCashFlow += amount;
      if (at > existing.at) existing.at = at;
    } else {
      entries.push({ person, direction, netCashFlow: amount, at });
    }
  };

  for (const loan of ledger.loans) {
    const direction = loan.direction || 'lent';
    add(loan.person, direction, direction === 'lent' ? -loan.amount : loan.amount, loan.at);
  }
  for (const payment of ledger.loanPayments || []) {
    add(payment.person, payment.direction, payment.direction === 'lent' ? payment.amount : -payment.amount, payment.at);
  }
  return entries;
}

export function loanBalance(ledger: Ledger, person?: string, direction?: LoanDirection): number {
  const loans = ledger.loans.filter((loan) =>
    (!person || sameName(loan.person, person)) && (!direction || (loan.direction || 'lent') === direction),
  );
  const principal = loans.reduce((total, loan) => total + loan.amount, 0);
  const repayments = (ledger.loanPayments || [])
    .filter((payment) =>
      (!person || sameName(payment.person, person)) &&
      (!direction || payment.direction === direction),
    )
    .reduce((total, payment) => total + payment.amount, 0);
  return Math.max(0, principal - repayments);
}

export function signedLoanBalance(ledger: Ledger, person?: string, direction?: LoanDirection): number {
  if (direction === 'borrowed') return -loanBalance(ledger, person, 'borrowed');
  if (direction === 'lent') return loanBalance(ledger, person, 'lent');
  return loanBalance(ledger, person, 'lent') - loanBalance(ledger, person, 'borrowed');
}

export function outstandingLoanContacts(ledger: Ledger): { person: string; direction: LoanDirection }[] {
  const contacts: { person: string; direction: LoanDirection }[] = [];
  for (const loan of ledger.loans) {
    const direction = loan.direction || 'lent';
    if (
      loanBalance(ledger, loan.person, direction) > 0 &&
      !contacts.some((contact) => contact.direction === direction && sameName(contact.person, loan.person))
    ) {
      contacts.push({ person: loan.person, direction });
    }
  }
  return contacts;
}

export function resolveLoanPerson(ledger: Ledger, person: string, direction: LoanDirection): string | null {
  const contacts = outstandingLoanContacts(ledger);
  const exact = contacts.find((contact) => contact.direction === direction && sameName(contact.person, person));
  if (exact) return exact.person;
  const alreadyKnown = ledger.loans.some(
    (loan) => (loan.direction || 'lent') === direction && sameName(loan.person, person),
  );
  if (alreadyKnown) return null;
  const candidates = contacts.filter((contact) => contact.direction === direction);
  return candidates.length === 1 ? candidates[0].person : null;
}

function inWeek(at: string, now = Date.now()): boolean {
  return now - new Date(at).getTime() <= WEEK;
}

export function insightOf(ledger: Ledger, now = Date.now()): Insight {
  const sales = ledger.sales.filter((s) => inWeek(s.at, now));
  const expenses = ledger.expenses.filter((s) => inWeek(s.at, now));
  const loanRepayments = (ledger.loanPayments || []).filter((payment) =>
    payment.direction === 'lent' && inWeek(payment.at, now),
  );
  const works = ledger.works.filter((s) => inWeek(s.at, now));
  const saleTotal = sales.reduce((a, s) => a + s.amount, 0);
  const costTotal = expenses.reduce((a, s) => a + s.amount, 0);
  const loanRepaymentTotal = loanRepayments.reduce((total, payment) => total + payment.amount, 0);
  const byItem = new Map<string, number>();
  for (const s of sales) {
    const key = canonical(s.item);
    byItem.set(key, (byItem.get(key) || 0) + s.amount);
  }
  let bestItem = '';
  let bestAmount = 0;
  for (const [key, amount] of byItem) {
    if (amount > bestAmount) {
      bestItem = key;
      bestAmount = amount;
    }
  }
  const byCost = new Map<string, number>();
  for (const s of expenses) {
    const key = canonical(s.item);
    byCost.set(key, (byCost.get(key) || 0) + s.amount);
  }
  let topCost = '';
  let topCostAmount = 0;
  for (const [key, amount] of byCost) {
    if (amount > topCostAmount) {
      topCost = key;
      topCostAmount = amount;
    }
  }
  const days = new Set(works.map((w) => w.at.slice(0, 10)));
  return {
    sales: saleTotal,
    expenses: costTotal,
    loanRepayments: loanRepaymentTotal,
    profit: saleTotal + loanRepaymentTotal - costTotal,
    bestItem,
    bestAmount,
    topCost,
    topCostAmount,
    credit: loanBalance(ledger, undefined, 'lent'),
    wages: works.reduce((a, w) => a + w.wage, 0),
    unpaid: works.filter((w) => !w.paid).reduce((a, w) => a + w.wage, 0),
    hours: works.reduce((a, w) => a + w.hours, 0),
    days: days.size,
  };
}

export function loansForPerson(ledger: Ledger, person: string) {
  return ledger.loans.filter((l) => sameName(l.person, person));
}
