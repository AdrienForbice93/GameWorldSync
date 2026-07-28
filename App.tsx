import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import GridPlayScreen from './src/screens/GridPlayScreen';

/**
 * Routeur minimal au niveau de l'application. Avec seulement deux écrans, un simple changement d'état
 * évite d'intégrer une bibliothèque de navigation complète pour cette structure - vous pouvez passer à
 * React Navigation plus tard si d'autres écrans sont ajoutés.
 */
export default function App() {
  const [selectedGridId, setSelectedGridId] = useState<string | null>(null);

  return (
    <>
      {selectedGridId ? (
        <GridPlayScreen gridId={selectedGridId} onBack={() => setSelectedGridId(null)} />
      ) : (
        <HomeScreen onSelectGrid={setSelectedGridId} />
      )}
      <StatusBar style="auto" />
    </>
  );
}
