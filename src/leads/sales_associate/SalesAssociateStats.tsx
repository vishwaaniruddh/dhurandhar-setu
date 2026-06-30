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
  accent: '#F59E0B',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  success: '#10B981',
  danger: '#EF4444',
  divider: '#1C1D2A',
};

export default function SalesAssociateStats() {
  return (
    <ScrollView contentContainerStyle={styles.screenContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.screenTitle}>Dashboard</Text>
      
      <View style={styles.metricCard}>
        <Text style={styles.cardHeader}>Bandwidth Utilization</Text>
        
        {/* Simple Bar Chart */}
        <View style={styles.chartContainer}>
          <View style={styles.chartBarWrapper}>
            <View style={[styles.chartBar, { height: '40%' }]} />
            <Text style={styles.chartBarLabel}>Mon</Text>
          </View>
          <View style={styles.chartBarWrapper}>
            <View style={[styles.chartBar, { height: '65%' }]} />
            <Text style={styles.chartBarLabel}>Tue</Text>
          </View>
          <View style={styles.chartBarWrapper}>
            <View style={[styles.chartBar, { height: '85%', backgroundColor: COLORS.accent }]} />
            <Text style={styles.chartBarLabel}>Wed</Text>
          </View>
          <View style={styles.chartBarWrapper}>
            <View style={[styles.chartBar, { height: '50%' }]} />
            <Text style={styles.chartBarLabel}>Thu</Text>
          </View>
          <View style={styles.chartBarWrapper}>
            <View style={[styles.chartBar, { height: '95%' }]} />
            <Text style={styles.chartBarLabel}>Fri</Text>
          </View>
        </View>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.cardHeader}>Bridge Audit Logs</Text>
        
        <LogItem time="15:42" status="Secure" text="Bridge 4 connection handshake successful" />
        <LogItem time="14:05" status="Warning" text="Packet loss detected at Node B (2.1%)" />
        <LogItem time="11:30" status="Secure" text="Daily encryption key rotated successfully" />
        <LogItem time="09:12" status="Secure" text="System startup completed in 3.4 seconds" />
      </View>
    </ScrollView>
  );
}

function LogItem({ time, status, text }: { time: string; status: 'Secure' | 'Warning' | 'Alert'; text: string }) {
  const statusColor = status === 'Secure' ? COLORS.success : status === 'Warning' ? COLORS.accent : COLORS.danger;
  return (
    <View style={styles.logRow}>
      <View style={styles.logHeader}>
        <Text style={styles.logTime}>{time}</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
          <Text style={[styles.statusBadgeText, { color: statusColor }]}>{status}</Text>
        </View>
      </View>
      <Text style={styles.logText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    padding: 20,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 20,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  metricCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  chartContainer: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 20,
  },
  chartBarWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  chartBar: {
    width: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  chartBarLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 8,
  },
  listCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  logRow: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingVertical: 12,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  logTime: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statusBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  logText: {
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 18,
  },
});
