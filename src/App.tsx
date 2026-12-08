import React, { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import type { Pokemon, PokemonGeneration, PokemonLocation, PokemonType } from './types';
import { loader } from './data/loader';
import { getTopPokemonCards, type PokemonCardListing } from './data/card-market';

type CardMarketState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; cards: PokemonCardListing[] };

const TYPE_COLORS: Record<string, string> = {
  Normal: '#9a9b88',
  Fire: '#e5794e',
  Water: '#5897c8',
  Electric: '#c19b2b',
  Grass: '#5d9c67',
  Ice: '#64a9a9',
  Fighting: '#ba5d57',
  Poison: '#9167b1',
  Ground: '#b28a47',
  Flying: '#8170b1',
  Psychic: '#c56589',
  Bug: '#889b43',
  Rock: '#9c8350',
  Ghost: '#71648f',
  Dragon: '#6753b3',
  Steel: '#718898',
  Dark: '#665c58'
};

const STAT_COLORS: Record<string, string> = {
  hp: '#70aa77',
  attack: '#d97467',
  defense: '#6f91b8',
  special: '#a27eb1',
  speed: '#d2a34c'
};

const GENERATION_LABELS: Record<PokemonGeneration, string> = {
  1: 'Generation I',
  2: 'Generation II',
  3: 'Generation III'
};

const LOCATION_KEYS: Record<PokemonGeneration, keyof Pokemon['locations']> = {
  1: 'generationI',
  2: 'generationII',
  3: 'generationIII'
};

const USD_PRICE_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
});

function getMostCommonSpriteColor(image: HTMLImageElement): string | null {
  const sampleSize = 64;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const context = canvas.getContext('2d');
  if (!context) return null;

  let pixels: Uint8ClampedArray;
  try {
    context.drawImage(image, 0, 0, sampleSize, sampleSize);
    pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') return null;
    throw error;
  }

  const colorCounts = new Map<string, { red: number; green: number; blue: number; count: number }>();
  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3];
    if (alpha < 160) continue;

    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const highest = Math.max(red, green, blue);
    const lowest = Math.min(red, green, blue);
    if (highest < 50 || highest - lowest < 24 || lowest > 244) continue;

    const bucket = [red, green, blue].map(value => Math.min(255, Math.round(value / 32) * 32));
    const key = bucket.join(',');
    const current = colorCounts.get(key);
    if (current) {
      current.count += alpha;
    } else {
      colorCounts.set(key, { red: bucket[0], green: bucket[1], blue: bucket[2], count: alpha });
    }
  }

  const dominant = Array.from(colorCounts.values()).sort((a, b) => b.count - a.count)[0];
  return dominant ? `rgb(${dominant.red}, ${dominant.green}, ${dominant.blue})` : null;
}

function TypePill({ type }: { type: PokemonType }) {
  return (
    <span className="type-pill" style={{ backgroundColor: TYPE_COLORS[type] ?? '#829087' }}>
      {type}
    </span>
  );
}

function getCardImageSources(card: PokemonCardListing): string[] {
  const sources = [
    card.productId ? `https://tcgplayer-cdn.tcgplayer.com/product/${card.productId}_400w.jpg` : null,
    card.productId ? `https://tcgplayer-cdn.tcgplayer.com/product/${card.productId}_200w.jpg` : null,
    card.imageUrl,
    card.imageUrl?.replace(/\/high\.png$/, '/low.png') ?? null
  ];

  return Array.from(new Set(sources.filter((source): source is string => Boolean(source))));
}

function CardArtworkPreview({ card, pokemon }: { card: PokemonCardListing; pokemon: Pokemon }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const imageSources = getCardImageSources(card);
  const imageSource = imageSources[sourceIndex];
  const accent = TYPE_COLORS[pokemon.types[0]] ?? '#8cae81';

  return (
    <div
      className="card-preview-artwork"
      style={{
        background: `radial-gradient(circle at 50% 44%, color-mix(in srgb, ${accent} 34%, white), color-mix(in srgb, ${accent} 58%, #e8eee4) 52%, #f5f4ed)`
      }}
    >
      {imageSource ? (
        <img
          className="card-preview-real-image"
          src={imageSource}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setSourceIndex(index => index + 1)}
        />
      ) : (
        <>
          <span className="card-preview-orbit" aria-hidden="true" />
          <span className="card-preview-spark card-preview-spark-one" aria-hidden="true">✦</span>
          <span className="card-preview-spark card-preview-spark-two" aria-hidden="true">✧</span>
          <span className="card-preview-number" aria-hidden="true">{pokemon.dexNumber}</span>
        </>
      )}
    </div>
  );
}

