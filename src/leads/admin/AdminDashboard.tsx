import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
} from 'react-native';

const COLORS = {
  bg: '#08090E',
  cardBg: '#13141F',
  cardBorder: '#222535',
  primary: '#6366F1',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
};

interface AdminDashboardProps {
  user: any;
  onLogout: () => void;
}

export default function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <View style={styles.card}>
        <Text style={styles.icon}>🛠️</Text>
        <Text style={styles.title}>Admin Terminal</Text>
        <Text style={styles.sub}>
          Welcome, {user?.first_name} {user?.last_name}. The Admin interface is under active development.
        </Text>
        <Text style={styles.sub}>
          Current Tenant: {user?.tenant_name || 'SAR'}
        </Text>
        
        <TouchableOpacity style={styles.button} onPress={onLogout} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 32,
    alignItems: 'center',
  },
  icon: {
    fontSize: 48,
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  sub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  button: {
    marginTop: 20,
    width: '100%',
    height: 48,
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
