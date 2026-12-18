import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  FileUp,
  Globe,
  Highlighter,
  Languages,
  Link2,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { VariantId } from '../../utils/toolsCatalog';
import type { WorkspaceHandoffPayload } from './DynamicAiTool';

interface GlobalLibraryToolProps {
  variant: VariantId;
  onSaveCreation?: (title: string, summary: string) => void;
  onSendToTool?: (targetToolId: string, payload: WorkspaceHandoffPayload) => void;
}

interface LibraryItem {
  id: string;
  source: 'gutenberg' | 'openlibrary' | 'wikipedia' | 'arxiv';
  title: string;
  authors: string;
  year: string;
  summary: string;
  readUrl?: string;
  readableInApp: boolean;
  externalUrl: string;
  coverUrl?: string;
}

interface ReaderDocument {
  title: string;
  sourceLabel: string;
  url?: string;
  content: string;
}

interface AiToolResponse {
  headline?: string;
  summary?: string;
  sections?: Array<{ title: string; items: string[] }>;
  actionTip?: string;
  error?: string;
}

const LIBRARY_BOOKMARKS_KEY = 'boredhumans_library_bookmarks_v1';
const LIBRARY_HIGHLIGHTS_KEY = 'boredhumans_library_highlights_v1';

const CURATED_CLASSICS: LibraryItem[] = [
  {
    id: 'curated:relativity',
    source: 'gutenberg',
    title: 'Relativity: The Special and General Theory',
    authors: 'Albert Einstein',
    year: '1920',
    summary: 'Einstein’s accessible treatise explaining spacetime, light speed, and gravity without heavy tensor math.',
    readUrl: 'https://www.gutenberg.org/cache/epub/30155/pg30155.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/30155',
  },
  {
    id: 'curated:sherlock',
    source: 'gutenberg',
    title: 'The Adventures of Sherlock Holmes',
    authors: 'Arthur Conan Doyle',
    year: '1892',
    summary: 'Twelve iconic detective stories beginning with A Scandal in Bohemia and The Red-Headed League.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1661/pg1661.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1661',
  },
  {
    id: 'curated:artofwar',
    source: 'gutenberg',
    title: 'The Art of War',
    authors: 'Sun Tzu (trans. Lionel Giles)',
    year: 'Classical',
    summary: 'Foundational treatise on strategy, foresight, adaptability, and asymmetric preparation.',
    readUrl: 'https://www.gutenberg.org/cache/epub/132/pg132.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/132',
  },
  {
    id: 'curated:meditations',
    source: 'gutenberg',
    title: 'Meditations',
    authors: 'Marcus Aurelius',
    year: '180 AD',
    summary: 'Private stoic reflections on discipline, clarity, resilience, and self-mastery written by a Roman Emperor.',
    readUrl: 'https://www.gutenberg.org/cache/epub/2680/pg2680.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/2680',
  },
  {
    id: 'curated:crime-punishment',
    source: 'gutenberg',
    title: 'Crime and Punishment (Russian Classic)',
    authors: 'Fyodor Dostoevsky',
    year: '1866',
    summary: 'Psychological masterpiece set in St. Petersburg examining guilt, morality, and redemption.',
    readUrl: 'https://www.gutenberg.org/cache/epub/2554/pg2554.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/2554',
  },
  {
    id: 'curated:war-and-peace',
    source: 'gutenberg',
    title: 'War and Peace (Russian Classic)',
    authors: 'Leo Tolstoy',
    year: '1869',
    summary: 'Monumental chronicle of Russian aristocratic families across the Napoleonic Wars and search for meaning.',
    readUrl: 'https://www.gutenberg.org/cache/epub/2600/pg2600.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/2600',
  },
  {
    id: 'curated:brothers-karamazov',
    source: 'gutenberg',
    title: 'The Brothers Karamazov',
    authors: 'Fyodor Dostoevsky',
    year: '1880',
    summary: 'Philosophical novel wrestling with faith, free will, ethics, and family rivalry.',
    readUrl: 'https://www.gutenberg.org/cache/epub/28054/pg28054.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/28054',
  },
  {
    id: 'curated:anna-karenina',
    source: 'gutenberg',
    title: 'Anna Karenina',
    authors: 'Leo Tolstoy',
    year: '1878',
    summary: 'Sweeping portrait of passion, high society, agrarian life, and moral tension in Imperial Russia.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1399/pg1399.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1399',
  },
  {
    id: 'curated:alisher-navoi',
    source: 'wikipedia',
    title: 'Alisher Navoi (Uzbek Literature)',
    authors: 'Wikipedia Encyclopedia',
    year: '1441–1501',
    summary: 'Life, Khamsa poems, and foundational legacy of Chagatai/Uzbek literature and humanism.',
    readUrl: 'Ali-Shir_Navai',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Ali-Shir_Navai',
  },
  {
    id: 'curated:ulugh-beg',
    source: 'wikipedia',
    title: 'Ulugh Beg & Samarkand Observatory',
    authors: 'Wikipedia Encyclopedia',
    year: '15th c.',
    summary: 'Astronomer-ruler of Samarkand who charted 992 stars and calculated the sidereal year with remarkable accuracy.',
    readUrl: 'Ulugh_Beg',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Ulugh_Beg',
  },
  {
    id: 'curated:al-khwarizmi',
    source: 'wikipedia',
    title: 'Muhammad ibn Musa al-Khwarizmi',
    authors: 'Wikipedia Encyclopedia',
    year: '780–850',
    summary: 'Polymath from Khwarazm (Uzbekistan) whose works gave the world Algebra and Algorithms.',
    readUrl: 'Al-Khwarizmi',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Al-Khwarizmi',
  },
  {
    id: 'curated:avicenna',
    source: 'wikipedia',
    title: 'Ibn Sina (Avicenna) — Bukhara Scholar',
    authors: 'Wikipedia Encyclopedia',
    year: '980–1037',
    summary: 'Author of The Canon of Medicine and one of the greatest physicians and philosophers in history.',
    readUrl: 'Avicenna',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Avicenna',
  },
  {
    id: 'curated:samarkand-wiki',
    source: 'wikipedia',
    title: 'Samarkand — Silk Road Capital',
    authors: 'Wikipedia Encyclopedia',
    year: 'Live',
    summary: 'History, Registan Square, Ulugh Beg Observatory, and Timurid architecture in Uzbekistan.',
    readUrl: 'Samarkand',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Samarkand',
  },
  {
    id: 'curated:origin-species',
    source: 'gutenberg',
    title: 'On the Origin of Species',
    authors: 'Charles Darwin',
    year: '1859',
    summary: 'Milestone science text introducing natural selection and evolutionary biology.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1228/pg1228.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1228',
  },
  {
    id: 'curated:time-machine',
    source: 'gutenberg',
    title: 'The Time Machine (Sci-Fi)',
    authors: 'H. G. Wells',
    year: '1895',
    summary: 'Pioneering science-fiction novella journeying 800,000 years into Earth’s distant future.',
    readUrl: 'https://www.gutenberg.org/cache/epub/35/pg35.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/35',
  },
  {
    id: 'curated:war-of-worlds',
    source: 'gutenberg',
    title: 'The War of the Worlds (Sci-Fi)',
    authors: 'H. G. Wells',
    year: '1898',
    summary: 'Classic Martian invasion story that shaped modern science fiction and cinema.',
    readUrl: 'https://www.gutenberg.org/cache/epub/36/pg36.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/36',
  },
  {
    id: 'curated:frankenstein',
    source: 'gutenberg',
    title: 'Frankenstein',
    authors: 'Mary Shelley',
    year: '1818',
    summary: 'Foundational sci-fi novel on ambition, artificial life, responsibility, and empathy.',
    readUrl: 'https://www.gutenberg.org/cache/epub/84/pg84.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/84',
  },
  {
    id: 'curated:pride-prejudice',
    source: 'gutenberg',
    title: 'Pride and Prejudice',
    authors: 'Jane Austen',
    year: '1813',
    summary: 'Witty classic of character, judgment, social expectation, and self-discovery.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1342/pg1342.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1342',
  },
  {
    id: 'curated:monte-cristo',
    source: 'gutenberg',
    title: 'The Count of Monte Cristo',
    authors: 'Alexandre Dumas',
    year: '1844',
    summary: 'Grand adventure tale of betrayal, patience, transformation, and justice.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1184/pg1184.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1184',
  },
  {
    id: 'curated:the-prince',
    source: 'gutenberg',
    title: 'The Prince (Philosophy & Power)',
    authors: 'Niccolò Machiavelli',
    year: '1532',
    summary: 'Influential Renaissance treatise on statecraft, incentives, and political realism.',
    readUrl: 'https://www.gutenberg.org/cache/epub/1232/pg1232.txt',
    readableInApp: true,
    externalUrl: 'https://www.gutenberg.org/ebooks/1232',
  },
  {
    id: 'curated:turing-computing',
    source: 'wikipedia',
    title: 'Alan Turing & Computing Machinery',
    authors: 'Wikipedia Encyclopedia',
    year: '1950',
    summary: 'Overview of Turing machines, cryptography, computability, and the origins of artificial intelligence.',
    readUrl: 'Alan_Turing',
    readableInApp: true,
    externalUrl: 'https://en.wikipedia.org/wiki/Alan_Turing',
  },
  {
    id: 'curated:euclid-elements',
    source: 'wikipedia',
    title: 'Euclid’s Elements (Mathematics)',
    authors: 'Wikipedia Encyclopedia',
    year: '300 BC',
    summary: 'The foundational mathematical treatise of axioms, proofs, geometry, and number theory.',
    readUrl: "Euclid's_Elements",
    readableInApp: true,
    externalUrl: "https://en.wikipedia.org/wiki/Euclid%27s_Elements",
  },
];

