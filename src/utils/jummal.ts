import { Verse, WordAnalysis, AnalysisSummary } from '../types';
import quranData from './quranData';
import { getSurahMetadata } from './surahMetadata';
import { ALL_SURAHS, SurahListItem } from './surahList';
import { ArabicLetterMetadata } from './arabicAlphabet';
export { ALL_SURAHS, type SurahListItem } from './surahList';
export type { ArabicLetterMetadata } from './arabicAlphabet';

// Helper to clean duplicate or redundant "سورة" prefixes from Surah names
export function formatSurahNameClean(rawName: string): string {
  if (!rawName) return '';
  return rawName
    .replace(/^سُورَةُ\s*/g, '')
    .replace(/^سُورَة\s*/g, '')
    .replace(/^سورة\s*/g, '')
    .replace(/سُورَةُ\s*/g, '')
    .replace(/سورة\s*/g, '')
    .trim();
}

// Al-Bunyan Abjad / Jummal Numerical Values for Arabic Characters
export const JUMMAL_MAP: Record<string, number> = {
  'ا': 1, 'أ': 1, 'إ': 1, 'آ': 1, 'ٱ': 1, '\u0670': 1, 'ء': 1, '\u0654': 1,
  'ب': 2,
  'ج': 3,
  'د': 4,
  'ه': 5, 'هـ': 5,
  'و': 6, 'ؤ': 6,
  'ز': 7,
  'ح': 8,
  'ط': 9,
  'ي': 10, 'ى': 10, 'ئ': 10, '\u06CC': 10,
  'ك': 20,
  'ل': 30,
  'م': 40,
  'ن': 50,
  'س': 60,
  'ع': 70,
  'ف': 80,
  'ص': 90,
  'ق': 100,
  'ر': 200,
  'ش': 300,
  'ت': 400, 'ة': 400,
  'ث': 500,
  'خ': 600,
  'ذ': 700,
  'ض': 800,
  'ظ': 900,
  'غ': 1000
};

// Help descriptions for each character and its numerical Jummal value
export const ARABIC_LETTERS_METADATA: ArabicLetterMetadata[] = [
  { char: 'أ', name: 'ألف / همزة (أ، إ، آ، ٱ، ء، ٰ، ـٔ)', value: 1 },
  { char: 'ب', name: 'باء', value: 2 },
  { char: 'ج', name: 'جيم', value: 3 },
  { char: 'د', name: 'دال', value: 4 },
  { char: 'ه', name: 'هاء (هـ/ه)', value: 5 },
  { char: 'و', name: 'واو / همزة على واو (ؤ)', value: 6 },
  { char: 'ز', name: 'زاي', value: 7 },
  { char: 'ح', name: 'حاء', value: 8 },
  { char: 'ط', name: 'طاء', value: 9 },
  { char: 'ي', name: 'ياء / ألف مقصورة / همزة على ياء (ي، ى، ئ)', value: 10 },
  { char: 'ك', name: 'كاف', value: 20 },
  { char: 'ل', name: 'لام', value: 30 },
  { char: 'م', name: 'ميم', value: 40 },
  { char: 'ن', name: 'نون', value: 50 },
  { char: 'س', name: 'سين', value: 60 },
  { char: 'ع', name: 'عين', value: 70 },
  { char: 'ف', name: 'فاء', value: 80 },
  { char: 'ص', name: 'صاد', value: 90 },
  { char: 'ق', name: 'قاف', value: 100 },
  { char: 'ر', name: 'راء', value: 200 },
  { char: 'ش', name: 'شين', value: 300 },
  { char: 'ت', name: 'تاء مفتوحة ومربوطة (ت، ة)', value: 400 },
  { char: 'ث', name: 'ثاء', value: 500 },
  { char: 'خ', name: 'خاء', value: 600 },
  { char: 'ذ', name: 'ذال', value: 700 },
  { char: 'ض', name: 'ضاد', value: 800 },
  { char: 'ظ', name: 'ظاء', value: 900 },
  { char: 'غ', name: 'غين', value: 1000 },
];

/**
 * Strict Regex to remove all Arabic Tashkeel (harakat), Tanween, Shaddah, Sukun, Tatweel,
 * Quranic recitation/pause/stop marks, and non-letter annotations before calculation.
 * Strictly preserves the Dagger Alif (الألف الخنجرية \u0670 / ٰ) as an explicit Alif of value 1.
 * Never duplicates shaddah / doubled consonants (counted strictly once as written in Uthmani script).
 */
export function removeTashkeel(text: string): string {
  if (!text) return '';
  
  // 1. Strip Tatweel / Kashida (\u0640)
  let clean = text.replace(/[\u0640\u06E4]/g, '');
  
  // 2. Strip Tashkeel (harakat: fatha, damma, kasra, sukun, shaddah \u0651, maddah above \u0653, hamza below \u0655, etc.)
  // Range \u064B-\u0653 and \u0655-\u065F (includes Tanween, Harakat, Sukun, Shaddah)
  // Note: \u0670 (Dagger Alif / ألف خنجرية) and \u0654 (Uthmani Hamza above / همزة فوق التطويل ـٔ) are deliberately preserved as value 1
  clean = clean.replace(/[\u064B-\u0653\u0655-\u065F]/g, '');
  
  // 3. Strip Quranic recitation, stop/pause marks, small high/low letters (\u06D6-\u06ED)
  clean = clean.replace(/[\u06D6-\u06ED]/g, '');
  
  // 4. Strip extended Quranic annotations and vowel signs (\u08D4-\u08E1, \u08E3-\u08FF)
  clean = clean.replace(/[\u08D4-\u08E1\u08E3-\u08FF]/g, '');

  // 5. Strip Quranic symbols like Sajdah, Ayah end signs, Rub El Hizb (\u06DE, \u06DD, \u06E9, \uFD3E, \uFD3F, \uFDFD)
  clean = clean.replace(/[\u06DE\u06DD\u06E9\uFD3E\uFD3F\uFDFD]/g, '');
  
  return clean;
}

/**
 * Strict text cleaner and normalizer (cleanText / normalizeArabicText / cleanForCalculations).
 * Applies strict Regex removing all tashkeel, tanween, tatweel, punctuation, and non-letter annotations.
 * Counts strictly written Uthmani letters (Dagger Alif = 1, shaddah counted once without doubling).
 */
export function cleanText(text: string): string {
  if (!text) return '';
  // First remove standard tashkeel & diacritics
  const withoutTashkeel = removeTashkeel(text);
  
  // Keep only letters recognized in standard Jummal calculation (\u0621-\u064A and \u0671 \u0670) or spaces/newlines
  let clean = '';
  for (let i = 0; i < withoutTashkeel.length; i++) {
    const char = withoutTashkeel[i];
    if (JUMMAL_MAP[char] !== undefined || char === ' ' || char === '\n') {
      clean += char;
    }
  }
  
  // Replace multiple spaces with a single space
  return clean.replace(/\s+/g, ' ').trim();
}

// Aliases for unified text cleaning across components
export const normalizeArabicText = cleanText;
export const cleanForCalculations = cleanText;

/**
 * Manual verse overrides have been removed to enforce a single unified,
 * peer-reviewable Uthmani automatic calculation across all 6,236 verses
 * (without shaddah doubling, with dagger alif = 1, Uthmani hamza above \u0654 = 1, taa marbuta = 400).
 * Grand Quran total (excluding repeated Bismillahs): 24,317,459.
 */
export const SPECIAL_VERSE_OVERRIDES: Record<string, number> = {};

/**
 * Retained for API compatibility; returns null so every verse is computed
 * strictly from its drawn Uthmani letters without manual exceptions.
 */
export function getSpecialVerseJummal(
  _surahId?: number | string | null,
  _verseNum?: number | string | null,
  _cleanTextStr?: string
): number | null {
  return null;
}

/**
 * Simple normalization helper keeping only core Arabic alphabet characters (ا to ي).
 * Strips all diacritics, dagger alifs, recitation glyphs, tatweel and spaces.
 */
function cleanSimpleArabic(w: string): string {
  if (!w) return '';
  const normalized = w.trim();
  let clean = '';
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    if (char === 'أ' || char === 'إ' || char === 'آ' || char === 'ٱ' || char === 'ء') {
      clean += 'ا';
    } else if (char === 'ة') {
      clean += 'ة';
    } else if (char === 'ى' || char === '\u06CC') {
      clean += 'ي';
    } else if (char === '\u0640' || char === 'ـ') {
      // Skip tatweel
    } else if (char >= 'ا' && char <= 'ي' || char === 'ة') {
      clean += char;
    }
  }
  return clean;
}

/**
 * Removes standard introductory Bismillah if present.
 * Uses a diacritic-and-orthography-insensitive word match.
 */
export function stripBismillah(text: string): string {
  if (!text) return '';
  let trimmed = text.trim();
  
  // Remove Unicode Bismillah glyph if present
  trimmed = trimmed.replace(/\uFDFD/g, '').trim();

  // Strip standard "بسم الله الرحمن الرحيم" or Unicode inside parentheses
  trimmed = trimmed.replace(/^\s*[\(\{\[﴿\uFD3E][\s\u200B]*(?:بسم\s+الله\s+الرحمن\s+الرحيم|﷽)[\s\u200B]*[\)\}\]﴾\uFD3F]\s*/, '').trim();

  function cleanSimpleArabicChar(char: string): string {
    if (char === 'أ' || char === 'إ' || char === 'آ' || char === 'ٱ' || char === 'ء' || char === '\u0670') {
      return 'ا';
    } else if (char === 'ة') {
      return 'ه';
    } else if (char === 'ى' || char === '\u06CC') {
      return 'ي';
    } else if (char === '\u0640' || char === 'ـ') {
      return ''; // Skip tatweel
    } else if (char >= 'ا' && char <= 'ي') {
      return char;
    }
    return '';
  }

  let changed = true;
  while (changed) {
    changed = false;
    const mapping: { originalIndex: number; char: string; norm: string }[] = [];
    let normalizedStr = '';
    
    for (let i = 0; i < trimmed.length; i++) {
      const char = trimmed[i];
      const norm = cleanSimpleArabicChar(char);
      if (norm) {
        mapping.push({ originalIndex: i, char, norm });
        normalizedStr += norm;
      }
    }
    
    // Only strip a complete Bismillah phrase so verse words like «ٱلرَّحْمَٰنُ» (55:1)
    // or «ٱلرَّحْمَٰنِ ٱلرَّحِيمِ» (1:3) are never erased.
    const targets = [
      { key: 'بسماللهالرحمانالرحيم', len: 20 },
      { key: 'بسماللهالرحمنالرحيم', len: 19 }
    ];
    
    const matched = targets.find(t => normalizedStr.startsWith(t.key));
    if (matched) {
      const lastMappedEntry = mapping[matched.len - 1];
      if (lastMappedEntry) {
        trimmed = trimmed.substring(lastMappedEntry.originalIndex + 1).trim();
        // Remove leading spaces, diacritics, recitation marks, tatweel, and punctuation
        trimmed = trimmed.replace(/^[\s\u200B\u00A0\u064B-\u065F\u0670\u06D6-\u06ED،,؛;.:\-–—_/\\*+=~﴿﴾()[\]{}]+/g, '').trim();
        changed = true;
      }
    }
  }

  return trimmed;
}

export interface NooraniSurah {
  id: number;
  name: string;
  letters: string;
  keyValue: number;
  digitalRoot: number;
}

