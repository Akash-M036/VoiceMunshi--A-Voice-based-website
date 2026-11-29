import { labelOf } from './catalog';
import { STR } from './i18n';
import { inr } from './insights';
import type { Action, Crop, Insight, Lang, Ledger, LoanDirection, Role } from './types';
import { signedLoanBalance } from './insights';

const RUPEE = { en: 'rupees', hi: 'रुपये', te: 'రూపాయలు', ta: 'ரூபாய்' };

function money(lang: Lang, n: number): string {
  return `${inr(n)} ${RUPEE[lang]}`;
}

function signedMoney(lang: Lang, n: number): string {
  return `${n < 0 ? '−' : '+'}${money(lang, Math.abs(n))}`;
}

export function confirmSpeech(lang: Lang, heard: string): string {
  return `${STR[lang].confirmTitle} ${heard}`;
}

export function needSpeech(lang: Lang, field: 'amount' | 'person' | 'name'): string {
  const line = {
    amount: {
      en: 'Tell me the amount.',
      hi: 'रकम बोलिए।',
      te: 'మొత్తం చెప్పండి.',
      ta: 'தொகையைச் சொல்லுங்கள்.',
    },
    person: {
      en: 'Tell me the person name.',
      hi: 'व्यक्ति का नाम बोलिए।',
      te: 'వ్యక్తి పేరు చెప్పండి.',
      ta: 'நபரின் பெயரைச் சொல்லுங்கள்.',
    },
    name: {
      en: 'Tell me the name.',
      hi: 'नाम बोलिए।',
      te: 'పేరు చెప్పండి.',
      ta: 'பெயரைச் சொல்லுங்கள்.',
    },
  };
  return line[field][lang];
}

export function repaymentContactSpeech(
  lang: Lang,
  contacts: { person: string; direction: LoanDirection }[],
  unmatched?: string,
): string {
  if (!contacts.length) {
    return {
      en: `I could not find an outstanding loan${unmatched ? ` for ${unmatched}` : ''}. Record the loan first, or check “Show my loans.”`,
      hi: `${unmatched ? `${unmatched} के लिए` : ''} कोई बाकी उधार नहीं मिला। पहले उधार दर्ज करें या “मेरा उधार” देखें।`,
      te: `${unmatched ? `${unmatched} కోసం` : ''} బాకీ అప్పు దొరకలేదు. ముందుగా అప్పు నమోదు చేయండి లేదా “నా అప్పు” చూడండి.`,
      ta: `${unmatched ? `${unmatched}க்கான` : ''} நிலுவைக் கடன் கிடைக்கவில்லை. முதலில் கடனைப் பதிவு செய்யுங்கள் அல்லது “என் கடன்” பாருங்கள்.`,
    }[lang];
  }
  const details = contacts.map(({ person, direction }) => {
    const relation = {
      en: direction === 'borrowed' ? 'you owe' : 'they owe you',
      hi: direction === 'borrowed' ? 'आपको देना है' : 'आपको लेना है',
      te: direction === 'borrowed' ? 'మీరు ఇవ్వాలి' : 'వారు మీకు ఇవ్వాలి',
      ta: direction === 'borrowed' ? 'நீங்கள் தர வேண்டும்' : 'அவர்கள் உங்களுக்குத் தர வேண்டும்',
    }[lang];
    return `${person} (${relation})`;
  }).join(', ');
  return {
    en: `I could not match ${unmatched ? unmatched : 'the name'}. Outstanding loans: ${details}. Repeat the full command with the correct person and say whether you are repaying them or they repaid you.`,
    hi: `${unmatched ? unmatched : 'नाम'} का मिलान नहीं हुआ। बाकी उधार: ${details}। सही व्यक्ति का नाम लेकर पूरा वाक्य फिर बोलें और बताएँ कि आप चुका रहे हैं या उन्होंने आपको लौटाया है।`,
    te: `${unmatched || 'పేరు'} సరిపోలలేదు. బాకీ అప్పులు: ${details}. సరైన వ్యక్తి పేరుతో పూర్తి వాక్యాన్ని మళ్లీ చెప్పి, మీరు చెల్లిస్తున్నారా లేక వారు మీకు చెల్లించారా చెప్పండి.`,
    ta: `${unmatched || 'பெயர்'} பொருந்தவில்லை. நிலுவைக் கடன்கள்: ${details}. சரியான நபர் பெயருடன் முழு வாக்கியத்தை மீண்டும் சொல்லி, நீங்கள் செலுத்துகிறீர்களா அல்லது அவர்கள் உங்களுக்குத் திருப்பிச் செலுத்தினார்களா என்று கூறுங்கள்.`,
  }[lang];
}

