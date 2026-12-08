// Pokédex Generations I-VIII Type Definitions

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
  | "Dark"
  | "Fairy";

export type PokemonGeneration = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface PokemonLocation {
  name: string;
  games: string[];
}

export interface BaseStats {
  hp: number;        // 1 - 255
  attack: number;    // 1 - 255
  defense: number;   // 1 - 255
  special: number;    // Combined Special or Special Attack, depending on generation
  specialDefense?: number;
  speed: number;     // 1 - 255
  total?: number;     // Precomputed sum for fast sorting
}

export interface Pokemon {
  id: number;                    // 1 to 649 (National Pokédex number)
  dexNumber: string;             // Formatted "#001" to "#649"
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
    generationIV: PokemonLocation[];
    generationV: PokemonLocation[];
    generationVI: PokemonLocation[];
    generationVII: PokemonLocation[];
    generationVIII: PokemonLocation[];
  };
}
