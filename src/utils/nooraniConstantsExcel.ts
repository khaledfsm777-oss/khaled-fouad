import ExcelJS from 'exceljs';
import {
  NOORANI_SURAHS,
  getNoorani29Verses,
  getCompatibilityDetails,
  getSurahTotalJummalStats,
  reduceDigitalRoot
} from './jummal';
import { Verse } from '../types';

export type NooraniConstantTarget = 14 | 29;

function getDigitSum(num: number): number {
  const clean = Math.abs(Math.floor(num || 0));
  if (clean === 0) return 0;
  return String(clean)
    .split('')
    .reduce((sum, d) => sum + (parseInt(d, 10) || 0), 0);
}

interface MatchedRowData {
  surahId: number;
  surahName: string;
  nooraniRank: number;
  letters: string;
  keyValue: number;
  verseNumber: number;
  text: string;
  wordCount: number;
  letterCount: number;
  jummalValue: number;
  jummalDigitSum: number;
  jummalRoot: number;
  densityVal: number;
  equationProduct: number;
  isWordMatch: boolean;
  isLetterMatch: boolean;
  isDensityMatch: boolean;
  isEquationMatch: boolean;
  isAppMatch: boolean;
  isDigitSumMatch: boolean;
  isJummalSumMatch: boolean;
  isWordSumMatch: boolean;
  isLetterSumMatch: boolean;
  isDensitySumMatch: boolean;
  matchReasons: string;
}

const BORDER_OUTER = 'FF064E3B';
const BORDER_INNER = 'FFCBD5E1';
const FILL_HEADER = 'FF064E3B';
const BORDER_AMBER = 'FFD97706';
const FILL_TOTAL = 'FFFEF3C7';
const TEXT_DARK = 'FF0F172A';
const TEXT_EMERALD = 'FF022C22';
const TEXT_AMBER = 'FF78350F';

function styleHeaderRow(row: ExcelJS.Row, totalCols: number) {
  row.height = 36;
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FFFFFFFF' }
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: FILL_HEADER }
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true
    };
    cell.border = {
      top: { style: 'medium', color: { argb: BORDER_OUTER } },
      bottom: { style: 'medium', color: { argb: BORDER_AMBER } },
      right: colNumber === 1
        ? { style: 'medium', color: { argb: BORDER_OUTER } }
        : { style: 'thin', color: { argb: 'FF042F2E' } },
      left: colNumber === totalCols
        ? { style: 'medium', color: { argb: BORDER_OUTER } }
        : { style: 'thin', color: { argb: 'FF042F2E' } }
    };
  });
}

function styleTotalRow(row: ExcelJS.Row, totalCols: number, numericColIndices: Set<number>) {
  row.height = 32;
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = {
      name: 'Calibri',
      size: 11.5,
      bold: true,
      color: { argb: TEXT_AMBER }
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: FILL_TOTAL }
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true
    };
    if (numericColIndices.has(colNumber)) {
      cell.numFmt = '#,##0';
    }
    cell.border = {
      top: { style: 'medium', color: { argb: BORDER_AMBER } },
      bottom: { style: 'medium', color: { argb: BORDER_OUTER } },
      right: colNumber === 1
        ? { style: 'medium', color: { argb: BORDER_OUTER } }
        : { style: 'thin', color: { argb: 'FFF59E0B' } },
      left: colNumber === totalCols
        ? { style: 'medium', color: { argb: BORDER_OUTER } }
        : { style: 'thin', color: { argb: 'FFF59E0B' } }
    };
  });
}

function computeRowHeight(text: string, colWidth: number): number {
  if (!text) return 26;
  const charsPerLine = Math.max(28, Math.floor(colWidth * 0.85));
  const lines = Math.max(1, Math.ceil(text.length / charsPerLine));
  return Math.min(409, Math.max(28, lines * 20 + 8));
}

function buildVerseDetailSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  target: NooraniConstantTarget,
  items: MatchedRowData[]
) {
  const ws = wb.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 1, activeCell: 'A2', rightToLeft: true, showGridLines: true }]
  });

  const headers = [
    'م',
    'رقم السورة',
    'اسم السورة',
    'الفاتح النوراني',
    'رقم الآية',
    'نص الآية الكريمة (الرسم العثماني)',
    'عدد الكلمات',
    'عدد الحروف',
    'حساب الجُمّل',
    'اختزال الجُمّل (مجموع الأرقام)',
    'الجذر الأحادي',
    'الكثافة (ك+ح)',
    `تطابق البرنامج (${target})`,
    `تطابق الاختزالات (${target})`,
    'أسباب التطابق التفصيلية'
  ];

  const widths = [7, 11, 18, 14, 11, 86, 12, 12, 15, 16, 12, 13, 14, 15, 38];
  ws.columns = headers.map((h, i) => ({ header: h, key: `c${i}`, width: widths[i] }));
  styleHeaderRow(ws.getRow(1), headers.length);

  items.forEach((item, idx) => {
    const row = ws.addRow([
      idx + 1,
      item.surahId,
      item.surahName,
      item.letters,
      item.verseNumber,
      item.text,
      item.wordCount,
      item.letterCount,
      item.jummalValue,
      item.jummalDigitSum,
      item.jummalRoot,
      item.densityVal,
      item.isAppMatch ? 'نعم ✓' : '—',
      item.isDigitSumMatch ? 'نعم ✓' : '—',
      item.matchReasons
    ]);

    const rowBg = item.isAppMatch && item.isDigitSumMatch
      ? 'FFFFFBEB'
      : item.isDigitSumMatch && !item.isAppMatch
        ? 'FFEFF6FF'
        : (idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC');

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const isAyahCol = colNumber === 6;
      const isReasonCol = colNumber === 15;
      const isNumeric = [1, 2, 5, 7, 8, 9, 10, 11, 12].includes(colNumber);

      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: rowBg }
      };
      cell.font = {
        name: 'Calibri',
        size: isAyahCol ? 12 : 10.5,
        bold: colNumber === 9 || colNumber === 5 || (colNumber === 10 && item.isDigitSumMatch),
        color: { argb: colNumber === 9 ? TEXT_EMERALD : TEXT_DARK }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: isAyahCol ? 'right' : 'center',
        wrapText: isAyahCol || isReasonCol,
        indent: isAyahCol ? 1 : 0
      };
      if (isNumeric && colNumber >= 7 && colNumber !== 11) {
        cell.numFmt = '#,##0';
      }
      cell.border = {
        top: { style: 'thin', color: { argb: BORDER_INNER } },
        bottom: { style: 'thin', color: { argb: BORDER_INNER } },
        right: colNumber === 1
          ? { style: 'medium', color: { argb: BORDER_OUTER } }
          : { style: 'thin', color: { argb: BORDER_INNER } },
        left: colNumber === headers.length
          ? { style: 'medium', color: { argb: BORDER_OUTER } }
          : { style: 'thin', color: { argb: BORDER_INNER } }
      };
    });

    row.height = Math.max(
      computeRowHeight(item.text, widths[5]),
      computeRowHeight(item.matchReasons, widths[14])
    );
  });

  // Grand total row using real Excel SUM formulas
  const lastDataRow = items.length + 1;
  const totalValues: (string | number | ExcelJS.CellFormulaValue)[] =
    items.length > 0
      ? [
          items.length,
          '—',
          `المجموع العام (${items.length} آية)`,
          '29 سورة',
          { formula: `SUM(E2:E${lastDataRow})` },
          'مجموع كل عمود محسوب آلياً بصيغ Excel (SUM)',
          { formula: `SUM(G2:G${lastDataRow})` },
          { formula: `SUM(H2:H${lastDataRow})` },
          { formula: `SUM(I2:I${lastDataRow})` },
          { formula: `SUM(J2:J${lastDataRow})` },
          { formula: `SUM(K2:K${lastDataRow})` },
          { formula: `SUM(L2:L${lastDataRow})` },
          { formula: `COUNTIF(M2:M${lastDataRow},"نعم ✓")` },
          { formula: `COUNTIF(N2:N${lastDataRow},"نعم ✓")` },
          `مطابق لرقم (${target})`
        ]
      : [0, '—', 'لا توجد آيات مطابقة', '—', 0, '—', 0, 0, 0, 0, 0, 0, 0, 0, '—'];

  const totalRow = ws.addRow(totalValues);
  styleTotalRow(totalRow, headers.length, new Set([1, 5, 7, 8, 9, 10, 11, 12, 13, 14]));
}

export type CachedConstantResult = {
  allMatched: MatchedRowData[];
  digitSumOnlyMatched: MatchedRowData[];
  appMatchesCount: number;
  totals: {
    count: number;
    sumVerseNumbers: number;
    sumWords: number;
    sumLetters: number;
    sumJummal: number;
    sumJummalRoot: number;
  };
};

const constantDataCache = new Map<NooraniConstantTarget, CachedConstantResult>();

export function getNooraniConstantData(target: NooraniConstantTarget): CachedConstantResult {
  const cached = constantDataCache.get(target);
  if (cached) return cached;

  const allVerses: Verse[] = getNoorani29Verses();
  const nooraniMap = new Map(NOORANI_SURAHS.map((s, idx) => [s.id, { surah: s, rank: idx + 1 }]));

  const allMatched: MatchedRowData[] = [];
  const digitSumOnlyMatched: MatchedRowData[] = [];

  for (const v of allVerses) {
    const surahEntry = nooraniMap.get(v.surahId || 0);
    if (!surahEntry) continue;
    const { surah, rank } = surahEntry;

    const comp = getCompatibilityDetails(v, surah);
    const isWordMatch = target === 14 ? Boolean(comp.isNooraniLetters14WordMatch) : Boolean(comp.isNooraniSurahs29WordMatch);
    const isLetterMatch = target === 14 ? Boolean(comp.isNooraniLetters14LetterMatch) : Boolean(comp.isNooraniSurahs29LetterMatch);
    const isDensityMatch = target === 14 ? Boolean(comp.isNooraniLetters14DensityMatch) : Boolean(comp.isNooraniSurahs29DensityMatch);
    const isEquationMatch = target === 14 ? Boolean(comp.isNooraniLetters14EquationMatch) : Boolean(comp.isNooraniSurahs29EquationMatch);
    const isAppMatch = isWordMatch || isLetterMatch || isDensityMatch || isEquationMatch;

    const jummalDigitSum = getDigitSum(v.jummalValue);
    const wordDigitSum = getDigitSum(v.wordCount);
    const letterDigitSum = getDigitSum(v.letterCount);
    const densityVal = v.wordCount + v.letterCount;
    const densityDigitSum = getDigitSum(densityVal);

    const isJummalSumMatch = jummalDigitSum === target;
    const isWordSumMatch = wordDigitSum === target;
    const isLetterSumMatch = letterDigitSum === target;
    const isDensitySumMatch = densityDigitSum === target;
    const isDigitSumMatch = isJummalSumMatch || isWordSumMatch || isLetterSumMatch || isDensitySumMatch;

    if (!isAppMatch && !isDigitSumMatch) continue;

    const reasons: string[] = [];
    if (isWordMatch) reasons.push(`كلمات = ${target}`);
    if (isLetterMatch) reasons.push(`حروف = ${target}`);
    if (isDensityMatch) reasons.push(`كثافة (ك+ح) = ${target}`);
    if (isEquationMatch) reasons.push(`ناتج المعادلة = ${target}`);
    if (isJummalSumMatch) reasons.push(`اختزال الجُمّل = ${target}`);
    if (isWordSumMatch) reasons.push(`اختزال الكلمات = ${target} (${v.wordCount})`);
    if (isLetterSumMatch) reasons.push(`اختزال الحروف = ${target} (${v.letterCount})`);
    if (isDensitySumMatch) reasons.push(`اختزال المجموع = ${target} (${densityVal})`);

    const cleanName = surah.name.split('(')[0].trim();
    const verseNum = typeof v.verseNumber === 'number' ? v.verseNumber : (parseInt(String(v.verseNumber), 10) || 1);

    const rowObj: MatchedRowData = {
      surahId: surah.id,
      surahName: cleanName,
      nooraniRank: rank,
      letters: surah.letters,
      keyValue: surah.keyValue,
      verseNumber: verseNum,
      text: v.text,
      wordCount: v.wordCount,
      letterCount: v.letterCount,
      jummalValue: v.jummalValue,
      jummalDigitSum,
      jummalRoot: reduceDigitalRoot(v.jummalValue),
      densityVal,
      equationProduct: Number(comp.newColumnProduct) || 0,
      isWordMatch,
      isLetterMatch,
      isDensityMatch,
      isEquationMatch,
      isAppMatch,
      isDigitSumMatch,
      isJummalSumMatch,
      isWordSumMatch,
      isLetterSumMatch,
      isDensitySumMatch,
      matchReasons: reasons.join(' • ')
    };

    allMatched.push(rowObj);
    if (isDigitSumMatch) {
      digitSumOnlyMatched.push(rowObj);
    }
  }

  allMatched.sort((a, b) => a.surahId - b.surahId || a.verseNumber - b.verseNumber);
  digitSumOnlyMatched.sort((a, b) => a.surahId - b.surahId || a.verseNumber - b.verseNumber);

  const sumJummal = allMatched.reduce((a, r) => a + r.jummalValue, 0);
  const result: CachedConstantResult = {
    allMatched,
    digitSumOnlyMatched,
    appMatchesCount: allMatched.filter(r => r.isAppMatch).length,
    totals: {
      count: allMatched.length,
      sumVerseNumbers: allMatched.reduce((a, r) => a + r.verseNumber, 0),
      sumWords: allMatched.reduce((a, r) => a + r.wordCount, 0),
      sumLetters: allMatched.reduce((a, r) => a + r.letterCount, 0),
      sumJummal,
      sumJummalRoot: sumJummal > 0 ? reduceDigitalRoot(sumJummal) : 0
    }
  };
  constantDataCache.set(target, result);
  return result;
}

