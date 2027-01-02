import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Verse } from './types';
import { parseAndAnalyzeVerses, NOORANI_SURAHS, NooraniSurah, getNoorani29Verses, stripBismillah, buildVersesFromReferenceList, getQuranGrandTotals } from './utils/jummal';
import { ALL_SURAHS } from './utils/surahList';
import quranData from './utils/quranData';
import HelpSection from './components/HelpSection';
import QuranInput from './components/QuranInput';
import QuranOutput from './components/QuranOutput';
import AiAnalysis from './components/AiAnalysis';
import NooraniCharts from './components/NooraniCharts';
import BonyanLogo from './components/BonyanLogo';
import NooraniWordExplorer from './components/NooraniWordExplorer';
import MushafReader from './components/MushafReader';
import { OfflinePackageModal } from './components/OfflinePackageModal';
import { defaultAnkabutPresetText } from './utils/presets';
import { useGlobalProgress } from './context/ProgressContext';
import { safeStorage } from './utils/safeStorage';
import {
  generateNooraniConstantExcelBlob,
  generateShared14And29ExcelBlob,
  generateNooraniDuasExcelBlob,
  triggerExcelDownload,
  NooraniConstantTarget
} from './utils/nooraniConstantsExcel';
import { GoldenTreasureModal } from './components/GoldenTreasureModal';
import { NooraniDuasModal } from './components/NooraniDuasModal';
import goldenChestImg from './assets/images/golden_noorani_chest_1798870667262.jpg';
import { 
  Compass, LayoutGrid, BookOpen, 
  Sparkles, FileText, Brain, GraduationCap, BarChart2, CheckCircle2,
  BookOpen as BookIcon, LogOut, Info, RefreshCw, ChevronLeft, Calendar, Mail,
  Download, Smartphone, ChevronDown, ChevronUp, Crown
} from 'lucide-react';

interface SavedSessionState {
  currentScreen: 'main' | 'portal' | 'mushaf';
  activeTab: 'verses' | 'noorani_letters' | 'noorani_words' | 'charts' | 'ai' | 'guide';
  activeSurah: NooraniSurah | null;
  tableCurrentPage: number;
  tablePageSize: number;
  selectedVerseId: number | null;
  previewChartInOutput?: boolean;
  customInputText?: string;
  verses?: Verse[];
  timestamp?: number;
}

function getInitialSavedSession(): SavedSessionState | null {
  try {
    let raw: string | null = null;
    // 1. Direct explicit localStorage lookup (crucial for PWA restart / app switching)
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        raw = window.localStorage.getItem('bonyan_session_state');
      } catch {}
    }
    // 2. SafeStorage fallback
    if (!raw) {
      raw = safeStorage.getItem('bonyan_session_state');
    }
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && saved.currentScreen) {
        return saved as SavedSessionState;
      }
    }
  } catch (err) {
    console.warn('[PWA Storage] Error retrieving initial saved session state:', err);
  }
  return null;
}

function reconstituteVersesForSurah(surah: NooraniSurah): Verse[] {
  try {
    if (surah.id === 0) {
      return getNoorani29Verses();
    } else if (surah.id > 0) {
      const surahVerses = (quranData as any[]).filter((v: any) => v.surahId === surah.id);
      if (surahVerses && surahVerses.length > 0) {
        const formatted = surahVerses
          .map((a: any, idx: number) => {
            let ayahText = a.text;
            if (idx === 0) {
              ayahText = stripBismillah(ayahText);
            }
            return `${ayahText} (${a.verseNumber})`;
          })
          .join(' ');
        return parseAndAnalyzeVerses(formatted, 'auto', true, surah.id);
      }
    }
  } catch (err) {
    console.warn('Failed to reconstitute verses for surah:', surah.name, err);
  }
  return [];
}

