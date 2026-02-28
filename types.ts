
export enum GameType {
  Quiz = 'Quiz',
  Flashcards = 'Flashcards',
  FillInTheBlanks = 'FillInTheBlanks',
  WrittenTest = 'Written Test',
  Essay = 'Essay',
  ValencyTable = 'Valency Table',
}

export enum AppMode {
    Hub = 'Hub',
    Study = 'Study',
    Game = 'Game',
    Chemistry = 'Chemistry',
    Physics = 'Physics',
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface Flashcard {
  term: string;
  definition: string;
}

export interface FillInTheBlank {
  sentence: string;
  answer: string;
}

export interface WrittenTestQuestion {
    question: string;
    answer: string; // The ideal answer
}

export interface ValencyItem {
  elementName: string;
  symbol: string;
  correctValencies: number[];
}

export type JobQuestion = (QuizQuestion & { type: GameType.Quiz }) | (WrittenTestQuestion & { type: GameType.WrittenTest }) | (WrittenTestQuestion & { type: GameType.Essay });

export enum WeaponType {
    Pistol = 'Pistol',
    Shotgun = 'Shotgun',
    MachineGun = 'Machine Gun',
    Katana = 'Katana',
}

export interface WeaponStats {
    level: number;
    damage: number;
    fireRate: number; // ms
    // Gun specific
    pellets?: number;
    spread?: number; // radians
    bulletSpeed?: number;
    pierce?: number;
    // Melee specific
    range?: number;
    arc?: number; // radians
}

export interface PlayerUpgrades {
  playerSpeed: number;
  maxHealth: number;
  vampirism: number; // Health gained on kill
  drones: number; // Number of helper drones
  weapons: {
    [key in WeaponType]: WeaponStats;
  };
}

export interface Source {
  id: string;
  title: string;
  content: string;
  enabled: boolean;
  type: 'preset' | 'manual' | 'ai' | 'file';
}
