import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const [loading, setLoading] = useState(true);
  const [redirectPath, setRedirectPath] = useState<any>('/home');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        const userType = user.user_type || user.role;
        
        if (userType === 'client') {
          setRedirectPath('/client/dashboard');
        } else if (userType === 'lawyer') {
          setRedirectPath('/lawyer/dashboard');
        } else if (userType === 'admin' || userType === 'super_admin') {
          setRedirectPath('/admin/dashboard');
        } else if (userType === 'court_clerk') {
          setRedirectPath('/court-clerk/dashboard');
        } else {
          setRedirectPath('/home');
        }
      } else {
        setRedirectPath('/home');
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      setRedirectPath('/home');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return <Redirect href={redirectPath} />;
}
