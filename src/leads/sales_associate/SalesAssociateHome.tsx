import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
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
  purple: '#8B5CF6',        // Purple
  danger: '#EF4444',
};

interface HomeScreenProps {
  onNavigate?: (screen: any) => void;
  user: any;
  token: string | null;
}

export default function SalesAssociateHome({ user, token }: HomeScreenProps) {
  const [leads, setLeads] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async (isRefreshing = false) => {
    if (!token) {
      setError('Authentication token missing.');
      setLoading(false);
      return;
    }

    if (!isRefreshing) {
      setLoading(true);
    }
    setError(null);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
      },
    };

    const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

    try {
      // Fetch leads, activities, and tasks in parallel
      const [leadsRes, activitiesRes, tasksRes] = await Promise.all([
        axios.get('https://workforce.sarsspl.com/api/leads', config),
        axios.get('https://workforce.sarsspl.com/api/activities', config),
        axios.get(`https://workforce.sarsspl.com/api/tasks?agent_name=${encodeURIComponent(userName)}`, config).catch(() => ({ data: { data: [] } })),
      ]);

      if (leadsRes.data?.success) {
        setLeads(leadsRes.data.data || []);
      }
      if (activitiesRes.data?.success) {
        setActivities(activitiesRes.data.data || []);
      }
      if (tasksRes.data?.success) {
        setTasks(tasksRes.data.data || []);
      }
    } catch (err: any) {
      console.error('Error fetching dashboard API:', err);
      setError('Unable to sync metrics. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData(true);
    setRefreshing(false);
  };

  // Format numbers to currency (INR - ₹)
  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

  // Filter leads assigned to the current user
  const myLeads = leads.filter(l => l.agent === userName);

  // Compute metrics:
  // 1. Active Opportunities (leads where status is not Closed and not Lost)
  const activeOpportunities = myLeads.filter(
    l => l.status !== 'Closed' && l.status !== 'Lost'
  ).length;

  // 2. Closed-Won Revenue (sum of value where status is Closed)
  const closedWonRevenue = myLeads
    .filter(l => l.status === 'Closed')
    .reduce((sum, l) => sum + parseFloat(l.value || 0), 0);

  // 3. Tasks Pending (tasks assigned that are not completed)
  const tasksPending = tasks.length; // Empty list from API, defaults to 0

  // 4. Sales Done (sum of received_payment where status is Closed)
  const salesDone = myLeads
    .filter(l => l.status === 'Closed')
    .reduce((sum, l) => sum + parseFloat(l.received_payment || 0), 0);

  // 5. Personal Lead Conversion stats
  const assignedLeadsCount = myLeads.length;
  const wonLeadsCount = myLeads.filter(l => l.status === 'Closed').length;
  const lostLeadsCount = myLeads.filter(l => l.status === 'Lost').length;
  const completedLeadsCount = wonLeadsCount + lostLeadsCount;

  // Win rate: Won / (Won + Lost)
  const winRate = completedLeadsCount > 0 
    ? Math.round((wonLeadsCount / completedLeadsCount) * 100) 
    : 0;

  // Quota calculation
  const targetQuota = 40000;
  const progressPercent = Math.min(100, Math.round((closedWonRevenue / targetQuota) * 100));

  // Recent Logged Interactions (activities by the logged-in user)
  const myInteractions = activities
    .filter(a => a.agent_name === userName)
    .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime());

  // Loading View
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Syncing dashboard data...</Text>
      </View>
    );
  }

  // Error View
  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => fetchDashboardData()}>
          <Text style={styles.retryButtonText}>Retry Sync</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.contentContainer} 
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
    >
      {/* Welcome Section */}
      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>Welcome back, {userName}!</Text>
        <Text style={styles.welcomeSub}>Here is your personal performance metrics and checklist for today.</Text>
      </View>

      {/* Grid of 4 Cards */}
      <View style={styles.gridContainer}>
        {/* Card 1: Active Opportunities */}
        <View style={[styles.gridCard, { borderLeftColor: COLORS.primary }]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
              <Text style={[styles.cardIcon, { color: COLORS.primary }]}>🎯</Text>
            </View>
            <View style={styles.cardValContainer}>
              <Text style={styles.cardLabel}>Active Opportunities</Text>
              <Text style={styles.cardValue}>{activeOpportunities}</Text>
              <Text style={[styles.cardSubtext, { color: COLORS.primary }]}>Nurturing pipeline</Text>
            </View>
          </View>
        </View>

        {/* Card 2: Closed-Won Revenue */}
        <View style={[styles.gridCard, { borderLeftColor: COLORS.success }]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <Text style={[styles.cardIcon, { color: COLORS.success }]}>🏅</Text>
            </View>
            <View style={styles.cardValContainer}>
              <Text style={styles.cardLabel}>Closed-Won Revenue</Text>
              <Text style={styles.cardValue}>{formatCurrency(closedWonRevenue)}</Text>
              <Text style={[styles.cardSubtext, { color: COLORS.success }]}>Quota: {formatCurrency(targetQuota)}</Text>
            </View>
          </View>
        </View>

        {/* Card 3: Tasks Pending */}
        <View style={[styles.gridCard, { borderLeftColor: COLORS.warning }]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <Text style={[styles.cardIcon, { color: COLORS.warning }]}>📋</Text>
            </View>
            <View style={styles.cardValContainer}>
              <Text style={styles.cardLabel}>Tasks Pending</Text>
              <Text style={styles.cardValue}>{tasksPending}</Text>
              <Text style={[styles.cardSubtext, { color: COLORS.warning }]}>Due soon</Text>
            </View>
          </View>
        </View>

        {/* Card 4: Sales Done */}
        <View style={[styles.gridCard, { borderLeftColor: COLORS.purple }]}>
          <View style={styles.cardHeaderRow}>
            <View style={[styles.iconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.15)' }]}>
              <Text style={[styles.cardIcon, { color: COLORS.purple }]}>🛍️</Text>
            </View>
            <View style={styles.cardValContainer}>
              <Text style={styles.cardLabel}>Sales Done</Text>
              <Text style={styles.cardValue}>{formatCurrency(salesDone)}</Text>
              <Text style={[styles.cardSubtext, { color: COLORS.purple }]}>{wonLeadsCount} deals finalized</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Sales Quota Target Progress */}
      <View style={styles.fullWidthCard}>
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionCardTitle}>Sales Quota Target Progress</Text>
          <Text style={[styles.achievementBadge, { color: COLORS.primary }]}>{progressPercent}% Achieved</Text>
        </View>

        <View style={styles.quotaInfoRow}>
          <Text style={styles.quotaInfoText}>Current Revenue: {formatCurrency(closedWonRevenue)}</Text>
          <Text style={styles.quotaInfoText}>Target Quota: {formatCurrency(targetQuota)}</Text>
        </View>

        {/* Filled Progress Bar */}
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>

        {closedWonRevenue >= targetQuota && (
          <View style={styles.congratsContainer}>
            <Text style={styles.congratsText}>
              Congratulations! You have exceeded your monthly sales quota! 🎉
            </Text>
          </View>
        )}
      </View>

      {/* Personal Lead Conversion & Tasks Column stack */}
      <View style={styles.stackContainer}>
        {/* Personal Lead Conversion */}
        <View style={styles.stackedCard}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionCardTitle}>Personal Lead Conversion</Text>
            <Text style={[styles.achievementBadge, { color: COLORS.success }]}>{winRate}% Win</Text>
          </View>

          {/* Bar Chart rows */}
          <View style={styles.conversionRow}>
            <Text style={styles.conversionLabel}>Assigned:</Text>
            <View style={styles.conversionBarContainer}>
              <View style={[styles.conversionBarFill, { width: '100%', backgroundColor: COLORS.primary }]}>
                <Text style={styles.barInsideText}>{assignedLeadsCount} Leads</Text>
              </View>
            </View>
          </View>

          <View style={styles.conversionRow}>
            <Text style={styles.conversionLabel}>Won Deals:</Text>
            <View style={styles.conversionBarContainer}>
              <View style={[styles.conversionBarFill, { 
                width: assignedLeadsCount > 0 ? `${(wonLeadsCount / assignedLeadsCount) * 100}%` : '0%', 
                backgroundColor: COLORS.success 
              }]}>
                <Text style={styles.barInsideText}>{wonLeadsCount} Won</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Tasks & Reminders */}
        <View style={styles.stackedCard}>
          <Text style={styles.sectionCardTitle}>Tasks & Reminders</Text>
          {tasksPending === 0 ? (
            <View style={styles.emptyTasksContainer}>
              <View style={styles.checkmarkCircle}>
                <Text style={styles.checkmarkIcon}>✓</Text>
              </View>
              <Text style={styles.emptyTasksText}>No pending tasks. You are all caught up!</Text>
            </View>
          ) : (
            <View style={styles.taskListContainer}>
              {tasks.map((task: any, index: number) => (
                <View key={task.id || index} style={styles.taskItem}>
                  <Text style={styles.taskTitle}>{task.title || 'Follow up with lead'}</Text>
                  <Text style={styles.taskDue}>{task.due_date || 'Due soon'}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Your Recent Logged Interactions */}
      <View style={styles.fullWidthCard}>
        <Text style={[styles.sectionCardTitle, { marginBottom: 16 }]}>Your Recent Logged Interactions</Text>
        {myInteractions.length === 0 ? (
          <Text style={styles.emptyText}>No logged interactions found.</Text>
        ) : (
          <View style={styles.interactionList}>
            {myInteractions.map((item, index) => {
              // Color code dots based on activity type
              let dotColor = COLORS.textSecondary;
              if (item.activity_type === 'Call') dotColor = COLORS.primary;
              if (item.activity_type === 'Email') dotColor = COLORS.warning;
              if (item.activity_type === 'Meeting') dotColor = COLORS.success;

              return (
                <View key={item.id || index} style={styles.interactionItem}>
                  <View style={styles.interactionContent}>
                    <View style={styles.titleRow}>
                      <View style={styles.typeRow}>
                        <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
                        <Text style={styles.interactionType}>{item.activity_type} logged</Text>
                      </View>
                      <Text style={styles.interactionTime}>{item.logged_at}</Text>
                    </View>
                    <Text style={styles.interactionDetails}>{item.details || 'No details provided.'}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 14,
    fontSize: 14,
    fontWeight: '600',
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.3,
  },
  welcomeSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  gridCard: {
    width: '48.5%',
    backgroundColor: COLORS.cardBg,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderLeftWidth: 4,
    marginBottom: 12,
    height: 105,
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  cardIcon: {
    fontSize: 18,
  },
  cardValContainer: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginVertical: 2,
  },
  cardSubtext: {
    fontSize: 10,
    fontWeight: '600',
  },
  fullWidthCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  achievementBadge: {
    fontSize: 12,
    fontWeight: '700',
  },
  quotaInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  quotaInfoText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#1E2235',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  congratsContainer: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  congratsText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.success,
    textAlign: 'center',
  },
  stackContainer: {
    flexDirection: 'column',
  },
  stackedCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 16,
  },
  conversionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  conversionLabel: {
    width: 85,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  conversionBarContainer: {
    flex: 1,
    height: 24,
    backgroundColor: '#1E2235',
    borderRadius: 6,
    overflow: 'hidden',
  },
  conversionBarFill: {
    height: '100%',
    justifyContent: 'center',
    paddingLeft: 10,
    borderRadius: 6,
  },
  barInsideText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '800',
  },
  emptyTasksContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  checkmarkCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  checkmarkIcon: {
    color: COLORS.success,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyTasksText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  taskListContainer: {
    paddingVertical: 4,
  },
  taskItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  taskTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },
  taskDue: {
    color: COLORS.warning,
    fontSize: 11,
  },
  // Interactions
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 10,
  },
  interactionList: {
    flexDirection: 'column',
  },
  interactionItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingVertical: 12,
  },
  interactionContent: {
    flexDirection: 'column',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  interactionType: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  interactionTime: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  interactionDetails: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    paddingLeft: 16,
  },
});
