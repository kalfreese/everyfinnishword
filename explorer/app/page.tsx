"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";

type Filters = {
  min: string;
  max: string;
  starts: string;
  ends: string;
  contains: string;
  include: string;
  exclude: string;
  pattern: string;
  noDiacritics: boolean;
  starredOnly: boolean;
};

const EMPTY: Filters = {
  min: "",
  max: "",
  starts: "",
  ends: "",
  contains: "",
  include: "",
  exclude: "",
  pattern: "",
  noDiacritics: false,
  starredOnly: false,
};

const SHOW_CAP = 300;
const STORAGE_KEY = "efw-starred";
const CHIP_LENGTHS = [3, 4, 5, 6, 7, 8];

function patternToRegex(pattern: string): RegExp | null {
  const p = pattern.trim().toLowerCase();
  if (!p) return null;
  const escaped = p
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/_/g, ".");
  try {
    return new RegExp(`^${escaped}$`);
  } catch {
    return null;
  }
}

function sample(arr: string[], n: number, seed: number): string[] {
  if (arr.length <= n) return arr;
  let s = seed * 2654435761 + 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  const picked = new Set<number>();
  const out: string[] = [];
  while (out.length < n) {
    const i = Math.floor(rand() * arr.length);
    if (!picked.has(i)) {
      picked.add(i);
      out.push(arr[i]);
    }
  }
  return out.sort();
}

const inputCls =
  "h-9 w-full rounded-md border border-ink/15 bg-white/70 px-2.5 font-mono text-sm outline-none placeholder:text-ink/30 focus:border-signal";
const labelCls = "mb-1 block text-[11px] text-ink/50";
const btnCls =
  "h-9 rounded-md border border-ink/15 bg-white/70 px-3 text-sm hover:border-ink/40";

