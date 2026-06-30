import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
} from 'react-native';

const COLORS = {
  cardBg: '#13141F',
  cardBorder: '#222535',
  primary: '#6366F1',
  primaryGlow: 'rgba(99, 102, 241, 0.12)',
  accent: '#F59E0B',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  divider: '#1C1D2A',
};

interface ProfileScreenProps {
  user: any;
}

export default function SalesAssociateProfile({ user }: ProfileScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.screenContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.profileCard}>
        <View style={styles.bigAvatar}>
          <Text style={styles.bigAvatarText}>
            {((user?.first_name?.[0] || 'U') + (user?.last_name?.[0] || '')).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.profileName}>{user?.first_name} {user?.last_name}</Text>
        <Text style={styles.profileRole}>{user?.role || 'Administrator'}</Text>
        
        <View style={styles.badgeRow}>
          <View style={styles.pBadge}><Text style={styles.pBadgeText}>Tenant: {user?.tenant_name || 'SAR'}</Text></View>
          <View style={[styles.pBadge, { backgroundColor: COLORS.accent + '20' }]}><Text style={[styles.pBadgeText, { color: COLORS.accent }]}>Authorized Session</Text></View>
        </View>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.cardHeader}>User Identity Parameters</Text>
        <ProfileField label="Employee ID" value={`DS-2026-${user?.id || 13}`} />
        <ProfileField label="Email Address" value={user?.email || 'N/A'} />
        <ProfileField label="Contact Number" value={user?.contact || 'N/A'} />
        <ProfileField label="Gender" value={user?.gender || 'N/A'} />
        <ProfileField label="Assigned Location" value={user?.address || 'N/A'} />
        <ProfileField label="Local Currency" value={`${user?.currency_symbol || '₹'} (${user?.currency_name || 'INR'})`} />
        <ProfileField label="Creation Stamp" value={user?.created_at || 'N/A'} />
      </View>
    </ScrollView>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.profileFieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    padding: 20,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  profileCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  bigAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryGlow,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  bigAvatarText: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '800',
  },
  profileName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  profileRole: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  pBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGlow,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    marginHorizontal: 4,
  },
  pBadgeText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  listCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  profileFieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  fieldLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  fieldValue: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
  },
});