function PixelSprite({ pokemon }: { pokemon: Pokemon }) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return <span className="sprite-fallback" role="img" aria-label={`${pokemon.name} sprite unavailable`}>No sprite</span>;
  }

  return (
    <img
      className="pixel-sprite"
      src={pokemon.pixelSpriteUrl}
      alt={pokemon.name}
      loading="lazy"
      decoding="async"
      onError={() => setUnavailable(true)}
    />
  );
}

function PokemonArtwork({ pokemon }: { pokemon: Pokemon }) {
  const [usePixelSprite, setUsePixelSprite] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return <span className="sprite-fallback" role="img" aria-label={`${pokemon.name} artwork unavailable`}>Artwork unavailable</span>;
  }

  return (
    <img
      className="detail-artwork"
      src={usePixelSprite ? pokemon.pixelSpriteUrl : pokemon.spriteUrl}
      alt={`${pokemon.name} high-resolution artwork`}
      loading="eager"
      decoding="async"
      onError={() => {
        if (usePixelSprite) {
          setUnavailable(true);
        } else {
          setUsePixelSprite(true);
        }
      }}
    />
  );
}

function StatRow({ name, value }: { name: string; value: number }) {
  const percentage = Math.min((value / 255) * 100, 100);
  return (
    <div className="stat-row">
      <span className="stat-label">{name}</span>
      <div className="stat-track" aria-hidden="true">
        <div className="stat-fill" style={{ width: `${percentage}%`, background: STAT_COLORS[name.toLowerCase()] ?? '#6b9b74' }} />
      </div>
      <span className="stat-value">{value}</span>
    </div>
  );
}

function MapSketch({ location, generation }: { location: PokemonLocation; generation: PokemonGeneration }) {
  const seed = Array.from(location.name).reduce((total, character) => total + character.charCodeAt(0), generation * 37);
  const bend = 85 + (seed % 70);
  const secondBend = 175 + (seed % 55);
  const markerX = 290 + (seed % 60);
  const markerY = 112 + (seed % 48);
  const isCoastal = /sea|island|shore|beach|port/i.test(location.name);
  const riverPath = `M 485 -15 C ${430 + bend} 48, ${350 + bend} 72, ${420 + bend} 142 S 560 220, 520 315`;

  return (
    <div className="location-map-card">
      <svg
        className="location-map-svg"
        viewBox="0 0 640 300"
        role="img"
        aria-label={`Original schematic map for ${location.name}`}
      >
        <rect width="640" height="300" fill="#e7f0dc" />
        <path d="M0 226 C108 190 135 240 235 215 S390 211 468 253 S582 223 640 238 V300 H0Z" fill="#d2e4c4" />
        <path d="M0 47 C96 78 130 24 226 51 S374 87 450 49 S560 29 640 62 V0 H0Z" fill="#eff4e7" />
        <path d={riverPath} fill="none" stroke={isCoastal ? '#b5dce2' : '#c8e1de'} strokeWidth="42" strokeLinecap="round" />
        <path
          d={`M 26 244 C 114 199, 144 ${bend}, 234 154 S 374 ${secondBend}, 438 94 S 560 76, 614 37`}
          fill="none"
          stroke="#fffdf3"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <path
          d={`M 26 244 C 114 199, 144 ${bend}, 234 154 S 374 ${secondBend}, 438 94 S 560 76, 614 37`}
          fill="none"
          stroke="#d4b86e"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="9 7"
        />
        <path d={`M 94 27 C 150 88, 231 102, ${markerX} ${markerY} S 439 196, 553 256`} fill="none" stroke="#fdfcf4" strokeWidth="13" strokeLinecap="round" />
        <path d={`M 94 27 C 150 88, 231 102, ${markerX} ${markerY} S 439 196, 553 256`} fill="none" stroke="#b8c6a9" strokeWidth="2" strokeLinecap="round" strokeDasharray="7 7" />
        <g fill="#829f7c" opacity="0.82">
          <circle cx="92" cy="145" r="13" /><circle cx="116" cy="157" r="9" />
          <circle cx="530" cy="130" r="15" /><circle cx="554" cy="144" r="10" />
          <circle cx="203" cy="260" r="12" /><circle cx="224" cy="268" r="8" />
        </g>
        <g fill="#d6b982" stroke="#fffdf3" strokeWidth="3">
          <rect x="77" y="76" width="25" height="19" rx="4" />
          <rect x="107" y="69" width="25" height="19" rx="4" />
          <rect x="520" y="188" width="26" height="20" rx="4" />
          <rect x="551" y="181" width="26" height="20" rx="4" />
        </g>
        <circle cx={markerX} cy={markerY} r="18" fill="#fff" opacity="0.75" />
        <circle cx={markerX} cy={markerY} r="11" fill="#d9544d" stroke="#fff" strokeWidth="4" />
        <text x="24" y="30" fill="#71866e" fontSize="13" fontWeight="700">N</text>
        <path d="M28 37 L22 52 L34 52Z" fill="#71866e" />
        <text x="470" y="280" fill="#91a08e" fontSize="11" fontWeight="600">{`GEN ${generation}`}</text>
      </svg>
      <div className="map-caption">
        <span>{location.name}</span>
        <span>{GENERATION_LABELS[generation]}</span>
      </div>
    </div>
  );
}

