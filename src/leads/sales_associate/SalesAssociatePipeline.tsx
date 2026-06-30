import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Modal,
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

interface PipelineScreenProps {
  user: any;
  token: string | null;
}

type StageType = 'New' | 'Contacted' | 'Qualified' | 'Converted' | 'Lost';

interface StageConfig {
  key: StageType;
  label: string;
  color: string;
  bgColor: string;
  icon: string;
}

const STAGES: StageConfig[] = [
  { key: 'New', label: 'New', color: COLORS.purple, bgColor: 'rgba(139, 92, 246, 0.12)', icon: '✨' },
  { key: 'Contacted', label: 'Contacted', color: COLORS.primary, bgColor: 'rgba(59, 130, 246, 0.12)', icon: '📞' },
  { key: 'Qualified', label: 'Qualified', color: COLORS.warning, bgColor: 'rgba(245, 158, 11, 0.12)', icon: '💎' },
  { key: 'Converted', label: 'Closed-Won', color: COLORS.success, bgColor: 'rgba(16, 185, 129, 0.12)', icon: '🏆' },
  { key: 'Lost', label: 'Closed-Lost', color: COLORS.danger, bgColor: 'rgba(239, 68, 68, 0.12)', icon: '❌' },
];

export default function SalesAssociatePipeline({ user, token }: PipelineScreenProps) {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<StageType>('Contacted');
  
  // Modal for changing stage
  const [movingLead, setMovingLead] = useState<any | null>(null);
  const [savingStage, setSavingStage] = useState(false);

  const fetchLeads = async (isRefreshing = false) => {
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

    try {
      const response = await axios.get('https://workforce.sarsspl.com/api/leads', config);
      if (response.data?.success) {
        setLeads(response.data.data || []);
      } else {
        setError('Failed to fetch pipeline leads.');
      }
    } catch (err: any) {
      console.error('Error fetching pipeline leads:', err);
      setError('Unable to sync pipeline. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [token]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLeads(true);
    setRefreshing(false);
  };

  const handleCall = (phoneNumber: string) => {
    if (!phoneNumber) return;
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {
      alert('Unable to place call.');
    });
  };

  const handleEmail = (emailAddress: string) => {
    if (!emailAddress) return;
    Linking.openURL(`mailto:${emailAddress}`).catch(() => {
      alert('Unable to compose email.');
    });
  };

  const formatCurrency = (val: string | number) => {
    const num = parseFloat(String(val || 0));
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

  // Filter only my leads
  const myLeads = leads.filter(l => l.agent === userName);

  // Group leads into stages (treating "Closed" and "Converted" as Closed-Won)
  const getLeadsInStage = (stage: StageType) => {
    return myLeads.filter(lead => {
      const status = lead.status || 'New';
      if (stage === 'Converted') {
        return status === 'Converted' || status === 'Closed';
      }
      return status === stage;
    });
  };

  // Move Lead to a New Stage API (PUT /api/leads)
  const moveLeadToStage = async (newStage: StageType) => {
    if (!token || !movingLead) return;
    setSavingStage(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      id: movingLead.id,
      status: newStage,
    };

    try {
      const response = await axios.put('https://workforce.sarsspl.com/api/leads', payload, config);
      if (response.data?.success) {
        setMovingLead(null);
        fetchLeads(true);
      } else {
        alert(response.data?.error || 'Failed to update pipeline stage.');
      }
    } catch (err) {
      console.error('Error updating stage:', err);
      alert('Network error while moving lead stage.');
    } finally {
      setSavingStage(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Syncing sales pipeline...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => fetchLeads()}>
          <Text style={styles.retryButtonText}>Retry Sync</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const activeStageLeads = getLeadsInStage(activeStage);
  const activeStageConfig = STAGES.find(s => s.key === activeStage)!;

  return (
    <View style={styles.container}>
      {/* Top scrollable Stage Tab bar */}
      <View style={styles.tabWrapper}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.tabScroll}
        >
          {STAGES.map((stage) => {
            const active = activeStage === stage.key;
            const count = getLeadsInStage(stage.key).length;
            
            return (
              <TouchableOpacity
                key={stage.key}
                style={[
                  styles.tabItem,
                  active && { borderBottomColor: stage.color }
                ]}
                onPress={() => setActiveStage(stage.key)}
                activeOpacity={0.8}
              >
                <View style={styles.tabHeaderRow}>
                  <Text style={styles.tabIcon}>{stage.icon}</Text>
                  <View style={[styles.tabCountBg, active && { backgroundColor: stage.color }]}>
                    <Text style={[styles.tabCountText, active && { color: '#FFF' }]}>{count}</Text>
                  </View>
                </View>
                <Text style={[styles.tabLabel, active && { color: stage.color, fontWeight: '800' }]}>
                  {stage.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Stage Banner */}
      <View style={[styles.stageBanner, { backgroundColor: activeStageConfig.bgColor }]}>
        <Text style={[styles.stageBannerText, { color: activeStageConfig.color }]}>
          Showing {activeStageLeads.length} {activeStageLeads.length === 1 ? 'deal' : 'deals'} in {activeStageConfig.label} stage
        </Text>
      </View>

      {/* Leads List */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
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
        {activeStageLeads.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>{activeStageConfig.icon}</Text>
            <Text style={styles.emptyText}>No deals here</Text>
            <Text style={styles.emptySub}>Drag down to sync or update a lead stage to move it here.</Text>
          </View>
        ) : (
          activeStageLeads.map((lead) => (
            <View key={lead.id} style={styles.leadCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.leadName} numberOfLines={1}>{lead.name || 'Anonymous'}</Text>
                <Text style={styles.leadValue}>{formatCurrency(lead.value)}</Text>
              </View>

              <View style={styles.cardMetaRow}>
                <Text style={styles.leadSource}>📍 Source: {lead.source || 'Direct'}</Text>
                <Text style={styles.leadDate}>
                  {lead.created_at ? lead.created_at.split(' ')[0] : 'Recent'}
                </Text>
              </View>

              {lead.remarks ? (
                <Text style={styles.remarksSnippet} numberOfLines={1}>
                  💬 {lead.remarks}
                </Text>
              ) : null}

              <View style={styles.cardDivider} />

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <View style={styles.contactActions}>
                  <TouchableOpacity
                    style={[styles.iconActionBtn, { borderColor: COLORS.primary + '25', backgroundColor: COLORS.primary + '08' }]}
                    onPress={() => handleCall(lead.contact_number)}
                    disabled={!lead.contact_number}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.iconActionText, { color: COLORS.primary }, !lead.contact_number && styles.disabledIcon]}>📞</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.iconActionBtn, { borderColor: COLORS.warning + '25', backgroundColor: COLORS.warning + '08' }]}
                    onPress={() => handleEmail(lead.email)}
                    disabled={!lead.email}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.iconActionText, { color: COLORS.warning }, !lead.email && styles.disabledIcon]}>✉️</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.moveStageBtn}
                  onPress={() => setMovingLead(lead)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.moveStageBtnText}>Move Stage ➡️</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* ================= MODAL: MOVE STAGE ================= */}
      <Modal
        visible={movingLead !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setMovingLead(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change Deal Stage</Text>
            <Text style={styles.modalSubtitle}>Select new stage for {movingLead?.name}</Text>

            {savingStage ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
            ) : (
              <View style={styles.stageGrid}>
                {STAGES.map((stage) => {
                  const isCurrent = movingLead?.status === stage.key || (stage.key === 'Converted' && movingLead?.status === 'Closed');
                  
                  return (
                    <TouchableOpacity
                      key={stage.key}
                      style={[
                        styles.stagePill,
                        { borderColor: stage.color },
                        isCurrent && { backgroundColor: stage.color }
                      ]}
                      onPress={() => moveLeadToStage(stage.key)}
                      disabled={isCurrent}
                      activeOpacity={0.8}
                    >
                      <Text style={[
                        styles.stagePillText,
                        { color: stage.color },
                        isCurrent && { color: '#FFF', fontWeight: '800' }
                      ]}>
                        {stage.icon} {stage.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <TouchableOpacity 
              style={styles.modalCloseBtn}
              onPress={() => setMovingLead(null)}
            >
              <Text style={styles.modalCloseBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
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
  tabWrapper: {
    height: 70,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    backgroundColor: COLORS.cardBg,
  },
  tabScroll: {
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  tabItem: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    minWidth: 100,
  },
  tabHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  tabIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  tabCountBg: {
    backgroundColor: '#1E2235',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabCountText: {
    fontSize: 9,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  tabLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  stageBanner: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  stageBannerText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listContainer: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
    opacity: 0.6,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  leadCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 12,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leadName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    flex: 1,
    marginRight: 10,
  },
  leadValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  leadSource: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  leadDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  remarksSnippet: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactActions: {
    flexDirection: 'row',
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  iconActionText: {
    fontSize: 14,
  },
  disabledIcon: {
    opacity: 0.3,
  },
  moveStageBtn: {
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moveStageBtnText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },

  // Modals Styling
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '85%',
    maxWidth: 350,
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 16,
    textAlign: 'center',
  },
  stageGrid: {
    width: '100%',
    marginBottom: 12,
  },
  stagePill: {
    width: '100%',
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 6,
    backgroundColor: COLORS.bg,
  },
  stagePillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalCloseBtn: {
    marginTop: 10,
    paddingVertical: 10,
    width: '100%',
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
});