export function lessonSpeech(lang: Lang): string {
  return {
    en: 'I am opening a lesson.',
    hi: 'मैं पाठ खोल रहा हूँ।',
    te: 'పాఠం తెరుస్తున్నాను.',
    ta: 'பாடத்தைத் திறக்கிறேன்.',
  }[lang];
}

export function weekSpeech(lang: Lang, role: Role, n: Insight): string {
  if (role === 'labour') {
    return {
      en: `This week you worked ${n.days} days and ${n.hours} hours. You earned ${money(lang, n.wages)}. ${money(lang, n.unpaid)} is not paid yet.`,
      hi: `इस हफ्ते आपने ${n.days} दिन और ${n.hours} घंटे काम किया। आपने ${money(lang, n.wages)} कमाए। ${money(lang, n.unpaid)} अभी बाकी है।`,
      te: `ఈ వారం మీరు ${n.days} రోజులు, ${n.hours} గంటలు పని చేశారు. మీరు ${money(lang, n.wages)} సంపాదించారు. ${money(lang, n.unpaid)} ఇంకా బాకీ.`,
      ta: `இந்த வாரம் ${n.days} நாள், ${n.hours} மணி வேலை செய்தீர்கள். ${money(lang, n.wages)} சம்பாதித்தீர்கள். ${money(lang, n.unpaid)} இன்னும் பாக்கி.`,
    }[lang];
  }
  if (n.sales === 0 && n.expenses === 0 && n.loanRepayments === 0) {
    return {
      en: 'Nothing is saved for this week yet.',
      hi: 'इस हफ्ते अभी कुछ लिखा नहीं है।',
      te: 'ఈ వారం ఇంకా ఏమీ రాయలేదు.',
      ta: 'இந்த வாரம் இன்னும் எதுவும் எழுதவில்லை.',
    }[lang];
  }
  const best = n.bestItem
    ? {
        en: ` The biggest sale is ${labelOf(n.bestItem, lang)}.`,
        hi: ` सबसे बड़ी बिक्री ${labelOf(n.bestItem, lang)} है।`,
        te: ` పెద్ద అమ్మకం ${labelOf(n.bestItem, lang)}.`,
        ta: ` பெரிய விற்பனை ${labelOf(n.bestItem, lang)}.`,
      }[lang]
    : '';
  if (n.profit < 0) {
    return {
      en: `This week, sales are ${money(lang, n.sales)} and loan repayments are ${money(lang, n.loanRepayments)}. Costs are ${money(lang, n.expenses)}. Loss is ${money(lang, Math.abs(n.profit))}.${best}`,
      hi: `इस हफ्ते बिक्री ${money(lang, n.sales)} और उधार की वापसी ${money(lang, n.loanRepayments)} है। खर्च ${money(lang, n.expenses)} है। नुकसान ${money(lang, Math.abs(n.profit))} है।${best}`,
      te: `ఈ వారం అమ్మకాలు ${money(lang, n.sales)}, తిరిగి వచ్చిన అప్పులు ${money(lang, n.loanRepayments)}. ఖర్చు ${money(lang, n.expenses)}. నష్టం ${money(lang, Math.abs(n.profit))}.${best}`,
      ta: `இந்த வாரம் விற்பனை ${money(lang, n.sales)}, திரும்பப் பெற்ற கடன் ${money(lang, n.loanRepayments)}. செலவு ${money(lang, n.expenses)}. நட்டம் ${money(lang, Math.abs(n.profit))}.${best}`,
    }[lang];
  }
  return {
    en: `This week, sales are ${money(lang, n.sales)} and loan repayments are ${money(lang, n.loanRepayments)}. Costs are ${money(lang, n.expenses)}. Profit is ${money(lang, n.profit)}.${best}`,
    hi: `इस हफ्ते बिक्री ${money(lang, n.sales)} और उधार की वापसी ${money(lang, n.loanRepayments)} है। खर्च ${money(lang, n.expenses)} है। मुनाफा ${money(lang, n.profit)} है।${best}`,
    te: `ఈ వారం అమ్మకాలు ${money(lang, n.sales)}, తిరిగి వచ్చిన అప్పులు ${money(lang, n.loanRepayments)}. ఖర్చు ${money(lang, n.expenses)}. లాభం ${money(lang, n.profit)}.${best}`,
    ta: `இந்த வாரம் விற்பனை ${money(lang, n.sales)}, திரும்பப் பெற்ற கடன் ${money(lang, n.loanRepayments)}. செலவு ${money(lang, n.expenses)}. லாபம் ${money(lang, n.profit)}.${best}`,
  }[lang];
}