export const NOORANI_SURAHS: NooraniSurah[] = [
  { id: 2, name: 'البقرة (Al-Baqarah)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 3, name: 'آل عمران (Ali Imran)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 7, name: 'الأعراف (Al-Araf)', letters: 'المص', keyValue: 161, digitalRoot: 8 },
  { id: 10, name: 'يونس (Yunus)', letters: 'الر', keyValue: 231, digitalRoot: 6 },
  { id: 11, name: 'هود (Hud)', letters: 'الر', keyValue: 231, digitalRoot: 6 },
  { id: 12, name: 'يوسف (Yusuf)', letters: 'الر', keyValue: 231, digitalRoot: 6 },
  { id: 13, name: 'الرعد (Ar-Rad)', letters: 'المر', keyValue: 271, digitalRoot: 1 },
  { id: 14, name: 'إبراهيم (Ibrahim)', letters: 'الر', keyValue: 231, digitalRoot: 6 },
  { id: 15, name: 'الحجر (Al-Hijr)', letters: 'الر', keyValue: 231, digitalRoot: 6 },
  { id: 19, name: 'مريم (Maryam)', letters: 'كهيعص', keyValue: 195, digitalRoot: 6 },
  { id: 20, name: 'طه (Taha)', letters: 'طه', keyValue: 14, digitalRoot: 5 },
  { id: 26, name: 'الشعراء (Al-Shuara)', letters: 'طسم', keyValue: 109, digitalRoot: 1 },
  { id: 27, name: 'النمل (Al-Naml)', letters: 'طس', keyValue: 69, digitalRoot: 6 },
  { id: 28, name: 'القصص (Al-Qasas)', letters: 'طسم', keyValue: 109, digitalRoot: 1 },
  { id: 29, name: 'العنكبوت (Al-Ankabut)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 30, name: 'الروم (Ar-Rum)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 31, name: 'لقمان (Luqman)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 32, name: 'السجدة (As-Sajdah)', letters: 'الم', keyValue: 71, digitalRoot: 8 },
  { id: 36, name: 'يس (Ya-Sin)', letters: 'يس', keyValue: 70, digitalRoot: 7 },
  { id: 38, name: 'ص (Sad)', letters: 'ص', keyValue: 90, digitalRoot: 9 },
  { id: 40, name: 'غافر (Ghafir)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 41, name: 'فصلت (Fussilat)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 42, name: 'الشورى (Al-Shura)', letters: 'حم / عسق', keyValue: 48, digitalRoot: 3 },
  { id: 43, name: 'الزخرف (Az-Zukhruf)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 44, name: 'الدخان (Ad-Dukhan)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 45, name: 'الجاثية (Al-Jathiyah)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 46, name: 'الأحقاف (Al-Ahqaf)', letters: 'حم', keyValue: 48, digitalRoot: 3 },
  { id: 50, name: 'ق (Qaf)', letters: 'ق', keyValue: 100, digitalRoot: 1 },
  { id: 68, name: 'القلم (Al-Qalam)', letters: 'ن', keyValue: 50, digitalRoot: 5 },
];

/**
 * Represents the unified batch scope for all 29 Noorani Surahs
 */
export const ALL_29_NOORANI_SURAH: NooraniSurah = {
  id: 0,
  name: 'مجموعة السور النورانية (29 سورة)',
  letters: 'نص حكيم قاطع له سر',
  keyValue: 733,
  digitalRoot: 8
};

/**
 * Standard 28-letter Arabic Hijai (Alphabetical / الألفبائي) order values from 1 (ا) to 28 (ي)
 */
export const HIJAI_ORDER_MAP: Record<string, number> = {
  'ا': 1, 'أ': 1, 'إ': 1, 'آ': 1, 'ٱ': 1, '\u0670': 1, 'ء': 1, '\u0654': 1,
  'ب': 2,
  'ت': 3, 'ة': 3,
  'ث': 4,
  'ج': 5,
  'ح': 6,
  'خ': 7,
  'د': 8,
  'ذ': 9,
  'ر': 10,
  'ز': 11,
  'س': 12,
  'ش': 13,
  'ص': 14,
  'ض': 15,
  'ط': 16,
  'ظ': 17,
  'ع': 18,
  'غ': 19,
  'ف': 20,
  'ق': 21,
  'ك': 22,
  'ل': 23,
  'م': 24,
  'ن': 25,
  'ه': 26,
  'و': 27, 'ؤ': 27,
  'ي': 28, 'ى': 28, 'ئ': 28, '\u06CC': 28
};

export interface NooraniHijaiTrack {
  label: string;
  totalValue: number;
  reducedValue: number;
  reductionEquation: string;
  breakdown: string;
}

export interface NooraniHijaiStats {
  totalValue: number;
  reducedValue: number;
  reductionEquation: string;
  breakdown: string;
  tracks?: NooraniHijaiTrack[];
}

function reduceDigitsSimple(num: number): { reduced: number; equation: string } {
  if (!num || isNaN(num) || num <= 0) {
    return { reduced: 0, equation: '0' };
  }
  const val = Math.abs(Math.floor(num));
  if (val <= 9) {
    return { reduced: val, equation: `${val}` };
  }
  const steps: string[] = [`${val}`];
  let current = val;
  while (current > 9) {
    const digits = current.toString().split('').map(d => parseInt(d, 10) || 0);
    const nextVal = digits.reduce((a, b) => a + b, 0);
    steps.push(`${digits.join(' + ')} = ${nextVal}`);
    current = nextVal;
  }
  return { reduced: current, equation: steps.join(' → ') };
}

/**
 * Calculates total and digital-root-reduced values for Noorani opening letters
 * using the 28-letter Arabic Hijai alphabetical order (ا=1 ... ي=28).
 */
export function calculateNooraniHijaiStats(letters: string): NooraniHijaiStats {
  try {
    if (!letters || !letters.trim()) {
      return { totalValue: 0, reducedValue: 0, reductionEquation: '0', breakdown: '' };
    }

    const computeSegment = (segment: string): NooraniHijaiTrack => {
      const cleaned = segment.replace(/[\u0640\s\u064B-\u0653\u0655-\u065F]/g, '');
      const parts: string[] = [];
      let sum = 0;

      for (const ch of cleaned) {
        const val = HIJAI_ORDER_MAP[ch];
        if (val !== undefined) {
          sum += val;
          parts.push(`${ch === 'ه' ? 'هـ' : ch}(${val})`);
        }
      }

      const red = reduceDigitsSimple(sum);
      return {
        label: segment.trim(),
        totalValue: sum,
        reducedValue: red.reduced,
        reductionEquation: red.equation,
        breakdown: parts.length > 0 ? `${parts.join(' + ')} = ${sum}` : '0'
      };
    };

    if (letters.includes('/')) {
      const segments = letters.split('/').map(s => s.trim()).filter(Boolean);
      const tracks = segments.map(computeSegment);
      const totalValue = tracks.reduce((acc, t) => acc + t.totalValue, 0);
      const red = reduceDigitsSimple(totalValue);
      const breakdown = tracks.map(t => `${t.label}: ${t.breakdown} [مختزل: ${t.reducedValue}]`).join(' | ');
      return {
        totalValue,
        reducedValue: red.reduced,
        reductionEquation: red.equation,
        breakdown,
        tracks
      };
    }

    const single = computeSegment(letters);
    return {
      totalValue: single.totalValue,
      reducedValue: single.reducedValue,
      reductionEquation: single.reductionEquation,
      breakdown: single.breakdown
    };
  } catch (err) {
    console.error('Error computing Noorani Hijai stats:', err);
    return { totalValue: 0, reducedValue: 0, reductionEquation: '0', breakdown: '' };
  }
}

/**
 * Batch parses and structures all verses across the 29 Noorani Surahs
 */
let cachedNoorani29Verses: Verse[] | null = null;

export function getNoorani29Verses(): Verse[] {
  if (cachedNoorani29Verses) {
    return cachedNoorani29Verses;
  }
  const nooraniMap = new Map(NOORANI_SURAHS.map(s => [s.id, s]));
  const results: Verse[] = [];
  let seq = 1;

  quranData.forEach(qv => {
    const surah = nooraniMap.get(qv.surahId);
    if (!surah) return;
    let text = qv.text || '';
    if (qv.verseNumber === 1 && qv.surahId !== 1) {
      text = stripBismillah(text);
    }
    const cleanCalculated = cleanForCalculations(text);
    const rawWords = text.split(/\s+/).filter(w => w.length > 0);
    const wordsAnalysis = rawWords.map(w => analyzeWord(w));
    let jummalValue = wordsAnalysis.reduce((s, w) => s + w.jummalValue, 0);

    const specialOverride = getSpecialVerseJummal(qv.surahId, String(qv.verseNumber), cleanCalculated);
    if (specialOverride !== null) {
      jummalValue = specialOverride;
    }

    const letterCount = wordsAnalysis.reduce((s, w) => s + w.letterCount, 0);
    const wordCount = wordsAnalysis.filter(w => w.cleanWord.length > 0).length || rawWords.length;

    results.push({
      id: seq,
      verseIndex: seq,
      verseNumber: String(qv.verseNumber),
      rawText: `${text} (${qv.verseNumber})`,
      text: removeTashkeel(text),
      cleanTextForCalculation: cleanCalculated,
      jummalValue,
      wordCount,
      letterCount,
      words: wordsAnalysis,
      surahId: qv.surahId,
      surahName: surah.name.replace(/\s*\([^)]*\)/g, '').trim(),
    });
    seq++;
  });

  cachedNoorani29Verses = results;
  return results;
}

/**
 * Calculates the Jummal value of a single character.
 */
export function getCharJummal(char: string): number {
  return JUMMAL_MAP[char] || 0;
}

/**
 * Calculates Jummal and statistics for a single word.
 */
export function analyzeWord(word: string): WordAnalysis {
  const cleanWord = cleanForCalculations(word);
  let jummalValue = 0;
  let letterCount = 0;
  
  for (let i = 0; i < cleanWord.length; i++) {
    const char = cleanWord[i];
    if (JUMMAL_MAP[char] !== undefined) {
      jummalValue += JUMMAL_MAP[char];
      letterCount++;
    }
  }
  
  return {
    word,
    cleanWord,
    jummalValue,
    letterCount
  };
}

/**
 * Constructs and fully analyzes Verse[] from a list of verse references (surahId & verseNumber).
 * Preserves the canonical Quranic order and calculates all Jummal, letter counts, word counts, and word details.
 */
export function buildVersesFromReferenceList(
  refs: { surahId: number; verseNumber: number }[]
): Verse[] {
  if (!refs || refs.length === 0) return [];

  const targetKeySet = new Set(refs.map(r => `${r.surahId}_${r.verseNumber}`));
  const matchedQuranVerses = (quranData as any[]).filter(v => targetKeySet.has(`${v.surahId}_${v.verseNumber}`));
  const nooraniMap = new Map(NOORANI_SURAHS.map(s => [s.id, s]));

  const results: Verse[] = [];
  let seq = 1;

  matchedQuranVerses.forEach(qv => {
    let text = qv.text || '';
    if (qv.verseNumber === 1 && qv.surahId !== 1) {
      text = stripBismillah(text);
    }
    const cleanCalculated = cleanForCalculations(text);
    const rawWords = text.split(/\s+/).filter((w: string) => w.length > 0);
    const wordsAnalysis = rawWords.map((w: string) => analyzeWord(w));
    let jummalValue = wordsAnalysis.reduce((s: number, w: any) => s + w.jummalValue, 0);

    const specialOverride = getSpecialVerseJummal(qv.surahId, String(qv.verseNumber), cleanCalculated);
    if (specialOverride !== null) {
      jummalValue = specialOverride;
    }

    const letterCount = wordsAnalysis.reduce((s: number, w: any) => s + w.letterCount, 0);
    const wordCount = wordsAnalysis.filter((w: any) => w.cleanWord.length > 0).length || rawWords.length;
    const surahObj = nooraniMap.get(qv.surahId);
    const surahName = surahObj 
      ? surahObj.name.replace(/\s*\([^)]*\)/g, '').trim() 
      : (qv.surahName || `سورة ${qv.surahId}`);

    results.push({
      id: seq,
      verseIndex: seq,
      verseNumber: String(qv.verseNumber),
      rawText: `${text} (${qv.verseNumber})`,
      text: removeTashkeel(text),
      cleanTextForCalculation: cleanCalculated,
      jummalValue,
      wordCount,
      letterCount,
      words: wordsAnalysis,
      surahId: qv.surahId,
      surahName,
    });
    seq++;
  });

  return results;
}

export interface SurahTotalJummalStats {
  surahId: number;
  totalVerses: number;
  totalWords: number;
  totalLetters: number;
  totalJummal: number;
  jummalReduced: number;
}

const SURAH_JUMMAL_STATS_CACHE = new Map<number, SurahTotalJummalStats>();

/**
 * Calculates and caches the exact total Jummal sum (plus digital root, words, letters, and verses)
 * for any Quranic surah (1–114) using the exact same Uthmani calculation pipeline as the main table.
 */