export const GlobalLibraryTool: React.FC<GlobalLibraryToolProps> = ({
  onSaveCreation,
  onSendToTool,
}) => {
  const [query, setQuery] = useState('astrophysics literature');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'gutenberg' | 'openlibrary' | 'wikipedia' | 'arxiv'>('all');
  const [items, setItems] = useState<LibraryItem[]>(CURATED_CLASSICS);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [activeDoc, setActiveDoc] = useState<ReaderDocument | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [paperTheme, setPaperTheme] = useState<'sepia' | 'light' | 'dark'>('sepia');

  // Text-selection Popover (Quick Translate + Highlight)
  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [translateTargetLang, setTranslateTargetLang] = useState('Uzbek');
  const [quickTranslation, setQuickTranslation] = useState<{
    original: string;
    translated: string;
    pronunciation?: string;
  } | null>(null);
  const [translatingSnippet, setTranslatingSnippet] = useState(false);

  const [highlights, setHighlights] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(LIBRARY_HIGHLIGHTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // External URL / Paywall Inspector
  const [inspectUrl, setInspectUrl] = useState('https://en.wikipedia.org/wiki/Ulugh_Beg_Observatory');
  const [inspectReport, setInspectReport] = useState<{
    accessStatus: 'open' | 'paywalled' | 'blocked' | 'binary';
    hostname: string;
    title: string;
    content: string;
  } | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  // AI Reader Companion
  const [aiQuestion, setAiQuestion] = useState('Summarize the core arguments, vocabulary, and study takeaways.');
  const [aiReport, setAiReport] = useState<AiToolResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [bookmarks, setBookmarks] = useState<Array<{ title: string; source: string }>>(() => {
    try {
      const raw = localStorage.getItem(LIBRARY_BOOKMARKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const runSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/library/search?q=${encodeURIComponent(q)}&source=${sourceFilter}`);
      const data = (await res.json()) as { items?: LibraryItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Library search failed.');
      const found = data.items ?? [];
      setItems(found.length > 0 ? found : CURATED_CLASSICS);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Library search error.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    runSearch('classic literature science');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openBookInReader = async (item: LibraryItem) => {
    setLoadingDoc(true);
    setAiReport(null);
    setQuickTranslation(null);
    setSelectedSnippet('');
    try {
      const res = await fetch('/api/library/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: item.source,
          readUrl: item.readUrl,
          title: item.title,
          summary: item.summary,
        }),
      });
      const data = (await res.json()) as {
        title?: string;
        content?: string;
        sourceLabel?: string;
        error?: string;
      };
      setActiveDoc({
        title: data.title || item.title,
        sourceLabel: data.sourceLabel || `${item.source.toUpperCase()} · ${item.authors}`,
        url: item.externalUrl,
        content: data.content || item.summary || data.error || 'Document loaded.',
      });
    } catch {
      setActiveDoc({
        title: item.title,
        sourceLabel: `${item.source.toUpperCase()} · ${item.authors}`,
        url: item.externalUrl,
        content: item.summary,
      });
    } finally {
      setLoadingDoc(false);
    }
  };

  const inspectExternalUrl = async () => {
    if (!inspectUrl.trim() || inspectLoading) return;
    setInspectLoading(true);
    setInspectReport(null);
    try {
      const res = await fetch('/api/library/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: inspectUrl.trim() }),
      });
      const data = await res.json();
      setInspectReport(data);
    } catch {
      setInspectReport({
        accessStatus: 'blocked',
        hostname: inspectUrl,
        title: 'Proxy Error',
        content: 'Could not reach inspection proxy.',
      });
    } finally {
      setInspectLoading(false);
    }
  };

  const runAiCompanion = async () => {
    if (!activeDoc || aiLoading) return;
    setAiLoading(true);
    setAiReport(null);
    try {
      const res = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolTitle: `Library Companion (${activeDoc.title})`,
          promptGuidance: aiQuestion,
          userInput: activeDoc.content.slice(0, 5000),
        }),
      });
      const data = (await res.json()) as AiToolResponse;
      setAiReport(data);
    } catch {
      setAiReport({ error: 'AI reader request timed out. Try asking about a shorter excerpt.' });
    } finally {
      setAiLoading(false);
    }
  };

  const handleReaderSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2 && sel.length <= 500) {
      setSelectedSnippet(sel);
    }
  };

  const translateSelection = async () => {
    if (!selectedSnippet || translatingSnippet) return;
    setTranslatingSnippet(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: selectedSnippet,
          sourceLang: 'auto',
          targetLang: translateTargetLang,
          tone: 'Literary & Clear',
        }),
      });
      const data = (await res.json()) as {
        translatedText?: string;
        romanizationOrPronunciation?: string;
        error?: string;
      };
      setQuickTranslation({
        original: selectedSnippet,
        translated: data.translatedText || data.error || 'Translation unavailable.',
        pronunciation: data.romanizationOrPronunciation,
      });
    } catch {
      setQuickTranslation({
        original: selectedSnippet,
        translated: 'Could not reach translation service right now.',
      });
    } finally {
      setTranslatingSnippet(false);
    }
  };

  const saveHighlight = () => {
    if (!activeDoc || !selectedSnippet) return;
    const key = activeDoc.title;
    const existing = highlights[key] || [];
    if (existing.includes(selectedSnippet)) return;
    const next = { ...highlights, [key]: [selectedSnippet, ...existing].slice(0, 25) };
    setHighlights(next);
    try {
      localStorage.setItem(LIBRARY_HIGHLIGHTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const removeHighlight = (docTitle: string, textToRemove: string) => {
    const next = {
      ...highlights,
      [docTitle]: (highlights[docTitle] || []).filter((h) => h !== textToRemove),
    };
    setHighlights(next);
    try {
      localStorage.setItem(LIBRARY_HIGHLIGHTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleBookmark = (doc: ReaderDocument) => {
    const exists = bookmarks.some((b) => b.title === doc.title);
    const next = exists
      ? bookmarks.filter((b) => b.title !== doc.title)
      : [{ title: doc.title, source: doc.sourceLabel }, ...bookmarks].slice(0, 30);
    setBookmarks(next);
    try {
      localStorage.setItem(LIBRARY_BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const docHighlights = activeDoc ? highlights[activeDoc.title] || [] : [];

  const renderHighlightedParagraphs = (content: string) => {
    const blocks = content.split(/\n{2,}/).slice(0, 120);
    return blocks.map((para, idx) => {
      if (!docHighlights.length) {
        return (
          <p key={idx} className="mb-4 leading-relaxed">
            {para}
          </p>
        );
      }
      const matched = docHighlights.find((h) => h.length > 2 && para.includes(h));
      if (!matched) {
        return (
          <p key={idx} className="mb-4 leading-relaxed">
            {para}
          </p>
        );
      }
      const parts = para.split(matched);
      return (
        <p key={idx} className="mb-4 leading-relaxed">
          {parts.map((part, pIdx) => (
            <React.Fragment key={pIdx}>
              {part}
              {pIdx < parts.length - 1 && (
                <mark className="bg-amber-300/80 text-stone-950 px-0.5 rounded">{matched}</mark>
              )}
            </React.Fragment>
          ))}
        </p>
      );
    });
  };

  return (
    <div className="rounded-2xl bg-[#FAF5EB] border border-[#E5D7BF] text-[#2C2217] p-4 sm:p-6 space-y-5 shadow-sm">
      {/* Header & Curated Instant Classics Shelf */}
      <div className="space-y-3 border-b border-[#E5D7BF] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Kindle-Grade Open Library · Gutenberg · Open Library · Wikipedia · arXiv
            </div>
            <h2 className="text-lg font-serif font-bold text-[#1F170F]">
              Global Book, Journal & Encyclopedia Reader
            </h2>
          </div>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#D4C3A3] bg-[#FFFDF8] text-[#3B2E1E] hover:border-amber-700 cursor-pointer">
            <FileUp className="w-3.5 h-3.5 text-amber-800" />
            Upload Local TXT / MD
            <input
              type="file"
              accept=".txt,.md,.csv,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                f.text().then((txt) => {
                  setActiveDoc({ title: f.name, sourceLabel: 'Local Uploaded Book / Draft', content: txt });
                });
              }}
            />
          </label>
        </div>

        {/* Curated Instant Books Row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-amber-900/80">Instant Classics:</span>
          {CURATED_CLASSICS.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => openBookInReader(book)}
              className="px-3 py-1 text-xs font-medium rounded-lg border border-[#D9C7A6] bg-[#FFFDF9] hover:bg-amber-100/70 text-[#2C2217] cursor-pointer"
            >
              {book.title.split(':')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch();
        }}
        className="flex flex-wrap gap-2"
      >
        <div className="relative flex-1 min-w-[230px]">
          <Search className="w-3.5 h-3.5 text-amber-900/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search classic novels, science papers, or historical topics..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D6C6AA] bg-[#FFFDF9] text-[#1F170F] outline-none focus:border-amber-700"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
          className="px-3 py-2 text-xs rounded-xl border border-[#D6C6AA] bg-[#FFFDF9] text-[#1F170F]"
        >
          <option value="all">All Libraries</option>
          <option value="gutenberg">Project Gutenberg (Full Books)</option>
          <option value="wikipedia">Wikipedia Encyclopedia</option>
          <option value="arxiv">arXiv Science Papers</option>
          <option value="openlibrary">Open Library Editions</option>
        </select>
        <button
          type="submit"
          disabled={searching}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-800 text-white hover:bg-amber-900 cursor-pointer disabled:opacity-50"
        >
          {searching ? 'Searching...' : 'Search Library'}
        </button>
      </form>

      {/* External URL / Open Web Reader */}
      <div className="rounded-xl border border-[#DFD1B8] bg-[#F4ECDC] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link2 className="w-3.5 h-3.5 text-amber-800 shrink-0" />
          <span className="font-semibold">Open Web Article / URL Reader:</span>
          <input
            type="url"
            value={inspectUrl}
            onChange={(e) => setInspectUrl(e.target.value)}
            placeholder="https://en.wikipedia.org/wiki/..."
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-[#D4C3A3] bg-white text-[#1F170F]"
          />
          <button
            type="button"
            disabled={inspectLoading}
            onClick={inspectExternalUrl}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-800/40 bg-white text-amber-900 hover:bg-amber-50 cursor-pointer"
          >
            {inspectLoading ? 'Reading URL...' : 'Read URL'}
          </button>
        </div>
        {inspectReport && (
          <div
            className={`text-xs p-2.5 rounded-lg border ${
              inspectReport.accessStatus === 'open'
                ? 'border-emerald-500/50 bg-emerald-50 text-emerald-950'
                : 'border-amber-500/50 bg-amber-50 text-amber-950'
            }`}
          >
            {inspectReport.accessStatus === 'open' ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  Loaded open article: <strong>{inspectReport.title}</strong> ({inspectReport.hostname})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActiveDoc({
                      title: inspectReport.title,
                      sourceLabel: `Web Article · ${inspectReport.hostname}`,
                      url: inspectUrl,
                      content: inspectReport.content,
                    })
                  }
                  className="underline font-bold cursor-pointer text-emerald-800"
                >
                  Open in Reader →
                </button>
              </div>
            ) : (
              <div>
                <strong>{inspectReport.title}:</strong> {inspectReport.content}
              </div>
            )}
          </div>
        )}
      </div>

      {searchError && <div className="text-xs text-rose-700 font-medium">{searchError}</div>}

      <div className="grid gap-5 lg:grid-cols-[0.82fr_1.18fr] items-start">
        {/* Catalog Results */}
        <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          {items.map((item) => (
            <div
              key={`${item.source}-${item.id}`}
              className="rounded-xl border border-[#E0D2B8] bg-[#FFFDF8] p-3.5 space-y-2 hover:border-amber-700 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-amber-900/75">
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {item.source} {item.readableInApp ? '· Full Reader Ready' : ''}
                </span>
                <span>{item.year}</span>
              </div>
              <h3 className="text-sm font-serif font-bold leading-snug text-[#1F170F]">{item.title}</h3>
              <div className="text-[11px] font-medium text-[#5A4732]">{item.authors}</div>
              {item.summary && <p className="text-xs text-[#4A3B2A] line-clamp-3">{item.summary}</p>}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openBookInReader(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open in Reader
                </button>
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[#6B573F] hover:underline"
                >
                  Source ↗
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Built-in Kindle Reader + Highlighter + Select-to-Translate + AI Assistant */}
        <div className="space-y-3">
          {loadingDoc ? (
            <div className="rounded-2xl border border-[#DFD1B8] bg-[#FFFDF8] p-12 text-center text-xs text-[#5A4732]">
              Downloading full text into reader...
            </div>
          ) : activeDoc ? (
            <div
              className={`rounded-2xl border overflow-hidden shadow-sm ${
                paperTheme === 'sepia'
                  ? 'bg-[#FBF4E4] border-[#D9C7A3] text-[#2C2217]'
                  : paperTheme === 'light'
                    ? 'bg-white border-stone-200 text-stone-900'
                    : 'bg-[#111827] border-slate-700 text-slate-100'
              }`}
            >
              {/* Reader Toolbar */}
              <div className="px-4 py-2.5 border-b border-black/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-serif font-bold truncate">{activeDoc.title}</div>
                  <div className="text-[10px] opacity-75">{activeDoc.sourceLabel}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setFontSize((f) => Math.max(12, f - 1))} className="px-2 py-0.5 border border-current/25 rounded text-[11px] cursor-pointer">A-</button>
                  <button type="button" onClick={() => setFontSize((f) => Math.min(24, f + 1))} className="px-2 py-0.5 border border-current/25 rounded text-[11px] cursor-pointer">A+</button>
                  {(['sepia', 'light', 'dark'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPaperTheme(t)}
                      className={`px-2 py-0.5 border rounded text-[11px] capitalize cursor-pointer ${
                        paperTheme === t ? 'bg-amber-700 text-white border-amber-700' : 'border-current/25'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <button type="button" onClick={() => toggleBookmark(activeDoc)} className="p-1 border border-current/25 rounded cursor-pointer" aria-label="Bookmark">
                    <Bookmark className={`w-3.5 h-3.5 ${bookmarks.some((b) => b.title === activeDoc.title) ? 'fill-current text-amber-600' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Select-Text Floating Toolbar */}
              <div className="px-4 py-2 bg-amber-900/5 border-b border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="opacity-80">
                  {selectedSnippet
                    ? `Selected: "${selectedSnippet.slice(0, 48)}${selectedSnippet.length > 48 ? '...' : ''}"`
                    : 'Tip: Drag cursor across any word or sentence below to highlight or translate it.'}
                </span>
                {selectedSnippet && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={saveHighlight}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-300 text-stone-950 font-semibold cursor-pointer"
                    >
                      <Highlighter className="w-3 h-3" />
                      Highlight Quote
                    </button>
                    <select
                      value={translateTargetLang}
                      onChange={(e) => setTranslateTargetLang(e.target.value)}
                      className="px-2 py-1 rounded border border-amber-800/30 bg-white text-stone-900"
                    >
                      {['Uzbek', 'Russian', 'English', 'Spanish', 'German', 'French', 'Turkish', 'Arabic'].map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={translatingSnippet}
                      onClick={translateSelection}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold cursor-pointer"
                    >
                      <Languages className="w-3 h-3" />
                      {translatingSnippet ? '...' : 'Translate Word/Phrase'}
                    </button>
                  </div>
                )}
              </div>

              {quickTranslation && (
                <div className="mx-4 mt-3 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong>{translateTargetLang}:</strong> {quickTranslation.translated}
                    {quickTranslation.pronunciation && (
                      <span className="ml-2 opacity-75">[{quickTranslation.pronunciation}]</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickTranslation(null)}
                    className="text-[11px] underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}

              {/* Reader Text Canvas */}
              <div
                onMouseUp={handleReaderSelection}
                className="p-5 sm:p-6 max-h-[360px] overflow-y-auto font-serif"
                style={{ fontSize }}
              >
                {renderHighlightedParagraphs(activeDoc.content)}
              </div>

              {/* Saved Highlights Drawer */}
              {docHighlights.length > 0 && (
                <div className="px-4 py-2.5 border-t border-black/10 bg-amber-500/10 space-y-1.5 text-xs">
                  <div className="font-bold text-[11px] uppercase tracking-wider opacity-80">
                    Saved Highlights ({docHighlights.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {docHighlights.map((h, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-200/70 text-stone-900 text-[11px]"
                      >
                        “{h.slice(0, 65)}{h.length > 65 ? '...' : ''}”
                        <button
                          type="button"
                          onClick={() => removeHighlight(activeDoc.title, h)}
                          aria-label="Remove highlight"
                          className="opacity-65 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Reading Assistant */}
              <div className="p-4 border-t border-[#DFD1B8] bg-[#F4ECDC] text-[#2C2217] space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-1.5 text-xs rounded-lg border border-[#D4C3A3] bg-white text-[#1F170F]"
                  />
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={runAiCompanion}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-800 text-white hover:bg-amber-900 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiLoading ? 'Analyzing...' : 'AI Reading Companion'}
                  </button>
                  {onSendToTool && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendToTool('document-studio', {
                          title: activeDoc.title,
                          text: activeDoc.content.slice(0, 3500),
                          sourceToolId: 'global-library',
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-amber-800/40 bg-white text-amber-900 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      Send to Word Studio
                    </button>
                  )}
                  {onSaveCreation && (
                    <button
                      type="button"
                      onClick={() =>
                        onSaveCreation(
                          `Book Excerpt: ${activeDoc.title}`,
                          aiReport?.summary || activeDoc.content.slice(0, 300)
                        )
                      }
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D4C3A3] bg-white cursor-pointer"
                    >
                      Save Excerpt
                    </button>
                  )}
                </div>

                {aiReport && (
                  <div className="rounded-xl border border-amber-800/25 bg-white p-3.5 space-y-2 text-xs text-stone-900">
                    {aiReport.error ? (
                      <div className="text-rose-700">{aiReport.error}</div>
                    ) : (
                      <>
                        {aiReport.headline && <div className="font-bold text-sm">{aiReport.headline}</div>}
                        {aiReport.summary && <p className="leading-relaxed text-stone-700">{aiReport.summary}</p>}
                        {aiReport.sections?.map((sec, idx) => (
                          <div key={idx} className="space-y-1 pt-1">
                            <div className="font-bold text-amber-900">{sec.title}</div>
                            <ul className="list-disc list-inside space-y-0.5 text-stone-700">
                              {sec.items.map((it, i) => (
                                <li key={i}>{it}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                        {aiReport.actionTip && (
                          <div className="text-[11px] font-medium text-indigo-800 bg-indigo-50 rounded-lg px-2.5 py-1.5">
                            Study Tip: {aiReport.actionTip}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#DFD1B8] bg-[#FFFDF8] p-12 text-center text-xs text-[#5A4732]">
              Pick any book above or click <strong>Open in Reader</strong> to read full chapters, highlight quotes, translate any selected word, or ask the AI Companion.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