export default function Home() {
  const [words, setWords] = useState<string[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [f, setF] = useState<Filters>(EMPTY);
  const [starred, setStarred] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);
  const [shuffleKey, setShuffleKey] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);

  const deferred = useDeferredValue(f);

  useEffect(() => {
    fetch("/words.txt")
      .then((r) => r.text())
      .then((t) => setWords(t.split("\n").map((w) => w.trim()).filter(Boolean)))
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setStarred(new Set(JSON.parse(raw) as string[]));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...starred]));
    } catch {}
  }, [starred, hydrated]);

  const matches = useMemo(() => {
    const q = deferred;
    const source = q.starredOnly ? [...starred].sort() : words;
    const min = q.min ? parseInt(q.min, 10) || 0 : 0;
    const max = q.max ? parseInt(q.max, 10) || Infinity : Infinity;
    const starts = q.starts.trim().toLowerCase();
    const ends = q.ends.trim().toLowerCase();
    const contains = q.contains.trim().toLowerCase();
    const include = q.include.toLowerCase().replace(/[^a-zäöå]/g, "");
    const exclude = q.exclude.toLowerCase().replace(/[^a-zäöå]/g, "");
    const re = patternToRegex(q.pattern);

    return source.filter((w) => {
      if (w.length < min || w.length > max) return false;
      if (q.noDiacritics && /[äöå]/.test(w)) return false;
      if (starts && !w.startsWith(starts)) return false;
      if (ends && !w.endsWith(ends)) return false;
      if (contains && !w.includes(contains)) return false;
      if (include) {
        for (const c of include) if (!w.includes(c)) return false;
      }
      if (exclude) {
        for (const c of exclude) if (w.includes(c)) return false;
      }
      if (re && !re.test(w)) return false;
      return true;
    });
  }, [words, deferred, starred]);

  const shown = useMemo(
    () =>
      shuffleKey > 0 ? sample(matches, SHOW_CAP, shuffleKey) : matches.slice(0, SHOW_CAP),
    [matches, shuffleKey],
  );

  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  const toggleStar = (w: string) =>
    setStarred((prev) => {
      const next = new Set(prev);
      if (next.has(w)) next.delete(w);
      else next.add(w);
      return next;
    });

  const copy = (id: string, list: string[]) => {
    navigator.clipboard.writeText(list.join("\n")).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 1200);
    });
  };

  const chipActive = (n: number) => f.min === String(n) && f.max === String(n);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            every finnish word
          </h1>
          <p className="text-sm text-ink/50">
            {loadError
              ? "failed to load word list, refresh to retry"
              : words.length
                ? `${words.length.toLocaleString("en-US")} words · KOTUS nykysuomen sanalista`
                : "loading word list…"}
          </p>
        </div>
        <a
          href="https://github.com/hugovk/everyfinnishword"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-ink/50 underline underline-offset-2 hover:text-ink"
        >
          source
        </a>
      </header>

      <section className="mb-6 rounded-lg border border-ink/15 bg-white/40 p-4">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="w-20">
            <label className={labelCls} htmlFor="min">
              min length
            </label>
            <input
              id="min"
              className={inputCls}
              inputMode="numeric"
              value={f.min}
              onChange={(e) => set({ min: e.target.value.replace(/\D/g, "") })}
            />
          </div>
          <div className="w-20">
            <label className={labelCls} htmlFor="max">
              max length
            </label>
            <input
              id="max"
              className={inputCls}
              inputMode="numeric"
              value={f.max}
              onChange={(e) => set({ max: e.target.value.replace(/\D/g, "") })}
            />
          </div>
          <div className="flex gap-1.5 pb-0.5">
            {CHIP_LENGTHS.map((n) => (
              <button
                key={n}
                onClick={() =>
                  chipActive(n)
                    ? set({ min: "", max: "" })
                    : set({ min: String(n), max: String(n) })
                }
                className={`h-8 w-8 rounded-md border text-sm ${
                  chipActive(n)
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-white/70 hover:border-ink/40"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div>
            <label className={labelCls} htmlFor="starts">
              starts with
            </label>
            <input
              id="starts"
              className={inputCls}
              value={f.starts}
              onChange={(e) => set({ starts: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="contains">
              contains
            </label>
            <input
              id="contains"
              className={inputCls}
              value={f.contains}
              onChange={(e) => set({ contains: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ends">
              ends with
            </label>
            <input
              id="ends"
              className={inputCls}
              value={f.ends}
              onChange={(e) => set({ ends: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="pattern">
              pattern, _ = one letter, * = any run
            </label>
            <input
              id="pattern"
              className={inputCls}
              placeholder="k___o"
              value={f.pattern}
              onChange={(e) => set({ pattern: e.target.value })}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <label className={labelCls} htmlFor="include">
              must include letters
            </label>
            <input
              id="include"
              className={inputCls}
              placeholder="ko"
              value={f.include}
              onChange={(e) => set({ include: e.target.value })}
            />
          </div>
          <div className="w-44">
            <label className={labelCls} htmlFor="exclude">
              must exclude letters
            </label>
            <input
              id="exclude"
              className={inputCls}
              value={f.exclude}
              onChange={(e) => set({ exclude: e.target.value })}
            />
          </div>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-signal"
              checked={f.noDiacritics}
              onChange={(e) => set({ noDiacritics: e.target.checked })}
            />
            no ä ö å
          </label>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-signal"
              checked={f.starredOnly}
              onChange={(e) => set({ starredOnly: e.target.checked })}
            />
            starred only ({starred.size})
          </label>
          <button className={btnCls} onClick={() => setF(EMPTY)}>
            clear
          </button>
        </div>
      </section>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-ink/60">
        <span>
          {matches.length.toLocaleString("en-US")} matches
          {matches.length > SHOW_CAP &&
            ` · showing ${shuffleKey > 0 ? "random" : "first"} ${SHOW_CAP}`}
        </span>
        {matches.length > SHOW_CAP && (
          <button className={btnCls} onClick={() => setShuffleKey((k) => k + 1)}>
            shuffle
          </button>
        )}
        {shown.length > 0 && (
          <button className={btnCls} onClick={() => copy("shown", shown)}>
            {copied === "shown" ? "copied" : "copy shown"}
          </button>
        )}
        {starred.size > 0 && (
          <button
            className={btnCls}
            onClick={() => copy("starred", [...starred].sort())}
          >
            {copied === "starred" ? "copied" : `copy starred (${starred.size})`}
          </button>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((w) => {
          const isStarred = starred.has(w);
          return (
            <li
              key={w}
              className="group flex items-center justify-between border-b border-ink/10 py-1.5"
            >
              <button
                onClick={() => toggleStar(w)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                title="star"
              >
                <span
                  className={`text-sm ${isStarred ? "text-signal" : "text-ink/20 group-hover:text-ink/50"}`}
                >
                  {isStarred ? "★" : "☆"}
                </span>
                <span className="truncate font-mono text-[15px]">{w}</span>
                <span className="text-[11px] text-ink/30">{w.length}</span>
              </button>
              <span className="flex shrink-0 gap-2 text-[11px] opacity-0 group-hover:opacity-100">
                <a
                  href={`https://en.wiktionary.org/wiki/${encodeURIComponent(w)}#Finnish`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink/50 underline underline-offset-2 hover:text-ink"
                >
                  def
                </a>
                <a
                  href={`https://instantdomainsearch.com/?q=${encodeURIComponent(w)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink/50 underline underline-offset-2 hover:text-ink"
                >
                  domain
                </a>
              </span>
            </li>
          );
        })}
      </ul>

      {words.length > 0 && matches.length === 0 && (
        <p className="py-10 text-center text-sm text-ink/40">no matches</p>
      )}

      <footer className="mt-12 border-t border-ink/10 pt-4 text-[12px] text-ink/40">
        Word list: Kotimaisten kielten keskus (KOTUS){" "}
        <a
          href="https://kaino.kotus.fi/sanat/nykysuomi/"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          nykysuomen sanalista
        </a>
        , licensed LGPL / EUPL 1.1 / CC BY 3.0, via{" "}
        <a
          href="https://github.com/hugovk/everyfinnishword"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          hugovk/everyfinnishword
        </a>
        . Click a word to star it. Starred words persist in this browser.
      </footer>
    </main>
  );
}
