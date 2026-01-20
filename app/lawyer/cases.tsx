import WebViewScreen from "@/components/WebViewScreen";
import { useTheme } from "@/contexts/ThemeContext";
import { FRONTEND_URL } from "@/utils/apiConfig";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function LawyerCases() {
  const { colors } = useTheme();
  // Use state to force re-render with new timestamp on each focus
  const [key, setKey] = useState(Date.now());

  // Update key (and thus URL) every time the screen is focused
  useFocusEffect(
    useCallback(() => {
      setKey(Date.now());
    }, []),
  );

  const webUrl = `${FRONTEND_URL}/lawyer/cases?mobile=true&hideNav=true&t=${key}`;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <WebViewScreen
        key={key}
        url={webUrl}
        title="قضاياي"
        showHeader={false}
        customStyles={styles.floatingButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20, // تقليل من 40 إلى 20 لأن WebViewScreen أصبح عنده paddingTop: 30
  },
  floatingButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    top: 35, // رفع زر الرجوع لفوق
  },
});
