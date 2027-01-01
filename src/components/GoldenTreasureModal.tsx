import React, { useEffect, useMemo, useState } from 'react';
import { X, Download, Sparkles, Crown } from 'lucide-react';
import {
  getShared14And29Verses,
  generateShared14And29ExcelBlob,
  triggerExcelDownload
} from '../utils/nooraniConstantsExcel';

interface GoldenTreasureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoldenTreasureModal: React.FC<GoldenTreasureModalProps> = ({ isOpen, onClose }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const treasureData = useMemo(() => {
    if (!isOpen) return null;
    return getShared14And29Verses();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !treasureData) return null;

  const { verses, totals } = treasureData;

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      setDownloadMsg(null);
      const { blob, fileName } = await generateShared14And29ExcelBlob();
      triggerExcelDownload(blob, fileName);
      setDownloadMsg(`تم تحميل ${fileName} بنجاح ✨`);
    } catch (err) {
      console.error('Treasure Excel export failed:', err);
      setDownloadMsg('تعذّر تجهيز ملف الكنز، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0f0a02]/80 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="صندوق كنز الآيات المشتركة بين 14 و 29"
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl max-h-[92vh] flex flex-col rounded-3xl overflow-hidden bg-[#fffbeb] border-4 border-[#f59e0b] shadow-[0_0_60px_rgba(251,191,36,0.65),0_0_120px_rgba(245,158,11,0.35)]"
      >
        {/* Radiant Bursting Golden Treasure Chest Header */}
        <div className="relative overflow-hidden bg-[#451a03] px-5 py-5 sm:px-8 sm:py-6 border-b-4 border-[#fbbf24]">
          {/* Radiant sun-burst light rays (standard CSS radial glow — universally supported) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 animate-pulse"
            style={{
              background:
                'radial-gradient(circle at 50% 55%, rgba(254,240,138,0.85) 0%, rgba(245,158,11,0.45) 30%, rgba(120,53,15,0.2) 60%, rgba(69,26,3,0) 80%)'
            }}
          />
          {/* Decorative sparkling gems */}
          <Sparkles className="pointer-events-none absolute top-3 right-10 w-6 h-6 text-[#fef08a] animate-ping opacity-75" />
          <Sparkles className="pointer-events-none absolute bottom-3 left-14 w-5 h-5 text-[#fde047] animate-pulse" />
          <Sparkles className="pointer-events-none absolute top-5 left-1/3 w-4 h-4 text-[#ffffff] animate-ping opacity-60" />
          <Sparkles className="pointer-events-none absolute bottom-4 right-1/4 w-4 h-4 text-[#fef3c7] animate-pulse" />

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق صندوق الكنز"
            className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 w-9 h-9 rounded-full bg-[#78350f] hover:bg-[#92400e] border-2 border-[#fde68a] text-[#fef3c7] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 text-center space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#fef3c7] text-[#451a03] border-2 border-[#fbbf24] px-4 py-1 rounded-full text-xs font-black shadow-md">
              <Crown className="w-4 h-4 text-[#b45309]" />
              <span>صندوق الكنز النوراني الذهبي (14 ∩ 29)</span>
              <Crown className="w-4 h-4 text-[#b45309]" />
            </div>

            <h2 className="text-lg sm:text-2xl font-black text-[#fffbeb] drop-shadow-sm">
              الآيات الـ {totals.count} المشتركة بين الرقمَين (14) و (29) في السور النورانية
            </h2>

            <p className="text-xs sm:text-sm font-bold text-[#fde68a]">
              تشمل اختزالات الجُمّل والكلمات والحروف والمجموع للرقمَين <strong className="text-white font-mono">(14 و 29)</strong>
              {' • '}ومجموعها الجُمّلي الكلي <strong className="text-white font-mono">{totals.sumJummal.toLocaleString('en-US')}</strong> يُختزل إلى{' '}
              <strong className="text-white font-mono">({totals.totalJummalDigitSum} ← جذر {totals.totalJummalRoot})</strong>
            </p>

            {/* Quick KPI glowing strip */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <div className="bg-[#78350f] border border-[#fde047] rounded-xl px-3 py-1.5 text-xs font-black text-[#fef3c7]">
                الآيات: <span className="font-mono text-white text-sm">{totals.count}</span>
              </div>
              <div className="bg-[#78350f] border border-[#fde047] rounded-xl px-3 py-1.5 text-xs font-black text-[#fef3c7]">
                مجموع الأرقام: <span className="font-mono text-white text-sm">{totals.sumVerseNumbers.toLocaleString('en-US')}</span>
              </div>
              <div className="bg-[#78350f] border border-[#fde047] rounded-xl px-3 py-1.5 text-xs font-black text-[#fef3c7]">
                الكلمات: <span className="font-mono text-white text-sm">{totals.sumWords}</span>
              </div>
              <div className="bg-[#78350f] border border-[#fde047] rounded-xl px-3 py-1.5 text-xs font-black text-[#fef3c7]">
                الحروف: <span className="font-mono text-white text-sm">{totals.sumLetters}</span>
              </div>
              <div className="bg-[#fde047] border-2 border-white rounded-xl px-4 py-1.5 text-xs font-black text-[#451a03] shadow-md">
                الجُمّل: <span className="font-mono text-sm sm:text-base">{totals.sumJummal.toLocaleString('en-US')}</span> ← {totals.totalJummalDigitSum} ← {totals.totalJummalRoot}
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3 bg-[#fef9e7]">
          <div className="overflow-x-auto rounded-2xl border-2 border-[#d97706] shadow-sm bg-white">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-[#78350f] text-[#fef3c7] text-xs font-black">
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">م</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">السورة (الفاتح)</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الآية</th>
                  <th className="py-3 px-3 border-b-2 border-[#f59e0b] text-right min-w-[260px]">نص الآية الكريمة</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكلمات</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الحروف</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجُمّل</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">اختزال الجُمّل</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الجذر</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">الكثافة</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">المعادلة</th>
                  <th className="py-3 px-2 border-b-2 border-[#f59e0b]">سبب الاشتراك</th>
                </tr>
              </thead>
              <tbody>
                {verses.map((v, idx) => (
                  <tr
                    key={`${v.surahId}:${v.verseNumber}`}
                    className={idx % 2 === 0 ? 'bg-[#fffbeb] hover:bg-[#fef3c7]' : 'bg-white hover:bg-[#fef3c7]'}
                  >
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-xs text-[#78350f]">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] text-xs font-black text-[#022c22] whitespace-nowrap">
                      {v.surahName} ({v.surahId})
                      <span className="block text-[10px] font-bold text-[#92400e]">{v.letters}</span>
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#064e3b]">
                      {v.verseNumber}
                    </td>
                    <td className="py-3 px-3 border-b border-[#fde68a] quran-font text-right text-[#0f172a] font-bold leading-relaxed">
                      {v.text}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                      {v.wordCount}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                      {v.letterCount}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#78350f]">
                      {v.jummalValue.toLocaleString('en-US')}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#064e3b] bg-[#ecfdf5]/70">
                      {v.jummalDigitSum}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#451a03] bg-[#fef3c7]/80">
                      {v.jummalRoot}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                      {v.densityVal}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] font-mono font-black text-sm text-[#0f172a]">
                      {v.equationProduct}
                    </td>
                    <td className="py-3 px-2 border-b border-[#fde68a] text-[11px] font-bold text-[#78350f] whitespace-nowrap">
                      <div>{v.reasons14}</div>
                      <div className="text-[#065f46]">{v.reasons29}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#fde68a] text-[#451a03] font-black text-sm border-t-4 border-[#d97706]">
                  <td className="py-3 px-2 font-mono">{totals.count}</td>
                  <td className="py-3 px-2 whitespace-nowrap">المجموع العام</td>
                  <td className="py-3 px-2 font-mono">{totals.sumVerseNumbers.toLocaleString('en-US')}</td>
                  <td className="py-3 px-3 text-right text-xs sm:text-sm">
                    إجمالي الجُمّل ({totals.sumJummal.toLocaleString('en-US')}) ← اختزاله ({totals.totalJummalDigitSum}) ← الجذر ({totals.totalJummalRoot})
                  </td>
                  <td className="py-3 px-2 font-mono">{totals.sumWords}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumLetters}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumJummal.toLocaleString('en-US')}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumJummalDigitSum}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumJummalReduced}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumDensity}</td>
                  <td className="py-3 px-2 font-mono">{totals.sumEquation.toLocaleString('en-US')}</td>
                  <td className="py-3 px-2 text-xs">جذر المجموع: {totals.totalJummalRoot}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-[#451a03] border-t-4 border-[#fbbf24] px-4 py-3 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#fde68a] text-center sm:text-right">
            {downloadMsg || 'تشمل آية الحفظ ﴿إِنَّا نَحْنُ نَزَّلْنَا ٱلذِّكْرَ وَإِنَّا لَهُۥ لَحَٰفِظُونَ﴾ (الحجر: 9)'}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownload}
              className="bg-[#fbbf24] hover:bg-[#f59e0b] text-[#451a03] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl border-2 border-[#fef3c7] flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? 'جاري التجهيز...' : 'تحميل ملف إكسيل الكنز (.xlsx)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-[#fde68a] cursor-pointer transition-colors"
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
