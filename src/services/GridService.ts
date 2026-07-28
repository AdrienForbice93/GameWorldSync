import { Grid, GridProgress } from '../types/grid';

/**
 * L' abstraction de service pour la gestion des grilles et de la progression du joueur. 
 * Cette interface définit les méthodes nécessaires pour récupérer les grilles disponibles, obtenir une grille spécifique par son identifiant, 
 * charger la progression sauvegardée d'une grille et soumettre la progression actuelle du joueur.
 */
export interface GridService {
  /** Retourne la liste des grilles disponibles pour jouer (les métadonnées seulement suffisent). */
  getGrids(): Promise<Grid[]>;
  /** Retourne une grille spécifique par son identifiant, ou null si elle n'existe pas. */
  getGridById(id: string): Promise<Grid | null>;
  /** Charge la progression sauvegardée d'une grille, ou null si aucune n'existe. */
  getProgress(gridId: string): Promise<GridProgress | null>;
  /** Sauvegarde la progression actuelle du joueur pour une grille. */
  submitProgress(progress: GridProgress): Promise<void>;
}
