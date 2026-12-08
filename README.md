# PokeCardPal

A searchable Pokédex for all 898 Pokémon from Generations I–VIII. Browse sprites and artwork, compare base stats, explore game-specific encounters, and view trading card prices.

## Features

- Search by Pokémon name, Pokédex number, or species.
- Filter by generation and type; sort by number, name, or base-stat total.
- View sprites, artwork, descriptions, stats, and encounter locations.
- Compare standard and shiny artwork; see type-colored detail backgrounds with type emblems.
- See original schematic location illustrations (not official game maps).
- Browse a five-card carousel and up to 50 cards ranked by TCGplayer market price.
- Switch between light and dark themes; layouts adapt to smaller screens.

## Requirements

- Node.js 22.12 or newer
- npm

## Getting started

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Project checks and production build

```sh
npm run check
npm run build
npm run preview
```

`npm run check` runs ESLint and TypeScript before building. The production site is written to `dist/`; deploy that directory to a static host.

## Data and external services

Pokémon records for National Pokédex #001–#898 are bundled as a separate JSON asset and loaded once when the app starts. Search, filters, stats, descriptions, and Gen I–VIII encounter data are available after that load without an API connection. Pokémon data, sprites, and artwork are sourced from PokeAPI. Card listings and TCGplayer market prices are requested from TCGdex at runtime, so those features require an internet connection and prices may change.

Card images are requested from TCGplayer when available, with TCGdex image fallbacks. Type emblems use Lucide icons under the [ISC license](https://github.com/lucide-icons/lucide/blob/main/LICENSE). Pokémon imagery, names, and related marks belong to their respective owners; this project is an unofficial fan application and is not affiliated with or endorsed by them.

## Project structure

```text
.
├── .github/workflows/ci.yml
├── index.html
├── public/pokeball.svg
├── src/
│   ├── data/
│   │   ├── card-market.ts
│   │   ├── loader.ts
│   │   └── pokemon-data.json
│   ├── types/index.ts
│   ├── App.css
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── vite.config.ts
```

## GitHub Actions and Pages

Pull requests and pushes run `npm ci` followed by `npm run check` on Node.js 22. Pushes to `main` also build and deploy the app to GitHub Pages using [deploy-pages.yml](./.github/workflows/deploy-pages.yml).

For a public repository on GitHub Free, enable **Settings → Pages → Build and deployment → Source: GitHub Actions**. Vite automatically uses the repository path for project sites and the root path for `*.github.io` user sites. After the first successful deployment, GitHub shows the published URL in the Pages environment and Actions run.

## License

No license is currently included. Unless a license is added, this repository does not grant permission to reuse or redistribute its original code. Pokémon-related names and imagery remain the property of their respective owners.