export default function Pokedex() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(() => loader.getPokemon(1) ?? null);
  const [sortBy, setSortBy] = useState<'id' | 'name' | 'total'>('id');
  const [typeFilter, setTypeFilter] = useState<PokemonType[]>([]);
  const [generationFilter, setGenerationFilter] = useState<'all' | PokemonGeneration>('all');
  const [locationGeneration, setLocationGeneration] = useState<PokemonGeneration>(1);
  const [selectedLocationName, setSelectedLocationName] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [spriteColor, setSpriteColor] = useState('#8cae81');
  const [cardMarketState, setCardMarketState] = useState<CardMarketState>({ status: 'loading' });
  const [cardRetry, setCardRetry] = useState(0);

  const allPokemon = useMemo(() => loader.getAllPokemon(), []);
  const pokemonListRef = useRef<HTMLDivElement>(null);
  const cardCacheRef = useRef(new Map<number, PokemonCardListing[]>());
  const cardCarouselRef = useRef<HTMLOListElement>(null);
  const allTypes = useMemo(
    () => Array.from(new Set(allPokemon.flatMap(pokemon => pokemon.types))).sort(),
    [allPokemon]
  );
  const pageBackground = `color-mix(in srgb, ${spriteColor} ${darkMode ? '14%' : '22%'}, ${darkMode ? '#000000' : '#f1f3ed'})`;
  const detailBackground = darkMode
    ? `color-mix(in srgb, ${spriteColor} 18%, #080808)`
    : `linear-gradient(120deg, color-mix(in srgb, ${spriteColor} 17%, #f8faf5), color-mix(in srgb, ${spriteColor} 12%, #eef5eb))`;

  const filteredPokemon = useMemo(() => {
    let results = allPokemon;
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      results = results.filter(pokemon =>
        pokemon.name.toLowerCase().includes(query) ||
        pokemon.dexNumber.toLowerCase().includes(query) ||
        pokemon.species.toLowerCase().includes(query)
      );
    }

    if (typeFilter.length > 0) {
      results = results.filter(pokemon => typeFilter.some(type => pokemon.types.includes(type)));
    }

    if (generationFilter !== 'all') {
      results = results.filter(pokemon => pokemon.generation === generationFilter);
    }

    if (sortBy === 'name') {
      results = [...results].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'total') {
      results = [...results].sort((a, b) => (b.stats.total ?? 0) - (a.stats.total ?? 0) || a.name.localeCompare(b.name));
    }

    return results;
  }, [allPokemon, generationFilter, searchQuery, sortBy, typeFilter]);

  const selectedLocations = selectedPokemon
    ? selectedPokemon.locations[LOCATION_KEYS[locationGeneration]]
    : [];
  const selectedLocation = selectedLocations.find(location => location.name === selectedLocationName)
    ?? selectedLocations[0]
    ?? null;

  useEffect(() => {
    if (!selectedPokemon) {
      setSpriteColor('#8cae81');
      return;
    }

    const fallbackColor = TYPE_COLORS[selectedPokemon.types[0]] ?? '#8cae81';
    setSpriteColor(fallbackColor);

    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => setSpriteColor(getMostCommonSpriteColor(image) ?? fallbackColor);
    image.onerror = () => setSpriteColor(fallbackColor);
    image.src = selectedPokemon.pixelSpriteUrl;

    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [selectedPokemon]);

  useEffect(() => {
    if (!selectedPokemon) return;

    if (cardCacheRef.current.has(selectedPokemon.id)) {
      setCardMarketState({ status: 'success', cards: cardCacheRef.current.get(selectedPokemon.id) ?? [] });
      return;
    }

    const controller = new AbortController();
    setCardMarketState({ status: 'loading' });
    getTopPokemonCards(selectedPokemon.name, controller.signal)
      .then(cards => {
        if (controller.signal.aborted) return;
        cardCacheRef.current.set(selectedPokemon.id, cards);
        setCardMarketState({ status: 'success', cards });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setCardMarketState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Unable to load card market data.'
        });
      });

    return () => controller.abort();
  }, [selectedPokemon, cardRetry]);

  useEffect(() => {
    const list = pokemonListRef.current;
    if (!list) return;

    const rows = list.querySelectorAll('.pokemon-list-row');
    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      rows.forEach(row => row.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { root: list, rootMargin: '0px 0px 32px 0px', threshold: 0.08 });

    rows.forEach(row => observer.observe(row));
    return () => observer.disconnect();
  }, [filteredPokemon]);

  function selectPokemon(pokemon: Pokemon) {
    if (selectedPokemon?.id !== pokemon.id) {
      setCardMarketState(cardCacheRef.current.has(pokemon.id)
        ? { status: 'success', cards: cardCacheRef.current.get(pokemon.id) ?? [] }
        : { status: 'loading' });
    }
    setSelectedPokemon(pokemon);
    setLocationGeneration(pokemon.generation);
    setSelectedLocationName(pokemon.locations[LOCATION_KEYS[pokemon.generation]][0]?.name ?? '');
  }

  function changeLocationGeneration(generation: PokemonGeneration) {
    if (!selectedPokemon) return;
    setLocationGeneration(generation);
    setSelectedLocationName(selectedPokemon.locations[LOCATION_KEYS[generation]][0]?.name ?? '');
  }

  function scrollCardCarousel(direction: 'previous' | 'next') {
    const carousel = cardCarouselRef.current;
    if (!carousel) return;
    const maxScroll = carousel.scrollWidth - carousel.clientWidth;
    const scrollStep = carousel.clientWidth * 0.8;
    const left = direction === 'next'
      ? Math.min(maxScroll, carousel.scrollLeft + scrollStep)
      : Math.max(0, carousel.scrollLeft - scrollStep);
    carousel.scrollLeft = left;
  }

  return (
    <div
      className={`pokedex-app${darkMode ? ' dark-mode' : ''}`}
      style={{ backgroundColor: pageBackground }}
    >
      <header className="app-header">
        <div className="app-toolbar">
          <div className="brand-stack">
            <div className="app-brand">
              <div className="brand-mark" aria-hidden="true">PD</div>
              <div>
                <h1 className="brand-name">Pokedex pad</h1>
                <div className="brand-caption">National Dex · #001–#386</div>
              </div>
            </div>

            <nav className="generation-tabs" aria-label="Pokédex generation">
              {([
                { value: 'all', label: 'All' },
                { value: 1, label: 'Gen I' },
                { value: 2, label: 'Gen II' },
                { value: 3, label: 'Gen III' }
              ] as const).map(({ value, label }) => (
                <button
                  key={label}
                  type="button"
                  className="generation-tab"
                  aria-pressed={generationFilter === value}
                  onClick={() => setGenerationFilter(value)}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search Pokémon..."
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              aria-label="Search Pokémon"
            />
          </label>

          <select
            className="header-select"
            aria-label="Sort Pokémon"
            value={sortBy}
            onChange={event => setSortBy(event.target.value as 'id' | 'name' | 'total')}
          >
            <option value="id">National Dex</option>
            <option value="name">Name A–Z</option>
            <option value="total">Total stats</option>
          </select>

          <button
            type="button"
            className="theme-toggle"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={darkMode}
            onClick={() => setDarkMode(mode => !mode)}
          >
            <span aria-hidden="true">{darkMode ? '☀' : '☾'}</span>
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        <div className="type-filter-bar">
          <details className="type-filter-dropdown">
            <summary className="type-dropdown-trigger">
              <span>Types</span>
              <span className="type-dropdown-count">
                {typeFilter.length === 0 ? 'All types' : `${typeFilter.length} selected`}
              </span>
              <span aria-hidden="true">⌄</span>
            </summary>
            <div className="type-filter-menu">
              <div className="type-filter-menu-heading">
                <span>Filter by type</span>
                <button type="button" onClick={() => setTypeFilter([])}>Clear</button>
              </div>
              <div className="type-filter-options">
                {allTypes.map(type => (
                  <label className="type-filter-option" key={type}>
                    <input
                      type="checkbox"
                      checked={typeFilter.includes(type)}
                      onChange={() => setTypeFilter(current =>
                        current.includes(type) ? current.filter(item => item !== type) : [...current, type]
                      )}
                    />
                    {type}
                  </label>
                ))}
              </div>
            </div>
          </details>
        </div>
      </header>

      <main className="workspace">
        <aside className="list-panel" aria-label="Pokémon list">
          <div className="list-panel-header">
            <h2 className="list-panel-title">Pokémon</h2>
            <span className="result-count">{filteredPokemon.length} / {allPokemon.length}</span>
          </div>
          <div className="pokemon-list" ref={pokemonListRef}>
            {filteredPokemon.length > 0 ? filteredPokemon.map(pokemon => (
              <button
                type="button"
                className="pokemon-list-row"
                key={pokemon.id}
                aria-pressed={selectedPokemon?.id === pokemon.id}
                onClick={() => selectPokemon(pokemon)}
              >
                <span className="pixel-sprite-frame">
                  <PixelSprite pokemon={pokemon} />
                </span>
                <span className="pokemon-row-info">
                  <span className="pokemon-row-title">
                    <span className="pokemon-row-number">{pokemon.dexNumber}</span>
                    <span className="pokemon-row-name">{pokemon.name}</span>
                  </span>
                  <span className="pokemon-row-types">
                    {pokemon.types.map(type => <TypePill key={type} type={type} />)}
                  </span>
                </span>
                <span className="row-chevron" aria-hidden="true">›</span>
              </button>
            )) : (
              <div className="empty-list">No Pokémon match those filters.</div>
            )}
          </div>
        </aside>

        <section className="details-panel" aria-label="Pokémon details" aria-live="polite">
          {selectedPokemon ? (
            <article className="pokemon-detail" key={selectedPokemon.id}>
              <section className="detail-hero" style={{ background: detailBackground }}>
                <div>
                  <div className="detail-eyebrow">{GENERATION_LABELS[selectedPokemon.generation]} · {selectedPokemon.species}</div>
                  <h2 className="detail-title">{selectedPokemon.name}</h2>
                  <div className="detail-dex">{selectedPokemon.dexNumber} · National Pokédex</div>
                  <div className="detail-type-list">
                    {selectedPokemon.types.map(type => <TypePill key={type} type={type} />)}
                  </div>
                </div>
                <div className="detail-artwork-frame">
                  <PokemonArtwork pokemon={selectedPokemon} />
                </div>
              </section>

              <section className="detail-section">
                <h3 className="section-heading">About</h3>
                <div className="description-card">{selectedPokemon.description}</div>
              </section>

              <section className="detail-section">
                <h3 className="section-heading">Base stats</h3>
                <div className="stat-grid">
                  {Object.entries(selectedPokemon.stats)
                    .filter(([name]) => name !== 'total')
                    .map(([name, value]) => (
                      <StatRow key={name} name={name} value={value} />
                    ))}
                </div>
                <div className="stat-total">Total base stats: {selectedPokemon.stats.total ?? 0}</div>
              </section>

              <section className="detail-section">
                <h3 className="section-heading">
                  Find in-game
                  <span className="section-subtitle">Encounter locations</span>
                </h3>
                <div className="location-generation-tabs" role="group" aria-label="Location game generation">
                  {([1, 2, 3] as const).map(generation => (
                    <button
                      key={generation}
                      type="button"
                      className="location-generation-tab"
                      aria-pressed={locationGeneration === generation}
                      onClick={() => changeLocationGeneration(generation)}
                    >
                      Gen {['', 'I', 'II', 'III'][generation]}
                    </button>
                  ))}
                </div>

                <div className="location-content">
                  <div className="location-list">
                    {selectedLocations.length > 0 ? selectedLocations.map(location => (
                      <button
                        type="button"
                        key={location.name}
                        className="location-button"
                        aria-pressed={selectedLocation?.name === location.name}
                        onClick={() => setSelectedLocationName(location.name)}
                      >
                        <span className="location-button-name">{location.name}</span>
                        <span className="location-button-games">{location.games.join(' · ')}</span>
                      </button>
                    )) : (
                      <div className="location-empty">
                        No encounter locations are listed for this Pokémon in {GENERATION_LABELS[locationGeneration]} games.
                      </div>
                    )}
                  </div>

                  {selectedLocation && (
                    <div>
                      <MapSketch
                        key={`${locationGeneration}-${selectedLocation.name}`}
                        location={selectedLocation}
                        generation={locationGeneration}
                      />
                      <p className="map-disclaimer">Original schematic illustration; it is not an exact in-game map.</p>
                    </div>
                  )}
                </div>
              </section>

              <section className="detail-section card-market-section">
                <div className="card-market-heading">
                  <h3 className="section-heading">
                    Pokémon cards
                    <span className="section-subtitle">Top 5 by market price</span>
                  </h3>
                  {cardMarketState.status === 'success' && cardMarketState.cards.length > 1 && (
                    <div className="card-carousel-controls" role="group" aria-label="Card carousel controls">
                      <button type="button" onClick={() => scrollCardCarousel('previous')} aria-label="Previous cards">‹</button>
                      <button type="button" onClick={() => scrollCardCarousel('next')} aria-label="Next cards">›</button>
                    </div>
                  )}
                </div>
                {cardMarketState.status === 'loading' && (
                  <div className="card-market-loading" role="status" aria-label="Loading Pokémon card prices">
                    {Array.from({ length: 3 }, (_, index) => (
                      <div className="card-market-skeleton" key={index} />
                    ))}
                  </div>
                )}
                {cardMarketState.status === 'error' && (
                  <div className="card-market-message card-market-error" role="alert">
                    <span>{cardMarketState.message}</span>
                    <button type="button" onClick={() => setCardRetry(retry => retry + 1)}>Try again</button>
                  </div>
                )}
                {cardMarketState.status === 'success' && (
                  cardMarketState.cards.length > 0 ? (
                    <>
                      <ol className="card-carousel" ref={cardCarouselRef} aria-label={`${selectedPokemon.name} trading cards`}>
                        {cardMarketState.cards.map((card, index) => (
                          <li className="card-carousel-slide" key={card.id}>
                            <a
                              className="card-preview-link"
                              href={card.productId
                                ? `https://www.tcgplayer.com/product/${card.productId}`
                                : `https://www.tcgplayer.com/search/pokemon/product?q=${encodeURIComponent(`${card.name} ${card.setName}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`View ${card.name} on TCGplayer`}
                            >
                              <div className="card-preview-image" role="img" aria-label={`Trading card image for ${card.name}`}>
                                <div className="card-preview-topline">
                                  <span>{card.setCode || card.setName}</span>
                                  <span>#{card.localId}</span>
                                </div>
                                <CardArtworkPreview card={card} pokemon={selectedPokemon} />
                                <span className="card-preview-name">{card.name}</span>
                                <span className="card-preview-rarity">{card.rarity} · {card.variant}</span>
                              </div>
                            </a>
                            <div className="card-carousel-price">
                              <strong>{USD_PRICE_FORMATTER.format(card.marketPrice)}</strong>
                              <span>TCGplayer market · USD · #{index + 1}</span>
                            </div>
                            <div className="card-carousel-set">{card.setName}</div>
                          </li>
                        ))}
                      </ol>
                      <p className="card-market-disclaimer">
                        Images load from TCGplayer with TCGdex fallbacks; ungraded market prices may change.
                      </p>
                    </>
                  ) : (
                    <div className="card-market-message">
                      No TCGplayer market prices are currently available for this Pokémon.
                    </div>
                  )
                )}
              </section>
            </article>
          ) : (
            <div className="empty-details">
              <div className="empty-details-icon" aria-hidden="true">◉</div>
              <h2>Choose a Pokémon</h2>
              <p>Select a pixel sprite from the list to see its artwork, Pokédex details, stats, and game locations.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
