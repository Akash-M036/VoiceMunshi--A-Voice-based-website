import { canonical, containsTerm } from './catalog';
import type { Action, LoanDirection, Stage } from './types';

const SALE = ['sale', 'sales', 'sold', 'sell', 'बिक्री', 'बेचा', 'बेची', 'अమ్మకం', 'అమ్మాను', 'విక్రయం', 'விற்பனை', 'விற்றேன்'];
const COST = ['expense', 'expenses', 'spent', 'cost', 'costs', 'buy', 'bought', 'purchase', 'purchased', 'खर्च', 'खर्चा', 'ఖర్చు', 'செலவு'];
const LOAN = ['loan', 'loans', 'borrow', 'borrowed', 'lend', 'lent', 'credit', 'udhaar', 'udhar', 'उधार', 'उधारी', 'बकाया', 'అప్పు', 'బాకీ', 'கடன்'];
const LOAN_QUERY = [
  'show my loans', 'show loans', 'list loans', 'loan summary', 'who owes me', 'who do i owe',
  'मेरा उधार', 'मेरे उधार', 'उधार का हिसाब', 'कितना उधार बाकी', 'किससे उधार लिया',
  'నా అప్పు', 'అప్పుల వివరాలు', 'ఎంత అప్పు', 'ఎంత బాకీ',
  'என் கடன்', 'கடன் விவரம்', 'எவ்வளவு பாக்கி',
];
const BORROWED = [
  'borrow', 'borrowed', 'received loan', 'received a loan', 'took', 'takes',
  'उधार लिया', 'कर्ज लिया', 'कर्ज़ लिया', 'అప్పు తీసుకున్నాను', 'అప్పు తీసుకున్నా', 'అప్పు తీసుకున్నాడు',
  'கடன் வாங்கினேன்', 'கடன் வாங்கினோம்', 'கடன் வாங்கினார்',
];
const REPAYMENT = [
  'return', 'returns', 'returned', 'repay', 'repaid', 'paid back', 'paid off', 'pay back',
  'वापस किया', 'वापस लौटाया', 'वापस मिले', 'वापस मिला', 'लौटाया', 'लौटाए', 'चुकाया', 'அदा किया',
  'తిరిగి ఇచ్చాను', 'తిరిగి ఇచ్చా', 'తిరిగి ఇచ్చాడు', 'తిరిగి వచ్చాయి', 'తిరిగి వచ్చింది', 'చెల్లించాను', 'చెల్లించా',
  'திருப்பி கொடுத்தேன்', 'திருப்பிக் கொடுத்தேன்', 'திருப்பிக் கொடுத்த', 'திருப்பிக் கொடுத்தார்', 'திருப்பிச் செலுத்தினேன்', 'செலுத்தினேன்',
];
const DEL = ['delete', 'remove', 'हटाओ', 'हटा', 'मिटाओ', 'తొలగించు', 'తీసేయి', 'நீக்கு', 'அழி'];
const UPD = ['update', 'change', 'बदलो', 'సవరించు', 'மாற்று'];
const PAY = ['pay', 'paid', 'settle', 'settled', 'भुगतान', 'चुकाया', 'చెల్లించు', 'చెల్లించారు', 'செலுத்து', 'செலுத்திவிட்டார்'];
const QTY = ['quantity', 'qty', 'stock', 'मात्रा', 'परिमाण', 'அளவு'];
const SUM = ['profit', 'loss', 'summary', 'analysis', 'hisaab', 'मुनाफा', 'नुकसान', 'हिसाब', 'లాభం', 'నష్టం', 'లెక్క', 'லாபம்', 'நட்டம்', 'கணக்கு'];
const VIDEO = ['video', 'videos', 'lesson', 'lessons', 'वीडियो', 'पाठ', 'వీడియో', 'పాఠం', 'வீடியோ', 'பாடம்'];
const CROP = ['crop', 'crops', 'fasal', 'फसल', 'పంట', 'பயிர்'];
const WORK = ['work', 'job', 'काम', 'పని', 'வேலை'];
const ITEM = ['item', 'items', 'stock', 'saman', 'सामान', 'వస్తువు', 'సరుకు', 'பொருள்'];
const ASK = ['how', 'why', 'what', 'when', 'where', 'kaise', 'kya', 'kyun', 'कैसे', 'क्या', 'क्यों', 'कौन', 'कितना', 'कितनी', 'कितने', 'ఎలా', 'ఎందుకు', 'ఏమిటి', 'ఎంత', 'ఎన్ని', 'எப்படி', 'ஏன்', 'என்ன', 'எவ்வளவு', 'எத்தனை', 'help', 'मदद', 'సహాయం', 'உதவி'];
const HARVEST = ['harvest', 'कटाई', 'కోత', 'அறுவடை'];
const SOWING = ['sowing', 'बुवाई', 'बोनी', 'విత్తనం', 'விதைப்பு'];

