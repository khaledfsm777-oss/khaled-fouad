import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  BookOpen,
  Copy,
  Check,
  Search,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Maximize2,
  Minimize2
} from 'lucide-react';
import {
  getNooraniDuasFrom14And29,
  generateNooraniDuasExcelBlob,
  triggerExcelDownload
} from '../utils/nooraniConstantsExcel';
import { copyToClipboard } from '../utils/clipboard';

interface NooraniDuasModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DuaFilter = 'all' | '14' | '29';

export const NooraniDuasModal: React.FC<NooraniDuasModalProps> = ({ isOpen, onClose }) => {
  const [duaFilter, setDuaFilter] = useState<DuaFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const duasData = useMemo(() => {
    if (!isOpen) return null;
    try {
      return getNooraniDuasFrom14And29();
    } catch (err) {
      console.error('Failed to load Noorani Duas:', err);
      return null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const rafId = requestAnimationFrame(() => {
      try {
        scrollContainerRef.current?.focus({ preventScroll: true });
      } catch {
        scrollContainerRef.current?.focus();
      }
    });
    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    try {
      el.scrollTo({ top: 0 });
    } catch {
      el.scrollTop = 0;
    }
  }, [isOpen, duaFilter, searchQuery]);

  const focusScroller = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  };

  const scrollInside = (deltaTop: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    try {
      el.scrollBy({ top: deltaTop, behavior: 'smooth' });
    } catch {
      el.scrollTop += deltaTop;
    }
    focusScroller();
  };

  const scrollToEdge = (edge: 'top' | 'bottom') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const targetTop = edge === 'top' ? 0 : el.scrollHeight;
    try {
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
    } catch {
      el.scrollTop = targetTop;
    }
    focusScroller();
  };

  if (!isOpen || !duasData) return null;

  const trimmed = searchQuery.trim();
  const filteredDuas = (duasData.duas || []).filter((d) => {
    if (duaFilter === '14' && d.group !== '14' && d.group !== 'both') return false;
    if (duaFilter === '29' && d.group !== '29' && d.group !== 'both') return false;
    if (!trimmed) return true;
    return (
      d.title.includes(trimmed) ||
      d.surahName.includes(trimmed) ||
      d.text.includes(trimmed) ||
      String(d.verseNumber) === trimmed
    );
  });

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setDownloadMsg(null);
      const { blob, fileName } = await generateNooraniDuasExcelBlob();
      triggerExcelDownload(blob, fileName);
      setDownloadMsg(`تم تحميل ${fileName} بنجاح ✨`);
    } catch (err) {
      console.error('Noorani Duas Excel export failed:', err);
      setDownloadMsg('تعذّر تجهيز ملف الأدعية النورانية، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyDua = async (key: string, text: string, refLabel: string) => {
    try {
      const ok = await copyToClipboard(`﴿${text}﴾ [${refLabel}]`);
      if (ok) {
        setCopiedKey(key);
        setDownloadMsg(`تم نسخ الدعاء (${refLabel}) بنجاح ✨`);
        setTimeout(() => {
          setCopiedKey((prev) => (prev === key ? null : prev));
        }, 2000);
      }
    } catch (err) {
      console.error('Copy dua failed:', err);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#022c22]/85 backdrop-blur-xs ${
        isExpanded ? 'p-0' : 'p-1 sm:p-2'
      }`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="الأدعية النورانية المستقلة"
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col overflow-hidden bg-[#f8faf9] border-[#059669] shadow-2xl ${
          isExpanded
            ? 'w-screen h-screen max-w-none max-h-none rounded-none border-2'
            : 'w-[98vw] max-w-[1600px] h-[96vh] max-h-[96vh] rounded-2xl border-4'
        }`}
      >
        {/* Compact High-Efficiency Header */}
        <div className="relative bg-[#064e3b] px-3 py-2.5 sm:px-5 sm:py-3 border-b-4 border-[#d97706] shrink-0">
          {/* Top-left Window Controls (Expand + Close) */}
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? 'تصغير الشاشة' : 'تكبير الشاشة بالكامل'}
              title={isExpanded ? 'تصغير الشاشة' : 'ملء الشاشة بالكامل'}
              className="w-9 h-9 rounded-full bg-[#022c22] hover:bg-[#065f46] border-2 border-[#fde68a] text-[#fef3c7] flex items-center justify-center cursor-pointer transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الأدعية النورانية"
              title="إغلاق"
              className="w-9 h-9 rounded-full bg-[#022c22] hover:bg-[#065f46] border-2 border-[#6ee7b7] text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            {/* Row 1: Title + Badge + Totals */}
            <div className="flex flex-wrap items-center justify-between gap-2 pl-22">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 bg-[#fef3c7] text-[#451a03] border border-[#f59e0b] px-2.5 py-0.5 rounded-full text-[11px] font-black">
                  <BookOpen className="w-3.5 h-3.5 text-[#064e3b]" />
                  <span>قسم مستقل</span>
                </span>
                <h2 className="text-base sm:text-xl font-black text-white">
                  الأدعية النورانية ({duasData.totals.count} دعاءً قرآنياً مباركاً)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
                <span className="bg-[#022c22] text-[#d1fae5] border border-[#34d399] rounded-lg px-2.5 py-1">
                  الكلمات: <span className="font-mono text-white">{duasData.totals.sumWords}</span>
                </span>
                <span className="bg-[#022c22] text-[#d1fae5] border border-[#34d399] rounded-lg px-2.5 py-1">
                  الحروف: <span className="font-mono text-white">{duasData.totals.sumLetters.toLocaleString('en-US')}</span>
                </span>
                <span className="bg-[#fef3c7] text-[#451a03] border border-white rounded-lg px-2.5 py-1">
                  الجُمّل: <span className="font-mono">{duasData.totals.sumJummal.toLocaleString('en-US')}</span> ← {duasData.totals.totalJummalDigitSum} ← جذر {duasData.totals.totalJummalRoot}
                </span>
              </div>
            </div>

            {/* Row 2: Filters + Search + Visible Internal Scroll Arrows */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDuaFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 cursor-pointer transition-colors ${
                    duaFilter === 'all'
                      ? 'bg-[#fef3c7] text-[#451a03] border-white'
                      : 'bg-[#022c22] text-[#d1fae5] border-[#059669] hover:bg-[#065f46]'
                  }`}
                >
                  الكل ({duasData.totals.count})
                </button>
                <button
                  type="button"
                  onClick={() => setDuaFilter('14')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 cursor-pointer transition-colors ${
                    duaFilter === '14'
                      ? 'bg-[#ecfdf5] text-[#064e3b] border-[#34d399]'
                      : 'bg-[#022c22] text-[#d1fae5] border-[#059669] hover:bg-[#065f46]'
                  }`}
                >
                  الرقم 14 ({duasData.count14})
                </button>
                <button
                  type="button"
                  onClick={() => setDuaFilter('29')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border-2 cursor-pointer transition-colors ${
                    duaFilter === '29'
                      ? 'bg-[#fde68a] text-[#451a03] border-[#f59e0b]'
                      : 'bg-[#022c22] text-[#fef3c7] border-[#d97706] hover:bg-[#78350f]'
                  }`}
                >
                  الرقم 29 ({duasData.count29})
                </button>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#064e3b] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث في الأدعية أو اسم السورة..."
                    className="w-full pr-9 pl-3 py-1.5 rounded-xl bg-white text-[#0f172a] border-2 border-[#6ee7b7] text-xs font-bold focus:outline-none focus:border-[#f59e0b]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 bg-[#022c22] border-2 border-[#34d399] rounded-xl px-2 py-1">
                <span className="text-[11px] font-black text-[#d1fae5] px-1 hidden md:inline">التحرك بالداخل:</span>
                <button
                  type="button"
                  onClick={() => scrollInside(-380)}
                  title="التحرك لأعلى"
                  aria-label="التحرك لأعلى"
                  className="h-7 px-2 rounded-lg bg-[#065f46] hover:bg-[#059669] text-white text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">أعلى</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollInside(380)}
                  title="التحرك لأسفل"
                  aria-label="التحرك لأسفل"
                  className="h-7 px-2 rounded-lg bg-[#065f46] hover:bg-[#059669] text-white text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">أسفل</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToEdge('top')}
                  title="أول الأدعية"
                  aria-label="أول الأدعية"
                  className="h-7 px-2 rounded-lg bg-[#fbbf24] hover:bg-[#f59e0b] text-[#451a03] text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>الأول</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToEdge('bottom')}
                  title="آخر الأدعية"
                  aria-label="آخر الأدعية"
                  className="h-7 px-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-[11px] font-black cursor-pointer transition-colors"
                >
                  الآخر
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Wide Spacious Scrollable Du'as List */}
        <div
          ref={scrollContainerRef}
          tabIndex={-1}
          aria-label="قائمة الأدعية النورانية القابلة للتمرير"
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 sm:p-5 space-y-4 bg-[#f1f7f4] focus:outline-none [scrollbar-color:#059669_#d1fae5] [scrollbar-width:auto]"
        >
          {filteredDuas.length === 0 ? (
            <div className="bg-white border-2 border-[#cbd5e1] rounded-2xl p-8 text-center text-sm font-bold text-[#475569]">
              لا توجد أدعية مطابقة لعبارة البحث الحالية.
            </div>
          ) : (
            filteredDuas.map((d, idx) => {
              const key = `${d.surahId}:${d.verseNumber}`;
              const is29 = d.group === '29';
              const isBoth = d.group === 'both';
              const refLabel = `سورة ${d.surahName}: ${d.verseNumber}`;
              return (
                <div
                  key={key}
                  className={`rounded-2xl border-2 p-4 sm:p-6 shadow-sm ${
                    is29
                      ? 'bg-[#fffbeb] border-[#d97706]'
                      : isBoth
                        ? 'bg-[#fef3c7] border-[#b45309]'
                        : 'bg-white border-[#059669]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-black ${
                          is29 ? 'bg-[#92400e] text-[#fef3c7]' : 'bg-[#064e3b] text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <h3 className={`text-base sm:text-lg font-black ${is29 ? 'text-[#451a03]' : 'text-[#022c22]'}`}>
                        {d.title}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-black border ${
                          is29
                            ? 'bg-[#fef3c7] text-[#78350f] border-[#d97706]'
                            : 'bg-[#ecfdf5] text-[#064e3b] border-[#059669]'
                        }`}
                      >
                        {d.surahName} ({d.surahId}) : {d.verseNumber} • {d.letters}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-3 py-0.5 rounded-lg text-xs font-black border ${
                          is29
                            ? 'bg-[#92400e] text-[#fef3c7] border-[#78350f]'
                            : 'bg-[#064e3b] text-[#ecfdf5] border-[#022c22]'
                        }`}
                      >
                        {isBoth ? '14 ∩ 29' : is29 ? 'الرقم (29)' : 'الرقم (14)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyDua(key, d.text, refLabel)}
                        className="px-3 py-1 rounded-lg text-xs font-black border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#0f172a] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {copiedKey === key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#059669]" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ الدعاء</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Wide, generous, highly readable Quranic text display */}
                  <div className="w-full bg-[#fefce8] border-2 border-[#fde68a] rounded-2xl px-4 sm:px-7 py-4 sm:py-6">
                    <p className="quran-font text-right text-xl sm:text-2xl leading-[2.3] text-[#0f172a] font-bold">
                      ﴿{d.text}﴾
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <div className="flex flex-wrap items-center gap-2 text-[#1e293b]">
                      <span className="bg-[#f1f5f9] border border-[#cbd5e1] rounded-lg px-2.5 py-1">
                        الكلمات: <strong className="font-mono">{d.wordCount}</strong>
                      </span>
                      <span className="bg-[#f1f5f9] border border-[#cbd5e1] rounded-lg px-2.5 py-1">
                        الحروف: <strong className="font-mono">{d.letterCount}</strong>
                      </span>
                      <span className="bg-[#fef3c7] border border-[#d97706] text-[#451a03] rounded-lg px-2.5 py-1">
                        الجُمّل: <strong className="font-mono">{d.jummalValue.toLocaleString('en-US')}</strong>
                      </span>
                      <span className="bg-[#ecfdf5] border border-[#059669] text-[#064e3b] rounded-lg px-2.5 py-1">
                        اختزال الجُمّل: <strong className="font-mono">{d.jummalDigitSum}</strong> ← الجذر: <strong className="font-mono">{d.jummalRoot}</strong>
                      </span>
                    </div>

                    <div className="text-xs font-black text-[#78350f]">
                      {[d.reasons14, d.reasons29].filter(Boolean).join(' • ')}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Always-Visible Unclippable Footer Bar (shrink-0 prevents hiding buttons on short screens) */}
        <div className="shrink-0 relative z-10 bg-[#064e3b] border-t-4 border-[#d97706] px-3 py-2.5 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-2">
          <div className={`text-xs font-bold text-center sm:text-right ${downloadMsg ? 'text-[#fef08a]' : 'text-[#d1fae5]'}`}>
            {downloadMsg || 'معروض بالرسم العثماني الكامل مع إمكانية النسخ والتحميل بصيغة إكسيل (.xlsx)'}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollInside(-380)}
              aria-label="التمرير لأعلى"
              title="التمرير لأعلى"
              className="bg-[#022c22] hover:bg-[#065f46] text-[#d1fae5] font-black text-xs px-2.5 py-2 rounded-xl border border-[#34d399] flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">أعلى</span>
            </button>
            <button
              type="button"
              onClick={() => scrollInside(380)}
              aria-label="التمرير لأسفل"
              title="التمرير لأسفل"
              className="bg-[#022c22] hover:bg-[#065f46] text-[#d1fae5] font-black text-xs px-2.5 py-2 rounded-xl border border-[#34d399] flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">أسفل</span>
            </button>
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownload}
              className="bg-[#fbbf24] hover:bg-[#f59e0b] text-[#451a03] font-black text-xs sm:text-sm px-4 py-2 rounded-xl border-2 border-[#fef3c7] flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? 'جاري التجهيز...' : 'تحميل إكسيل الأدعية النورانية (.xlsx)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#022c22] hover:bg-[#065f46] text-white font-black text-xs sm:text-sm px-4 py-2 rounded-xl border border-[#6ee7b7] cursor-pointer transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NooraniDuasModal;

