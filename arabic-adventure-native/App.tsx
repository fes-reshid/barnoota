import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { FullVersionProvider } from './src/state/FullVersionContext';
import { ProfileProvider } from './src/state/ProfileContext';
import { ZoomProvider } from './src/zoom';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <ZoomProvider>
        <FullVersionProvider>
          <ProfileProvider>
            <NavigationContainer>
              <RootNavigator />
            </NavigationContainer>
          </ProfileProvider>
        </FullVersionProvider>
      </ZoomProvider>
    </SafeAreaProvider>
  );
}
