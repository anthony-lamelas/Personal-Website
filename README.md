# Anthony Lamelas

My personal website showcasing my projects and experience as a software engineer.

Link: https://anthonylamelas.com
## Getting Started

```bash
npm install
npm run dev
```

## Testing

To ensure the application's components render correctly and catch any type or syntax errors, you can run the test suite locally.

```bash
# Run unit and component tests (Vitest)
npm run test

# Run static type checking (TypeScript)
npm run typecheck

# Run code linting (ESLint)
npm run lint
```

## Backend

The visitor count and the painted wall in the city use a small Cloudflare Worker with a D1 database, in [`backend`](backend). It fits the free plan. The site works without it and leaves those things out.

To run it next to the site:

```bash
npm --prefix backend install
npm --prefix backend run dev
```

To put it online the first time, with a Cloudflare account:

```bash
cd backend
npx wrangler login
npx wrangler d1 create city   # Put the id it prints in wrangler.toml
npm run deploy                # Put the address it prints in LIVE, in src/lib/backend.ts
```

After that, `npm run deploy` is enough.

- A visitor is counted once they tap, scroll or press a key. Loading a page isn't enough, as that's all most robots do.
- To keep a browser out of the count, open the site in it once with `?uncounted` on the end, before anything else.
- To take a mark off the wall, count spots from 0 at the top left, along each row of 10: `npx wrangler d1 execute city --remote --command "DELETE FROM marks WHERE spot = 12"`.

## Films

The ratings in the cinema are a list in `src/data/letterboxd.ts`, copied from Letterboxd. Add new ones there.
