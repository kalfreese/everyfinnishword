# everyfinnishword (fork)

Fork of [hugovk/everyfinnishword](https://github.com/hugovk/everyfinnishword): the KOTUS
nykysuomen sanalista (93,086 Finnish words) as plaintext (`kaikkisanat.txt`).
Licensed LGPL / EUPL 1.1 / CC BY 3.0, see `LICENSE.txt`.

## What Kal added

`explorer/` is a word explorer app for name hunting: filter by length, starts/ends/contains,
must-include and must-exclude letters, `_`/`*` wildcard patterns, no-diacritics toggle.
Star words (persists in localStorage), copy lists, per-word Wiktionary and domain-check links.

## Stack

Next.js 16 + React 19 + TypeScript + Tailwind v4. No backend, no env vars.
Word list is served from `explorer/public/words.txt` (a copy of `kaikkisanat.txt`)
and filtered client-side.

## Commands

```bash
cd explorer
npm install
npm run dev     # http://localhost:3000
npm run build
```
