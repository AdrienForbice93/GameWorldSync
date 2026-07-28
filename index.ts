import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent appelle AppRegistry.registerComponent('main', () => App);
// Il garantit également que, que vous chargiez l'application dans Expo Go ou dans une version native,
// l'environnement est configuré correctement.
registerRootComponent(App);
