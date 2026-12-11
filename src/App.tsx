import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Upload,
  Download,
  Bookmark,
  Volume2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Search,
  SlidersHorizontal,
  X,
  Eye,
  EyeOff,
  Shuffle,
  AlertCircle,
  Check,
  RotateCcw,
  ArrowRight,
  FolderOpen,
  Trash2,
  Zap,
  Clock,
  Trophy,
  Smartphone,
  Settings,
  Maximize2,
  Pencil,
  Play,
  Pause,
  Flag,
  Plus,
  Palette,
  Type,
  LayoutGrid,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';

// ============================================================================
// 1. TYPES, THEMES & CONSTANTS
// ============================================================================

export interface VocabCard {
  id: number;
  category: string;
  word: string;
  meaning: string;
  trick: string;
  extra: string;
}

type ThemeId = 'midnight' | 'light' | 'blue' | 'parchment' | 'forest' | 'nordic';
type FontFamilyId = 'sans' | 'serif' | 'mono' | 'rounded';
type OrientationMode = 'NORMAL' | 'REVERSE' | 'MIXED';
type StatusFilter = 'ALL' | 'UNLEARNED' | 'MASTERED' | 'WEAK' | 'SAVED' | 'HAS_TRICK';
type QuizSource = 'SAVED' | 'WEAK' | 'CURRENT' | 'UNLEARNED';
type QuizPaletteFilter = 'ALL' | 'WRONG' | 'SAVED';

type CustomizableKey =
  | 'studyTimer'
  | 'zenButton'
  | 'cloudSync'
  | 'categoryPill'
  | 'cardId'
  | 'audioIcon'
  | 'editIcon'
  | 'blurIcon'
  | 'trickBox'
  | 'extraBox'
  | 'prevBtn'
  | 'saveBtn'
  | 'weakBtn'
  | 'masteredBtn'
  | 'nextBtn';

interface CustomizableMeta {
  key: CustomizableKey;
  label: string;
  group: 'Top Bar' | 'Flashcard' | 'Bottom Controls';
}

const CUSTOMIZABLE_ELEMENTS: CustomizableMeta[] = [
  { key: 'studyTimer', label: '⏱️ Study Timer', group: 'Top Bar' },
  { key: 'zenButton', label: '⛶ Zen Button', group: 'Top Bar' },
  { key: 'cloudSync', label: '☁️ Cloud Sync Badge', group: 'Top Bar' },
  { key: 'categoryPill', label: '🏷️ Category Pill', group: 'Flashcard' },
  { key: 'cardId', label: '#️⃣ Card ID', group: 'Flashcard' },
  { key: 'audioIcon', label: '🔊 Audio Icon', group: 'Flashcard' },
  { key: 'editIcon', label: '✏️ Quick Edit Icon', group: 'Flashcard' },
  { key: 'blurIcon', label: '👁️ Recall Blur Icon', group: 'Flashcard' },
  { key: 'trickBox', label: '💡 Trick Box', group: 'Flashcard' },
  { key: 'extraBox', label: '📌 Extra Box', group: 'Flashcard' },
  { key: 'prevBtn', label: '← Prev Button', group: 'Bottom Controls' },
  { key: 'saveBtn', label: '🔖 Save Button', group: 'Bottom Controls' },
  { key: 'weakBtn', label: '🔴 Weak Button', group: 'Bottom Controls' },
  { key: 'masteredBtn', label: '🟢 Mastered Button', group: 'Bottom Controls' },
  { key: 'nextBtn', label: 'Next → Button', group: 'Bottom Controls' },
];

interface AppPrefs {
  theme: ThemeId;
  fontFamily: FontFamilyId;
  fontSizePx: number; // 14 to 28
  autoSpeak: boolean;
  speakRate: 0.9 | 1;
  hideEmojis: boolean;
  orientation: OrientationMode;
  blurRecall: boolean;
  activeFolder: string; // 'ALL' | 'SAVED' | 'WEAK' | category name
  activeSet: number; // 0 = All, 1..N = 50-card micro-set
  statusFilter: StatusFilter;
  hiddenElements: CustomizableKey[];
  lastCardIndex: number;
  lastCardId: number | null;
}

interface QuizQuestion {
  card: VocabCard;
  promptEnglish: string;
  options: string[];
  correctIndex: number;
}

interface QuizSession {
  questions: QuizQuestion[];
  currentIndex: number;
  answers: (number | null)[];
  timerMinutes: number; // 0 = No Timer
  secondsLeft: number;
  elapsedSeconds: number;
  finished: boolean;
}

interface ThemeTokens {
  id: ThemeId;
  label: string;
  swatch: string;
  metaColor: string;
  isDark: boolean;
  canvas: string;
  topBar: string;
  card: string;
  muted: string;
  subtleBg: string;
  border: string;
  input: string;
  trickBox: string;
  trickText: string;
  extraBox: string;
  drawer: string;
}

const THEMES: Record<ThemeId, ThemeTokens> = {
  midnight: {
    id: 'midnight',
    label: '🌙 Midnight Dark',
    swatch: '#000000',
    metaColor: '#000000',
    isDark: true,
    canvas: 'bg-[#000000] text-slate-100',
    topBar: 'bg-[#000000] border-white/[0.08]',
    card: 'bg-[#0E1117] border border-white/[0.09]',
    muted: 'text-slate-400',
    subtleBg: 'bg-white/[0.07] hover:bg-white/[0.12]',
    border: 'border-white/[0.09]',
    input: 'bg-black border-white/15 text-slate-100',
    trickBox: 'bg-amber-500/10 border-amber-500/30',
    trickText: 'text-amber-100',
    extraBox: 'bg-white/[0.03] border-white/[0.08]',
    drawer: 'bg-[#0E1117] border border-white/15 text-slate-100',
  },
  light: {
    id: 'light',
    label: '☀️ Crisp Light',
    swatch: '#FAF9F6',
    metaColor: '#FAF9F6',
    isDark: false,
    canvas: 'bg-[#FAF9F6] text-[#111827]',
    topBar: 'bg-[#FAF9F6] border-slate-200',
    card: 'bg-[#FFFFFF] border border-slate-200/90 shadow-sm',
    muted: 'text-slate-500',
    subtleBg: 'bg-slate-200/75 hover:bg-slate-200',
    border: 'border-slate-200',
    input: 'bg-slate-50 border-slate-300 text-slate-900',
    trickBox: 'bg-amber-50 border-amber-300/80',
    trickText: 'text-amber-950',
    extraBox: 'bg-slate-50 border-slate-200',
    drawer: 'bg-white border border-slate-200 text-slate-900',
  },
  blue: {
    id: 'blue',
    label: '🔵 Classic Blue',
    swatch: '#0B1D36',
    metaColor: '#071426',
    isDark: true,
    canvas: 'bg-[#071426] text-sky-50',
    topBar: 'bg-[#071426] border-sky-400/15',
    card: 'bg-[#0F2340] border border-sky-400/20 shadow-lg shadow-black/30',
    muted: 'text-sky-300/70',
    subtleBg: 'bg-sky-400/10 hover:bg-sky-400/20',
    border: 'border-sky-400/15',
    input: 'bg-[#08172C] border-sky-400/25 text-sky-50',
    trickBox: 'bg-amber-500/15 border-amber-400/35',
    trickText: 'text-amber-100',
    extraBox: 'bg-sky-950/60 border-sky-400/20',
    drawer: 'bg-[#0F2340] border border-sky-400/25 text-sky-50',
  },
  parchment: {
    id: 'parchment',
    label: '📜 Eye-Comfort Parchment',
    swatch: '#F4ECD8',
    metaColor: '#F4ECD8',
    isDark: false,
    canvas: 'bg-[#F4ECD8] text-[#352A22]',
    topBar: 'bg-[#EFE4CB] border-[#D9C8A9]',
    card: 'bg-[#FBF6EA] border border-[#DECBA8] shadow-sm',
    muted: 'text-[#7C6854]',
    subtleBg: 'bg-[#E7D8BA] hover:bg-[#DFCCA6]',
    border: 'border-[#D9C8A9]',
    input: 'bg-[#F4ECD8] border-[#CDB892] text-[#352A22]',
    trickBox: 'bg-[#F7E5B7]/80 border-[#D9A74A]/60',
    trickText: 'text-[#4A3211]',
    extraBox: 'bg-[#F2E7CE] border-[#DECBA8]',
    drawer: 'bg-[#FBF6EA] border border-[#D9C8A9] text-[#352A22]',
  },
  forest: {
    id: 'forest',
    label: '🌿 Forest Mint',
    swatch: '#0D261E',
    metaColor: '#071712',
    isDark: true,
    canvas: 'bg-[#071712] text-emerald-50',
    topBar: 'bg-[#071712] border-emerald-400/15',
    card: 'bg-[#0F261F] border border-emerald-400/20 shadow-lg shadow-black/30',
    muted: 'text-emerald-300/70',
    subtleBg: 'bg-emerald-400/10 hover:bg-emerald-400/20',
    border: 'border-emerald-400/15',
    input: 'bg-[#081A14] border-emerald-400/25 text-emerald-50',
    trickBox: 'bg-amber-500/12 border-amber-400/35',
    trickText: 'text-amber-100',
    extraBox: 'bg-emerald-950/60 border-emerald-400/20',
    drawer: 'bg-[#0F261F] border border-emerald-400/25 text-emerald-50',
  },
  nordic: {
    id: 'nordic',
    label: '❄️ Nordic Slate',
    swatch: '#232B3B',
    metaColor: '#19202C',
    isDark: true,
    canvas: 'bg-[#19202C] text-[#ECEFF4]',
    topBar: 'bg-[#19202C] border-[#434C5E]/60',
    card: 'bg-[#242D3D] border border-[#4C566A]/60 shadow-lg shadow-black/25',
    muted: 'text-[#9AA8BE]',
    subtleBg: 'bg-[#3B4252]/70 hover:bg-[#434C5E]',
    border: 'border-[#434C5E]/60',
    input: 'bg-[#1D2432] border-[#4C566A] text-[#ECEFF4]',
    trickBox: 'bg-amber-400/12 border-amber-400/35',
    trickText: 'text-amber-100',
    extraBox: 'bg-[#1E2635] border-[#434C5E]/70',
    drawer: 'bg-[#242D3D] border border-[#4C566A] text-[#ECEFF4]',
  },
};

const FONT_FAMILIES: Record<FontFamilyId, { label: string; stack: string }> = {
  sans: {
    label: 'Modern Sans (Inter)',
    stack:
      "'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, 'Noto Sans Devanagari', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif",
  },
  serif: {
    label: 'Clean Serif (Georgia)',
    stack:
      "Georgia, 'Cambria', 'Times New Roman', 'Noto Sans Devanagari', 'Apple Color Emoji', 'Segoe UI Emoji', serif",
  },
  mono: {
    label: 'Monospace Code (JetBrains)',
    stack:
      "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, 'Noto Sans Devanagari', 'Apple Color Emoji', 'Segoe UI Emoji', monospace",
  },
  rounded: {
    label: 'Rounded Soft (Nunito)',
    stack:
      "'Nunito', 'Quicksand', ui-rounded, 'SF Pro Rounded', 'Noto Sans Devanagari', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif",
  },
};

const DEFAULT_CATEGORIES = [
  'SYNO',
  'OWS',
  'IDIOMS',
  'PHRASAL VERBS',
  'FIXED PREPOSITIONS',
];

const DEFAULT_PREFS: AppPrefs = {
  theme: 'midnight',
  fontFamily: 'sans',
  fontSizePx: 18,
  autoSpeak: true,
  speakRate: 0.9,
  hideEmojis: false,
  orientation: 'NORMAL',
  blurRecall: false,
  activeFolder: 'ALL',
  activeSet: 0,
  statusFilter: 'ALL',
  hiddenElements: [],
  lastCardIndex: 0,
  lastCardId: null,
};

const LS_CARDS_KEY = 'bb_offline_cards_v1';
const LS_SAVED_KEY = 'bb_offline_saved_v1';
const LS_LEARNED_KEY = 'bb_offline_learned_v1';
const LS_WEAK_KEY = 'bb_offline_weak_v1';
const LS_PREFS_KEY = 'bb_offline_prefs_v2';
const LS_SUPABASE_KEY_OVERRIDE = 'bb_supabase_key_override_v1';

// Supabase REST API Credentials (Zero external npm packages — native fetch)
const SUPABASE_URL = 'https://vjyaryoefjukqgnzameb.supabase.co';
const SUPABASE_KEY = 'PASTE_YOUR_PUBLISHABLE_KEY_HERE';
const SUPABASE_TABLE = 'user_progress';
const SUPABASE_ROW_ID = 'jay_blackbook';

type CloudSyncStatus = 'idle' | 'restoring' | 'pending' | 'syncing' | 'synced' | 'error';

interface CloudProgressPayload {
  savedIds?: number[];
  weakIds?: number[];
  masteredIds?: number[];
  learnedIds?: number[];
  prefs?: Partial<AppPrefs>;
}

interface SupabaseProgressRow {
  id: string;
  vocab_data?: VocabCard[] | null;
  progress_data?: CloudProgressPayload | null;
  updated_at?: string;
}

const CATEGORY_STYLES: Record<string, string> = {
  SYNO: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  OWS: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  IDIOMS: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  'PHRASAL VERBS': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  'FIXED PREPOSITIONS': 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

function getCategoryBadge(cat: string): string {
  return (
    CATEGORY_STYLES[cat.trim().toUpperCase()] ||
    'bg-slate-500/15 text-slate-400 border-slate-500/30'
  );
}

// ============================================================================
// 2. BULLETPROOF DUAL STORAGE (localStorage + NATIVE IndexedDB FALLBACK)
// ============================================================================

const IDB_NAME = 'BlackBookOfflineDB';
const IDB_STORE = 'kv';

function openIDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: unknown): Promise<boolean> {
  const db = await openIDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbClearAll(): Promise<void> {
  const db = await openIDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function loadJsonLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveDual(key: string, value: unknown): boolean {
  let lsOk = false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    lsOk = true;
  } catch {
    lsOk = false;
  }
  void idbSet(key, value);
  return lsOk;
}

function triggerHaptic(ms = 15) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ============================================================================
// 2B. SUPABASE REST API HELPERS (AUTO-RESTORE & UPSERT SYNC)
// ============================================================================

function getActiveSupabaseKey(): string {
  if (SUPABASE_KEY && SUPABASE_KEY !== 'PASTE_YOUR_PUBLISHABLE_KEY_HERE') {
    return SUPABASE_KEY.trim();
  }
  try {
    const override = localStorage.getItem(LS_SUPABASE_KEY_OVERRIDE);
    if (override && override.trim()) return override.trim();
  } catch {
    // Ignore storage read errors
  }
  return SUPABASE_KEY;
}

function isSupabaseKeyPlaceholder(key: string): boolean {
  return !key || key === 'PASTE_YOUR_PUBLISHABLE_KEY_HERE';
}

async function fetchSupabaseRow(apiKey: string): Promise<SupabaseProgressRow | null> {
  const url = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(
    SUPABASE_ROW_ID
  )}&select=*`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}${errText ? `: ${errText.slice(0, 100)}` : ''}`);
  }
  const rows = (await res.json()) as SupabaseProgressRow[];
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows[0];
}

