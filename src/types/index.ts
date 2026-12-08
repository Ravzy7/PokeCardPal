// Pokédex Generations I-III Type Definitions

export type PokemonType =
  | "Normal"
  | "Fire"
  | "Water"
  | "Electric"
  | "Grass"
  | "Ice"
  | "Fighting"
  | "Poison"
  | "Ground"
  | "Flying"
  | "Psychic"
  | "Bug"
  | "Rock"
  | "Ghost"
  | "Dragon"
  | "Steel"
  | "Dark";

export type PokemonGeneration = 1 | 2 | 3;

export interface PokemonLocation {
  name: string;
  games: string[];
}

export interface BaseStats {
  hp: number;        // 1 - 255
  attack: number;    // 1 - 255
  defense: number;   // 1 - 255
  special: number;    // Special stat displayed in the five-stat layout
  speed: number;     // 1 - 255
  total?: number;     // Precomputed sum for fast sorting
}

export interface Pokemon {
  id: number;                    // 1 to 386 (National Pokédex number)
  dexNumber: string;             // Formatted "#001" to "#386"
  generation: PokemonGeneration;
  name: string;                  // e.g., "Bulbasaur"
  species: string;               // e.g., "Seed Pokémon"
  types: PokemonType[];          // ["Fire", "Flying"]
  description: string;
  stats: BaseStats;
  spriteUrl: string;             // Hosted high-resolution artwork URL
  pixelSpriteUrl: string;        // Hosted low-resolution game sprite
  locations: {
    generationI: PokemonLocation[];
    generationII: PokemonLocation[];
    generationIII: PokemonLocation[];
  };
}
