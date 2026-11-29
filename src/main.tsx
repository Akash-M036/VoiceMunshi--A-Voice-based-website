import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { applyAction, reclassifyUniqueLoanDirection } from './actions';
import { labelOf } from './catalog';
import { createUser, loadDB, matchLogin, saveDB } from './db';
import { answerQuestion, suggestions } from './assistant';
import { aggregateLoanEntries, insightOf, inr, loanBalance, loansForPerson, outstandingLoanContacts, resolveLoanPerson } from './insights';
import { parseCommand } from './commands';
import { billSpeech, doneSpeech, lessonSpeech, needSpeech, repaymentContactSpeech, weekSpeech } from './speech';
import { listenOnce, speak } from './voice';
import { STARTERS, watchUrl } from './youtube';
import { STR, purposeLabel } from './i18n';
import type { Action, ChatLink, ChatMessage, DB, Lang, Ledger, Purpose, Role, Tab } from './types';
import './styles.css';

type EntryKind = 'sale' | 'expense' | 'loan' | 'work';
type Theme = 'light' | 'dark';

const THEME_KEY = 'voicemunshi.theme';

const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'ta', label: 'தமிழ்' },
];

const ROLE_ICON: Record<Role, string> = { farmer: '🌱', shop: '🧺', labour: '🛠️' };

function purposesForRole(role: Role): Purpose[] {
  if (role === 'farmer') return ['crop-analysis', 'crop-videos', 'crop-rotation', 'farm-money'];
  if (role === 'shop') return ['profit-loss', 'stock', 'loans', 'audio-bills'];
  return ['work-log', 'wages', 'attendance'];
}

function clearConfirmationChoice(text: string): 'confirm' | 'cancel' | null {
  const normalized = text.toLowerCase().replace(/[.,!?؟۔;:]/g, ' ').replace(/\s+/g, ' ').trim();
  const confirmWords = [
    'yes', 'yeah', 'yes please', 'confirm', 'confirm clear', 'confirm it', 'yes clear', 'clear it', 'clear all entries',
    'हाँ', 'हां', 'हाँ मिटा दो', 'हां मिटा दो', 'पुष्टि करें', 'साफ करो',
    'అవును', 'సరే', 'అవును క్లియర్ చేయి', 'క్లియర్ చేయి',
    'ஆம்', 'சரி', 'ஆம் அழி', 'அழி',
  ];
  const cancelWords = [
    'no', 'no please', 'cancel', 'cancel clearing', "don't clear",
    'नहीं', 'नही', 'रद्द करें', 'मत मिटाओ',
    'కాదు', 'వద్దు', 'రద్దు చేయి',
    'இல்லை', 'வேண்டாம்', 'ரத்து செய்',
  ];
  if (confirmWords.includes(normalized)) return 'confirm';
  if (cancelWords.includes(normalized)) return 'cancel';
  return null;
}

function savedTheme(): Theme {
  let theme: Theme = 'light';
  try {
    theme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    // The preference is optional; the account loader reports storage failures separately.
  }
  document.documentElement.dataset.theme = theme;
  return theme;
}

