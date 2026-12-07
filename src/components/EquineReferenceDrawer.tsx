import { FormEvent, useState } from 'react';
import { ExternalLink, Loader2, Search, X } from 'lucide-react';
import {
  EquineReferenceResponse,
  ReferenceFocusId,
} from '../types/studio';

interface EquineReferenceDrawerProps {
  open: boolean;
  onClose: () => void;
}

const FOCUS_TABS: Array<{ id: ReferenceFocusId; label: string }> = [
  { id: 'breed-standards', label: 'Breed Standards' },
  { id: 'coat-genetics', label: 'Coat Genetics' },
  { id: 'biomechanics', label: 'Biomechanics' },
];

const QUICK_PROMPTS: Record<ReferenceFocusId, string[]> = {
  'breed-standards': [
    'Thoroughbred vs. Warmblood shoulder angle and wither height',
    'Arabian dished facial profile and croup conformation',
    'Quarter Horse hindquarter muscling and cannon proportions',
  ],
  'coat-genetics': [
    'Bay, chestnut, and black Extension and Agouti genetics',
    'Dun dilution primitive markings and dorsal stripe rules',
    'Cream gene buckskin, palomino, and cremello coat shades',
  ],
  biomechanics: [
    'Equine shoulder scapular slide and elbow placement',
    'Hoof-pastern axis angles for forelimbs vs. hindlimbs',
    'Four-beat walk vs. three-beat canter footfall sequence',
  ],
};

export function EquineReferenceDrawer({
  open,
  onClose,
}: EquineReferenceDrawerProps) {
  const [focus, setFocus] = useState<ReferenceFocusId>('breed-standards');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EquineReferenceResponse | null>(null);

  if (!open) return null;

  const runSearch = async (searchText: string, searchFocus: ReferenceFocusId) => {
    const trimmed = searchText.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/equine-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, focus: searchFocus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not retrieve equine reference data.');
      }
      setResult(data as EquineReferenceResponse);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error while looking up equine reference.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query, focus);
  };

  return (
    <aside
      aria-label="Equine Reference Lookup"
      className="fixed top-4 right-4 bottom-4 z-30 flex w-[min(420px,calc(100vw-2rem))] flex-col rounded-xl border border-[#F4EFE8]/15 bg-[#1A1816]/96 text-[#F4EFE8] shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#F4EFE8]/10 px-5 py-4">
        <div>
          <h2 className="font-display text-2xl font-semibold leading-tight text-[#F4EFE8]">
            Equine Reference
          </h2>
          <p className="mt-1 text-xs text-[#ABA296]">
            Live web-grounded breed conformation, genetics, and biomechanics
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Equine Reference"
          className="rounded-lg p-1.5 text-[#ABA296] transition-colors hover:bg-[#2A2622] hover:text-[#F4EFE8]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Focus Segmented Tabs */}
      <div className="border-b border-[#F4EFE8]/10 px-5 py-3">
        <div className="flex items-center gap-1 rounded-lg bg-[#262320] p-0.5">
          {FOCUS_TABS.map((tab) => {
            const active = focus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFocus(tab.id)}
                className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#C58B52] text-[#1A1816]'
                    : 'text-[#C2B8AB] hover:text-[#F4EFE8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about proportions, coat genes, gaits..."
              className="w-full rounded-lg border border-[#F4EFE8]/14 bg-[#24211E] py-2 pr-3 pl-3 text-xs text-[#F4EFE8] placeholder-[#8C8379] outline-none focus:border-[#C58B52]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#C58B52] px-3.5 py-2 text-xs font-semibold text-[#1A1816] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            <span>Look up</span>
          </button>
        </form>
      </div>

      {/* Scrollable Results & Quick Prompts */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {/* Curated Quick Prompts */}
        <div>
          <p className="text-[11px] font-medium text-[#9B9287]">
            Suggested studies
          </p>
          <div className="mt-2 flex flex-col gap-1.5">
            {QUICK_PROMPTS[focus].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => {
                  setQuery(prompt);
                  runSearch(prompt, focus);
                }}
                className="rounded-lg border border-[#F4EFE8]/10 bg-[#23201D] px-3 py-2 text-left text-xs text-[#D8D0C6] transition-colors hover:border-[#C58B52]/55 hover:text-[#F4EFE8] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-6 flex items-center gap-2.5 rounded-lg border border-[#F4EFE8]/10 bg-[#23201D] px-4 py-3 text-xs text-[#D6CEC2]">
            <Loader2 className="h-4 w-4 animate-spin text-[#C58B52]" />
            <span>Searching equine conformation and veterinary sources...</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="mt-5 rounded-lg border border-[#D46A4E]/40 bg-[#2E1E1A] px-4 py-3 text-xs text-[#F2C7BC]">
            <p className="font-medium">Lookup failed</p>
            <p className="mt-1 text-[#DFB3A7]">{error}</p>
          </div>
        )}

        {/* Grounded Answer & Citations */}
        {result && !loading && (
          <div className="mt-6 border-t border-[#F4EFE8]/10 pt-5">
            <p className="text-xs font-medium text-[#C58B52]">
              {result.query}
            </p>
            <div className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-[#E5DDD2]">
              {result.answer
                .split(/\n+/)
                .filter((line) => line.trim().length > 0)
                .map((line, i) => {
                  const cleaned = line.replace(/^[-*•]\s*/, '').replace(/\*\*/g, '');
                  const isBullet = /^[-*•]\s*/.test(line.trim());
                  return (
                    <p
                      key={i}
                      className={isBullet ? 'pl-3 text-[#D8D0C6]' : ''}
                    >
                      {isBullet ? `· ${cleaned}` : cleaned}
                    </p>
                  );
                })}
            </div>

            {result.sources.length > 0 && (
              <div className="mt-5 border-t border-[#F4EFE8]/10 pt-4">
                <p className="text-[11px] font-medium text-[#9B9287]">
                  Grounded web sources
                </p>
                <ul className="mt-2 space-y-1.5">
                  {result.sources.map((src) => (
                    <li key={src.uri}>
                      <a
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-md border border-[#F4EFE8]/10 bg-[#23201D] px-2.5 py-1.5 text-xs text-[#D6CEC2] transition-colors hover:border-[#C58B52]/50 hover:text-[#F4EFE8]"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[#C58B52]" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
