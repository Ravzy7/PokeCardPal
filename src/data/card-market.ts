const API_BASE_URL = 'https://api.tcgdex.net/v2/en';
const DETAIL_CONCURRENCY = 6;

export interface PokemonCardListing {
  id: string;
  name: string;
  localId: string;
  imageUrl: string | null;
  setCode: string;
  setName: string;
  rarity: string;
  variant: string;
  marketPrice: number;
  updatedAt: string | null;
  productId: number | null;
}

interface CardSummary {
  id: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCardSummary(value: unknown): value is CardSummary {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string';
}

function normalizeCardName(name: string): string {
  return name
    .toLowerCase()
    .replace(/♀/g, ' female ')
    .replace(/♂/g, ' male ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function getPricedListing(card: Record<string, unknown>, id: string): PokemonCardListing | null {
  if (typeof card.name !== 'string') return null;
  const pricing = isRecord(card.pricing) && isRecord(card.pricing.tcgplayer)
    ? card.pricing.tcgplayer
    : null;
  if (!pricing) return null;

  let bestVariant: string | null = null;
  let bestMarketPrice = 0;
  let bestProductId: number | null = null;

  for (const [variant, value] of Object.entries(pricing)) {
    if (variant === 'unit' || variant === 'updated' || !isRecord(value)) continue;
    if (typeof value.marketPrice !== 'number' || !Number.isFinite(value.marketPrice) || value.marketPrice <= 0) continue;
    if (value.marketPrice > bestMarketPrice) {
      bestVariant = variant;
      bestMarketPrice = value.marketPrice;
      bestProductId = typeof value.productId === 'number' ? value.productId : null;
    }
  }

  if (!bestVariant) return null;

  const set = isRecord(card.set) ? card.set : null;
  return {
    id,
    name: card.name,
    localId: typeof card.localId === 'string' ? card.localId : '',
    imageUrl: typeof card.image === 'string' ? `${card.image}/high.png` : null,
    setCode: set && typeof set.id === 'string' ? set.id : '',
    setName: set && typeof set.name === 'string' ? set.name : 'Unknown set',
    rarity: typeof card.rarity === 'string' ? card.rarity : 'Rarity not listed',
    variant: bestVariant.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
    marketPrice: bestMarketPrice,
    updatedAt: typeof pricing.updated === 'string' ? pricing.updated : null,
    productId: bestProductId
  };
}

export async function getTopPokemonCards(
  pokemonName: string,
  signal: AbortSignal
): Promise<PokemonCardListing[]> {
  const query = new URLSearchParams({ name: pokemonName });
  const searchResponse = await fetch(`${API_BASE_URL}/cards?${query}`, { signal });
  if (!searchResponse.ok) {
    throw new Error(`Card search failed (HTTP ${searchResponse.status}).`);
  }

  const searchData: unknown = await searchResponse.json();
  if (!Array.isArray(searchData)) {
    throw new Error('Card search returned an unexpected response.');
  }

  const searchName = normalizeCardName(pokemonName);
  const matchingCards = searchData.filter(isCardSummary).filter(card =>
    normalizeCardName(card.name).includes(searchName)
  );
  if (matchingCards.length === 0) return [];

  const listings: PokemonCardListing[] = [];
  let nextCardIndex = 0;

  async function loadCardDetails(): Promise<void> {
    while (nextCardIndex < matchingCards.length) {
      const summary = matchingCards[nextCardIndex++];
      const response = await fetch(`${API_BASE_URL}/cards/${encodeURIComponent(summary.id)}`, { signal });
      if (!response.ok) {
        throw new Error(`Card details failed for ${summary.name} (HTTP ${response.status}).`);
      }

      const detail: unknown = await response.json();
      if (!isRecord(detail)) {
        throw new Error(`Card details for ${summary.name} returned an unexpected response.`);
      }

      const listing = getPricedListing(detail, summary.id);
      if (listing) listings.push(listing);
    }
  }

  const workerCount = Math.min(DETAIL_CONCURRENCY, matchingCards.length);
  await Promise.all(Array.from({ length: workerCount }, () => loadCardDetails()));
  return listings.sort((a, b) => b.marketPrice - a.marketPrice).slice(0, 50);
}