const RECORD = ['record', 'records', 'entry', 'entries'];
const CREATE = ['add', 'create', 'make', 'log'];
const CLEAR_LEDGER = [
  'clear all entries', 'clear all records', 'delete all entries', 'delete all records',
  'clear all data', 'delete all data', 'clear my ledger', 'reset my ledger', 'reset my records',
];
const CORRECTION = ['wrong', 'not', 'undo', 'cancel', 'repeat my last transaction', 'forgot to record', 'correct yesterday', 'correct that amount', 'change quantity', 'change the purchase amount', 'don t record', 'do not record'];

const STOP = new Set<string>([
  ...SALE, ...COST, ...LOAN, ...DEL, ...UPD, ...PAY, ...QTY, ...SUM, ...VIDEO, ...CROP, ...WORK, ...ITEM, ...ASK.filter((w) => !['help', 'मदद', 'సహాయం', 'உதவி'].includes(w)),
  ...RECORD, ...CREATE, 'add', 'set', 'mark', 'as', 'much', 'does', 'owe', 'owed', 'total', 'please', 'my', 'the', 'of', 'for', 'from', 'me', 'to', 'is', 'and', 'or', 'a', 'an', 'in', 'on',
  'bought', 'buy', 'purchase', 'purchased', 'borrow', 'borrowed', 'lend', 'lent', 'collect', 'remind', 'reminder', 'next', 'day', 'days', 'week', 'weeks',
  'rupee', 'rupees', 'rs', 'inr', 'hour', 'hours', 'show', 'tell', 'about', 'this', 'week', 'again',
  'रुपए', 'रुपये', 'రూపాయలు', 'ரூபாய்', 'घंटे', 'घंटा', 'గంటలు', 'గంట', 'மணி',
  'को', 'का', 'की', 'के', 'में', 'है', 'और', 'मेरा', 'मुझे', 'बताओ', 'दिखाओ', 'यह', 'या',
  'मैं', 'मैंने', 'हम', 'हमने', 'நான்', 'நாங்கள்', 'నేను', 'మేము',
  'లో', 'నాకు', 'చెప్పు', 'మరియు', 'లేదా',
  'munshi', 'voice', 'please', 'do', 'i', 'you', 'qty', 'price', 'amount',
  'want',
  'लिया', 'लिए', 'दिया', 'दिए', 'किया', 'को', 'से', 'वापस', 'लौटाया', 'चुकाया', 'कर्ज', 'कर्ज़',
  'తీసుకున్నాను', 'తీసుకున్నా', 'తీసుకున్నాడు', 'ఇచ్చాను', 'ఇచ్చా', 'ఇచ్చాడు', 'తిరిగి', 'చెల్లించాను',
  'చెల్లించా', 'కు', 'కి', 'నుండి', 'దగ్గర', 'వద్ద', 'అప్పు',
  'வாங்கினேன்', 'வாங்கினோம்', 'வாங்கினார்', 'கொடுத்தேன்', 'திருப்பி', 'திருப்பிக்', 'செலுத்தினேன்',
  'க்கு', 'இடம்', 'இடமிருந்து', 'கடன்',
]);

