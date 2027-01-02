import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  Crown,
  Search,
  ChevronRight,
  ChevronLeft,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  FileSpreadsheet
} from 'lucide-react';
import {
  getShared14And29Verses,
  generateShared14And29ExcelBlob,
  getNooraniConstantData,
  generateNooraniConstantExcelBlob,
  triggerExcelDownload,
  NooraniConstantTarget
} from '../utils/nooraniConstantsExcel';
import goldenChestImg from '../assets/images/golden_noorani_chest_1798870667262.jpg';

interface GoldenTreasureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type BoxView = 'shared' | '14' | '29';

const PAGE_SIZE = 30;

export const GoldenTreasureModal: React.FC<GoldenTreasureModalProps> = ({ isOpen, onClose }) => {
  const [activeView, setActiveView] = useState<BoxView>('shared');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [downloadingKey, setDownloadingKey] = useState<BoxView | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Instantaneous module-cached reads — zero lag when opening the box
  const sharedData = useMemo(() => (isOpen ? getShared14And29Verses() : null), [isOpen]);
  const data14 = useMemo(() => (isOpen ? getNooraniConstantData(14) : null), [isOpen]);
  const data29 = useMemo(() => (isOpen ? getNooraniConstantData(29) : null), [isOpen]);

  // Lock background page scroll while modal is open so mouse wheel always scrolls inside the box
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const rafId = requestAnimationFrame(() => {
      scrollContainerRef.current?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeView, searchQuery]);

  // Reset scroll position to the start whenever view or page changes
  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTo({ top: 0, left: 0 });
    }
  }, [isOpen, activeView, currentPage]);

  const scrollInside = (deltaTop: number, deltaLeft: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollBy({ top: deltaTop, left: deltaLeft, behavior: 'smooth' });
    el.focus({ preventScroll: true });
  };

  const scrollToStart = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    el.focus({ preventScroll: true });
  };

  if (!isOpen || !sharedData || !data14 || !data29) return null;

  const handleDownloadFile = async (key: BoxView) => {
    try {
      setDownloadingKey(key);
      setDownloadMsg(null);
      const result = key === 'shared'
        ? await generateShared14And29ExcelBlob()
        : await generateNooraniConstantExcelBlob(key === '14' ? (14 as NooraniConstantTarget) : (29 as NooraniConstantTarget));
      triggerExcelDownload(result.blob, result.fileName);
      setDownloadMsg(`تم تجهيز وتحميل الملف السليم: ${result.fileName} بنجاح ✨`);
    } catch (err) {
      console.error('Golden Box Excel download failed:', err);
      setDownloadMsg('تعذّر تجهيز ملف الإكسيل، يرجى المحاولة مرة أخرى.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const trimmed = searchQuery.trim();
  const filteredShared = sharedData.verses.filter((v) => {
    if (!trimmed) return true;
    return v.surahName.includes(trimmed) || v.text.includes(trimmed) || String(v.verseNumber) === trimmed;
  });

  const activeConstant = activeView === '14' ? data14 : activeView === '29' ? data29 : null;
  const filteredConstant = activeConstant
    ? activeConstant.allMatched.filter((v) => {
        if (!trimmed) return true;
        return v.surahName.includes(trimmed) || v.text.includes(trimmed) || String(v.verseNumber) === trimmed;
      })
    : [];

  const totalPages = activeConstant ? Math.max(1, Math.ceil(filteredConstant.length / PAGE_SIZE)) : 1;
  const safePage = Math.min(currentPage, totalPages);
  const pagedConstant = activeConstant
    ? filteredConstant.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0f0a02]/85 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="الصندوق النوراني الذهبي"
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[97vw] xl:max-w-7xl h-[93vh] max-h-[93vh] flex flex-col rounded-3xl overflow-hidden bg-[#fffbeb] border-4 border-[#f59e0b] shadow-[0_0_55px_rgba(251,191,36,0.55)]"
      >
        {/* Real 3D Golden Chest Header with Engraved Authentic Quranic Verse */}
        <div className="relative bg-[#2a1205] border-b-4 border-[#fbbf24] overflow-hidden shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الصندوق النوراني الذهبي"
            className="absolute top-2.5 left-2.5 z-20 w-9 h-9 rounded-full bg-[#451a03]/95 hover:bg-[#78350f] border-2 border-[#fde68a] text-[#fef3c7] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col lg:flex-row items-center gap-3 px-3.5 py-2.5 sm:px-5 sm:py-3">
            {/* Real Ornate Golden Chest Image with Engraved Authentic Uthmani Verse on its Front Plaque */}
            <div className="@container relative w-full max-w-[330px] sm:max-w-[390px] aspect-[16/9] rounded-2xl overflow-hidden border-2 border-[#fbbf24] shadow-[0_0_25px_rgba(251,191,36,0.45)] shrink-0">
              <img
                src={goldenChestImg}
                alt="الصندوق النوراني الذهبي"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {/* Engraved Plaque positioned squarely inside the smooth blank gold front panel of the chest body */}
              <div
                dir="rtl"
                className="pointer-events-none absolute top-[62%] left-[34.5%] w-[31%] h-[16.5%] flex flex-col items-center justify-center text-center px-1 select-none"
              >
                <span className="font-['Amiri','Traditional_Arabic','Scheherazade_New',serif] font-bold text-[#240e02] text-[2.65cqw] leading-[1.28] whitespace-nowrap [text-shadow:0_0.6px_0_rgba(255,248,200,0.92),0_-0.4px_0_rgba(92,38,8,0.45)]">
                  ﴿إِنَّا نَحْنُ نَزَّلْنَا ٱلذِّكْرَ
                </span>
                <span className="font-['Amiri','Traditional_Arabic','Scheherazade_New',serif] font-bold text-[#240e02] text-[2.65cqw] leading-[1.28] whitespace-nowrap [text-shadow:0_0.6px_0_rgba(255,248,200,0.92),0_-0.4px_0_rgba(92,38,8,0.45)]">
                  وَإِنَّا لَهُۥ لَحَٰفِظُونَ﴾
                </span>
              </div>
            </div>

            {/* Box Title + Direct File Cards Matching the Outside Definitions */}
            <div className="flex-1 w-full text-center lg:text-right space-y-2">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 pl-9 lg:pl-10">
                <span className="inline-flex items-center gap-1.5 bg-[#fde047] text-[#451a03] border border-white px-3 py-0.5 rounded-full text-xs font-black">
                  <Crown className="w-3.5 h-3.5 text-[#92400e]" />
                  <span>الصندوق النوراني الذهبي (14 ∩ 29)</span>
                </span>
              </div>

              {/* 3 Matching File Cards inside the Box (exact same definitions as outside) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {/* Shared 11 verses */}
                <div
                  className={`rounded-xl border-2 p-2.5 text-right transition-all ${
                    activeView === 'shared'
                      ? 'bg-[#fef3c7] border-white shadow-md'
                      : 'bg-[#451a03] border-[#d97706] text-[#fef3c7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveView('shared')}
                    className="w-full text-right cursor-pointer"
                  >
                    <div className={`text-xs font-black ${activeView === 'shared' ? 'text-[#451a03]' : 'text-[#fde68a]'}`}>
                      الآيات المشتركة (14 ∩ 29) • {sharedData.totals.count} آية
                    </div>
                    <div className={`text-[10.5px] font-bold mt-0.5 ${activeView === 'shared' ? 'text-[#78350f]' : 'text-[#fef3c7]/90'}`}>
                      كلمات: {sharedData.totals.sumWords} • حروف: {sharedData.totals.sumLetters} • جُمّل: {sharedData.totals.sumJummal.toLocaleString('en-US')} (جذر {sharedData.totals.totalJummalRoot})
                    </div>
                  </button>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveView('shared')}
                      className="flex-1 text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] cursor-pointer"
                    >
                      عرض داخل الصندوق
                    </button>
                    <button
                      type="button"
                      disabled={downloadingKey !== null}
                      onClick={() => handleDownloadFile('shared')}
                      className="text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#b45309] hover:bg-[#92400e] text-white flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3 h-3" />
                      {downloadingKey === 'shared' ? '...' : '.xlsx'}
                    </button>
                  </div>
                </div>

                {/* File 14 — exact same definition as outside */}
                <div
                  className={`rounded-xl border-2 p-2.5 text-right transition-all ${
                    activeView === '14'
                      ? 'bg-[#ecfdf5] border-[#34d399] shadow-md'
                      : 'bg-[#064e3b] border-[#059669] text-[#ecfdf5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveView('14')}
                    className="w-full text-right cursor-pointer"
                  >
                    <div className={`text-xs font-black ${activeView === '14' ? 'text-[#022c22]' : 'text-[#a7f3d0]'}`}>
                      ملف الرقم (14) — الحروف النورانية
                    </div>
                    <div className={`text-[10.5px] font-bold mt-0.5 ${activeView === '14' ? 'text-[#065f46]' : 'text-[#ecfdf5]/90'}`}>
                      مطابقات البرنامج ({data14.appMatchesCount}) + اختزالات (402) • الموحّد: {data14.totals.count} آية
                    </div>
                  </button>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveView('14')}
                      className="flex-1 text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#064e3b] hover:bg-[#065f46] text-white cursor-pointer"
                    >
                      فتح الملف ({data14.totals.count})
                    </button>
                    <button
                      type="button"
                      disabled={downloadingKey !== null}
                      onClick={() => handleDownloadFile('14')}
                      className="text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#047857] hover:bg-[#065f46] text-white flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3 h-3" />
                      {downloadingKey === '14' ? '...' : '.xlsx'}
                    </button>
                  </div>
                </div>

                {/* File 29 — exact same definition as outside */}
                <div
                  className={`rounded-xl border-2 p-2.5 text-right transition-all ${
                    activeView === '29'
                      ? 'bg-[#fef3c7] border-[#fbbf24] shadow-md'
                      : 'bg-[#78350f] border-[#d97706] text-[#fef3c7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveView('29')}
                    className="w-full text-right cursor-pointer"
                  >
                    <div className={`text-xs font-black ${activeView === '29' ? 'text-[#451a03]' : 'text-[#fde68a]'}`}>
                      ملف الرقم (29) — السور النورانية
                    </div>
                    <div className={`text-[10.5px] font-bold mt-0.5 ${activeView === '29' ? 'text-[#78350f]' : 'text-[#fef3c7]/90'}`}>
                      مطابقات البرنامج ({data29.appMatchesCount}) + اختزالات (12) • الموحّد: {data29.totals.count} آيات
                    </div>
                  </button>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveView('29')}
                      className="flex-1 text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#92400e] hover:bg-[#78350f] text-[#fef3c7] cursor-pointer"
                    >
                      فتح الملف ({data29.totals.count})
                    </button>
                    <button
                      type="button"
                      disabled={downloadingKey !== null}
                      onClick={() => handleDownloadFile('29')}
                      className="text-[10.5px] font-black py-1 px-2 rounded-lg bg-[#b45309] hover:bg-[#92400e] text-white flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3 h-3" />
                      {downloadingKey === '29' ? '...' : '.xlsx'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter / Search & Internal Navigation Controls Bar */}
        <div className="bg-[#fef3c7] border-b-2 border-[#f59e0b] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-black text-[#451a03]">
            <FileSpreadsheet className="w-4 h-4 text-[#92400e]" />
            <span>
              {activeView === 'shared'
                ? `عرض: الآيات المشتركة (${filteredShared.length} آية)`
                : activeView === '14'
                  ? `عرض: ملف الرقم 14 — الحروف النورانية (${filteredConstant.length} آية)`
                  : `عرض: ملف الرقم 29 — السور النورانية (${filteredConstant.length} آية)`}
            </span>

            {/* Visible internal directional arrows right inside the Golden Box */}
            <div className="flex items-center gap-1 mr-1 bg-[#fffbeb] border-2 border-[#d97706] rounded-xl px-1.5 py-0.5">
              <span className="text-[10px] font-black text-[#78350f] hidden sm:inline px-1">التحرك بالداخل:</span>
              <button
                type="button"
                onClick={() => scrollInside(-260, 0)}
                title="التحرك لأعلى داخل الصندوق"
                aria-label="التحرك لأعلى"
                className="w-7 h-7 rounded-lg bg-[#fde68a] hover:bg-[#fbbf24] text-[#451a03] border border-[#d97706] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollInside(260, 0)}
                title="التحرك لأسفل داخل الصندوق"
                aria-label="التحرك لأسفل"
                className="w-7 h-7 rounded-lg bg-[#fde68a] hover:bg-[#fbbf24] text-[#451a03] border border-[#d97706] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollInside(0, 280)}
                title="التحرك لليمين داخل الصندوق"
                aria-label="التحرك لليمين"
                className="w-7 h-7 rounded-lg bg-[#fde68a] hover:bg-[#fbbf24] text-[#451a03] border border-[#d97706] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollInside(0, -280)}
                title="التحرك لليسار داخل الصندوق"
                aria-label="التحرك لليسار"
                className="w-7 h-7 rounded-lg bg-[#fde68a] hover:bg-[#fbbf24] text-[#451a03] border border-[#d97706] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={scrollToStart}
                title="العودة لبداية الجدول"
                aria-label="العودة لبداية الجدول"
                className="h-7 px-2 rounded-lg bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] text-[10px] font-black flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden md:inline">الأول</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:min-w-[240px]">
              <Search className="w-4 h-4 text-[#78350f] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بنص الآية أو السورة أو رقم الآية..."
                className="w-full pr-9 pl-3 py-1.5 rounded-xl bg-white text-[#0f172a] border-2 border-[#d97706] text-xs font-bold focus:outline-none focus:border-[#064e3b]"
              />
            </div>

            {activeConstant && totalPages > 1 && (
              <div className="flex items-center gap-1 shrink-0 text-xs font-black text-[#451a03]">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-white border border-[#d97706] disabled:opacity-40 cursor-pointer"
                  title="الصفحة السابقة"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="font-mono px-1.5">{safePage} / {totalPages}</span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg bg-white border border-[#d97706] disabled:opacity-40 cursor-pointer"
                  title="الصفحة التالية"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Single Unified Internal Scroll Container (Vertical + Horizontal right inside the box) */}
        <div
          ref={scrollContainerRef}
          tabIndex={-1}
          aria-label="جدول آيات الصندوق النوراني الذهبي القابل للتمرير"
          className="flex-1 min-h-0 overflow-auto overscroll-contain p-2.5 sm:p-3.5 bg-[#fef9e7] focus:outline-none [scrollbar-color:#b45309_#fde68a] [scrollbar-width:auto]"
        >
          <div className="min-w-max w-full rounded-xl border-2 border-[#d97706] shadow-sm bg-white">
            {activeView === 'shared' ? (
              <table className="w-full text-center border-collapse">
                <thead className="sticky top-0 z-10 shadow-xs">
                  <tr className="bg-[#78350f] text-[#fef3c7] text-xs font-black">
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">م</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">السورة (الفاتح)</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الآية</th>
                    <th className="py-3 px-4 border-b-2 border-[#f59e0b] text-right min-w-[420px] lg:min-w-[560px]">نص الآية الكريمة</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكلمات</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الحروف</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجُمّل</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">اختزال الجُمّل</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجذر</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكثافة</th>
                    <th className="py-3 px-3 border-b-2 border-[#f59e0b] min-w-[165px]">سبب الاشتراك</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShared.map((v, idx) => (
                    <tr
                      key={`${v.surahId}:${v.verseNumber}`}
                      className={idx % 2 === 0 ? 'bg-[#fffbeb] hover:bg-[#fef3c7]' : 'bg-white hover:bg-[#fef3c7]'}
                    >
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-xs text-[#78350f]">
                        {idx + 1}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] text-xs font-black text-[#022c22] whitespace-nowrap">
                        {v.surahName} ({v.surahId})
                        <span className="block text-[10px] font-bold text-[#92400e]">{v.letters}</span>
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#064e3b]">
                        {v.verseNumber}
                      </td>
                      <td className="py-4 px-5 border-b border-[#fde68a] quran-font text-right text-base sm:text-lg text-[#0f172a] font-bold leading-[2.15]">
                        {v.text}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                        {v.wordCount}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                        {v.letterCount}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#78350f]">
                        {v.jummalValue.toLocaleString('en-US')}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#064e3b] bg-[#ecfdf5]/70">
                        {v.jummalDigitSum}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#451a03] bg-[#fef3c7]/80">
                        {v.jummalRoot}
                      </td>
                      <td className="py-4 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                        {v.densityVal}
                      </td>
                      <td className="py-4 px-3 border-b border-[#fde68a] text-[11px] font-bold text-[#78350f]">
                        <div>{v.reasons14}</div>
                        <div className="text-[#065f46] mt-0.5">{v.reasons29}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#fde68a] text-[#451a03] font-black text-sm border-t-4 border-[#d97706]">
                    <td className="py-3 px-2 font-mono">{sharedData.totals.count}</td>
                    <td className="py-3 px-2 whitespace-nowrap">المجموع العام</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumVerseNumbers.toLocaleString('en-US')}</td>
                    <td className="py-3 px-5 text-right text-xs sm:text-sm">
                      إجمالي الجُمّل ({sharedData.totals.sumJummal.toLocaleString('en-US')}) ← اختزاله ({sharedData.totals.totalJummalDigitSum}) ← الجذر ({sharedData.totals.totalJummalRoot})
                    </td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumWords}</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumLetters}</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumJummal.toLocaleString('en-US')}</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumJummalDigitSum}</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumJummalReduced}</td>
                    <td className="py-3 px-2 font-mono">{sharedData.totals.sumDensity}</td>
                    <td className="py-3 px-2 text-xs">جذر المجموع: {sharedData.totals.totalJummalRoot}</td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <table className="w-full text-center border-collapse">
                <thead className="sticky top-0 z-10 shadow-xs">
                  <tr className={`text-xs font-black ${activeView === '14' ? 'bg-[#064e3b] text-white' : 'bg-[#78350f] text-[#fef3c7]'}`}>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">م</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">السورة (الفاتح)</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الآية</th>
                    <th className="py-3 px-4 border-b-2 border-[#f59e0b] text-right min-w-[420px] lg:min-w-[560px]">نص الآية الكريمة</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكلمات</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الحروف</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجُمّل</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">اختزال الجُمّل</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجذر</th>
                    <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكثافة</th>
                    <th className="py-3 px-3 border-b-2 border-[#f59e0b] min-w-[180px]">أسباب التطابق</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedConstant.map((item, idx) => (
                    <tr
                      key={`${item.surahId}:${item.verseNumber}`}
                      className={idx % 2 === 0 ? 'bg-white hover:bg-[#fef3c7]' : 'bg-[#f8fafc] hover:bg-[#fef3c7]'}
                    >
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-xs text-[#475569]">
                        {(safePage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] text-xs font-black text-[#022c22] whitespace-nowrap">
                        {item.surahName} ({item.surahId})
                        <span className="block text-[10px] font-bold text-[#92400e]">{item.letters}</span>
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#064e3b]">
                        {item.verseNumber}
                      </td>
                      <td className="py-3.5 px-5 border-b border-[#e2e8f0] quran-font text-right text-base sm:text-lg text-[#0f172a] font-bold leading-[2.15]">
                        {item.text}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#0f172a]">
                        {item.wordCount}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#0f172a]">
                        {item.letterCount}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#78350f]">
                        {item.jummalValue.toLocaleString('en-US')}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#064e3b] bg-[#ecfdf5]/60">
                        {item.jummalDigitSum}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#451a03] bg-[#fef3c7]/70">
                        {item.jummalRoot}
                      </td>
                      <td className="py-3.5 px-2 border-b border-[#e2e8f0] font-mono font-black text-sm text-[#0f172a]">
                        {item.densityVal}
                      </td>
                      <td className="py-3.5 px-3 border-b border-[#e2e8f0] text-[11px] font-bold text-[#065f46]">
                        {item.matchReasons}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-[#2a1205] border-t-4 border-[#fbbf24] px-4 py-2.5 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
          <div className="text-xs font-bold text-[#fde68a] text-center sm:text-right">
            {downloadMsg || 'استخدم أسهم التحرك بالداخل أو أسهم لوحة المفاتيح أو عجلة الماوس للتنقل داخل الصندوق بحرية'}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => handleDownloadFile(activeView)}
              className="bg-[#fbbf24] hover:bg-[#f59e0b] text-[#451a03] font-black text-xs sm:text-sm px-4 py-2 rounded-xl border-2 border-[#fef3c7] flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>
                {downloadingKey !== null
                  ? 'جاري التجهيز...'
                  : activeView === 'shared'
                    ? 'تحميل إكسيل الصندوق النوراني (.xlsx)'
                    : activeView === '14'
                      ? 'تحميل إكسيل الرقم 14 (.xlsx)'
                      : 'تحميل إكسيل الرقم 29 (.xlsx)'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] font-black text-xs sm:text-sm px-4 py-2 rounded-xl border border-[#fde68a] cursor-pointer transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GoldenTreasureModal;
