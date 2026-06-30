import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';

const COLORS = {
  bg: '#08090E',
  cardBg: '#13141F',
  cardBorder: '#222535',
  primary: '#6366F1',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  danger: '#EF4444',
  inputBg: '#0E0F16',
};

interface LoginScreenProps {
  onLogin: (email: string, password: string, onError: (err: string) => void) => void;
  isAuthenticating: boolean;
}

export default function LoginScreen({ onLogin, isAuthenticating }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const triggerAuth = () => {
    setErrorMsg('');
    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    onLogin(email, password, (err) => setErrorMsg(err));
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      
      {/* Simulated Grid Background overlay */}
      <View style={styles.gridOverlay} pointerEvents="none">
        <View style={styles.gridLineV} />
        <View style={[styles.gridLineV, { left: '25%' }]} />
        <View style={[styles.gridLineV, { left: '50%' }]} />
        <View style={[styles.gridLineV, { left: '75%' }]} />
        <View style={styles.gridLineH} />
        <View style={[styles.gridLineH, { top: '20%' }]} />
        <View style={[styles.gridLineH, { top: '40%' }]} />
        <View style={[styles.gridLineH, { top: '60%' }]} />
        <View style={[styles.gridLineH, { top: '80%' }]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.loginScrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.loginCard}>
            {/* Logo Badge */}
            <View style={styles.logoBadgeContainer}>
              <Text style={styles.logoBadgeText}>SAR</Text>
            </View>

            {/* Pill Label */}
            <View style={styles.pillBadge}>
              <Text style={styles.pillBadgeText}>ENTERPRISE PORTAL</Text>
            </View>

            {/* Titles */}
            <Text style={styles.loginTitle}>Dhurandhar Setu</Text>
            <Text style={styles.loginSub}>
              Unified operations for the modern enterprise. Secure, seamless, and built for scale.
            </Text>

            {/* Errors */}
            {errorMsg ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
              </View>
            ) : null}

            {/* Email input */}
            <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={styles.textInput}
                placeholder="name@company.com"
                placeholderTextColor="#4B5563"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                editable={!isAuthenticating}
              />
            </View>

            {/* Password input */}
            <View style={styles.passwordHeader}>
              <Text style={styles.inputLabel}>PASSWORD</Text>
              <TouchableOpacity onPress={() => {}} activeOpacity={0.7}>
                <Text style={styles.forgotPassword}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputWrapper}>
              <Text style={styles.inputIcon}>🔒</Text>
              <TextInput
                style={styles.textInput}
                placeholder="........"
                placeholderTextColor="#4B5563"
                secureTextEntry={secureText}
                autoCapitalize="none"
                value={password}
                onChangeText={setPassword}
                editable={!isAuthenticating}
              />
              <TouchableOpacity onPress={() => setSecureText(!secureText)} style={styles.eyeButton}>
                <Text style={styles.eyeText}>{secureText ? '👁️' : '🕶️'}</Text>
              </TouchableOpacity>
            </View>

            {/* Authenticate Button */}
            <TouchableOpacity
              style={[styles.authButton, isAuthenticating && styles.authButtonDisabled]}
              onPress={triggerAuth}
              disabled={isAuthenticating}
              activeOpacity={0.9}
            >
              {isAuthenticating ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <View style={styles.authButtonContent}>
                  <Text style={styles.authButtonText}>Authenticate</Text>
                  <Text style={styles.authButtonArrow}> →</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.05,
    zIndex: 1,
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: COLORS.text,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.text,
  },
  loginScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 2,
  },
  loginCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  logoBadgeContainer: {
    backgroundColor: '#0F111A',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 12,
    width: 72,
    height: 72,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadgeText: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  pillBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  pillBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  loginTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  loginSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
  },
  errorContainer: {
    width: '100%',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  inputLabel: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 1,
    marginBottom: 8,
  },
  inputWrapper: {
    width: '100%',
    height: 48,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  inputIcon: {
    marginRight: 10,
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    height: '100%',
    padding: 0,
  },
  passwordHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotPassword: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },
  eyeButton: {
    padding: 4,
  },
  eyeText: {
    fontSize: 16,
  },
  authButton: {
    width: '100%',
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  authButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  authButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '800',
  },
  authButtonArrow: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '800',
  },
});
