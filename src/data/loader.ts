// Data Loader for Pokédex Generations I-III
import pokemons from './pokemon-data.json';
import type { Pokemon } from '../types';

export class DataLoader {
  private data: Pokemon[] = pokemons as Pokemon[];

  async load(): Promise<void> {
    this.data = pokemons as Pokemon[];
  }

  getPokemon(id: number): Pokemon | undefined {
    return this.data.find((p: Pokemon) => p.id === id);
  }

  searchPokemons(query: string): Pokemon[] {
    const lowerQuery = query.toLowerCase();
    return this.data.filter((p: Pokemon) => 
      (p.name && p.name.toLowerCase().includes(lowerQuery)) ||
      (p.dexNumber && p.dexNumber.includes(lowerQuery)) ||
      (p.description && p.description.toLowerCase().includes(lowerQuery))
    );
  }

  getPokemonByType(types: string[]): Pokemon[] {
    return this.data.filter((p: Pokemon) => 
      types.some((t: string) => p.types.includes(t as any))
    );
  }

  getAllPokemon(): Pokemon[] {
    return this.data;
  }

  getStats(pokemon: Pokemon): Pokemon['stats'] {
    const statSum = Object.values(pokemon.stats).reduce((a, b) => a + b, 0);
    return { ...pokemon.stats, total: statSum };
  }
}

export const loader = new DataLoader();