async function upsertSupabaseRow(
  apiKey: string,
  vocabData: VocabCard[],
  progressData: {
    savedIds: number[];
    weakIds: number[];
    masteredIds: number[];
    prefs: AppPrefs;
  }
): Promise<void> {
  const url = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: apiKey,
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      id: SUPABASE_ROW_ID,
      vocab_data: vocabData,
      progress_data: progressData,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}${errText ? `: ${errText.slice(0, 100)}` : ''}`);
  }
}

// ============================================================================
// 3. TEXT HELPERS: SAFE EMOJI TOGGLE, ENGLISH-ONLY QUIZ FILTER, TTS, BUBBLES
// ============================================================================

/**
 * Safely hides emojis strictly at render-time without ever mutating vocab.json.
 */
function renderSafeText(text: string, hideEmojis: boolean): string {
  if (!hideEmojis || !text) return text;
  try {
    return text
      .replace(/\p{Extended_Pictographic}/gu, '')
      .replace(/[\uFE0E\uFE0F\u200D]/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +\n/g, '\n');
  } catch {
    return text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
  }
}

/**
 * Strips parenthetical Hindi/Devanagari meanings (...) and any Devanagari characters
 * so Quiz questions & 4 MCQ options remain 100% crisp English.
 */
function stripHindiForQuiz(text: string): string {
  if (!text) return '';
  let cleaned = text
    // Remove parenthetical / bracketed blocks containing Devanagari script
    .replace(/\([^)]*[\u0900-\u097F][^)]*\)/g, '')
    .replace(/\[[^\]]*[\u0900-\u097F][^\]]*\]/g, '')
    // Remove any remaining Devanagari words/punctuation (including danda । ॥)
    .replace(/[\u0900-\u097F\u0964\u0965]+/g, '')
    // Remove emojis for clean exam-style options
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    // Clean up empty brackets & dangling separators
    .replace(/\(\s*[-/,;:|]*\s*\)/g, '')
    .replace(/\s*[/|]\s*$/g, '')
    .replace(/^\s*[/|]\s*/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\n{2,}/g, '\n')
    .trim();

  // Fallback so an option is never empty if an entry was purely Hindi
  return cleaned || text.trim();
}

function speakText(text: string, rate = 0.9) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    // Speak clean English portion without emojis or Devanagari clutter
    const clean = stripHindiForQuiz(text).trim() || text.trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'en-US';
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore TTS errors on unsupported devices
  }
}

interface ParsedExtraLine {
  prefix: string | null;
  bubbles: string[];
  rawText: string;
}

const PREFIX_REGEX =
  /^\s*(Syno(?:nyms?)?|Anto(?:nyms?)?|Related|Also|Similar|Opposite|See also|Cf\.?|Compare|Note)\s*:\s*(.*)$/i;

function parseExtraLines(extra: string): ParsedExtraLine[] {
  return extra.split('\n').map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return { prefix: null, bubbles: [], rawText: '' };

    const m = line.match(PREFIX_REGEX);
    if (m) {
      const prefix = m[1];
      const rest = m[2].trim();
      if (!rest) return { prefix, bubbles: [], rawText: line };
      const terms = rest
        .split(/[,;/]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
      return terms.length > 0
        ? { prefix, bubbles: terms, rawText: line }
        : { prefix: null, bubbles: [], rawText: line };
    }

    if (/[,;/]/.test(trimmed)) {
      const parts = trimmed
        .split(/[,;/]+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0 && t.length <= 42);
      if (parts.length >= 2) {
        return { prefix: null, bubbles: parts, rawText: line };
      }
    }

    return { prefix: null, bubbles: [], rawText: line };
  });
}

// ============================================================================
// 4. MAIN APPLICATION
// ============================================================================

export default function App() {
  // --- Instant localStorage Hydration (<20ms) ---
  const [cards, setCards] = useState<VocabCard[]>(() => {
    const saved = loadJsonLS<VocabCard[]>(LS_CARDS_KEY, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [savedIds, setSavedIds] = useState<Set<number>>(() => {
    const arr = loadJsonLS<number[]>(LS_SAVED_KEY, []);
    return new Set(Array.isArray(arr) ? arr : []);
  });

  const [learnedIds, setLearnedIds] = useState<Set<number>>(() => {
    const arr = loadJsonLS<number[]>(LS_LEARNED_KEY, []);
    return new Set(Array.isArray(arr) ? arr : []);
  });

  const [weakIds, setWeakIds] = useState<Set<number>>(() => {
    const arr = loadJsonLS<number[]>(LS_WEAK_KEY, []);
    return new Set(Array.isArray(arr) ? arr : []);
  });

  const [prefs, setPrefs] = useState<AppPrefs>(() => {
    const saved = loadJsonLS<Partial<AppPrefs>>(LS_PREFS_KEY, {});
    const merged: AppPrefs = {
      ...DEFAULT_PREFS,
      ...saved,
      hiddenElements: Array.isArray(saved.hiddenElements) ? saved.hiddenElements : [],
    };
    if (!THEMES[merged.theme]) merged.theme = 'midnight';
    if (!FONT_FAMILIES[merged.fontFamily]) merged.fontFamily = 'sans';
    if (
      typeof merged.fontSizePx !== 'number' ||
      merged.fontSizePx < 14 ||
      merged.fontSizePx > 28
    ) {
      merged.fontSizePx = 18;
    }
    return merged;
  });

  // --- Live Study Session Timer (Auto-pauses on visibilitychange) ---
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [showTimerMenu, setShowTimerMenu] = useState(false);

  // --- True Full-Screen Zen Mode ---
  const [isZenMode, setIsZenMode] = useState(false);

  // --- Long-Press Screen Customizer Floating Action Chip ---
  const [hideChip, setHideChip] = useState<{
    key: CustomizableKey;
    label: string;
    x: number;
    y: number;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef(false);

  // --- UI Popovers / Drawers / Modals ---
  const [showFolderMenu, setShowFolderMenu] = useState(false);
  const [showImportMenu, setShowImportMenu] = useState(false);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [showJumpModal, setShowJumpModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showResetProgressConfirm, setShowResetProgressConfirm] = useState(false);
  const [jumpInput, setJumpInput] = useState('');
  const [editingCard, setEditingCard] = useState<VocabCard | null>(null);
  const [conceptPreview, setConceptPreview] = useState<{
    term: string;
    exactCard: VocabCard | null;
    relatedCards: VocabCard[];
  } | null>(null);
  const [toast, setToast] = useState<{ msg: string; type?: 'info' | 'success' | 'error' } | null>(
    null
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- PWA Install Prompt ---
  const [installPromptEvent, setInstallPromptEvent] = useState<any>(null);

  // --- Supabase Cloud Sync State & Latest Refs ---
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [supabaseKeyInput, setSupabaseKeyInput] = useState<string>(() => {
    const active = getActiveSupabaseKey();
    return isSupabaseKeyPlaceholder(active) ? '' : active;
  });
  const cloudSyncTimerRef = useRef<number | null>(null);
  const latestCardsRef = useRef<VocabCard[]>(cards);
  const latestSavedRef = useRef<Set<number>>(savedIds);
  const latestWeakRef = useRef<Set<number>>(weakIds);
  const latestLearnedRef = useRef<Set<number>>(learnedIds);
  const latestPrefsRef = useRef<AppPrefs>(prefs);

  latestCardsRef.current = cards;
  latestSavedRef.current = savedIds;
  latestWeakRef.current = weakIds;
  latestLearnedRef.current = learnedIds;
  latestPrefsRef.current = prefs;

  // --- Customizable English-Only Quiz State ---
  const [quizSource, setQuizSource] = useState<QuizSource>('CURRENT');
  const [quizCount, setQuizCount] = useState<number>(10);
  const [quizTimerMins, setQuizTimerMins] = useState<number>(0);
  const [quizSession, setQuizSession] = useState<QuizSession | null>(null);
  const [quizPaletteFilter, setQuizPaletteFilter] = useState<QuizPaletteFilter>('ALL');

  // --- Power Filter / Range / Search / Shuffle State ---
  const [rawSearch, setRawSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [idRangeFrom, setIdRangeFrom] = useState('');
  const [idRangeTo, setIdRangeTo] = useState('');
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);

  // --- Active Flashcard State (Auto-Resume from lastCardIndex) ---
  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    const p = loadJsonLS<Partial<AppPrefs>>(LS_PREFS_KEY, {});
    return typeof p.lastCardIndex === 'number' && p.lastCardIndex >= 0 ? p.lastCardIndex : 0;
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const [blurRevealed, setBlurRevealed] = useState(false);
  const prevFlippedRef = useRef(false);

  // --- 60FPS Finger-Tracking Touch Swipe State ---
  const touchStartRef = useRef<{ x: number; y: number; axis: 'none' | 'h' | 'v' } | null>(null);
  const justSwipedRef = useRef(false);
  const [dragX, setDragX] = useState(0);
  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const [slideOutDir, setSlideOutDir] = useState<'left' | 'right' | null>(null);

  const theme = THEMES[prefs.theme] || THEMES.midnight;
  const isDark = theme.isDark;

  const isVisible = useCallback(
    (key: CustomizableKey) => !prefs.hiddenElements.includes(key),
    [prefs.hiddenElements]
  );

  // --- Hydrate from IndexedDB Fallback if localStorage was empty ---
  useEffect(() => {
    let active = true;
    (async () => {
      if (cards.length === 0) {
        const idbCards = await idbGet<VocabCard[]>(LS_CARDS_KEY);
        if (active && latestCardsRef.current.length === 0 && Array.isArray(idbCards) && idbCards.length > 0) {
          setCards(idbCards);
          latestCardsRef.current = idbCards;
          const idbSaved = await idbGet<number[]>(LS_SAVED_KEY);
          if (Array.isArray(idbSaved)) setSavedIds(new Set(idbSaved));
          const idbLearned = await idbGet<number[]>(LS_LEARNED_KEY);
          if (Array.isArray(idbLearned)) setLearnedIds(new Set(idbLearned));
          const idbWeak = await idbGet<number[]>(LS_WEAK_KEY);
          if (Array.isArray(idbWeak)) setWeakIds(new Set(idbWeak));
          const idbPrefs = await idbGet<Partial<AppPrefs>>(LS_PREFS_KEY);
          if (idbPrefs) {
            setPrefs((prev) => ({
              ...prev,
              ...idbPrefs,
              hiddenElements: Array.isArray(idbPrefs.hiddenElements)
                ? idbPrefs.hiddenElements
                : prev.hiddenElements,
            }));
            if (typeof idbPrefs.lastCardIndex === 'number') {
              setCurrentIdx(idbPrefs.lastCardIndex);
            }
          }
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // --- Live Session Study Timer + visibilitychange Auto-Pause ---
  useEffect(() => {
    if (cards.length === 0 || timerPaused) return;
    const tick = () => {
      if (!document.hidden) {
        setSessionSeconds((s) => s + 1);
      }
    };
    const id = window.setInterval(tick, 1000);
    const onVis = () => {
      // Automatically pauses ticking while hidden; no lost seconds
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [cards.length, timerPaused]);

  // --- Sync Fullscreen Exit with Zen Mode ---
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isZenMode) {
        // Keep Zen Mode controllable cleanly if user pressed system Esc
        setIsZenMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [isZenMode]);

  const enterZenMode = useCallback(() => {
    triggerHaptic(15);
    setIsZenMode(true);
    setShowFolderMenu(false);
    setShowImportMenu(false);
    setShowTimerMenu(false);
    try {
      const el = document.documentElement as any;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // 100dvh fallback remains active seamlessly
    }
  }, []);

  const exitZenMode = useCallback(() => {
    triggerHaptic(15);
    setIsZenMode(false);
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  // --- Full PWA Install Support (Manifest, Inline SVG Icon, Meta Tags, SW) ---
  useEffect(() => {
    const setMeta = (name: string, content: string) => {
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.name = name;
        document.head.appendChild(el);
      }
      el.content = content;
    };

    const setLink = (rel: string, href: string, type?: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        document.head.appendChild(el);
      }
      el.href = href;
      if (type) el.type = type;
    };

    setMeta('theme-color', theme.metaColor);
    setMeta('apple-mobile-web-app-capable', 'yes');
    setMeta('mobile-web-app-capable', 'yes');
    setMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
    setMeta('apple-mobile-web-app-title', 'BlackBook');

    const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#000000"/><rect x="36" y="36" width="440" height="440" rx="88" fill="#0E1117" stroke="#F59E0B" stroke-width="14"/><rect x="112" y="136" width="288" height="240" rx="32" fill="#161B22" stroke="#10B981" stroke-width="10"/><text x="256" y="294" text-anchor="middle" font-family="system-ui,sans-serif" font-size="148" font-weight="900" fill="#F59E0B">BB</text></svg>`;
    const iconDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(iconSvg)}`;

    setLink('icon', iconDataUrl, 'image/svg+xml');
    setLink('apple-touch-icon', iconDataUrl);

    const manifestObj = {
      name: 'BlackBook Flashcards',
      short_name: 'BlackBook',
      description: '100% Offline SSC/CGL Pro Flashcard Mastery Studio',
      start_url: '.',
      display: 'standalone',
      background_color: theme.metaColor,
      theme_color: theme.metaColor,
      icons: [
        {
          src: iconDataUrl,
          sizes: '512x512',
          type: 'image/svg+xml',
          purpose: 'any maskable',
        },
      ],
    };
    const manifestUrl = `data:application/manifest+json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(manifestObj)
    )}`;
    setLink('manifest', manifestUrl);

    if ('serviceWorker' in navigator) {
      try {
        const swCode = `
          self.addEventListener('install', () => self.skipWaiting());
          self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
          self.addEventListener('fetch', (e) => {
            if (e.request.method !== 'GET') return;
            e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
          });
        `;
        const swBlob = new Blob([swCode], { type: 'application/javascript' });
        const swUrl = URL.createObjectURL(swBlob);
        navigator.serviceWorker.register(swUrl).catch(() => {});
      } catch {
        // Safe in sandboxed previews
      }
    }
  }, [theme.metaColor]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // --- Persist Preferences Permanently ---
  useEffect(() => {
    saveDual(LS_PREFS_KEY, prefs);
  }, [prefs]);

  // --- Debounced Search (100ms) ---
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(rawSearch.trim().toLowerCase());
      if (rawSearch.trim() !== '') setCurrentIdx(0);
    }, 100);
    return () => clearTimeout(t);
  }, [rawSearch]);

  const showToast = useCallback((msg: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3000);
  }, []);

  // ============================================================================
  // 4B. AUTOMATIC CLOUD BACKUP & AUTO-RESTORE (SUPABASE REST API)
  // ============================================================================

  const restoreFromCloud = useCallback(
    async (isManual = false) => {
      const apiKey = getActiveSupabaseKey();
      if (isSupabaseKeyPlaceholder(apiKey)) {
        if (isManual) {
          showToast('Add your Supabase Publishable Key in code or ⚙️ Settings first.', 'error');
        }
        return;
      }

      setCloudStatus('restoring');
      setCloudError(null);
      try {
        const row = await fetchSupabaseRow(apiKey);
        if (!row) {
          setCloudStatus('idle');
          if (isManual) {
            showToast(`No cloud backup found yet for "${SUPABASE_ROW_ID}".`, 'info');
          }
          return;
        }

        let restoredCardsCount = 0;
        if (Array.isArray(row.vocab_data) && row.vocab_data.length > 0) {
          const cleanCards: VocabCard[] = row.vocab_data
            .filter((c) => c && typeof c === 'object' && Number.isFinite(Number(c.id)))
            .map((c) => ({
              id: Number(c.id),
              category: String(c.category ?? 'SYNO').trim() || 'SYNO',
              word: String(c.word ?? ''),
              meaning: String(c.meaning ?? ''),
              trick: c.trick == null ? '' : String(c.trick),
              extra: c.extra == null ? '' : String(c.extra),
            }));

          if (cleanCards.length > 0) {
            restoredCardsCount = cleanCards.length;
            saveDual(LS_CARDS_KEY, cleanCards);
            latestCardsRef.current = cleanCards;
            setCards(cleanCards);
          }
        }

        const pd = row.progress_data;
        if (pd && typeof pd === 'object') {
          if (Array.isArray(pd.savedIds)) {
            const nextSaved = new Set<number>(pd.savedIds.map(Number).filter(Number.isFinite));
            saveDual(LS_SAVED_KEY, Array.from(nextSaved));
            latestSavedRef.current = nextSaved;
            setSavedIds(nextSaved);
          }
          if (Array.isArray(pd.weakIds)) {
            const nextWeak = new Set<number>(pd.weakIds.map(Number).filter(Number.isFinite));
            saveDual(LS_WEAK_KEY, Array.from(nextWeak));
            latestWeakRef.current = nextWeak;
            setWeakIds(nextWeak);
          }
          const masteredArr = Array.isArray(pd.masteredIds)
            ? pd.masteredIds
            : Array.isArray(pd.learnedIds)
            ? pd.learnedIds
            : null;
          if (masteredArr) {
            const nextLearned = new Set<number>(masteredArr.map(Number).filter(Number.isFinite));
            saveDual(LS_LEARNED_KEY, Array.from(nextLearned));
            latestLearnedRef.current = nextLearned;
            setLearnedIds(nextLearned);
          }
          if (pd.prefs && typeof pd.prefs === 'object') {
            const merged: AppPrefs = {
              ...DEFAULT_PREFS,
              ...pd.prefs,
              hiddenElements: Array.isArray(pd.prefs.hiddenElements)
                ? pd.prefs.hiddenElements
                : DEFAULT_PREFS.hiddenElements,
            };
            if (!THEMES[merged.theme]) merged.theme = 'midnight';
            if (!FONT_FAMILIES[merged.fontFamily]) merged.fontFamily = 'sans';
            if (
              typeof merged.fontSizePx !== 'number' ||
              merged.fontSizePx < 14 ||
              merged.fontSizePx > 28
            ) {
              merged.fontSizePx = 18;
            }
            saveDual(LS_PREFS_KEY, merged);
            latestPrefsRef.current = merged;
            setPrefs(merged);
            if (typeof merged.lastCardIndex === 'number' && merged.lastCardIndex >= 0) {
              setCurrentIdx(merged.lastCardIndex);
            }
          }
        }

        setCloudStatus('synced');
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
        if (restoredCardsCount > 0 || isManual) {
          showToast(
            restoredCardsCount > 0
              ? `☁️ Auto-restored ${restoredCardsCount.toLocaleString()} cards & progress from Cloud`
              : '☁️ Restored progress from Cloud',
            'success'
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Cloud restore failed';
        setCloudStatus('error');
        setCloudError(msg);
        if (isManual) showToast(`Cloud restore failed: ${msg}`, 'error');
      }
    },
    [showToast]
  );

  const syncToCloud = useCallback(
    async (isManual = false) => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }

      const apiKey = getActiveSupabaseKey();
      if (isSupabaseKeyPlaceholder(apiKey)) {
        if (isManual) {
          showToast('Add your Supabase Publishable Key in code or ⚙️ Settings first.', 'error');
        }
        return;
      }

      const currentCards = latestCardsRef.current;
      if (currentCards.length === 0) {
        if (isManual) showToast('Import vocab.json first before syncing to Cloud.', 'info');
        return;
      }

      setCloudStatus('syncing');
      setCloudError(null);
      try {
        await upsertSupabaseRow(apiKey, currentCards, {
          savedIds: Array.from(latestSavedRef.current),
          weakIds: Array.from(latestWeakRef.current),
          masteredIds: Array.from(latestLearnedRef.current),
          prefs: latestPrefsRef.current,
        });
        setCloudStatus('synced');
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
        if (isManual) {
          triggerHaptic(15);
          showToast(
            `☁️ Cloud Synced (${currentCards.length.toLocaleString()} cards + progress)`,
            'success'
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Cloud sync failed';
        setCloudStatus('error');
        setCloudError(msg);
        if (isManual) showToast(`Cloud sync failed: ${msg}`, 'error');
      }
    },
    [showToast]
  );

  const scheduleCloudSync = useCallback(() => {
    const apiKey = getActiveSupabaseKey();
    if (isSupabaseKeyPlaceholder(apiKey) || latestCardsRef.current.length === 0) return;
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    setCloudStatus('pending');
    cloudSyncTimerRef.current = window.setTimeout(() => {
      cloudSyncTimerRef.current = null;
      void syncToCloud(false);
    }, 2000);
  }, [syncToCloud]);

  // Auto-Restore from Supabase on every App Load (works even after Clear All Data or on a new phone)
  useEffect(() => {
    void restoreFromCloud(false);
    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, [restoreFromCloud]);

  const updatePrefs = useCallback(
    (patch: Partial<AppPrefs>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...patch };
        latestPrefsRef.current = next;
        return next;
      });
      scheduleCloudSync();
    },
    [scheduleCloudSync]
  );

  // ============================================================================
  // 5. LONG-PRESS (500ms) MAIN-SCREEN ELEMENT CUSTOMIZER
  // ============================================================================

  const cancelLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  }, []);

  const makeLongPressProps = useCallback(
    (key: CustomizableKey, label: string) => ({
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        cancelLongPress();
        longPressFiredRef.current = false;
        const cx = e.clientX;
        const cy = e.clientY;
        longPressStartRef.current = { x: cx, y: cy };
        longPressTimerRef.current = window.setTimeout(() => {
          longPressFiredRef.current = true;
          triggerHaptic(25);
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const x = Math.max(120, Math.min(vw - 120, cx));
          const y = Math.max(64, Math.min(vh - 90, cy - 36));
          setHideChip({ key, label, x, y });
        }, 500);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const st = longPressStartRef.current;
        if (!st) return;
        if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 8) {
          cancelLongPress();
        }
      },
      onPointerUp: () => cancelLongPress(),
      onPointerCancel: () => cancelLongPress(),
      onPointerLeave: () => cancelLongPress(),
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onClickCapture: (e: React.MouseEvent) => {
        if (longPressFiredRef.current) {
          e.preventDefault();
          e.stopPropagation();
          longPressFiredRef.current = false;
        }
      },
    }),
    [cancelLongPress]
  );

  const toggleElementVisibility = useCallback(
    (key: CustomizableKey) => {
      triggerHaptic(15);
      setPrefs((prev) => {
        const exists = prev.hiddenElements.includes(key);
        const nextHidden = exists
          ? prev.hiddenElements.filter((k) => k !== key)
          : [...prev.hiddenElements, key];
        const next = { ...prev, hiddenElements: nextHidden };
        latestPrefsRef.current = next;
        return next;
      });
      scheduleCloudSync();
    },
    [scheduleCloudSync]
  );

  // ============================================================================
  // 6. O(1) WORD INDEX FOR CLICKABLE 📑 CONCEPT BUBBLES
  // ============================================================================

  const wordIndex = useMemo(() => {
    const map = new Map<string, VocabCard>();
    for (let i = 0; i < cards.length; i++) {
      const key = cards[i].word.trim().toLowerCase();
      if (key && !map.has(key)) map.set(key, cards[i]);
    }
    return map;
  }, [cards]);

  // ============================================================================
  // 7. NON-DESTRUCTIVE vocab.json IMPORT, EXPORT, QUICK EDIT & RESET
  // ============================================================================

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) {
          showToast('Invalid vocab.json: expected a JSON array.', 'error');
          return;
        }

        const oldKeyToId = new Map<string, number>();
        for (const c of cards) {
          oldKeyToId.set(`${c.category.trim().toUpperCase()}::${c.word.trim().toLowerCase()}`, c.id);
        }

        const nextSaved = new Set<number>(savedIds);
        const nextLearned = new Set<number>(learnedIds);
        const nextWeak = new Set<number>(weakIds);
        const mergedMap = new Map<number, VocabCard>();
        for (const c of cards) mergedMap.set(c.id, c);

        let newCount = 0;
        let updatedCount = 0;

        for (let i = 0; i < parsed.length; i++) {
          const raw = parsed[i];
          if (!raw || typeof raw !== 'object') continue;
          const id = Number(raw.id);
          if (!Number.isFinite(id)) continue;

          const category = String(raw.category ?? 'SYNO').trim() || 'SYNO';
          const word = String(raw.word ?? '');
          const meaning = String(raw.meaning ?? '');
          const trick = raw.trick == null ? '' : String(raw.trick);
          const extra = raw.extra == null ? '' : String(raw.extra);

          const fallbackKey = `${category.toUpperCase()}::${word.trim().toLowerCase()}`;
          const prevIdByKey = oldKeyToId.get(fallbackKey);

          if (prevIdByKey !== undefined && prevIdByKey !== id) {
            if (nextSaved.has(prevIdByKey)) {
              nextSaved.delete(prevIdByKey);
              nextSaved.add(id);
            }
            if (nextLearned.has(prevIdByKey)) {
              nextLearned.delete(prevIdByKey);
              nextLearned.add(id);
            }
            if (nextWeak.has(prevIdByKey)) {
              nextWeak.delete(prevIdByKey);
              nextWeak.add(id);
            }
            mergedMap.delete(prevIdByKey);
          }

          if (mergedMap.has(id) || prevIdByKey !== undefined) updatedCount++;
          else newCount++;

          mergedMap.set(id, { id, category, word, meaning, trick, extra });
        }

        const finalCards = Array.from(mergedMap.values()).sort((a, b) => a.id - b.id);
        const savedOk = saveDual(LS_CARDS_KEY, finalCards);
        saveDual(LS_SAVED_KEY, Array.from(nextSaved));
        saveDual(LS_LEARNED_KEY, Array.from(nextLearned));
        saveDual(LS_WEAK_KEY, Array.from(nextWeak));

        latestCardsRef.current = finalCards;
        latestSavedRef.current = nextSaved;
        latestLearnedRef.current = nextLearned;
        latestWeakRef.current = nextWeak;

        setCards(finalCards);
        setSavedIds(nextSaved);
        setLearnedIds(nextLearned);
        setWeakIds(nextWeak);

        scheduleCloudSync();

        showToast(
          savedOk
            ? `Loaded ${finalCards.length.toLocaleString()} cards (${newCount} new, ${updatedCount} updated)`
            : `Loaded ${finalCards.length.toLocaleString()} cards (saved via IndexedDB fallback)`,
          'success'
        );
      } catch (err: any) {
        showToast(`Import failed: ${err?.message || 'Invalid JSON'}`, 'error');
      }
    },
    [cards, savedIds, learnedIds, weakIds, showToast, scheduleCloudSync]
  );

  const handleExportVocab = useCallback(() => {
    const clean = cards
      .slice()
      .sort((a, b) => a.id - b.id)
      .map((c) => ({
        id: c.id,
        category: c.category,
        word: c.word,
        meaning: c.meaning,
        trick: c.trick ?? '',
        extra: c.extra ?? '',
      }));
    const blob = new Blob([JSON.stringify(clean, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vocab.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${clean.length.toLocaleString()} cards to vocab.json`, 'success');
  }, [cards, showToast]);

  const handleSaveCardEdit = useCallback(
    (updated: VocabCard) => {
      const nextCards = cards.map((c) => (c.id === updated.id ? updated : c));
      saveDual(LS_CARDS_KEY, nextCards);
      latestCardsRef.current = nextCards;
      setCards(nextCards);
      setEditingCard(null);
      triggerHaptic(15);
      scheduleCloudSync();
      showToast(`Saved edits to Card #${updated.id}`, 'success');
    },
    [cards, showToast, scheduleCloudSync]
  );

  const handleResetProgressOnly = useCallback(() => {
    saveDual(LS_SAVED_KEY, []);
    saveDual(LS_LEARNED_KEY, []);
    saveDual(LS_WEAK_KEY, []);
    const emptySaved = new Set<number>();
    const emptyLearned = new Set<number>();
    const emptyWeak = new Set<number>();
    latestSavedRef.current = emptySaved;
    latestLearnedRef.current = emptyLearned;
    latestWeakRef.current = emptyWeak;
    setSavedIds(emptySaved);
    setLearnedIds(emptyLearned);
    setWeakIds(emptyWeak);
    setShowResetProgressConfirm(false);
    triggerHaptic(20);
    scheduleCloudSync();
    showToast('Progress reset (vocab.json cards preserved).', 'info');
  }, [showToast, scheduleCloudSync]);

  const handleClearAllData = useCallback(() => {
    // Cancel any pending cloud sync and keep cloud backup intact on local clear
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }
    latestCardsRef.current = [];
    latestSavedRef.current = new Set();
    latestLearnedRef.current = new Set();
    latestWeakRef.current = new Set();
    try {
      localStorage.removeItem(LS_CARDS_KEY);
      localStorage.removeItem(LS_SAVED_KEY);
      localStorage.removeItem(LS_LEARNED_KEY);
      localStorage.removeItem(LS_WEAK_KEY);
    } catch {}
    void idbClearAll();
    setCards([]);
    setSavedIds(new Set());
    setLearnedIds(new Set());
    setWeakIds(new Set());
    setCurrentIdx(0);
    setIsFlipped(false);
    setRawSearch('');
    setSearchQuery('');
    setIdRangeFrom('');
    setIdRangeTo('');
    setIsShuffled(false);
    setPrefs((prev) => ({
      ...prev,
      activeFolder: 'ALL',
      activeSet: 0,
      statusFilter: 'ALL',
      lastCardIndex: 0,
      lastCardId: null,
    }));
    setShowClearConfirm(false);
    showToast('Local browser data cleared (Cloud backup untouched).', 'info');
  }, [showToast]);

  // ============================================================================
  // 8. FOLDERS, POWER FILTERS, ID RANGE & 50-CARD MICRO-SETS (<5ms MEMOIZED)
  // ============================================================================

  const folderOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < cards.length; i++) {
      const cat = cards[i].category;
      counts[cat] = (counts[cat] || 0) + 1;
    }
    const extraCats = Object.keys(counts).filter((k) => !DEFAULT_CATEGORIES.includes(k));
    const orderedCats = [...DEFAULT_CATEGORIES, ...extraCats];
    return [
      { key: 'SAVED', label: '🔖 Saved Folder', count: savedIds.size },
      { key: 'WEAK', label: '🔴 Weak / Hard Words', count: weakIds.size },
      { key: 'ALL', label: 'ALL', count: cards.length },
      ...orderedCats.map((name) => ({ key: name, label: name, count: counts[name] || 0 })),
    ];
  }, [cards, savedIds, weakIds]);

  const activeFolderMeta =
    folderOptions.find((f) => f.key === prefs.activeFolder) || folderOptions[2] || folderOptions[0];

  const folderCards = useMemo(() => {
    if (prefs.activeFolder === 'SAVED') return cards.filter((c) => savedIds.has(c.id));
    if (prefs.activeFolder === 'WEAK') return cards.filter((c) => weakIds.has(c.id));
    if (prefs.activeFolder === 'ALL') return cards;
    return cards.filter((c) => c.category === prefs.activeFolder);
  }, [cards, prefs.activeFolder, savedIds, weakIds]);

  const microSets = useMemo(() => {
    const size = 50;
    const total = folderCards.length;
    const count = Math.ceil(total / size);
    const arr: { idx: number; label: string; mastered: number; total: number }[] = [];
    for (let i = 0; i < count; i++) {
      const start = i * size;
      const slice = folderCards.slice(start, start + size);
      let mastered = 0;
      for (let j = 0; j < slice.length; j++) {
        if (learnedIds.has(slice[j].id)) mastered++;
      }
      arr.push({
        idx: i + 1,
        label: `${start + 1}–${start + slice.length}`,
        mastered,
        total: slice.length,
      });
    }
    return arr;
  }, [folderCards, learnedIds]);

  useEffect(() => {
    if (prefs.activeSet > microSets.length) {
      updatePrefs({ activeSet: 0 });
    }
  }, [prefs.activeSet, microSets.length, updatePrefs]);

  const studioDeck = useMemo(() => {
    let list = folderCards;

    if (prefs.activeSet > 0) {
      const start = (prefs.activeSet - 1) * 50;
      list = list.slice(start, start + 50);
    }

    const fromNum = idRangeFrom.trim() !== '' ? Number(idRangeFrom.trim()) : null;
    const toNum = idRangeTo.trim() !== '' ? Number(idRangeTo.trim()) : null;
    if (fromNum !== null && Number.isFinite(fromNum)) {
      list = list.filter((c) => c.id >= fromNum);
    }
    if (toNum !== null && Number.isFinite(toNum)) {
      list = list.filter((c) => c.id <= toNum);
    }

    if (prefs.statusFilter !== 'ALL') {
      list = list.filter((c) => {
        if (prefs.statusFilter === 'UNLEARNED') return !learnedIds.has(c.id);
        if (prefs.statusFilter === 'MASTERED') return learnedIds.has(c.id);
        if (prefs.statusFilter === 'WEAK') return weakIds.has(c.id);
        if (prefs.statusFilter === 'SAVED') return savedIds.has(c.id);
        if (prefs.statusFilter === 'HAS_TRICK') return c.trick.trim() !== '';
        return true;
      });
    }

    if (searchQuery) {
      list = list.filter(
        (c) =>
          String(c.id).includes(searchQuery) ||
          c.word.toLowerCase().includes(searchQuery) ||
          c.meaning.toLowerCase().includes(searchQuery) ||
          c.trick.toLowerCase().includes(searchQuery) ||
          c.extra.toLowerCase().includes(searchQuery)
      );
    }

    if (!isShuffled) return list;

    const copy = list.slice();
    let s = shuffleSeed * 9301 + 49297;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }, [
    folderCards,
    prefs.activeSet,
    idRangeFrom,
    idRangeTo,
    prefs.statusFilter,
    learnedIds,
    weakIds,
    savedIds,
    searchQuery,
    isShuffled,
    shuffleSeed,
  ]);

  const hasActiveFilters =
    searchQuery !== '' ||
    prefs.activeSet !== 0 ||
    prefs.statusFilter !== 'ALL' ||
    idRangeFrom.trim() !== '' ||
    idRangeTo.trim() !== '' ||
    isShuffled;

  const safeIdx = studioDeck.length > 0 ? Math.min(currentIdx, studioDeck.length - 1) : 0;
  const activeCard = studioDeck[safeIdx] || null;
  const activeIsSaved = activeCard ? savedIds.has(activeCard.id) : false;
  const activeIsWeak = activeCard ? weakIds.has(activeCard.id) : false;
  const activeIsMastered = activeCard ? learnedIds.has(activeCard.id) : false;
  const progressPct = studioDeck.length > 0 ? ((safeIdx + 1) / studioDeck.length) * 100 : 0;

  // Deterministic direction for Mixed mode per card
  const isCardReverse = useMemo(() => {
    if (!activeCard) return false;
    if (prefs.orientation === 'REVERSE') return true;
    if (prefs.orientation === 'NORMAL') return false;
    return ((activeCard.id * 31 + shuffleSeed * 17) & 1) === 1;
  }, [activeCard, prefs.orientation, shuffleSeed]);

  // Auto-save last position
  useEffect(() => {
    if (cards.length === 0) return;
    setPrefs((prev) => {
      const nextId = activeCard?.id ?? null;
      if (prev.lastCardIndex === safeIdx && prev.lastCardId === nextId) return prev;
      return { ...prev, lastCardIndex: safeIdx, lastCardId: nextId };
    });
  }, [safeIdx, activeCard?.id, cards.length]);

  // Reset blur reveal when switching cards
  useEffect(() => {
    setBlurRevealed(false);
  }, [activeCard?.id]);

  // Auto-Speak English word when card flips to Back
  useEffect(() => {
    const justFlippedToBack = !prevFlippedRef.current && isFlipped;
    prevFlippedRef.current = isFlipped;
    if (justFlippedToBack && prefs.autoSpeak && activeCard && !quizSession) {
      speakText(activeCard.word, prefs.speakRate);
    }
  }, [isFlipped, prefs.autoSpeak, prefs.speakRate, activeCard, quizSession]);

  // ============================================================================
  // 9. ACTIONS: NAV, 3-LEVEL MEMORY TAGGING, QUIZ, KEYBOARD
  // ============================================================================

  const goPrev = useCallback(() => {
    if (studioDeck.length === 0) return;
    triggerHaptic(15);
    setCurrentIdx((i) => (i - 1 + studioDeck.length) % studioDeck.length);
    setIsFlipped(false);
  }, [studioDeck.length]);

  const goNext = useCallback(() => {
    if (studioDeck.length === 0) return;
    triggerHaptic(15);
    setCurrentIdx((i) => (i + 1) % studioDeck.length);
    setIsFlipped(false);
  }, [studioDeck.length]);

  const toggleFlip = useCallback(() => {
    triggerHaptic(15);
    setIsFlipped((f) => !f);
  }, []);

  const toggleSave = useCallback(
    (cardId: number | undefined, silent = false) => {
      if (cardId === undefined) return;
      triggerHaptic(15);
      setSavedIds((prev) => {
        const next = new Set(prev);
        const adding = !next.has(cardId);
        if (adding) next.add(cardId);
        else next.delete(cardId);
        latestSavedRef.current = next;
        saveDual(LS_SAVED_KEY, Array.from(next));
        if (!silent) {
          showToast(adding ? 'Saved to 🔖 Saved Folder' : 'Removed from 🔖 Saved Folder', 'info');
        }
        return next;
      });
      scheduleCloudSync();
    },
    [showToast, scheduleCloudSync]
  );

  const toggleWeak = useCallback(
    (cardId: number | undefined, silent = false) => {
      if (cardId === undefined) return;
      triggerHaptic(15);
      let adding = false;
      setWeakIds((prev) => {
        const next = new Set(prev);
        adding = !next.has(cardId);
        if (adding) next.add(cardId);
        else next.delete(cardId);
        latestWeakRef.current = next;
        saveDual(LS_WEAK_KEY, Array.from(next));
        return next;
      });
      // Mutually exclusive with Mastered for clean 3-level memory state
      if (adding) {
        setLearnedIds((prev) => {
          if (!prev.has(cardId)) return prev;
          const next = new Set(prev);
          next.delete(cardId);
          latestLearnedRef.current = next;
          saveDual(LS_LEARNED_KEY, Array.from(next));
          return next;
        });
      }
      if (!silent) {
        showToast(adding ? 'Marked 🔴 Weak / Hard' : 'Removed from 🔴 Weak', 'info');
      }
      scheduleCloudSync();
    },
    [showToast, scheduleCloudSync]
  );

  const toggleMastered = useCallback(
    (cardId: number | undefined, silent = false) => {
      if (cardId === undefined) return;
      triggerHaptic(15);
      let adding = false;
      setLearnedIds((prev) => {
        const next = new Set(prev);
        adding = !next.has(cardId);
        if (adding) next.add(cardId);
        else next.delete(cardId);
        latestLearnedRef.current = next;
        saveDual(LS_LEARNED_KEY, Array.from(next));
        return next;
      });
      if (adding) {
        setWeakIds((prev) => {
          if (!prev.has(cardId)) return prev;
          const next = new Set(prev);
          next.delete(cardId);
          latestWeakRef.current = next;
          saveDual(LS_WEAK_KEY, Array.from(next));
          return next;
        });
      }
      if (!silent) {
        showToast(adding ? 'Marked 🟢 Mastered' : 'Removed Mastered tag', 'success');
      }
      scheduleCloudSync();
    },
    [showToast, scheduleCloudSync]
  );

  const saveMultipleToFolder = useCallback(
    (ids: number[], target: 'SAVED' | 'WEAK') => {
      if (ids.length === 0) return;
      triggerHaptic(15);
      if (target === 'SAVED') {
        setSavedIds((prev) => {
          const next = new Set(prev);
          for (const id of ids) next.add(id);
          latestSavedRef.current = next;
          saveDual(LS_SAVED_KEY, Array.from(next));
          return next;
        });
        showToast(
          `Saved ${ids.length} word${ids.length > 1 ? 's' : ''} to 🔖 Saved Folder`,
          'success'
        );
      } else {
        setWeakIds((prev) => {
          const next = new Set(prev);
          for (const id of ids) next.add(id);
          latestWeakRef.current = next;
          saveDual(LS_WEAK_KEY, Array.from(next));
          return next;
        });
        setLearnedIds((prev) => {
          const next = new Set(prev);
          for (const id of ids) next.delete(id);
          latestLearnedRef.current = next;
          saveDual(LS_LEARNED_KEY, Array.from(next));
          return next;
        });
        showToast(
          `Added ${ids.length} word${ids.length > 1 ? 's' : ''} to 🔴 Weak Words`,
          'info'
        );
      }
      scheduleCloudSync();
    },
    [showToast, scheduleCloudSync]
  );

  const jumpToCardById = useCallback(
    (targetId: number) => {
      const inCurrent = studioDeck.findIndex((c) => c.id === targetId);
      if (inCurrent !== -1) {
        setCurrentIdx(inCurrent);
        setIsFlipped(false);
        return;
      }
      updatePrefs({ activeFolder: 'ALL', activeSet: 0, statusFilter: 'ALL' });
      setRawSearch('');
      setSearchQuery('');
      setIdRangeFrom('');
      setIdRangeTo('');
      setIsShuffled(false);
      const allIdx = cards.findIndex((c) => c.id === targetId);
      if (allIdx !== -1) {
        setCurrentIdx(allIdx);
        setIsFlipped(false);
      } else {
        showToast(`Card #${targetId} not found in vocab.json`, 'error');
      }
    },
    [studioDeck, cards, updatePrefs, showToast]
  );

  const handleConceptClick = useCallback(
    (term: string) => {
      const norm = term.trim().toLowerCase();
      if (!norm) return;
      const exact = wordIndex.get(norm) || null;
      const related: VocabCard[] = [];
      for (let i = 0; i < cards.length && related.length < 6; i++) {
        const c = cards[i];
        if (exact && c.id === exact.id) continue;
        if (
          c.word.toLowerCase().includes(norm) ||
          c.meaning.toLowerCase().includes(norm) ||
          c.extra.toLowerCase().includes(norm)
        ) {
          related.push(c);
        }
      }
      setConceptPreview({ term, exactCard: exact, relatedCards: related });
    },
    [wordIndex, cards]
  );

  // --- Clean English-Only Quiz Pools & Generator ---
  const quizPools = useMemo(() => {
    const savedPool = cards.filter((c) => savedIds.has(c.id));
    const weakPool = cards.filter((c) => weakIds.has(c.id));
    const unlearnedPool = cards.filter((c) => !learnedIds.has(c.id));
    return {
      SAVED: savedPool,
      WEAK: weakPool,
      CURRENT: folderCards,
      UNLEARNED: unlearnedPool,
    };
  }, [cards, savedIds, weakIds, learnedIds, folderCards]);

  const activeQuizPool = quizPools[quizSource];
  const effectiveQuizCount = Math.min(quizCount, activeQuizPool.length);

  const startQuiz = useCallback(() => {
    const pool = quizPools[quizSource];
    if (pool.length === 0) {
      showToast('No cards available in the selected quiz source.', 'error');
      return;
    }
    triggerHaptic(15);

    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const chosen = shuffled.slice(0, Math.min(quizCount, shuffled.length));

    const questions: QuizQuestion[] = chosen.map((card) => {
      const correctEnglish = stripHindiForQuiz(card.meaning);
      const promptEnglish = stripHindiForQuiz(card.word);
      const sameCat = cards.filter((c) => c.id !== card.id && c.category === card.category);
      const others = cards.filter((c) => c.id !== card.id && c.category !== card.category);
      const distractors: string[] = [];
      const seen = new Set<string>([correctEnglish.toLowerCase()]);

      const pickFrom = (arr: VocabCard[]) => {
        const copy = arr.slice();
        while (distractors.length < 3 && copy.length > 0) {
          const idx = Math.floor(Math.random() * copy.length);
          const item = copy.splice(idx, 1)[0];
          const eng = stripHindiForQuiz(item.meaning);
          const norm = eng.toLowerCase();
          if (norm && !seen.has(norm)) {
            seen.add(norm);
            distractors.push(eng);
          }
        }
      };

      pickFrom(sameCat);
      if (distractors.length < 3) pickFrom(others);

      const options = [...distractors, correctEnglish];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      const correctIndex = options.indexOf(correctEnglish);

      return { card, promptEnglish, options, correctIndex };
    });

    setShowFilterDrawer(false);
    setQuizPaletteFilter('ALL');
    setQuizSession({
      questions,
      currentIndex: 0,
      answers: new Array(questions.length).fill(null),
      timerMinutes: quizTimerMins,
      secondsLeft: quizTimerMins * 60,
      elapsedSeconds: 0,
      finished: false,
    });
  }, [quizPools, quizSource, quizCount, quizTimerMins, cards, showToast]);

  // Quiz Countdown & Elapsed Timer
  useEffect(() => {
    if (!quizSession || quizSession.finished) return;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setQuizSession((prev) => {
        if (!prev || prev.finished) return prev;
        const nextElapsed = prev.elapsedSeconds + 1;
        if (prev.timerMinutes > 0) {
          const nextLeft = prev.secondsLeft - 1;
          if (nextLeft <= 0) {
            triggerHaptic(25);
            return { ...prev, secondsLeft: 0, elapsedSeconds: nextElapsed, finished: true };
          }
          return { ...prev, secondsLeft: nextLeft, elapsedSeconds: nextElapsed };
        }
        return { ...prev, elapsedSeconds: nextElapsed };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [quizSession?.finished, Boolean(quizSession)]);

  const handleInstallPWA = useCallback(async () => {
    if (!installPromptEvent) return;
    try {
      installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        showToast('App installed! Open from your Home Screen.', 'success');
      }
      setInstallPromptEvent(null);
    } catch {
      // Ignore
    }
  }, [installPromptEvent, showToast]);

  // --- Desktop Keyboard Shortcuts ---
  useEffect(() => {
    if (quizSession) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZenMode) exitZenMode();
        setShowFilterDrawer(false);
        setShowSettingsDrawer(false);
        setShowJumpModal(false);
        setShowClearConfirm(false);
        setShowResetProgressConfirm(false);
        setEditingCard(null);
        setConceptPreview(null);
        setShowFolderMenu(false);
        setShowImportMenu(false);
        setShowTimerMenu(false);
        setHideChip(null);
        return;
      }

      if (
        showFilterDrawer ||
        showSettingsDrawer ||
        showJumpModal ||
        showClearConfirm ||
        showResetProgressConfirm ||
        editingCard ||
        conceptPreview
      ) {
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault();
          toggleFlip();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          goPrev();
          break;
        case 'ArrowRight':
          e.preventDefault();
          goNext();
          break;
        case 's':
        case 'S':
          e.preventDefault();
          toggleSave(activeCard?.id);
          break;
        case 'w':
        case 'W':
          e.preventDefault();
          toggleWeak(activeCard?.id);
          break;
        case 'l':
        case 'L':
        case 'm':
        case 'M':
          e.preventDefault();
          toggleMastered(activeCard?.id);
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          if (activeCard) speakText(activeCard.word, prefs.speakRate);
          break;
        case 'e':
        case 'E':
          e.preventDefault();
          if (activeCard) setEditingCard({ ...activeCard });
          break;
        case 'b':
        case 'B':
          e.preventDefault();
          updatePrefs({ blurRecall: !prefs.blurRecall });
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          if (cards.length > 0) {
            if (isZenMode) exitZenMode();
            else enterZenMode();
          }
          break;
        case 'j':
        case 'J':
          e.preventDefault();
          if (cards.length > 0) setShowJumpModal(true);
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    quizSession,
    isZenMode,
    showFilterDrawer,
    showSettingsDrawer,
    showJumpModal,
    showClearConfirm,
    showResetProgressConfirm,
    editingCard,
    conceptPreview,
    activeCard,
    cards.length,
    prefs.blurRecall,
    prefs.speakRate,
    toggleFlip,
    goPrev,
    goNext,
    toggleSave,
    toggleWeak,
    toggleMastered,
    enterZenMode,
    exitZenMode,
    updatePrefs,
  ]);

  // --- 60FPS Finger-Tracking Touch Swipe Handlers ---
  const onTouchStart = (e: React.TouchEvent) => {
    if (slideOutDir) return;
    if ((e.target as HTMLElement).closest('button, input, a')) return;
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY, axis: 'none' };
    justSwipedRef.current = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const st = touchStartRef.current;
    if (!st || slideOutDir) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - st.x;
    const dy = t.clientY - st.y;

    if (st.axis === 'none') {
      if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) {
        st.axis = 'v';
        cancelLongPress();
        return;
      }
      if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        st.axis = 'h';
        cancelLongPress();
        setIsDraggingCard(true);
        justSwipedRef.current = true;
      }
    }

    if (st.axis === 'h') {
      setDragX(dx);
    }
  };

  const onTouchEnd = () => {
    const st = touchStartRef.current;
    if (!st) return;
    const dx = dragX;
    touchStartRef.current = null;
    setIsDraggingCard(false);

    if (st.axis === 'h' && Math.abs(dx) > 60) {
      const dir: 'left' | 'right' = dx < -60 ? 'left' : 'right';
      setSlideOutDir(dir);
      triggerHaptic(15);
      window.setTimeout(() => {
        if (dir === 'left') {
          setCurrentIdx((i) => (studioDeck.length ? (i + 1) % studioDeck.length : 0));
        } else {
          setCurrentIdx((i) =>
            studioDeck.length ? (i - 1 + studioDeck.length) % studioDeck.length : 0
          );
        }
        setIsFlipped(false);
        setSlideOutDir(null);
        setDragX(0);
      }, 170);
    } else {
      setDragX(0);
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = jumpInput.trim().replace(/^#/, '');
    if (!cleaned) return;
    const num = Number(cleaned);
    if (!Number.isFinite(num)) return;
    jumpToCardById(num);
    setShowJumpModal(false);
    setJumpInput('');
  };

  const parsedExtra = useMemo(
    () => (activeCard?.extra ? parseExtraLines(activeCard.extra) : []),
    [activeCard?.extra]
  );

  const isBlurred = prefs.blurRecall && !blurRevealed;

  // Dynamic font sizes driven by 14px–28px slider
  const heroWordPx = Math.round(prefs.fontSizePx * 1.65);
  const meaningPx = prefs.fontSizePx;
  const trickPx = Math.max(13, prefs.fontSizePx - 1);
  const extraPx = Math.max(12, prefs.fontSizePx - 2);
  const quizWordPx = Math.round(prefs.fontSizePx * 1.35);
  const quizOptionPx = Math.max(13, prefs.fontSizePx - 1);

  const visibleBottomBtns = [
    isVisible('prevBtn'),
    isVisible('saveBtn'),
    isVisible('weakBtn'),
    isVisible('masteredBtn'),
    isVisible('nextBtn'),
  ].filter(Boolean).length;

  // ============================================================================
  // 10. RENDER (100dvh ZERO-SCROLL, LONG-PRESS CUSTOMIZABLE, ZEN-READY)
  // ============================================================================

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden flex flex-col select-none transition-colors duration-200 ${theme.canvas}`}
      style={{ fontFamily: FONT_FAMILIES[prefs.fontFamily].stack }}
    >
      {/* Pure CSS 3D Flip & Utility Styles */}
      <style>{`
        .bb-mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
        .bb-perspective { perspective: 1200px; }
        .bb-card-inner {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .bb-card-inner.is-flipped { transform: rotateY(180deg); }
        .bb-card-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .bb-card-back { transform: rotateY(180deg); }
        .bb-no-scrollbar::-webkit-scrollbar { display: none; }
        .bb-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportFile(f);
          e.target.value = '';
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw] px-3.5 py-2 rounded-xl text-xs font-semibold shadow-2xl border backdrop-blur-md flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-red-950/95 border-red-500/40 text-red-200'
              : toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              : isDark
              ? 'bg-[#161B22]/95 border-white/15 text-slate-100'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Check className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="truncate">{toast.msg}</span>
        </div>
      )}

      {/* Long-Press Floating Action Chip: 🙈 Hide from Main Screen */}
      {hideChip && (
        <>
          <div className="fixed inset-0 z-[65]" onClick={() => setHideChip(null)} />
          <div
            style={{ left: hideChip.x, top: hideChip.y }}
            className={`fixed z-[66] -translate-x-1/2 -translate-y-1/2 rounded-2xl px-3 py-2 shadow-2xl border flex items-center gap-2 ${theme.drawer}`}
          >
            <button
              onClick={() => {
                toggleElementVisibility(hideChip.key);
                showToast(`Hidden ${hideChip.label} (restore in ⚙️ Settings)`, 'info');
                setHideChip(null);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-black text-xs font-bold whitespace-nowrap active:scale-95 cursor-pointer"
            >
              🙈 Hide from Main Screen
            </button>
            <button
              onClick={() => setHideChip(null)}
              className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Cancel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}

      {/* ====================================================================
          TRUE FULL-SCREEN ZEN MODE FLOATING PILL
         ==================================================================== */}
      {isZenMode && cards.length > 0 && (
        <div
          className="fixed top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full backdrop-blur-md border shadow-xl text-xs font-semibold"
          style={{
            backgroundColor: isDark ? 'rgba(14,17,23,0.78)' : 'rgba(255,255,255,0.82)',
            borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
          }}
        >
          <span className="bb-mono whitespace-nowrap">
            Done: <strong className="text-emerald-400">{studioDeck.length ? safeIdx + 1 : 0}</strong>{' '}
            | Left:{' '}
            <strong className="text-amber-400">
              {studioDeck.length ? Math.max(0, studioDeck.length - (safeIdx + 1)) : 0}
            </strong>{' '}
            | ⏱️ {formatClock(sessionSeconds)}
          </span>
          <button
            onClick={exitZenMode}
            className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold text-[11px] flex items-center gap-0.5 cursor-pointer"
          >
            <X className="w-3 h-3" />
            Exit
          </button>
        </div>
      )}

      {/* ====================================================================
          1. ULTRA-SLIM TOP BAR (HIDDEN IN ZEN MODE)
         ==================================================================== */}
      {!isZenMode && (
        <header
          className={`relative shrink-0 h-12 px-2 sm:px-3.5 flex items-center justify-between gap-1.5 border-b z-30 ${theme.topBar}`}
        >
          {/* Left: Compact Folder & Category Dropdown */}
          <div className="relative min-w-0">
            <button
              onClick={() => {
                setShowFolderMenu((v) => !v);
                setShowImportMenu(false);
                setShowTimerMenu(false);
              }}
              className={`h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 max-w-[140px] sm:max-w-[215px] active:scale-95 transition-transform cursor-pointer ${
                prefs.activeFolder === 'SAVED'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/35'
                  : prefs.activeFolder === 'WEAK'
                  ? 'bg-red-500/20 text-red-400 border border-red-500/35'
                  : theme.subtleBg
              }`}
            >
              <span className="truncate">
                {cards.length === 0
                  ? 'BlackBook'
                  : `${activeFolderMeta.label} (${activeFolderMeta.count.toLocaleString()})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
            </button>

            {showFolderMenu && cards.length > 0 && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowFolderMenu(false)} />
                <div
                  className={`absolute left-0 top-10 z-40 w-64 max-h-[72dvh] overflow-y-auto rounded-2xl p-1.5 shadow-2xl ${theme.drawer}`}
                >
                  {folderOptions.map((opt) => {
                    const active = prefs.activeFolder === opt.key;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => {
                          updatePrefs({ activeFolder: opt.key, activeSet: 0 });
                          setCurrentIdx(0);
                          setIsFlipped(false);
                          setShowFolderMenu(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500 text-black'
                            : opt.key === 'SAVED'
                            ? 'text-amber-400 hover:bg-amber-500/10'
                            : opt.key === 'WEAK'
                            ? 'text-red-400 hover:bg-red-500/10'
                            : isDark
                            ? 'hover:bg-white/[0.06]'
                            : 'hover:bg-black/[0.05]'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        <span
                          className={`bb-mono text-[11px] ${active ? 'text-black/80' : theme.muted}`}
                        >
                          {opt.count.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Center: Clickable Counter + Live Study Timer (Long-Press Customizable) */}
          {cards.length > 0 && (
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                onClick={() => setShowJumpModal(true)}
                title="Tap to jump to Card #ID (J)"
                className={`bb-mono text-[11px] sm:text-xs font-bold px-2 py-1 rounded-lg active:scale-95 transition-transform cursor-pointer ${theme.subtleBg}`}
              >
                {studioDeck.length === 0
                  ? '0/0'
                  : `${safeIdx + 1}/${studioDeck.length.toLocaleString()}`}
              </button>

              {isVisible('studyTimer') && (
                <div className="relative">
                  <button
                    {...makeLongPressProps('studyTimer', '⏱️ Study Timer')}
                    onClick={() => {
                      setShowTimerMenu((v) => !v);
                      setShowFolderMenu(false);
                      setShowImportMenu(false);
                    }}
                    title="Study Timer · Tap Pause/Reset · Hold to Hide"
                    className={`bb-mono text-[11px] sm:text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1 active:scale-95 transition-transform cursor-pointer ${
                      timerPaused ? 'bg-amber-500/20 text-amber-400' : theme.subtleBg
                    }`}
                  >
                    <span>⏱️</span>
                    <span>{formatClock(sessionSeconds)}</span>
                    {timerPaused && <span className="text-[9px] opacity-80">⏸</span>}
                  </button>

                  {showTimerMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowTimerMenu(false)}
                      />
                      <div
                        className={`absolute left-1/2 -translate-x-1/2 top-9 z-40 w-40 rounded-2xl p-1.5 shadow-2xl ${theme.drawer}`}
                      >
                        <button
                          onClick={() => {
                            triggerHaptic(12);
                            setTimerPaused((p) => !p);
                            setShowTimerMenu(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                            isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.05]'
                          }`}
                        >
                          {timerPaused ? (
                            <>
                              <Play className="w-3.5 h-3.5 text-emerald-400" />
                              Resume
                            </>
                          ) : (
                            <>
                              <Pause className="w-3.5 h-3.5 text-amber-400" />
                              Pause
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            triggerHaptic(12);
                            setSessionSeconds(0);
                            setTimerPaused(false);
                            setShowTimerMenu(false);
                            showToast('Study timer reset to 00:00', 'info');
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                            isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.05]'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                          Reset 00:00
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Right: Cloud Sync (☁️) + Zen (⛶) + Filter (🎛️) + Import/Export (📥) + Settings (⚙️) */}
          <div className="flex items-center gap-0.5 shrink-0 relative">
            {isVisible('cloudSync') && (
              <button
                {...makeLongPressProps('cloudSync', '☁️ Cloud Sync Badge')}
                onClick={() => {
                  if (cards.length > 0) void syncToCloud(true);
                  else void restoreFromCloud(true);
                }}
                title={
                  cloudStatus === 'syncing'
                    ? 'Syncing to Supabase Cloud...'
                    : cloudStatus === 'restoring'
                    ? 'Restoring from Supabase Cloud...'
                    : cloudStatus === 'pending'
                    ? 'Auto-sync scheduled (tap to sync now) · Hold to Hide'
                    : cloudStatus === 'synced'
                    ? `Cloud Synced${lastSyncedAt ? ` at ${lastSyncedAt}` : ''} (tap to sync now) · Hold to Hide`
                    : cloudStatus === 'error'
                    ? `Cloud Sync Error: ${cloudError || 'Tap to retry'} · Hold to Hide`
                    : '☁️ Cloud Sync (tap to sync) · Hold to Hide'
                }
                aria-label="Cloud Sync"
                className={`relative px-1.5 sm:px-2 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer ${
                  cloudStatus === 'error'
                    ? 'text-red-400 bg-red-500/10'
                    : cloudStatus === 'synced'
                    ? 'text-emerald-400 hover:bg-emerald-500/10'
                    : cloudStatus === 'syncing' ||
                      cloudStatus === 'restoring' ||
                      cloudStatus === 'pending'
                    ? 'text-amber-400 bg-amber-500/10'
                    : isDark
                    ? 'hover:bg-white/[0.08] text-slate-300'
                    : 'hover:bg-black/[0.06] text-slate-700'
                }`}
              >
                {cloudStatus === 'syncing' || cloudStatus === 'restoring' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : cloudStatus === 'error' ? (
                  <CloudOff className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden sm:inline">
                  {cloudStatus === 'syncing'
                    ? 'Syncing'
                    : cloudStatus === 'restoring'
                    ? 'Restoring'
                    : cloudStatus === 'pending'
                    ? 'Sync...'
                    : cloudStatus === 'synced'
                    ? 'Synced'
                    : cloudStatus === 'error'
                    ? 'Retry'
                    : 'Sync'}
                </span>
                {cloudStatus === 'pending' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>
            )}

            {cards.length > 0 && isVisible('zenButton') && (
              <button
                {...makeLongPressProps('zenButton', '⛶ Zen Button')}
                onClick={enterZenMode}
                title="Full-Screen Zen Mode (F) · Hold to Hide"
                aria-label="Full-Screen Zen Mode"
                className={`p-1.5 sm:p-2 rounded-lg active:scale-95 transition-transform cursor-pointer ${
                  isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.06]'
                }`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            )}

            {cards.length > 0 && (
              <button
                onClick={() => {
                  setShowFilterDrawer(true);
                  setShowFolderMenu(false);
                  setShowImportMenu(false);
                  setShowTimerMenu(false);
                }}
                title="Filters, Sets & Quiz"
                aria-label="Filters Drawer"
                className={`relative p-1.5 sm:p-2 rounded-lg active:scale-95 transition-transform cursor-pointer ${
                  isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.06]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                {hasActiveFilters && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-black" />
                )}
              </button>
            )}

            <button
              onClick={() => {
                setShowImportMenu((v) => !v);
                setShowFolderMenu(false);
                setShowTimerMenu(false);
              }}
              title="Import / Export vocab.json"
              aria-label="Import / Export Menu"
              className={`p-1.5 sm:p-2 rounded-lg active:scale-95 transition-transform cursor-pointer ${
                isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.06]'
              }`}
            >
              <Upload className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setShowSettingsDrawer(true);
                setShowFolderMenu(false);
                setShowImportMenu(false);
                setShowTimerMenu(false);
              }}
              title="Settings & Customization"
              aria-label="Settings"
              className={`p-1.5 sm:p-2 rounded-lg active:scale-95 transition-transform cursor-pointer ${
                isDark ? 'hover:bg-white/[0.08]' : 'hover:bg-black/[0.06]'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            {showImportMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowImportMenu(false)} />
                <div
                  className={`absolute right-0 top-10 z-40 w-56 rounded-2xl p-1.5 shadow-2xl ${theme.drawer}`}
                >
                  <button
                    onClick={() => {
                      setShowImportMenu(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-amber-500/15 text-amber-400 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import vocab.json
                  </button>

                  {cards.length > 0 && (
                    <button
                      onClick={() => {
                        setShowImportMenu(false);
                        handleExportVocab();
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                        isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-black/[0.05]'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export Updated vocab.json
                    </button>
                  )}

                  {installPromptEvent && (
                    <button
                      onClick={() => {
                        setShowImportMenu(false);
                        handleInstallPWA();
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      📲 Install App
                    </button>
                  )}

                  {cards.length > 0 && (
                    <button
                      onClick={() => {
                        setShowImportMenu(false);
                        setShowClearConfirm(true);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear All Data
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Thin 3px Glowing Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/[0.05] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-orange-400 to-emerald-400 shadow-[0_0_8px_rgba(245,158,11,0.75)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>
      )}

      {/* ====================================================================
          2. CENTER STAGE (HERO FLASHCARD — STRICTLY 1 CARD IN DOM)
         ==================================================================== */}
      <main
        className={`flex-1 min-h-0 w-full max-w-xl mx-auto px-3 sm:px-5 flex flex-col justify-center ${
          isZenMode ? 'pt-14 pb-5' : 'py-3'
        }`}
      >
        {cards.length === 0 ? (
          /* MOBILE-FIRST EMPTY STATE */
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFile(true);
            }}
            onDragLeave={() => setIsDraggingFile(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleImportFile(f);
            }}
            className={`rounded-3xl p-7 sm:p-10 text-center border-2 border-dashed transition-all ${
              isDraggingFile ? 'border-amber-400 bg-amber-500/10' : theme.card
            }`}
          >
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Upload className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold mb-2">BlackBook Flashcards</h1>
            <p className={`text-xs sm:text-sm mb-6 leading-relaxed ${theme.muted}`}>
              100% offline SSC/CGL mastery studio built for permanent long-term memory. Drop your{' '}
              <code className="bb-mono text-amber-400">vocab.json</code> here or tap below to
              begin.
            </p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-black font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import vocab.json
            </button>
            <div className={`mt-5 text-[11px] bb-mono ${theme.muted}`}>
              Schema: {'{ id, category, word, meaning, trick, extra }'}
            </div>
          </div>
        ) : !activeCard ? (
          /* EMPTY FOLDER / FILTER STATE */
          <div className={`rounded-3xl p-8 text-center space-y-4 ${theme.card}`}>
            <FolderOpen className={`w-10 h-10 mx-auto ${theme.muted}`} />
            <div>
              <p className="font-bold text-base">
                {prefs.activeFolder === 'SAVED'
                  ? 'Your Saved Folder is empty'
                  : prefs.activeFolder === 'WEAK'
                  ? 'No Weak / Hard words yet'
                  : 'No cards match your filters'}
              </p>
              <p className={`text-xs mt-1 ${theme.muted}`}>
                {prefs.activeFolder === 'SAVED'
                  ? 'Tap 🔖 Save on any card to bookmark it here.'
                  : prefs.activeFolder === 'WEAK'
                  ? 'Tap 🔴 Weak on tough words you want to drill.'
                  : 'Try clearing your search, ID range, or status filter.'}
              </p>
            </div>
            <button
              onClick={() => {
                updatePrefs({ activeFolder: 'ALL', activeSet: 0, statusFilter: 'ALL' });
                setRawSearch('');
                setSearchQuery('');
                setIdRangeFrom('');
                setIdRangeTo('');
                setIsShuffled(false);
                setCurrentIdx(0);
              }}
              className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs active:scale-95 cursor-pointer"
            >
              Show All Cards
            </button>
          </div>
        ) : (
          /* STRICTLY 1 ACTIVE FLASHCARD IN DOM WITH 60FPS FINGER-TRACKING SWIPE */
          <div className={`relative w-full h-full bb-perspective ${isZenMode ? 'max-h-[760px]' : 'max-h-[640px]'}`}>
            {/* Subtle Directional Slide Hint Pills */}
            {dragX < -18 && !slideOutDir && (
              <div
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 z-20 px-3 py-1.5 rounded-full bg-amber-500 text-black text-xs font-bold shadow-lg"
                style={{
                  opacity: Math.min(1, Math.abs(dragX) / 70),
                  transform: `translateY(-50%) scale(${0.85 + Math.min(0.2, Math.abs(dragX) / 300)})`,
                }}
              >
                Next →
              </div>
            )}
            {dragX > 18 && !slideOutDir && (
              <div
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-20 px-3 py-1.5 rounded-full bg-emerald-500 text-black text-xs font-bold shadow-lg"
                style={{
                  opacity: Math.min(1, Math.abs(dragX) / 70),
                  transform: `translateY(-50%) scale(${0.85 + Math.min(0.2, Math.abs(dragX) / 300)})`,
                }}
              >
                ← Prev
              </div>
            )}

            <div
              className="w-full h-full"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onTouchCancel={onTouchEnd}
              style={{
                transform:
                  slideOutDir === 'left'
                    ? 'translateX(-115%) rotate(-12deg)'
                    : slideOutDir === 'right'
                    ? 'translateX(115%) rotate(12deg)'
                    : `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
                opacity: slideOutDir ? 0 : 1,
                transition: isDraggingCard
                  ? 'none'
                  : slideOutDir
                  ? 'transform 0.17s ease-out, opacity 0.17s ease-out'
                  : 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease',
              }}
            >
              <div className={`bb-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* ================= FRONT OF CARD ================= */}
                <div
                  onClick={(e) => {
                    if (justSwipedRef.current) {
                      justSwipedRef.current = false;
                      return;
                    }
                    if ((e.target as HTMLElement).closest('button, [data-no-flip]')) return;
                    toggleFlip();
                  }}
                  className={`bb-card-face rounded-3xl p-5 sm:p-6 flex flex-col justify-between cursor-pointer ${theme.card} ${
                    isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  {/* Front Top Row */}
                  <div className="flex items-center justify-between gap-2 min-h-[28px]">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      {isVisible('categoryPill') && (
                        <span
                          data-no-flip="true"
                          {...makeLongPressProps('categoryPill', '🏷️ Category Pill')}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCategoryBadge(
                            activeCard.category
                          )}`}
                        >
                          {activeCard.category}
                        </span>
                      )}
                      {isVisible('cardId') && (
                        <span
                          data-no-flip="true"
                          {...makeLongPressProps('cardId', '#️⃣ Card ID')}
                          className={`bb-mono text-xs font-semibold px-1 py-0.5 rounded ${theme.muted}`}
                        >
                          #{activeCard.id}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {isVisible('editIcon') && (
                        <button
                          {...makeLongPressProps('editIcon', '✏️ Quick Edit Icon')}
                          onClick={() => setEditingCard({ ...activeCard })}
                          title="Quick Edit Trick / Note (E) · Hold to Hide"
                          className={`p-2 rounded-xl active:scale-90 transition-transform cursor-pointer ${theme.muted}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      {isVisible('audioIcon') && (
                        <button
                          {...makeLongPressProps('audioIcon', '🔊 Audio Icon')}
                          onClick={() => speakText(activeCard.word, prefs.speakRate)}
                          title="Pronounce (A) · Hold to Hide"
                          className={`p-2 rounded-xl active:scale-90 transition-transform cursor-pointer ${theme.muted}`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Front Center Hero */}
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-2 overflow-y-auto bb-no-scrollbar">
                    <div
                      className="font-bold leading-snug whitespace-pre-wrap break-words select-text"
                      style={{ fontSize: `${isCardReverse ? meaningPx + 2 : heroWordPx}px` }}
                    >
                      {renderSafeText(
                        isCardReverse ? activeCard.meaning : activeCard.word,
                        prefs.hideEmojis
                      )}
                    </div>

                    {/* Active Memory Status Pills */}
                    {(activeIsMastered || activeIsWeak || activeIsSaved) && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                        {activeIsMastered && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400">
                            🟢 Mastered
                          </span>
                        )}
                        {activeIsWeak && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-400">
                            🔴 Weak
                          </span>
                        )}
                        {activeIsSaved && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400">
                            🔖 Saved
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Front Subtle Flip Hint */}
                  <div className={`text-center text-[11px] pt-2 ${theme.muted}`}>
                    Tap to flip · Swipe ← / → · Hold any button to hide
                  </div>
                </div>

                {/* ================= BACK OF CARD ================= */}
                <div
                  onClick={(e) => {
                    if (justSwipedRef.current) {
                      justSwipedRef.current = false;
                      return;
                    }
                    if ((e.target as HTMLElement).closest('button, [data-no-flip]')) return;
                    toggleFlip();
                  }}
                  className={`bb-card-face bb-card-back rounded-3xl p-5 sm:p-6 flex flex-col overflow-hidden cursor-pointer ${theme.card} ${
                    !isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  {/* Back Compact Header */}
                  <div
                    className={`shrink-0 flex items-center justify-between gap-2 pb-3 border-b ${theme.border}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isVisible('categoryPill') && (
                        <span
                          data-no-flip="true"
                          {...makeLongPressProps('categoryPill', '🏷️ Category Pill')}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getCategoryBadge(
                            activeCard.category
                          )}`}
                        >
                          {activeCard.category}
                        </span>
                      )}
                      {isVisible('cardId') && (
                        <span
                          data-no-flip="true"
                          {...makeLongPressProps('cardId', '#️⃣ Card ID')}
                          className={`bb-mono text-[11px] shrink-0 ${theme.muted}`}
                        >
                          #{activeCard.id}
                        </span>
                      )}
                      <span className="font-bold text-sm truncate">
                        {renderSafeText(activeCard.word, prefs.hideEmojis)}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {isVisible('blurIcon') && (
                        <button
                          {...makeLongPressProps('blurIcon', '👁️ Recall Blur Icon')}
                          onClick={() => updatePrefs({ blurRecall: !prefs.blurRecall })}
                          title="Active Recall Blur (B) · Hold to Hide"
                          className={`p-1.5 rounded-lg active:scale-90 transition-transform cursor-pointer ${
                            prefs.blurRecall ? 'bg-amber-500/20 text-amber-400' : theme.muted
                          }`}
                        >
                          {prefs.blurRecall ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      {isVisible('audioIcon') && (
                        <button
                          {...makeLongPressProps('audioIcon', '🔊 Audio Icon')}
                          onClick={() => speakText(activeCard.word, prefs.speakRate)}
                          title="Pronounce (A) · Hold to Hide"
                          className={`p-1.5 rounded-lg active:scale-90 cursor-pointer ${theme.muted}`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      )}
                      {isVisible('editIcon') && (
                        <button
                          {...makeLongPressProps('editIcon', '✏️ Quick Edit Icon')}
                          onClick={() => setEditingCard({ ...activeCard })}
                          title="Quick Edit Trick / Note (E) · Hold to Hide"
                          className={`p-1.5 rounded-lg active:scale-90 cursor-pointer ${theme.muted}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Internal Scrollable Back Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto bb-no-scrollbar pt-3.5 space-y-3.5 select-text">
                    {/* Meaning Block (with Optional Blur Recall) */}
                    <div
                      data-no-flip={isBlurred ? 'true' : undefined}
                      onClick={(e) => {
                        if (isBlurred) {
                          e.stopPropagation();
                          setBlurRevealed(true);
                        }
                      }}
                      className={`relative rounded-xl transition-all ${isBlurred ? 'cursor-pointer' : ''}`}
                    >
                      <div
                        className={`font-semibold leading-relaxed whitespace-pre-wrap break-words transition-all duration-200 ${
                          isBlurred ? 'blur-[8px] select-none opacity-75' : ''
                        }`}
                        style={{ fontSize: `${meaningPx}px` }}
                      >
                        {renderSafeText(activeCard.meaning, prefs.hideEmojis)}
                      </div>
                      {isBlurred && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-black/75 text-amber-300 border border-amber-500/30">
                            👁️ Tap to reveal
                          </span>
                        </div>
                      )}
                    </div>

                    {/* STRICTLY CONDITIONAL: 💡 Desi Trick Box (Long-Press Customizable) */}
                    {isVisible('trickBox') && activeCard.trick && activeCard.trick.trim() !== '' && (
                      <div
                        data-no-flip="true"
                        {...makeLongPressProps('trickBox', '💡 Trick Box')}
                        onClick={(e) => {
                          if (isBlurred) {
                            e.stopPropagation();
                            setBlurRevealed(true);
                          }
                        }}
                        className={`rounded-2xl p-3.5 border ${theme.trickBox}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                            💡 Desi Trick
                          </span>
                        </div>
                        <div
                          className={`whitespace-pre-wrap break-words leading-relaxed transition-all duration-200 ${
                            theme.trickText
                          } ${isBlurred ? 'blur-[8px] select-none opacity-75' : ''}`}
                          style={{ fontSize: `${trickPx}px` }}
                        >
                          {renderSafeText(activeCard.trick, prefs.hideEmojis)}
                        </div>
                      </div>
                    )}

                    {/* STRICTLY CONDITIONAL: 📌 Extra Box with Clickable 📑 Word Bubbles */}
                    {isVisible('extraBox') && activeCard.extra && activeCard.extra.trim() !== '' && (
                      <div
                        data-no-flip="true"
                        {...makeLongPressProps('extraBox', '📌 Extra Box')}
                        className={`rounded-2xl p-3.5 border space-y-2 ${theme.extraBox}`}
                      >
                        <div className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                          📌 Extra
                        </div>
                        <div className="space-y-2 leading-relaxed" style={{ fontSize: `${extraPx}px` }}>
                          {parsedExtra.map((line, i) =>
                            line.bubbles.length > 0 ? (
                              <div key={i} className="flex flex-wrap items-center gap-1.5">
                                {line.prefix && (
                                  <span className={`font-bold text-xs ${theme.muted}`}>
                                    {line.prefix}:
                                  </span>
                                )}
                                {line.bubbles.map((term, j) => {
                                  const hasExact = wordIndex.has(term.toLowerCase());
                                  return (
                                    <button
                                      key={`${i}-${j}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleConceptClick(term);
                                      }}
                                      className={`px-2 py-0.5 rounded-full text-xs font-medium border active:scale-95 transition-transform cursor-pointer inline-flex items-center gap-1 ${
                                        hasExact
                                          ? isDark
                                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                                            : 'bg-amber-50 border-amber-400 text-amber-900'
                                          : isDark
                                          ? 'bg-white/[0.06] border-white/15 hover:border-amber-400/50'
                                          : 'bg-white border-slate-300 text-slate-800 hover:border-amber-500'
                                      }`}
                                    >
                                      <span className="text-[10px]">📑</span>
                                      <span>{renderSafeText(term, prefs.hideEmojis)}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div key={i} className="whitespace-pre-wrap break-words">
                                {renderSafeText(line.rawText, prefs.hideEmojis)}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ====================================================================
          3. THUMB-ZONE 3-LEVEL MEMORY BAR (HIDDEN IN ZEN MODE · LONG-PRESS CUSTOMIZABLE)
         ==================================================================== */}
      {!isZenMode && cards.length > 0 && visibleBottomBtns > 0 && (
        <footer
          className="shrink-0 w-full max-w-xl mx-auto px-2.5 sm:px-5 pt-1"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isVisible('prevBtn') && (
              <button
                {...makeLongPressProps('prevBtn', '← Prev Button')}
                onClick={goPrev}
                disabled={!activeCard}
                className={`flex-1 h-12 rounded-2xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-0.5 active:scale-95 transition-transform disabled:opacity-35 cursor-pointer ${theme.card}`}
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span className="hidden xs:inline sm:inline">Prev</span>
              </button>
            )}

            {isVisible('saveBtn') && (
              <button
                {...makeLongPressProps('saveBtn', '🔖 Save Button')}
                onClick={() => toggleSave(activeCard?.id)}
                disabled={!activeCard}
                className={`flex-1 h-12 rounded-2xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-35 cursor-pointer border ${
                  activeIsSaved
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
                    : `${theme.card} text-amber-400`
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 shrink-0" fill={activeIsSaved ? 'currentColor' : 'none'} />
                <span>Save</span>
              </button>
            )}

            {isVisible('weakBtn') && (
              <button
                {...makeLongPressProps('weakBtn', '🔴 Weak Button')}
                onClick={() => toggleWeak(activeCard?.id)}
                disabled={!activeCard}
                className={`flex-1 h-12 rounded-2xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-35 cursor-pointer border ${
                  activeIsWeak
                    ? 'bg-red-500 text-white border-red-400 shadow-md shadow-red-500/20'
                    : `${theme.card} text-red-400`
                }`}
              >
                <Flag className="w-3.5 h-3.5 shrink-0" fill={activeIsWeak ? 'currentColor' : 'none'} />
                <span>Weak</span>
              </button>
            )}

            {isVisible('masteredBtn') && (
              <button
                {...makeLongPressProps('masteredBtn', '🟢 Mastered Button')}
                onClick={() => toggleMastered(activeCard?.id)}
                disabled={!activeCard}
                className={`flex-1 h-12 rounded-2xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-35 cursor-pointer border ${
                  activeIsMastered
                    ? 'bg-emerald-500 text-black border-emerald-400 shadow-md shadow-emerald-500/20'
                    : `${theme.card} text-emerald-400`
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Master</span>
              </button>
            )}

            {isVisible('nextBtn') && (
              <button
                {...makeLongPressProps('nextBtn', 'Next → Button')}
                onClick={goNext}
                disabled={!activeCard}
                className={`flex-1 h-12 rounded-2xl font-bold text-[11px] sm:text-xs flex items-center justify-center gap-0.5 active:scale-95 transition-transform disabled:opacity-35 cursor-pointer ${theme.card}`}
              >
                <span className="hidden xs:inline sm:inline">Next</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </footer>
      )}

      {/* ====================================================================
          4. ALL-IN-ONE SETTINGS (⚙️) & VISUAL CUSTOMIZATION DRAWER
         ==================================================================== */}
      {showSettingsDrawer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="fixed inset-0" onClick={() => setShowSettingsDrawer(false)} />
          <div
            className={`relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-5 ${theme.drawer}`}
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-base flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-400" />
                Settings & Appearance
              </div>
              <button
                onClick={() => setShowSettingsDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* ☁️ Automatic Cloud Backup & Auto-Restore (Supabase) */}
            <div className={`p-3.5 rounded-2xl border space-y-2.5 ${theme.extraBox}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Cloud className="w-4 h-4 text-amber-400" />
                  <span>☁️ Cloud Sync (Supabase)</span>
                </div>
                <span
                  className={`bb-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    cloudStatus === 'synced'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : cloudStatus === 'error'
                      ? 'bg-red-500/15 text-red-400'
                      : cloudStatus === 'syncing' ||
                        cloudStatus === 'restoring' ||
                        cloudStatus === 'pending'
                      ? 'bg-amber-500/15 text-amber-400'
                      : theme.subtleBg
                  }`}
                >
                  {cloudStatus === 'syncing'
                    ? 'Syncing…'
                    : cloudStatus === 'restoring'
                    ? 'Restoring…'
                    : cloudStatus === 'pending'
                    ? 'Auto-sync in 2s'
                    : cloudStatus === 'synced'
                    ? `Synced${lastSyncedAt ? ` ${lastSyncedAt}` : ''}`
                    : cloudStatus === 'error'
                    ? 'Sync Error'
                    : isSupabaseKeyPlaceholder(getActiveSupabaseKey())
                    ? 'Key Needed'
                    : 'Ready'}
                </span>
              </div>

              <div className={`text-[11px] leading-relaxed ${theme.muted}`}>
                Auto-restores on app load and auto-backs up row{' '}
                <code className="bb-mono text-amber-400">{SUPABASE_ROW_ID}</code> 2s after any
                import or Save/Weak/Mastered change.
              </div>

              {SUPABASE_KEY === 'PASTE_YOUR_PUBLISHABLE_KEY_HERE' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="password"
                    value={supabaseKeyInput}
                    onChange={(e) => setSupabaseKeyInput(e.target.value)}
                    placeholder="Paste Supabase Publishable Key..."
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl text-xs bb-mono border outline-none ${theme.input}`}
                  />
                  <button
                    onClick={() => {
                      const trimmed = supabaseKeyInput.trim();
                      try {
                        if (trimmed) localStorage.setItem(LS_SUPABASE_KEY_OVERRIDE, trimmed);
                        else localStorage.removeItem(LS_SUPABASE_KEY_OVERRIDE);
                      } catch {}
                      if (trimmed) {
                        showToast('Supabase key saved! Running cloud restore...', 'success');
                        void restoreFromCloud(true);
                      } else {
                        showToast('Supabase key cleared.', 'info');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 text-black text-xs font-bold shrink-0 cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              )}

              {cloudError && (
                <div className="text-[11px] text-red-400 break-words">⚠️ {cloudError}</div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  onClick={() => void syncToCloud(true)}
                  disabled={cloudStatus === 'syncing' || cloudStatus === 'restoring'}
                  className="py-2 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  ☁️ Cloud Sync
                </button>
                <button
                  onClick={() => void restoreFromCloud(true)}
                  disabled={cloudStatus === 'syncing' || cloudStatus === 'restoring'}
                  className={`py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-50 cursor-pointer ${theme.subtleBg}`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Restore Cloud
                </button>
              </div>
            </div>

            {/* 6 Color Themes */}
            <div className="space-y-2">
              <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.muted}`}>
                <Palette className="w-3.5 h-3.5" />
                Color Theme (6 Presets)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.values(THEMES) as ThemeTokens[]).map((t) => {
                  const active = prefs.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        triggerHaptic(12);
                        updatePrefs({ theme: t.id });
                      }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/40'
                          : `${theme.border} ${theme.subtleBg}`
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-white/25"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Font Families */}
            <div className="space-y-2">
              <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.muted}`}>
                <Type className="w-3.5 h-3.5" />
                Font Family
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(FONT_FAMILIES) as FontFamilyId[]).map((fid) => {
                  const f = FONT_FAMILIES[fid];
                  const active = prefs.fontFamily === fid;
                  return (
                    <button
                      key={fid}
                      onClick={() => updatePrefs({ fontFamily: fid })}
                      style={{ fontFamily: f.stack }}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-left truncate cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-black border-amber-400'
                          : `${theme.border} ${theme.subtleBg}`
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smooth Font Size Slider (14px - 28px) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                  Font Size
                </span>
                <span className="bb-mono text-xs font-bold text-amber-400">
                  {prefs.fontSizePx}px
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() =>
                    updatePrefs({ fontSizePx: Math.max(14, prefs.fontSizePx - 1) })
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${theme.subtleBg}`}
                >
                  A-
                </button>
                <input
                  type="range"
                  min={14}
                  max={28}
                  step={1}
                  value={prefs.fontSizePx}
                  onChange={(e) => updatePrefs({ fontSizePx: Number(e.target.value) })}
                  className="flex-1 accent-amber-500 cursor-pointer"
                />
                <button
                  onClick={() =>
                    updatePrefs({ fontSizePx: Math.min(28, prefs.fontSizePx + 1) })
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${theme.subtleBg}`}
                >
                  A+
                </button>
              </div>
            </div>

            {/* Auto-Speak on Flip & Safe Emoji Display Toggles */}
            <div className="space-y-2.5">
              <div
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${theme.border}`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold">🔊 Auto-Speak on Flip</div>
                  <div className={`text-[11px] ${theme.muted}`}>
                    Speaks English word automatically when flipped
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {prefs.autoSpeak && (
                    <button
                      onClick={() =>
                        updatePrefs({ speakRate: prefs.speakRate === 0.9 ? 1 : 0.9 })
                      }
                      className={`bb-mono px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${theme.subtleBg}`}
                    >
                      {prefs.speakRate}x
                    </button>
                  )}
                  <button
                    onClick={() => updatePrefs({ autoSpeak: !prefs.autoSpeak })}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      prefs.autoSpeak ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        prefs.autoSpeak ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div
                className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${theme.border}`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold">🙈 Hide Emojis on Card</div>
                  <div className={`text-[11px] ${theme.muted}`}>
                    Visual-only toggle (never modifies vocab.json)
                  </div>
                </div>
                <button
                  onClick={() => updatePrefs({ hideEmojis: !prefs.hideEmojis })}
                  className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors cursor-pointer ${
                    prefs.hideEmojis ? 'bg-amber-500' : 'bg-slate-600'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      prefs.hideEmojis ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Screen Layout Customizer (+ Add / ✓ Visible) */}
            <div className={`pt-4 border-t space-y-2.5 ${theme.border}`}>
              <div className="flex items-center justify-between">
                <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${theme.muted}`}>
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Screen Layout Customizer
                </div>
                {prefs.hiddenElements.length > 0 && (
                  <button
                    onClick={() => {
                      updatePrefs({ hiddenElements: [] });
                      showToast('All screen elements restored.', 'success');
                    }}
                    className="text-[11px] font-bold text-amber-400 hover:underline cursor-pointer"
                  >
                    Restore All ({prefs.hiddenElements.length} hidden)
                  </button>
                )}
              </div>
              <p className={`text-[11px] ${theme.muted}`}>
                Tip: Long-press (0.5s) any badge, timer, section, or button on the main screen to
                hide it instantly. Tap chips below to toggle visibility.
              </p>

              <div className="flex flex-wrap gap-1.5">
                {CUSTOMIZABLE_ELEMENTS.map((item) => {
                  const visible = !prefs.hiddenElements.includes(item.key);
                  return (
                    <button
                      key={item.key}
                      onClick={() => toggleElementVisibility(item.key)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
                        visible
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                          : `${theme.border} ${theme.subtleBg} opacity-75`
                      }`}
                    >
                      {visible ? (
                        <Check className="w-3 h-3 shrink-0" />
                      ) : (
                        <Plus className="w-3 h-3 shrink-0 text-amber-400" />
                      )}
                      <span>{item.label}</span>
                      <span className="text-[10px] opacity-70">
                        {visible ? 'Visible' : 'Add'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. POWER FILTERS (🎛️) & CLEAN ENGLISH-ONLY QUIZ DRAWER
         ==================================================================== */}
      {showFilterDrawer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="fixed inset-0" onClick={() => setShowFilterDrawer(false)} />
          <div
            className={`relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-5 ${theme.drawer}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="font-bold text-base flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                Power Filters & Quiz
              </div>
              <button
                onClick={() => setShowFilterDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Instant Search */}
            <div className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl border ${theme.input}`}>
              <Search className={`w-4 h-4 shrink-0 ${theme.muted}`} />
              <input
                type="text"
                value={rawSearch}
                onChange={(e) => setRawSearch(e.target.value)}
                placeholder="Search #ID, word, meaning, trick..."
                className="w-full bg-transparent outline-none text-sm"
              />
              {rawSearch && (
                <button
                  onClick={() => {
                    setRawSearch('');
                    setSearchQuery('');
                  }}
                  className="p-0.5 cursor-pointer"
                >
                  <X className="w-4 h-4 opacity-70" />
                </button>
              )}
            </div>

            {/* Folder & Category Pills */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                Folder & Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {folderOptions.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => {
                      updatePrefs({ activeFolder: opt.key, activeSet: 0 });
                      setCurrentIdx(0);
                      setIsFlipped(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
                      prefs.activeFolder === opt.key
                        ? 'bg-amber-500 text-black'
                        : theme.subtleBg
                    }`}
                  >
                    {opt.label}{' '}
                    <span className="bb-mono opacity-75">({opt.count.toLocaleString()})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                Status Filter
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['ALL', 'All'],
                    ['UNLEARNED', 'Unlearned Only'],
                    ['MASTERED', '🟢 Mastered Only'],
                    ['WEAK', '🔴 Weak Only'],
                    ['SAVED', '🔖 Saved Only'],
                    ['HAS_TRICK', 'Has Trick 💡 Only'],
                  ] as [StatusFilter, string][]
                ).map(([st, label]) => (
                  <button
                    key={st}
                    onClick={() => {
                      updatePrefs({ statusFilter: st });
                      setCurrentIdx(0);
                      setIsFlipped(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
                      prefs.statusFilter === st ? 'bg-emerald-500 text-black' : theme.subtleBg
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Study Direction (Normal / Reverse / Mixed Random) */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                Study Direction
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['NORMAL', 'Word → Mean'],
                    ['REVERSE', 'Mean → Word'],
                    ['MIXED', '🔀 Mixed'],
                  ] as [OrientationMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => {
                      updatePrefs({ orientation: mode });
                      setIsFlipped(false);
                    }}
                    className={`py-2 rounded-xl text-[11px] font-bold cursor-pointer ${
                      prefs.orientation === mode ? 'bg-amber-500 text-black' : theme.subtleBg
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom ID Range (From #___ to #___) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                  Custom ID Range
                </label>
                {(idRangeFrom || idRangeTo) && (
                  <button
                    onClick={() => {
                      setIdRangeFrom('');
                      setIdRangeTo('');
                      setCurrentIdx(0);
                    }}
                    className="text-[11px] font-bold text-amber-400 cursor-pointer"
                  >
                    Clear Range
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={idRangeFrom}
                  onChange={(e) => {
                    setIdRangeFrom(e.target.value.replace(/[^0-9]/g, ''));
                    setCurrentIdx(0);
                  }}
                  placeholder="From # (e.g. 1)"
                  className={`px-3 py-2 rounded-xl text-xs bb-mono border outline-none ${theme.input}`}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={idRangeTo}
                  onChange={(e) => {
                    setIdRangeTo(e.target.value.replace(/[^0-9]/g, ''));
                    setCurrentIdx(0);
                  }}
                  placeholder="To # (e.g. 250)"
                  className={`px-3 py-2 rounded-xl text-xs bb-mono border outline-none ${theme.input}`}
                />
              </div>
            </div>

            {/* 50-Card Micro-Sets */}
            {microSets.length > 1 && (
              <div className="space-y-1.5">
                <label className={`text-[11px] font-bold uppercase tracking-wider ${theme.muted}`}>
                  Micro-Sets ({activeFolderMeta.label})
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto bb-no-scrollbar">
                  <button
                    onClick={() => {
                      updatePrefs({ activeSet: 0 });
                      setCurrentIdx(0);
                      setIsFlipped(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                      prefs.activeSet === 0 ? 'bg-amber-500 text-black' : theme.subtleBg
                    }`}
                  >
                    All ({folderCards.length})
                  </button>
                  {microSets.map((ms) => (
                    <button
                      key={ms.idx}
                      onClick={() => {
                        updatePrefs({ activeSet: ms.idx });
                        setCurrentIdx(0);
                        setIsFlipped(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
                        prefs.activeSet === ms.idx ? 'bg-amber-500 text-black' : theme.subtleBg
                      }`}
                    >
                      {ms.label}{' '}
                      <span className="opacity-70 bb-mono">
                        ({ms.mastered}/{ms.total})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Order (Sequential vs Shuffle), Clear Filters & Reset Progress */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  triggerHaptic(15);
                  setIsShuffled(false);
                  setCurrentIdx(0);
                }}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                  !isShuffled ? 'bg-amber-500 text-black' : theme.subtleBg
                }`}
              >
                Sequential (#ID)
              </button>
              <button
                onClick={() => {
                  triggerHaptic(15);
                  setIsShuffled(true);
                  setShuffleSeed((s) => s + 1);
                  setCurrentIdx(0);
                  setIsFlipped(false);
                  showToast('Deck shuffled 🔀', 'info');
                }}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  isShuffled
                    ? 'bg-indigo-500 text-white'
                    : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                Shuffle 🔀
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setRawSearch('');
                  setSearchQuery('');
                  setIdRangeFrom('');
                  setIdRangeTo('');
                  setIsShuffled(false);
                  updatePrefs({ activeSet: 0, statusFilter: 'ALL' });
                  setCurrentIdx(0);
                }}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${theme.subtleBg}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Filters
              </button>
              <button
                onClick={() => {
                  setShowFilterDrawer(false);
                  setShowResetProgressConfirm(true);
                }}
                className="py-2 rounded-xl text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/25 cursor-pointer"
              >
                Reset Progress
              </button>
            </div>

            {/* ================= ⚡ CLEAN ENGLISH-ONLY QUIZ BUILDER ================= */}
            <div className={`pt-4 mt-1 border-t space-y-3 ${theme.border}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-sm text-amber-400">
                  <Zap className="w-4 h-4" />
                  ⚡ English-Only Quiz
                </div>
                <span className={`bb-mono text-[11px] ${theme.muted}`}>
                  {effectiveQuizCount} Qs ready
                </span>
              </div>

              {/* Source Filter */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-semibold ${theme.muted}`}>Source</label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['SAVED', `🔖 Saved (${quizPools.SAVED.length})`],
                      ['WEAK', `🔴 Weak (${quizPools.WEAK.length})`],
                      ['CURRENT', `${activeFolderMeta.label} (${quizPools.CURRENT.length})`],
                      ['UNLEARNED', `Unlearned (${quizPools.UNLEARNED.length})`],
                    ] as [QuizSource, string][]
                  ).map(([src, label]) => (
                    <button
                      key={src}
                      onClick={() => setQuizSource(src)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold cursor-pointer ${
                        quizSource === src ? 'bg-amber-500 text-black' : theme.subtleBg
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Count */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-semibold ${theme.muted}`}>
                  Questions (max {activeQuizPool.length})
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[5, 10, 20, 30, 50].map((cnt) => (
                    <button
                      key={cnt}
                      onClick={() => setQuizCount(cnt)}
                      className={`py-1.5 rounded-xl text-xs font-bold bb-mono cursor-pointer ${
                        quizCount === cnt ? 'bg-emerald-500 text-black' : theme.subtleBg
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Timer */}
              <div className="space-y-1.5">
                <label className={`text-[11px] font-semibold ${theme.muted}`}>Timer</label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    [0, '∞'],
                    [1, '1m'],
                    [2, '2m'],
                    [5, '5m'],
                    [10, '10m'],
                  ].map(([mins, label]) => (
                    <button
                      key={String(mins)}
                      onClick={() => setQuizTimerMins(Number(mins))}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                        quizTimerMins === Number(mins) ? 'bg-indigo-500 text-white' : theme.subtleBg
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={startQuiz}
                disabled={effectiveQuizCount === 0}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition-transform disabled:opacity-35 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Start English-Only Quiz ({effectiveQuizCount} Qs)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          6. CLEAN ENGLISH-ONLY QUIZ OVERLAY (WITH QUESTION PALETTE & FILTERS)
         ==================================================================== */}
      {quizSession && (
        <div className={`fixed inset-0 z-50 flex flex-col h-[100dvh] overflow-hidden ${theme.canvas}`}>
          {!quizSession.finished ? (
            (() => {
              const q = quizSession.questions[quizSession.currentIndex];
              const chosenIdx = quizSession.answers[quizSession.currentIndex];
              const isAnswered = chosenIdx !== null;
              const scoreSoFar = quizSession.answers.reduce<number>(
                (acc, ans, idx) =>
                  ans !== null && ans === quizSession.questions[idx].correctIndex ? acc + 1 : acc,
                0
              );

              const paletteIndices = quizSession.questions
                .map((item, idx) => ({ item, idx, ans: quizSession.answers[idx] }))
                .filter(({ item, ans }) => {
                  if (quizPaletteFilter === 'WRONG') {
                    return ans !== null && ans !== item.correctIndex;
                  }
                  if (quizPaletteFilter === 'SAVED') {
                    return savedIds.has(item.card.id);
                  }
                  return true;
                });

              return (
                <>
                  {/* Quiz Top Bar */}
                  <div
                    className={`shrink-0 h-12 px-3 sm:px-5 flex items-center justify-between border-b ${theme.topBar}`}
                  >
                    <button
                      onClick={() => setQuizSession(null)}
                      className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                      aria-label="Exit Quiz"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="bb-mono text-xs font-bold">
                      Q {quizSession.currentIndex + 1} / {quizSession.questions.length}
                    </div>

                    <div className="flex items-center gap-2 bb-mono text-xs font-bold">
                      <span className="text-emerald-400">✓ {scoreSoFar}</span>
                      <span
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-lg ${
                          quizSession.timerMinutes > 0 && quizSession.secondsLeft <= 15
                            ? 'bg-red-500/20 text-red-400'
                            : theme.subtleBg
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {quizSession.timerMinutes > 0 ? formatClock(quizSession.secondsLeft) : '∞'}
                      </span>
                    </div>
                  </div>

                  {/* Compact Question Palette (1, 2, 3...) + Filter (All / Wrong / Saved) */}
                  <div className={`shrink-0 px-3 sm:px-5 py-2 border-b space-y-1.5 ${theme.border}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {(['ALL', 'WRONG', 'SAVED'] as QuizPaletteFilter[]).map((pf) => (
                          <button
                            key={pf}
                            onClick={() => setQuizPaletteFilter(pf)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                              quizPaletteFilter === pf ? 'bg-amber-500 text-black' : theme.subtleBg
                            }`}
                          >
                            {pf === 'ALL' ? 'All' : pf === 'WRONG' ? 'Wrong' : 'Saved 🔖'}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={() =>
                          setQuizSession((prev) => (prev ? { ...prev, finished: true } : prev))
                        }
                        className="text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer"
                      >
                        Submit Quiz
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto bb-no-scrollbar pb-0.5">
                      {paletteIndices.length === 0 ? (
                        <span className={`text-[11px] ${theme.muted}`}>
                          No questions in this filter yet.
                        </span>
                      ) : (
                        paletteIndices.map(({ item, idx, ans }) => {
                          const isCurr = idx === quizSession.currentIndex;
                          let cls = theme.subtleBg;
                          if (ans !== null) {
                            cls =
                              ans === item.correctIndex
                                ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                                : 'bg-red-500/25 text-red-300 border-red-500/40';
                          }
                          return (
                            <button
                              key={idx}
                              onClick={() =>
                                setQuizSession((prev) =>
                                  prev ? { ...prev, currentIndex: idx } : prev
                                )
                              }
                              className={`w-7 h-7 shrink-0 rounded-lg bb-mono text-[11px] font-bold border transition-all cursor-pointer ${cls} ${
                                isCurr ? 'ring-2 ring-amber-400 border-amber-400' : 'border-transparent'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Quiz Question Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-4 max-w-xl w-full mx-auto space-y-4">
                    <div className={`rounded-3xl p-5 space-y-2 ${theme.card}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadge(
                              q.card.category
                            )}`}
                          >
                            {q.card.category}
                          </span>
                          <span className={`bb-mono text-xs ${theme.muted}`}>#{q.card.id}</span>
                        </div>
                        <button
                          onClick={() => speakText(q.card.word, prefs.speakRate)}
                          className={`p-1.5 rounded-lg cursor-pointer ${theme.muted}`}
                          title="Pronounce"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div
                        className="font-bold whitespace-pre-wrap break-words pt-1"
                        style={{ fontSize: `${quizWordPx}px` }}
                      >
                        {q.promptEnglish}
                      </div>
                    </div>

                    {/* 4 Crisp English-Only Options */}
                    <div className="space-y-2.5">
                      {q.options.map((opt, oIdx) => {
                        let style = `${theme.card} hover:border-amber-400/60`;
                        if (isAnswered) {
                          if (oIdx === q.correctIndex) {
                            style = 'bg-emerald-500/20 border border-emerald-500 text-emerald-300';
                          } else if (oIdx === chosenIdx) {
                            style = 'bg-red-500/20 border border-red-500 text-red-300';
                          } else {
                            style = `${theme.card} opacity-45`;
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            disabled={isAnswered}
                            onClick={() => {
                              triggerHaptic(15);
                              setQuizSession((prev) => {
                                if (!prev) return prev;
                                const nextAns = prev.answers.slice();
                                nextAns[prev.currentIndex] = oIdx;
                                return { ...prev, answers: nextAns };
                              });
                            }}
                            style={{ fontSize: `${quizOptionPx}px` }}
                            className={`w-full text-left p-3.5 rounded-2xl font-medium whitespace-pre-wrap break-words transition-all cursor-pointer ${style}`}
                          >
                            <span className="bb-mono font-bold mr-2 opacity-60">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {/* Full Original Meaning + Trick + Save to Weak/Saved Reveal After Answering */}
                    {isAnswered && (
                      <div className="space-y-2.5 pt-1">
                        <div className={`rounded-2xl p-3.5 border space-y-2 ${theme.extraBox}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-bold text-[11px] uppercase ${theme.muted}`}>
                              📖 Full Meaning
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => toggleSave(q.card.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                  savedIds.has(q.card.id)
                                    ? 'bg-amber-500 text-black'
                                    : 'bg-amber-500/15 text-amber-400'
                                }`}
                              >
                                <Bookmark
                                  className="w-3 h-3"
                                  fill={savedIds.has(q.card.id) ? 'currentColor' : 'none'}
                                />
                                {savedIds.has(q.card.id) ? 'Saved' : 'Save 🔖'}
                              </button>
                              <button
                                onClick={() => toggleWeak(q.card.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                  weakIds.has(q.card.id)
                                    ? 'bg-red-500 text-white'
                                    : 'bg-red-500/15 text-red-400'
                                }`}
                              >
                                <Flag
                                  className="w-3 h-3"
                                  fill={weakIds.has(q.card.id) ? 'currentColor' : 'none'}
                                />
                                {weakIds.has(q.card.id) ? 'Weak' : 'Weak 🔴'}
                              </button>
                            </div>
                          </div>
                          <div
                            className="whitespace-pre-wrap break-words font-medium"
                            style={{ fontSize: `${trickPx}px` }}
                          >
                            {renderSafeText(q.card.meaning, prefs.hideEmojis)}
                          </div>
                        </div>

                        {q.card.trick.trim() !== '' && (
                          <div
                            className={`rounded-2xl p-3.5 border whitespace-pre-wrap break-words ${theme.trickBox}`}
                          >
                            <div className="font-bold text-amber-500 text-[11px] uppercase mb-1">
                              💡 Desi Trick
                            </div>
                            <div className={theme.trickText} style={{ fontSize: `${trickPx}px` }}>
                              {renderSafeText(q.card.trick, prefs.hideEmojis)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quiz Bottom Controls */}
                  <div
                    className="shrink-0 max-w-xl w-full mx-auto px-3 sm:px-5 pt-2 flex items-center gap-2"
                    style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
                  >
                    <button
                      onClick={() => {
                        triggerHaptic(12);
                        setQuizSession((prev) =>
                          prev && prev.currentIndex > 0
                            ? { ...prev, currentIndex: prev.currentIndex - 1 }
                            : prev
                        );
                      }}
                      disabled={quizSession.currentIndex === 0}
                      className={`px-4 py-3.5 rounded-2xl font-bold text-sm disabled:opacity-30 cursor-pointer ${theme.card}`}
                    >
                      ←
                    </button>
                    <button
                      onClick={() => {
                        triggerHaptic(15);
                        if (quizSession.currentIndex + 1 >= quizSession.questions.length) {
                          setQuizSession((prev) => (prev ? { ...prev, finished: true } : prev));
                        } else {
                          setQuizSession((prev) =>
                            prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev
                          );
                        }
                      }}
                      className="flex-1 py-3.5 rounded-2xl bg-amber-500 text-black font-bold text-sm active:scale-95 transition-transform cursor-pointer"
                    >
                      {quizSession.currentIndex + 1 >= quizSession.questions.length
                        ? 'Finish Quiz 🏆'
                        : isAnswered
                        ? 'Next Question →'
                        : 'Skip →'}
                    </button>
                  </div>
                </>
              );
            })()
          ) : (
            /* ================= QUIZ FINAL SCORE & FILTERABLE REVIEW ================= */
            (() => {
              const total = quizSession.questions.length;
              let correct = 0;
              let wrong = 0;
              let unanswered = 0;
              const wrongCards: VocabCard[] = [];

              quizSession.questions.forEach((q, idx) => {
                const ans = quizSession.answers[idx];
                if (ans === null) {
                  unanswered++;
                  wrongCards.push(q.card);
                } else if (ans === q.correctIndex) {
                  correct++;
                } else {
                  wrong++;
                  wrongCards.push(q.card);
                }
              });

              const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

              const reviewList = quizSession.questions
                .map((q, idx) => ({ q, idx, ans: quizSession.answers[idx] }))
                .filter(({ q, ans }) => {
                  if (quizPaletteFilter === 'WRONG') return ans === null || ans !== q.correctIndex;
                  if (quizPaletteFilter === 'SAVED') return savedIds.has(q.card.id);
                  return true;
                });

              return (
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 max-w-xl w-full mx-auto space-y-5">
                  <div className={`rounded-3xl p-6 text-center space-y-3 ${theme.card}`}>
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold">Quiz Complete!</h2>
                    <div className="text-4xl font-black bb-mono text-amber-400">
                      {correct} / {total}
                    </div>
                    <div className="flex items-center justify-center gap-4 text-xs font-semibold">
                      <span className="text-emerald-400">Accuracy: {accuracy}%</span>
                      <span className={theme.muted}>
                        Time: {formatClock(quizSession.elapsedSeconds)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 font-bold">
                        {correct} Correct
                      </div>
                      <div className="p-2.5 rounded-xl bg-red-500/15 text-red-400 font-bold">
                        {wrong} Wrong
                      </div>
                      <div className={`p-2.5 rounded-xl font-bold ${theme.subtleBg}`}>
                        {unanswered} Skipped
                      </div>
                    </div>
                  </div>

                  {wrongCards.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() =>
                          saveMultipleToFolder(
                            wrongCards.map((c) => c.id),
                            'SAVED'
                          )
                        }
                        className="py-3 px-2 rounded-2xl bg-amber-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" fill="currentColor" />
                        Save Wrong ({wrongCards.length})
                      </button>
                      <button
                        onClick={() =>
                          saveMultipleToFolder(
                            wrongCards.map((c) => c.id),
                            'WEAK'
                          )
                        }
                        className="py-3 px-2 rounded-2xl bg-red-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" fill="currentColor" />
                        Add to 🔴 Weak
                      </button>
                    </div>
                  )}

                  {/* Review Filter Pills (All / Wrong / Saved) */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold uppercase tracking-wider ${theme.muted}`}>
                        Review Questions ({reviewList.length})
                      </span>
                      <div className="flex items-center gap-1">
                        {(['ALL', 'WRONG', 'SAVED'] as QuizPaletteFilter[]).map((pf) => (
                          <button
                            key={pf}
                            onClick={() => setQuizPaletteFilter(pf)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              quizPaletteFilter === pf ? 'bg-amber-500 text-black' : theme.subtleBg
                            }`}
                          >
                            {pf === 'ALL' ? 'All' : pf === 'WRONG' ? 'Wrong' : 'Saved 🔖'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {reviewList.map(({ q, idx, ans }) => {
                      const isRight = ans !== null && ans === q.correctIndex;
                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl p-3.5 flex items-start justify-between gap-3 ${theme.card}`}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="font-bold text-sm flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`bb-mono text-[10px] px-1.5 py-0.5 rounded font-bold ${
                                  isRight
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-red-500/20 text-red-400'
                                }`}
                              >
                                Q{idx + 1}
                              </span>
                              <span className={`bb-mono text-xs ${theme.muted}`}>#{q.card.id}</span>
                              <span>{renderSafeText(q.card.word, prefs.hideEmojis)}</span>
                            </div>
                            <div className="text-xs whitespace-pre-wrap break-words opacity-90">
                              {renderSafeText(q.card.meaning, prefs.hideEmojis)}
                            </div>
                            {q.card.trick.trim() !== '' && (
                              <div className="text-[11px] text-amber-400 whitespace-pre-wrap break-words">
                                💡 {renderSafeText(q.card.trick, prefs.hideEmojis)}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              onClick={() => toggleSave(q.card.id)}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                savedIds.has(q.card.id) ? 'text-amber-400' : theme.muted
                              }`}
                            >
                              <Bookmark
                                className="w-4 h-4"
                                fill={savedIds.has(q.card.id) ? 'currentColor' : 'none'}
                              />
                            </button>
                            <button
                              onClick={() => toggleWeak(q.card.id)}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                weakIds.has(q.card.id) ? 'text-red-400' : theme.muted
                              }`}
                            >
                              <Flag
                                className="w-4 h-4"
                                fill={weakIds.has(q.card.id) ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pb-4">
                    <button
                      onClick={startQuiz}
                      className={`py-3 rounded-2xl font-bold text-sm cursor-pointer ${theme.card}`}
                    >
                      Retry Quiz
                    </button>
                    <button
                      onClick={() => setQuizSession(null)}
                      className="py-3 rounded-2xl bg-emerald-500 text-black font-bold text-sm cursor-pointer"
                    >
                      Back to Cards
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ====================================================================
          7. IN-CARD QUICK EDIT MODAL (✏️ TRICK / PERSONAL MEMORY NOTE)
         ==================================================================== */}
      {editingCard && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="fixed inset-0" onClick={() => setEditingCard(null)} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveCardEdit(editingCard);
            }}
            className={`relative z-10 w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 ${theme.drawer}`}
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-amber-400" />
                Quick Edit Card #{editingCard.id}
              </div>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className={`text-[11px] font-bold uppercase ${theme.muted}`}>Word</label>
              <input
                type="text"
                value={editingCard.word}
                onChange={(e) => setEditingCard({ ...editingCard, word: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl text-sm border outline-none ${theme.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-[11px] font-bold uppercase ${theme.muted}`}>Meaning</label>
              <textarea
                rows={2}
                value={editingCard.meaning}
                onChange={(e) => setEditingCard({ ...editingCard, meaning: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl text-sm border outline-none resize-none ${theme.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-amber-400">
                💡 Desi Trick / Personal Memory Note
              </label>
              <textarea
                rows={3}
                autoFocus
                value={editingCard.trick}
                onChange={(e) => setEditingCard({ ...editingCard, trick: e.target.value })}
                placeholder="Add your own hilarious memory trick or note..."
                className={`w-full px-3 py-2 rounded-xl text-sm border outline-none resize-none ${theme.input}`}
              />
            </div>

            <div className="space-y-1">
              <label className={`text-[11px] font-bold uppercase ${theme.muted}`}>📌 Extra</label>
              <textarea
                rows={2}
                value={editingCard.extra}
                onChange={(e) => setEditingCard({ ...editingCard, extra: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl text-sm border outline-none resize-none ${theme.input}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${theme.subtleBg}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-black cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ====================================================================
          8. CLICKABLE 📑 WORD BUBBLE MINI-CARD POPUP
         ==================================================================== */}
      {conceptPreview && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fixed inset-0" onClick={() => setConceptPreview(null)} />
          <div
            className={`relative z-10 w-full max-w-sm max-h-[80dvh] overflow-y-auto rounded-3xl p-5 space-y-3.5 ${theme.drawer}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400">📑 Word Preview</span>
              <button onClick={() => setConceptPreview(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {conceptPreview.exactCard ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadge(
                        conceptPreview.exactCard.category
                      )}`}
                    >
                      {conceptPreview.exactCard.category}
                    </span>
                    <span className={`bb-mono text-xs ${theme.muted}`}>
                      #{conceptPreview.exactCard.id}
                    </span>
                  </div>
                  <button
                    onClick={() => toggleSave(conceptPreview.exactCard!.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      savedIds.has(conceptPreview.exactCard.id) ? 'text-amber-400' : theme.muted
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={savedIds.has(conceptPreview.exactCard.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <div className="text-xl font-bold whitespace-pre-wrap break-words">
                  {renderSafeText(conceptPreview.exactCard.word, prefs.hideEmojis)}
                </div>
                <div className="text-sm whitespace-pre-wrap break-words opacity-90">
                  {renderSafeText(conceptPreview.exactCard.meaning, prefs.hideEmojis)}
                </div>

                {conceptPreview.exactCard.trick.trim() !== '' && (
                  <div
                    className={`rounded-xl p-3 border text-xs whitespace-pre-wrap break-words ${theme.trickBox}`}
                  >
                    <span className="font-bold text-amber-500">💡 </span>
                    <span className={theme.trickText}>
                      {renderSafeText(conceptPreview.exactCard.trick, prefs.hideEmojis)}
                    </span>
                  </div>
                )}

                <button
                  onClick={() => {
                    const targetId = conceptPreview.exactCard!.id;
                    setConceptPreview(null);
                    jumpToCardById(targetId);
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Jump to Card #{conceptPreview.exactCard.id}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="text-lg font-bold">{conceptPreview.term}</div>
                <p className={`text-xs ${theme.muted}`}>
                  No exact headword match found in vocab.json.
                </p>
              </div>
            )}

            {conceptPreview.relatedCards.length > 0 && (
              <div className={`pt-2 border-t space-y-1.5 ${theme.border}`}>
                <div className={`text-[11px] font-bold uppercase ${theme.muted}`}>
                  Related in vocab.json
                </div>
                {conceptPreview.relatedCards.map((rc) => (
                  <button
                    key={rc.id}
                    onClick={() => {
                      setConceptPreview(null);
                      jumpToCardById(rc.id);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${theme.extraBox}`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="truncate">{renderSafeText(rc.word, prefs.hideEmojis)}</span>
                      <span className={`bb-mono text-[10px] ${theme.muted}`}>#{rc.id}</span>
                    </div>
                    <div className={`text-[11px] truncate mt-0.5 ${theme.muted}`}>
                      {renderSafeText(rc.meaning, prefs.hideEmojis)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          9. JUMP-TO-#ID POPOVER (NUMERIC INPUT)
         ==================================================================== */}
      {showJumpModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fixed inset-0" onClick={() => setShowJumpModal(false)} />
          <form
            onSubmit={handleJumpSubmit}
            className={`relative z-10 w-full max-w-xs rounded-2xl p-5 space-y-3.5 ${theme.drawer}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Jump to Card #ID</h3>
              <button
                type="button"
                onClick={() => setShowJumpModal(false)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9#]*"
              autoFocus
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Enter Card #ID (e.g. 1420)"
              className={`w-full px-3 py-2.5 rounded-xl text-sm bb-mono outline-none border ${theme.input}`}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer"
            >
              Jump to Card
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          10. RESET PROGRESS & CLEAR DATA CONFIRMATION MODALS (ZERO window.confirm)
         ==================================================================== */}
      {showResetProgressConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fixed inset-0" onClick={() => setShowResetProgressConfirm(false)} />
          <div className={`relative z-10 w-full max-w-xs rounded-2xl p-5 space-y-4 ${theme.drawer}`}>
            <div className="space-y-1">
              <h3 className="font-bold text-sm text-amber-400">Reset Study Progress?</h3>
              <p className={`text-xs leading-relaxed ${theme.muted}`}>
                This clears your 🟢 Mastered, 🔴 Weak, and 🔖 Saved tags while keeping all imported
                vocab.json cards intact.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowResetProgressConfirm(false)}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${theme.subtleBg}`}
              >
                Cancel
              </button>
              <button
                onClick={handleResetProgressOnly}
                className="py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-black cursor-pointer"
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}

      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fixed inset-0" onClick={() => setShowClearConfirm(false)} />
          <div className={`relative z-10 w-full max-w-xs rounded-2xl p-5 space-y-4 ${theme.drawer}`}>
            <div className="space-y-1">
              <h3 className="font-bold text-sm text-red-400">Clear All Local Data?</h3>
              <p className={`text-xs leading-relaxed ${theme.muted}`}>
                This removes all imported cards, Saved bookmarks, Weak tags, and Mastered progress
                from this browser.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${theme.subtleBg}`}
              >
                Cancel
              </button>
              <button
                onClick={handleClearAllData}
                className="py-2.5 rounded-xl text-xs font-bold bg-red-500 text-white cursor-pointer"
              >
                Yes, Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