export async function generateNooraniConstantExcelBlob(
  target: NooraniConstantTarget
): Promise<{ blob: Blob; fileName: string }> {
  const allVerses: Verse[] = getNoorani29Verses();
  const { allMatched, digitSumOnlyMatched } = getNooraniConstantData(target);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'منظومة البنيان الرقمي للقرآن الكريم';
  wb.created = new Date();
  wb.views = [{ x: 0, y: 0, width: 28000, height: 16000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];

  // Sheet 1: All unique matched verses (App + Jummal Digit Sum = target)
  buildVerseDetailSheet(wb, `الآيات المطابقة للرقم ${target}`, target, allMatched);

  // Sheet 2: Dedicated all-column digit sum = target sheet
  buildVerseDetailSheet(wb, `الاختزالات تساوي ${target}`, target, digitSumOnlyMatched);

  // Sheet 3: All 29 Noorani Surahs summary (per-surah totals + overall grand total)
  const wsSurahs = wb.addWorksheet('ملخص السور الـ 29', {
    views: [{ state: 'frozen', ySplit: 1, activeCell: 'A2', rightToLeft: true, showGridLines: true }]
  });
  const surahHeaders = [
    'الترتيب النوراني',
    'رقم السورة',
    'اسم السورة',
    'الفاتح النوراني',
    'مفتاح السورة',
    'إجمالي آيات السورة',
    'إجمالي كلمات السورة',
    'إجمالي حروف السورة',
    'إجمالي جُمّل السورة',
    `الآيات المطابقة (${target})`,
    'مطابقات البرنامج فقط',
    'مطابقات الاختزالات الأربعة',
    'مجموع أرقام الآيات المطابقة',
    'مجموع كلمات المطابقات',
    'مجموع حروف المطابقات',
    'مجموع جُمّل المطابقات',
    'اختزال مجموع الجُمّل'
  ];
  const surahWidths = [11, 10, 18, 15, 11, 13, 13, 14, 15, 14, 14, 14, 16, 15, 15, 17, 15];
  wsSurahs.columns = surahHeaders.map((h, i) => ({ header: h, key: `s${i}`, width: surahWidths[i] }));
  styleHeaderRow(wsSurahs.getRow(1), surahHeaders.length);

  NOORANI_SURAHS.forEach((s, idx) => {
    const stats = getSurahTotalJummalStats(s.id);
    const sMatched = allMatched.filter(r => r.surahId === s.id);
    const sAppCount = sMatched.filter(r => r.isAppMatch).length;
    const sDsCount = sMatched.filter(r => r.isDigitSumMatch).length;
    const sumV = sMatched.reduce((acc, r) => acc + r.verseNumber, 0);
    const sumW = sMatched.reduce((acc, r) => acc + r.wordCount, 0);
    const sumL = sMatched.reduce((acc, r) => acc + r.letterCount, 0);
    const sumJ = sMatched.reduce((acc, r) => acc + r.jummalValue, 0);

    const row = wsSurahs.addRow([
      idx + 1,
      s.id,
      s.name.split('(')[0].trim(),
      s.letters,
      s.keyValue,
      stats?.totalVerses || 0,
      stats?.totalWords || 0,
      stats?.totalLetters || 0,
      stats?.totalJummal || 0,
      sMatched.length,
      sAppCount,
      sDsCount,
      sumV,
      sumW,
      sumL,
      sumJ,
      sumJ > 0 ? reduceDigitalRoot(sumJ) : 0
    ]);

    const bg = sMatched.length === 0 ? 'FFF1F5F9' : (idx % 2 === 0 ? 'FFFFFFFF' : 'FFECFDF5');
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.font = {
        name: 'Calibri',
        size: 10.5,
        bold: colNumber === 3 || colNumber === 10 || colNumber === 16,
        color: { argb: sMatched.length === 0 ? 'FF64748B' : TEXT_DARK }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      if ([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].includes(colNumber)) {
        cell.numFmt = '#,##0';
      }
      cell.border = {
        top: { style: 'thin', color: { argb: BORDER_INNER } },
        bottom: { style: 'thin', color: { argb: BORDER_INNER } },
        right: colNumber === 1 ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } },
        left: colNumber === surahHeaders.length ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } }
      };
    });
    row.height = 26;
  });

  const surahTotalRow = wsSurahs.addRow([
    29,
    '—',
    'الإجمالي العام (29 سورة)',
    'نص حكيم قاطع له سر',
    { formula: 'SUM(E2:E30)' },
    { formula: 'SUM(F2:F30)' },
    { formula: 'SUM(G2:G30)' },
    { formula: 'SUM(H2:H30)' },
    { formula: 'SUM(I2:I30)' },
    { formula: 'SUM(J2:J30)' },
    { formula: 'SUM(K2:K30)' },
    { formula: 'SUM(L2:L30)' },
    { formula: 'SUM(M2:M30)' },
    { formula: 'SUM(N2:N30)' },
    { formula: 'SUM(O2:O30)' },
    { formula: 'SUM(P2:P30)' },
    reduceDigitalRoot(allMatched.reduce((acc, r) => acc + r.jummalValue, 0))
  ]);
  styleTotalRow(surahTotalRow, surahHeaders.length, new Set([1, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]));

  // Sheet 4: Executive Summary & Methodology
  const wsSummary = wb.addWorksheet('الملخص العام والمجاميع', {
    views: [{ rightToLeft: true, showGridLines: true }]
  });
  const sumHeaders = ['البند / الفئة', 'عدد الآيات', 'مجموع أرقام الآيات', 'مجموع الكلمات', 'مجموع الحروف', 'مجموع حساب الجُمّل', 'الجذر الأحادي'];
  const sumWidths = [36, 13, 18, 16, 16, 20, 14];
  wsSummary.columns = sumHeaders.map((h, i) => ({ header: h, key: `m${i}`, width: sumWidths[i] }));
  styleHeaderRow(wsSummary.getRow(1), sumHeaders.length);

  const summarize = (list: MatchedRowData[], label: string) => {
    const sumJ = list.reduce((a, r) => a + r.jummalValue, 0);
    return [
      label,
      list.length,
      list.reduce((a, r) => a + r.verseNumber, 0),
      list.reduce((a, r) => a + r.wordCount, 0),
      list.reduce((a, r) => a + r.letterCount, 0),
      sumJ,
      sumJ > 0 ? reduceDigitalRoot(sumJ) : 0
    ];
  };

  const appMatches = allMatched.filter(r => r.isAppMatch);
  const bothMatches = allMatched.filter(r => r.isAppMatch && r.isDigitSumMatch);
  const n29AllV = allVerses.reduce((a, v) => a + (Number(v.verseNumber) || 0), 0);
  const n29AllW = allVerses.reduce((a, v) => a + v.wordCount, 0);
  const n29AllL = allVerses.reduce((a, v) => a + v.letterCount, 0);
  const n29AllJ = allVerses.reduce((a, v) => a + v.jummalValue, 0);

  const summaryRows: (string | number)[][] = [
    ['إجمالي السور النورانية الـ 29 الكامل', allVerses.length, n29AllV, n29AllW, n29AllL, n29AllJ, reduceDigitalRoot(n29AllJ)],
    summarize(appMatches, `مطابقات البرنامج الأساسية للرقم (${target})`),
    summarize(digitSumOnlyMatched, `مطابقات الاختزالات (جُمّل/كلمات/حروف/مجموع = ${target})`),
    summarize(bothMatches, `المطابقات المشتركة بين المعيارَين`),
    summarize(allMatched, `الإجمالي العام الموحّد للرقم (${target}) دون تكرار`),
    ['تفصيل — عدد الكلمات = ' + target, allMatched.filter(r => r.isWordMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — عدد الحروف = ' + target, allMatched.filter(r => r.isLetterMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — الكثافة (كلمات + حروف) = ' + target, allMatched.filter(r => r.isDensityMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — ناتج المعادلة = ' + target, allMatched.filter(r => r.isEquationMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — اختزال الجُمّل = ' + target, allMatched.filter(r => r.isJummalSumMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — اختزال الكلمات = ' + target, allMatched.filter(r => r.isWordSumMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — اختزال الحروف = ' + target, allMatched.filter(r => r.isLetterSumMatch).length, '—', '—', '—', '—', '—'],
    ['تفصيل — اختزال المجموع (ك+ح) = ' + target, allMatched.filter(r => r.isDensitySumMatch).length, '—', '—', '—', '—', '—'],
    ['عدد السور النورانية التي تحتوي مطابقات', new Set(allMatched.map(r => r.surahId)).size, 'من أصل 29', '—', '—', '—', '—']
  ];

  summaryRows.forEach((data, idx) => {
    const row = wsSummary.addRow(data);
    const isGrand = idx === 4;
    const isTotal29 = idx === 0;
    const bg = isGrand ? FILL_TOTAL : (isTotal29 ? 'FFECFDF5' : (idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC'));

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.font = {
        name: 'Calibri',
        size: isGrand ? 11.5 : 10.5,
        bold: isGrand || isTotal29 || colNumber === 1,
        color: { argb: isGrand ? TEXT_AMBER : (isTotal29 ? TEXT_EMERALD : TEXT_DARK) }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 ? 'right' : 'center',
        wrapText: true,
        indent: colNumber === 1 ? 1 : 0
      };
      if (colNumber >= 2 && colNumber <= 6 && typeof cell.value === 'number') {
        cell.numFmt = '#,##0';
      }
      cell.border = {
        top: { style: isGrand ? 'medium' : 'thin', color: { argb: isGrand ? BORDER_AMBER : BORDER_INNER } },
        bottom: { style: isGrand ? 'medium' : 'thin', color: { argb: isGrand ? BORDER_OUTER : BORDER_INNER } },
        right: colNumber === 1 ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } },
        left: colNumber === sumHeaders.length ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } }
      };
    });
    row.height = 28;
  });

  // Methodology footnote row
  const noteRow = wsSummary.addRow([
    'المنهجية المعتمدة: الرسم العثماني الصرف الموحّد • الألف الخنجرية (ٰ = 1) • الهمزة العثمانية (ـٔ = 1) • التاء المربوطة (ة = 400) • الشدّة حرف واحد • صفر استثناءات يدوية • دون تكرار البسملات.',
    '', '', '', '', '', ''
  ]);
  wsSummary.mergeCells(`A${noteRow.number}:G${noteRow.number}`);
  noteRow.height = 36;
  const noteCell = wsSummary.getCell(`A${noteRow.number}`);
  noteCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  noteCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF064E3B' } };
  noteCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  noteCell.border = {
    top: { style: 'thin', color: { argb: BORDER_OUTER } },
    bottom: { style: 'medium', color: { argb: BORDER_OUTER } },
    right: { style: 'medium', color: { argb: BORDER_OUTER } },
    left: { style: 'medium', color: { argb: BORDER_OUTER } }
  };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([new Uint8Array(buffer as ArrayBuffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  return {
    blob,
    fileName: `تقرير_الرقم_${target}_السور_النورانية_29.xlsx`
  };
}

export function triggerExcelDownload(blob: Blob, fileName: string): void {
  try {
    const safeBlob = blob.type
      ? blob
      : new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(safeBlob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.setAttribute('download', fileName);
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try {
        if (document.body.contains(a)) document.body.removeChild(a);
      } catch { /* ignore */ }
      try {
        URL.revokeObjectURL(url);
      } catch { /* ignore */ }
    }, 5000);
  } catch (err) {
    console.error('Excel download trigger failed:', err);
    throw err;
  }
}

export interface Shared14And29Verse {
  surahId: number;
  surahName: string;
  letters: string;
  keyValue: number;
  digitalRoot: number;
  verseNumber: number;
  text: string;
  wordCount: number;
  letterCount: number;
  jummalValue: number;
  jummalDigitSum: number;
  jummalRoot: number;
  densityVal: number;
  equationProduct: number;
  reasons14: string;
  reasons29: string;
}

type SharedResult = {
  verses: Shared14And29Verse[];
  totals: {
    count: number;
    sumVerseNumbers: number;
    sumWords: number;
    sumLetters: number;
    sumJummal: number;
    sumJummalDigitSum: number;
    sumJummalReduced: number;
    sumDensity: number;
    sumEquation: number;
    totalJummalDigitSum: number;
    totalJummalRoot: number;
  };
};

let cachedSharedData: SharedResult | null = null;

export function getShared14And29Verses(): SharedResult {
  if (cachedSharedData) return cachedSharedData;
  const allVerses: Verse[] = getNoorani29Verses();
  const nooraniMap = new Map(NOORANI_SURAHS.map(s => [s.id, s]));
  const shared: Shared14And29Verse[] = [];

  for (const v of allVerses) {
    const surah = nooraniMap.get(v.surahId || 0);
    if (!surah) continue;

    const comp = getCompatibilityDetails(v, surah);
    const ds = getDigitSum(v.jummalValue);
    const wDS = getDigitSum(v.wordCount);
    const lDS = getDigitSum(v.letterCount);
    const densityVal = v.wordCount + v.letterCount;
    const dDS = getDigitSum(densityVal);

    const m14: string[] = [];
    if (comp.isNooraniLetters14WordMatch) m14.push('كلمات = 14');
    if (comp.isNooraniLetters14LetterMatch) m14.push('حروف = 14');
    if (comp.isNooraniLetters14DensityMatch) m14.push('كثافة = 14');
    if (comp.isNooraniLetters14EquationMatch) m14.push('معادلة = 14');
    if (ds === 14) m14.push('اختزال الجُمّل = 14');
    if (wDS === 14) m14.push(`اختزال الكلمات = 14 (${v.wordCount})`);
    if (lDS === 14) m14.push(`اختزال الحروف = 14 (${v.letterCount})`);
    if (dDS === 14) m14.push(`اختزال المجموع = 14 (${densityVal})`);

    const m29: string[] = [];
    if (comp.isNooraniSurahs29WordMatch) m29.push('كلمات = 29');
    if (comp.isNooraniSurahs29LetterMatch) m29.push('حروف = 29');
    if (comp.isNooraniSurahs29DensityMatch) m29.push('كثافة = 29');
    if (comp.isNooraniSurahs29EquationMatch) m29.push('معادلة = 29');
    if (ds === 29) m29.push('اختزال الجُمّل = 29');
    if (wDS === 29) m29.push(`اختزال الكلمات = 29 (${v.wordCount})`);
    if (lDS === 29) m29.push(`اختزال الحروف = 29 (${v.letterCount})`);
    if (dDS === 29) m29.push(`اختزال المجموع = 29 (${densityVal})`);

    if (m14.length > 0 && m29.length > 0) {
      const vn = typeof v.verseNumber === 'number' ? v.verseNumber : (parseInt(String(v.verseNumber), 10) || 1);
      shared.push({
        surahId: surah.id,
        surahName: surah.name.split('(')[0].trim(),
        letters: surah.letters,
        keyValue: surah.keyValue,
        digitalRoot: surah.digitalRoot,
        verseNumber: vn,
        text: v.text,
        wordCount: v.wordCount,
        letterCount: v.letterCount,
        jummalValue: v.jummalValue,
        jummalDigitSum: ds,
        jummalRoot: reduceDigitalRoot(v.jummalValue),
        densityVal: v.wordCount + v.letterCount,
        equationProduct: Number(comp.newColumnProduct) || 0,
        reasons14: m14.join(' + '),
        reasons29: m29.join(' + ')
      });
    }
  }

  shared.sort((a, b) => a.surahId - b.surahId || a.verseNumber - b.verseNumber);

  const sumJummal = shared.reduce((a, r) => a + r.jummalValue, 0);
  cachedSharedData = {
    verses: shared,
    totals: {
      count: shared.length,
      sumVerseNumbers: shared.reduce((a, r) => a + r.verseNumber, 0),
      sumWords: shared.reduce((a, r) => a + r.wordCount, 0),
      sumLetters: shared.reduce((a, r) => a + r.letterCount, 0),
      sumJummal,
      sumJummalDigitSum: shared.reduce((a, r) => a + r.jummalDigitSum, 0),
      sumJummalReduced: shared.reduce((a, r) => a + r.jummalRoot, 0),
      sumDensity: shared.reduce((a, r) => a + r.densityVal, 0),
      sumEquation: shared.reduce((a, r) => a + r.equationProduct, 0),
      totalJummalDigitSum: getDigitSum(sumJummal),
      totalJummalRoot: reduceDigitalRoot(sumJummal)
    }
  };
  return cachedSharedData;
}

export async function generateShared14And29ExcelBlob(): Promise<{ blob: Blob; fileName: string }> {
  const { verses, totals } = getShared14And29Verses();

  const wb = new ExcelJS.Workbook();
  wb.creator = 'منظومة البنيان الرقمي للقرآن الكريم';
  wb.created = new Date();
  wb.views = [{ x: 0, y: 0, width: 28000, height: 16000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];

  const ws = wb.addWorksheet('الصندوق النوراني الذهبي', {
    views: [{ state: 'frozen', ySplit: 1, activeCell: 'A2', rightToLeft: true, showGridLines: true }]
  });

  const headers = [
    'م',
    'رقم السورة',
    'اسم السورة',
    'الفاتح النوراني',
    'رقم الآية',
    'نص الآية الكريمة (الرسم العثماني)',
    'عدد الكلمات',
    'عدد الحروف',
    'حساب الجُمّل',
    'اختزال الجُمّل',
    'الجذر الأحادي',
    'الكثافة (ك+ح)',
    'تحقق الرقم 14',
    'تحقق الرقم 29'
  ];
  const widths = [6, 11, 16, 14, 10, 88, 12, 12, 15, 14, 12, 13, 24, 22];
  ws.columns = headers.map((h, i) => ({ header: h, key: `sh${i}`, width: widths[i] }));

  // Golden treasure header
  const headerRow = ws.getRow(1);
  headerRow.height = 36;
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFEF3C7' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF78350F' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF451A03' } },
      bottom: { style: 'medium', color: { argb: 'FFF59E0B' } },
      right: colNumber === 1 ? { style: 'medium', color: { argb: 'FF451A03' } } : { style: 'thin', color: { argb: 'FF92400E' } },
      left: colNumber === headers.length ? { style: 'medium', color: { argb: 'FF451A03' } } : { style: 'thin', color: { argb: 'FF92400E' } }
    };
  });

  verses.forEach((v, idx) => {
    const row = ws.addRow([
      idx + 1,
      v.surahId,
      v.surahName,
      v.letters,
      v.verseNumber,
      v.text,
      v.wordCount,
      v.letterCount,
      v.jummalValue,
      v.jummalDigitSum,
      v.jummalRoot,
      v.densityVal,
      v.reasons14,
      v.reasons29
    ]);

    const bg = idx % 2 === 0 ? 'FFFFFBEB' : 'FFFFFFFF';
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const isAyah = colNumber === 6;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.font = {
        name: 'Calibri',
        size: isAyah ? 12 : 10.5,
        bold: [5, 9, 10, 11].includes(colNumber),
        color: { argb: colNumber === 9 ? 'FF78350F' : TEXT_DARK }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: isAyah ? 'right' : 'center',
        wrapText: isAyah || colNumber >= 13,
        indent: isAyah ? 1 : 0
      };
      if ([7, 8, 9, 10, 12].includes(colNumber)) cell.numFmt = '#,##0';
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFFDE68A' } },
        bottom: { style: 'thin', color: { argb: 'FFFDE68A' } },
        right: colNumber === 1 ? { style: 'medium', color: { argb: 'FF78350F' } } : { style: 'thin', color: { argb: 'FFFDE68A' } },
        left: colNumber === headers.length ? { style: 'medium', color: { argb: 'FF78350F' } } : { style: 'thin', color: { argb: 'FFFDE68A' } }
      };
    });
    row.height = computeRowHeight(v.text, widths[5]);
  });

  const lastRow = verses.length + 1;
  const totalRow = ws.addRow([
    verses.length,
    '—',
    `المجموع العام (${verses.length} آيات)`,
    '14 ∩ 29',
    { formula: `SUM(E2:E${lastRow})` },
    `مجموع الجُمّل = ${totals.sumJummal.toLocaleString('en-US')} ← اختزاله = ${totals.totalJummalDigitSum} ← الجذر = ${totals.totalJummalRoot}`,
    { formula: `SUM(G2:G${lastRow})` },
    { formula: `SUM(H2:H${lastRow})` },
    { formula: `SUM(I2:I${lastRow})` },
    { formula: `SUM(J2:J${lastRow})` },
    { formula: `SUM(K2:K${lastRow})` },
    { formula: `SUM(L2:L${lastRow})` },
    `اختزال المجموع = ${totals.totalJummalDigitSum}`,
    `جذر المجموع = ${totals.totalJummalRoot}`
  ]);
  styleTotalRow(totalRow, headers.length, new Set([1, 5, 7, 8, 9, 10, 11, 12]));

  const buffer = await wb.xlsx.writeBuffer();
  return {
    blob: new Blob([new Uint8Array(buffer as ArrayBuffer)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }),
    fileName: 'الصندوق_النوراني_الذهبي_14_و_29.xlsx'
  };
}

