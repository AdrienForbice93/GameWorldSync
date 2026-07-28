# GameWorldSync

Jeu mobile de mots croisés à thème **jeux vidéo** : remplissez les mots grâce
aux indices, dévoilez petit à petit un **mot final** caché puis validez la
grille en le complétant. Débloquez des lettres indices en regardant une pub
récompensée quand vous êtes bloqué.

## Stack technique

- [Expo](https://expo.dev/) + React Native, en TypeScript
- Aucun backend pour le moment : les grilles sont des fichiers JSON embarqués
  dans l'app (`src/data/grids/*.json`)
- Persistance locale de la progression via `@react-native-async-storage/async-storage`

## Lancer le projet

```bash
npm install
npx expo start
```

Puis scannez le QR code avec l'app **Expo Go** (Android/iOS), ou appuyez sur
`a` / `i` dans le terminal pour lancer un émulateur Android / simulateur iOS.

Vérification rapide sans lancer de simulateur :

```bash
npx tsc --noEmit        # vérifie les types
npx expo export --platform android   # vérifie que le bundle compile
```

## Architecture

```
src/
  types/grid.ts        Types du domaine : Grid, WordEntry, FinalWord, progression
  data/
    grids/*.json        Grilles embarquées (une grille = un fichier JSON)
    gridsIndex.ts        Registre de toutes les grilles disponibles
  services/
    GridService.ts        Interface : getGrids, getGridById, getProgress, submitProgress
    LocalGridService.ts    Implémentation locale (JSON + AsyncStorage)
    AdsService.ts          Interface + implémentation mock (showRewardedAd, showInterstitial)
  utils/gridHelpers.ts  Logique pure : construction de la matrice de la grille,
                         calcul du mot final, application d'un indice, etc.
  components/
    CrosswordGrid.tsx    Rendu visuel de la grille (cases noires/blanches, cases du mot final en évidence)
    FinalWordBanner.tsx  Bandeau du mot final en bas de l'écran
    ClueList.tsx         Liste des indices + saisie + bouton "🔒 INDICE"
  screens/
    HomeScreen.tsx       Liste des grilles disponibles
    GridPlayScreen.tsx   Écran de jeu : saisie, validation, mot final, victoire
```

### Pourquoi une couche `GridService` / `AdsService` ?

Toute l'UI et la logique de jeu passent exclusivement par les interfaces
`GridService` et `AdsService` (jamais par les fichiers JSON ou par un SDK de
pub directement). Cela permet de brancher plus tard un vrai backend (probable
: **Supabase**) ou un vrai SDK de pub (**react-native-google-mobile-ads**)
sans réécrire ni les écrans, ni les composants : il suffira d'écrire une
nouvelle classe qui implémente l'interface et de changer la ligne du
singleton (`export const gridService: GridService = new SupabaseGridService();`).

### Modèle de données

- `Grid` : une grille = dimensions (`rows`/`cols`) + liste de `WordEntry`.
- `WordEntry` : un mot placé sur la grille (numéro, direction, position de
  départ, longueur, solution, indice). Chaque mot peut désigner, via
  `finalLetterIndex` / `finalWordPosition`, la lettre qu'il fournit au mot
  final et la position de cette lettre dans ce mot final.
- `FinalWord` : **dérivé au runtime** (jamais stocké tel quel) à partir des
  lettres actuellement saisies dans la grille, via `computeFinalWord()`
  dans `gridHelpers.ts`. Une lettre du mot final est révélée dès que la
  bonne lettre a été saisie dans la case correspondante (que ce soit en
  résolvant le mot ou via un indice publicitaire).
- La progression (`GridProgress`) est stockée par mot (lettres saisies,
  résolu ou non, indices utilisés) et persistée localement via
  `AsyncStorage`.

- Toujours en réfléxion sur la finalité de la Bases de données (**Supabase** me semble etre la solution).

## Prochaines étapes suggérées

- Brancher un vrai SDK de pub (`react-native-google-mobile-ads`) derrière
  `AdsService`, avec bannières + interstitiels + rewarded ads réels.
- Brancher un backend (Supabase pressenti) derrière `GridService` pour
  synchroniser la progression entre appareils et livrer de nouvelles grilles
  sans mise à jour de l'app.
- Ajouter davantage de grilles (et éventuellement un système de
  packs/thèmes : rétro, FPS, RPG, esport...).
- Finaliser le thème visuel / design (actuellement une UI fonctionnelle mais
  minimaliste).
