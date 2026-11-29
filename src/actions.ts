import { canonical, sameName } from './catalog';
import { emptyLedger, loanBalance, outstandingLoanContacts } from './insights';
import type { Action, Ledger } from './types';

function uid(): string {
  return crypto.randomUUID();
}

export function reclassifyUniqueLoanDirection(
  input: Ledger,
  person: string,
  from: 'borrowed',
  to: 'lent',
): Ledger | null {
  const alreadyCorrectlyClassified = input.loans.some(
    (loan) => sameName(loan.person, person) && (loan.direction || 'lent') === to,
  );
  const matchingContacts = outstandingLoanContacts(input).filter(
    (contact) => contact.direction === from && sameName(contact.person, person),
  );
  if (alreadyCorrectlyClassified || matchingContacts.length !== 1) return null;

  const matchedName = matchingContacts[0].person;
  return {
    ...input,
    loans: input.loans.map((loan) =>
      sameName(loan.person, matchedName) && (loan.direction || 'lent') === from
        ? { ...loan, direction: to }
        : loan,
    ),
    loanPayments: (input.loanPayments || []).map((payment) =>
      sameName(payment.person, matchedName) && payment.direction === from
        ? { ...payment, direction: to }
        : payment,
    ),
  };
}

export function applyAction(input: Ledger, action: Action): { ledger: Ledger; ok: boolean; error?: 'repayment-exceeds-balance' } {
  const ledger = input ?? emptyLedger();
  switch (action.type) {
    case 'sale':
      return {
        ok: true,
        ledger: {
          ...ledger,
          sales: [
            ...ledger.sales,
            { id: uid(), item: canonical(action.item), amount: action.amount, at: new Date().toISOString() },
          ],
        },
      };
    case 'expense':
      return {
        ok: true,
        ledger: {
          ...ledger,
          expenses: [
            ...ledger.expenses,
            { id: uid(), item: canonical(action.item), amount: action.amount, at: new Date().toISOString() },
          ],
        },
      };
    case 'clear-ledger':
      return { ok: true, ledger: emptyLedger() };
    case 'add-loan':
      return {
        ok: true,
        ledger: {
          ...ledger,
          loans: [
            ...ledger.loans,
            {
              id: uid(),
              person: action.person.trim(),
              item: canonical(action.item),
              amount: action.amount,
              note: action.note?.trim() || '',
              at: new Date().toISOString(),
              direction: action.direction || 'lent',
            },
          ],
        },
      };
    case 'repay-loan': {
      const balance = loanBalance(ledger, action.person, action.direction);
      if (balance <= 0) return { ledger, ok: false };
      if (action.amount > balance) return { ledger, ok: false, error: 'repayment-exceeds-balance' };
      return {
        ok: true,
        ledger: {
          ...ledger,
          loanPayments: [
            ...(ledger.loanPayments || []),
            {
              id: uid(),
              person: action.person.trim(),
              amount: action.amount,
              at: new Date().toISOString(),
              direction: action.direction,
            },
          ],
        },
      };
    }
    case 'add-reminder':
      return {
        ok: true,
        ledger: {
          ...ledger,
          reminders: [
            ...ledger.reminders,
            { id: uid(), person: action.person.trim(), amount: action.amount, dueAt: action.dueAt },
          ],
        },
      };
    case 'delete-reminder': {
      const reminders = ledger.reminders.filter((reminder) => reminder.id !== action.id);
      if (reminders.length === ledger.reminders.length) return { ledger, ok: false };
      return { ok: true, ledger: { ...ledger, reminders } };
    }
    case 'update-loan': {
      const hit = ledger.loans.some((l) => sameName(l.person, action.person));
      if (!hit) return { ledger, ok: false };
      return {
        ok: true,
        ledger: {
          ...ledger,
          loans: ledger.loans.map((l) =>
            sameName(l.person, action.person) ? { ...l, amount: action.amount } : l,
          ),
        },
      };
    }
    case 'delete-loan': {
      const next = ledger.loans.filter((l) => !sameName(l.person, action.person));
      if (next.length === ledger.loans.length) return { ledger, ok: false };
      return {
        ok: true,
        ledger: {
          ...ledger,
          loans: next,
          loanPayments: (ledger.loanPayments || []).filter((payment) => !sameName(payment.person, action.person)),
        },
      };
    }
    case 'add-item': {
      const name = canonical(action.name);
      const items = ledger.items.slice();
      const i = items.findIndex((x) => x.name === name);
      if (i >= 0) {
        items[i] = {
          ...items[i],
          qty: action.qty || items[i].qty,
          price: action.price || items[i].price,
        };
      } else {
        items.push({ id: uid(), name, qty: action.qty, price: action.price });
      }
      return { ok: true, ledger: { ...ledger, items } };
    }
    case 'delete-item': {
      const name = canonical(action.name);
      const next = ledger.items.filter((x) => x.name !== name);
      if (next.length === ledger.items.length) return { ledger, ok: false };
      return { ok: true, ledger: { ...ledger, items: next } };
    }
    case 'set-qty': {
      const name = canonical(action.name);
      const hit = ledger.items.some((x) => x.name === name);
      if (!hit) return { ledger, ok: false };
      return {
        ok: true,
        ledger: {
          ...ledger,
          items: ledger.items.map((x) => (x.name === name ? { ...x, qty: Math.max(0, action.qty) } : x)),
        },
      };
    }
    case 'add-crop': {
      const name = canonical(action.name);
      const crops = ledger.crops.slice();
      const i = crops.findIndex((c) => c.name === name);
      if (i >= 0) {
        crops[i] = {
          ...crops[i],
          problem: action.problem || crops[i].problem,
          stage: action.stage,
        };
      } else {
        crops.push({
          id: uid(),
          name,
          stage: action.stage,
          problem: action.problem,
          at: new Date().toISOString(),
        });
      }
      return { ok: true, ledger: { ...ledger, crops } };
    }
    case 'delete-crop': {
      const next = ledger.crops.filter((c) => {
        if (action.id) return c.id !== action.id;
        if (action.name) return c.name !== canonical(action.name);
        return true;
      });
      if (next.length === ledger.crops.length) return { ledger, ok: false };
      return { ok: true, ledger: { ...ledger, crops: next } };
    }
    case 'add-work':
      return {
        ok: true,
        ledger: {
          ...ledger,
          works: [
            ...ledger.works,
            {
              id: uid(),
              task: canonical(action.task),
              hours: action.hours,
              wage: action.wage,
              paid: false,
              at: new Date().toISOString(),
            },
          ],
        },
      };
    case 'delete-work': {
      if (action.id) {
        const next = ledger.works.filter((w) => w.id !== action.id);
        if (next.length === ledger.works.length) return { ledger, ok: false };
        return { ok: true, ledger: { ...ledger, works: next } };
      }
      const task = canonical(action.task || '');
      const idx = [...ledger.works].reverse().findIndex((w) => w.task === task);
      if (idx < 0) return { ledger, ok: false };
      const real = ledger.works.length - 1 - idx;
      return {
        ok: true,
        ledger: { ...ledger, works: ledger.works.filter((_, i) => i !== real) },
      };
    }
    case 'pay-work': {
      const task = action.task?.trim();
      const target = action.id
        ? ledger.works.find((w) => w.id === action.id)
        : task
          ? [...ledger.works].reverse().find((w) => !w.paid && w.task === canonical(task))
          : undefined;
      if (!target || target.paid) return { ledger, ok: false };
      return {
        ok: true,
        ledger: {
          ...ledger,
          works: ledger.works.map((w) => (w.id === target.id ? { ...w, paid: true } : w)),
        },
      };
    }
    case 'summary':
    case 'videos':
    case 'speak-bill':
    case 'need':
    case 'chat':
      return { ledger, ok: true };
    default: {
      const _never: never = action;
      return _never;
    }
  }
}