export function getSurahTotalJummalStats(surahId: number): SurahTotalJummalStats | null {
  if (!surahId || surahId < 1 || surahId > 114) return null;
  const cached = SURAH_JUMMAL_STATS_CACHE.get(surahId);
  if (cached) return cached;

  try {
    const refs = (quranData as any[])
      .filter(v => v.surahId === surahId)
      .map(v => ({ surahId: v.surahId, verseNumber: v.verseNumber }));
    if (refs.length === 0) return null;

    const built = buildVersesFromReferenceList(refs);
    const totalJummal = built.reduce((s, v) => s + v.jummalValue, 0);
    const totalWords = built.reduce((s, v) => s + v.wordCount, 0);
    const totalLetters = built.reduce((s, v) => s + v.letterCount, 0);

    const stats: SurahTotalJummalStats = {
      surahId,
      totalVerses: built.length,
      totalWords,
      totalLetters,
      totalJummal,
      jummalReduced: reduceDigitalRoot(totalJummal),
    };
    SURAH_JUMMAL_STATS_CACHE.set(surahId, stats);
    return stats;
  } catch {
    return null;
  }
}

export interface QuranGrandTotals {
  totalSurahs: number;
  nooraniSurahs: number;
  totalVerses: number;
  totalWords: number;
  totalLetters: number;
  totalJummal: number;
  jummalReduced: number;
  bismillahValue: number;
  repeatedBismillahs: number;
  totalJummalWithRepeatedBismillahs: number;
}

let QURAN_GRAND_TOTALS_CACHE: QuranGrandTotals | null = null;

/**
 * Computes and caches exact grand totals for the entire Quran (114 surahs, 6,236 verses)
 * using the unified Uthmani automatic algorithm (zero manual overrides).
 */
export function getQuranGrandTotals(): QuranGrandTotals | null {
  if (QURAN_GRAND_TOTALS_CACHE) return QURAN_GRAND_TOTALS_CACHE;

  try {
    let totalVerses = 0;
    let totalWords = 0;
    let totalLetters = 0;
    let totalJummal = 0;

    for (let sid = 1; sid <= 114; sid++) {
      const s = getSurahTotalJummalStats(sid);
      if (s) {
        totalVerses += s.totalVerses;
        totalWords += s.totalWords;
        totalLetters += s.totalLetters;
        totalJummal += s.totalJummal;
      }
    }

    const bismillahClean = cleanForCalculations('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');
    const bismillahValue = bismillahClean
      .split(/\s+/)
      .filter(Boolean)
      .reduce((sum, w) => sum + analyzeWord(w).jummalValue, 0);
    const repeatedBismillahs = 112; // Surahs 2..114 except At-Tawbah (9)

    QURAN_GRAND_TOTALS_CACHE = {
      totalSurahs: 114,
      nooraniSurahs: NOORANI_SURAHS.length,
      totalVerses,
      totalWords,
      totalLetters,
      totalJummal,
      jummalReduced: reduceDigitalRoot(totalJummal),
      bismillahValue,
      repeatedBismillahs,
      totalJummalWithRepeatedBismillahs: totalJummal + bismillahValue * repeatedBismillahs,
    };

    return QURAN_GRAND_TOTALS_CACHE;
  } catch {
    return null;
  }
}

/**
 * Processes a block of text and parses it into structured Verse rows based on verse indicators like (1), (2), {1}, [1], etc.
 */
