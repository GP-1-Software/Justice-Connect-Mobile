import WebViewScreen from '@/components/WebViewScreen';
import { API_BASE_URL } from '@/utils/apiConfig';
import { StyleSheet, View } from 'react-native';

export default function LawyerCases() {
  const webUrl = API_BASE_URL.replace(':5000', ':3000') + '/lawyer/cases?mobile=true&hideNav=true';
  
  return (
    <View style={styles.container}>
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
    paddingTop: 40,
  },
  floatingButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
});
