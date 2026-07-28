/**
 * C'est le core data, model pour les grilles de mots croisés et la progression du joueur.
 *
 * La grille est composée de plusieurs éléments `WordEntry` placés sur une matrice 2D de
 * cases (row/col, 0-indexed). Les mots peuvent être horizontaux ou verticaux et
 * s'entrecroiser en partageant une case.
 *
 * Chaque mot peut désigner une seule lettre (via `finalLetterIndex`) qui
 * contribue au "mot final" caché de la grille (`finalWordPosition` indique
 * où cette lettre se trouve dans le mot final). Une fois que tous les mots
 * contributeurs ont été résolus (ou ont reçu un indice), le mot final est
 * entièrement révélé et la grille est gagnée.
 */

export type WordDirection = "horizontal" | "vertical";

export interface WordEntry {
  /** L' identifiant unique du mot dans sa grille, par ex. "w1". */
  id: string;
  /** Le numéro du mot affiché dans la grille (numérotation style mots croisés). */
  number: number;
  /** La direction de lecture du mot. */
  direction: WordDirection;
  /** La ligne 0-indexée de la première lettre du mot. */
  row: number;
  /** La colonne 0-indexée de la première lettre du mot. */
  col: number;
  /** Le nombre de lettres dans le mot (également le nombre de cases qu'il occupe). */
  length: number;
  /** La solution, en majuscules, sans accents, sans espaces (correspond aux cases de la grille). */
  answer: string;
  /** L'énigme/question affichée au joueur pour l'aider à trouver la réponse. */
  clue: string;
  /**
   * 0-l'index de la lettre dans `answer` qui contribue au mot final. `undefined` si ce mot ne contribue pas.
   * Notez que le mot final peut être dérivé de plusieurs mots contributeurs, chacun
   * contribuant une seule lettre. Le mot final est toujours calculé à partir de
   * `finalLetterIndex` et `finalWordPosition` pour chaque mot contributeur.
   */
  finalLetterIndex?: number;
  /**
   * 0-l'index de la position dans le mot final où la lettre de ce mot contributeur doit apparaître. `undefined` si ce mot ne contribue pas.
   * Notez que le mot final peut être dérivé de plusieurs mots contributeurs, chacun
   * contribuant une seule lettre. Le mot final est toujours calculé à partir de
   * `finalLetterIndex` et `finalWordPosition` pour chaque mot contributeur.
   */
  finalWordPosition?: number;
}

export interface Grid {
  /** L'identifiant unique de la grille, par ex. "grid-001". */
  id: string;
  /** Le titre affiché de la grille, par ex. "Jeux vidéo classiques". */
  title: string;
  /** Le thème/catégorie court affiché sur l'écran d'accueil. */
  theme: string;
  /** Nombre total de lignes dans la matrice de la grille. */
  rows: number;
  /** Nombre total de colonnes dans la matrice de la grille. */
  cols: number;
  /** Tous les mots (horizontaux et verticaux) placés dans cette grille. */
  words: WordEntry[];
  /** Indice/énigme optionnel(le) pour résoudre directement le mot final (héritage). */
  finalWordClue?: string;
  /** Configuration explicite optionnelle du mot final stockée dans le JSON de la grille. */
  finalWord?: GridFinalWordConfig;
}

/** Une case du mot final configurée à partir des données JSON. */
export interface GridFinalWordLetterConfig {
  /** Case 0-indexée dans la réponse finale. */
  position: number;
  /** Lettre majuscule attendue dans cette case. */
  letter: string;
  /** Identifiant optionnel du mot source utilisé pour révéler cette lettre depuis la grille. */
  wordId?: string;
  /** Position optionnelle 0-indexée de la lettre source dans `wordId.answer`. */
  wordLetterIndex?: number;
}

/** Bloc explicite du mot final dans le JSON de la grille. */
export interface GridFinalWordConfig {
  /** Réponse du mot final en tant que solution autonome. */
  answer: string;
  /** Indice/énigme pour le mot final. */
  clue?: string;
  /** Configuration optionnelle par lettre pour le comportement de révélation. */
  letters?: GridFinalWordLetterConfig[];
}

/**
 * La case de lettre unique du mot final dérivé, retraçant le mot
 * qui y contribue.
 */
export interface FinalWordLetter {
  /** Identifiant du `WordEntry` dont provient cette lettre. */
  wordId: string;
  /** La lettre contribué elle-même, en majuscule. */
  letter: string;
  /** Position 0-indexée de cette lettre dans le mot final. */
  position: number;
  /** Indique si le mot source a été suffisamment résolu/indiqué pour révéler cette lettre. */
  revealed: boolean;
}

/**
 * Le mot bonus caché de la grille, dérivé à l'exécution à partir des lettres marquées
 * par `WordEntry.finalLetterIndex` / `finalWordPosition`. Non stocké tel quel dans
 * les données JSON de la grille - toujours calculé via `computeFinalWord` afin que
 * la réponse ne puisse jamais se désynchroniser des mots qui la composent.
 */
export interface FinalWord {
  /** Liste ordonnée des lettres (index === position). */
  letters: FinalWordLetter[];
  /** Chaîne de solution complète, dérivée de `letters`. */
  answer: string;
}

/** Progression du joueur pour un mot donné : les lettres tapées jusqu'à présent et l'utilisation des indices. */
export interface WordProgress {
  /** Lettres actuellement tapées par le joueur, même longueur que la réponse, ' ' pour les cases vides. */
  currentInput: string[];
  /** Indique si ce mot a été entièrement et correctement résolu. */
  solved: boolean;
  /** Indices (dans la réponse) des lettres révélées via un indice publicitaire récompensé. */
  hintedIndices: number[];
}

/** Progression complète du joueur pour une grille donnée, indexée par identifiant de mot. */
export interface GridProgress {
  gridId: string;
  words: Record<string, WordProgress>;
  /** Saisie actuelle pour la résolution directe du mot final. */
  finalWordInput?: string;
  /** Indique si le mot final a été résolu à partir de la saisie directe. */
  finalWordSolved?: boolean;
  /** Indique si le mot final a été entièrement révélé/résolu. */
  completed: boolean;
}
