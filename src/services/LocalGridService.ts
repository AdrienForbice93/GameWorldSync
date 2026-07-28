import AsyncStorage from '@react-native-async-storage/async-storage';
import { Grid, GridProgress } from '../types/grid';
import { GridService } from './GridService';
import gridsIndex from '../data/gridsIndex';

const PROGRESS_KEY_PREFIX = '@gameworldsync/progress/';

/**
 * Implémentation locale du service de gestion des grilles et de la progression du joueur.
 * Cette classe utilise le stockage local (AsyncStorage) pour sauvegarder et récupérer la progression du joueur pour chaque grille.
 * Elle fournit des méthodes pour obtenir la liste des grilles disponibles, récupérer une grille spécifique par son identifiant,
 * charger la progression sauvegardée d'une grille et soumettre la progression actuelle du joueur.
 */
export class LocalGridService implements GridService {
  async getGrids(): Promise<Grid[]> {
    return gridsIndex;
  }

  // Récupère une grille spécifique par son identifiant. Si la grille n'existe pas, retourne null.
  async getGridById(id: string): Promise<Grid | null> {
    return gridsIndex.find((grid) => grid.id === id) ?? null;
  }

  // Charge la progression sauvegardée d'une grille à partir du stockage local. Si aucune progression n'existe, retourne null.
  async getProgress(gridId: string): Promise<GridProgress | null> {
    try {
      const raw = await AsyncStorage.getItem(PROGRESS_KEY_PREFIX + gridId);
      return raw ? (JSON.parse(raw) as GridProgress) : null;
    } catch {
      return null;
    }
  }

  // Sauvegarde la progression actuelle du joueur pour une grille dans le stockage local.
  async submitProgress(progress: GridProgress): Promise<void> {
    await AsyncStorage.setItem(
      PROGRESS_KEY_PREFIX + progress.gridId,
      JSON.stringify(progress)
    );
  }
}

/**
 * Instance unique du service de gestion des grilles utilisé dans l'application.
 * Actuellement, il s'agit d'une instance de LocalGridService pour le développement et les tests.
 * Dans une version de production, cette instance pourrait être remplacée par une implémentation réelle intégrant un backend ou un service cloud.
 */
export const gridService: GridService = new LocalGridService();
