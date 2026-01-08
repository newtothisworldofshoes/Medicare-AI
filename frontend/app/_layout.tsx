import { Stack } from 'expo-router';
import { View } from 'react-native';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2196F3',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="index" 
        options={{ 
          title: 'MedGuide AI',
          headerShown: true
        }} 
      />
      <Stack.Screen 
        name="medicine-detail" 
        options={{ 
          title: 'Medicine Information',
          headerShown: true
        }} 
      />
      <Stack.Screen 
        name="symptom-analysis" 
        options={{ 
          title: 'Symptom Analysis',
          headerShown: true
        }} 
      />
      <Stack.Screen 
        name="history" 
        options={{ 
          title: 'Search History',
          headerShown: true
        }} 
      />
      <Stack.Screen 
        name="bookmarks" 
        options={{ 
          title: 'Bookmarked Medicines',
          headerShown: true
        }} 
      />
    </Stack>
  );
}