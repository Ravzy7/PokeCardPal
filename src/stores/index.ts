// IndexedDB Store for Pokédex Data
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Pokemon, PokemonType } from '../types';

interface PokeDexSchema extends DBSchema {
  pokemon: {
    key: number;
    value: Pokemon;
    indexes: {
      name: string;
      types: PokemonType;
    };
  };
}

const DB_NAME = 'PokeDexGen1';
const DB_VERSION = 1;
const STORE_NAME = 'pokemon';

export class PokeDB {
  private db: IDBPDatabase<PokeDexSchema> | null = null;

  async init(): Promise<void> {
    this.db = await openDB<PokeDexSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('name', 'name');
          store.createIndex('types', 'types', { multiEntry: true });
        }
      }
    });
  }

  async getAllPokemon(): Promise<Pokemon[]> {
    if (!this.db) await this.init();
    return new Promise((resolve, reject) => {
      this.db!.getAll(STORE_NAME).then(resolve, reject);
    });
  }

  async searchPokemons(query: string): Promise<Pokemon[]> {
    if (!this.db) await this.init();
    query = query.toLowerCase().trim();
    
    return new Promise((resolve, reject) => {
      this.db!.getAllFromIndex(STORE_NAME, 'name', IDBKeyRange.bound(query, `${query}\uffff`))
        .then(resolve, reject);
    });
  }

  async getPokemonByType(types: PokemonType[]): Promise<Pokemon[]> {
    if (!this.db) await this.init();
    
    return new Promise((resolve, reject) => {
      Promise.all(types.map(type => this.db!.getAllFromIndex(STORE_NAME, 'types', type)))
        .then(results => resolve([...new Map(results.flat().map(pokemon => [pokemon.id, pokemon])).values()]), reject);
    });
  }

  async getPokemonById(id: number): Promise<Pokemon | null> {
    if (!this.db) await this.init();
    
    return new Promise((resolve, reject) => {
      this.db!.get(STORE_NAME, id).then(result => resolve(result ?? null), reject);
    });
  }

  async close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

export const pokeDB = new PokeDB();
