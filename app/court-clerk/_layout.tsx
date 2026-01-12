import { useTheme } from '@/contexts/ThemeContext';
import { Stack } from 'expo-router';

export default function CourtClerkLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        headerShown: false,
      }}
    >
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="filings" />
      <Stack.Screen name="documents" />
      <Stack.Screen name="schedule" />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
