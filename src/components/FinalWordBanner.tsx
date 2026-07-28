import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { FinalWord } from "../types/grid";

interface FinalWordBannerProps {
  finalWord: FinalWord;
  finalWordInput: string;
  onChangeFinalWordInput: (text: string) => void;
  showFinalWordClue: boolean;
  finalWordClue?: string;
}

/**
 * Le Display du mot final.
 * Il affiche les lettres du mot final, avec un style différent pour les lettres révélées et non révélées. 
 * Il inclut également un champ d'entrée pour que l'utilisateur puisse saisir le mot final, ainsi qu'un indice facultatif pour aider à deviner le mot.
 */
export default function FinalWordBanner({
  finalWord,
  finalWordInput,
  onChangeFinalWordInput,
  showFinalWordClue,
  finalWordClue,
}: FinalWordBannerProps) {
  const clueText =
    finalWordClue?.trim() || "Question du mot final: trouve le mot secret.";

  // elle retourne une vue contenant le mot final, avec les lettres révélées et non révélées stylisées différemment.
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Mot final</Text>
      <View style={styles.tiles}>
        {finalWord.letters.map((l) => (
          <View
            key={`${l.wordId}-${l.position}`}
            style={[styles.tile, l.revealed && styles.tileRevealed]}
          >
            <Text style={styles.tileLetter}>{l.revealed ? l.letter : ""}</Text>
          </View>
        ))}
      </View>

      {showFinalWordClue && <Text style={styles.clue}>{clueText}</Text>}

      <TextInput
        style={styles.input}
        value={finalWordInput}
        onChangeText={onChangeFinalWordInput}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={finalWord.answer.length}
        placeholder={"_".repeat(finalWord.answer.length)}
      />
    </View>
  );
}

// Styles pour le composant FinalWordBanner et ses sous-composants.
const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    alignItems: "center",
  },
  label: {
    fontSize: 12,
    color: "#666",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 8,
  },
  tile: {
    width: 28,
    height: 32,
    marginHorizontal: 2,
    marginVertical: 2,
    borderWidth: 1,
    borderColor: "#d33",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff0f0",
  },
  tileRevealed: {
    backgroundColor: "#d33",
  },
  tileLetter: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  clue: {
    fontSize: 13,
    color: "#444",
    marginBottom: 8,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  input: {
    width: "88%",
    borderWidth: 1,
    borderColor: "#bbb",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
    letterSpacing: 2,
    textAlign: "center",
  },
});
