import { Stack } from 'expo-router';

export default function ClientLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="cases" />
      <Stack.Screen name="create-case" />
      <Stack.Screen name="appointments" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="search-lawyers" />
      <Stack.Screen name="support" />
      <Stack.Screen name="justice-ai" />
      <Stack.Screen name="legislation" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="court-fees" />
      <Stack.Screen name="invoices" />
    </Stack>
  );
}