export interface NooraniDuaEntry {
  surahId: number;
  surahName: string;
  letters: string;
  verseNumber: number;
  title: string;
  text: string;
  wordCount: number;
  letterCount: number;
  jummalValue: number;
  jummalDigitSum: number;
  jummalRoot: number;
  densityVal: number;
  equationProduct: number;
  group: '14' | '29' | 'both';
  reasons14: string;
  reasons29: string;
}

const NOORANI_DUA_META: Array<{ surahId: number; verseNumber: number; title: string }> = [
  { surahId: 2, verseNumber: 127, title: 'دعاء إبراهيم وإسماعيل عليهما السلام بالقبول' },
  { surahId: 2, verseNumber: 201, title: 'دعاء خيري الدنيا والآخرة والوقاية من النار' },
  { surahId: 2, verseNumber: 250, title: 'دعاء الصبر والثبات والنصر' },
  { surahId: 2, verseNumber: 260, title: 'سؤال ودعاء إبراهيم لاطمئنان القلب' },
  { surahId: 3, verseNumber: 26, title: 'دعاء اللهم مالك الملك' },
  { surahId: 3, verseNumber: 173, title: 'ذكر التوكل والكفاية (حسبنا الله ونعم الوكيل)' },
  { surahId: 3, verseNumber: 194, title: 'دعاء أولي الألباب بالوفاء وعدم الخزي' },
  { surahId: 7, verseNumber: 126, title: 'دعاء الصبر وحسن الخاتمة على الإسلام' },
  { surahId: 7, verseNumber: 155, title: 'دعاء موسى عليه السلام بالمغفرة والرحمة' },
  { surahId: 7, verseNumber: 189, title: 'دعاء الوالدَين بالذرية الصالحة والشكر' },
  { surahId: 10, verseNumber: 10, title: 'دعاء وتسبيح أهل الجنة' },
  { surahId: 10, verseNumber: 88, title: 'دعاء موسى عليه السلام على فرعون وملئه' },
  { surahId: 12, verseNumber: 33, title: 'دعاء يوسف عليه السلام بالعصمة وصرف الكيد' },
  { surahId: 14, verseNumber: 37, title: 'دعاء إبراهيم للذرية والبيت الحرام' },
  { surahId: 14, verseNumber: 39, title: 'ثناء إبراهيم عليه السلام على سميع الدعاء' },
  { surahId: 14, verseNumber: 41, title: 'دعاء المغفرة للوالدَين وللمؤمنين' },
  { surahId: 19, verseNumber: 4, title: 'مناجاة زكريا عليه السلام' },
  { surahId: 20, verseNumber: 73, title: 'دعاء المغفرة وقبول الإيمان' },
  { surahId: 28, verseNumber: 16, title: 'دعاء موسى عليه السلام بالتوبة والمغفرة' },
  { surahId: 40, verseNumber: 8, title: 'دعاء حملة العرش للمؤمنين وأهليهم' }
];

