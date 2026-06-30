import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Import Screens & Dashboards
import LoginScreen from './src/screens/LoginScreen';
import SkeletonLoaderScreen from './src/screens/SkeletonLoaderScreen';
import SalesAssociateDashboard from './src/leads/sales_associate/SalesAssociateDashboard';
import AdminDashboard from './src/leads/admin/AdminDashboard';

const COLORS = {
  bg: '#08090E',
  text: '#F3F4F6',
};

function App() {
  return (
    <SafeAreaProvider>
      <AppWrapper />
    </SafeAreaProvider>
  );
}

function AppWrapper() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [appReady, setAppReady] = useState(false);

  // Load persisted session on mount
  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const savedToken = await AsyncStorage.getItem('crm_token');
        const savedUserStr = await AsyncStorage.getItem('crm_user');
        if (savedToken && savedUserStr) {
          const savedUser = JSON.parse(savedUserStr);
          
          // Verify token validity by calling /me
          const config = {
            headers: {
              'Authorization': `Bearer ${savedToken}`,
              'X-Tenant-ID': String(savedUser.tenant_id || 1)
            }
          };
          
          const response = await axios.get('https://workforce.sarsspl.com/api/me', config);
          if (response.data && response.data.success) {
            setToken(savedToken);
            setUser(response.data.user || savedUser);
          } else {
            // Token expired or invalid
            await AsyncStorage.removeItem('crm_token');
            await AsyncStorage.removeItem('crm_user');
          }
        }
      } catch (e) {
        console.error('Failed to load session:', e);
      } finally {
        setAppReady(true);
      }
    };

    bootstrapAsync();
  }, []);

  // Trigger login process via Axios
  const handleLogin = async (email: string, password: string, onError: (err: string) => void) => {
    setIsAuthenticating(true);
    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/auth', {
        email,
        password,
      });

      if (response.data && response.data.success) {
        const { token: userToken, user: userData } = response.data;
        
        // Save session locally
        await AsyncStorage.setItem('crm_token', userToken);
        await AsyncStorage.setItem('crm_user', JSON.stringify(userData));

        setIsAuthenticating(false);
        setShowSkeleton(true);
        
        // Show shimmering skeleton loader briefly to transition nicely
        setTimeout(() => {
          setToken(userToken);
          setUser(userData);
          setShowSkeleton(false);
        }, 1500); // 1.5 seconds skeleton shimmer
      } else {
        setIsAuthenticating(false);
        onError(response.data.message || 'Login failed. Please check your credentials.');
      }
    } catch (error: any) {
      setIsAuthenticating(false);
      const errMsg = error.response?.data?.message || 'Unable to connect to authentication server.';
      onError(errMsg);
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('crm_token');
      await AsyncStorage.removeItem('crm_user');
    } catch (e) {
      console.error('Error clearing session:', e);
    }
    setToken(null);
    setUser(null);
  };

  if (!appReady || showSkeleton) {
    return <SkeletonLoaderScreen />;
  }

  if (!token) {
    return (
      <LoginScreen onLogin={handleLogin} isAuthenticating={isAuthenticating} />
    );
  }

  const handleUpdateUser = async (updatedUser: any) => {
    setUser(updatedUser);
    await AsyncStorage.setItem('crm_user', JSON.stringify(updatedUser));
  };

  // Role-based Router
  if (user?.role === 'Sales Associate') {
    return (
      <SalesAssociateDashboard
        user={user}
        token={token}
        onLogout={handleLogout}
        onUpdateUser={handleUpdateUser}
      />
    );
  }

  if (user?.role === 'Admin') {
    return (
      <AdminDashboard user={user} onLogout={handleLogout} />
    );
  }

  // Fallback for unexpected roles
  return (
    <View style={styles.fallbackContainer}>
      <Text style={styles.fallbackText}>Role "{user?.role}" is not authorized on this terminal.</Text>
      <Text style={styles.logoutLink} onPress={handleLogout}>Return to Login</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallbackContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  fallbackText: {
    color: COLORS.text,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  logoutLink: {
    color: '#6366F1',
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});

export default App;
