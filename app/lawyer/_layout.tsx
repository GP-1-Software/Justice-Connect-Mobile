import { Stack } from 'expo-router';

export default function LawyerLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="appointments" />
      <Stack.Screen name="cases" />
      <Stack.Screen name="file-case" />
      <Stack.Screen name="file-case-native" />
      <Stack.Screen name="invoices" />
      <Stack.Screen name="create-invoice" />
      <Stack.Screen name="messages" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="justice-ai" />
      <Stack.Screen name="legislation" />
      <Stack.Screen name="support" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="chat/[conversationId]" />
    </Stack>
  );
}
