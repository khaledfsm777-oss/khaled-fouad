import React, { useState, useEffect } from 'react';
import { Sparkles, FileText, Loader2, BookOpen, CheckCircle2, Calculator as CalcIcon, ChevronDown, ChevronUp } from 'lucide-react';
import { NOORANI_SURAHS, ALL_SURAHS, NooraniSurah, stripBismillah, reduceDigitalRoot, calculateNooraniHijaiStats, getSurahTotalJummalStats } from '../utils/jummal';
import { getSurahMetadata } from '../utils/surahMetadata';
import quranData from '../utils/quranData';
import QuranFontSizeControl from './QuranFontSizeControl';
import Calculator from './Calculator';
import SurahCard from './SurahCard';

interface QuranInputProps {
  onAnalyze: (text: string, separator: 'parentheses' | 'curly' | 'auto', excludeBismillah: boolean) => void;
  onOpenSmartReport?: (surahId?: number) => void;
  isLoading: boolean;
  activeSurah: NooraniSurah | null;
  setActiveSurah: (surah: NooraniSurah | null) => void;
}

export default function QuranInput({ onAnalyze, onOpenSmartReport, isLoading, activeSurah, setActiveSurah }: QuranInputProps) {
  const [inputScope, setInputScope] = useState<'noorani' | 'all114'>('noorani');
  const [selectedSurahId, setSelectedSurahId] = useState<number | ''>('');
  const [excludeBismillah, setExcludeBismillah] = useState(true);
  const [separator, setSeparator] = useState<'parentheses' | 'curly' | 'auto'>('auto');
  const [text, setText] = useState('');
  const [loadingText, setLoadingText] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSurahCard, setShowSurahCard] = useState<boolean>(false);
  const [isCalculatorCollapsed, setIsCalculatorCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bonyan_input_calculator_collapsed');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  // Keep selectedSurahId in sync if activeSurah is populated externally
  useEffect(() => {
    if (activeSurah && activeSurah.id > 0 && selectedSurahId !== activeSurah.id) {
      setSelectedSurahId(activeSurah.id);
    }
  }, [activeSurah]);

  const toggleCalculator = () => {
    setIsCalculatorCollapsed(prev => {
      const nextVal = !prev;
      try {
        localStorage.setItem('bonyan_input_calculator_collapsed', JSON.stringify(nextVal));
      } catch {}
      return nextVal;
    });
  };

  // Fallback preset text for Surah Al-Ankabut in case of offline usage
  const ankabutOfflineText = `الٓمٓ (1) أَحَسِبَ ٱلنَّاسُ أَن يُتۡرَكُوٓاْ أَن يَقُولُوٓاْ ءَامَنَّا وَهُمۡ لَا يُفۡتَنُونَ (2) وَلَقَدۡ فَتَنَّا ٱلَّذِينَ مِن قَبۡلِهِمۡۖ فَلَيَعۡلَمَنَّ ٱللَّهُ ٱلَّذِينَ صَدَقُواْ وَلَيَعۡلَمَنَّ ٱلۡكَٰذِبِينَ (3) أَمۡ حَسِبَ ٱلَّذِينَ يَعۡمَلُونَ ٱلسَّيِّـَٔاتِ أَن يَسۡبِقُونَاۚ سَآءَ مَا يَحۡكُمُونَ (4) مَن كَانَ يَرۡجُواْ لِقَآءَ ٱللَّهِ فَإِنَّ أَجَلَ ٱللَّهِ لَأٓتٖۚ وَهُوَ ٱلسَّمِيعُ ٱلۡعَلِيمُ (5) وَمَن جَٰهَدَ فَإِنَّمَا يُجَٰهِدُ لِنَفۡسِهِۦٓۚ إِنَّ ٱللَّهَ لَغَنِيٌّ عَنِ ٱلۡعَٰلَمِينَ (6) وَٱلَّذِينَ ءَامَنُواْ وَعَمِلُواْ ٱلصَّٰلِحَٰتِ لَنُكَفِّرَنَّ عَنۡهُمۡ سَيِّـَٔاتِهِمۡ وَلَنَجۡزِيَنَّهُمۡ أَحۡسَنَ ٱلَّذِي كَانُواْ يَعۡمَلُونَ (7) وَوَصَّيۡنَا ٱلۡإِنسَٰنَ بِوَٰلِدَيۡهِ حُسۡنٗاۖ وَإِن جَٰهَدَاكَ لِتُشۡرِكَ بِي مَا لَيۡسَ لَكَ بِهِۦ عِلۡمٞ فَلَا تُطِعۡهُمَآۚ إِلَيَّ مَرۡجِعُكُمۡ فَأُنَبِّئُكُم بِمَا كُنتُمۡ تَعۡمَلُونَ (8) وَٱلَّذِينَ ءَامَنُواْ وَعَمِلُواْ ٱلصَّٰلِحَٰتِ لَنُدۡخِلَنَّهُمۡ فِي ٱلصَّٰلِحِينَ (9) وَمِنَ ٱلنَّاسِ مَن يَقُولُ ءَامَنَّا بِٱللَّهِ فَإِذَآ أُوذِيَ فِي ٱللَّهِ جَعَلَ فِتۡنَةَ ٱلنَّاسِ كَعَذَابِ ٱللَّهِۖ وَلَئِن جَآءَ نَصۡرٞ مِّن رَّبِّكَ لَيَقُولُنَّ إِنَّا كُنَّا مَعَكُمۡۚ أَوَلَيۡسَ ٱللَّهُ بِأَعۡلَمَ بِمَا فِي صُدُورِ ٱلۡعَٰلَمِينَ (10) وَلَيَعۡلَمَنَّ ٱللَّهُ ٱلَّذِينَ ءَامَنُواْ وَلَيَعۡلَمَنَّ ٱلۡمُنَٰفِقِينَ (11) وَقَالَ ٱلَّذِينَ كَفَرُواْ لِلَّذِينَ ءَامَنُواْ ٱتَّبِعُواْ سَبِيلَنَا وَلۡنَحۡمِلۡ خَطَٰيَٰكُمۡ وَمَا هُم بِحَٰمِلِينَ مِنۡ خَطَٰيَٰهُم مِّن شَيۡءٍۖ إِنَّهُمۡ لَكَٰذِبُونَ (12) وَلَيَحۡمِلُنَّ أَثۡقَالَهُمۡ وَأَثۡقَالٗا مَّعَ أَثۡقَالِهِمۡۖ وَلَيُسۡـَٔلُنَّ يَوۡمَ ٱلۡقِيَٰمَةِ عَمَّا كَانُواْ يَفۡتَرُونَ (13) وَلَقَدۡ أَرۡسَلۡنَا نُوحًا إِلَىٰ قَوۡمِهِۦ فَلَبِثَ فِيهِمۡ أَلۡفَ سَنَةٍ إِلَّا خَمۡسِينَ عَامٗا فَأَخَذَهُمُ ٱلطُّوفَانُ وَهُمۡ ظَٰلِمُونَ (14) فَأَنجَيۡنَٰهُ وَأَصۡحَٰبَ ٱلسَّفِينَةِ وَجَعَلۡنَٰهَآ ءَايَةٗ لِّلۡعَٰلَمِينَ (15) وَإِبۡرَٰهِيمَ إِذۡ قَالَ لِقَوۡمِهِ ٱعۡبُدُواْ ٱللَّهَ وَٱتَّقوهُۖ ذَٰلِكُمۡ خَيۡرٞ لَّكُمۡ إِن كُنتُمۡ تَعۡلَمُونَ (16) إِنَّمَا تَعۡبُدُونَ مِن دُونِ ٱللَّهِ أَوۡثَٰنٗا وَتَخۡلُقُونَ إِفۡكًاۚ إِنَّ ٱلَّذِينَ تَعۡبُدُونَ مِن دُونِ ٱللَّهِ لَا يَمۡلِكُونَ لَكُمۡ رِزۡقٗا فَٱبۡتَغُواْ عِندَ ٱللَّهِ ٱلرِّزۡقَ وَٱعۡبُدُوهُ وَٱشۡكُرُواْ لَهُۥٓۖ إِلَيۡهِ تُرۡجَعُونَ (17) وَإِن تُكَذِّبُواْ فَقَدۡ كَذَّبَ أُمَمٞ مِّن قَبۡلِكُمۡۖ وَمَا عَلَى ٱلرَّسُولِ إِلَّا ٱلۡبَلَٰغُ ٱلۡمُبِينُ (18) أَوَلَمۡ يَرَوۡاْ كَيۡفَ يُبۡدِئُ ٱللَّهُ ٱلۡخَلۡقَ ثُمَّ يُعِيدُهُۥٓۚ إِنَّ ذَٰلِكَ عَلَى ٱللَّهِ يَسِيرٞ (19) قُلۡ سِيرُواْ فِي ٱلۡأَرۡضِ فَٱنظُرُواْ كَيۡفَ بَدَأَ ٱلۡخَلۡقَۚ ثُمَّ ٱللَّهُ يُنشِئُ ٱلنَّشۡأَةَ ٱلۡأٓخِرَةَۚ إِنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ (20) يُعَذِّبُ مَن يَشَآءُ وَيَرۡحَمُ مَن يَشَآءُۖ وَإِلَيۡهِ تُقۡلَبُونَ (21) وَمَآ أَنتُم بِمُعۡجِزِينَ فِي ٱلۡأَرۡضِ وَلَا فِي ٱلسَّمَآءِۖ وَمَا لَكُم مِّن دُونِ ٱللَّهِ مِن وَلِيّٖ وَلَا نَصِيرٖ (22) وَٱلَّذِينَ كَفَرُواْ بِـَٔايَٰتِ ٱللَّهِ وَلِقَآئِهِۦٓ أُوْلَٰٓئِكَ يَئِسُواْ مِن رَّحۡمَتِي وَأُوْلَٰٓئِكَ لَهُمۡ عَذَابٌ أَلِيمٞ (23) فَمَا كَانَ جَوَابَ قَوۡمِهِۦٓ إِلَّآ أَن قَالُواْ ٱقۡتُلُوهُ أَوۡ حَرِّقُوهُ فَأَنجَىٰهُ ٱللَّهُ مِنَ ٱلنَّارِۚ إِنَّ فِي ذَٰلِكَ لَأٓيَٰتٖ لِّقَوۡمٖ يُؤۡمِنُونَ (24) وَقَالَ إِنَّمَا ٱتَّخَذۡتُم مِّن دُونِ ٱللَّهِ أَوۡثَٰنٗا مَّوَدَّةَ بَيۡنِكُمۡ فِي ٱلۡحَيَوٰةِ ٱلدُّنۡيَاۖ ثُمَّ يَوۡمَ ٱلۡقِيَٰمَةِ يَكۡفُرُ بَعۡضُكُم بِبَعۡضٖ وَيَلۡعَنُ بَعۡضُكُم بَعۡضٗا وَمَأۡوَىٰكُمُ ٱلنَّارُ وَمَا لَكُم مِّن نَّٰصِرِينَ (25) ۞فَـَٔامَنَ لَهُۥ لُوطٞۘ وَقَالَ إِنِّي مُهَاجِرٌ إِلَىٰ رَبِّيٓۖ إِنَّهُۥ هُوَ ٱلۡعَزِيزُ ٱلۡحَكِيمُ (26) وَوَهَبۡنَا لَهُۥٓ إِسۡحَٰقَ وَيَعۡقُوبَ وَجَعَلۡنَا فِي ذُرِّيَّتِهِ ٱلنُّبُوَّةَ وَٱلۡكِتَٰبَ وَءَاتَيۡنَٰهُ أَجۡرَهُۥ فِي ٱلدُّنۡيَاۖ وَإِنَّهُۥ فِي ٱلۡأٓخِرَةِ لَمِنَ ٱلصَّٰلِحِينَ (27) وَلُوطًا إِذۡ قَالَ لِقَوۡمِهِۦٓ إِنَّكُمۡ لَتَأۡتُونَ ٱلۡفَٰحِشَةَ مَا سَبَقَكُم بِهَا مِنۡ أَحَدٖ مِّنَ ٱلۡعَٰلَمِينَ (28) أَئِنَّكُمۡ لَتَأۡتُونَ ٱلرِّجَالَ وَتَقۡطَعُونَ ٱلسَّبِيلَ وَتَأۡتُونَ فِي نَادِيكُمُ ٱلۡمُنكَرَۖ فَمَا كَانَ جَوَابَ قَوۡمِهِۦٓ إِلَّآ أَن قَالُواْ ٱئۡتِنَا بِعَذَابِ ٱللَّهِ إِن كُنتَ مِنَ ٱلصَّٰدِقِينَ (29) قَالَ رَبِّ ٱنصُرۡنِي عَلَى ٱلۡقَوۡمِ ٱلۡمُفۡسِدِينَ (30) وَلَمَّا جَآءَتۡ رُسُلُنَآ إِبۡرَٰهِيمَ بِٱلۡبُشۡرَىٰ قَالُوٓاْ إِنَّا مُهۡلِكُوٓاْ أَهۡلِ هَٰذِهِ ٱلۡقَرۡيَةِۖ إِنَّ أَهۡلَهَا كَانُواْ ظَٰلِمِينَ (31) قَالَ إِنَّ فِيهَا لُوطٗاۚ قَالُواْ نَحۡنُ أَعۡلَمُ بِمَن فِيهَاۖ لَنُنَجِّيَنَّهُۥ وَأَهۡلَهُۥٓ إِلَّا ٱمۡرَأَتَهُۥ كَانَتۡ مِنَ ٱلۡغَٰبِرِينَ (32) وَلَمَّآ أَن جَآءَتۡ رُسُلُنَا لُوطٗا سِيٓءَ بِهِمۡ وَضَاقَ بِهِمۡ ذَرۡعٗاۖ وَقَالُواْ لَا تَخَفۡ وَلَا تَحۡزَنۡ إِنَّا مُنَجُّوكَ وَأَهۡلَكَ إِلَّا ٱمۡرَأَتَكَ كَانَتۡ مِنَ ٱلۡغَٰبِرِينَ (33) إِنَّا مُنزِلُونَ عَلَىٰٓ أَهۡلِ هَٰذِهِ ٱلۡقَرۡيَةِ رِجۡزٗا مِّنَ ٱلسَّمَآءِ بِمَا كَانُواْ يَفۡسُقُونَ (34) وَلَقَد تَّرَكۡنَا مِنۡهَآ ءَايَةَۢ بَيِّنَةٗ لِّقَوۡمٖ يَعۡقِلُونَ (35) وَإِلَىٰ مَدۡيَنَ أَخَاهُمۡ شُعَيۡبٗا فَقَالَ يَٰقَوۡمِ ٱعۡبُدُواْ ٱللَّهَ وَٱرۡجُواْ ٱلۡيَوۡمَ ٱلۡأٓخِرَ وَلَا تَعۡثَوۡاْ فِي ٱلۡأَرۡضِ مُفۡسِدِينَ (36) فَكَذَّبُوهُ فَأَخَذَتۡهُمُ ٱلرَّجۡفَةُ فَأَصۡبَحُواْ فِي دَارِهِمۡ جَٰثِمِينَ (37) وَعَادٗا وَثَمُودَاْ وَقَد تَّبَيَّنَ لَكُم مِّن مَّسَٰكِنِهِمۡۖ وَزَيَّنَ لَهُمُ ٱلشَّيۡطَٰنُ أَعۡمَٰلَهُمۡ فَصَدَّهُمۡ عَنِ ٱلسَّبِيلِ وَكَانُواْ مُسۡتَبۡصِرِينَ (38) وَقَٰرُونَ وَفِرۡعَوۡنَ وَهَٰمَٰنَۖ وَلَقَدۡ جَآءَهُم مُّوسَىٰ بِٱلۡبَيِّنَٰتِ فَٱسۡتَكۡبَرُواْ فِي ٱلۡأَرۡضِ وَمَا كَانُواْ سَٰبِقِينَ (39) فَكُلًّا أَخَذۡنَا بِذَنۢبِهِۦۖ فَمِنۡهُم مَّنۡ أَرۡسَلۡنَا عَلَيۡهِ حَاصِبٗا وَمِنۡهُم مَّنۡ أَخَذَتۡهُ ٱلصَّيۡحَةُ وَمِنۡهُم مَّنۡ خَسَفۡنَا بِهِ ٱلۡأَرۡضَ وَمِنۡهُم مَّنۡ أَغۡرَقۡنَاۚ وَمَا كَانَ ٱللَّهُ لِيَظۡلِمَهُمۡ وَلَٰكِن كَانُوٓاْ أَنفُسَهُمۡ يَظۡلِمُونَ (40) مَثَلُ ٱلَّذِينَ ٱتَّخَذُواْ مِن دُونِ ٱللَّهِ أَوۡلِيَآءَ كَمَثَلِ ٱلۡعَنكَبُوتِ ٱتَّخَذَتۡ بَيۡتٗاۖ وَإِنَّ أَوۡهَنَ ٱلۡبُيُوتِ لَبَيۡتُ ٱلۡعَنكَبُوتِۚ لَوۡ كَانُواْ يَعۡلَمُونَ (41) إِنَّ ٱللَّهَ يَعۡلَمُ مَا يَدۡعُونَ مِن دُونِهِۦ مِن شَيۡءٖۚ وَهُوَ ٱلۡعَزِيزُ ٱلۡحَكِيمُ (42) وَتِلۡكَ ٱلۡأَمۡثَٰلُ نَضۡرِبُهَا لِلنَّاسِۖ وَمَا يَعۡقِلُهَآ إِلَّا ٱلۡعَٰلِمُونَ (43) خَلَقَ ٱللَّهُ ٱلسَّمَٰوَٰتِ وَٱلۡأَرۡضَ بِٱلۡحَقِّۚ إِنَّ فِي ذَٰلِكَ لَأٓيَةٗ لِّلۡمُؤۡمِنِينَ (44) ٱتۡلُ مَآ أُوحِيَ إِلَيۡكَ مِنَ ٱلۡكِتَٰبِ وَأَقِمِ ٱلصَّلَوٰةَۖ إِنَّ ٱلصَّلَوٰةَ تَنۡهَىٰ عَنِ ٱلۡفَحۡشَآءِ وَٱلۡمُنكَرِۗ وَلَذِكۡرُ ٱللَّهِ أَكۡبَرُۗ وَٱللَّهُ يَعۡلَمُ مَا تَصۡنَعُونَ (45) ۞وَلَا تُجَٰدِلُوٓاْ أَهۡلَ ٱلۡكِتَٰبِ إِلَّا بِٱلَّتِي هِيَ أَحۡسَنُ إِلَّا ٱلَّذِينَ ظَلَمُواْ مِنۡهُمۡۖ وَقُولُوٓاْ ءَامَنَّا بِٱلَّذِيٓ أُنزِلَ إِلَيۡنَا وَأُنزِلَ إِلَيۡكُمۡ وَإِلَٰهُنَا وَإِلَٰهُكُمۡ وَٰحِدٞ وَنَحۡنُ لَهُۥ مُسۡلِمُونَ (46) وَكَذَٰلِكَ أَنزَلۡنَآ إِلَيۡكَ ٱلۡكِتَٰبَۚ فَٱلَّذِينَ ءَاتَيۡنَٰهُمُ ٱلۡكِتَٰبَ يُؤۡمِنُونَ بِهِۦۖ وَمِنۡ هَٰٓؤُلَآءِ مَن يُؤۡمِنُ بِهِۦۚ وَمَا يَجۡحَدُ بِـَٔايَٰتِنَآ إِلَّا ٱلۡكَٰفِرُونَ (47) وَمَا كُنتَ تَتۡلُواْ مِن قَبۡلِهِۦ مِن كِتَٰبٖ وَلَا تَخُطُّهُۥ بِيَمِينِكَۖ إِذٗا لَّٱرۡتَابَ ٱلۡمُبۡطِلُونَ (48) بَلۡ هُوَ ءَايَٰتُۢ بَيِّنَٰتٞ فِي صُدُورِ ٱلَّذِينَ أُوتُواْ ٱلۡعِلۡمَۚ وَمَا يَجۡحَدُ بِـَٔايَٰتِنَآ إِلَّا ٱلظَّٰلِمُونَ (49) وَقَالُواْ لَوۡلَآ أُنزِلَ عَلَيۡهِ ءَايَٰتٞ مِّن رَّبِّهِۦۚ قُلۡ إِنَّمَا ٱلۡأٓيَٰتُ عِندَ ٱللَّهِ وَإِنَّمَآ أَنَا۠ نَذِيرٞ مُّبِينٌ (50) أَوَلَمۡ يَكۡفِهِمۡ أَنَّآ أَنزَلۡنَا عَلَيۡكَ ٱلۡكِتَٰبَ يُتۡلَىٰ عَلَيۡهِمۡۚ إِنَّ فِي ذَٰلِكَ لَرَحۡمَةٗ وَذِكۡرَىٰ لِقَوۡمٖ يُؤۡمِنُونَ (51) قُلۡ كَفَىٰ بِٱللَّهِ بَيۡنِي وَبَيۡنَكُمۡ شَهِيدٗاۖ يَعۡلَمُ مَا فِي ٱلسَّمَٰوَٰتِ وَٱلۡأَرۡضِۗ وَٱلَّذِينَ ءَامَنُواْ بِٱلۡبَٰطِلِ وَكَفَرُواْ بِٱللَّهِ أُوْلَٰٓئِكَ هُمُ ٱلۡخَٰسِرُونَ (52) وَيَسۡتَعۡجِلُونَكَ بِٱلۡعَذَابِ وَلَوۡلَآ أَجَلٞ مُّسَمّٗى لَّجَآءَهُمُ ٱلۡعَذَابُۚ وَلَيَأۡتِيَنَّهُم بَغۡتَةٗ وَهُمۡ لَا يَشۡعُرُونَ (53) يَسۡتَعۡجِلُونَكَ بِٱلۡعَذَابِ وَإِنَّ جَهَنَّمَ لَمُحِيطَةُۢ بِٱلۡكَٰفِرِينَ (54) يَوۡمَ يَغۡشَىٰهُمُ ٱلۡعَذَابُ مِن فَوۡقِهِمۡ وَمِن تَحۡتِ أَرۡجُلِهِمۡ وَيَقُولُ ذُوقُواْ مَا كُنتُمۡ تَعۡمَلُونَ (55) يَٰعِبَادِيَ ٱلَّذِينَ ءَامَنُوٓاْ إِنَّ أَرۡضِي وَٰسِعَةٞ فَإِيَّٰيَ فَٱعۡبُدُونِ (56) كُلُّ نَفۡسٖ ذَآئِقَةُ ٱلۡمَوۡتِۖ ثُمَّ إِلَيۡنَا تُرۡجَعُونَ (57) وَٱلَّذِينَ ءَامَنُواْ وَعَمِلُواْ ٱلصَّٰلِحَٰتِ لَنُبَوِّئَنَّهُم مِّنَ ٱلۡجَنَّةِ غُرَفٗا تَجۡرِي مِن تَحۡتِهَا ٱلۡأَنۡهَٰرُ خَٰلِدِينَ فِيهَاۚ نِعۡمَ أَجۡرُ ٱلۡعَٰمِلِينَ (58) ٱلَّذِينَ صَبَرُواْ وَعَلَىٰ رَبِّهِمۡ يَتَوَكَّلُونَ (59) وَكَأَيِّن مِّن دَآبَّةٖ لَّا تَحۡمِلُ رِزۡقَهَا ٱللَّهُ يَرۡزُقُهَا وَإِيَّاكُمۡۚ وَهُوَ ٱلسَّمِيعُ ٱلۡعَلِيمُ (60) وَلَئِن سَأَلۡتَهُم مَّنۡ خَلَقَ ٱلسَّمَٰوَٰتِ وَٱلۡأَرۡضَ وَسَخَّرَ ٱلشَّمۡسَ وَٱلۡقَمَرَ لَيَقُولُنَّ ٱللَّهُۖ فَأَنَّىٰ يُؤۡفَكُونَ (61) ٱللَّهُ يَبۡسُطُ ٱلرِّزۡقَ لِمَن يَشَآءُ مِنۡ عِبَادِهِۦ وَيَقۡدِرُ لَهُۥٓۚ إِنَّ ٱللَّهَ بِكُلِّ شَيۡءٍ عَلِيمٞ (62) وَلَئِن سَأَلۡتَهُم مَّن نَّزَّلَ مِنَ ٱلسَّمَآءِ مَآءٗ فَأَحۡيَا بِهِ ٱلۡأَرۡضَ مِنۢ بَعۡدِ مَوۡتِهَا لَيَقُولُنَّ ٱللَّهُۚ قُلِ ٱلۡحَمۡدُ لِلَّهِۚ بَلۡ أَكۡثَرُهُمۡ لَا يَعۡقِلُونَ (63) وَمَا هَٰذِهِ ٱلۡحَيَوٰةُ ٱلدُّنۡيَآ إِلَّا لَهۡوٞ وَلَعِبٞۚ وَإِنَّ ٱلدَّارَ ٱلۡأٓخِرَةَ لَهِيَ ٱلۡحَيَوَانُۚ لَوۡ كَانُواْ يَعۡلَمُونَ (64) فَإِذَا رَكِبُواْ فِي ٱلۡفُلۡكِ دَعَوُاْ ٱللَّهَ مُخۡلِصِينَ لَهُ ٱلدِّينَ فَلَمَّا نَجَّىٰهُمۡ إِلَى ٱلۡبَرِّ إِذَا هُمۡ يُشۡرِكُونَ (65) لِيَكۡفُرُواْ بِمَآ ءَاتَيۡنَٰهُمۡ وَلِيَتَمَتَّعُواْۚ فَسَوْفَ يَعۡلَمُونَ (66) أَوَلَمۡ يَرَوۡاْ أَنَّا جَعَلۡنَا حَرَمًا ءَامِنٗا وَيُتَخَطَّفُ ٱلنَّاسُ مِنۡ حَوۡلِهِمۡۚ أَفَبِٱلۡبَٰطِلِ يُؤۡمِنُونَ وَبِنِعۡمَةِ ٱللَّهِ يَكۡفُرُونَ (67) وَمَنۡ أَظۡلَمُ مِمَّنِ ٱفۡتَرَىٰ عَلَى ٱللَّهِ كَذِبًا أَوۡ كَذَّبَ بِٱلۡحَقِّ لَمَّا جَآءَهُۥٓۚ أَلَيۡسَ فِي جَهَنَّمَ مَثۡوٗى لِّلۡكَٰفِرِينَ (68) وَٱلَّذِينَ جَٰهَدُواْ فِينَا لَنَهۡدِيَنَّهُمۡ سُبُلَنَاۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلۡمُحۡسِنِينَ (69)`;

  // Fetch Surah text for reading view when activeSurah changes (passive display only, no automatic onAnalyze collision)
  useEffect(() => {
    if (!activeSurah || activeSurah.id <= 0) {
      setText('');
      setErrorMsg('');
      return;
    }

    if (activeSurah.id === 29) {
      setText(ankabutOfflineText);
      setErrorMsg('');
      return;
    }

    const loadSurahText = async () => {
      setLoadingText(true);
      setErrorMsg('');
      try {
        const surahVerses = (quranData as any[]).filter((v: any) => v.surahId === activeSurah.id);
        if (surahVerses && surahVerses.length > 0) {
          const surahFormatted = surahVerses
            .map((a: any, idx: number) => {
              let ayahText = a.text;
              if (idx === 0) {
                ayahText = stripBismillah(ayahText);
              }
              return `${ayahText} (${a.verseNumber})`;
            })
            .join(' ');
          setText(surahFormatted);
        } else {
          throw new Error('Local Surah data not found');
        }
      } catch (err) {
        console.error('Failed to load Surah from local data:', err);
        setErrorMsg('فشل تحميل السورة من قاعدة البيانات المحلية.');
        setText('');
      } finally {
        setLoadingText(false);
      }
    };

    loadSurahText();
  }, [activeSurah]);

  const handleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === '') {
      setSelectedSurahId('');
    } else {
      setSelectedSurahId(parseInt(value, 10));
    }
  };

  const triggerProcess = () => {
    const targetId = selectedSurahId !== '' ? Number(selectedSurahId) : (activeSurah?.id || 0);
    if (!targetId || targetId <= 0) return;
    
    const matchedNoorani = NOORANI_SURAHS.find(s => s.id === targetId);
    let targetSurah: NooraniSurah;
    if (matchedNoorani) {
      targetSurah = matchedNoorani;
    } else {
      const matchedGeneral = ALL_SURAHS.find(s => s.id === targetId);
      targetSurah = {
        id: matchedGeneral?.id || targetId,
        name: matchedGeneral?.name || `سورة ${targetId}`,
        letters: '',
        keyValue: 0,
        digitalRoot: reduceDigitalRoot(matchedGeneral?.id || targetId)
      };
    }
    setActiveSurah(targetSurah);

    // Explicitly run analysis when user clicks the start investigation button
    if (targetSurah.id === 29) {
      onAnalyze(ankabutOfflineText, separator, excludeBismillah);
    } else {
      const surahVerses = (quranData as any[]).filter((v: any) => v.surahId === targetSurah.id);
      if (surahVerses && surahVerses.length > 0) {
        const surahFormatted = surahVerses
          .map((a: any, idx: number) => {
            let ayahText = a.text;
            if (idx === 0) {
              ayahText = stripBismillah(ayahText);
            }
            return `${ayahText} (${a.verseNumber})`;
          })
          .join(' ');
        onAnalyze(surahFormatted, separator, excludeBismillah);
      }
    }
  };

  // Direct navigation to Smart Interpreter (المفسر الذكي)
  const handleNavigateToAi = (surahIdOverride?: number) => {
    const targetId = (surahIdOverride !== undefined && surahIdOverride !== null)
      ? surahIdOverride
      : (selectedSurahId !== '' ? selectedSurahId : (activeSurah ? activeSurah.id : null));

    if (targetId && targetId !== 0) {
      const matchedNoorani = NOORANI_SURAHS.find(s => s.id === targetId);
      if (matchedNoorani) {
        setActiveSurah(matchedNoorani);
      } else {
        const matchedGeneral = ALL_SURAHS.find(s => s.id === targetId);
        if (matchedGeneral) {
          setActiveSurah({
            id: matchedGeneral.id,
            name: matchedGeneral.name,
            letters: '',
            keyValue: 0,
            digitalRoot: reduceDigitalRoot(matchedGeneral.id)
          });
        }
      }
    }

    if (onOpenSmartReport) {
      onOpenSmartReport(targetId ? (targetId as number) : undefined);
    }
  };

  const effectiveSurahId = selectedSurahId !== '' 
    ? Number(selectedSurahId) 
    : (activeSurah && activeSurah.id > 0 ? activeSurah.id : null);

  const selectedSurahName = effectiveSurahId 
    ? (NOORANI_SURAHS.find(s => s.id === effectiveSurahId)?.name || ALL_SURAHS.find(s => s.id === effectiveSurahId)?.name || '')
    : '';

  const selectedNoorani = effectiveSurahId 
    ? NOORANI_SURAHS.find(s => s.id === effectiveSurahId) 
    : null;

  const selectedMeta = effectiveSurahId 
    ? getSurahMetadata(effectiveSurahId) 
    : null;

  const currentSurahForCard: NooraniSurah | null = activeSurah || (
    selectedNoorani 
      ? selectedNoorani 
      : (selectedMeta 
          ? {
              id: selectedMeta.id,
              name: selectedMeta.name,
              letters: '',
              keyValue: 0,
              digitalRoot: reduceDigitalRoot(selectedMeta.id)
            }
          : null)
  );

  return (
    <div className="bg-white border-2 border-slate-200 rounded-none p-5 md:p-7 text-right space-y-6 relative" dir="rtl">
      <div className="absolute top-0 right-0 left-0 h-1 bg-slate-900" />

      {/* Streamlined Compact Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="p-2 bg-slate-100 rounded-lg text-slate-900 border border-slate-200 shadow-xs">
            <FileText className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">بوابـة المدخـلات وتحليـل السـور</h3>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">منظومة البنيان للاختزال الرقمي المزدوج والموازين الإحصائية</p>
          </div>
        </div>

        {/* Quick Scope Indicator */}
        <span className="text-xs font-black text-slate-800 bg-slate-100 px-3 py-1 border border-slate-300">
          {inputScope === 'noorani' ? '✨ السور النورانية (29)' : '📖 كامل المصحف (114)'}
        </span>
      </div>

      {/* 1. Surah Selector & Compact Definition Board */}
      <div className="bg-slate-50 p-4 md:p-6 border border-slate-200 rounded-none space-y-4">
        
        {/* Scope Switcher tabs */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-200">
          <label htmlFor="surah-select-dropdown" className="text-xs md:text-sm font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-700" />
            <span>قائمة اختيار السور الكريمة:</span>
          </label>

          <div className="flex items-center gap-1.5 bg-white p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setInputScope('noorani');
                setSelectedSurahId('');
              }}
              className={`px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                inputScope === 'noorani'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              السور النورانية (29 سورة)
            </button>
            <button
              type="button"
              onClick={() => {
                setInputScope('all114');
                setSelectedSurahId('');
              }}
              className={`px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                inputScope === 'all114'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              كامل المصحف (114 سورة)
            </button>
          </div>
        </div>

        {/* The Dropdown: starts strictly empty with option "اختر سورة قرآنية" */}
        <div className="relative">
          <select
            id="surah-select-dropdown"
            value={selectedSurahId}
            onChange={handleDropdownChange}
            className="w-full bg-white border-2 border-slate-300 hover:border-slate-500 focus:border-slate-900 focus:ring-0 rounded-none p-3.5 text-base md:text-lg font-black text-slate-900 leading-normal transition-all cursor-pointer outline-none appearance-none text-right"
          >
            <option value="">
              {inputScope === 'noorani' 
                ? '-- اختر سورة قرآنية نورانية --' 
                : '-- اختر سورة من الـ 114 سورة --'}
            </option>

            {inputScope === 'noorani'
              ? NOORANI_SURAHS.map((surah, idx) => (
                  <option key={surah.id} value={surah.id}>
                    {idx + 1}. سورة {surah.name} (رقم {surah.id}) [مفتتحة بـ: {surah.letters}]
                  </option>
                ))
              : ALL_SURAHS.map((surah) => {
                  const isNoorani = NOORANI_SURAHS.some(s => s.id === surah.id);
                  return (
                    <option key={surah.id} value={surah.id}>
                      {surah.id}. سورة {surah.name} {isNoorani ? '✨ [نورانية]' : ''}
                    </option>
                  );
                })}
          </select>
        </div>

        {/* PROMINENT Surah Name with Compact / Miniaturized Definitions (التعريفات مصغرة مع توضيح اسم السورة بحجم كبير) */}
        {selectedSurahId !== '' && (
          <div className="pt-2 bg-gradient-to-b from-amber-50 to-amber-100/50 border-2 border-amber-300 p-4 md:p-5 space-y-3 shadow-xs">
            {/* Prominently Highlighted Surah Name */}
            <div className="text-center py-2 border-b border-amber-200">
              <span className="text-[11px] font-black text-amber-800 uppercase tracking-widest block mb-1">
                السورة المختارة للدراسة والاستقصاء
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-amber-950 font-serif leading-tight">
                ﴿ سُورَةُ {selectedSurahName} ﴾
              </h2>
            </div>

            {/* Miniaturized Compact Definitions with full Surah Card metadata difference (تصغير التعريفات مع إدراج كامل بيانات وفروقات بطاقة السورة) */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
              {selectedNoorani && (
                <span className="px-2.5 py-1 bg-white border border-amber-300 text-amber-950 font-black shadow-2xs">
                  فاتحة السورة: <strong className="text-amber-800 font-serif text-xs">{selectedNoorani.letters}</strong>
                </span>
              )}
              {selectedMeta && (() => {
                const liveStats = getSurahTotalJummalStats(selectedMeta.id);
                const unifiedWords = liveStats?.totalWords ?? selectedMeta.totalWords;
                const unifiedLetters = liveStats?.totalLetters ?? selectedMeta.totalLetters;
                const unifiedVerses = liveStats?.totalVerses ?? selectedMeta.totalVerses;
                return (
                <>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs" title="محسوب آلياً بالرسم العثماني المعتمد مطابقاً لجدول التحليل وبطاقة السورة">
                    عدد الكلمات: <strong className="text-slate-950 font-mono">{unifiedWords.toLocaleString('en-US')}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs" title="محسوب آلياً بالرسم العثماني المعتمد شاملاً الألف الخنجرية وألف الوصل والهمزة المفردة">
                    عدد الحروف: <strong className="text-slate-950 font-mono">{unifiedLetters.toLocaleString('en-US')}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    عدد الآيات: <strong className="text-slate-950 font-mono">{unifiedVerses}</strong>
                  </span>
                </>
                );
              })()}
              {selectedMeta && (
                <>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    الترتيب بالمصحف: <strong className="text-slate-950 font-mono">{selectedMeta.orderInQuran}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    ترتيب النزول: <strong className="text-slate-950 font-mono">سورة {selectedMeta.revelationOrder}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    مكان النزول: <strong className="text-slate-950">{selectedMeta.revelationPlace}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    حدود الأجزاء: <strong className="text-slate-950">{selectedMeta.juzStartEnd}</strong>
                  </span>
                  <span className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 shadow-2xs">
                    حدود الأحزاب: <strong className="text-slate-950">{selectedMeta.hizbStartEnd}</strong>
                  </span>
                  {selectedMeta.nooraniOrder && selectedMeta.nooraniOrder !== '-' && (
                    <span className="px-2.5 py-1 bg-amber-50 border border-amber-300 text-amber-900 shadow-2xs font-bold">
                      ترتيب النورانية (29): <strong className="text-amber-950 font-black">{selectedMeta.nooraniOrder}</strong>
                    </span>
                  )}
                </>
              )}
              {selectedNoorani && (() => {
                const hijai = calculateNooraniHijaiStats(selectedNoorani.letters);
                return (
                  <>
                    <span className="px-2.5 py-1 bg-white border border-amber-300 text-amber-900 shadow-2xs">
                      جُمّل الفاتحة: <strong className="text-amber-950 font-mono">{selectedNoorani.keyValue}</strong>
                    </span>
                    <span className="px-2.5 py-1 bg-white border border-amber-300 text-amber-900 shadow-2xs">
                      المعامل الرقمي (الجذر): <strong className="text-amber-950 font-mono">{selectedNoorani.digitalRoot}</strong>
                    </span>
                    <span
                      className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 text-emerald-950 shadow-2xs"
                      title={hijai.breakdown}
                    >
                      قيمة الترتيب الهجائي (1–28): <strong className="text-emerald-900 font-mono">{hijai.totalValue}</strong>
                    </span>
                    <span
                      className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 text-emerald-950 shadow-2xs"
                      title={hijai.reductionEquation}
                    >
                      المختزل الهجائي: <strong className="text-emerald-900 font-mono">{hijai.reducedValue}</strong>
                    </span>
                  </>
                );
              })()}
            </div>

            {/* Action buttons: Start Investigation & Toggle Full Card */}
            <div className="flex items-center justify-between gap-2.5 flex-wrap pt-2">
              <button
                id="btn-trigger-single-analyze"
                type="button"
                onClick={triggerProcess}
                disabled={isLoading}
                className="flex-1 sm:flex-initial px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs md:text-sm rounded-none shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>بدء استقصاء سورة {selectedSurahName} ➡️</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSurahCard(prev => !prev)}
                className="px-4 py-2.5 bg-white hover:bg-amber-100 border border-amber-400 text-amber-950 font-black text-xs rounded-none shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-700" />
                <span>{showSurahCard ? 'إخفاء بطاقة السورة 📋' : 'استعراض بطاقة السورة والطباعة 📋'}</span>
                {showSurahCard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Expandable Full Surah Card & Print */}
            {showSurahCard && currentSurahForCard && (
              <div className="pt-3 border-t border-amber-200">
                <SurahCard activeSurah={currentSurahForCard} />
              </div>
            )}
          </div>
        )}
      </div>



      {/* Loading state rendering */}
      {loadingText && (
        <div className="min-h-[140px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 p-6 space-y-2.5 bg-slate-50">
          <Loader2 className="w-7 h-7 animate-spin text-slate-900" />
          <span className="text-xs font-bold text-slate-700">جارٍ جلب وتحميل آيات السورة من قاعدة البيانات المحلية...</span>
        </div>
      )}

      {/* Reading View (Shown when single activeSurah is confirmed) */}
      {activeSurah && activeSurah.id !== 0 && !loadingText && (
        <div className="space-y-4 pt-3 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 border border-slate-200 rounded-none">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-lg md:text-xl font-black text-slate-950 font-serif">
                ﴿ سورة {activeSurah.name} ﴾
              </span>
              {activeSurah.letters && NOORANI_SURAHS.some(s => s.id === activeSurah.id) && (() => {
                const hijai = calculateNooraniHijaiStats(activeSurah.letters);
                return (
                  <span
                    className="text-xs font-black text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-none"
                    title={hijai.breakdown}
                  >
                    مفتتح: {activeSurah.letters} (الجُمّل: {activeSurah.keyValue} | المعامل: {activeSurah.digitalRoot} | الهجائي: {hijai.totalValue} | المختزل الهجائي: {hijai.reducedValue})
                  </span>
                );
              })()}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowSurahCard(prev => !prev)}
                className="px-3.5 py-1.5 border border-amber-300 hover:border-amber-700 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-xs rounded-none cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                <span>{showSurahCard ? 'إخفاء بطاقة السورة 📋' : 'بطاقة السورة والطباعة 📋'}</span>
                {showSurahCard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              <QuranFontSizeControl compact={true} />
              <button
                type="button"
                onClick={() => {
                  setActiveSurah(null);
                  setSelectedSurahId('');
                  setShowSurahCard(false);
                }}
                className="px-3.5 py-1.5 border border-slate-300 hover:border-slate-800 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-none cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
              >
                <span>🔄 تغيير السورة</span>
              </button>
            </div>
          </div>

          {/* Collapsible Surah Card in Reading Mode */}
          {showSurahCard && currentSurahForCard && (
            <div className="border border-amber-200">
              <SurahCard activeSurah={currentSurahForCard} />
            </div>
          )}

          {/* Reading Mode Display */}
          <div className="border-2 border-amber-300 p-5 md:p-8 bg-amber-50/70 text-slate-950 leading-loose rounded-none quran-font text-2xl md:text-3xl text-center max-h-[480px] overflow-y-auto font-medium select-text shadow-inner">
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="text-center pb-2.5 border-b border-amber-300/40">
                <span className="text-lg md:text-xl font-bold text-amber-950 block">
                  ﴿ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴾
                </span>
              </div>
              <p className="leading-[2.6] tracking-wide text-justify text-slate-950 font-normal">
                {text.split(' ').map((word, wIdx) => {
                  const isVerseNumber = word.match(/^\((\d+)\)$/);
                  if (isVerseNumber) {
                    return (
                      <span key={wIdx} className="inline-flex items-center justify-center font-sans font-black text-amber-950 text-sm bg-amber-200/90 border border-amber-400/80 rounded-full w-7 h-7 mx-1.5 shadow-sm">
                        {isVerseNumber[1]}
                      </span>
                    );
                  }
                  return <span key={wIdx} className="mx-0.5 inline-block hover:text-emerald-900 transition-colors">{word}</span>;
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. Instant Calculator Transferred into Inputs Screen with Full Collapsible Toggle (شاشة الحاسبة الفورية القابلة للطي) */}
      <div className="pt-4 border-t-2 border-slate-300 space-y-3">
        <div className="bg-slate-50 border-2 border-slate-200 shadow-xs">
          {/* Collapsible Header Clickable Bar */}
          <button
            type="button"
            onClick={toggleCalculator}
            className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 md:p-5 text-right transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <div className="flex items-center gap-3 text-slate-900">
              <span className="p-2 bg-slate-900 text-amber-400 rounded-none shadow-xs">
                <CalcIcon className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-black text-slate-900 tracking-tight">
                    الحاسبة الفورية لحساب الجُمّل والأوزان العددية
                  </h4>
                  <span className="text-[11px] font-black text-emerald-950 bg-emerald-100 border border-emerald-300 px-2 py-0.5">
                    مدمجة بشاشة المدخلات ⚡
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  حساب فوري مباشر للألفاظ والعبارات والتحليل التفصيلي للحروف والكلمات (انقر لفتح أو طي الحاسبة)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs font-black text-slate-800 bg-white border border-slate-300 px-3.5 py-1.5 shadow-2xs flex items-center gap-1.5 transition-all">
                {isCalculatorCollapsed ? (
                  <>
                    <span>فتح شاشة الحاسبة</span>
                    <ChevronDown className="w-4 h-4 text-slate-600" />
                  </>
                ) : (
                  <>
                    <span>طي شاشة الحاسبة</span>
                    <ChevronUp className="w-4 h-4 text-slate-600" />
                  </>
                )}
              </span>
            </div>
          </button>

          {/* When expanded/unfolded */}
          {!isCalculatorCollapsed && (
            <div className="p-4 md:p-6 border-t border-slate-200 bg-white animate-fade-in">
              <Calculator />
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