export function billSpeech(lang: Lang, person: string, ledger: Ledger): string {
  const lent = signedLoanBalance(ledger, person, 'lent');
  const borrowed = signedLoanBalance(ledger, person, 'borrowed');
  const name = person.trim();
  return {
    en: `${name} owes you ${signedMoney(lang, lent)}. You owe ${name} ${signedMoney(lang, borrowed)}.`,
    hi: `${name} से आपको ${signedMoney(lang, lent)} लेने हैं। आपको ${name} को ${signedMoney(lang, borrowed)} देने हैं।`,
    te: `${name} నుండి మీకు ${signedMoney(lang, lent)} రావాలి. మీరు ${name}కు ${signedMoney(lang, borrowed)} ఇవ్వాలి.`,
    ta: `${name} உங்களுக்கு ${signedMoney(lang, lent)} தர வேண்டும். நீங்கள் ${name}க்கு ${signedMoney(lang, borrowed)} தர வேண்டும்.`,
  }[lang];
}

export function doneSpeech(lang: Lang, action: Action, ok: boolean, error?: 'repayment-exceeds-balance', remaining?: number): string {
  const t = STR[lang];
  if (!ok) {
    if (action.type === 'repay-loan' && error === 'repayment-exceeds-balance') {
      return {
        en: `That is more than the remaining loan balance for ${action.person}: ${money(lang, remaining || 0)}.`,
        hi: `${action.person} के बाकी उधार ${money(lang, remaining || 0)} से यह रकम ज़्यादा है।`,
        te: `${action.person}కు మిగిలిన అప్పు ${money(lang, remaining || 0)} కంటే ఈ మొత్తం ఎక్కువ.`,
        ta: `${action.person}க்கு மீதமுள்ள கடன் ${money(lang, remaining || 0)} தொகையை விட இது அதிகம்.`,
      }[lang];
    }
    return t.missing;
  }
  const removed = { en: 'Removed.', hi: 'हटा दिया।', te: 'తీసేశాను.', ta: 'நீக்கினேன்.' }[lang];
  const paid = { en: 'Marked as paid.', hi: 'भुगतान हो गया।', te: 'చెల్లింపు అయింది.', ta: 'செலுத்தியதாக குறித்தேன்.' }[lang];
  switch (action.type) {
    case 'clear-ledger':
      return t.clearEntriesDone;
    case 'sale':
      return `${t.saved} ${labelOf(action.item, lang)}, ${money(lang, action.amount)}.`;
    case 'expense':
      return `${t.saved} ${labelOf(action.item, lang)}, ${money(lang, action.amount)}.`;
    case 'add-loan':
      return action.direction === 'borrowed'
        ? {
            en: `${t.saved} borrowed ${money(lang, action.amount)} from ${action.person}.`,
            hi: `${action.person} से ${money(lang, action.amount)} उधार लिया।`,
            te: `${action.person} నుండి ${money(lang, action.amount)} అప్పు తీసుకున్నాను.`,
            ta: `${action.person}இடம் ${money(lang, action.amount)} கடன் வாங்கினேன்.`,
          }[lang]
        : {
            en: `${t.saved} lent ${money(lang, action.amount)} to ${action.person}.`,
            hi: `${action.person} को ${money(lang, action.amount)} उधार दिया।`,
            te: `${action.person}కు ${money(lang, action.amount)} అప్పు ఇచ్చాను.`,
            ta: `${action.person}க்கு ${money(lang, action.amount)} கடன் கொடுத்தேன்.`,
          }[lang];
    case 'repay-loan':
      return action.direction === 'borrowed'
        ? {
            en: `Recorded repayment of ${money(lang, action.amount)} to ${action.person}.`,
            hi: `${action.person} को ${money(lang, action.amount)} वापस किए।`,
            te: `${action.person}కు ${money(lang, action.amount)} తిరిగి చెల్లించాను.`,
            ta: `${action.person}க்கு ${money(lang, action.amount)} திருப்பிச் செலுத்தினேன்.`,
          }[lang]
        : {
            en: `Recorded ${money(lang, action.amount)} returned by ${action.person}.`,
            hi: `${action.person} से ${money(lang, action.amount)} वापस मिले।`,
            te: `${action.person} నుండి ${money(lang, action.amount)} తిరిగి వచ్చాయి.`,
            ta: `${action.person}இடமிருந்து ${money(lang, action.amount)} திரும்பப் பெற்றேன்.`,
          }[lang];
    case 'add-reminder':
      return {
        en: `Reminder saved: collect ${money(lang, action.amount)} from ${action.person} on ${new Date(action.dueAt).toLocaleDateString('en-IN')}.`,
        hi: `${action.person} से ${money(lang, action.amount)} लेने की याद ${new Date(action.dueAt).toLocaleDateString('hi-IN')} के लिए सहेजी।`,
        te: `${action.person} నుండి ${money(lang, action.amount)} వసూలు చేసే గుర్తింపును ${new Date(action.dueAt).toLocaleDateString('te-IN')}కి భద్రపరిచాను.`,
        ta: `${action.person} இடமிருந்து ${money(lang, action.amount)} வசூலிக்க வேண்டிய நினைவூட்டலை ${new Date(action.dueAt).toLocaleDateString('ta-IN')}க்கு சேமித்தேன்.`,
      }[lang];
    case 'update-loan':
      return `${t.saved} ${action.person}, ${money(lang, action.amount)}.`;
    case 'delete-loan':
    case 'delete-item':
    case 'delete-crop':
    case 'delete-work':
    case 'delete-reminder':
      return removed;
    case 'add-item':
      return `${t.saved} ${labelOf(action.name, lang)}.`;
    case 'set-qty':
      return `${t.saved} ${labelOf(action.name, lang)}, ${action.qty}.`;
    case 'add-crop':
      return `${t.saved} ${labelOf(action.name, lang)}.`;
    case 'add-work':
      return `${t.saved} ${labelOf(action.task, lang)}, ${action.hours} ${t.hours}, ${money(lang, action.wage)}.`;
    case 'pay-work':
      return paid;
    default:
      return t.saved;
  }
}

