import {
  FinalWord,
  FinalWordLetter,
  Grid,
  GridFinalWordLetterConfig,
  GridProgress,
  WordEntry,
} from "../types/grid";

/** Construit une clé de chaîne "row,col" pour une coordonnée de cellule. */
export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

/** Une seule cellule de la matrice de la grille rendue. */
export interface GridCell {
  row: number;
  col: number;
  /** Vrai pour les cellules qui appartiennent à au moins un mot (cellule jouable). */
  active: boolean;
  /** Identifiants des mots qui occupent cette cellule (1 ou 2 : un mot horizontal + un mot vertical). */
  wordIds: string[];
  /** Numéro de l'indice à afficher dans le coin supérieur gauche de la cellule, le cas échéant. */
  number?: number;
  /** Vrai si cette cellule contribue à une lettre du mot final de la grille. */
  isFinalWordCell: boolean;
}

/**
 * Renvoie, dans l'ordre de lecture, chaque cellule {row, col} occupée par un mot.
 */
export function getWordCells(word: WordEntry): { row: number; col: number }[] {
  return Array.from({ length: word.length }, (_, i) => ({
    row: word.direction === "vertical" ? word.row + i : word.row,
    col: word.direction === "horizontal" ? word.col + i : word.col,
  }));
}

/**
 * Construit la matrice complète de cellules (rows x cols) pour une grille, en indiquant quelles
 * cellules sont jouables, quel numéro d'indice elles portent et si elles contribuent
 * au mot final. Les cellules noires/inactives sont simplement `active: false`.
 */
export function buildGridMatrix(grid: Grid): GridCell[][] {
  const matrix: GridCell[][] = Array.from({ length: grid.rows }, (_, row) =>
    Array.from({ length: grid.cols }, (_, col) => ({
      row,
      col,
      active: false,
      wordIds: [],
      isFinalWordCell: false,
    })),
  );

  // boucle sur chaque mot de la grille pour marquer les cellules qu'il occupe
  for (const word of grid.words) {
    const cells = getWordCells(word);
    cells.forEach(({ row, col }, index) => {
      const cell = matrix[row][col];
      cell.active = true;
      cell.wordIds.push(word.id);
      if (index === 0) {
        cell.number = word.number;
      }
      if (word.finalLetterIndex === index) {
        cell.isFinalWordCell = true;
      }
    });
  }
  // renvoie la matrice complète de cellules, avec les informations sur l'état de chaque cellule
  return matrix;
}

/**
 * Partage une carte de chaque lettre remplie, clé par "row,col". Parce que
 * les mots croisés partagent une cellule, le stockage de la progression au niveau de la cellule (plutôt
 * que dupliqué par mot) garantit que les deux mots sont toujours d'accord sur la
 * lettre partagée.
 */
export type LettersGrid = Record<string, string>;

/** Lit les lettres actuellement tapées pour un mot, '' pour les cellules vides. */
export function getWordInput(word: WordEntry, letters: LettersGrid): string[] {
  return getWordCells(word).map(
    ({ row, col }) => letters[cellKey(row, col)] ?? "",
  );
}

/** Vrai si chaque cellule du mot correspond à sa lettre solution. */
export function isWordSolved(word: WordEntry, letters: LettersGrid): boolean {
  return getWordInput(word, letters).join("") === word.answer;
}

/**
 * Construit l'état du mot final. Si `grid.finalWord` est présent, sa configuration explicite
 * answer/configuration est utilisée comme source de vérité ; sinon, nous revenons à
 * l'extraction par mot héritée (`finalLetterIndex` / `finalWordPosition`).
 */