export function parseAndAnalyzeVerses(
  rawBlock: string, 
  separatorType: 'parentheses' | 'curly' | 'auto', 
  excludeBismillah: boolean = true,
  surahId?: number
): Verse[] {
  if (!rawBlock || !rawBlock.trim()) return [];

  // Match verse boundaries e.g., (1) or {2} or [15]
  // Auto detects both () and {}
  let regex = /\s*[\(\{\[﴿\uFD3E\u06DD][\s\u200B]*(?:آية\s+)?([0-9\u0660-\u0669]+)[\s\u200B]*[\)\}\]﴾\uFD3F\u06DD]?\s*/g;
  
  if (separatorType === 'parentheses') {
    regex = /\s*[\(\[](?:آية\s+)?([0-9\u0660-\u0669]+)[\)\]]\s*/g;
  } else if (separatorType === 'curly') {
    regex = /\s*\{([0-9\u0660-\u0669]+)\}\s*/g;
  } else if (separatorType === 'auto') {
    // Check if there are any bracketed numbers in the raw block (ordinary, curly, square, ornate ﴿﴾)
    const bracketedRegex = /[\(\{\[﴿\uFD3E\u06DD][\s\u200B]*(?:آية\s+)?([0-9\u0660-\u0669]+)/;
    const hasBrackets = bracketedRegex.test(rawBlock);
    
    if (!hasBrackets) {
      // Check if there are standalone numbers (e.g., words followed/preceded by numbers representing verse boundaries)
      const hasStandaloneDigits = /(?:\s+|^)([0-9\u0660-\u0669]+)(?:\s+|$)/.test(rawBlock);
      if (hasStandaloneDigits) {
        // Use standalone space-surrounded digits as delimiters
        regex = /\s*(?:^|\s+)([0-9\u0660-\u0669]+)(?:\s+|$)\s*/g;
      } else {
        // If there are no numbers at all, check if there are multiple lines (split on lines!)
        if (rawBlock.includes('\n') && rawBlock.split('\n').filter(l => l.trim().length > 0).length > 1) {
          const lines = rawBlock.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          const verses: Verse[] = [];
          lines.forEach((line, idx) => {
            const vIdx = idx + 1;
            const shouldExclude = excludeBismillah && (vIdx === 1);
            verses.push(createVerseObject(line, vIdx, `${vIdx}`, line, shouldExclude, surahId));
          });
          return verses;
        }
      }
    }
  }

  const verses: Verse[] = [];
  let lastIndex = 0;
  let verseIndex = 1;
  let match;

  // Clone regex to prevent state issues
  const searchRegex = new RegExp(regex.source, regex.flags);

  while ((match = searchRegex.exec(rawBlock)) !== null) {
    const matchIndex = match.index;
    const matchText = match[0];
    const extractedNum = match[1] || `${verseIndex}`; // Fallback if number not parsed

    const rawVerseText = rawBlock.substring(lastIndex, matchIndex).trim();
    if (rawVerseText) {
      // Exclude Bismillah if requested and this is the first parsed verse containing it
      const shouldExclude = excludeBismillah && (verseIndex === 1);
      const verse = createVerseObject(rawVerseText, verseIndex, extractedNum, rawVerseText + " " + matchText, shouldExclude, surahId);
      verses.push(verse);
      verseIndex++;
    }
    lastIndex = searchRegex.lastIndex;
  }

  // Handle any trailing text after the last match
  const remainingText = rawBlock.substring(lastIndex).trim();
  if (remainingText) {
    const numStr = verses.length > 0 ? `+` : "1";
    const shouldExclude = excludeBismillah && (verses.length === 0);
    const verse = createVerseObject(remainingText, verseIndex, numStr, remainingText, shouldExclude, surahId);
    verses.push(verse);
  }

  return verses;
}

function createVerseObject(
  rawText: string, 
  index: number, 
  verseNumber: string, 
  originalMatchText: string, 
  excludeBismillah: boolean = false,
  surahId?: number
): Verse {
  let textWithoutBrackets = rawText; // Text without verse numbers
  if (excludeBismillah || index === 1) {
    textWithoutBrackets = stripBismillah(textWithoutBrackets);
  }
  const cleanCalculated = cleanForCalculations(textWithoutBrackets);
  
  // Split into words
  const rawWords = textWithoutBrackets.split(/\s+/).filter(w => w.length > 0);
  const wordsAnalysis = rawWords.map(w => analyzeWord(w));
  
  // Sum everything up
  let jummalValue = wordsAnalysis.reduce((sum, w) => sum + w.jummalValue, 0);

  // Check special verified overrides (Surah:Verse or text signature)
  const specialOverride = getSpecialVerseJummal(surahId, verseNumber, cleanCalculated);
  if (specialOverride !== null) {
    jummalValue = specialOverride;
  }

  const letterCount = wordsAnalysis.reduce((sum, w) => sum + w.letterCount, 0);
  const wordCount = wordsAnalysis.filter(w => w.cleanWord.length > 0).length || rawWords.length;

  return {
    id: index,
    verseIndex: index,
    verseNumber,
    rawText: originalMatchText,
    text: removeTashkeel(textWithoutBrackets),
    cleanTextForCalculation: cleanCalculated,
    jummalValue,
    wordCount,
    letterCount,
    words: wordsAnalysis
  };
}

/**
 * Compiles aggregated analytics and check keys (Mizan 8, Mizan 3, etc.)
 */
export function calculateSummary(verses: Verse[]): AnalysisSummary {
  let totalWords = 0;
  let totalLetters = 0;
  let totalJummal = 0;
  let mizan8Count = 0;
  let mizan3Count = 0;
  let mizan6Count = 0;

  verses.forEach(v => {
    totalWords += v.wordCount;
    totalLetters += v.letterCount;
    totalJummal += v.jummalValue;

    // Check custom mathematical scales/modulos
    // Mizan 8 - Al-Bunyan Balance: if Jummal modulo 8 is 0, or sum of digits reduces to 8
    if (v.jummalValue % 8 === 0) {
      mizan8Count++;
    }
    // Mizan 3 - Key of Stability/Faith
    if (v.jummalValue % 3 === 0) {
      mizan3Count++;
    }
    // Mizan 6 - Key of Trial/Movement
    if (v.jummalValue % 6 === 0) {
      mizan6Count++;
    }
  });

  return {
    totalVerses: verses.length,
    totalWords,
    totalLetters,
    totalJummal,
    mizan8Count,
    mizan3Count,
    mizan6Count
  };
}

/**
 * Summatic digital root reducer (e.g. 1296 -> 1+2+9+6 = 18 -> 1+8 = 9)
 */
export function reduceDigitalRoot(num: number): number {
  if (num === undefined || num === null || isNaN(num) || num === 0) return 0;
  let working = Math.abs(Math.floor(num));
  if (working === 0) return 0;
  while (working > 9) {
    working = working.toString().split('').reduce((sum, char) => {
      const val = parseInt(char, 10);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }
  return working;
}

/**
 * Advanced Arabic text orthography normalization for bulletproof searching in Quranic scripts
 */
export function normalizeArabicForSearch(text: string): string {
  if (!text) return '';
  let normalized = text.trim();
  
  // 1. Remove zero-width spaces, hair spaces, joiners, direction marks, and BOM
  normalized = normalized.replace(/[\u2000-\u200F\u2028-\u202F\u205F-\u206F\uFEFF]/g, '');

  // 2. Remove tatweel (ـ)
  normalized = normalized.replace(/\u0640/g, '');

  // 2b. Preserve mid-word small Yeh (\u06E6) as standard Yeh for search only (e.g. إِبْرَٰهِۦمَ -> ابراهيم)
  // while leaving trailing صلة (\u06E6 at end of word like رَبِّهِۦ) to be stripped cleanly
  normalized = normalized.replace(/\u06E6(?=[\u0621-\u064A])/g, 'ي');
  
  // 3. Strip standard diacritics / Harakat and recitation marks
  normalized = normalized.replace(/[\u064B-\u065F\u0610-\u061A\u06D6-\u06ED]/g, '');
  
  // 4. Handle dagger alif (superscript Alif \u0670) smartly:
  // - If preceded by Alef Maksura "ىٰ", keep it as "ى" (which normalizes to "ي") and do not add an extra "ا".
  // - If preceded by Ya "يٰ", convert to "يا".
  // - Otherwise, map to standard Alif "ا".
  normalized = normalized.replace(/\u0649\u0670/g, 'ى');
  normalized = normalized.replace(/\u064A\u0670/g, 'يا');
  normalized = normalized.replace(/\u0670/g, 'ا');

  // 5. Normalize all Alifs and Hamza variants (آ, أ, إ, ٱ, ء, ؤ, ئ) to standard Alif (ا)
  normalized = normalized.replace(/[\u0622\u0623\u0625\u0671\u0621\u0624\u0626]/g, 'ا');
  
  // Collapse double Alifs "اا+" to a single "ا"
  normalized = normalized.replace(/ا+/g, 'ا');

  // 6. Normalize Farsi/Urdu characters to standard Arabic
  normalized = normalized.replace(/\u06CC/g, 'ي'); // Farsi Yeh
  normalized = normalized.replace(/\u06A9/g, 'ك'); // Farsi Keheh

  // 7. Map Alef Maksura (ى) to Arabic Yeh (ي)
  normalized = normalized.replace(/\u0649/g, 'ي');
  
  // 8. Map Taa Marbuta (ة) to Ha (ه)
  normalized = normalized.replace(/\u0629/g, 'ه');

  // 9. Equate common demonstrative pronouns that have spelling variants
  normalized = normalized.replace(/هذا/g, 'هاذا');
  normalized = normalized.replace(/هذه/g, 'هاذه');
  normalized = normalized.replace(/هذين/g, 'هاذين');
  normalized = normalized.replace(/هذان/g, 'هاذان');
  normalized = normalized.replace(/هؤلاء/g, 'هاولاء');
  normalized = normalized.replace(/ذلك/g, 'ذالك');

  // 10. Equate Rahman/Rahmaan variants so that search works seamlessly
  normalized = normalized.replace(/الرحمان/g, 'الرحمن');
  normalized = normalized.replace(/رحمان/g, 'رحمن');

  // 11. Equate Samawat/Samawaat variants so that search works seamlessly
  normalized = normalized.replace(/السموات/g, 'السماوات');
  normalized = normalized.replace(/سموات/g, 'سماوات');
  
  return normalized;
}

function escapeSearchRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenizeNormalizedForSearch(normText: string): string[] {
  return normText
    .replace(/[.,،؛:!?()[\]{}«»"'﴾﴿\-–—_/\\]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export type ArabicSearchMode = 'smart' | 'exact' | 'contains';

/**
 * Builds an Arabic Quranic word-level regex according to the chosen mode:
 * - 'exact': strict word-boundary match with legitimate proclitics/enclitics only.
 * - 'smart': strict for 1-2 letter words (so "رب" excludes "واشربي" and "وقربناه"),
 *   and full Arabic morphological stem affixes for 3+ letter words (so "ذكر" matches
 *   "ذكر / واذكر / يذكر / يتذكرون" and "رحم" matches "رحمت / رحمتنا / ورحمة / الرحمن / بالرحمن / للرحمن",
 *   while still filtering unrelated words like "مصر" vs "مصروفا / مصرفا / بمصرخكم").
 */
function buildArabicWordPattern(normToken: string, mode: ArabicSearchMode = 'smart'): RegExp {
  const escaped = escapeSearchRegex(normToken);
  const useStrict = mode === 'exact' || normToken.length <= 2;

  if (useStrict) {
    const prefixRegex = '(?:ولل|فلل|وال|فال|بال|كال|فو|او|اف|وب|فب|وك|فك|ول|فل|ال|لل|يا|و|ف|ب|ك|ل)?';
    const suffixRegex = '(?:كما|هما|ا|ان|ين|ون|ات|ه|ها|هم|هن|كم|كن|نا|ي|ك)?';

    // Definite-article words preceded by preposition لِ drop their Alif (e.g. الرحمن -> للرحمن)
    if (normToken.startsWith('ال') && normToken.length > 3) {
      const withoutAl = escapeSearchRegex(normToken.slice(2));
      return new RegExp(`^(?:(?:${prefixRegex}${escaped})|(?:(?:و|ف)?لل${withoutAl}))${suffixRegex}$`);
    }

    // Attached Uthmani vocative before Alif collapses two Alifs (e.g. يَٰٓإِبْرَٰهِيمُ -> يابراهيم)
    if (normToken.startsWith('ا') && normToken.length > 3) {
      return new RegExp(`^(?:${prefixRegex}|ي)${escaped}${suffixRegex}$`);
    }

    return new RegExp(`^${prefixRegex}${escaped}${suffixRegex}$`);
  }

  // Smart morphological stem pattern for 3+ letter words/roots
  const smartPrefixRegex =
    '(?:وليت|فليت|وليس|فليس|والت|فالت|بالت|كالت|والم|فالم|بالم|كالم|وللم|فللم|' +
    'فست|وست|فسي|وسي|فسن|وسن|ولل|فلل|وال|فال|بال|كال|ولي|فلي|ولت|فلت|ولن|فلن|' +
    'يت|تت|نت|ات|لت|لي|لن|سي|ست|سن|الت|للت|للم|الم|فو|او|اف|وب|فب|وك|فك|' +
    'ول|فل|وا|فا|با|كا|لا|وي|في|وت|فت|ون|فن|ال|لل|يا|وم|فم|بم|كم|لم|' +
    'و|ف|ب|ك|ل|ي|ت|ن|ا|م)?';

  const smartSuffixRegex =
    '(?:ونها|ونهم|ونكم|ونهن|ونه|وني|ناها|ناهم|ناكم|ناهن|ناهم|تكما|تهما|تكم|تكن|تهم|تهن|تنا|تما|' +
    'وها|وهم|وكم|وهن|ونا|وه|وا|يها|يهم|يكم|يهن|ينا|يه|انا|اني|تم|تن|تي|تك|ته|ت|' +
    'نها|نهم|نكم|نكن|نه|ني|ان|ين|ون|ات|كما|هما|هم|هن|كم|كن|نا|ها|ه|ا|ي|ك|ن|و)?';

  if (normToken.startsWith('ال') && normToken.length > 3) {
    const withoutAl = escapeSearchRegex(normToken.slice(2));
    return new RegExp(`^(?:(?:${smartPrefixRegex}${escaped})|(?:(?:و|ف)?لل${withoutAl}))${smartSuffixRegex}$`);
  }

  if (normToken.startsWith('ا') && normToken.length > 3) {
    return new RegExp(`^(?:${smartPrefixRegex}|ي)${escaped}${smartSuffixRegex}$`);
  }

  return new RegExp(`^${smartPrefixRegex}${escaped}${smartSuffixRegex}$`);
}

/**
 * Intelligent Arabic Quranic search matching supporting three modes:
 * - 'smart' (default): accurate for short words like "رب" (19 verses in Maryam, no "واشربي"/"وقربناه")
 *   AND full morphological matching for roots like "ذكر" (7 verses) and "رحم" (20 verses without Bismillah).
 * - 'exact': strict word-boundary matching with proclitics/enclitics only.
 * - 'contains': broad normalized substring containment.
 */
export function matchArabicSearchQuery(
  verseText: string,
  rawQuery: string,
  mode: ArabicSearchMode = 'smart'
): boolean {
  if (!verseText || !rawQuery) return false;
  const normVerse = normalizeArabicForSearch(verseText);
  const normQuery = normalizeArabicForSearch(rawQuery);
  if (!normQuery) return true;

  // Broad substring mode (root / partial containment)
  if (mode === 'contains') {
    return normVerse.includes(normQuery);
  }

  const qTokens = tokenizeNormalizedForSearch(normQuery);
  if (qTokens.length === 0) return true;

  const verseWords = tokenizeNormalizedForSearch(normVerse);
  if (verseWords.length === 0) return false;

  // Single-word search
  if (qTokens.length === 1) {
    const qToken = qTokens[0];
    const wordPattern = buildArabicWordPattern(qToken, mode);
    return verseWords.some(w => w === qToken || wordPattern.test(w));
  }

  // Multi-word phrase search: check contiguous word-sequence match with proper word boundaries
  if (qTokens.length > verseWords.length) return false;
  const tokenPatterns = qTokens.map(t => buildArabicWordPattern(t, mode));

  for (let i = 0; i <= verseWords.length - qTokens.length; i++) {
    let allMatch = true;
    for (let j = 0; j < qTokens.length; j++) {
      const w = verseWords[i + j];
      if (w !== qTokens[j] && !tokenPatterns[j].test(w)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return true;
  }

  return false;
}

/**
 * Counts exact occurrences of search query in a verse according to the selected mode
 */
export function countArabicSearchMatches(
  verseText: string,
  rawQuery: string,
  mode: ArabicSearchMode = 'smart'
): number {
  if (!verseText || !rawQuery) return 0;
  const normVerse = normalizeArabicForSearch(verseText);
  const normQuery = normalizeArabicForSearch(rawQuery);
  if (!normQuery) return 0;

  if (mode === 'contains') {
    const escaped = escapeSearchRegex(normQuery);
    const matches = normVerse.match(new RegExp(escaped, 'g'));
    return matches ? matches.length : 0;
  }

  const qTokens = tokenizeNormalizedForSearch(normQuery);
  if (qTokens.length === 0) return 0;

  const verseWords = tokenizeNormalizedForSearch(normVerse);
  if (verseWords.length === 0) return 0;

  if (qTokens.length === 1) {
    const qToken = qTokens[0];
    const wordPattern = buildArabicWordPattern(qToken, mode);
    return verseWords.filter(w => w === qToken || wordPattern.test(w)).length;
  }

  if (qTokens.length > verseWords.length) return 0;
  const tokenPatterns = qTokens.map(t => buildArabicWordPattern(t, mode));
  let count = 0;

  for (let i = 0; i <= verseWords.length - qTokens.length; i++) {
    let allMatch = true;
    for (let j = 0; j < qTokens.length; j++) {
      const w = verseWords[i + j];
      if (w !== qTokens[j] && !tokenPatterns[j].test(w)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      count++;
      i += qTokens.length - 1;
    }
  }

  return count;
}

export function getNooraniRank(surahId: number): number | null {
  const index = NOORANI_SURAHS.findIndex(s => s.id === surahId);
  return index !== -1 ? index + 1 : null;
}

/**
 * Returns the unreduced raw coefficient of a Surah:
 * - For Noorani Surahs (29 Surahs): returns its order/rank within the 29 Noorani list (1 to 29).
 * - For Regular Surahs: returns its standard Quranic Surah order in the Mushaf (1 to 114).
 */
export function getSurahCoefficient(surahId: number): number {
  const rank = getNooraniRank(surahId);
  if (rank !== null && rank > 0) {
    return rank;
  }
  return surahId > 0 ? surahId : 1;
}

// 6-Condition Compatibility Engine Helpers
export function getCompatibilityDetails(v: any, s: NooraniSurah | { id: number; name: string; letters?: string; keyValue?: number; digitalRoot?: number }) {
  if (!v) {
    return {
      jummal: 0,
      wordCount: 0,
      letterCount: 0,
      score: 0,
      compatibilityScore: 0,
      structuralVal: 0,
      densityVal: 0,
      cumulativeVal: 0,
      statusLabel: 'غير متوافقة',
      statusColor: 'bg-rose-50 text-rose-700 border-rose-100',
      conditions: [false, false, false, false, false, false],
      isTawheedCompatible: false,
      isTawheedCompatibleJoint: false,
      isTawheedCompatibleSelf: false,
      tawheedDensitySum: 0,
      tawheedFirstStepReduction: 0,
      finalReduction: 0,
      shuraHameem: null,
      shuraAsaq: null,
      isNoorani: false,
      reducedFactor: 1,
      jummalReduced: 0,
      newColumnProduct: 0,
      finalSingleDigit: 0,
      singleFingerprint: 0,
      verseDigitalRoot: 0,
      digitalReduction: 0,
      densityReduction: 0,
      isDominantNine: false,
      isDigitalMirror: false,
      verseNumReduced: 0,
      isVerseFingerprint: false,
      isOriginalMatch: false,
      isDensityMatch: false,
      nooraniRank: null,
      nooraniRankDigitalRoot: 0,
      isNooraniRankMatch: false,
      surahIdDigitalRoot: 0,
      isSurahIdMatch: false,
      isCompactBasic: false,
      isCompactDense: false,
      compactStatus: 'غير محققة',
      compactReasons: [],
      isIntegratedTawheed: false,
      isDirectMatch: false,
      originalFactorValue: 0,
      surahCoefficient: 1,
      isGreenExact: false,
      divisionQuotient: 0,
      reducedQuotient: 0
    };
  }

  const text = v.rawText || v.text || '';
  const surahId = typeof s?.id === 'number' && !isNaN(s.id) ? s.id : (typeof v.surahId === 'number' && !isNaN(v.surahId) ? v.surahId : 1);
  const surahObj: { id: number; name: string; letters?: string; keyValue?: number; digitalRoot?: number } = s || {
    id: surahId,
    name: v.surahName || `سورة ${surahId}`,
    letters: '',
    keyValue: 0,
    digitalRoot: reduceDigitalRoot(surahId)
  };

  const N = (typeof surahObj.keyValue === 'number' && !isNaN(surahObj.keyValue)) ? surahObj.keyValue : 0;
  const R = (typeof surahObj.digitalRoot === 'number' && !isNaN(surahObj.digitalRoot) && surahObj.digitalRoot > 0)
    ? surahObj.digitalRoot
    : reduceDigitalRoot(surahId);

  let jummal = (typeof v.jummalValue === 'number' && !isNaN(v.jummalValue)) ? v.jummalValue : 0;
  let wordCount = (typeof v.wordCount === 'number' && !isNaN(v.wordCount)) ? v.wordCount : 0;
  let letterCount = (typeof v.letterCount === 'number' && !isNaN(v.letterCount)) ? v.letterCount : 0;

  if (!jummal || isNaN(jummal) || !wordCount || !letterCount) {
    const rawWords = text.trim().split(/\s+/).filter((w: string) => w.length > 0);
    const wordsAnalysis = rawWords.map((w: string) => analyzeWord(w));
    if (!jummal || isNaN(jummal)) {
      jummal = wordsAnalysis.reduce((sum: number, w: any) => sum + w.jummalValue, 0);
    }
    if (!letterCount || isNaN(letterCount)) {
      letterCount = wordsAnalysis.reduce((sum: number, w: any) => sum + w.letterCount, 0);
    }
    if (!wordCount || isNaN(wordCount)) {
      wordCount = wordsAnalysis.filter((w: any) => w.cleanWord.length > 0).length || rawWords.length;
    }
  }

  const verseNum = typeof v.verseNumber === 'number' && !isNaN(v.verseNumber)
    ? v.verseNumber
    : (parseInt(v.verseNumber, 10) || 1);

  const structuralVal = jummal + verseNum;
  const densityVal = wordCount + letterCount;
  const cumulativeVal = jummal + structuralVal + densityVal;
  const verseDigitalRoot = reduceDigitalRoot(jummal);
  const jummalReduced = verseDigitalRoot;

  // --- RESOLVE NOORANI CONTEXT & COEFFICIENTS EARLY ---
  const localSurah = NOORANI_SURAHS.find(ns => ns.id === (v.surahId || surahId));
  const isNoorani = Boolean(localSurah || (surahObj.letters && surahObj.letters !== ''));
  const localR = localSurah?.digitalRoot;
  const localN = localSurah?.keyValue;
  const localSurahId = localSurah?.id;
  const collectiveR = isNoorani ? 8 : 0;
  const collectiveN = isNoorani ? 733 : 0;

  const surahCoeff = getSurahCoefficient(surahId);

  // Active Divisor for the 6 structural balances:
  // For Noorani Surahs: the track's digitalRoot (e.g. 8 for الم, 3 for حم, 5 for عسق)
  // For Regular Surahs: the standard Quranic Surah Number / coefficient (1..114)
  const activeDivisor = isNoorani
    ? ((typeof surahObj?.digitalRoot === 'number' && surahObj.digitalRoot > 0)
        ? surahObj.digitalRoot
        : ((localR && localR > 0) ? localR : (R > 0 ? R : 1)))
    : (surahCoeff > 0 ? surahCoeff : (surahId > 0 ? surahId : 1));

  const isGreenExact = (jummal > 0 && activeDivisor > 0 && (jummal % activeDivisor === 0 || (isNoorani && N > 0 && jummal % N === 0)));
  const divisionQuotient = activeDivisor > 0 ? (jummal / activeDivisor) : 0;
  const reducedQuotient = reduceDigitalRoot(Math.floor(divisionQuotient));

  const getDigitSum = (num: number): number => String(num).split('').reduce((sum, d) => sum + (parseInt(d, 10) || 0), 0);

  // Pure density sum: Words + Letters (as explicitly requested for Tawheed)
  const tawheedDensityOnlySum = wordCount + letterCount;
  const tawheedFirstStepReductionDensity = getDigitSum(tawheedDensityOnlySum);

  // Joint density sum: Words + Letters + Verse Number
  const tawheedDensitySum = wordCount + letterCount + verseNum;
  const tawheedFirstStepReductionJoint = getDigitSum(tawheedDensitySum);

  const isTawheedCompatibleJoint = (tawheedFirstStepReductionDensity === 11) || (tawheedFirstStepReductionJoint === 11);

  const tawheedFirstStepReduction = (tawheedFirstStepReductionDensity === 11) 
    ? tawheedFirstStepReductionDensity 
    : ((tawheedFirstStepReductionJoint === 11) ? tawheedFirstStepReductionJoint : tawheedFirstStepReductionDensity);

  let isTawheedCompatibleSelf = false;
  let finalReduction = tawheedFirstStepReduction;

  let working = tawheedFirstStepReduction;
  while (working > 9) {
    working = getDigitSum(working);
  }
  finalReduction = working;

  if (!isTawheedCompatibleJoint && finalReduction === 1) {
    isTawheedCompatibleSelf = true;
  }

  // Compute Al-Shura and general Hameem properties if surahObj.letters includes 'حم'
  let shuraHameem = null;
  let shuraAsaq = null;
  if (surahObj.letters && surahObj.letters.includes('حم')) {
    shuraHameem = {
      divisor: 3,
      result: (jummal / 3),
      isInteger: (jummal % 3 === 0),
      statusLabel: (jummal % 3 === 0) ? 'متزن حم (مضاعف لـ 3) ✅' : 'كسر بنياني حم ❌',
      statusColor: (jummal % 3 === 0) ? 'bg-teal-50 text-teal-800 border-teal-200 font-bold' : 'bg-slate-50 text-slate-400 border-slate-200'
    };
  }
  if (surahId === 42) {
    shuraAsaq = {
      divisor: 5,
      result: (jummal / 5),
      isInteger: (jummal % 5 === 0),
      statusLabel: (jummal % 5 === 0) ? 'متزن عسق (مضاعف لـ 5) 🌟' : 'كسر بنياني عسق ❌',
      statusColor: (jummal % 5 === 0) ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-400 border-slate-200'
    };
  }

  // --- NEW INTEGRATED COMPATIBILITY CALCULATIONS ---
  const reducedFactor = (typeof surahObj?.digitalRoot === 'number' && surahObj.digitalRoot > 0)
    ? surahObj.digitalRoot
    : (isNoorani
        ? ((localR && localR > 0) ? localR : (R || reduceDigitalRoot(surahId)))
        : reduceDigitalRoot(surahId));
  
  // Formula: [حساب الجمل المختزل] × [رقم الآية + المعامل المختزل]
  const newColumnProduct = verseDigitalRoot * (verseNum + reducedFactor);
  const finalSingleDigit = reduceDigitalRoot(newColumnProduct);

  const isDominantNine = finalSingleDigit === 9;
  const isDigitalMirror = finalSingleDigit === reducedFactor;

  // 1. VERSE FINGERPRINT (بصمة الآية بالقيم الأصلية غير المختزلة - كثافة / معادلة / كلمات / حروف):
  const verseNumRaw = verseNum;
  const isVerseDensityMatch = (densityVal === verseNumRaw);
  const isVerseEquationMatch = (newColumnProduct === verseNumRaw);
  const isVerseWordMatch = (wordCount === verseNumRaw);
  const isVerseLetterMatch = (letterCount === verseNumRaw);
  const isVerseFingerprint = isVerseDensityMatch || isVerseEquationMatch || isVerseWordMatch || isVerseLetterMatch;

  // 2. QURANIC & PROPHETIC CONSTANTS FINGERPRINTS (الثوابت القرآنية والنبوية: 114، 99، 63، 23):
  // A) 114 (سور القرآن الكريم)
  const isQuran114DensityMatch = (densityVal === 114);
  const isQuran114EquationMatch = (newColumnProduct === 114);
  const isQuran114WordMatch = (wordCount === 114);
  const isQuran114LetterMatch = (letterCount === 114);
  const isQuranFingerprint = isQuran114DensityMatch || isQuran114EquationMatch || isQuran114WordMatch || isQuran114LetterMatch;
  const isQuran114Match = isQuranFingerprint;

  // B) 99 (أسماء الله الحسنى)
  const isAsma99DensityMatch = (densityVal === 99);
  const isAsma99EquationMatch = (newColumnProduct === 99);
  const isAsma99WordMatch = (wordCount === 99);
  const isAsma99LetterMatch = (letterCount === 99);
  const isAsma99Match = isAsma99DensityMatch || isAsma99EquationMatch || isAsma99WordMatch || isAsma99LetterMatch;

  // C) 63 (العمر الشريف للنبي صلى الله عليه وسلم)
  const isAge63DensityMatch = (densityVal === 63);
  const isAge63EquationMatch = (newColumnProduct === 63);
  const isAge63WordMatch = (wordCount === 63);
  const isAge63LetterMatch = (letterCount === 63);
  const isAge63Match = isAge63DensityMatch || isAge63EquationMatch || isAge63WordMatch || isAge63LetterMatch;

  // D) 28 (حروف الهجاء العربية / ثوابت البنيان = 28)
  const isAlphabet28DensityMatch = (densityVal === 28);
  const isAlphabet28EquationMatch = (newColumnProduct === 28);
  const isAlphabet28WordMatch = (wordCount === 28);
  const isAlphabet28LetterMatch = (letterCount === 28);
  const isAlphabet28Match = isAlphabet28DensityMatch || isAlphabet28EquationMatch || isAlphabet28WordMatch || isAlphabet28LetterMatch;

  // E) 23 (سنوات التنزيل والبعثة النبوية المباركة)
  const isTanzeel23DensityMatch = (densityVal === 23);
  const isTanzeel23EquationMatch = (newColumnProduct === 23);
  const isTanzeel23WordMatch = (wordCount === 23);
  const isTanzeel23LetterMatch = (letterCount === 23);
  const isTanzeel23Match = isTanzeel23DensityMatch || isTanzeel23EquationMatch || isTanzeel23WordMatch || isTanzeel23LetterMatch;

  // E2) 13 (سنوات الدعوة في مكة المكرمة وعام الهجرة إلى المدينة المنورة)
  const isHijrah13DensityMatch = (densityVal === 13);
  const isHijrah13EquationMatch = (newColumnProduct === 13);
  const isHijrah13WordMatch = (wordCount === 13);
  const isHijrah13LetterMatch = (letterCount === 13);
  const isHijrah13Match = isHijrah13DensityMatch || isHijrah13EquationMatch || isHijrah13WordMatch || isHijrah13LetterMatch;

  // First-step digit sums across all 4 reduction columns (اختزال الجُمّل، الكلمات، الحروف، المجموع)
  const jummalDigitSum = getDigitSum(jummal);
  const wordDigitSum = getDigitSum(wordCount);
  const letterDigitSum = getDigitSum(letterCount);
  const densityDigitSum = getDigitSum(densityVal);

  // F) 29 (عدد السور النورانية المباركة في القرآن الكريم)
  const isNooraniSurahs29DensityMatch = (densityVal === 29);
  const isNooraniSurahs29EquationMatch = (newColumnProduct === 29);
  const isNooraniSurahs29WordMatch = (wordCount === 29);
  const isNooraniSurahs29LetterMatch = (letterCount === 29);
  const isNooraniSurahs29JummalSumMatch = (jummalDigitSum === 29);
  const isNooraniSurahs29WordSumMatch = (wordDigitSum === 29);
  const isNooraniSurahs29LetterSumMatch = (letterDigitSum === 29);
  const isNooraniSurahs29DensitySumMatch = (densityDigitSum === 29);
  const isNooraniSurahs29Match =
    isNooraniSurahs29DensityMatch ||
    isNooraniSurahs29EquationMatch ||
    isNooraniSurahs29WordMatch ||
    isNooraniSurahs29LetterMatch ||
    isNooraniSurahs29JummalSumMatch ||
    isNooraniSurahs29WordSumMatch ||
    isNooraniSurahs29LetterSumMatch ||
    isNooraniSurahs29DensitySumMatch;

  // G) 14 (عدد الحروف النورانية المقطعة الفريدة)
  const isNooraniLetters14DensityMatch = (densityVal === 14);
  const isNooraniLetters14EquationMatch = (newColumnProduct === 14);
  const isNooraniLetters14WordMatch = (wordCount === 14);
  const isNooraniLetters14LetterMatch = (letterCount === 14);
  const isNooraniLetters14JummalSumMatch = (jummalDigitSum === 14);
  const isNooraniLetters14WordSumMatch = (wordDigitSum === 14);
  const isNooraniLetters14LetterSumMatch = (letterDigitSum === 14);
  const isNooraniLetters14DensitySumMatch = (densityDigitSum === 14);
  const isNooraniLetters14Match =
    isNooraniLetters14DensityMatch ||
    isNooraniLetters14EquationMatch ||
    isNooraniLetters14WordMatch ||
    isNooraniLetters14LetterMatch ||
    isNooraniLetters14JummalSumMatch ||
    isNooraniLetters14WordSumMatch ||
    isNooraniLetters14LetterSumMatch ||
    isNooraniLetters14DensitySumMatch;

  // STRICT RULE: Only Noorani constants (29 and 14) are authorized to grant integrated compatibility
  const isNooraniConstantsMatch = isNooraniSurahs29Match || isNooraniLetters14Match;
  const isSpecialConstantsMatch = isNooraniConstantsMatch;

  // 3. SURAH NUMBER (رقم السورة بالقيم الأصلية غير المختزلة):
  const surahIdRaw = surahId;
  const isSurahDensityMatch = (densityVal === surahIdRaw);
  const isSurahEquationMatch = (newColumnProduct === surahIdRaw);
  const isSurahWordMatch = (wordCount === surahIdRaw);
  const isSurahLetterMatch = (letterCount === surahIdRaw);
  const isSurahIdMatch = isSurahDensityMatch || isSurahEquationMatch || isSurahWordMatch || isSurahLetterMatch;

  // 4. NOORANI RANK (الترتيب النوراني بالقيم الأصلية غير المختزلة للسور الـ 29):
  const nooraniRank = getNooraniRank(surahId);
  const isNooraniRankDensityMatch = Boolean(nooraniRank && densityVal === nooraniRank);
  const isNooraniRankEquationMatch = Boolean(nooraniRank && newColumnProduct === nooraniRank);
  const isNooraniRankWordMatch = Boolean(nooraniRank && wordCount === nooraniRank);
  const isNooraniRankLetterMatch = Boolean(nooraniRank && letterCount === nooraniRank);
  const isNooraniRankMatch = Boolean(nooraniRank && (isNooraniRankDensityMatch || isNooraniRankEquationMatch || isNooraniRankWordMatch || isNooraniRankLetterMatch));

  // 5. ORIGINAL & DENSITY MATCHES (اختزال)
  const isOriginalMatch = finalSingleDigit === verseDigitalRoot;
  const densityReduction = reduceDigitalRoot(densityVal);
  const isDensityMatch = finalSingleDigit === densityReduction;
  const isSelfReductionMatch = verseDigitalRoot === reducedFactor;
  const isDensityCoeffMatch = densityReduction === reducedFactor;

  let compactStatus = 'غير محققة';
  let isCompactBasic = false;
  let isCompactDense = false;
  const compactReasons: string[] = [];

  if (finalSingleDigit === 9) {
    compactReasons.push('ذاتي سائد (9)');
  }
  if (isOriginalMatch) {
    compactReasons.push(`اختزال أصلي (${verseDigitalRoot})`);
  }
  if (isDensityMatch) {
    compactReasons.push(`اختزال كثيفي (${densityReduction})`);
  }
  if (isSelfReductionMatch) {
    compactReasons.push(`توافق اختزال الجمل مع المعامل (${reducedFactor})`);
  }
  if (isDensityCoeffMatch) {
    compactReasons.push(`توافق اختزال الكثافة مع المعامل (${reducedFactor})`);
  }
  if (isDigitalMirror) {
    compactReasons.push('مرآة رقمية');
  }

  // Pure Unreduced Matches (بدون كلمة أصل ومحسوبة مباشرة قبل الاختزال):
  if (isVerseDensityMatch) {
    compactReasons.push(`بصمة آية كثافة (${verseNumRaw})`);
  } else if (isVerseEquationMatch) {
    compactReasons.push(`بصمة آية معادلة (${verseNumRaw})`);
  } else if (isVerseWordMatch) {
    compactReasons.push(`بصمة آية كلمات (${verseNumRaw})`);
  } else if (isVerseLetterMatch) {
    compactReasons.push(`بصمة آية حروف (${verseNumRaw})`);
  }

  // 29 (Noorani Surahs - الثابت النوراني المعتمد للتوافق المدمج):
  if (isNooraniSurahs29DensityMatch) {
    compactReasons.push(`بصمة السور النورانية كثافة (29)`);
  } else if (isNooraniSurahs29EquationMatch) {
    compactReasons.push(`بصمة السور النورانية معادلة (29)`);
  } else if (isNooraniSurahs29WordMatch) {
    compactReasons.push(`بصمة السور النورانية كلمات (29)`);
  } else if (isNooraniSurahs29LetterMatch) {
    compactReasons.push(`بصمة السور النورانية حروف (29)`);
  }
  if (isNooraniSurahs29JummalSumMatch) {
    compactReasons.push(`بصمة السور النورانية اختزال الجُمّل (29)`);
  }
  if (isNooraniSurahs29WordSumMatch) {
    compactReasons.push(`بصمة السور النورانية اختزال الكلمات (29)`);
  }
  if (isNooraniSurahs29LetterSumMatch) {
    compactReasons.push(`بصمة السور النورانية اختزال الحروف (29)`);
  }
  if (isNooraniSurahs29DensitySumMatch) {
    compactReasons.push(`بصمة السور النورانية اختزال المجموع (29)`);
  }

  // 14 (Noorani Letters - الثابت النوراني المعتمد للتوافق المدمج):
  if (isNooraniLetters14DensityMatch) {
    compactReasons.push(`بصمة الحروف النورانية كثافة (14)`);
  } else if (isNooraniLetters14EquationMatch) {
    compactReasons.push(`بصمة الحروف النورانية معادلة (14)`);
  } else if (isNooraniLetters14WordMatch) {
    compactReasons.push(`بصمة الحروف النورانية كلمات (14)`);
  } else if (isNooraniLetters14LetterMatch) {
    compactReasons.push(`بصمة الحروف النورانية حروف (14)`);
  }
  if (isNooraniLetters14JummalSumMatch) {
    compactReasons.push(`بصمة الحروف النورانية اختزال الجُمّل (14)`);
  }
  if (isNooraniLetters14WordSumMatch) {
    compactReasons.push(`بصمة الحروف النورانية اختزال الكلمات (14)`);
  }
  if (isNooraniLetters14LetterSumMatch) {
    compactReasons.push(`بصمة الحروف النورانية اختزال الحروف (14)`);
  }
  if (isNooraniLetters14DensitySumMatch) {
    compactReasons.push(`بصمة الحروف النورانية اختزال المجموع (14)`);
  }

  // Surah Match:
  if (isSurahDensityMatch) {
    compactReasons.push(`رقم السورة كثافة (${surahIdRaw})`);
  } else if (isSurahEquationMatch) {
    compactReasons.push(`رقم السورة معادلة (${surahIdRaw})`);
  } else if (isSurahWordMatch) {
    compactReasons.push(`رقم السورة كلمات (${surahIdRaw})`);
  } else if (isSurahLetterMatch) {
    compactReasons.push(`رقم السورة حروف (${surahIdRaw})`);
  }

  // Two-stage Tawheed / Integrated match condition
  // STRICT RULE: Only genuine Noorani properties (root 9, original match, digital mirror, verse fingerprint, Noorani constants 14 & 29, or Surah ID) are authorized
  if (finalSingleDigit === 9 || isOriginalMatch || isDigitalMirror || isVerseFingerprint || isSpecialConstantsMatch || isSurahIdMatch) {
    compactStatus = '[✨ توافق مدمج محقق]';
    isCompactBasic = true;
  } else if (isDensityMatch || isSelfReductionMatch || isDensityCoeffMatch) {
    compactStatus = '[✨ توافق مدمج]';
    isCompactDense = true;
  }

  const isIntegratedTawheed = isCompactBasic || isCompactDense || isDominantNine || isDigitalMirror || isVerseFingerprint || isSpecialConstantsMatch || isSurahIdMatch || isSelfReductionMatch || isDensityCoeffMatch;

  const originalFactorValue = isNoorani ? (N || surahId) : surahId;
  const isDirectMatch = jummal === originalFactorValue;

  const checkDivisor = (val: number): boolean => {
    if (val <= 0) return false;
    if (activeDivisor > 0 && val % activeDivisor === 0) return true;
    if (isNoorani && N > 0 && val % N === 0) return true;
    if (!isNoorani && surahCoeff > 1 && val % surahCoeff === 0) return true;
    // Only check localR / localN if no explicit digitalRoot was specified in surahObj
    if (!surahObj?.digitalRoot && localR && val % localR === 0) return true;
    if (!surahObj?.keyValue && localN && val % localN === 0) return true;
    return false;
  };

  // Condition 1: Exact division of Jummal by the active coefficient without remainder
  const isExactDiv = checkDivisor(jummal);
  const cond1 = isExactDiv;
  
  // Condition 2: Structural balance (Jummal + Verse Number) divisible without remainder
  const cond2 = checkDivisor(structuralVal);
  
  // Condition 3: Density balance (Words + Letters) divisible without remainder
  const cond3 = checkDivisor(densityVal);
  
  // Condition 4: Cumulative balance (Jummal + Structural + Density) divisible without remainder
  const cond4 = checkDivisor(cumulativeVal);
  
  // Condition 5: Self-reduction match (Verse digital root equals active coefficient digital root or sovereign 9)
  const cond5 =
    (R > 0 && verseDigitalRoot === R) ||
    (!surahObj?.digitalRoot && localR && verseDigitalRoot === localR) ||
    (activeDivisor > 0 && verseDigitalRoot === reduceDigitalRoot(activeDivisor)) ||
    verseDigitalRoot === 9;
  
  // Condition 6: Verse number balance (Verse number divisible by coefficient or shares same digital root)
  const cond6 =
    checkDivisor(verseNum) ||
    (R > 0 && reduceDigitalRoot(verseNum) === R) ||
    (!surahObj?.digitalRoot && localR && reduceDigitalRoot(verseNum) === localR);

  const sixConditions = [
    { id: 1, name: 'الميزان الرقمي الأكبر (الجمل ÷ المعامل بدون باق)', achieved: Boolean(cond1) },
    { id: 2, name: 'الميزان الهيكلي البنيوي (جمل + آية ÷ المعامل)', achieved: Boolean(cond2) },
    { id: 3, name: 'ميزان الكثافة اللفظية والحرفية (كلمات + حروف)', achieved: Boolean(cond3) },
    { id: 4, name: 'الميزان التراكمي الشامل', achieved: Boolean(cond4) },
    { id: 5, name: 'ميزان الاختزال الذاتي الفردي (أس الآية)', achieved: Boolean(cond5) },
    { id: 6, name: 'ميزان رقم الآية السنني', achieved: Boolean(cond6) },
  ];

  const achievedSixRules = sixConditions.filter(c => c.achieved);
  const compatibilityScore = achievedSixRules.length;
  const score = compatibilityScore;

  const isPerfectMatch = compatibilityScore >= 5 || isDirectMatch;

  let statusLabel = '';
  let statusColor = '';
  if (compatibilityScore === 6) {
    statusLabel = 'توافق تام مطلق (6/6) 🌟';
    statusColor = 'bg-amber-100 text-amber-950 border-amber-400 font-black';
  } else if (compatibilityScore === 5) {
    statusLabel = 'توافق تام (5/6) 🌟';
    statusColor = 'bg-amber-100 text-amber-950 border-amber-400 font-black';
  } else if (cond1) {
    statusLabel = 'متوافقة تماماً (قسمة بلا باق) ✅';
    statusColor = 'bg-emerald-100 text-emerald-950 border-emerald-300 font-black';
  } else if (compatibilityScore >= 1) {
    statusLabel = 'متوافقة بنيوياً';
    statusColor = 'bg-blue-50 text-blue-700 border-blue-100';
  } else {
    statusLabel = 'غير متوافقة';
    statusColor = 'bg-rose-50 text-rose-700 border-rose-100';
  }

  return {
    jummal,
    wordCount,
    letterCount,
    score: compatibilityScore,
    compatibilityScore,
    isPerfectMatch,
    achievedSixRules,
    structuralVal,
    densityVal,
    cumulativeVal,
    statusLabel,
    statusColor,
    conditions: [cond1, cond2, cond3, cond4, cond5, cond6],
    isTawheedCompatible: isTawheedCompatibleJoint || isTawheedCompatibleSelf,
    isTawheedCompatibleJoint,
    isTawheedCompatibleSelf,
    tawheedDensitySum,
    tawheedFirstStepReduction,
    finalReduction,
    shuraHameem,
    shuraAsaq,
    isNoorani,
    reducedFactor,
    jummalReduced,
    newColumnProduct,
    finalSingleDigit,
    singleFingerprint: finalSingleDigit,
    verseDigitalRoot,
    digitalReduction: verseDigitalRoot,
    densityReduction,
    isDominantNine,
    isDigitalMirror,
    verseNumRaw,
    isVerseFingerprint,
    isVerseDensityMatch,
    isVerseEquationMatch,
    isVerseWordMatch,
    isVerseLetterMatch,
    isQuranFingerprint,
    isQuran114Match,
    isQuran114DensityMatch,
    isQuran114EquationMatch,
    isQuran114WordMatch,
    isQuran114LetterMatch,
    isAsma99Match,
    isAsma99DensityMatch,
    isAsma99EquationMatch,
    isAsma99WordMatch,
    isAsma99LetterMatch,
    isAge63Match,
    isAge63DensityMatch,
    isAge63EquationMatch,
    isAge63WordMatch,
    isAge63LetterMatch,
    isAlphabet28Match,
    isAlphabet28DensityMatch,
    isAlphabet28EquationMatch,
    isAlphabet28WordMatch,
    isAlphabet28LetterMatch,
    isTanzeel23Match,
    isTanzeel23DensityMatch,
    isTanzeel23EquationMatch,
    isTanzeel23WordMatch,
    isTanzeel23LetterMatch,
    isHijrah13Match,
    isHijrah13DensityMatch,
    isHijrah13EquationMatch,
    isHijrah13WordMatch,
    isHijrah13LetterMatch,
    jummalDigitSum,
    wordDigitSum,
    letterDigitSum,
    densityDigitSum,
    isNooraniSurahs29Match,
    isNooraniSurahs29DensityMatch,
    isNooraniSurahs29EquationMatch,
    isNooraniSurahs29WordMatch,
    isNooraniSurahs29LetterMatch,
    isNooraniSurahs29JummalSumMatch,
    isNooraniSurahs29WordSumMatch,
    isNooraniSurahs29LetterSumMatch,
    isNooraniSurahs29DensitySumMatch,
    isNooraniLetters14Match,
    isNooraniLetters14DensityMatch,
    isNooraniLetters14EquationMatch,
    isNooraniLetters14WordMatch,
    isNooraniLetters14LetterMatch,
    isNooraniLetters14JummalSumMatch,
    isNooraniLetters14WordSumMatch,
    isNooraniLetters14LetterSumMatch,
    isNooraniLetters14DensitySumMatch,
    isSpecialConstantsMatch,
    isOriginalMatch,
    isDensityMatch,
    surahIdRaw,
    isSurahIdMatch,
    isSurahDensityMatch,
    isSurahEquationMatch,
    isSurahWordMatch,
    isSurahLetterMatch,
    nooraniRank,
    isNooraniRankMatch,
    isNooraniRankDensityMatch,
    isNooraniRankEquationMatch,
    isNooraniRankWordMatch,
    isNooraniRankLetterMatch,
    isCompactBasic,
    isCompactDense,
    isSelfReductionMatch,
    isDensityCoeffMatch,
    compactStatus,
    compactReasons,
    isIntegratedTawheed,
    isDirectMatch,
    originalFactorValue,
    surahCoefficient: surahCoeff,
    isGreenExact,
    divisionQuotient,
    reducedQuotient
  };
}

/**
 * Evaluates whether a verse satisfies the strict Triple Match Elite criteria:
 * 1. Condition 1: High Compatibility (score 6/6 or 5/6)
 * 2. Condition 2: Surah / Self Fingerprint Verification (singleFingerprint matches verseDigitalRoot, verseNumReduced, surahIdDigitalRoot, or revelationOrderDigitalRoot)
 * 3. Condition 3: Noorani Coefficient Influence (isCoeffDivisible or matchesCoeffFingerprint)
 */
export function isTripleMatchElite(
  v: any,
  s: NooraniSurah,
  surahMeta?: { revelationOrder?: number }
): {
  isTripleMatch: boolean;
  cond1: boolean;
  cond2: boolean;
  cond3: boolean;
} {
  const comp = getCompatibilityDetails(v, s);
  const singleFingerprint = comp.finalSingleDigit;

  // 1. Condition 1: High Compatibility (6/6 OR 5/6 OR Direct Match)
  const cond1 = comp.score === 6 || comp.score === 5 || comp.isDirectMatch;

  // 2. Condition 2: Surah / Self Fingerprint Verification
  const effectiveSurahId = (s && s.id > 0) ? s.id : (v.surahId || 1);
  const effectiveMeta = surahMeta || getSurahMetadata(effectiveSurahId);
  const verseDigitalRoot = comp.verseDigitalRoot;
  const verseNumReduced = reduceDigitalRoot(v.verseNumber || comp.verseNumRaw || 0);
  const surahIdDigitalRoot = reduceDigitalRoot(effectiveSurahId);
  const revOrderDigitalRoot = effectiveMeta?.revelationOrder ? reduceDigitalRoot(effectiveMeta.revelationOrder) : 0;
  const nooraniRank = getNooraniRank(effectiveSurahId);
  const nooraniRankDigitalRoot = nooraniRank ? reduceDigitalRoot(nooraniRank) : 0;

  const cond2 =
    singleFingerprint === 9 || // Sovereign Dominant 9 completion
    singleFingerprint === verseDigitalRoot ||
    singleFingerprint === verseNumReduced ||
    singleFingerprint === surahIdDigitalRoot ||
    (revOrderDigitalRoot > 0 && singleFingerprint === revOrderDigitalRoot) ||
    (nooraniRankDigitalRoot > 0 && singleFingerprint === nooraniRankDigitalRoot) ||
    comp.isDominantNine ||
    comp.isOriginalMatch ||
    comp.isDigitalMirror ||
    comp.isIntegratedTawheed;

  // 3. Condition 3: Noorani Coefficient Influence
  const localSurah = NOORANI_SURAHS.find(ns => ns.id === effectiveSurahId);
  const localR = localSurah?.digitalRoot;
  const localN = localSurah?.keyValue;

  const isCoeffDivisible =
    comp.conditions[0] || // cond1: jummal % activeDivisor === 0 or jummal % N === 0
    comp.isDirectMatch ||
    (s.keyValue > 0 && v.jummalValue % s.keyValue === 0) ||
    (comp.reducedFactor > 0 && v.jummalValue % comp.reducedFactor === 0) ||
    (localR && v.jummalValue % localR === 0) ||
    (effectiveSurahId > 0 && v.jummalValue % effectiveSurahId === 0) ||
    (v.jummalValue % 8 === 0);

  const matchesCoeffFingerprint =
    singleFingerprint === comp.reducedFactor ||
    (s.keyValue > 0 && singleFingerprint === reduceDigitalRoot(s.keyValue)) ||
    (localR && singleFingerprint === localR) ||
    (localN && singleFingerprint === reduceDigitalRoot(localN)) ||
    singleFingerprint === reduceDigitalRoot(effectiveSurahId) ||
    comp.isDominantNine;

  const cond3 = isCoeffDivisible || matchesCoeffFingerprint;

  const isTripleMatch = cond1 && cond2 && cond3;

  return { isTripleMatch, cond1, cond2, cond3 };
}

export function getAchievedCompatibilities(v: any, s: NooraniSurah): string[] {
  const comp = getCompatibilityDetails(v, s);
  const labels = [
    "الميزان الرقمي الأكبر (الجمل)",
    "الميزان الهيكلي البنيوي (جمل + آية)",
    "ميزان الكثافة اللفظية والحرفية (كلمات + حروف)",
    "الميزان التراكمي الشامل",
    "ميزان الاختزال الذاتي الفردي (أس الآية)",
    "ميزان رقم الآية السنني"
  ];
  const achieved: string[] = [];
  comp.conditions.forEach((c, idx) => {
    if (c) {
      achieved.push(labels[idx]);
    }
  });
  if (comp.isTawheedCompatibleJoint) {
    achieved.push("التوافق التوحيدي البنيوي المشترك 🌟");
  }
  if (comp.isTawheedCompatibleSelf) {
    achieved.push("التوافق التوحيدي الذاتي 🌟");
  }
  if (comp.isNooraniSurahs29JummalSumMatch) {
    achieved.push("بصمة السور النورانية: اختزال الجُمّل = 29");
  }
  if (comp.isNooraniSurahs29WordSumMatch) {
    achieved.push(`بصمة السور النورانية: اختزال الكلمات = 29 (${v.wordCount})`);
  }
  if (comp.isNooraniSurahs29LetterSumMatch) {
    achieved.push(`بصمة السور النورانية: اختزال الحروف = 29 (${v.letterCount})`);
  }
  if (comp.isNooraniSurahs29DensitySumMatch) {
    achieved.push(`بصمة السور النورانية: اختزال المجموع = 29 (${(v.wordCount || 0) + (v.letterCount || 0)})`);
  }
  if (comp.isNooraniLetters14JummalSumMatch) {
    achieved.push("بصمة الحروف النورانية: اختزال الجُمّل = 14");
  }
  if (comp.isNooraniLetters14WordSumMatch) {
    achieved.push(`بصمة الحروف النورانية: اختزال الكلمات = 14 (${v.wordCount})`);
  }
  if (comp.isNooraniLetters14LetterSumMatch) {
    achieved.push(`بصمة الحروف النورانية: اختزال الحروف = 14 (${v.letterCount})`);
  }
  if (comp.isNooraniLetters14DensitySumMatch) {
    achieved.push(`بصمة الحروف النورانية: اختزال المجموع = 14 (${(v.wordCount || 0) + (v.letterCount || 0)})`);
  }
  return achieved;
}

/**
 * Generates clear, step-by-step reduction mathematical explanation.
 * Properly displays Tawheed numbers (e.g. 11 = 1 + 1 = 2), Noorani fixed keys (29 = 2+9 = 11 = 1+1 = 2, 14 = 1+4 = 5),
 * and Quran Surahs constant (114 = 1+1+4 = 6).
 */
export function getReductionExplanation(num: number): { reduced: number; equation: string; isTawheed: boolean } {
  if (num === undefined || num === null || isNaN(num) || num === 0) {
    return { reduced: 0, equation: '0', isTawheed: false };
  }
  const val = Math.abs(Math.floor(num));
  if (val <= 9) {
    return { reduced: val, equation: `${val}`, isTawheed: false };
  }

  const steps: string[] = [`${val}`];
  let current = val;
  let hasTawheed11 = (current === 11);

  while (current > 9) {
    const digits = current.toString().split('').map(d => parseInt(d, 10) || 0);
    const sumStr = digits.join(' + ');
    const nextVal = digits.reduce((a, b) => a + b, 0);
    steps.push(`${sumStr} = ${nextVal}`);
    if (nextVal === 11) {
      hasTawheed11 = true;
    }
    current = nextVal;
  }

  // Join the steps into a legible math reduction chain e.g. "29 = 2 + 9 = 11 = 1 + 1 = 2"
  const equation = steps.join(' → ');
  return {
    reduced: current,
    equation,
    isTawheed: hasTawheed11
  };
}

export interface NooraniMatchedWordResult {
  word: string;
  matchedLetters: string[];
  wordJummal: number;
  lettersJummal: number;
  isExact: boolean;
  quotientStr: string;
}

export interface VerseNooraniGatheringResult {
  isGatheringAll: boolean;
  matchedCount: number;
  totalRequired: number;
  matchedLetters: string[];
  missingLetters: string[];
  summaryLabel: string;
}

/**
 * Checks whether a verse gathers all distinct opening Noorani letters of a Surah (e.g. all 5 letters of كهيعص in Maryam)
 */
export function checkVerseNooraniGathering(
  verseText: string,
  openingLetters: string
): VerseNooraniGatheringResult {
  if (!verseText || !openingLetters) {
    return {
      isGatheringAll: false,
      matchedCount: 0,
      totalRequired: 0,
      matchedLetters: [],
      missingLetters: [],
      summaryLabel: ''
    };
  }

  const normalizeChar = (char: string): string => {
    if (['ا', 'أ', 'إ', 'آ', 'ٱ', 'ء', '\u0670', '\u0654'].includes(char)) return 'ا';
    if (['ي', 'ى', 'ئ', '\u06CC'].includes(char)) return 'ي';
    if (['و', 'ؤ'].includes(char)) return 'و';
    if (['ه', 'ة', 'هـ'].includes(char)) return 'ه';
    return char;
  };

  const rawChars = openingLetters.split('');
  const distinctRequired = Array.from(
    new Set(rawChars.map(normalizeChar).filter(c => c.trim().length > 0))
  );

  const cleanVerse = removeTashkeel(verseText);
  const verseCharSet = new Set(cleanVerse.split('').map(normalizeChar));

  const matchedLetters: string[] = [];
  const missingLetters: string[] = [];

  distinctRequired.forEach(c => {
    if (verseCharSet.has(c)) {
      matchedLetters.push(c);
    } else {
      missingLetters.push(c);
    }
  });

  const isGatheringAll = missingLetters.length === 0;
  const summaryLabel = isGatheringAll 
    ? `جامعة لكافة الحروف (${matchedLetters.length}/${distinctRequired.length}) ⭐` 
    : `تحوي (${matchedLetters.length}/${distinctRequired.length})`;

  return {
    isGatheringAll,
    matchedCount: matchedLetters.length,
    totalRequired: distinctRequired.length,
    matchedLetters,
    missingLetters,
    summaryLabel
  };
}

/**
 * Extracts and calculates words containing all Noorani opening letters and determines mathematical exactness.
 * Supports matchMode: 'all_letters' (requires every letter) or 'any_letter' (matches if word has any of the letters).
 */
export function getNooraniWordMatches(
  verseText: string,
  letters: string,
  digitalRoot: number,
  onlyCompatible: boolean = true,
  matchMode: 'all_letters' | 'any_letter' = 'all_letters'
): NooraniMatchedWordResult[] {
  if (!letters || !verseText) return [];

  const normalizeChar = (char: string): string => {
    if (['ا', 'أ', 'إ', 'آ', 'ٱ', 'ء', '\u0670', '\u0654'].includes(char)) return 'ا';
    if (['ي', 'ى', 'ئ', '\u06CC'].includes(char)) return 'ي';
    if (['و', 'ؤ'].includes(char)) return 'و';
    if (['ه', 'ة', 'هـ'].includes(char)) return 'ه';
    return char;
  };

  const cleanVerse = removeTashkeel(verseText);
  const words = cleanVerse.split(/\s+/);

  const rawOpeningChars = letters.split('');
  const requiredNormalizedLetters = Array.from(
    new Set(rawOpeningChars.map(normalizeChar).filter(c => c.trim().length > 0))
  );

  const matches: NooraniMatchedWordResult[] = [];

  words.forEach(word => {
    const cleanW = word.replace(/[^\u0621-\u064A\u0654\u0670\u0671]/g, '');
    if (!cleanW) return;

    const wordNormalizedSet = new Set(cleanW.split('').map(normalizeChar));

    const hasRequiredLetters = matchMode === 'any_letter'
      ? requiredNormalizedLetters.some(reqChar => wordNormalizedSet.has(reqChar))
      : requiredNormalizedLetters.every(reqChar => wordNormalizedSet.has(reqChar));
      
    if (!hasRequiredLetters) return;

    let wordJummal = 0;
    for (const char of cleanW) {
      wordJummal += JUMMAL_MAP[char] || 0;
    }

    let lettersJummalSum = 0;
    const matchedDistinctRaw: string[] = [];
    const seenNormalized = new Set<string>();

    for (const char of cleanW) {
      const norm = normalizeChar(char);
      if (requiredNormalizedLetters.includes(norm) && !seenNormalized.has(norm)) {
        seenNormalized.add(norm);
        matchedDistinctRaw.push(char);
      }
      if (requiredNormalizedLetters.includes(norm)) {
        lettersJummalSum += JUMMAL_MAP[char] || 0;
      }
    }

    const divisor = digitalRoot > 0 ? digitalRoot : 1;
    const isExact = divisor > 0 && wordJummal > 0 && wordJummal % divisor === 0;
    const quotient = divisor > 0 ? wordJummal / divisor : 0;
    const quotientStr = isExact ? quotient.toString() : quotient.toFixed(2);

    if (onlyCompatible && !isExact) {
      return;
    }

    matches.push({
      word,
      matchedLetters: matchedDistinctRaw.length > 0 ? matchedDistinctRaw : requiredNormalizedLetters,
      wordJummal,
      lettersJummal: lettersJummalSum,
      isExact,
      quotientStr,
    });
  });

  return matches;
}

/**
 * Interface representing a detailed record for integrated compatibility
 */
export interface IntegratedMatchItem {
  id: string;
  name: string;
  category: 'registered' | 'unregistered';
  type: 'constant' | 'verse' | 'surah' | 'noorani_rank' | 'digital_root' | 'tawheed' | 'unregistered_pattern' | 'elite_triple' | 'perfect_match';
  matchedValue: number | string;
  description: string;
  status: 'achieved' | 'investigating';
  actionRecommendation?: string;
}

/**
 * Class dedicated to managing and evaluating Integrated Compatibilities (التوافقات المدمجة),
 * distinguishing registered database matches from new/unregistered phenomena,
 * and generating actionable methodology steps.
 */
export class IntegratedCompatibilityManager {
  /**
   * Evaluates all registered and unregistered integrated compatibilities for a verse against its Surah.
   */
  static evaluate(v: any, compOrSurah: any, surahParam?: any): {
    allMatches: IntegratedMatchItem[];
    registeredMatches: IntegratedMatchItem[];
    unregisteredMatches: IntegratedMatchItem[];
    hasRegistered: boolean;
    hasUnregistered: boolean;
    isPerfectMatch: boolean;
  } {
    const s = surahParam || (compOrSurah?.id !== undefined ? compOrSurah : { id: v?.surahId || 1 });
    const comp = (compOrSurah && compOrSurah.conditions) ? compOrSurah : getCompatibilityDetails(v, s);

    const registered: IntegratedMatchItem[] = [];
    const unregistered: IntegratedMatchItem[] = [];

    // 1. Registered Matches (التوافقات المسجلة)
    // STRICT RULE: Only Noorani constants (29 and 14) are authorized for Noorani integrated compatibility
    if (comp.isNooraniSurahs29Match) {
      const sumParts29: string[] = [];
      if (comp.isNooraniSurahs29JummalSumMatch) sumParts29.push('الجُمّل');
      if (comp.isNooraniSurahs29WordSumMatch) sumParts29.push('الكلمات');
      if (comp.isNooraniSurahs29LetterSumMatch) sumParts29.push('الحروف');
      if (comp.isNooraniSurahs29DensitySumMatch) sumParts29.push('المجموع');
      registered.push({
        id: 'noorani_surahs_29',
        name: sumParts29.length > 0
          ? `بصمة السور النورانية (29 — اختزال ${sumParts29.join('، ')})`
          : 'بصمة السور النورانية (29)',
        category: 'registered',
        type: 'constant',
        matchedValue: 29,
        description: sumParts29.length > 0
          ? `توافق نوراني عبر اختزال (${sumParts29.join('، ')}) = 29 مع عدد السور النورانية المباركة الـ 29.`
          : 'توافق نوراني مباشر مع عدد السور النورانية المباركة الـ 29 المفتتحة بالحروف المقطعة في المصحف الشريف.',
        status: 'achieved'
      });
    }

    if (comp.isNooraniLetters14Match) {
      const sumParts14: string[] = [];
      if (comp.isNooraniLetters14JummalSumMatch) sumParts14.push('الجُمّل');
      if (comp.isNooraniLetters14WordSumMatch) sumParts14.push('الكلمات');
      if (comp.isNooraniLetters14LetterSumMatch) sumParts14.push('الحروف');
      if (comp.isNooraniLetters14DensitySumMatch) sumParts14.push('المجموع');
      registered.push({
        id: 'noorani_letters_14',
        name: sumParts14.length > 0
          ? `بصمة الحروف النورانية (14 — اختزال ${sumParts14.join('، ')})`
          : 'بصمة الحروف النورانية (14)',
        category: 'registered',
        type: 'constant',
        matchedValue: 14,
        description: sumParts14.length > 0
          ? `توافق نوراني عبر اختزال (${sumParts14.join('، ')}) = 14 مع عدد الحروف النورانية المقطعة الفريدة (14 حرفاً).`
          : 'توافق نوراني مباشر مع عدد الحروف النورانية المقطعة الفريدة (14 حرفاً) أصول فواتح التنزيل.',
        status: 'achieved'
      });
    }

    if (comp.isVerseFingerprint) {
      registered.push({
        id: 'verse_num',
        name: `بصمة رقم الآية (${comp.verseNumRaw})`,
        category: 'registered',
        type: 'verse',
        matchedValue: comp.verseNumRaw,
        description: `تطابق تام ومباشر مع رقم الآية في السورة الكريمة (${comp.verseNumRaw}).`,
        status: 'achieved'
      });
    }

    if (comp.isSurahIdMatch) {
      registered.push({
        id: 'surah_id',
        name: `بصمة رقم السورة (${comp.surahIdRaw})`,
        category: 'registered',
        type: 'surah',
        matchedValue: comp.surahIdRaw,
        description: `تطابق مع ترتيب السورة في المصحف الشريف (${comp.surahIdRaw}).`,
        status: 'achieved'
      });
    }

    if (comp.isNooraniRankMatch && comp.nooraniRank) {
      registered.push({
        id: 'noorani_rank',
        name: `بصمة الترتيب النوراني (${comp.nooraniRank})`,
        category: 'registered',
        type: 'noorani_rank',
        matchedValue: comp.nooraniRank,
        description: `تطابق مع رتبة السورة ضمن السور النورانية الـ 29 (${comp.nooraniRank}).`,
        status: 'achieved'
      });
    }

    if (comp.isDominantNine) {
      registered.push({
        id: 'dominant_9',
        name: 'البصمة الأحادية السائدة (9)',
        category: 'registered',
        type: 'digital_root',
        matchedValue: 9,
        description: 'اكتمال الدائرة التساعية في ناتج المعادلة البنيانية (القيمة الأحادية = 9).',
        status: 'achieved'
      });
    }

    if (comp.isDigitalMirror) {
      registered.push({
        id: 'digital_mirror',
        name: 'المرآة الرقمية للمفتاح',
        category: 'registered',
        type: 'digital_root',
        matchedValue: comp.reducedFactor,
        description: 'تطابق القيمة الأحادية مع المعامل المختزل للسورة.',
        status: 'achieved'
      });
    }

    if (comp.isSelfReductionMatch) {
      registered.push({
        id: 'self_reduction_coeff',
        name: `توافق اختزال الجُمّل مع المعامل (${comp.reducedFactor})`,
        category: 'registered',
        type: 'digital_root',
        matchedValue: comp.reducedFactor,
        description: `تطابق اختزال الجُمّل الأبجدي للآية الكريمة (أس الآية) مع المعامل المختزل للسورة (${comp.reducedFactor}).`,
        status: 'achieved'
      });
    }

    if (comp.isDensityCoeffMatch) {
      registered.push({
        id: 'density_reduction_coeff',
        name: `توافق اختزال الكثافة مع المعامل (${comp.reducedFactor})`,
        category: 'registered',
        type: 'digital_root',
        matchedValue: comp.reducedFactor,
        description: `تطابق اختزال مجموع الكلمات والحروف (الكثافة اللفظية والحرفية) مع المعامل المختزل للسورة (${comp.reducedFactor}).`,
        status: 'achieved'
      });
    }

    if (comp.isTawheedCompatible) {
      registered.push({
        id: 'tawheed_compat',
        name: comp.isTawheedCompatibleJoint ? 'التوافق التوحيدي البنيوي المشترك (11)' : 'التوافق التوحيدي الذاتي (1)',
        category: 'registered',
        type: 'tawheed',
        matchedValue: comp.isTawheedCompatibleJoint ? 11 : 1,
        description: comp.isTawheedCompatibleJoint
          ? 'ينتج المجموع الاختزالي الأولي للكثافة رقم التوحيد المشترك (11).'
          : 'ينتهي الاختزال النهائي عند الرقم الواحد (1).',
        status: 'achieved'
      });
    }

    // Elite Triple Match (النخبة النورانية المدمجة)
    const tripleRes = isTripleMatchElite(v, s);
    if (tripleRes.isTripleMatch) {
      registered.push({
        id: 'triple_match_elite',
        name: 'نخبة نورانية مدمجة (Triple Match Elite)',
        category: 'registered',
        type: 'elite_triple',
        matchedValue: comp.score,
        description: 'تحقق التوافق النوراني المتكامل والأغلبية العظمى للموازين مع البصمة الأحادية للآية والمعامل.',
        status: 'achieved'
      });
    }

    // Perfect Match (التوافق التام 5/6 أو 6/6)
    const isPerfectMatch = comp.score >= 5;
    if (isPerfectMatch) {
      registered.push({
        id: 'perfect_match',
        name: `توافق بنياني تام (${comp.score}/6)`,
        category: 'registered',
        type: 'perfect_match',
        matchedValue: comp.score,
        description: 'تحقق الأغلبية العظمى للموازين الستة (من 5 إلى 6 موازين محققة بالكامل).',
        status: 'achieved'
      });
    }

    return {
      allMatches: registered,
      registeredMatches: registered,
      unregisteredMatches: [],
      hasRegistered: registered.length > 0,
      hasUnregistered: false,
      isPerfectMatch
    };
  }
}




