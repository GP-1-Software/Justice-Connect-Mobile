import WebViewScreen from '@/components/WebViewScreen';
import { useTheme } from '@/contexts/ThemeContext';
import { API_BASE_URL } from '@/utils/apiConfig';
import { StyleSheet, View } from 'react-native';

export default function LawyerCases() {
  const { colors } = useTheme();
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/lawyer/cases?mobile=true&hideNav=true';
  
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <WebViewScreen 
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