type DuasResult = {
  duas: NooraniDuaEntry[];
  count14: number;
  count29: number;
  countBoth: number;
  totals: {
    count: number;
    sumWords: number;
    sumLetters: number;
    sumJummal: number;
    totalJummalDigitSum: number;
    totalJummalRoot: number;
  };
};

let cachedDuasData: DuasResult | null = null;

export function getNooraniDuasFrom14And29(): DuasResult {
  if (cachedDuasData) return cachedDuasData;
  const allVerses: Verse[] = getNoorani29Verses();
  const nooraniMap = new Map(NOORANI_SURAHS.map(s => [s.id, s]));
  const verseLookup = new Map<string, Verse>();
  for (const v of allVerses) {
    const vn = typeof v.verseNumber === 'number' ? v.verseNumber : (parseInt(String(v.verseNumber), 10) || 1);
    verseLookup.set(`${v.surahId}:${vn}`, v);
  }

  const duas: NooraniDuaEntry[] = [];
  for (const meta of NOORANI_DUA_META) {
    const v = verseLookup.get(`${meta.surahId}:${meta.verseNumber}`);
    const surah = nooraniMap.get(meta.surahId);
    if (!v || !surah) continue;

    const comp = getCompatibilityDetails(v, surah);
    const ds = getDigitSum(v.jummalValue);
    const wDS = getDigitSum(v.wordCount);
    const lDS = getDigitSum(v.letterCount);
    const densityVal = v.wordCount + v.letterCount;
    const dDS = getDigitSum(densityVal);

    const m14: string[] = [];
    if (comp.isNooraniLetters14WordMatch) m14.push('كلمات = 14');
    if (comp.isNooraniLetters14LetterMatch) m14.push('حروف = 14');
    if (comp.isNooraniLetters14DensityMatch) m14.push('كثافة = 14');
    if (comp.isNooraniLetters14EquationMatch) m14.push('معادلة = 14');
    if (ds === 14) m14.push('اختزال الجُمّل = 14');
    if (wDS === 14) m14.push(`اختزال الكلمات = 14 (${v.wordCount})`);
    if (lDS === 14) m14.push(`اختزال الحروف = 14 (${v.letterCount})`);
    if (dDS === 14) m14.push(`اختزال المجموع = 14 (${densityVal})`);

    const m29: string[] = [];
    if (comp.isNooraniSurahs29WordMatch) m29.push('كلمات = 29');
    if (comp.isNooraniSurahs29LetterMatch) m29.push('حروف = 29');
    if (comp.isNooraniSurahs29DensityMatch) m29.push('كثافة = 29');
    if (comp.isNooraniSurahs29EquationMatch) m29.push('معادلة = 29');
    if (ds === 29) m29.push('اختزال الجُمّل = 29');
    if (wDS === 29) m29.push(`اختزال الكلمات = 29 (${v.wordCount})`);
    if (lDS === 29) m29.push(`اختزال الحروف = 29 (${v.letterCount})`);
    if (dDS === 29) m29.push(`اختزال المجموع = 29 (${densityVal})`);

    if (m14.length === 0 && m29.length === 0) continue;

    const group: '14' | '29' | 'both' = m14.length > 0 && m29.length > 0
      ? 'both'
      : m14.length > 0
        ? '14'
        : '29';

    duas.push({
      surahId: surah.id,
      surahName: surah.name.split('(')[0].trim(),
      letters: surah.letters,
      verseNumber: meta.verseNumber,
      title: meta.title,
      text: v.text,
      wordCount: v.wordCount,
      letterCount: v.letterCount,
      jummalValue: v.jummalValue,
      jummalDigitSum: ds,
      jummalRoot: reduceDigitalRoot(v.jummalValue),
      densityVal,
      equationProduct: Number(comp.newColumnProduct) || 0,
      group,
      reasons14: m14.join(' + '),
      reasons29: m29.join(' + ')
    });
  }

  const sumJummal = duas.reduce((a, d) => a + d.jummalValue, 0);
  cachedDuasData = {
    duas,
    count14: duas.filter(d => d.group === '14' || d.group === 'both').length,
    count29: duas.filter(d => d.group === '29' || d.group === 'both').length,
    countBoth: duas.filter(d => d.group === 'both').length,
    totals: {
      count: duas.length,
      sumWords: duas.reduce((a, d) => a + d.wordCount, 0),
      sumLetters: duas.reduce((a, d) => a + d.letterCount, 0),
      sumJummal,
      totalJummalDigitSum: getDigitSum(sumJummal),
      totalJummalRoot: reduceDigitalRoot(sumJummal)
    }
  };
  return cachedDuasData;
}

