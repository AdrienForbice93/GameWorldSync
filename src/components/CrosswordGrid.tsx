import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Grid } from '../types/grid';
import { buildGridMatrix, cellKey, LettersGrid } from '../utils/gridHelpers';

const CELL_SIZE = 28;

interface CrosswordGridProps {
  grid: Grid;
  letters: LettersGrid;
  /** L'identifiant du mot actuellement sélectionné/en cours de réponse, pour la mise en surbrillance. */
  selectedWordId?: string | null;
}

/**
 * Rendu de la grille de mots croisés. 
 * Chaque cellule est représentée par une vue, avec des styles différents pour les cellules actives, inactives, finales et sélectionnées. 
 * Les lettres saisies sont affichées dans les cellules correspondantes.
 */
export default function CrosswordGrid({ grid, letters, selectedWordId }: CrosswordGridProps) {
  const matrix = useMemo(() => buildGridMatrix(grid), [grid]);

  // elle retourne une vue contenant la grille de mots croisés. 
  // Chaque ligne de la grille est représentée par une vue contenant les cellules correspondantes. 
  // Les cellules inactives sont stylisées différemment des cellules actives, et les cellules finales et sélectionnées ont également des styles spécifiques. 
  // Les lettres saisies sont affichées dans les cellules correspondantes.
  return (
    <View style={styles.gridContainer}>
      {matrix.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cell) => {
            if (!cell.active) {
              return <View key={cell.col} style={[styles.cell, styles.inactiveCell]} />;
            }
            const isSelected = !!selectedWordId && cell.wordIds.includes(selectedWordId);
            const letter = letters[cellKey(cell.row, cell.col)] ?? '';
            return (
              <View
                key={cell.col}
                style={[
                  styles.cell,
                  styles.activeCell,
                  cell.isFinalWordCell && styles.finalWordCell,
                  isSelected && styles.selectedCell,
                ]}
              >
                {cell.number !== undefined && <Text style={styles.numberLabel}>{cell.number}</Text>}
                <Text style={styles.letter}>{letter}</Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Styles pour le composant CrosswordGrid et ses sous-composants.
const styles = StyleSheet.create({
  gridContainer: {
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveCell: {
    backgroundColor: 'transparent',
  },
  activeCell: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#333',
  },
  finalWordCell: {
    backgroundColor: '#ffd1d1',
  },
  selectedCell: {
    backgroundColor: '#cfe8ff',
  },
  numberLabel: {
    position: 'absolute',
    top: 1,
    left: 2,
    fontSize: 8,
    color: '#666',
  },
  letter: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
});
