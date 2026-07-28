// Ce fichier contient le composant principal pour jouer à une grille de mots croisés. 
// Il gère l'état de la grille, les lettres saisies, le mot final et les indices. Il permet à l'utilisateur de saisir des lettres, de demander des indices et de soumettre le mot final. 
// Il affiche également un écran de victoire lorsque la grille est complétée avec succès.

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Grid, WordEntry } from "../types/grid";
import { gridService } from "../services/LocalGridService";
import { adsService } from "../services/AdsService";
import {
  applyHint,
  cellKey,
  computeFinalWord,
  getWordCells,
  isGridCompleted,
  isWordSolved,
  LettersGrid,
  lettersGridFromProgress,
  normalizeFinalWordInput,
  progressFromLetters,
} from "../utils/gridHelpers";
import CrosswordGrid from "../components/CrosswordGrid";
import FinalWordBanner from "../components/FinalWordBanner";
import ClueList from "../components/ClueList";

// l' Interface GridPlayScreenProps qui represente les propriétés attendues par le composant GridPlayScreen.
// Elle inclut l'identifiant de la grille à jouer et une fonction de rappel pour revenir à l'écran précédent.
interface GridPlayScreenProps {
  gridId: string;
  onBack: () => void;
}

/**
 * Le Main screen pour jouer à une grille de mots croisés.
 * Il gère l'état de la grille, les lettres saisies, le mot final et les indices.
 * Il permet à l'utilisateur de saisir des lettres, de demander des indices et de soumettre le mot final.
 * Il affiche également un écran de victoire lorsque la grille est complétée avec succès.
 */
