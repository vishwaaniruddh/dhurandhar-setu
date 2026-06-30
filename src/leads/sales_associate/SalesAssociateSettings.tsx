import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import axios from 'axios';

const COLORS = {
  bg: '#08090E',
  cardBg: '#0F111A',
  cardBorder: '#1E2235',
  divider: '#1C1D2A',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  primary: '#3B82F6',       // Blue
  success: '#10B981',       // Green
  warning: '#F59E0B',       // Orange
  danger: '#EF4444',        // Red
  purple: '#8B5CF6',        // Purple
};

interface SettingsScreenProps {
  user: any;
  token: string | null;
  onUpdateUser: (updatedUser: any) => void;
}

export default function SalesAssociateSettings({ user, token, onUpdateUser }: SettingsScreenProps) {
  // Tabs
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  // Profile Form States
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [contact, setContact] = useState(user?.contact || '');
  const [gender, setGender] = useState(user?.gender || 'Other');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);

  // Security Form States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Sync profile details initially
  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      setEmail(user.email || '');
      setContact(user.contact || '');
      setGender(user.gender || 'Other');
      setAddress(user.address || '');
    }
  }, [user]);

  // Handle Profile Update API (POST /api/users)
  const handleSaveProfile = async () => {
    if (!token) return;
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      alert('First Name, Last Name, and Email are required.');
      return;
    }

    setSavingProfile(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      id: user.id,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      contact: contact.trim() || null,
      gender: gender,
      address: address.trim() || null,
      role: user.role, // Backend expects role mapping
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/users', payload, config);
      if (response.data?.success) {
        alert('Profile updated successfully!');
        
        // Construct the updated user profile locally
        const updatedUser = {
          ...user,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          contact: contact.trim(),
          gender: gender,
          address: address.trim(),
        };
        onUpdateUser(updatedUser);
      } else {
        alert(response.data?.error || 'Failed to update profile details.');
      }
    } catch (err: any) {
      console.error('Error updating profile:', err);
      alert('Network error while saving profile settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Password Update API (POST /api/change-password)
  const handleUpdatePassword = async () => {
    if (!token) return;
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      alert('Please fill in all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      alert('New passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      alert('New password must be at least 6 characters long.');
      return;
    }

    setSavingPassword(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      user_id: user.id,
      current_password: currentPassword,
      new_password: newPassword,
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/change-password', payload, config);
      if (response.data?.success) {
        alert('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        alert(response.data?.error || 'Failed to change password.');
      }
    } catch (err: any) {
      console.error('Error updating password:', err);
      alert(err.response?.data?.error || 'Network error while updating password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        
        {/* Navigation Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'profile' && styles.tabActive]}
            onPress={() => setActiveTab('profile')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'profile' && styles.tabTextActive]}>
              👤 Profile Settings
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'security' && styles.tabActive]}
            onPress={() => setActiveTab('security')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'security' && styles.tabTextActive]}>
              🔒 Security & Password
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'profile' ? (
          /* ================= PROFILE SETTINGS FORM ================= */
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Identity Details</Text>
            <Text style={styles.formSubtitle}>Update your primary contact information and personal settings.</Text>
            
            <View style={styles.divider} />

            <View style={styles.formRow}>
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>First Name *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="First name"
                  placeholderTextColor={COLORS.textSecondary}
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Last Name *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="Last name"
                  placeholderTextColor={COLORS.textSecondary}
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>
            </View>

            <Text style={styles.fieldLabel}>Email Address *</Text>
            <TextInput
              style={[styles.inputField, { opacity: 0.65 }]}
              editable={false}
              placeholder="Email address"
              placeholderTextColor={COLORS.textSecondary}
              value={email}
              onChangeText={setEmail}
            />
            <Text style={styles.infoText}>Email addresses are tied to authentication and cannot be changed.</Text>

            <View style={styles.formRow}>
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Contact Number</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="Contact number"
                  placeholderTextColor={COLORS.textSecondary}
                  keyboardType="phone-pad"
                  value={contact}
                  onChangeText={setContact}
                />
              </View>
              <View style={styles.formCol}>
                <Text style={styles.fieldLabel}>Gender</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setShowGenderDropdown(!showGenderDropdown)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownBtnText}>{gender}</Text>
                  <Text style={styles.dropdownArrow}>{showGenderDropdown ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {showGenderDropdown && (
                  <View style={styles.dropdownList}>
                    {['Male', 'Female', 'Other'].map((g) => (
                      <TouchableOpacity
                        key={g}
                        style={[styles.dropdownItem, gender === g && styles.dropdownItemActive]}
                        onPress={() => { setGender(g); setShowGenderDropdown(false); }}
                      >
                        <Text style={[styles.dropdownItemText, gender === g && styles.dropdownItemTextActive]}>{g}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>

            <Text style={styles.fieldLabel}>Physical Address / Location</Text>
            <TextInput
              style={[styles.inputField, styles.multilineInput]}
              multiline={true}
              numberOfLines={3}
              placeholder="Enter your address details..."
              placeholderTextColor={COLORS.textSecondary}
              value={address}
              onChangeText={setAddress}
            />

            <View style={styles.divider} />

            {savingProfile ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={handleSaveProfile} activeOpacity={0.8}>
                <Text style={styles.submitBtnText}>Save Profile Details</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          /* ================= SECURITY SETTINGS FORM ================= */
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Change Password</Text>
            <Text style={styles.formSubtitle}>Verify your current password to establish a new secure login code.</Text>
            
            <View style={styles.divider} />

            <Text style={styles.fieldLabel}>Current Password *</Text>
            <TextInput
              style={styles.inputField}
              secureTextEntry={true}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textSecondary}
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />

            <Text style={styles.fieldLabel}>New Password *</Text>
            <TextInput
              style={styles.inputField}
              secureTextEntry={true}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textSecondary}
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <Text style={styles.infoText}>Password must be at least 6 characters long and complex.</Text>

            <Text style={styles.fieldLabel}>Confirm New Password *</Text>
            <TextInput
              style={styles.inputField}
              secureTextEntry={true}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textSecondary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <View style={styles.divider} />

            {savingPassword ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={handleUpdatePassword} activeOpacity={0.8}>
                <Text style={styles.submitBtnText}>Update Password</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContainer: { padding: 16, paddingBottom: 40 },

  // Tabs
  tabsContainer: { flexDirection: 'row', backgroundColor: COLORS.cardBg, borderRadius: 10, padding: 4, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 16 },
  tabButton: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },
  tabTextActive: { color: '#FFF' },

  // Forms
  formCard: { backgroundColor: COLORS.cardBg, borderRadius: 12, borderWidth: 1, borderColor: COLORS.cardBorder, padding: 16 },
  formTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  formSubtitle: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4, lineHeight: 16 },
  divider: { height: 1, backgroundColor: COLORS.divider, marginVertical: 16 },

  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  inputField: { backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, color: COLORS.text, paddingHorizontal: 12, height: 40, fontSize: 12, marginBottom: 12 },
  multilineInput: { height: 70, paddingTop: 8, textAlignVertical: 'top' },
  infoText: { fontSize: 10, color: COLORS.textSecondary, marginTop: -8, marginBottom: 12, fontStyle: 'italic' },

  formRow: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -4 },
  formCol: { flex: 1, marginHorizontal: 4 },

  // Dropdown Picker
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 12, height: 40, marginBottom: 4 },
  dropdownBtnText: { fontSize: 12, color: COLORS.text },
  dropdownArrow: { fontSize: 10, color: COLORS.textSecondary },
  dropdownList: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: 6, marginBottom: 12, overflow: 'hidden' },
  dropdownItem: { paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  dropdownItemActive: { backgroundColor: COLORS.primary + '20' },
  dropdownItemText: { fontSize: 12, color: COLORS.textSecondary },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '700' },

  submitBtn: { backgroundColor: COLORS.primary, height: 42, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