export async function generateNooraniDuasExcelBlob(): Promise<{ blob: Blob; fileName: string }> {
  const { duas, totals } = getNooraniDuasFrom14And29();

  const wb = new ExcelJS.Workbook();
  wb.creator = 'منظومة البنيان الرقمي للقرآن الكريم';
  wb.created = new Date();
  wb.views = [{ x: 0, y: 0, width: 28000, height: 16000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];

  const ws = wb.addWorksheet('الأدعية النورانية 14 و 29', {
    views: [{ state: 'frozen', ySplit: 1, activeCell: 'A2', rightToLeft: true, showGridLines: true }]
  });

  const headers = [
    'م',
    'التصنيف',
    'مسمى الدعاء النوراني',
    'السورة (الفاتح)',
    'رقم الآية',
    'نص الآية الكريمة (الرسم العثماني)',
    'الكلمات',
    'الحروف',
    'حساب الجُمّل',
    'اختزال الجُمّل',
    'الجذر',
    'الكثافة',
    'سبب الدخول في (14 / 29)'
  ];
  const widths = [6, 12, 34, 18, 10, 88, 10, 10, 14, 13, 10, 11, 30];
  ws.columns = headers.map((h, i) => ({ header: h, key: `d${i}`, width: widths[i] }));

  const headerRow = ws.getRow(1);
  headerRow.height = 36;
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFEF3C7' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064E3B' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF022C22' } },
      bottom: { style: 'medium', color: { argb: 'FFF59E0B' } },
      right: colNumber === 1 ? { style: 'medium', color: { argb: 'FF022C22' } } : { style: 'thin', color: { argb: 'FF042F2E' } },
      left: colNumber === headers.length ? { style: 'medium', color: { argb: 'FF022C22' } } : { style: 'thin', color: { argb: 'FF042F2E' } }
    };
  });

  duas.forEach((d, idx) => {
    const groupLabel = d.group === 'both' ? '14 ∩ 29' : d.group === '14' ? 'الرقم 14' : 'الرقم 29';
    const reasons = [d.reasons14, d.reasons29].filter(Boolean).join(' • ');
    const row = ws.addRow([
      idx + 1,
      groupLabel,
      d.title,
      `${d.surahName} (${d.letters})`,
      d.verseNumber,
      d.text,
      d.wordCount,
      d.letterCount,
      d.jummalValue,
      d.jummalDigitSum,
      d.jummalRoot,
      d.densityVal,
      reasons
    ]);

    const bg = d.group === '29' ? 'FFFFFBEB' : (idx % 2 === 0 ? 'FFECFDF5' : 'FFFFFFFF');
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const isAyah = colNumber === 6;
      const isTitle = colNumber === 3;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.font = {
        name: 'Calibri',
        size: isAyah ? 11.5 : 10.5,
        bold: colNumber === 2 || colNumber === 5 || colNumber === 9 || colNumber === 11,
        color: { argb: colNumber === 2 ? (d.group === '29' ? 'FF78350F' : 'FF064E3B') : TEXT_DARK }
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: isAyah || isTitle ? 'right' : 'center',
        wrapText: isAyah || isTitle || colNumber === 13,
        indent: isAyah || isTitle ? 1 : 0
      };
      if ([7, 8, 9, 10, 12].includes(colNumber)) cell.numFmt = '#,##0';
      cell.border = {
        top: { style: 'thin', color: { argb: BORDER_INNER } },
        bottom: { style: 'thin', color: { argb: BORDER_INNER } },
        right: colNumber === 1 ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } },
        left: colNumber === headers.length ? { style: 'medium', color: { argb: BORDER_OUTER } } : { style: 'thin', color: { argb: BORDER_INNER } }
      };
    });
    row.height = computeRowHeight(d.text, widths[5]);
  });

  const lastRow = duas.length + 1;
  const totalRow = ws.addRow([
    duas.length,
    'المجموع',
    `إجمالي الأدعية النورانية (${duas.length} دعاءً)`,
    '14 و 29',
    '—',
    `إجمالي الجُمّل = ${totals.sumJummal.toLocaleString('en-US')} ← اختزاله = ${totals.totalJummalDigitSum} ← الجذر = ${totals.totalJummalRoot}`,
    { formula: `SUM(G2:G${lastRow})` },
    { formula: `SUM(H2:H${lastRow})` },
    { formula: `SUM(I2:I${lastRow})` },
    { formula: `SUM(J2:J${lastRow})` },
    totals.totalJummalRoot,
    { formula: `SUM(L2:L${lastRow})` },
    `جذر المجموع = ${totals.totalJummalRoot}`
  ]);
  styleTotalRow(totalRow, headers.length, new Set([1, 7, 8, 9, 10, 11, 12]));

  const buffer = await wb.xlsx.writeBuffer();
  return {
    blob: new Blob([new Uint8Array(buffer as ArrayBuffer)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }),
    fileName: 'الأدعية_النورانية_14_و_29.xlsx'
  };
}
