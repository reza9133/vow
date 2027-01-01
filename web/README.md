# Vow

React + Vite + three.js frontend for the Vow contract `0xEcad69c16e010801732377278c4A2fe6b4885D53` on GenLayer Studionet.

Node 22 or 24. `.node-version` is set to 24.

## Local
`npm install && npm run dev`

## Cloudflare Pages
- From Git: Workers & Pages > Create > Pages > connect the repository. Framework preset Vite, build command `npm run build`, output directory `dist`. If this folder is inside the repository, set it as the root directory.
- Direct upload: create a Pages project with "Upload assets" and drop `vow-dist.zip`.

Routes use the URL hash, so no redirect rules are needed. The demo video was recorded with sample data and a simulated wallet.

Studionet requires a fee deposit on every write; `src/lib.js` estimates it.

After redeploying the contract, change `ADDR` in `src/lib.js` (the docs page reads it from there). `node fee.test.mjs` checks this offline with a fake RPC.