export default function App() {
  const { startProgress, updateProgress, finishProgress, resetProgress } = useGlobalProgress();
  const [showCover, setShowCover] = useState(false);

  // Load saved session on initial mount to preserve state across app switching (e.g. Word, browser tabs)
  const [initialSession] = useState<SavedSessionState | null>(() => getInitialSavedSession());

  // Screen and tab state (restored from session if user was working on a surah)
  const [currentScreen, setCurrentScreen] = useState<'main' | 'portal' | 'mushaf'>(() => {
    return initialSession?.currentScreen || 'main';
  });
  const [activeTab, setActiveTab] = useState<'verses' | 'noorani_letters' | 'noorani_words' | 'charts' | 'ai' | 'guide'>(() => {
    if ((initialSession?.activeTab as any) === 'calculator' || (initialSession?.activeTab as any) === 'metadata') {
      return 'verses';
    }
    if (initialSession?.activeTab === 'noorani_words' || initialSession?.activeTab === 'noorani_letters') {
      return 'noorani_letters';
    }
    return (initialSession?.activeTab as any) || 'verses';
  });

  // Shared active Surah selection (persisted across app switches)
  const [activeSurah, setActiveSurah] = useState<NooraniSurah | null>(() => {
    return initialSession?.activeSurah || null;
  });

  // Shared AI Analysis History to persist across tab unmounts
  const [analysisHistory, setAnalysisHistory] = useState<any[]>([]);
  
  // Exit Modal state
  const [showExitModal, setShowExitModal] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  // Collapsible state for 'About Program' card on main screen (folded by default)
  const [isAboutExpanded, setIsAboutExpanded] = useState(false);
  const [exportingConstant, setExportingConstant] = useState<NooraniConstantTarget | 'shared' | 'duas' | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [showTreasureModal, setShowTreasureModal] = useState(false);
  const [showDuasModal, setShowDuasModal] = useState(false);

  const handleExportConstantExcel = async (target: NooraniConstantTarget) => {
    try {
      setExportingConstant(target);
      setExportNotice(null);
      const { blob, fileName } = await generateNooraniConstantExcelBlob(target);
      triggerExcelDownload(blob, fileName);
      setExportNotice(`تم تجهيز وتحميل ملف: ${fileName} بنجاح ✅`);
    } catch (err) {
      console.error('Failed to export Noorani constant Excel:', err);
      setExportNotice(`تعذّر إنشاء ملف الرقم (${target})، يرجى المحاولة مرة أخرى.`);
    } finally {
      setExportingConstant(null);
    }
  };

  const handleExportSharedTreasureExcel = async () => {
    try {
      setExportingConstant('shared');
      setExportNotice(null);
      const { blob, fileName } = await generateShared14And29ExcelBlob();
      triggerExcelDownload(blob, fileName);
      setExportNotice(`تم تجهيز وتحميل ملف الصندوق النوراني الذهبي: ${fileName} بنجاح ✨`);
    } catch (err) {
      console.error('Failed to export shared treasure Excel:', err);
      setExportNotice('تعذّر إنشاء ملف الصندوق النوراني الذهبي، يرجى المحاولة مرة أخرى.');
    } finally {
      setExportingConstant(null);
    }
  };

  const handleExportDuasExcel = async () => {
    try {
      setExportingConstant('duas');
      setExportNotice(null);
      const { blob, fileName } = await generateNooraniDuasExcelBlob();
      triggerExcelDownload(blob, fileName);
      setExportNotice(`تم تجهيز وتحميل ملف الأدعية النورانية: ${fileName} بنجاح ✨`);
    } catch (err) {
      console.error('Failed to export Noorani Duas Excel:', err);
      setExportNotice('تعذّر إنشاء ملف الأدعية النورانية، يرجى المحاولة مرة أخرى.');
    } finally {
      setExportingConstant(null);
    }
  };

  // Toggle state to preview chart inside output screen
  const [previewChartInOutput, setPreviewChartInOutput] = useState<boolean>(() => {
    return initialSession?.previewChartInOutput ?? false;
  });

  // Table pagination and browsing position preservation
  const [tableCurrentPage, setTableCurrentPage] = useState<number>(() => {
    return initialSession?.tableCurrentPage || 1;
  });
  const [tablePageSize, setTablePageSize] = useState<number>(() => {
    return initialSession?.tablePageSize || 25;
  });
  const [selectedVerseId, setSelectedVerseId] = useState<number | null>(() => {
    return initialSession?.selectedVerseId ?? null;
  });

  const [customInputText, setCustomInputText] = useState<string>(() => {
    return initialSession?.customInputText || '';
  });

  const [verses, setVerses] = useState<Verse[]>(() => {
    // Always recompute from the live engine when restoring a session so calculation
    // updates (e.g., Uthmani hamza ـٔ / U+0654) never display stale cached values.
    if (initialSession?.customInputText && !initialSession?.activeSurah) {
      try {
        const reparsed = parseAndAnalyzeVerses(initialSession.customInputText, 'auto', true);
        if (reparsed.length > 0) return reparsed;
      } catch {}
    }
    if (initialSession?.activeSurah) {
      const fresh = reconstituteVersesForSurah(initialSession.activeSurah);
      if (fresh.length > 0) return fresh;
    }
    if (initialSession?.customInputText) {
      try {
        const reparsed = parseAndAnalyzeVerses(initialSession.customInputText, 'auto', true);
        if (reparsed.length > 0) return reparsed;
      } catch {}
    }
    if (initialSession?.verses && Array.isArray(initialSession.verses) && initialSession.verses.length > 0) {
      return initialSession.verses;
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(false);

  // Defensive auto-restore guard: if activeSurah is selected in portal but verses array is empty, reconstitute it
  useEffect(() => {
    if (activeSurah && verses.length === 0 && !isLoading && currentScreen === 'portal') {
      const restored = reconstituteVersesForSurah(activeSurah);
      if (restored.length > 0) {
        setVerses(restored);
      }
    }
  }, [activeSurah, verses.length, isLoading, currentScreen]);

  // Keep a ref of loggedOut status for lifecycle callbacks
  const isLoggedOutRef = useRef(isLoggedOut);
  useEffect(() => {
    isLoggedOutRef.current = isLoggedOut;
  }, [isLoggedOut]);

  // Keep an always up-to-date ref of current session state to avoid stale closures in event listeners
  const latestSessionRef = useRef<SavedSessionState>({
    currentScreen,
    activeTab,
    activeSurah,
    tableCurrentPage,
    tablePageSize,
    selectedVerseId,
    previewChartInOutput,
    customInputText,
    timestamp: Date.now(),
  });

  useEffect(() => {
    latestSessionRef.current = {
      currentScreen,
      activeTab,
      activeSurah,
      tableCurrentPage,
      tablePageSize,
      selectedVerseId,
      previewChartInOutput,
      customInputText: !activeSurah ? customInputText : undefined,
      timestamp: Date.now(),
    };
  }, [
    currentScreen,
    activeTab,
    activeSurah,
    tableCurrentPage,
    tablePageSize,
    selectedVerseId,
    previewChartInOutput,
    customInputText,
  ]);

  // Direct, lightweight persistence to localStorage (under 1KB, writes in 0.1ms without storage/quota issues)
  const saveSessionToLocalStorage = useCallback(() => {
    if (isLoggedOutRef.current) return;
    try {
      const stateToSave = latestSessionRef.current;
      const serialized = JSON.stringify(stateToSave);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem('bonyan_session_state', serialized);
      }
      safeStorage.setItem('bonyan_session_state', serialized);
    } catch (err) {
      console.warn('[PWA Persistence] Error writing to localStorage:', err);
    }
  }, []);

  // 1. Immediately persist whenever any session state changes
  useEffect(() => {
    if (!isLoggedOut) {
      saveSessionToLocalStorage();
    }
  }, [
    currentScreen,
    activeTab,
    activeSurah,
    tableCurrentPage,
    tablePageSize,
    selectedVerseId,
    previewChartInOutput,
    customInputText,
    isLoggedOut,
    saveSessionToLocalStorage,
  ]);

  // 2. Lifecycle listeners: visibilitychange, pagehide, freeze, blur, beforeunload
  // Guarantees state is safely flushed to localStorage when mobile OS suspends/switches app
  useEffect(() => {
    const handleSaveImmediate = () => {
      saveSessionToLocalStorage();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveSessionToLocalStorage();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleSaveImmediate);
    window.addEventListener('beforeunload', handleSaveImmediate);
    window.addEventListener('blur', handleSaveImmediate);
    // Page Lifecycle API for mobile Chromium / Android PWA
    document.addEventListener('freeze', handleSaveImmediate);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleSaveImmediate);
      window.removeEventListener('beforeunload', handleSaveImmediate);
      window.removeEventListener('blur', handleSaveImmediate);
      document.removeEventListener('freeze', handleSaveImmediate);
    };
  }, [saveSessionToLocalStorage]);

  // Trigger main extraction analyzer
  const handleAnalyze = (text: string, separator: 'parentheses' | 'curly' | 'auto', excludeBismillah: boolean = true) => {
    setIsLoading(true);
    setCustomInputText(activeSurah ? '' : text);
    const surahName = activeSurah?.name ? `سورة ${activeSurah.name}` : 'الآيات المدخلة';
    startProgress(`تحليل واستقصاء ${surahName}`, 'جارٍ تجريد وضبط الرسم واستخراج حساب الجُمّل...');
    
    updateProgress(25, 'تفكيك الكلمات وإحصاء الحروف بالرسم العثماني...');

    setTimeout(() => {
      try {
        updateProgress(65, 'مقارنة الأوزان الحسابية واستخراج التوافقات...');
        const results = parseAndAnalyzeVerses(text, separator, excludeBismillah, activeSurah?.id);
        setVerses(results);
        setTableCurrentPage(1);
        setSelectedVerseId(results[0]?.id || null);
        updateProgress(90, 'إعداد جداول المخرجات والرسوم...');
        // Switch view to output verses (preserve ai if navigating to smart report)
        setCurrentScreen('portal');
        setActiveTab(prev => (prev === 'ai' ? 'ai' : 'verses'));
        finishProgress(`تم تحليل ${results.length} آية بنجاح تام`);
      } catch (err) {
        console.error('Analysis error:', err);
        resetProgress();
      } finally {
        setIsLoading(false);
      }
    }, 400);
  };

  // Open surah from Noorani Letters Explorer and immediately show the Output screen table
  const handleOpenSurahInOutput = (surah: NooraniSurah) => {
    if (!surah || surah.id <= 0) return;

    const surahVerses = (quranData as any[]).filter((v: any) => v.surahId === surah.id);
    if (surahVerses && surahVerses.length > 0) {
      const formatted = surahVerses
        .map((a: any, idx: number) => {
          let ayahText = a.text;
          if (idx === 0) {
            ayahText = stripBismillah(ayahText);
          }
          return `${ayahText} (${a.verseNumber})`;
        })
        .join(' ');

      try {
        const results = parseAndAnalyzeVerses(formatted, 'auto', true, surah.id);
        // Synchronously set verses FIRST so verses.length > 0 immediately
        setVerses(results);
        setActiveSurah(surah);
        setCustomInputText('');
        setTableCurrentPage(1);
        setSelectedVerseId(results[0]?.id || null);
        setCurrentScreen('portal');
        setActiveTab('verses');
        setIsLoading(false);
        resetProgress();
        finishProgress(`تم فتح جدول شاشة المخرجات لـ سورة ${surah.name} بنجاح (${results.length} آية)`);
      } catch (err) {
        console.error('Error opening surah in output table:', err);
        resetProgress();
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
      resetProgress();
    }
  };

  // Transfer filtered verses from Noorani Letters Explorer directly to Quran Output table
  const handleTransferFilteredVersesToOutput = (
    refs: { surahId: number; verseNumber: number }[],
    label: string,
    surah: NooraniSurah
  ) => {
    if (!refs || refs.length === 0) return;

    try {
      const results = buildVersesFromReferenceList(refs);
      // Synchronously set verses FIRST so verses.length > 0 immediately on the first click
      setVerses(results);
      setActiveSurah(surah);
      setCustomInputText('');
      setTableCurrentPage(1);
      setSelectedVerseId(results[0]?.id || null);
      setCurrentScreen('portal');
      setActiveTab('verses');
      setIsLoading(false);
      resetProgress();
      finishProgress(`تم بنجاح نقل ${results.length} آية مطابقة إلى شاشة المخرجات! يمكنك الآن تطبيق فلاتر إضافية.`);
    } catch (err) {
      console.error('Error transferring filtered verses to output:', err);
      resetProgress();
      setIsLoading(false);
    }
  };

  // Open surah from Mushaf Reader in numerical analysis engine
  const handleAnalyzeSurahFromMushaf = (surahId: number) => {
    const nooraniMatch = NOORANI_SURAHS.find((s) => s.id === surahId);
    if (nooraniMatch) {
      handleOpenSurahInOutput(nooraniMatch);
    } else {
      const general = ALL_SURAHS.find((s) => s.id === surahId);
      const surahName = general?.name || `السورة ${surahId}`;
      const mockNoorani: NooraniSurah = {
        id: surahId,
        name: surahName,
        letters: '',
        digitalRoot: 0,
        keyValue: 0,
      };
      handleOpenSurahInOutput(mockNoorani);
    }
  };

  const handleReset = () => {
    setVerses([]);
    setActiveSurah(null);
    setCustomInputText('');
    setTableCurrentPage(1);
    setSelectedVerseId(null);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('bonyan_session_state');
      }
      safeStorage.removeItem('bonyan_session_state');
      safeStorage.removeItem('bonyan_session_active');
      safeStorage.removeItem('bonyan_ai_selected_surah');
      safeStorage.removeItem('bonyan_ai_last_analysis');
      if (typeof window !== 'undefined') {
        try { window.sessionStorage.removeItem('bonyan_session_active'); } catch {}
      }
    } catch {}
    // Direct back to main portal inputs for fresh text
    setCurrentScreen('portal');
    setActiveTab('verses');
  };

  // Close exits / Reset state entirely
  const handleLogoExit = () => {
    setShowExitModal(true);
  };

  const confirmExit = () => {
    setVerses([]);
    setActiveSurah(null);
    setCustomInputText('');
    setShowExitModal(false);
    setIsLoggedOut(true);
    isLoggedOutRef.current = true;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('bonyan_session_state');
      }
      safeStorage.removeItem('bonyan_session_state');
      safeStorage.removeItem('bonyan_session_active');
      safeStorage.removeItem('bonyan_ai_selected_surah');
      safeStorage.removeItem('bonyan_ai_last_analysis');
      if (typeof window !== 'undefined') {
        try { window.sessionStorage.removeItem('bonyan_session_active'); } catch {}
      }
    } catch {}
  };

  if (isLoggedOut) {
    return (
      <div 
        className="min-h-screen bg-[#04110d] text-white flex flex-col items-center justify-center p-6 text-center select-none relative overflow-hidden"
        dir="rtl"
      >
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#FFF 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="max-w-md w-full bg-[#061e17] border-2 border-emerald-800/80 p-8 rounded-2xl shadow-2xl space-y-6 text-center z-10">
          <div className="w-16 h-16 bg-emerald-950/80 border border-emerald-500/40 rounded-2xl flex items-center justify-center mx-auto text-emerald-400 shadow-inner">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-black text-amber-300">تم إنهاء الجلسة وإغلاق البرنامج بنجاح</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              تم تصفير الذاكرة وإفراغ الجداول النشطة بأمان. شكراً لاستخدامكم منظومة «البنيان» للقرآن الكريم.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                setIsLoggedOut(false);
                setShowCover(false);
                setCurrentScreen('main');
                setActiveTab('verses');
              }}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-950/30 transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة تشغيل البرنامج 🏛️</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showCover) {
    return (
      <div 
        onClick={() => setShowCover(false)}
        className="min-h-screen bg-[#051c16] text-white flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none relative overflow-hidden transition-all duration-700 hover:bg-[#031510]"
        dir="rtl"
      >
        {/* Subtle background radial grid characteristic of Geometric Balance */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#FFF 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-32 -bottom-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="max-w-2xl w-full space-y-8 flex flex-col items-center z-10">
          
          {/* Logo container with premium golden aura */}
          <div className="transition-transform duration-500 transform hover:scale-105 filter drop-shadow-2xl">
            <BonyanLogo size={240} />
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-400 to-amber-100 tracking-tight font-serif">
              بِرْنَامَج البُنْيَان لِلْقُرْآنِ الكَرِيمِ
            </h1>
            <p className="text-sm md:text-base text-amber-300 font-bold max-w-lg mx-auto leading-relaxed">
              ميزان التحقق الحسابي وحساب الجمل الكبير للقرآن الكريم
            </p>
            <div className="h-0.5 w-32 bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto my-3" />
            
            {/* Raised credit text - Prominent and elegant right below the title */}
            <div className="py-2.5 text-xs md:text-sm text-yellow-100 font-black tracking-wide leading-relaxed bg-[#06241c] border border-emerald-800/60 px-5 py-3.5 rounded-xl max-w-md mx-auto shadow-md">
              💡 ابتكار وإعداد النموذج البحثي العلمي:<br />
              <span className="text-amber-400 underline underline-offset-4 decoration-amber-500 font-extrabold text-sm md:text-base">الباحث / الأستاذ خالد فؤاد السيد</span>
              <div className="mt-1 text-xs text-amber-200/90 font-mono dir-ltr flex items-center justify-center gap-1.5 font-bold">
                <Mail className="w-3.5 h-3.5 text-amber-400" />
                <span>k.bonyan7@gmail.com</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 font-semibold leading-relaxed pt-2">
              منصة بحثية متقدمة في علوم الاستقصاء الرقمي والتحليل النوراني والاتزان الرياضي للفواتح والسور الكريمة
            </p>
          </div>

          {/* Entry Pulse Button */}
          <div className="pt-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowCover(false);
              }}
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs md:text-sm rounded-xl border border-amber-350 shadow-lg shadow-amber-950/40 hover:shadow-xl transition-all duration-300 cursor-pointer flex items-center gap-3 active:scale-95"
            >
              <span>دخول إلى البرنامج 🏛️</span>
            </button>
            <span className="block text-[10px] text-slate-400 font-bold mt-3 animate-pulse">
              أو اضغط في أي مكان على الشاشة للدخول
            </span>
          </div>

          <div className="pt-4 text-[10px] text-slate-400 font-semibold w-64 mx-auto leading-relaxed">
            مستشار البنيان • ميزان التحقق الحسابي المستقر
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#FAF8F5] text-[#1E293B] flex flex-col justify-between font-sans selection:bg-emerald-950/10 selection:text-emerald-950 relative">
      
      {/* Subtle background radial grid characteristic of Geometric Balance */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '16px 16px' }} />

      {/* Premium Top Navigation Bar */}
      <header className="bg-[#092b22] border-b border-amber-500/30 shadow-md relative w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
          
          {/* Logo & Identity with Al-Bunyan premium customized branding matching attachment */}
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => setCurrentScreen('main')}>
            <BonyanLogo size={70} />
            <div className="text-right">
              <h1 className="text-2xl md:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-yellow-400 to-amber-100 tracking-tight font-serif select-none">
                AL-BUNYAN <span className="text-xl md:text-2xl font-bold text-amber-400 font-sans mx-1">البنيان</span>
              </h1>
              <p className="text-[10px] md:text-xs text-slate-300 font-semibold tracking-wide mt-0.5 opacity-90 select-none">
                برنامج البنيان للقرآن الكريم • للتحرير والاستقصاء العددي
              </p>
            </div>
          </div>

          {/* Core Controls & Researcher Name on the Top Left */}
          <div className="flex flex-col lg:flex-row items-center gap-3">
            {/* Researcher's name raised up high for clear visibility */}
            <div className="bg-[#051c16] border border-amber-500/40 px-3.5 py-1.5 text-right rounded-xl shadow-inner flex flex-col justify-center">
              <span className="text-[9px] text-amber-400 font-black tracking-wide block leading-none mb-0.5">💡 ابتكار وإعداد النموذج البحثي:</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-100 block leading-none">الأستاذ خالد فؤاد السيد</span>
                <a href="mailto:k.bonyan7@gmail.com" title="k.bonyan7@gmail.com" className="text-[10px] text-amber-300 font-mono underline hover:text-amber-200">k.bonyan7@gmail.com</a>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                onClick={() => setCurrentScreen('main')}
                className={`px-3.5 py-2 text-xs font-black transition-all border rounded-xl outline-none cursor-pointer flex items-center gap-1.5 ${
                  currentScreen === 'main' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-300/40' 
                    : 'bg-emerald-900/50 text-slate-200 border-emerald-800 hover:bg-emerald-800'
                }`}
              >
                <span>الصفحة الرئيسية 🏛️</span>
              </button>
              <button
                onClick={() => {
                  setCurrentScreen('portal');
                  setActiveTab('verses');
                }}
                className={`px-3.5 py-2 text-xs font-black transition-all border rounded-xl outline-none cursor-pointer flex items-center gap-1.5 ${
                  currentScreen === 'portal' 
                    ? 'bg-amber-500 text-emerald-950 border-amber-400 shadow-md ring-2 ring-amber-300/40' 
                    : 'bg-emerald-950 text-slate-200 border-emerald-900 hover:bg-emerald-900'
                }`}
              >
                <span>شاشة المدخلات/المخرجات 📖</span>
              </button>
              <button
                onClick={() => setCurrentScreen('mushaf')}
                className={`px-3.5 py-2 text-xs font-black transition-all border rounded-xl outline-none cursor-pointer flex items-center gap-1.5 ${
                  currentScreen === 'mushaf' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-300/40' 
                    : 'bg-gradient-to-r from-emerald-950 to-[#072c21] text-amber-200 border-emerald-700 hover:border-amber-400 hover:bg-emerald-900'
                }`}
                title="المصحف الشريف للقراءة فقط (114 سورة كاملة متصلة تعمل أوفلاين بدون إنترنت)"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                <span>المصحف الشريف للقراءة فقط 🕌</span>
                <span className="text-[10px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded font-black">
                  يعمل أوفلاين
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowOfflineModal(true)}
                className="px-3.5 py-2 text-xs font-black transition-all border border-amber-400/80 bg-gradient-to-r from-amber-500/25 to-emerald-800/40 hover:from-amber-500 hover:to-amber-600 hover:text-slate-950 text-amber-300 rounded-xl outline-none cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
                title="تثبيت وتسطيب برنامج البنيان على اللاب توب أو الهاتف (APK) للتشغيل أوفلاين"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-300" />
                <span>تثبيت التطبيق & APK</span>
                <span className="text-[10px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded font-black">📲 للاب والموبايل</span>
              </button>
              <button
                type="button"
                onClick={handleLogoExit}
                className="p-2 px-4 text-xs bg-rose-950 border border-rose-900 hover:bg-rose-900 text-rose-100 font-bold flex items-center gap-1 cursor-pointer transition-all rounded-xl"
                title="خروج من البرنامج"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Main Structural Layout Container */}
      <main className="relative z-10 flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-8">
        
        {/* LOGGED OUT BANNER */}
        {isLoggedOut && (
          <div className="p-4 bg-emerald-50 border-2 border-emerald-500 text-emerald-800 text-right font-black text-sm relative rounded-2xl shadow-sm">
            <div className="absolute top-0 right-0 left-0 h-1 bg-emerald-500 rounded-t-2xl" />
            👋 تم إغلاق الجلسة الحالية وإعادة تصفير مخرجات برنامج البنيان بنجاح. نسأل الله النفع والقبول لجميع الباحثين القائمين عليه.
          </div>
        )}

        {/* 1. MAJESTIC MAIN SCREEN / HOME PORTAL */}
        {currentScreen === 'main' ? (
          <div className="space-y-8 text-right" dir="rtl">
            
            {/* Grand Welcome Hero Header */}
            <div className="bg-white border border-amber-250/60 p-6 md:p-10 relative overflow-hidden rounded-2xl shadow-md">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-emerald-800 via-amber-500 to-emerald-900" />
              <div className="absolute -left-16 -bottom-16 w-60 h-60 rounded-full bg-amber-50/40 border border-amber-100 pointer-events-none" />
              
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
                <div className="space-y-4 max-w-3xl">
                  <span className="px-2.5 py-1 bg-amber-100 text-amber-900 text-[10px] font-black uppercase tracking-wider rounded-lg border border-amber-200">
                    النموذج ميزان التحقق الحسابي وحساب الجمل الكبير للقرآن الكريم
                  </span>
                  <h2 className="text-2xl md:text-4xl font-extrabold text-emerald-950 quran-font leading-normal">
                    بِرْنَامَج البُنْيَان لِلْقُرْآنِ الكَرِيمِ
                  </h2>
                  <p className="text-sm text-slate-700 leading-relaxed max-w-2xl">
                    منصة بحثية متقدمة في علوم الاستقصاء الرقمي والتحليل النوراني مبنية على المنهج الموزون الذي يتناول العلاقات الأبجدية، إحداثيات السور، وتطابق آيات الذكر الحكيم مع معاملات المفاتيح الكبرى.
                  </p>
                  <p className="text-xs text-emerald-950 font-bold">
                    💡 ابتكار وإعداد النموذج البحثي العلمي: <span className="text-amber-700 underline underline-offset-4 decoration-amber-500 font-extrabold">الباحث / الأستاذ خالد فؤاد السيد</span>
                  </p>
                </div>
                <div className="bg-[#fdfcf7] p-5 border border-amber-200 text-center space-y-1 min-w-[200px] rounded-xl shadow-inner">
                  <span className="text-[10px] text-amber-800 font-bold uppercase block">نسخة البرنامج</span>
                  <span className="text-2xl font-black text-emerald-950 block font-mono">v3.0.1</span>
                  <span className="text-[9px] bg-emerald-900 text-amber-300 px-2 py-0.5 font-bold inline-block rounded">النموذج الموزون المستقر</span>
                </div>
              </div>
            </div>

            {/* Navigation Grid */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-emerald-800 uppercase tracking-widest block">البوابة الإلكترونية الموحدة - لوحة التحكم والتحليل الاستراتيجي:</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                
                {/* Button 1: Master Verses Input & Output & Search */}
                <button
                  onClick={() => {
                    setCurrentScreen('portal');
                    setActiveTab('verses');
                  }}
                  className="bg-white border-2 border-emerald-700/60 hover:border-amber-500 p-6 text-right transition-all group hover:bg-[#faf9f4] cursor-pointer flex flex-col justify-between h-44 relative rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 duration-300"
                >
                  <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-emerald-800 via-amber-500 to-emerald-800 rounded-t-2xl" />
                  <div className="flex justify-between items-start w-full">
                    <span className="text-2xl group-hover:scale-110 transition-transform">✍️📖</span>
                    <span className="text-[10px] bg-emerald-900 text-white font-black px-2 py-0.5 rounded-md">الشاشة الشاملة الموحدة</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-900 transition-colors">المدخلات وتحليل السور ومخرجات الجداول والبحث</h4>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">تفكيك الآيات، الفلاتر والبحث الرياضي (114/99/63/23/13)، ومخرجات الجداول والتقارير في مسار واحد متكامل دون تكرار.</p>
                  </div>
                </button>

                {/* Button 2: Noorani Letters Explorer */}
                <button
                  onClick={() => {
                    setCurrentScreen('portal');
                    setActiveTab('noorani_letters');
                  }}
                  className="bg-white border-2 border-amber-400/80 hover:border-amber-600 p-6 text-right transition-all group hover:bg-amber-50/40 cursor-pointer flex flex-col justify-between h-44 relative rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 duration-300"
                >
                  <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-600 to-amber-500 rounded-t-2xl" />
                  <div className="flex justify-between items-start w-full">
                    <span className="text-2xl group-hover:scale-110 transition-transform">✨🔍</span>
                    <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-md">جديد وحصري</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-900 transition-colors">مستكشف وباحث الحروف النورانية (29 سورة)</h4>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">استخراج وفلترة الحروف المقطعة والكلمات المشتملة عليها والآيات الجامعة للفواتح وتوافقها الرياضي التام.</p>
                  </div>
                </button>



                {/* Button 4: Noorani Wave Charts */}
                <button
                  onClick={() => {
                    setCurrentScreen('portal');
                    setActiveTab('charts');
                  }}
                  className="bg-white border border-slate-200/80 hover:border-amber-500 p-6 text-right transition-all group hover:bg-[#faf9f4] cursor-pointer flex flex-col justify-between h-44 relative rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 duration-300"
                >
                  <div className="absolute top-0 right-0 left-0 h-1 bg-indigo-600 rounded-t-2xl" />
                  <div className="flex justify-between items-start w-full">
                    <span className="text-2xl group-hover:scale-110 transition-transform">📊</span>
                    <span className="text-[10px] bg-indigo-600 text-white font-black px-2 py-0.5 rounded-md">الرسم والاتزان</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-900 transition-colors">منصة الرسوم البيانية للبنيان</h4>
                    <p className="text-[10px] text-slate-400 mt-1">توليد الموجات العددية والتطابق الرقمي التلقائي.</p>
                  </div>
                </button>

                {/* Button 5: AI Advisor */}
                <button
                  onClick={() => {
                    setCurrentScreen('portal');
                    setActiveTab('ai');
                  }}
                  className="bg-white border border-slate-200/80 hover:border-amber-500 p-6 text-right transition-all group hover:bg-[#faf9f4] cursor-pointer flex flex-col justify-between h-44 relative rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 duration-300"
                >
                  <div className="absolute top-0 right-0 left-0 h-1 bg-amber-500 rounded-t-2xl" />
                  <div className="flex justify-between items-start w-full">
                    <span className="text-2xl group-hover:scale-110 transition-transform">🌟</span>
                    <span className="text-[10px] bg-amber-600 text-white font-black px-2 py-0.5 rounded-md">المختصر في التفسير</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-amber-900 transition-colors">مفسر البنيان الذكي الشامل</h4>
                    <p className="text-[10px] text-slate-500 mt-1">مقاصد وتمهيد السور والآيات وفوائدها مع موازين البنيان والمعامل والرقم 14.</p>
                  </div>
                </button>

                {/* Button 7: Scientific manual */}
                <button
                  onClick={() => {
                    setCurrentScreen('portal');
                    setActiveTab('guide');
                  }}
                  className="bg-white border border-slate-200/80 hover:border-amber-500 p-6 text-right transition-all group hover:bg-[#faf9f4] cursor-pointer flex flex-col justify-between h-44 relative rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 duration-300"
                >
                  <div className="absolute top-0 right-0 left-0 h-1 bg-emerald-600 rounded-t-2xl" />
                  <div className="flex justify-between items-start w-full">
                    <span className="text-2xl group-hover:scale-110 transition-transform">ℹ️</span>
                    <span className="text-[10px] bg-emerald-600 text-white font-black px-2 py-0.5 rounded-md">معايير ميثاق العمل</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-900 transition-colors">منهجية البرنامج والدليل العلمي</h4>
                    <p className="text-[10px] text-slate-400 mt-1">ميثاق التوحيد الأبجدي، وقواعد معالجة الحروف.</p>
                  </div>
                </button>
              </div>


              {/* Soft Exit Bar */}
              <button
                onClick={handleLogoExit}
                className="w-full bg-rose-50/60 border border-rose-200 hover:border-rose-400 p-4 text-right transition-all group hover:bg-rose-100/60 cursor-pointer flex items-center justify-between rounded-xl shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">❌</span>
                  <div>
                    <h4 className="text-xs font-black text-rose-950 group-hover:text-rose-800 transition-colors">صيانة الجلسة وإنهاء العمل</h4>
                    <p className="text-[10px] text-rose-700/80 mt-0.5">تصفير النصوص المسجلة، حفظ المخرجات والخروج الآمن من الجلسة.</p>
                  </div>
                </div>
                <span className="text-[10px] bg-rose-600 text-white font-black px-2.5 py-1 rounded-md">إنهاء الجلسة</span>
              </button>
            </div>

            
            {/* Dedicated Excel Exports for Noorani Constants 14 & 29 (29 Noorani Surahs only) */}
            <div className="bg-white border-2 border-[#064e3b] rounded-2xl overflow-hidden shadow-md text-right">
              <div className="bg-[#064e3b] px-4 py-3 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-[#d97706]">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                    <span>📊</span>
                    <span>تصدير تقارير الإكسيل للرقمَين (14 و 29) — السور النورانية الـ 29 فقط</span>
                  </h3>
                  <p className="text-xs text-[#d1fae5] font-semibold mt-0.5">
                    كل ملف يحتوي 4 أوراق عمل: الآيات المطابقة (الكل) • اختزال الجُمّل • ملخص السور الـ 29 • الملخص العام بصيغ جمع آلية (SUM)
                  </p>
                </div>
              </div>

              <div className="p-4 sm:p-5 bg-[#fafaf7] space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={exportingConstant !== null}
                    onClick={() => handleExportConstantExcel(14)}
                    className="bg-[#ecfdf5] hover:bg-[#d1fae5] border-2 border-[#059669] rounded-xl p-4 text-right transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-wait shadow-xs"
                  >
                    <div>
                      <div className="text-sm font-black text-[#022c22]">
                        ملف إكسيل الرقم (14) — الحروف النورانية
                      </div>
                      <div className="text-xs font-bold text-[#065f46] mt-1">
                        مطابقات البرنامج (148) + اختزالات الجُمّل والكلمات والحروف والمجموع (402) • الموحّد: 511 آية
                      </div>
                    </div>
                    <span className="shrink-0 bg-[#064e3b] text-white text-xs font-black px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
                      <Download className="w-4 h-4" />
                      {exportingConstant === 14 ? 'جاري التجهيز...' : 'تحميل (.xlsx)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingConstant !== null}
                    onClick={() => handleExportConstantExcel(29)}
                    className="bg-[#fef3c7] hover:bg-[#fde68a] border-2 border-[#d97706] rounded-xl p-4 text-right transition-all flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-wait shadow-xs"
                  >
                    <div>
                      <div className="text-sm font-black text-[#451a03]">
                        ملف إكسيل الرقم (29) — السور النورانية
                      </div>
                      <div className="text-xs font-bold text-[#78350f] mt-1">
                        مطابقات البرنامج (98) + اختزالات الجُمّل والكلمات والحروف والمجموع (12) • الموحّد: 110 آيات
                      </div>
                    </div>
                    <span className="shrink-0 bg-[#92400e] text-white text-xs font-black px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap">
                      <Download className="w-4 h-4" />
                      {exportingConstant === 29 ? 'جاري التجهيز...' : 'تحميل (.xlsx)'}
                    </span>
                  </button>
                </div>

                {/* Real 3D Golden Noorani Box (11 Shared Verses + Matching 14/29 Files) */}
                <div className="relative overflow-hidden rounded-2xl border-4 border-[#f59e0b] bg-[#2a1205] p-4 sm:p-5 shadow-[0_0_32px_rgba(251,191,36,0.55),0_0_64px_rgba(245,158,11,0.28)]">
                  <Sparkles className="pointer-events-none absolute top-2 right-4 w-5 h-5 text-[#fef08a] animate-ping opacity-80" />
                  <Sparkles className="pointer-events-none absolute bottom-2 left-6 w-5 h-5 text-[#fde047] animate-pulse" />

                  <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-4">
                    {/* Actual 3D Golden Chest with Engraved Authentic Uthmani Verse on its Front Plaque */}
                    <div
                      onClick={() => setShowTreasureModal(true)}
                      className="@container relative w-full max-w-[360px] sm:max-w-[430px] aspect-[16/9] rounded-xl overflow-hidden border-2 border-[#fbbf24] shadow-[0_0_24px_rgba(251,191,36,0.45)] cursor-pointer shrink-0 group"
                      title="اضغط لفتح الصندوق النوراني الذهبي"
                    >
                      <img
                        src={goldenChestImg}
                        alt="الصندوق النوراني الذهبي"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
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

                    <div className="flex-1 space-y-1.5 text-center lg:text-right">
                      <div className="inline-flex items-center gap-1.5 bg-[#fde047] text-[#451a03] border border-white px-2.5 py-0.5 rounded-full text-[11px] font-black shadow-xs">
                        <Crown className="w-3.5 h-3.5 text-[#92400e]" />
                        <span>الصندوق النوراني الذهبي • تقاطع الرقمَين (14 ∩ 29)</span>
                      </div>
                      <h4 className="text-base sm:text-lg font-black text-[#fffbeb]">
                        الصندوق النوراني الذهبي (11 آية مشتركة + ملفّي 14 و 29)
                      </h4>
                      <p className="text-xs font-bold text-[#fde68a] leading-relaxed">
                        إجمالي الكلمات: <span className="font-mono text-white">78</span>
                        {' • '}الحروف: <span className="font-mono text-white">348</span>
                        {' • '}الجُمّل: <span className="font-mono text-white">24,100</span>
                        {' ← '}الجذر: <span className="font-mono text-[#fef08a]">7</span>
                        {' • '}يفتح داخله جميع الملفات بنفس تعريفاتها دون بطء
                      </p>
                      <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-2">
                        <button
                          type="button"
                          onClick={() => setShowTreasureModal(true)}
                          className="bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-all shadow-md"
                        >
                          <Sparkles className="w-4 h-4 text-[#b45309]" />
                          <span>فتح الصندوق النوراني الذهبي</span>
                        </button>
                        <button
                          type="button"
                          disabled={exportingConstant !== null}
                          onClick={handleExportSharedTreasureExcel}
                          className="bg-[#92400e] hover:bg-[#78350f] text-[#fef3c7] border-2 border-[#fde047] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-all disabled:opacity-60 disabled:cursor-wait shadow-md"
                        >
                          <Download className="w-4 h-4" />
                          <span>{exportingConstant === 'shared' ? 'جاري التجهيز...' : 'تحميل إكسيل الصندوق (.xlsx)'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Standalone Independent Section: Noorani Du'as (from 14 & 29) */}
                <div className="rounded-2xl border-2 border-[#059669] bg-[#064e3b] p-4 sm:p-5 shadow-md">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 text-center lg:text-right">
                      <div className="inline-flex items-center gap-1.5 bg-[#fef3c7] text-[#451a03] border border-[#f59e0b] px-2.5 py-0.5 rounded-full text-[11px] font-black">
                        <BookOpen className="w-3.5 h-3.5 text-[#064e3b]" />
                        <span>قسم مستقل • الأدعية القرآنية النورانية</span>
                      </div>
                      <h4 className="text-base sm:text-lg font-black text-white">
                        الأدعية النورانية المستقلة (19 دعاءً من 14 و 29)
                      </h4>
                      <p className="text-xs font-bold text-[#d1fae5] leading-relaxed">
                        <span className="text-white">17</span> دعاءً من الرقم (14)
                        {' • '}<span className="text-white">دعاءان (2)</span> من الرقم (29)
                        {' • '}الجُمّل: <span className="font-mono text-[#fde68a]">110,869</span>
                        {' ← '}الجذر: <span className="font-mono text-[#fde68a]">7</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowDuasModal(true)}
                        className="bg-[#fef3c7] hover:bg-[#fde68a] text-[#451a03] border-2 border-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-all shadow-md"
                      >
                        <BookOpen className="w-4 h-4 text-[#064e3b]" />
                        <span>فتح الأدعية النورانية (19 دعاءً)</span>
                      </button>
                      <button
                        type="button"
                        disabled={exportingConstant !== null}
                        onClick={handleExportDuasExcel}
                        className="bg-[#022c22] hover:bg-[#065f46] text-[#ecfdf5] border-2 border-[#6ee7b7] font-black text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer transition-all disabled:opacity-60 disabled:cursor-wait shadow-md"
                      >
                        <Download className="w-4 h-4" />
                        <span>{exportingConstant === 'duas' ? 'جاري التجهيز...' : 'تحميل إكسيل الأدعية (.xlsx)'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {exportNotice && (
                  <div className="bg-white border-2 border-[#6ee7b7] rounded-xl px-4 py-2.5 text-xs font-black text-[#022c22] text-center">
                    {exportNotice}
                  </div>
                )}
              </div>
            </div>

            {/* About Program section on Home Screen - Collapsible (Folded by default) */}
            <div className="bg-white border text-right border-amber-200/70 rounded-2xl relative shadow-sm overflow-hidden transition-all">
              <div className="absolute top-0 bottom-0 right-0 w-1.5 bg-emerald-800" />
              
              {/* Collapsible Header Button */}
              <button
                type="button"
                onClick={() => setIsAboutExpanded(prev => !prev)}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-right hover:bg-amber-50/40 transition-colors cursor-pointer select-none"
                aria-expanded={isAboutExpanded}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-300/40 flex items-center justify-center text-amber-600 shrink-0">
                    <Info className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-emerald-950 flex items-center gap-2">
                      حول برنامج ومؤشرات «البنيان للقرآن الكريم»
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {isAboutExpanded 
                        ? 'المنهجية العلمية، قواعد المعالجة الحرفية، وبيانات التواصل'
                        : 'اضغط هنا لاستعراض المنهجية العلمية وقواعد المعالجة الحرفية وبيانات التواصل مع الباحث'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border transition-all ${
                    isAboutExpanded 
                      ? 'text-amber-800 bg-amber-50 border-amber-200' 
                      : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                  }`}>
                    {isAboutExpanded ? 'طي البطاقة 🔼' : 'عرض التفاصيل 🔽'}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 transition-colors">
                    {isAboutExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </button>

              {/* Collapsible Body */}
              {isAboutExpanded && (
                <div className="px-5 pb-6 pt-1 md:px-8 md:pb-8 space-y-5 border-t border-amber-100/80">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-100/80 pb-3 pt-3">
                    <span className="text-xs font-bold text-slate-500">الضوابط الحرفية والمنهجية المعتمدة في محرك البنيان:</span>
                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-xl text-xs text-emerald-900 font-bold">
                      <Mail className="w-4 h-4 text-emerald-700" />
                      <span>للتواصل مع الباحث:</span>
                      <a href="mailto:k.bonyan7@gmail.com" className="text-amber-700 hover:text-amber-800 font-black font-mono underline underline-offset-2">
                        k.bonyan7@gmail.com
                      </a>
                    </div>
                  </div>

                  {/* Verified Quran-Wide Grand Statistics (computed lazily and cached) */}
                  {(() => {
                    const totals = getQuranGrandTotals();
                    if (!totals) return null;
                    return (
                      <div className="bg-white border-2 border-[#064e3b] rounded-2xl overflow-hidden shadow-md">
                        {/* Solid dark emerald header bar (no gradient/oklab dependency) */}
                        <div className="bg-[#064e3b] px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-[#d97706]">
                          <h4 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                            <span>📊</span>
                            <span>إحصائيات القرآن الكريم الكلية المعتمدة (الرسم العثماني الموحّد)</span>
                          </h4>
                          <span className="text-xs font-black bg-[#fde68a] text-[#022c22] border border-[#f59e0b] px-3 py-1 rounded-lg self-start sm:self-center whitespace-nowrap">
                            حساب آلي خالص • صفر استثناءات يدوية
                          </span>
                        </div>

                        {/* High-contrast solid metric tiles */}
                        <div className="p-4 sm:p-5 bg-[#fafaf7] space-y-4">
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-center">
                            <div className="bg-[#ecfdf5] border-2 border-[#6ee7b7] rounded-xl p-3 flex flex-col justify-center">
                              <span className="text-xs font-black text-[#064e3b] block">السور الكريمة</span>
                              <span className="font-mono font-black text-2xl text-[#022c22] tabular-nums block my-1">
                                {totals.totalSurahs}
                              </span>
                              <span className="text-xs font-black text-[#92400e]">
                                منها {totals.nooraniSurahs} نورانية
                              </span>
                            </div>

                            <div className="bg-[#ecfdf5] border-2 border-[#6ee7b7] rounded-xl p-3 flex flex-col justify-center">
                              <span className="text-xs font-black text-[#064e3b] block">إجمالي الآيات</span>
                              <span className="font-mono font-black text-2xl text-[#022c22] tabular-nums block my-1 whitespace-nowrap">
                                {totals.totalVerses.toLocaleString('en-US')}
                              </span>
                              <span className="text-xs font-bold text-[#334155]">
                                بالعدّ الكوفي
                              </span>
                            </div>

                            <div className="bg-[#ecfdf5] border-2 border-[#6ee7b7] rounded-xl p-3 flex flex-col justify-center">
                              <span className="text-xs font-black text-[#064e3b] block">إجمالي الكلمات</span>
                              <span className="font-mono font-black text-2xl text-[#022c22] tabular-nums block my-1 whitespace-nowrap">
                                {totals.totalWords.toLocaleString('en-US')}
                              </span>
                              <span className="text-xs font-bold text-[#334155]">
                                دون تكرار البسملات
                              </span>
                            </div>

                            <div className="bg-[#ecfdf5] border-2 border-[#6ee7b7] rounded-xl p-3 flex flex-col justify-center">
                              <span className="text-xs font-black text-[#064e3b] block">إجمالي الحروف</span>
                              <span className="font-mono font-black text-2xl text-[#022c22] tabular-nums block my-1 whitespace-nowrap">
                                {totals.totalLetters.toLocaleString('en-US')}
                              </span>
                              <span className="text-xs font-bold text-[#334155]">
                                الرسم العثماني الصرف
                              </span>
                            </div>

                            <div className="bg-[#fef3c7] border-2 border-[#d97706] rounded-xl p-3 col-span-2 sm:col-span-2 lg:col-span-1 flex flex-col justify-center shadow-xs">
                              <span className="text-xs font-black text-[#78350f] block">مجموع حساب الجُمّل</span>
                              <span className="font-mono font-black text-xl sm:text-2xl lg:text-xl xl:text-2xl text-[#451a03] tabular-nums block my-1 whitespace-nowrap">
                                {totals.totalJummal.toLocaleString('en-US')}
                              </span>
                              <span className="text-xs font-black text-[#064e3b]">
                                الاختزال الأحادي: {totals.jummalReduced}
                              </span>
                            </div>
                          </div>

                          {/* Crisp dark-on-light explanatory notes */}
                          <div className="bg-white border-2 border-[#cbd5e1] rounded-xl p-3.5 text-xs sm:text-[13px] text-[#0f172a] leading-relaxed font-semibold space-y-2">
                            <div>
                              <strong className="text-[#064e3b] font-black">حساب البسملات المكررة:</strong>{' '}
                              القيمة أعلاه محسوبة دون تكرار البسملات الـ{' '}
                              <strong className="font-mono font-black text-[#022c22]">{totals.repeatedBismillahs}</strong>{' '}
                              في فواتح السور (قيمة البسملة الواحدة:{' '}
                              <strong className="font-mono font-black text-[#064e3b] bg-[#ecfdf5] px-1.5 py-0.5 rounded border border-[#a7f3d0]">{totals.bismillahValue}</strong>
                              ). وعند إضافتها يصبح المجموع الكلي:{' '}
                              <strong className="font-mono font-black text-[#78350f] bg-[#fef3c7] px-2 py-0.5 rounded border border-[#f59e0b] whitespace-nowrap inline-block">
                                {totals.totalJummalWithRepeatedBismillahs.toLocaleString('en-US')}
                              </strong>.
                            </div>
                            <div className="border-t border-[#e2e8f0] pt-2">
                              <strong className="text-[#064e3b] font-black">أوسط المصحف (ترتيب المصحف العثماني):</strong>{' '}
                              أوسط آية <strong className="text-[#022c22] font-black">الشعراء 186–187</strong> (ترتيب <span className="font-mono font-black">3,118–3,119</span>)
                              {' • '}أوسط كلمة بالبرنامج <strong className="text-[#022c22] font-black">﴿لَتَّخَذْتَ﴾</strong> (الكهف 77، ترتيب <span className="font-mono font-black">38,715</span>)
                              {' • '}المشهور تقليدياً <strong className="text-[#022c22] font-black">﴿وَلْيَتَلَطَّفْ﴾</strong> (الكهف 19).
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-[13px] text-[#1e293b] leading-relaxed font-semibold">
                    <div className="space-y-3">
                      <p>
                        <strong className="text-[#022c22] font-black">منهجية توحيد الحروف والاستيقار:</strong> يعتمد البرنامج نموذجاً بيانياً موحداً للأبجدية العربية، مما يضمن ثبات مخرجات العمل عند إعادة الحساب بغض النظر عن تفاوتات الرسم العثماني الإلكترونية والترميزات.
                      </p>
                      <p>
                        <strong className="text-[#022c22] font-black">قواعد المعالجة والتوحيد الحرفي:</strong> إزالة كافة علامات التشكيل والحركات، التنوين بأنواعه، الشدّة، السكون، علامات المد، والتطويل (الكشيدة ـ)، بالإضافة إلى علامات الوقف والضبط القرآني والرموز غير الأبجدية.
                      </p>
                      <p>
                        <strong className="text-[#022c22] font-black">قاعدة الرسم العثماني للحروف المكتوبة:</strong> تثبيت الألف الخنجرية (ٰ) كألف بقيمة عددية (1)، واحتساب الحرف المشدد كحرف واحد فقط دون مضاعفة، وعدم احتساب التنوين. توحيد الهمزات (أ، إ، آ، ٱ، ء، والهمزة العثمانية فوق التطويل <span className="font-mono font-bold">ـٔ</span>) بقيمة (1)، والتاء والتاء المربوطة (ت، ة) بقيمة (400)، والهاء بقيمة (5)، والياء والألف المقصورة (ي، ى، ئ) بقيمة (10).
                      </p>
                      <p className="bg-[#fef3c7] border-2 border-[#f59e0b] p-3 rounded-xl text-xs text-[#451a03] leading-relaxed">
                        <strong className="font-black">✨ تحديث منهجي معتمد (احتساب الهمزة العثمانية ـٔ):</strong> تم تفعيل قاعدة موحّدة على جميع الـ 6,236 آية باحتساب الهمزة العثمانية المرسومة فوق التطويل (<span className="font-mono font-black">U+0654 / ـٔ</span>، مثل: ﴿يَٰٓـَٔادَمُ﴾ و﴿بِـَٔايَٰتِنَآ﴾ و﴿شَيْـًۭٔا﴾) كحرف همزة صريح بقيمة <strong className="font-black">(1)</strong>. وقد شمل هذا التعديل <strong className="font-mono font-black">496 موضعاً في 461 آية ضمن 79 سورة</strong> (منها <strong className="font-mono font-black">234 آية / 249 موضعاً في 28 سورة نورانية</strong>، مع بقاء سورة «ق» دون تغيير وباقي الـ 5,775 آية دون أي تأثر)، دون تغيير في عدد الآيات (<strong className="font-mono font-black">6,236</strong>) أو الكلمات (<strong className="font-mono font-black">77,430</strong>).
                      </p>
                      <p className="bg-[#ecfdf5] border-2 border-[#6ee7b7] p-3 rounded-xl text-xs text-[#022c22] leading-relaxed">
                        <strong className="font-black">⚖️ تنويه للمحكمين والأكاديميين (توحيد المعيار):</strong> تعمل دالة عدّ الحروف ودالة حساب الجُمّل على <strong className="font-black">نفس مصفوفة الحروف المرسومة بالرسم العثماني الصرف</strong> دون فك تشديد أو إضافة تنوين؛ وأي فارق قدره <strong className="font-mono font-black text-[#78350f]">(395)</strong> مع بعض الحاسبات الأخرى سببه احتساب التاء المربوطة (ة = 400 هنا مقابل 5 في تلك الحاسبات).
                      </p>
                    </div>
                    <div className="space-y-3">
                      <p>
                        <strong className="text-[#022c22] font-black">أصل الموازنة وعمود التحقق:</strong> ينقل جدول المخرجات إحداثية الآيات مستعرضاً ناتج قسمة حساب جمل الآية الكلي على وزن "حروف الفاتح النوراني" للسورة النشطة. وفي حال كان الناتج رقماً صحيحاً تماماً دون كسور، يستقر المؤشر على الحالة كـ <span className="bg-[#d1fae5] text-[#064e3b] border border-[#34d399] font-black px-2 py-0.5 rounded">متوافقة</span>.
                      </p>
                      <p>
                        <strong className="text-[#022c22] font-black">نطاق الاستقصاء:</strong> تأسس نموذج البنيان كدراسة تخصصية تخدم أغراض التقصي العددي والاتزان الرياضي للحروف المقطعة لـ 29 سورة نورانية وتيسير حساب الجمل الكبير للألفاظ بيسر وموثوقية بالغة.
                      </p>
                    </div>
                  </div>

                  {/* Contact card for Researcher Khaled Fouad El-Sayed */}
                  <div className="bg-[#fcfbf7] border border-amber-200/80 p-4 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-700">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-amber-500/10 text-amber-700 rounded-xl border border-amber-300/50 font-bold flex items-center justify-center">
                        <Mail className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <span className="font-black text-emerald-950 block text-sm">وسيلة الاتصال المعتمدة للتواصل مع الباحث:</span>
                        <span className="text-slate-600">لأية استفسارات بحثية أو ملحوظات علمية حول نموذج البنيان مع <strong className="text-emerald-900 font-black">الأستاذ خالد فؤاد السيد</strong></span>
                      </div>
                    </div>
                    <a 
                      href="mailto:k.bonyan7@gmail.com" 
                      className="bg-[#092b22] hover:bg-[#051c16] text-amber-300 hover:text-amber-200 font-black px-4 py-2.5 rounded-xl border border-amber-500/40 flex items-center gap-2 transition-all shadow-sm font-mono dir-ltr select-all text-xs"
                    >
                      <Mail className="w-4 h-4 text-amber-400" />
                      <span>k.bonyan7@gmail.com</span>
                    </a>
                  </div>
                </div>
              )}
            </div>

          </div>
        ) : currentScreen === 'mushaf' ? (
          /* 2. DEDICATED MUSHAF AL-QURAN READING SCREEN (OFFLINE & CONTINUOUS) */
          <MushafReader 
            onAnalyzeSurah={handleAnalyzeSurahFromMushaf}
            onBackToHome={() => setCurrentScreen('main')}
          />
        ) : (
          // 3. ORIGINAL COMPREHENSIVE PORTAL INTERFACE TAB-PANELS
          <div className="space-y-6">
            
            {/* Quick Screen Back Anchor */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 border border-amber-200/40 rounded-xl shadow-sm">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setCurrentScreen('main')}
                  className="text-xs font-black text-emerald-900 flex items-center gap-1.5 hover:text-amber-600 transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 text-emerald-800" />
                  العودة للشاشة الرئيسية للبرنامج 🏛️
                </button>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="text-xs text-slate-500 font-bold hidden md:block">
                  تصفح الآن: <span className="text-emerald-950 font-black">
                    {activeTab === 'verses' && 'الشاشة المتكاملة للتحليل والبحث ومخرجات الجداول'}
                    {(activeTab === 'noorani_letters' || activeTab === 'noorani_words') && 'مستكشف وباحث الحروف النورانية (29 سورة)'}
                    {activeTab === 'charts' && 'الرسوم البيانية والموجات'}
                    {activeTab === 'ai' && 'مفسّر البنيان بالذكاء الاصطناعي'}
                    {activeTab === 'guide' && 'دليل العمل الأبجدي وقواعد البرنامج'}
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs bar inside portal */}
            <div className="flex border border-amber-250/50 gap-1.5 overflow-x-auto scrollbar-none bg-[#fdfcf7] p-2 rounded-2xl shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab('verses')}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black transition-all rounded-xl whitespace-nowrap cursor-pointer ${
                  activeTab === 'verses'
                    ? 'bg-emerald-900 text-white shadow-md'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>المدخلات والمخرجات والبحث الشامل</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('noorani_letters')}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black transition-all rounded-xl whitespace-nowrap cursor-pointer ${
                  (activeTab === 'noorani_letters' || activeTab === 'noorani_words')
                    ? 'bg-amber-500 text-slate-950 shadow-md font-black border border-amber-400'
                    : 'text-amber-900 hover:bg-amber-100/70 font-black'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>الحروف النورانية ✨</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('charts')}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black transition-all rounded-xl whitespace-nowrap cursor-pointer ${
                  activeTab === 'charts'
                    ? 'bg-emerald-900 text-white shadow-md'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                <span>منصة الرسوم والموجات</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black transition-all rounded-xl whitespace-nowrap cursor-pointer ${
                  activeTab === 'ai'
                    ? 'bg-emerald-900 text-white shadow-md'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                <span>المستشار الذكي</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-black transition-all rounded-xl whitespace-nowrap cursor-pointer ${
                  activeTab === 'guide'
                    ? 'bg-emerald-900 text-white shadow-md'
                    : 'text-slate-600 hover:text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>دليل العمل 📚</span>
              </button>
            </div>

            {/* Render selected frame element */}
            <div className="min-h-[400px]">
              {activeTab === 'verses' && (
                <div className="space-y-6">
                  {verses.length === 0 ? (
                    <QuranInput 
                      onAnalyze={handleAnalyze} 
                      onOpenSmartReport={(targetSurahId?: number) => {
                        if (targetSurahId) {
                          const matchedNoorani = NOORANI_SURAHS.find(s => s.id === targetSurahId);
                          if (matchedNoorani) {
                            setActiveSurah(matchedNoorani);
                          } else {
                            const matchedGeneral = ALL_SURAHS.find(s => s.id === targetSurahId);
                            if (matchedGeneral) {
                              setActiveSurah({
                                id: matchedGeneral.id,
                                name: matchedGeneral.name,
                                letters: '',
                                keyValue: 0,
                                digitalRoot: 0
                              });
                            }
                          }
                        }
                        setCurrentScreen('portal');
                        setActiveTab('ai');
                      }}
                      isLoading={isLoading} 
                      activeSurah={activeSurah}
                      setActiveSurah={setActiveSurah}
                    />
                  ) : (
                    <QuranOutput 
                      verses={verses} 
                      onReset={handleReset} 
                      onReactivateFullSurah={() => activeSurah && handleOpenSurahInOutput(activeSurah)}
                      activeSurah={activeSurah}
                      previewChartInOutput={previewChartInOutput}
                      setPreviewChartInOutput={setPreviewChartInOutput}
                      currentPage={tableCurrentPage}
                      setCurrentPage={setTableCurrentPage}
                      pageSize={tablePageSize}
                      setPageSize={setTablePageSize}
                      selectedVerseId={selectedVerseId}
                      setSelectedVerseId={setSelectedVerseId}
                    />
                  )}
                </div>
              )}

              {(activeTab === 'noorani_letters' || activeTab === 'noorani_words') && (
                <div className="space-y-6">
                  <NooraniWordExplorer
                    initialSurahId={0}
                    onSelectSurahForAnalysis={handleOpenSurahInOutput}
                    onTransferVersesToOutput={handleTransferFilteredVersesToOutput}
                  />
                </div>
              )}


              {activeTab === 'charts' && (
                <NooraniCharts 
                  verses={verses} 
                  activeSurah={activeSurah} 
                  previewChartInOutput={previewChartInOutput}
                  setPreviewChartInOutput={setPreviewChartInOutput}
                />
              )}

              {activeTab === 'guide' && <HelpSection />}

              {activeTab === 'ai' && (
                <AiAnalysis 
                  verses={verses} 
                  activeSurah={activeSurah} 
                  history={analysisHistory}
                  setHistory={setAnalysisHistory}
                />
              )}
            </div>

          </div>
        )}

      </main>

      {/* CONFIRM EXIT MODAL */}
      {showExitModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 text-right p-4" dir="rtl">
          <div className="bg-white border-2 border-slate-950 p-6 md:p-8 max-w-md w-full space-y-4 shadow-2xl relative">
            <div className="absolute top-0 right-0 left-0 h-1 bg-rose-600" />
            <h3 className="text-base font-black text-slate-900">⚠️ تأكيد إنهاء الجلسة والخروج</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              هل أنت متأكد من رغبتك في إغلاق الجلسة الحالية وتصفير مخرجات جداول البنيان؟ سيؤدي ذلك إلى إعادة تهيئة النظام واستقبال مدخلات نصية جديدة. يمكنكم تصدير ملفات الوورد والأكسيل التي قمتم بإنشائها قبل المغادرة للحفاظ عليها.
            </p>
            <div className="flex gap-2.5 justify-end pt-2">
              <button
                onClick={() => setShowExitModal(false)}
                className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-none cursor-pointer border border-slate-200"
              >
                تراجع والاستمرار بالعمل
              </button>
              <button
                onClick={confirmExit}
                className="px-5 py-2.5 text-xs font-black bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer shadow-md border-2 border-red-500 transition-all transform hover:scale-[1.02]"
              >
                نعم، إنهاء الجلسة وتصفير النظام ❌
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFLINE STANDALONE PACKAGE MODAL */}
      <OfflinePackageModal 
        isOpen={showOfflineModal} 
        onClose={() => setShowOfflineModal(false)} 
      />

      {/* Modern footer built with literal human titles */}
      <footer className="bg-[#061225] text-white mt-12 py-10 border-t-2 border-yellow-600/25 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#FFF 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4 relative z-10">
          <p className="quran-font text-yellow-100/90 text-sm md:text-base leading-relaxed tracking-wide">
            "وَعِنْدَهُ مَفَاتِحُ الْغَيْبِ لَا يَعْلَمُهَا إِلَّا هُوَ" | ميزان التحقق الحسابي وحساب الجمل الكبير للقرآن الكريم
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 text-xs text-slate-400 font-medium">
            <span className="font-bold text-amber-500/90">برنامج البنيان للتحليل الرقمي القرآني © 2026</span>
            <span className="hidden sm:inline text-slate-800">|</span>
            <span>بإشراف وتدقيق النظم التحليلية الموزونة - ابتكار الأستاذ خالد فؤاد السيد</span>
            <span className="hidden sm:inline text-slate-800">|</span>
            <span className="px-2 py-0.5 bg-[#0b1e3b] text-amber-200 border border-yellow-600/20 font-mono text-[10px]">AL-BUNYAN v3.0</span>
          </div>
          <div className="pt-1 flex justify-center items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setShowOfflineModal(true)}
              className="text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer transition-colors"
            >
              📲 دليل تثبيت التطبيق على الهواتف والتشغيل أوفلاين
            </button>
          </div>
        </div>
      </footer>

      <GoldenTreasureModal
        isOpen={showTreasureModal}
        onClose={() => setShowTreasureModal(false)}
      />

      <NooraniDuasModal
        isOpen={showDuasModal}
        onClose={() => setShowDuasModal(false)}
      />
    </div>
  );
}
