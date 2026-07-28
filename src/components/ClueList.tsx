import React, { useRef } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { WordEntry } from "../types/grid";
import { getWordInput, isWordSolved, LettersGrid } from "../utils/gridHelpers";

//  l' Interface ClueListProps qui represente les propriétés attendues par le composant ClueList.
// Elle inclut un tableau de mots, une grille de lettres, l'identifiant du mot sélectionné, des fonctions pour gérer la sélection de mots, la modification des entrées et la demande d'indices, ainsi que des informations sur les indices verrouillés pour chaque mot.
interface ClueListProps {
  words: WordEntry[];
  letters: LettersGrid;
  selectedWordId: string | null;
  onSelectWord: (wordId: string) => void;
  onChangeInput: (word: WordEntry, index: number, letter: string) => void;
  onRequestHint: (word: WordEntry) => void;
  hintLoadingWordId: string | null;
  lockedIndicesByWord: Record<string, number[]>;
}

//  l' Interface LetterSlotsInputProps qui represente les propriétés attendues par le composant LetterSlotsInput.
// Elle inclut un mot, un tableau de valeurs représentant les lettres saisies, un tableau d'indices verrouillés et une fonction pour gérer la modification des lettres.
interface LetterSlotsInputProps {
  word: WordEntry;
  value: string[];
  lockedIndices: number[];
  onChangeLetter: (index: number, letter: string) => void;
}

// Composant fonctionnel LetterSlotsInput qui rend une ligne d'entrées de lettres pour un mot donné. 
// Il utilise des références pour gérer le focus des entrées et permet la saisie de lettres, la suppression avec la touche "Backspace" et le verrouillage des indices spécifiés.
function LetterSlotsInput({
  word,
  value,
  lockedIndices,
  onChangeLetter,
}: LetterSlotsInputProps) {
  const inputRefs = useRef<Array<TextInput | null>>([]);

  // elle retourne une vue contenant une ligne d'entrées de lettres pour le mot donné.
  // Chaque entrée est un TextInput qui permet à l'utilisateur de saisir une lettre. Les entrées verrouillées sont stylisées différemment et ne peuvent pas être modifiées.
  // Lorsqu'une lettre est saisie, la fonction onChangeLetter est appelée pour mettre à jour la valeur correspondante. Si l'utilisateur appuie sur "Backspace", la lettre précédente est effacée et le focus est déplacé vers l'entrée précédente si nécessaire.
  return (
    <View style={styles.letterSlotsRow}>
      {Array.from({ length: word.length }, (_, index) => {
        const current = value[index] ?? "";
        const isLocked = lockedIndices.includes(index);
        return (
          <TextInput
            key={`${word.id}-${index}`}
            ref={(ref) => {
              inputRefs.current[index] = ref;
            }}
            style={[styles.letterSlot, isLocked && styles.letterSlotLocked]}
            value={current}
            onChangeText={(text) => {
              if (isLocked) return;
              const letter = text.slice(-1).toUpperCase();
              onChangeLetter(index, letter);
              if (letter && index < word.length - 1) {
                inputRefs.current[index + 1]?.focus();
              }
            }}
            onKeyPress={({ nativeEvent }) => {
              if (isLocked) return;
              if (nativeEvent.key === "Backspace") {
                if (!current && index > 0) {
                  const previousIndex = index - 1;
                  const previousIsLocked =
                    lockedIndices.includes(previousIndex);
                  if (previousIsLocked) return;
                  onChangeLetter(previousIndex, "");
                  inputRefs.current[previousIndex]?.focus();
                } else {
                  onChangeLetter(index, "");
                }
              }
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={1}
            textAlign="center"
            editable={!isLocked}
          />
        );
      })}
    </View>
  );
}

/**
 * Liste des indices pour les mots du jeu.
 * Chaque indice est affiché avec son numéro et sa direction (horizontal ou vertical).
 * Lorsqu'un indice est sélectionné, un champ d'entrée de lettres est affiché pour permettre à l'utilisateur de saisir la réponse.
 * Un bouton d'indice est également disponible pour demander un indice supplémentaire.
 */
export default function ClueList({
  words,
  letters,
  selectedWordId,
  onSelectWord,
  onChangeInput,
  onRequestHint,
  hintLoadingWordId,
  lockedIndicesByWord,
}: ClueListProps) {
  return (
    <FlatList
      data={words}
      keyExtractor={(w) => w.id}
      style={styles.list}
      renderItem={({ item: word }) => {
        const solved = isWordSolved(word, letters);
        const input = getWordInput(word, letters);
        const isSelected = selectedWordId === word.id;
        return (
          <Pressable
            onPress={() => onSelectWord(word.id)}
            style={[
              styles.clueRow,
              isSelected && styles.clueRowSelected,
              solved && styles.clueRowSolved,
            ]}
          >
            <View style={styles.clueTextWrapper}>
              <Text style={styles.clueNumber}>
                {word.number}
                {word.direction === "horizontal" ? "H" : "V"}
              </Text>
              <Text style={[styles.clueText, solved && styles.clueTextSolved]}>
                {word.clue}
              </Text>
            </View>
            {isSelected && !solved && (
              <View style={styles.inputRow}>
                <LetterSlotsInput
                  word={word}
                  value={input}
                  lockedIndices={lockedIndicesByWord[word.id] ?? []}
                  onChangeLetter={(index, letter) =>
                    onChangeInput(word, index, letter)
                  }
                />
                <Pressable
                  style={styles.hintButton}
                  onPress={() => onRequestHint(word)}
                  disabled={hintLoadingWordId === word.id}
                >
                  <Text style={styles.hintButtonText}>
                    {hintLoadingWordId === word.id ? "..." : "🔒 INDICE"}
                  </Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        );
      }}
    />
  );
}

// Styles pour le composant ClueList et ses sous-composants.
const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  clueRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ff0000",
  },
  clueRowSelected: {
    backgroundColor: "#eef6ff",
  },
  clueRowSolved: {
    backgroundColor: "#eafaea",
  },
  clueTextWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  clueNumber: {
    fontWeight: "700",
    marginRight: 8,
    color: "#555",
    width: 28,
  },
  clueText: {
    flex: 1,
    fontSize: 14,
    color: "#222",
  },
  clueTextSolved: {
    color: "#2a8f2a",
    textDecorationLine: "line-through",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 16,
    letterSpacing: 2,
    marginRight: 8,
  },
  letterSlotsRow: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    marginRight: 8,
  },
  letterSlot: {
    width: 34,
    height: 40,
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 6,
    marginRight: 6,
    marginBottom: 6,
    fontSize: 18,
    fontWeight: "700",
    color: "#222",
    backgroundColor: "#fff",
  },
  letterSlotLocked: {
    backgroundColor: "#eafaea",
    borderColor: "#2a8f2a",
    color: "#2a8f2a",
  },
  hintButton: {
    backgroundColor: "#ffb100",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
  },
  hintButtonText: {
    color: "#3a2600",
    fontWeight: "700",
    fontSize: 12,
  },
});
