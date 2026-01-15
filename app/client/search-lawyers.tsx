import WebViewScreen from '@/components/WebViewScreen';
import { CLIENT_ROUTES, getWebViewUrl } from '@/config/webview.config';
import { useTheme } from '@/contexts/ThemeContext';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export default function SearchLawyers() {
  const { colors } = useTheme();
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <WebViewScreen 
        url={getWebViewUrl(CLIENT_ROUTES.SEARCH_LAWYERS)}
        title="Search Lawyers"
        showHeader={false}
        enableWebNavigation={true}
        customStyles={styles.floatingButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20, // تنزيل أول div لتحت
  },
  floatingButton: {
    top: 35, // رفع زر الرجوع لفوق
  },
});