function App() {
  const [theme, setTheme] = useState<Theme>(savedTheme);
  const [db, setDb] = useState<DB | null>(null);
  const [userId, setUserId] = useState('');
  const [loginId, setLoginId] = useState('');
  const [pin, setPin] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupRole, setSignupRole] = useState<Role>('farmer');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [langOverride, setLangOverride] = useState<Lang | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [kind, setKind] = useState<EntryKind>('sale');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [hours, setHours] = useState('');
  const [question, setQuestion] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const languagePickerRef = useRef<HTMLSelectElement>(null);
  const announcedReminderIds = useRef(new Set<string>());
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const [voiceLink, setVoiceLink] = useState('');
  const [followUpCommand, setFollowUpCommand] = useState('');
  const [pendingClearConfirmation, setPendingClearConfirmation] = useState(false);
  const [speechRate, setSpeechRate] = useState(0.92);

  useEffect(() => {
    loadDB()
      .then(setDb)
      .catch(() => setError('Could not load the saved accounts. Check that browser storage is enabled and reload.'))
      .finally(() => setLoading(false));
  }, []);

  const user = db?.users.find((candidate) => candidate.id === userId);
  const lang = langOverride || user?.lang || 'en';
  const t = STR[lang];
  const ledger = user && db ? db.books[user.id] : null;
  const stats = useMemo(() => (ledger ? insightOf(ledger) : null), [ledger]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      setError('Theme changed, but this browser could not save your preference.');
    }
  }, [theme]);

  useEffect(() => {
    if (tab === 'help') chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages, tab]);

  useEffect(() => {
    if (!user || !ledger) return;
    const announceDueReminders = () => {
      const due = ledger.reminders.filter((reminder) =>
        new Date(reminder.dueAt).getTime() <= Date.now() && !announcedReminderIds.current.has(reminder.id),
      );
      if (!due.length) return;
      due.forEach((reminder) => announcedReminderIds.current.add(reminder.id));
      const summary = due.slice(0, 3).map((reminder) => `${reminder.person} ₹${inr(reminder.amount)}`).join(', ');
      setNotice(`Collection reminder due: ${summary}${due.length > 3 ? ` and ${due.length - 3} more` : ''}.`);
    };
    announceDueReminders();
    const timer = window.setInterval(announceDueReminders, 60000);
    return () => window.clearInterval(timer);
  }, [user?.id, ledger?.reminders]);

  function appendChatExchange(prompt: string, fromVoice = false) {
    const text = prompt.trim();
    if (!user || !stats || !text) return null;
    const response = answerQuestion(text, lang, user.role, stats, ledger || undefined);
    setChatMessages((messages) => [
      ...messages,
      { from: 'user', text },
      { from: 'munshi', text: response.text, link: response.link, videoUrl: response.videoQuery ? watchUrl(response.videoQuery) : undefined },
    ]);
    setVoiceMessage(response.text);
    setVoiceLink(response.videoQuery ? watchUrl(response.videoQuery) : '');
    if (!fromVoice) setVoiceTranscript('');
    if (response.link) navigateToChatLink(response.link);
    return response;
  }

  function navigateToChatLink(link: ChatLink) {
    setTab(link.tab);
    if (link.lang) setLangOverride(link.lang);
    if (link.focus === 'language') requestAnimationFrame(() => languagePickerRef.current?.focus());
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setTheme(next);
  }

  function speakMunshi(message: string, language = lang, rate = speechRate) {
    speak(message, language, rate);
  }

  function requestClearEntries(fromVoice = false) {
    setPendingClearConfirmation(true);
    setFollowUpCommand('');
    setTab('records');
    setVoiceMessage(t.clearEntriesVoicePrompt);
    if (fromVoice) speakMunshi(t.clearEntriesVoicePrompt);
  }

  function cancelClearEntries(announce = false) {
    setPendingClearConfirmation(false);
    setVoiceMessage(t.clearEntriesCancelled);
    if (announce) speakMunshi(t.clearEntriesCancelled);
  }

  function confirmClearEntries(announce = false) {
    if (!db || !user || !ledger) return;
    const result = applyAction(ledger, { type: 'clear-ledger' });
    if (!result.ok) {
      setError(t.clearEntriesFailed);
      return;
    }
    const nextDb: DB = { ...db, books: { ...db.books, [user.id]: result.ledger } };
    try {
      saveDB(nextDb);
      setDb(nextDb);
      setPendingClearConfirmation(false);
      setNotice(t.clearEntriesDone);
      setVoiceMessage(t.clearEntriesDone);
      if (announce) speakMunshi(t.clearEntriesDone);
    } catch {
      setError(t.clearEntriesFailed);
    }
  }

  function ensureLanguageSelected(): Lang | null {
    if (langOverride) return langOverride;
    setError(t.languageRequired);
    languagePickerRef.current?.focus();
    return null;
  }

  async function signIn(id: string, code: string) {
    if (!db) return;
    setError('');
    if (!ensureLanguageSelected()) return;
    try {
      const found = await matchLogin(db, id, code);
      if (!found) {
        setError(STR[lang].badLogin);
        return;
      }
      setUserId(found.id);
      setTab('home');
      setNotice('');
    } catch {
      setError('Sign-in could not be completed. Please try again.');
    }
  }

  async function signUpAccount() {
    if (!db) return;
    setError('');
    const selectedLang = ensureLanguageSelected();
    if (!selectedLang) return;
    try {
      const result = await createUser(db, {
        id: loginId,
        name: signupName,
        pin,
        role: signupRole,
        lang: selectedLang,
        purposes: purposesForRole(signupRole),
      });
      if ('error' in result) {
        setError(result.error === 'taken' ? t.loginIdTaken : t.signupInvalid);
        return;
      }
      saveDB(result.db);
      setDb(result.db);
      setUserId(result.user.id);
      setTab('home');
      setAuthMode('signin');
      setError('');
      setNotice('');
    } catch {
      setError(t.accountSaveFailed);
    }
  }

  async function openDemoAccount(id: string) {
    if (!db) return;
    setError('');
    if (!ensureLanguageSelected()) return;
    const result = await matchLogin(db, id, '1234');
    if (result) {
      setUserId(result.id);
      setTab('home');
      setError('');
      setNotice('');
    }
  }

  async function registerDemo(role: Role) {
    if (!db) return;
    setError('');
    const selectedLang = ensureLanguageSelected();
    if (!selectedLang) return;
    const names: Record<Role, string> = { farmer: 'My farm', shop: 'My shop', labour: 'My work' };
    const result = await createUser(db, {
      id: `my${role}${Math.floor(Math.random() * 9000 + 1000)}`,
      name: names[role],
      pin: '1234',
      role,
      lang: selectedLang,
      purposes: purposesForRole(role),
    });
    if ('error' in result) {
      setError('Could not create an account. Please try again.');
      return;
    }
    saveDB(result.db);
    setDb(result.db);
    setUserId(result.user.id);
    setError('');
  }

  function addEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !user || !ledger) return;
    const value = Number(amount);
    if (!name.trim() || !Number.isFinite(value) || value <= 0) {
      setError('Enter a name and a valid amount greater than zero.');
      return;
    }

    let action: Action;
    if (kind === 'sale') action = { type: 'sale', item: name.trim(), amount: value };
    else if (kind === 'expense') action = { type: 'expense', item: name.trim(), amount: value };
    else if (kind === 'loan') action = { type: 'add-loan', person: name.trim(), item: 'general', amount: value };
    else {
      const hoursValue = Number(hours);
      if (!Number.isFinite(hoursValue) || hoursValue <= 0) {
        setError('Enter the number of hours worked.');
        return;
      }
      action = { type: 'add-work', task: name.trim(), hours: hoursValue, wage: value };
    }

    const result = applyAction(ledger, action);
    const nextDb: DB = { ...db, books: { ...db.books, [user.id]: result.ledger } };
    try {
      saveDB(nextDb);
      setDb(nextDb);
      setName('');
      setAmount('');
      setHours('');
      setError('');
      setNotice(t.saved);
    } catch {
      setError('Could not save this entry. Check that browser storage is enabled.');
    }
  }

  function dismissReminder(id: string) {
    if (!db || !user || !ledger) return;
    const result = applyAction(ledger, { type: 'delete-reminder', id });
    if (!result.ok) {
      setError('That reminder could not be found. Refresh the records and try again.');
      return;
    }
    const nextDb: DB = { ...db, books: { ...db.books, [user.id]: result.ledger } };
    try {
      saveDB(nextDb);
      setDb(nextDb);
      setNotice(t.dismissReminder);
    } catch {
      setError('Could not update this reminder. Check that browser storage is enabled.');
    }
  }

  function saveVoiceAction(action: Action, sourceLedger?: Ledger, correctedLoanDirection = false) {
    if (!db || !user || !ledger) return;
    const currentLedger = sourceLedger || ledger;
    const result = applyAction(currentLedger, action);
    const remaining = action.type === 'repay-loan' && result.error === 'repayment-exceeds-balance'
      ? loanBalance(currentLedger, action.person, action.direction)
      : undefined;
    const completion = doneSpeech(lang, action, result.ok, result.error, remaining);
    const correctionNote: Record<Lang, string> = {
      en: 'I also corrected the saved loan direction.',
      hi: 'मैंने दर्ज उधार की दिशा भी ठीक की।',
      te: 'నమోదు చేసిన అప్పు దిశను కూడా సరిచేశాను.',
      ta: 'பதிவு செய்த கடன் திசையையும் சரிசெய்தேன்.',
    };
    const message = correctedLoanDirection && result.ok ? `${completion} ${correctionNote[lang]}` : completion;
    if (!result.ok) {
      setVoiceMessage(message);
      speakMunshi(message);
      return;
    }
    const nextDb: DB = { ...db, books: { ...db.books, [user.id]: result.ledger } };
    try {
      saveDB(nextDb);
      setDb(nextDb);
      setNotice(message);
      setVoiceMessage(message);
      speakMunshi(message);
    } catch {
      const saveError = 'Could not save this entry. Check that browser storage is enabled.';
      setError(saveError);
      setVoiceMessage(saveError);
      speakMunshi(saveError);
    }
  }

  function processVoiceCommand(raw: string) {
    if (!user || !ledger || !stats) return;
    if (pendingClearConfirmation) {
      const choice = clearConfirmationChoice(raw);
      if (choice === 'confirm') {
        confirmClearEntries(true);
      } else if (choice === 'cancel') {
        cancelClearEntries(true);
      } else {
        setVoiceMessage(t.clearEntriesVoicePrompt);
        speakMunshi(t.clearEntriesVoicePrompt);
      }
      return;
    }
    const action = parseCommand(raw);
    switch (action.type) {
      case 'clear-ledger':
        requestClearEntries(true);
        return;
      case 'chat': {
        const response = appendChatExchange(action.text, true);
        if (!response) return;
        if (!response.link) setTab('help');
        const asksForSlowSpeech = /(?:speak|talk)\s+(?:more\s+)?slowly|\bslow down\b/i.test(raw);
        if (asksForSlowSpeech) setSpeechRate(0.68);
        speakMunshi(response.text, lang, asksForSlowSpeech ? 0.68 : speechRate);
        return;
      }
      case 'videos': {
        const url = watchUrl(`${action.query} ${lang === 'en' ? 'English' : lang === 'hi' ? 'Hindi' : lang === 'te' ? 'Telugu' : 'Tamil'}`);
        setTab('learn');
        setVoiceLink(url);
        setVoiceMessage(lessonSpeech(lang));
        window.open(url, '_blank', 'noopener,noreferrer');
        speakMunshi(lessonSpeech(lang));
        return;
      }
      case 'summary': {
        const message = weekSpeech(lang, user.role, stats);
        setTab('home');
        setVoiceMessage(message);
        speakMunshi(message);
        return;
      }
      case 'speak-bill': {
        const loans = loansForPerson(ledger, action.person);
        const message = loans.length ? billSpeech(lang, action.person, ledger) : STR[lang].missing;
        setVoiceMessage(message);
        speakMunshi(message);
        return;
      }
      case 'need': {
        if (action.repayment) {
          const contacts = outstandingLoanContacts(ledger);
          const amount = action.repayment.amount;
          if (contacts.length === 1 && amount !== undefined && amount > 0) {
            saveVoiceAction({
              type: 'repay-loan',
              person: contacts[0].person,
              amount,
              direction: contacts[0].direction,
            });
            return;
          }
          if (contacts.length === 1) {
            setFollowUpCommand(raw);
            const message = needSpeech(lang, 'amount');
            setVoiceMessage(message);
            speakMunshi(message);
            return;
          }
          setFollowUpCommand('');
          const message = repaymentContactSpeech(lang, contacts);
          setVoiceMessage(message);
          speakMunshi(message);
          return;
        }
        setFollowUpCommand(raw);
        const message = needSpeech(lang, action.field);
        setVoiceMessage(message);
        speakMunshi(message);
        return;
      }
      default:
        break;
    }

    const amountIsInvalid =
      (action.type === 'sale' || action.type === 'expense' || action.type === 'add-loan' || action.type === 'repay-loan' || action.type === 'add-reminder' || action.type === 'update-loan') &&
      (!Number.isFinite(action.amount) || action.amount <= 0);
    const workIsInvalid = action.type === 'add-work' && (action.hours <= 0 || action.wage <= 0);
    if (amountIsInvalid || workIsInvalid) {
      setFollowUpCommand(raw);
      const message = needSpeech(lang, 'amount');
      setVoiceMessage(message);
      speakMunshi(message);
      return;
    }

    if (action.type === 'repay-loan') {
      const person = resolveLoanPerson(ledger, action.person, action.direction);
      if (!person) {
        if (action.direction === 'lent') {
          const correctedLedger = reclassifyUniqueLoanDirection(ledger, action.person, 'borrowed', 'lent');
          const correctedPerson = correctedLedger && resolveLoanPerson(correctedLedger, action.person, 'lent');
          if (correctedLedger && correctedPerson) {
            saveVoiceAction({ ...action, person: correctedPerson }, correctedLedger, true);
            return;
          }
        }
        const contacts = outstandingLoanContacts(ledger).filter((contact) => contact.direction === action.direction);
        const message = repaymentContactSpeech(lang, contacts, action.person);
        setVoiceMessage(message);
        speakMunshi(message);
        return;
      }
      saveVoiceAction({ ...action, person });
      return;
    }

    saveVoiceAction(action);
  }

  async function listenForCommand() {
    if (!user || isListening) return;
    setIsListening(true);
    setError('');
    setVoiceLink('');
    setVoiceMessage(STR[lang].listening);
    try {
      const result = await listenOnce(lang, user.voicePrint, user.onlyOwner);
      const transcript = result.text.trim();
      setVoiceTranscript(transcript);
      if (!result.owner) {
        setFollowUpCommand('');
        setVoiceMessage(STR[lang].notOwner);
        speakMunshi(STR[lang].notOwner);
        return;
      }
      if (!transcript) {
        setVoiceMessage(STR[lang].noSpeech);
        speakMunshi(STR[lang].noSpeech);
        return;
      }
      const command = followUpCommand ? `${followUpCommand} ${transcript}` : transcript;
      setFollowUpCommand('');
      processVoiceCommand(command);
    } catch (reason) {
      const code = reason instanceof Error ? reason.message : '';
      const message = code === 'no-speech-api'
        ? STR[lang].noMicApi
        : ['not-allowed', 'service-not-allowed', 'NotAllowedError', 'PermissionDeniedError'].includes(code)
          ? STR[lang].micBlocked
          : code === 'network'
            ? STR[lang].netEar
            : STR[lang].noSpeech;
      setVoiceMessage(message);
      speakMunshi(message);
    } finally {
      setIsListening(false);
    }
  }

  function submitPrompt(prompt: string) {
    if (!user || !prompt.trim()) return;
    setVoiceLink('');
    if (pendingClearConfirmation) {
      processVoiceCommand(prompt);
      return;
    }
    const action = parseCommand(prompt);
    if (action.type !== 'chat' && action.type !== 'summary') {
      processVoiceCommand(prompt);
      return;
    }
    const response = appendChatExchange(prompt);
    const slow = /(?:speak|talk)\s+(?:more\s+)?slowly|\bslow down\b/i.test(prompt);
    if (response && (slow || /\b(?:read|speak)\b.*\b(?:aloud|out loud)\b/i.test(prompt))) {
      if (slow) setSpeechRate(0.68);
      speakMunshi(response.text, lang, slow ? 0.68 : speechRate);
    }
  }

  function askMunshi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !question.trim()) return;
    submitPrompt(question);
    setQuestion('');
  }

  function signOut() {
    setUserId('');
    setLoginId('');
    setPin('');
    setSignupName('');
    setSpeechRate(0.92);
    setAuthMode('signin');
    setLangOverride(null);
    setTab('home');
    setError('');
    setNotice('');
    setFollowUpCommand('');
    setPendingClearConfirmation(false);
    setQuestion('');
    setChatMessages([]);
    setVoiceTranscript('');
    setVoiceMessage('');
    setVoiceLink('');
  }

  if (loading) {
    return <main className="loading-screen"><span className="brand-mark">V</span><p>Opening VoiceMunshi…</p></main>;
  }

  if (!db) {
    return (
      <main className="loading-screen">
        <span className="brand-mark">V</span>
        <h1>VoiceMunshi could not start</h1>
        <p role="alert">{error || 'The account data could not be opened.'}</p>
        <button className="button button-primary" onClick={() => window.location.reload()}>Reload app</button>
      </main>
    );
  }

  if (!user || !ledger || !stats) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-topline">
            <div className="brand-lockup">
              <span className="brand-mark">V</span>
              <span><strong>VoiceMunshi</strong><small>Speak your day. Hear your accounts.</small></span>
            </div>
            <div className="auth-controls">
              <label className="language-picker">
                <span aria-hidden="true">◎</span>
                <select ref={languagePickerRef} aria-label={t.language} value={langOverride || ''} onChange={(event) => setLangOverride(event.target.value as Lang)}>
                  <option value="" disabled>{t.chooseLanguage}</option>
                  {LANGUAGES.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}
                </select>
              </label>
              <ThemeToggle theme={theme} onToggle={toggleTheme} label={theme === 'dark' ? t.dayMode : t.nightMode} />
            </div>
          </div>
          {!langOverride && <p className="language-required">{t.languageRequired}</p>}
          <div className="welcome-copy">
            <p className="eyebrow">YOUR DAY, IN YOUR LANGUAGE</p>
            <h1>Good work deserves<br />a clear account.</h1>
            <p>Keep track of sales, costs, crops, credit and wages — all in one simple place.</p>
          </div>
          <div className="auth-mode-switch" aria-label="Account access">
            <button type="button" className={authMode === 'signin' ? 'active' : ''} aria-pressed={authMode === 'signin'} onClick={() => { setAuthMode('signin'); setError(''); }}>
              {t.signIn}
            </button>
            <button type="button" className={authMode === 'signup' ? 'active' : ''} aria-pressed={authMode === 'signup'} onClick={() => { setAuthMode('signup'); setError(''); }}>
              {t.signUp}
            </button>
          </div>
          <form
            className="login-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (authMode === 'signup') void signUpAccount();
              else void signIn(loginId, pin);
            }}
          >
            {authMode === 'signup' && (
              <label>
                {t.yourName}
                <input autoComplete="name" value={signupName} onChange={(event) => setSignupName(event.target.value)} placeholder={t.yourName} required />
              </label>
            )}
            <label>
              {t.loginId}
              <input
                autoComplete="username"
                maxLength={16}
                pattern={authMode === 'signup' ? '[A-Za-z0-9]{3,16}' : undefined}
                value={loginId}
                onChange={(event) => setLoginId(event.target.value)}
                placeholder={t.loginId}
                required
              />
              {authMode === 'signup' && <small className="field-hint">{t.signupIdHint}</small>}
            </label>
            <label>
              {t.fourDigitPin}
              <input autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} inputMode="numeric" maxLength={4} pattern="[0-9]{4}" type="password" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="••••" required />
            </label>
            {authMode === 'signup' && (
              <label>
                {t.accountType}
                <select
                  className="account-type-select"
                  value={signupRole}
                  onChange={(event) => {
                    const role = event.currentTarget.value;
                    if (role === 'farmer' || role === 'shop' || role === 'labour') setSignupRole(role);
                  }}
                >
                  <option value="farmer">{t.farmer}</option>
                  <option value="shop">{t.shop}</option>
                  <option value="labour">{t.labour}</option>
                </select>
              </label>
            )}
            {error && <p className="error-message" role="alert">{error}</p>}
            <button className="button button-primary button-wide" type="submit">
              {authMode === 'signup' ? t.createAccount : t.signIn} <span aria-hidden="true">→</span>
            </button>
          </form>
          {authMode === 'signin' && <div className="demo-section">
            <div className="section-rule"><span>OR TRY A SAMPLE ACCOUNT</span></div>
            <div className="demo-list">
              {db.users.map((sample) => (
                <button className="demo-account" key={sample.id} onClick={() => void openDemoAccount(sample.id)}>
                  <span className="role-icon">{ROLE_ICON[sample.role]}</span>
                  <span className="demo-details"><strong>{sample.name}</strong><small>{sample.role} · ID {sample.id}</small></span>
                  <span className="demo-arrow" aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
            <p className="demo-hint">Sample PIN: <strong>1234</strong></p>
            <button className="text-button" onClick={() => void registerDemo('farmer')}>Create a fresh sample account</button>
          </div>}
          <p className="privacy-note"><span aria-hidden="true">🔒</span> Your numbers stay on this device.</p>
        </section>
        <aside className="auth-aside">
          <div className="aside-glow" />
          <span className="aside-label">A LITTLE HELP FOR EVERY DAY</span>
          <div className="quote-card">
            <span className="quote-icon">“</span>
            <p>Speak what happened today. We’ll keep the numbers clear for tomorrow.</p>
            <div className="quote-footer"><span className="avatar">V</span><span><strong>Your friendly Munshi</strong><small>Here whenever you need</small></span></div>
          </div>
          <div className="feature-points">
            <span><i>✓</i> Made for simple, everyday use</span>
            <span><i>✓</i> English, हिन्दी, తెలుగు and தமிழ்</span>
            <span><i>✓</i> Your data stays on this device</span>
          </div>
        </aside>
      </main>
    );
  }

  const allEntries = [
    ...ledger.sales.map((item) => ({ id: item.id, label: labelOf(item.item, lang), detail: t.sales, amount: item.amount, at: item.at, symbol: '+' })),
    ...ledger.expenses.map((item) => ({ id: item.id, label: labelOf(item.item, lang), detail: t.spent, amount: item.amount, at: item.at, symbol: '−' })),
    ...aggregateLoanEntries(ledger).map((entry) => ({
      id: `loan-${entry.direction}-${entry.person.toLowerCase()}`,
      label: entry.person,
      detail: `${t.loanBalanceChange} · ${entry.direction === 'borrowed' ? t.borrowed : t.credit}`,
      amount: Math.abs(entry.netCashFlow),
      at: entry.at,
      symbol: entry.netCashFlow < 0 ? '−' : '+',
    })),
    ...ledger.works.map((item) => ({ id: item.id, label: labelOf(item.task, lang), detail: `${item.hours} ${t.hours} · ${item.paid ? t.paid : t.unpaid}`, amount: item.wage, at: item.at, symbol: '+' })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const entryKinds: { id: EntryKind; label: string; icon: string }[] = [
    { id: 'sale', label: t.sales, icon: '↗' },
    { id: 'expense', label: t.spent, icon: '↘' },
    { id: 'loan', label: t.credit, icon: '◷' },
    { id: 'work', label: t.work, icon: '✳' },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#home" className="brand-lockup sidebar-brand" onClick={() => setTab('home')}>
          <span className="brand-mark">V</span>
          <span><strong>VoiceMunshi</strong><small>YOUR DAILY MUNSHI</small></span>
        </a>
        <div className="side-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {([
            ['home', '⌂', t.home],
            ['records', '▤', t.records],
            ['learn', '◉', t.learn],
            ['help', '?', t.help],
          ] as [Tab, string, string][]).map(([id, icon, label]) => (
            <button className={`nav-item ${tab === id ? 'selected' : ''}`} key={id} onClick={() => setTab(id)}>
              <span className="nav-icon">{icon}</span>{label}{tab === id && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-note"><span>🔐</span><span><strong>Private by default</strong><small>Your data stays on this device</small></span></div>
          <button className="profile-button" onClick={signOut}>
            <span className="profile-avatar">{ROLE_ICON[user.role]}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>{user.role}</small></span>
            <span className="logout-icon" title={t.logout}>↪</span>
          </button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div><p className="topbar-date">{new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' })}</p><p className="topbar-greeting">{t.greeting}</p></div>
          <div className="topbar-tools">
            <label className="language-picker"><span aria-hidden="true">◎</span><select ref={languagePickerRef} aria-label={t.language} value={lang} onChange={(event) => setLangOverride(event.target.value as Lang)}>{LANGUAGES.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}</select></label>
            <ThemeToggle theme={theme} onToggle={toggleTheme} label={theme === 'dark' ? t.dayMode : t.nightMode} />
            <button className={`voice-trigger ${isListening ? 'listening' : ''}`} onClick={() => void listenForCommand()} disabled={isListening} aria-label={isListening ? t.listening : t.tapSpeak}><span className="voice-trigger-icon">{isListening ? '◌' : '🎙'}</span><span>{isListening ? t.listening : t.tapSpeak}</span></button>
          </div>
        </header>

        <div className="content-wrap">
          {error && <div className="toast toast-error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
          {notice && <div className="toast toast-success" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
          <section className={`voice-agent ${isListening ? 'voice-agent-listening' : ''}`} aria-live="polite">
            <span className="voice-agent-orb">{isListening ? '◌' : '🎙'}</span>
            <div className="voice-agent-copy"><strong>{isListening ? t.listening : 'Voice agent'}</strong><p>{voiceTranscript ? `“${voiceTranscript}”` : voiceMessage || `${t.tapSpeak}. ${user.role === 'farmer' ? t.exampleFarmer : user.role === 'shop' ? t.exampleShop : t.exampleLabour}`}</p>{voiceMessage && voiceTranscript && <small>{voiceMessage}</small>}</div>
            {voiceLink && <a className="voice-link" href={voiceLink} target="_blank" rel="noreferrer">{t.search} ↗</a>}
          </section>

          {tab === 'home' && (
            <>
              <section className="page-heading records-heading">
                <div><p className="eyebrow">{ROLE_ICON[user.role]} &nbsp;{user.role.toUpperCase()} ACCOUNT</p><h1>{t.thisWeek}</h1><p className="subheading">A clear look at how your week is going.</p></div>
                <button className="button button-light" onClick={() => setTab('records')}>View records <span aria-hidden="true">→</span></button>
              </section>
              <section className="stat-grid" aria-label="Weekly summary">
                <StatCard label={t.sales} value={`₹${inr(stats.sales)}`} icon="↗" tone="green" foot="Money received this week" />
                <StatCard label={stats.profit < 0 ? t.loss : t.profit} value={`₹${inr(Math.abs(stats.profit))}`} icon={stats.profit < 0 ? '↘' : '＋'} tone={stats.profit < 0 ? 'orange' : 'mint'} foot={`${t.sales} + ${t.loanRepayment} − ${t.spent}`} />
                <StatCard label={t.spent} value={`₹${inr(stats.expenses)}`} icon="↙" tone="gold" foot="Costs this week" />
                <StatCard label={t.credit} value={`₹${inr(stats.credit)}`} icon="◷" tone="blue" foot={`${ledger.loans.length} entries in your book`} />
              </section>
              <div className="dashboard-grid">
                <section className="panel quick-panel">
                  <div className="panel-heading"><div><p className="eyebrow">KEEP YOUR BOOK UP TO DATE</p><h2>Add an entry</h2></div><span className="panel-icon">✳</span></div>
                  <div className="entry-switcher" role="tablist" aria-label="Entry type">
                    {entryKinds.map((entry) => <button key={entry.id} role="tab" aria-selected={kind === entry.id} className={kind === entry.id ? 'active' : ''} onClick={() => { setKind(entry.id); setError(''); }}><span>{entry.icon}</span>{entry.label}</button>)}
                  </div>
                  <form className="entry-form" onSubmit={addEntry}>
                    <label>{kind === 'loan' ? t.person : kind === 'work' ? t.task : t.item}<input value={name} onChange={(event) => setName(event.target.value)} placeholder={kind === 'loan' ? 'e.g. Ramesh' : kind === 'work' ? 'e.g. Field work' : 'e.g. Rice'} required /></label>
                    <div className="form-row">
                      {kind === 'work' && <label>{t.hours}<input type="number" min="0.5" step="0.5" value={hours} onChange={(event) => setHours(event.target.value)} placeholder="8" required /></label>}
                      <label>{kind === 'work' ? t.wage : t.amount}<div className="money-input"><span>₹</span><input type="number" min="1" step="any" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" required /></div></label>
                    </div>
                    <button className="button button-primary button-wide" type="submit">＋ &nbsp;{t.save} {kind === 'sale' ? 'sale' : kind === 'expense' ? 'cost' : kind === 'loan' ? 'credit' : 'work'}</button>
                  </form>
                  <p className="form-footnote"><span>🔒</span> Saved privately on this device</p>
                </section>
                <section className="panel recent-panel">
                  <div className="panel-heading"><div><p className="eyebrow">YOUR LATEST ACTIVITY</p><h2>Recent entries</h2></div><button className="panel-link" onClick={() => setTab('records')}>See all →</button></div>
                  {allEntries.length ? <EntryList entries={allEntries.slice(0, 5)} /> : <EmptyState text={t.empty} />}
                  {user.role === 'labour' && <div className="mini-summary"><span>{t.days} this week</span><strong>{stats.days}</strong><span>{t.unpaid}</span><strong>₹{inr(stats.unpaid)}</strong></div>}
                  {user.role === 'farmer' && <div className="crop-strip"><span>🌿</span><div><strong>{ledger.crops.length} {t.crops.toLowerCase()} tracked</strong><small>{ledger.crops.slice(0, 2).map((crop) => labelOf(crop.name, lang)).join(' · ') || 'Add your first crop in records'}</small></div></div>}
                </section>
              </div>
              <section className="purpose-strip"><span className="purpose-icon">✦</span><div><strong>Made for what matters to you</strong><p>{user.purposes.map((purpose) => purposeLabel(t, purpose)).join(' · ')}</p></div><button className="text-button" onClick={() => setTab('help')}>Get help →</button></section>
            </>
          )}

          {tab === 'records' && (
            <>
              <section className="page-heading">
                <div><p className="eyebrow">YOUR PRIVATE LEDGER</p><h1>{t.records}</h1><p className="subheading">Everything you’ve saved, all in one place.</p></div>
                <div className="record-actions">
                  <span className="record-count">{allEntries.length} entries</span>
                  <button className="button button-danger" onClick={() => requestClearEntries()}>{t.clearEntries}</button>
                </div>
              </section>
              <section className="panel records-page">
                <div className="panel-heading"><div><p className="eyebrow">SALES, COSTS, CREDIT & WORK</p><h2>All entries</h2></div><span className="panel-icon">▤</span></div>
                {pendingClearConfirmation && (
                  <div className="clear-confirmation" role="alertdialog" aria-labelledby="clear-entries-title" aria-describedby="clear-entries-warning">
                    <div>
                      <h3 id="clear-entries-title">{t.clearEntriesTitle}</h3>
                      <p id="clear-entries-warning">{t.clearEntriesWarning}</p>
                      <p>{t.clearEntriesVoicePrompt}</p>
                    </div>
                    <div className="clear-confirmation-actions">
                      <button className="button button-danger" onClick={() => confirmClearEntries()}>{t.confirmClearEntries}</button>
                      <button className="button button-light" onClick={() => cancelClearEntries()}>{t.cancelClearEntries}</button>
                    </div>
                  </div>
                )}
                {allEntries.length ? <EntryList entries={allEntries} /> : <EmptyState text={t.empty} />}
                {ledger.crops.length > 0 && <div className="crop-list"><h3>{t.crops}</h3>{ledger.crops.map((crop) => <div className="crop-item" key={crop.id}><span>🌱</span><strong>{labelOf(crop.name, lang)}</strong><span className="crop-stage">{t[crop.stage]}</span><span>{crop.problem || '—'}</span></div>)}</div>}
                {ledger.items.length > 0 && <div className="crop-list"><h3>{t.items}</h3>{ledger.items.map((item) => <div className="crop-item" key={item.id}><span>📦</span><strong>{labelOf(item.name, lang)}</strong><span>{t.qty}: {item.qty}</span><span>₹{inr(item.price)}</span></div>)}</div>}
                <div className="crop-list">
                  <h3>{t.collectionReminders}</h3>
                  {ledger.reminders.length
                    ? ledger.reminders.slice().sort((a, b) => a.dueAt.localeCompare(b.dueAt)).map((reminder) => (
                      <div className="crop-item" key={reminder.id}>
                        <span>◷</span><strong>{t.collectFrom} {reminder.person}</strong>
                        <span>₹{inr(reminder.amount)}</span>
                        <span>{new Date(reminder.dueAt).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`)}</span>
                        <button className="text-button" onClick={() => dismissReminder(reminder.id)}>{t.dismissReminder}</button>
                      </div>
                    ))
                    : <p>{t.noReminders}</p>}
                </div>
              </section>
            </>
          )}

          {tab === 'learn' && (
            <>
              <section className="page-heading"><div><p className="eyebrow">SMALL LESSONS, USEFUL IDEAS</p><h1>{t.learn}</h1><p className="subheading">A few helpful videos to get you started.</p></div><span className="heading-illustration">▶</span></section>
              <section className="lesson-grid">{STARTERS.map((video, index) => <a className="lesson-card" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" key={video.id}><span className={`lesson-art lesson-art-${index % 3}`}><span>▶</span></span><span className="lesson-copy"><small>{video.channel} · STARTER LESSON</small><strong>{video.title}</strong><span>Watch on YouTube ↗</span></span></a>)}</section>
              <div className="panel learn-note"><span>💡</span><p>Lessons open on YouTube. You can also search for an answer in the <button className="inline-button" onClick={() => setTab('help')}>Ask Munshi</button> section.</p></div>
            </>
          )}

          {tab === 'help' && (
            <>
              <section className="page-heading"><div><p className="eyebrow">HERE TO HELP</p><h1>{t.chatTitle}</h1><p className="subheading">{t.chatHint}</p></div><span className="heading-illustration">✦</span></section>
              <section className="panel chat-panel">
                <div className="chat-history" role="log" aria-live="polite" aria-relevant="additions">
                  <div className="chat-message munshi chat-welcome"><span className="munshi-avatar">V</span><div className="chat-bubble"><strong>Munshi</strong><p>{answerQuestion('hello', lang, user.role).text}</p></div></div>
                  {chatMessages.map((message, index) => {
                    const link = message.link;
                    return (
                      <div className={`chat-message ${message.from}`} key={`${index}-${message.from}`}>
                        {message.from === 'munshi' && <span className="munshi-avatar">V</span>}
                        <div className="chat-bubble">
                          <strong>{message.from === 'munshi' ? 'Munshi' : 'You'}</strong>
                          <p>{message.text}</p>
                          {link && <a className="chat-action-link" href={`#${link.tab}`} onClick={(event) => { event.preventDefault(); navigateToChatLink(link); }}>{link.label} →</a>}
                          {message.videoUrl && <a className="chat-action-link" href={message.videoUrl} target="_blank" rel="noreferrer">Search this question on YouTube ↗</a>}
                        </div>
                        {message.from === 'user' && <span className="user-avatar">Y</span>}
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>
                <form className="ask-form" onSubmit={askMunshi}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Type a question, like “How do I store grain?”" aria-label={t.chatTitle} /><button className="button button-primary" type="submit">{t.send} <span>→</span></button></form>
                <p className="suggestion-label">TRY ASKING</p>
                <div className="suggestion-list">{suggestions(user.role, lang).map((suggestion) => <button key={suggestion} onClick={() => submitPrompt(suggestion)}>{suggestion}<span>↗</span></button>)}</div>
              </section>
            </>
          )}
        </div>
        <footer className="app-footer"><span>VoiceMunshi</span><span>Private by default · Made for everyday work</span></footer>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon, tone, foot }: { label: string; value: string; icon: string; tone: string; foot: string }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-foot">{foot}</span></article>;
}

function EntryList({ entries }: { entries: { id: string; label: string; detail: string; amount: number; at: string; symbol: string }[] }) {
  return <div className="entry-list">{entries.map((entry) => <div className="entry-row" key={entry.id}><span className={`entry-symbol ${entry.symbol === '−' ? 'negative' : ''}`}>{entry.symbol}</span><span className="entry-description"><strong>{entry.label}</strong><small>{entry.detail} · {new Date(entry.at).toLocaleDateString()}</small></span><strong className={`entry-amount ${entry.symbol === '−' ? 'negative-text' : ''}`}>{entry.symbol === '−' ? '−' : '+'}₹{inr(entry.amount)}</strong></div>)}</div>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><span>📒</span><strong>Nothing here just yet</strong><p>{text}</p></div>;
}

function ThemeToggle({ theme, onToggle, label }: { theme: Theme; onToggle: () => void; label: string }) {
  return (
    <button className="theme-toggle" type="button" onClick={onToggle} aria-label={label} title={label}>
      <span className="theme-toggle-icon" aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
      <span className="theme-toggle-text">{label}</span>
    </button>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('VoiceMunshi root element is missing.');

const root = import.meta.hot?.data.root ?? createRoot(rootElement);
root.render(<App />);

if (import.meta.hot) import.meta.hot.dispose((data) => { data.root = root; });
