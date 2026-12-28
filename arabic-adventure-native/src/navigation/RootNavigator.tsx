import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import CertificateScreen from '../screens/CertificateScreen';
import HomeScreen from '../screens/HomeScreen';
import LessonScreen from '../screens/LessonScreen';
import MapScreen from '../screens/MapScreen';
import ParentDashboardScreen from '../screens/ParentDashboardScreen';
import ParentGateScreen from '../screens/ParentGateScreen';
import RewardScreen from '../screens/RewardScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import { useProfileStore } from '../state/ProfileContext';
import { C } from '../theme';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { loading, profile } = useProfileStore();
  if (loading) return <View style={styles.loading}><ActivityIndicator size="large" color={C.leaf} /></View>;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {profile ? (
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Map" component={MapScreen} />
          <Stack.Screen name="Lesson" component={LessonScreen} />
          <Stack.Screen name="Reward" component={RewardScreen} />
          <Stack.Screen name="Certificate" component={CertificateScreen} />
          <Stack.Screen name="ParentGate" component={ParentGateScreen} />
          <Stack.Screen name="ParentDashboard" component={ParentDashboardScreen} />
        </>
      ) : <Stack.Screen name="Welcome" component={WelcomeScreen} />}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.page },
});