function clean(text: string): string {
  const map = '०१२३४५६७८९';
  const te = '౦౧౨౩౪౫౬౭౮౯';
  const ta = '௦௧௨௩௪௫௬௭௮௯';
  let out = '';
  for (const ch of text.toLowerCase()) {
    let i = map.indexOf(ch);
    if (i < 0) i = te.indexOf(ch);
    if (i < 0) i = ta.indexOf(ch);
    out += i >= 0 ? String(i) : ch;
  }
  return out.replace(/[₹,।.?!'"]/g, ' ').replace(/\s+/g, ' ').trim();
}

function has(text: string, words: string[]): boolean {
  return words.some((w) => containsTerm(text, w));
}

function numbersIn(text: string): number[] {
  const m = text.match(/\d+(?:\.\d+)?/g);
  return m ? m.map(Number).filter((n) => Number.isFinite(n)) : [];
}

function leftover(text: string): string {
  return text
    .split(' ')
    .filter((tok) => tok && !STOP.has(tok) && !/^\d+(?:\.\d+)?$/.test(tok))
    .join(' ')
    .trim();
}

function preserveCase(value: string, raw: string): string {
  const index = raw.toLowerCase().indexOf(value.toLowerCase());
  return index < 0 ? value : raw.slice(index, index + value.length).trim();
}

function personFromRelation(text: string, raw: string, relationType: 'from' | 'to'): string | undefined {
  const patterns = relationType === 'from'
    ? [
        { pattern: /\bfrom\s+(.+?)(?:\s+(?:for|towards?)\s+.+)?$/i, tamil: false },
        { pattern: /(.+?)\s+से(?:\s|$)/, tamil: false },
        { pattern: /(.+?)\s+(?:నుండి|దగ్గర|వద్ద)(?:\s|$)/, tamil: false },
        { pattern: /(.+?)\s*(?:இடமிருந்து|இடத்திலிருந்து|கிட்டிருந்து|இடம்)(?:\s|$)/, tamil: false },
        { pattern: /(.+?)\u0BBFடம்(?:\s|$)/, tamil: 'idam' },
      ]
    : [
        { pattern: /\bto\s+(.+?)(?:\s+(?:for|towards?)\s+.+)?$/i, tamil: false },
        { pattern: /(.+?)\s+को(?:\s|$)/, tamil: false },
        { pattern: /(.+?)(?:కి|కు)(?:\s|$)/, tamil: false },
        { pattern: /(.+?)க்கு(?:\s|$)/, tamil: 'ukku' },
      ];
  for (const { pattern, tamil } of patterns) {
    const match = text.match(pattern);
    if (!match?.[1]) continue;
    let value = match[1]
      .replace(/\d+(?:\.\d+)?/g, ' ')
      .replace(/\b(?:rupees?|rs|inr)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (tamil === 'ukku') value = value.replace(/ு$/, '்');
    if (tamil === 'idam') value = value.replace(/([\u0B95-\u0BB9])$/, '$1்');
    value = value.replace(/[\u200c\u200d-]+$/g, '').trim();
    if (value) return preserveCase(value, raw);
  }
  return undefined;
}

function repaymentPerson(text: string, raw: string): { person: string; direction: LoanDirection } | undefined {
  const to = personFromRelation(text, raw, 'to');
  if (to) return { person: to, direction: 'borrowed' };
  const from = personFromRelation(text, raw, 'from');
  if (from) return { person: from, direction: 'lent' };
  const subjectPatterns = [
    { pattern: /^(.+?)\s+(?:returns?|returned|repaid|paid back|paid off)\b/i, direction: 'lent' as const },
    { pattern: /^(.+?)\s+(?:ने\s+)?\d+(?:\.\d+)?\s+(?:रुपये?\s+)?(?:वापस|लौट|चुका)/, direction: 'lent' as const },
    { pattern: /^(.+?)\s+\d+(?:\.\d+)?\s+(?:రూపాయలు\s+)?(?:తిరిగి|చెల్లించ)/, direction: 'lent' as const },
    { pattern: /^(.+?)\s+\d+(?:\.\d+)?\s+(?:ரூபாய்\s+)?(?:திருப்பி|திருப்பிக்|செலுத்த)/, direction: 'lent' as const },
  ];
  for (const { pattern, direction } of subjectPatterns) {
    const match = text.match(pattern);
    if (match?.[1]) return { person: preserveCase(match[1], raw), direction };
  }
  return undefined;
}

function borrowerFromSubject(text: string, raw: string): string | undefined {
  const patterns = [
    /^(.+?)\s+(?:(?:has|have)\s+)?(?:borrowed|borrows|took|takes)(?:\s|$)/i,
    /^(.+?)\s*ने\s+(?:(?:\d+(?:\.\d+)?|रुपये?)\s+)*(?:उधार|कर्ज़?)\s+(?:लिया|लिए|ली)/,
    /^(.+?)\s+(?:(?:\d+(?:\.\d+)?|రూపాయలు)\s+)*(?:అప్పు\s+)?(?:తీసుకున్నాను|తీసుకున్నా|తీసుకున్నాడు)(?:\s|$)/,
    /^(.+?)\s+(?:(?:\d+(?:\.\d+)?|ரூபாய்)\s+)*(?:கடன்\s+)?(?:வாங்கினேன்|வாங்கினோம்|வாங்கினார்)(?:\s|$)/,
  ];
  for (const pattern of patterns) {
    const subject = text.match(pattern)?.[1]?.trim();
    if (subject && !/^(?:i|we|you|he|she|they|मैं|मैंने|हम|हमने|நான்|நாங்கள்|నేను|మేము)$/i.test(subject)) {
      return preserveCase(subject, raw);
    }
  }
  return undefined;
}

function stageOf(text: string): Stage {
  if (has(text, HARVEST)) return 'harvest';
  if (has(text, SOWING)) return 'sowing';
  return 'growing';
}

export function parseCommand(raw: string): Action {
  const text = clean(raw);
  if (!text) return { type: 'chat', text: raw };
  const nums = numbersIn(text);
  const asking = has(text, ASK);

  if (has(text, CORRECTION) && has(text, ['sale', 'sales', 'sold', 'expense', 'purchase', 'transaction', 'amount', 'quantity', 'payment', 'record'])) {
    return { type: 'chat', text: raw };
  }
  if (!asking && has(text, CLEAR_LEDGER)) return { type: 'clear-ledger' };

  if (has(text, ['remind me', 'set reminder', 'reminder']) && has(text, ['collect', 'receive', 'get'])) {
    const dueMatch = text.match(/\b(?:(?:in|after)\s+(?:the\s+)?|(?:on\s+)?(?:the\s+)?)?next\s+(\d+)\s+(days?|weeks?)\b|\b(?:in|after)\s+(\d+)\s+(days?|weeks?)\b/);
    if (!dueMatch || !Number(dueMatch[1] || dueMatch[3])) {
      return { type: 'chat', text: raw };
    }
    const dueAt = new Date();
    const days = Number(dueMatch[1] || dueMatch[3]) * ((dueMatch[2] || dueMatch[4]).startsWith('week') ? 7 : 1);
    if (days > 365) return { type: 'chat', text: raw };
    dueAt.setDate(dueAt.getDate() + days);
    const beforeDue = text.slice(0, dueMatch.index).trim();
    const fromIndex = beforeDue.lastIndexOf(' from ');
    if (fromIndex < 0) return { type: 'need', field: 'person' };
    const person = preserveCase(beforeDue.slice(fromIndex + ' from '.length).trim(), raw);
    const amount = numbersIn(beforeDue.slice(0, fromIndex))[0];
    if (!person) return { type: 'need', field: 'person' };
    if (!amount) return { type: 'need', field: 'amount' };
    return { type: 'add-reminder', person, amount, dueAt: dueAt.toISOString() };
  }

  if (has(text, VIDEO)) {
    const query = leftover(text);
    return { type: 'videos', query: query || 'crop farming care' };
  }
  const repayment = has(text, REPAYMENT) ? repaymentPerson(text, raw) : undefined;
  const repaymentIntent = has(text, REPAYMENT);
  if (repayment || (repaymentIntent && (has(text, LOAN) || nums.length > 0))) {
    const person = repayment?.person || '';
    if (!person) return { type: 'need', field: 'person', repayment: { amount: nums[nums.length - 1] } };
    if (!nums.length) return { type: 'need', field: 'amount' };
    return {
      type: 'repay-loan',
      person,
      amount: nums[nums.length - 1],
      direction: repayment?.direction || 'borrowed',
    };
  }
  if (
    nums.length > 0 &&
    (asking || has(text, ['calculate', 'what if', 'am i', 'based on', 'if', 'अगर', 'అయితే', 'என்றால்'])) &&
    has(text, [...SALE, ...COST, ...SUM])
  ) {
    return { type: 'chat', text: raw };
  }
  if ((asking || has(text, LOAN_QUERY)) && has(text, LOAN)) {
    return { type: 'chat', text: raw };
  }
  if (asking && has(text, SUM)) return { type: 'summary' };
  if (asking && nums.length === 0 && !(has(text, WORK) && nums.length > 0)) {
    return { type: 'chat', text: raw };
  }

  if (has(text, RECORD) && has(text, CREATE)) {
    const item = leftover(text);
    if (!item && !nums.length) return { type: 'chat', text: raw };
    if (!item) return { type: 'need', field: 'name' };
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'sale', item: canonical(item), amount: nums[nums.length - 1] };
  }

  if (has(text, DEL) && has(text, LOAN)) {
    const person = leftover(text).split(' ')[0] || '';
    if (!person) return { type: 'need', field: 'person' };
    return { type: 'delete-loan', person };
  }
  if (has(text, DEL) && has(text, ITEM)) {
    const name = leftover(text);
    if (!name) return { type: 'need', field: 'name' };
    return { type: 'delete-item', name: canonical(name) };
  }
  if (has(text, DEL) && has(text, CROP)) {
    const name = leftover(text);
    if (!name) return { type: 'need', field: 'name' };
    return { type: 'delete-crop', name: canonical(name) };
  }
  if (has(text, DEL) && has(text, WORK)) {
    const task = leftover(text);
    if (!task) return { type: 'need', field: 'name' };
    return { type: 'delete-work', task: canonical(task) };
  }
  if (has(text, PAY) && has(text, WORK)) {
    const task = leftover(text);
    if (!task) return { type: 'need', field: 'name' };
    return { type: 'pay-work', task: canonical(task) };
  }
  if (has(text, UPD) && has(text, LOAN)) {
    const person = leftover(text).split(' ')[0] || '';
    if (!person) return { type: 'need', field: 'person' };
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'update-loan', person, amount: nums[0] };
  }
  if (has(text, LOAN)) {
    if (!nums.length && has(text, ['show', 'list', 'my', 'what', 'who', 'how', 'summary'])) {
      return { type: 'chat', text: raw };
    }
    const parts = leftover(text).split(' ').filter(Boolean);
    const borrower = borrowerFromSubject(text, raw);
    const direction: LoanDirection = borrower ? 'lent' : has(text, BORROWED) ? 'borrowed' : 'lent';
    const relationMatch = borrower
      ? undefined
      : personFromRelation(text, raw, direction === 'borrowed' ? 'from' : 'to');
    const person = borrower || relationMatch || preserveCase(parts[0] || '', raw);
    const item = canonical(parts.slice(1).join(' ') || 'general');
    if (!person) return { type: 'need', field: 'person' };
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'add-loan', person, amount: nums[0], item, direction };
  }
  if (has(text, WORK)) {
    const task = canonical(leftover(text) || 'work');
    if (!nums.length) return { type: 'need', field: 'amount' };
    let hours = 0;
    let wage = 0;
    if (nums.length >= 2) {
      const [a, b] = nums;
      if (a <= 24 && b > 24) {
        hours = a;
        wage = b;
      } else if (b <= 24 && a > 24) {
        hours = b;
        wage = a;
      } else {
        hours = a;
        wage = b;
      }
    } else if (nums[0] <= 18) hours = nums[0];
    else {
      wage = nums[0];
      hours = 1;
    }
    return { type: 'add-work', task, hours, wage };
  }
  if (has(text, CROP)) {
    const parts = leftover(text).split(' ').filter(Boolean);
    const name = canonical(parts[0] || 'general');
    const problem = parts.slice(1).join(' ');
    return { type: 'add-crop', name, problem, stage: stageOf(text) };
  }
  if (has(text, ITEM)) {
    if (has(text, QTY)) {
      const name = leftover(text);
      if (!name) return { type: 'need', field: 'name' };
      if (!nums.length) return { type: 'need', field: 'amount' };
      return { type: 'set-qty', name: canonical(name), qty: nums[0] };
    }
    const item = leftover(text);
    if (!item && !nums.length) return { type: 'chat', text: raw };
    const name = canonical(item || 'general');
    return { type: 'add-item', name, qty: nums[0] || 1, price: nums[1] || 0 };
  }
  if (has(text, QTY)) {
    const name = leftover(text);
    if (!name) return { type: 'need', field: 'name' };
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'set-qty', name: canonical(name), qty: nums[0] };
  }
  if (has(text, COST)) {
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'expense', item: canonical(leftover(text) || 'general'), amount: nums[nums.length - 1] };
  }
  if (has(text, SALE)) {
    if (!nums.length) return { type: 'need', field: 'amount' };
    return { type: 'sale', item: canonical(leftover(text) || 'general'), amount: nums[nums.length - 1] };
  }
  if (has(text, SUM)) return { type: 'summary' };
  return { type: 'chat', text: raw };
}