const WILT = ['wilt', 'wilting', 'curl', 'curling', 'rolling', 'मुरझ', 'वाडल', 'వాడ', 'வாடு', 'சுருங்'];
const OLD_DAYS = 80;

export type Advice = { key: string; title: string; text: string; query: string };

export function adviceFor(crops: Crop[], lang: Lang): Advice[] {
  const out: Advice[] = [];
  for (const crop of crops) {
    const title = labelOf(crop.name, lang);
    const blob = `${crop.problem} ${crop.name}`.toLowerCase();
    const age = (Date.now() - new Date(crop.at).getTime()) / 86400000;
    if (WILT.some((w) => blob.includes(w))) {
      out.push({
        key: `${crop.id}-wilt`,
        title,
        query: `${title} leaf wilt crop care`,
        text: {
          en: `${title}: the leaves are wilting or curling. Do not add extra fertilizer. Water the roots, not the leaves. If the plant does not recover, do not plant the same crop in this soil next time.`,
          hi: `${title}: पत्तियाँ मुरझा रही हैं या मुड़ रही हैं। और खाद मत डालिए। पानी जड़ में दीजिए, पत्तियों पर नहीं। अगर पौधा न संभले तो अगली बार इसी मिट्टी में यही फसल न लगाएँ।`,
          te: `${title}: ఆకులు వాడిపోతున్నాయి లేదా చుట్టుకుంటున్నాయి. మరింత ఎరువు వేయకండి. నీళ్లు వేరుకే పెట్టండి, ఆకులపై కాదు. మొక్క కోలుకోకపోతే వచ్చే సారి ఇదే మట్టిలో ఇదే పంట వేయకండి.`,
          ta: `${title}: இலைகள் வாடுகின்றன அல்லது சுருங்குகின்றன. மேலும் உரம் போட வேண்டாம். தண்ணீரை வேரில் ஊற்றுங்கள், இலையில் அல்ல. செடி தேறாவிட்டால் அடுத்த முறை இதே மண்ணில் இதே பயிரைப் போட வேண்டாம்.`,
        }[lang],
      });
    }
    if (age > OLD_DAYS || crop.stage === 'harvest') {
      out.push({
        key: `${crop.id}-turn`,
        title,
        query: `${title} crop rotation pulse`,
        text: {
          en: `${title}: it is time to change the crop. After this, plant a pulse so the soil can rest. Do not repeat the same crop on the same spot.`,
          hi: `${title}: अब फसल बदलने का समय है। इसके बाद कोई दाल बोइए, ताकि मिट्टी आराम करे। उसी जगह वही फसल दोबारा न लगाएँ।`,
          te: `${title}: ఇప్పుడు పంట మార్చే సమయం. తర్వాత పప్పు పంట వేయండి, మట్టి కుదురుతుంది. అదే చోట అదే పంట మళ్లీ వేయకండి.`,
          ta: `${title}: இப்போது பயிரை மாற்றும் நேரம். அடுத்து ஒரு பயறு பயிரைப் போடுங்கள், மண் ஓய்வெடுக்கும். அதே இடத்தில் அதே பயிரை மீண்டும் போட வேண்டாம்.`,
        }[lang],
      });
    }
  }
  return out;
}
