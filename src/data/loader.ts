import pokemonDataUrl from './pokemon-data.json?url';
import type { Pokemon } from '../types';

let pokemonDataPromise: Promise<Pokemon[]> | undefined;

export function loadPokemon(): Promise<Pokemon[]> {
  if (!pokemonDataPromise) {
    pokemonDataPromise = fetch(pokemonDataUrl)
      .then(async response => {
        if (!response.ok) {
          throw new Error(`Pokédex data could not be loaded (HTTP ${response.status}).`);
        }

        const data: unknown = await response.json();
        if (!Array.isArray(data)) {
          throw new Error('Pokédex data returned an unexpected format.');
        }

        return data as Pokemon[];
      })
      .catch(error => {
        pokemonDataPromise = undefined;
        throw error;
      });
  }

  return pokemonDataPromise;
}
