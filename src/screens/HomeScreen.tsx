// Ce fichier est le point d'entrée de l'application, affichant la liste des grilles disponibles et permettant à l'utilisateur d'en sélectionner une pour jouer.
// Il utilise le service `GridService` pour récupérer les grilles, ce qui permet de changer facilement la source des données (par exemple, passer d'un stockage local à un backend distant) sans modifier l'interface utilisateur.

import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Grid } from '../types/grid';
import { gridService } from '../services/LocalGridService';

interface HomeScreenProps {
  onSelectGrid: (gridId: string) => void;
}

/**
 * Lists every grid available to play, loaded through `GridService` (never
 * directly from the JSON files) so the source of the data stays swappable.
 */
export default function HomeScreen({ onSelectGrid }: HomeScreenProps) {
  const [grids, setGrids] = useState<Grid[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    gridService.getGrids().then((result) => {
      if (mounted) {
        setGrids(result);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.title}>GameWorldSync</Text>
      <Text style={styles.subtitle}>Choisis une grille de mots croisés</Text>
      {loading ? (
        <Text style={styles.loading}>Chargement...</Text>
      ) : (
        <FlatList
          data={grids}
          keyExtractor={(g) => g.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => onSelectGrid(item.id)}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardTheme}>{item.theme}</Text>
              <Text style={styles.cardMeta}>{item.words.length} mots à trouver</Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 16,
    color: '#111',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  loading: {
    textAlign: 'center',
    marginTop: 32,
    color: '#666',
  },
  list: {
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#f4f6ff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
  },
  cardTheme: {
    fontSize: 13,
    color: '#5566cc',
    marginTop: 2,
  },
  cardMeta: {
    fontSize: 12,
    color: '#888',
    marginTop: 6,
  },
});
