/**
 * L' abstraction de service pour la gestion des publicités dans l'application.
 * Cette interface définit les méthodes nécessaires pour afficher des publicités récompensées et des publicités interstitielles.
 * Les publicités récompensées permettent aux utilisateurs de gagner des récompenses (par exemple, un indice de lettre) après avoir regardé la publicité en entier.
 * Les publicités interstitielles sont des publicités plein écran affichées entre deux grilles ou à d'autres moments appropriés.
 */
export interface AdsService {
  /**
   * Montre une publicité récompensée à l'utilisateur. Une fois que l'utilisateur a regardé la publicité en entier, la fonction `onReward` est appelée pour accorder la récompense.
   * @param onReward - Fonction de rappel appelée lorsque l'utilisateur a regardé la publicité en entier et mérite la récompense.
   * @returns Une promesse qui se résout une fois que la publicité a été affichée et que la récompense a été accordée.
   */
  showRewardedAd(onReward: () => void): Promise<void>;
  /** Montre une publicité interstitielle plein écran, par exemple entre deux grilles. */
  showInterstitial(): Promise<void>;
}

/**
 * Temporaire implémentation de service de publicité pour le développement et les tests. 
 * Cette classe simule l'affichage des publicités en utilisant des délais artificiels, sans intégrer de véritable SDK publicitaire.
 * Elle est utile pour tester le flux de l'application sans dépendre d'un service publicitaire réel.
 */
export class MockAdsService implements AdsService {
  async showRewardedAd(onReward: () => void): Promise<void> {
    await delay(600);
    onReward();
  }

  // Simule l'affichage d'une publicité interstitielle avec un délai artificiel.
  async showInterstitial(): Promise<void> {
    await delay(300);
  }
}
// Fonction utilitaire pour créer un délai artificiel, utilisée pour simuler le temps d'affichage des publicités dans le MockAdsService.
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * L' instance unique du service de publicité utilisé dans l'application.
 * Actuellement, il s'agit d'une instance de MockAdsService pour le développement et les tests.
 * Dans une version de production, cette instance pourrait être remplacée par une implémentation réelle intégrant un SDK publicitaire.
 */
export const adsService: AdsService = new MockAdsService();