export default function GridPlayScreen({
  gridId,
  onBack,
}: GridPlayScreenProps) {
  const [grid, setGrid] = useState<Grid | null>(null);
  const [letters, setLetters] = useState<LettersGrid>({});
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [hintedByWord, setHintedByWord] = useState<Record<string, number[]>>(
    {},
  );
  const [hintLoadingWordId, setHintLoadingWordId] = useState<string | null>(
    null,
  );
  const [finalWordInput, setFinalWordInput] = useState("");

  // On utilise useEffect pour charger la grille et la progression de l'utilisateur lorsque le composant est monté ou lorsque l'identifiant de la grille change. 
  // On utilise un drapeau `mounted` pour éviter de mettre à jour l'état si le composant est démonté avant que les données ne soient chargées.
  useEffect(() => {
    let mounted = true;
    (async () => {
      const loadedGrid = await gridService.getGridById(gridId);
      const progress = await gridService.getProgress(gridId);
      if (!mounted || !loadedGrid) return;
      setGrid(loadedGrid);
      setLetters(lettersGridFromProgress(loadedGrid, progress));
      setSelectedWordId(loadedGrid.words[0]?.id ?? null);
      setFinalWordInput(progress?.finalWordInput ?? "");
      const hinted: Record<string, number[]> = {};
      if (progress) {
        for (const [wordId, wp] of Object.entries(progress.words)) {
          hinted[wordId] = wp.hintedIndices;
        }
      }
      setHintedByWord(hinted);
    })();
    return () => {
      mounted = false;
    };
  }, [gridId]);

  // On utilise useMemo pour calculer le mot final et l'état de complétion de la grille uniquement lorsque les dépendances changent (grid, letters, finalWordInput). Cela permet d'optimiser les performances en évitant des recalculs inutiles à chaque rendu.
  const finalWord = useMemo(
    () => (grid ? computeFinalWord(grid, letters, finalWordInput) : null),
    [grid, letters, finalWordInput],
  );
  // On utilise useMemo pour déterminer si la grille est complétée en fonction de l'état actuel des lettres et de l'entrée du mot final. La fonction isGridCompleted vérifie si toutes les conditions de complétion sont remplies.
  const completed = useMemo(
    () => (grid ? isGridCompleted(grid, letters, finalWordInput) : false),
    [grid, letters, finalWordInput],
  );

  // Cette fonction crée un mappage des cellules de la grille vers les identifiants des mots qui les occupent. Cela permet de déterminer quels mots se croisent à chaque cellule, ce qui est utile pour gérer les lettres verrouillées et les indices.
  const cellToWordIds = useMemo(() => {
    const map: Record<string, string[]> = {};
    if (!grid) return map;
    for (const word of grid.words) {
      getWordCells(word).forEach(({ row, col }) => {
        const key = cellKey(row, col);
        map[key] = map[key] ? [...map[key], word.id] : [word.id];
      });
    }
    return map;
  }, [grid]);

  // Cette fonction calcule les mots déjà résolus par l'utilisateur. Elle parcourt tous les mots de la grille et vérifie si chacun d'eux est résolu en utilisant la fonction `isWordSolved`. Les identifiants des mots résolus sont stockés dans un ensemble pour un accès rapide.
  const solvedWordIds = useMemo(() => {
    if (!grid) return new Set<string>();
    return new Set(
      grid.words
        .filter((word) => isWordSolved(word, letters))
        .map((word) => word.id),
    );
  }, [grid, letters]);

  const solvedWordRatio = useMemo(() => {
    if (!grid || grid.words.length === 0) return 0;
    return solvedWordIds.size / grid.words.length;
  }, [grid, solvedWordIds]);

  // On décide d'afficher l'indice du mot final si au moins 40% des mots de la grille sont résolus.
  const showFinalWordClue = solvedWordRatio >= 0.4;

  // Cette fonction calcule les indices verrouillés pour chaque mot de la grille. Un indice est verrouillé si la lettre correspondante est fournie par un mot croisé déjà résolu. Cela empêche l'utilisateur de modifier ces lettres.
  const lockedIndicesByWord = useMemo(() => {
    // On crée un objet `locked` qui va contenir les indices verrouillés pour chaque mot de la grille. Si la grille n'est pas encore chargée, on retourne un objet vide.
    const locked: Record<string, number[]> = {};
    if (!grid) return locked;

    // Pour chaque mot de la grille, on vérifie si certaines lettres sont fournies par des mots croisés déjà résolus. Si c'est le cas, on verrouille ces indices pour empêcher l'utilisateur de les modifier.
    for (const word of grid.words) {
      const indices: number[] = [];
      getWordCells(word).forEach(({ row, col }, index) => {
        const key = cellKey(row, col);
        const intersections = cellToWordIds[key] ?? [];
        const providedBySolvedCrossingWord = intersections.some(
          (id) => id !== word.id && solvedWordIds.has(id),
        );
        if (
          providedBySolvedCrossingWord &&
          letters[key] === word.answer[index]
        ) {
          indices.push(index);
        }
      });
      locked[word.id] = indices;
    }

    // On peut également verrouiller les lettres du mot final si elles sont révélées par les mots croisés résolus.
    return locked;
  }, [cellToWordIds, grid, letters, solvedWordIds]);

  // Cette fonction persiste la progression de l'utilisateur en appelant le service de grille locale. Elle prend les lettres actuelles, les indices révélés et l'entrée du mot final, puis soumet la progression calculée.
  const persist = useCallback(
    (
      nextLetters: LettersGrid,
      nextHinted: Record<string, number[]>,
      nextFinalWordInput: string = finalWordInput,
    ) => {
      if (!grid) return;
      gridService.submitProgress(
        progressFromLetters(grid, nextLetters, nextHinted, nextFinalWordInput),
      );
    },
    [finalWordInput, grid],
  );

  // Cette fonction gère la saisie de l'utilisateur pour un mot donné. Elle vérifie si l'index de la lettre est verrouillé (c'est-à-dire fourni par un mot croisé déjà résolu) et, si ce n'est pas le cas, elle met à jour l'état local des lettres et persiste la progression.
  const handleChangeInput = useCallback(
    (word: WordEntry, index: number, letter: string) => {
      if (!grid) return;
      const lockedIndices = lockedIndicesByWord[word.id] ?? [];
      if (lockedIndices.includes(index)) return;
      const cells = getWordCells(word);
      setLetters((prev) => {
        const next = { ...prev };
        const target = cells[index];
        if (!target) return prev;
        const key = cellKey(target.row, target.col);
        if (letter) {
          next[key] = letter.toUpperCase().slice(-1);
        } else {
          delete next[key];
        }
        persist(next, hintedByWord);
        return next;
      });
    },
    [grid, hintedByWord, persist],
  );
  // Cette fonction gère la demande d'indice pour un mot donné. Elle affiche une publicité récompensée et, si l'utilisateur la regarde, elle révèle une lettre du mot et met à jour l'état local ainsi que la progression persistée.
  const handleRequestHint = useCallback(
    async (word: WordEntry) => {
      setHintLoadingWordId(word.id);
      await adsService.showRewardedAd(() => {
        setLetters((prev) => {
          const cells = getWordCells(word);
          const revealedIndex = cells.findIndex(
            ({ row, col }, i) =>
              (prev[cellKey(row, col)] ?? "") !== word.answer[i],
          );
          // Si aucun indice n'est disponible, on ne fait rien.
          const next = applyHint(word, prev);
          if (revealedIndex !== -1) {
            setHintedByWord((prevHinted) => {
              const existing = prevHinted[word.id] ?? [];
              const nextHinted = {
                ...prevHinted,
                [word.id]: existing.includes(revealedIndex)
                  ? existing
                  : [...existing, revealedIndex],
              };
              persist(next, nextHinted);
              return nextHinted;
            });
          }
          return next;
        });
      });
      setHintLoadingWordId(null);
    },
    [persist],
  );

  // Cette fonction gère la saisie de l'utilisateur pour le mot final. Elle normalise l'entrée, limite sa longueur à celle de la réponse attendue et met à jour l'état local ainsi que la progression persistée.
  const handleFinalWordInput = useCallback(
    (text: string) => {
      if (!grid || !finalWord) return;
      const normalized = normalizeFinalWordInput(text).slice(
        0,
        finalWord.answer.length,
      );
      setFinalWordInput(normalized);
      persist(letters, hintedByWord, normalized);
    },
    [finalWord, grid, hintedByWord, letters, persist],
  );

  // Si la grille ou le mot final n'est pas encore chargé, on affiche un message de chargement.
  if (!grid || !finalWord) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.loading}>Chargement...</Text>
      </SafeAreaView>
    );
  }

  return (
    // Le SafeAreaView est utilisé pour s'assurer que le contenu de l'écran est affiché correctement sur les appareils avec des encoches ou des zones d'affichage spéciales.
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={onBack}>
          <Text style={styles.backButton}>{"‹ Grilles"}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{grid.title}</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Le ScrollView horizontal pour la grille sert à permettre le défilement horizontal lorsque la grille est plus large que l'écran. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator
        style={styles.gridScroll}
      >
        <CrosswordGrid
          grid={grid}
          letters={letters}
          selectedWordId={selectedWordId}
        />
      </ScrollView>

      {/* Le FinalWordBanner affiche la bannière pour le mot final. */}
      <FinalWordBanner
        finalWord={finalWord}
        finalWordInput={finalWordInput}
        onChangeFinalWordInput={handleFinalWordInput}
        showFinalWordClue={showFinalWordClue}
        finalWordClue={grid.finalWord?.clue ?? grid.finalWordClue}
      />

      {/* La ClueList affiche la liste des indices pour les mots de la grille. */}
      <ClueList
        words={grid.words}
        letters={letters}
        selectedWordId={selectedWordId}
        onSelectWord={setSelectedWordId}
        onChangeInput={handleChangeInput}
        onRequestHint={handleRequestHint}
        hintLoadingWordId={hintLoadingWordId}
        lockedIndicesByWord={lockedIndicesByWord}
      />

      {/* La Modal affiche l'overlay de victoire lorsque la grille est complétée. */}
      <Modal visible={completed} animationType="fade" transparent>
        <View style={styles.victoryOverlay}>
          <View style={styles.victoryCard}>
            <Text style={styles.victoryTitle}>🎉 Bravo !</Text>
            <Text style={styles.victoryWord}>{finalWord.answer}</Text>
            <Text style={styles.victorySubtitle}>
              Grille terminée avec succès
            </Text>
            <Pressable style={styles.victoryButton} onPress={onBack}>
              <Text style={styles.victoryButtonText}>Retour aux grilles</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Styles pour le composant GridPlayScreen et ses sous-composants.
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff",
  },
  loading: {
    textAlign: "center",
    marginTop: 32,
    color: "#666",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backButton: {
    fontSize: 16,
    color: "#3366cc",
    width: 60,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#222",
  },
  gridScroll: {
    maxHeight: 320,
    paddingVertical: 12,
  },
  victoryOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  victoryCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    width: "80%",
  },
  victoryTitle: {
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 12,
  },
  victoryWord: {
    fontSize: 28,
    fontWeight: "900",
    color: "#d33",
    letterSpacing: 2,
    marginBottom: 8,
  },
  victorySubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
  },
  victoryButton: {
    backgroundColor: "#3366cc",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  victoryButtonText: {
    color: "#fff",
    fontWeight: "700",
  },
});
