import type { Lang, Purpose, Role } from './types';

export const PURPOSE_BY_ROLE: Record<Role, Purpose[]> = {
  farmer: ['crop-analysis', 'crop-videos', 'crop-rotation', 'farm-money'],
  shop: ['profit-loss', 'stock', 'loans', 'audio-bills'],
  labour: ['work-log', 'wages', 'attendance'],
};

export const LANG_TAG: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
};

export const LANG_QUERY: Record<Lang, string> = {
  en: 'English',
  hi: 'Hindi',
  te: 'Telugu',
  ta: 'Tamil',
};

const LABEL: Record<string, Record<Lang, string>> = {
  general: { en: 'General', hi: 'सामान्य', te: 'సాధారణ', ta: 'பொது' },
  tomato: { en: 'Tomato', hi: 'टमाटर', te: 'టమాట', ta: 'தக்காளி' },
  rice: { en: 'Rice', hi: 'चावल', te: 'బియ్యం', ta: 'அரிசி' },
  oil: { en: 'Oil', hi: 'तेल', te: 'నూనె', ta: 'எண்ணெய்' },
  sugar: { en: 'Sugar', hi: 'चीनी', te: 'చక్కెర', ta: 'சர்க்கரை' },
  paddy: { en: 'Paddy', hi: 'धान', te: 'వరి', ta: 'நெல்' },
  cotton: { en: 'Cotton', hi: 'कपास', te: 'పత్తి', ta: 'பருத்தி' },
  chilli: { en: 'Chilli', hi: 'मिर्च', te: 'మిరప', ta: 'மிளகாய்' },
  fertilizer: { en: 'Fertilizer', hi: 'खाद', te: 'ఎరువు', ta: 'உரம்' },
  seed: { en: 'Seed', hi: 'बीज', te: 'విత్తనాలు', ta: 'விதை' },
  transport: { en: 'Transport', hi: 'भाड़ा', te: 'రవాణా', ta: 'வண்டி கூலி' },
  masonry: { en: 'Masonry', hi: 'राजगीरी', te: 'కట్టడం', ta: 'கொத்தனார்' },
  loading: { en: 'Loading', hi: 'लदाई', te: 'మోత', ta: 'ஏற்றுதல்' },
  painting: { en: 'Painting', hi: 'पेंट', te: 'రంగు', ta: 'வண்ணம்' },
  farm: { en: 'Farm help', hi: 'खेत का काम', te: 'పొలం పని', ta: 'வயல் வேலை' },
  work: { en: 'Work', hi: 'काम', te: 'పని', ta: 'வேலை' },
};

const ALIASES: [string, string][] = [
  ['farm help', 'farm'],
  ['खेत का काम', 'farm'],
  ['పొలం పని', 'farm'],
  ['வயல் வேலை', 'farm'],
  ['tomato', 'tomato'],
  ['tomatoes', 'tomato'],
  ['टमाटर', 'tomato'],
  ['టమాట', 'tomato'],
  ['టమాటా', 'tomato'],
  ['தக்காளி', 'tomato'],
  ['rice', 'rice'],
  ['चावल', 'rice'],
  ['बिय्याम', 'rice'],
  ['బియ్యం', 'rice'],
  ['அரிசி', 'rice'],
  ['oil', 'oil'],
  ['तेल', 'oil'],
  ['నూనె', 'oil'],
  ['எண்ணெய்', 'oil'],
  ['sugar', 'sugar'],
  ['चीनी', 'sugar'],
  ['చక్కెర', 'sugar'],
  ['పంచదార', 'sugar'],
  ['சர்க்கரை', 'sugar'],
  ['paddy', 'paddy'],
  ['rice crop', 'paddy'],
  ['धान', 'paddy'],
  ['వరి', 'paddy'],
  ['நெல்', 'paddy'],
  ['cotton', 'cotton'],
  ['कपास', 'cotton'],
  ['పత్తి', 'cotton'],
  ['பருத்தி', 'cotton'],
  ['chilli', 'chilli'],
  ['chili', 'chilli'],
  ['mirchi', 'chilli'],
  ['मिर्च', 'chilli'],
  ['మిరప', 'chilli'],
  ['மிளகாய்', 'chilli'],
  ['fertilizer', 'fertilizer'],
  ['fertiliser', 'fertilizer'],
  ['खाद', 'fertilizer'],
  ['ఎరువు', 'fertilizer'],
  ['உரம்', 'fertilizer'],
  ['seed', 'seed'],
  ['seeds', 'seed'],
  ['बीज', 'seed'],
  ['విత్తనాలు', 'seed'],
  ['விதை', 'seed'],
  ['transport', 'transport'],
  ['भाड़ा', 'transport'],
  ['రవాణా', 'transport'],
  ['masonry', 'masonry'],
  ['राजगीरी', 'masonry'],
  ['కట్టడం', 'masonry'],
  ['கொத்தனார்', 'masonry'],
  ['loading', 'loading'],
  ['लदाई', 'loading'],
  ['మోత', 'loading'],
  ['ஏற்றுதல்', 'loading'],
  ['farm', 'farm'],
  ['painting', 'painting'],
  ['paint', 'painting'],
  ['पेंट', 'painting'],
  ['రంగు', 'painting'],
  ['வண்ணம்', 'painting'],
  ['general', 'general'],
];

const ORDERED = [...ALIASES].sort((a, b) => b[0].length - a[0].length);

export function containsTerm(text: string, term: string): boolean {
  const hay = text.toLowerCase();
  const needle = term.toLowerCase();
  if (!needle) return false;
  let from = 0;
  while (from < hay.length) {
    const i = hay.indexOf(needle, from);
    if (i < 0) return false;
    const before = i === 0 || /\s/.test(hay[i - 1]);
    const afterAt = i + needle.length;
    const after = afterAt === hay.length || /\s/.test(hay[afterAt]);
    if (before && after) return true;
    from = i + 1;
  }
  return false;
}

export function canonical(name: string): string {
  const joined = name.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!joined) return 'general';
  for (const [alias, key] of ORDERED) {
    if (containsTerm(joined, alias)) return key;
  }
  return joined;
}

export function labelOf(name: string, lang: Lang): string {
  if (LABEL[name]) return LABEL[name][lang];
  const key = canonical(name);
  if (LABEL[key]) return LABEL[key][lang];
  if (/[a-z]/i.test(name)) {
    return name.replace(/\b[a-z]/g, (m) => m.toUpperCase());
  }
  return name;
}

export const QUICK_KEYS: Record<Role, string[]> = {
  farmer: ['paddy', 'cotton', 'tomato', 'chilli'],
  shop: ['rice', 'oil', 'tomato', 'sugar'],
  labour: ['masonry', 'loading', 'painting', 'farm'],
};

export const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