export function computeFinalWord(
  grid: Grid,
  letters: LettersGrid,
  finalWordInput = "",
): FinalWord {
  const normalizedFinalWordInput = normalizeFinalWordInput(finalWordInput);
  const configuredLetters = grid.finalWord?.letters ?? [];
  const configuredByPosition = new Map<number, GridFinalWordLetterConfig>();
  configuredLetters.forEach((entry) => {
    configuredByPosition.set(entry.position, entry);
  });

  // Si la configuration explicite du mot final est présente, nous normalisons sa réponse pour la comparaison avec l'entrée de l'utilisateur.
  const contributing = grid.words.filter(
    (w) =>
      w.finalLetterIndex !== undefined && w.finalWordPosition !== undefined,
  );

  // Si la configuration explicite du mot final est absente, nous construisons une carte de secours à partir des lettres héritées.
  const fallbackByPosition = new Map<number, FinalWordLetter>();
  contributing.forEach((word) => {
    const cells = getWordCells(word);
    const sourceIndex = word.finalLetterIndex as number;
    const sourceCell = cells[sourceIndex];
    const typed = letters[cellKey(sourceCell.row, sourceCell.col)] ?? "";
    const expected = word.answer[sourceIndex];
    fallbackByPosition.set(word.finalWordPosition as number, {
      wordId: word.id,
      letter: expected,
      position: word.finalWordPosition as number,
      revealed: typed === expected,
    });
  });

  // Si la configuration explicite du mot final est absente, nous construisons la réponse finale à partir des lettres héritées.
  const fallbackAnswer = [...fallbackByPosition.values()]
    .sort((a, b) => a.position - b.position)
    .map((l) => l.letter)
    .join("");

  // Si la configuration explicite du mot final est présente, nous normalisons sa réponse pour la comparaison avec l'entrée de l'utilisateur.
  const explicitAnswer = normalizeFinalWordInput(grid.finalWord?.answer ?? "");
  const answer = explicitAnswer || fallbackAnswer;

  // Pour chaque position dans la réponse finale, nous déterminons la lettre attendue et si elle est révélée, en utilisant soit la configuration explicite, soit les lettres héritées.
  const finalWordLetters: FinalWordLetter[] = Array.from(
    { length: answer.length },
    (_, position) => {
      const configured = configuredByPosition.get(position);
      const fallback = fallbackByPosition.get(position);

      const expectedLetter =
        configured?.letter?.toUpperCase() ??
        fallback?.letter ??
        answer[position] ??
        "";

      const sourceWordId = configured?.wordId ?? fallback?.wordId;
      const sourceWordLetterIndex = configured?.wordLetterIndex;

      let revealed = false;
      if (sourceWordId !== undefined) {
        const sourceWord = grid.words.find((w) => w.id === sourceWordId);
        if (sourceWord) {
          const sourceIndex =
            sourceWordLetterIndex ?? sourceWord.finalLetterIndex ?? -1;
          if (sourceIndex >= 0 && sourceIndex < sourceWord.length) {
            revealed = isWordSolved(sourceWord, letters);
          }
        }
      } else {
        revealed = normalizedFinalWordInput[position] === expectedLetter;
      }

      return {
        wordId: sourceWordId ?? `final-word-${position}`,
        letter: expectedLetter,
        position,
        revealed,
      };
    },
  );

  return {
    letters: finalWordLetters,
    answer,
  };
}

/** Normalise la saisie de l'utilisateur pour la comparaison du mot final. */
export function normalizeFinalWordInput(input: string): string {
  return input.toUpperCase().replace(/\s+/g, "");
}

/** Vrai si la saisie directe correspond exactement à la réponse calculée du mot final. */
export function isFinalWordSolvedByInput(
  grid: Grid,
  letters: LettersGrid,
  finalWordInput: string,
): boolean {
  const normalizedInput = normalizeFinalWordInput(finalWordInput);
  if (!normalizedInput) {
    return false;
  }
  const finalWord = computeFinalWord(grid, letters);
  return normalizedInput === finalWord.answer;
}

/** Vrai une fois que chaque lettre du mot final a été révélée. */
export function isGridCompleted(
  grid: Grid,
  letters: LettersGrid,
  finalWordInput = "",
): boolean {
  if (isFinalWordSolvedByInput(grid, letters, finalWordInput)) {
    return true;
  }
  const finalWord = computeFinalWord(grid, letters, finalWordInput);
  return (
    finalWord.letters.length > 0 && finalWord.letters.every((l) => l.revealed)
  );
}

/**
 * Révèle une lettre de plus de `word` comme indice : la première cellule (dans l'ordre de lecture)
 * qui n'est pas déjà correctement remplie. Renvoie une nouvelle grille de lettres
 * avec cette seule cellule mise à jour, ou la grille originale inchangée si le
 * mot est déjà entièrement résolu.
 */
export function applyHint(word: WordEntry, letters: LettersGrid): LettersGrid {
  const cells = getWordCells(word);
  const nextIndex = cells.findIndex(({ row, col }, i) => {
    const typed = letters[cellKey(row, col)] ?? "";
    return typed !== word.answer[i];
  });
  if (nextIndex === -1) {
    return letters;
  }
  const { row, col } = cells[nextIndex];
  return { ...letters, [cellKey(row, col)]: word.answer[nextIndex] };
}

/** Reconstruit une grille de lettres au niveau des cellules à partir d'un `GridProgress` précédemment sauvegardé. */
export function lettersGridFromProgress(
  grid: Grid,
  progress: GridProgress | null,
): LettersGrid {
  const letters: LettersGrid = {};
  if (!progress) return letters;
  for (const word of grid.words) {
    const saved = progress.words[word.id];
    if (!saved) continue;
    getWordCells(word).forEach(({ row, col }, i) => {
      const letter = saved.currentInput[i];
      if (letter && letter !== " ") {
        letters[cellKey(row, col)] = letter;
      }
    });
  }
  return letters;
}

/** Serializes la grille de lettres (+ utilisation des indices) en un `GridProgress`. */
export function progressFromLetters(
  grid: Grid,
  letters: LettersGrid,
  hintedByWord: Record<string, number[]>,
  finalWordInput = "",
): GridProgress {
  const words: GridProgress["words"] = {};
  for (const word of grid.words) {
    const input = getWordInput(word, letters);
    words[word.id] = {
      currentInput: input.map((l) => l || " "),
      solved: isWordSolved(word, letters),
      hintedIndices: hintedByWord[word.id] ?? [],
    };
  }
  const normalizedFinalWordInput = normalizeFinalWordInput(finalWordInput);
  const finalWordSolved = isFinalWordSolvedByInput(
    grid,
    letters,
    normalizedFinalWordInput,
  );
  return {
    gridId: grid.id,
    words,
    finalWordInput: normalizedFinalWordInput,
    finalWordSolved,
    completed: isGridCompleted(grid, letters, normalizedFinalWordInput),
  };
}
