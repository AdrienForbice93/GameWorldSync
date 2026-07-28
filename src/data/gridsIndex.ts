import grid001 from './grids/grid-001.json';
import grid002 from './grids/grid-002.json';
import { Grid } from '../types/grid';

/**
 * Registre central de chaque grille incluse localement. Ajoutez une nouvelle entrée ici (et
 * un fichier JSON correspondant dans `src/data/grids`) pour rendre une nouvelle grille disponible dans
 * l'application - voir le README pour le guide complet "ajouter une grille".
 */
const gridsIndex: Grid[] = [grid001 as Grid, grid002 as Grid];

export default gridsIndex;
