import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Modal,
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

interface LeadsScreenProps {
  user: any;
  token: string | null;
}

type FilterType = 'All' | 'Contacted' | 'Closed' | 'Lost';

export default function SalesAssociateLeads({ user, token }: LeadsScreenProps) {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  // Modals state
  const [selectedLeadForUpdate, setSelectedLeadForUpdate] = useState<any | null>(null);
  const [selectedLeadForLogs, setSelectedLeadForLogs] = useState<any | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [fetchingLogs, setFetchingLogs] = useState(false);
  const [loggingActivity, setLoggingActivity] = useState(false);
  const [savingLead, setSavingLead] = useState(false);

  // Edit lead form states
  const [editStatus, setEditStatus] = useState<FilterType>('Contacted');
  const [editValue, setEditValue] = useState('');
  const [editRemarks, setEditRemarks] = useState('');

  // Log new activity form states
  const [newLogType, setNewLogType] = useState<'Call' | 'Email' | 'Meeting' | 'Note'>('Call');
  const [newLogDetails, setNewLogDetails] = useState('');

  // Add Lead Modal State
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadValue, setNewLeadValue] = useState('');
  const [newLeadSource, setNewLeadSource] = useState('Website');
  const [newLeadStatus, setNewLeadStatus] = useState('New');
  const [leadSources, setLeadSources] = useState<string[]>([
    'Cold Call', 'Community', 'Inbound Call', 'Marketing event', 'Partner', 'Referral', 'Social Media', 'Website'
  ]);
  const [newLeadRemarks, setNewLeadRemarks] = useState('');
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [showStatusDropdownAdd, setShowStatusDropdownAdd] = useState(false);
  const [creatingLead, setCreatingLead] = useState(false);

  // Picker Selector State (inline overlay inside modal card)
  const [activePicker, setActivePicker] = useState<'source' | 'status' | null>(null);

  // Fetch Lead Sources dynamically from API
  const fetchLeadSources = async () => {
    if (!token) return;
    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
      },
    };
    try {
      const response = await axios.get('https://workforce.sarsspl.com/api/lead-sources', config);
      if (response.data?.success && Array.isArray(response.data.data)) {
        const names = response.data.data.map((item: any) => item.name);
        if (names.length > 0) {
          setLeadSources(names);
          setNewLeadSource(names[0]);
        }
      }
    } catch (err) {
      console.error('Error fetching lead sources:', err);
    }
  };

  // Submit Lead Creation API (POST /api/leads)
  const handleCreateLead = async () => {
    if (!token) return;
    if (!newLeadName.trim()) {
      alert('Lead Name is required.');
      return;
    }
    // Email is optional in the web form. Only check format if provided.
    if (newLeadEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newLeadEmail.trim())) {
        alert('Please enter a valid email address.');
        return;
      }
    }

    setCreatingLead(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      name: newLeadName.trim(),
      email: newLeadEmail.trim() || null,
      contact_number: newLeadPhone.trim() || null,
      source: newLeadSource,
      value: parseFloat(newLeadValue) || 0,
      status: newLeadStatus,
      agent: userName,
      remarks: newLeadRemarks.trim() || null,
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/leads', payload, config);
      if (response.data?.success) {
        alert('Lead created successfully!');
        setNewLeadName('');
        setNewLeadEmail('');
        setNewLeadPhone('');
        setNewLeadValue('');
        setNewLeadSource(leadSources[0] || 'Website');
        setNewLeadStatus('New');
        setNewLeadRemarks('');
        setShowAddLeadModal(false);
        fetchLeads(true);
      } else {
        alert(response.data?.error || 'Failed to add lead.');
      }
    } catch (err: any) {
      console.error('Error creating lead:', err);
      alert('Network error while creating lead.');
    } finally {
      setCreatingLead(false);
    }
  };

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
        setError('Failed to fetch leads.');
      }
    } catch (err: any) {
      console.error('Error fetching leads:', err);
      setError('Unable to sync leads. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
    fetchLeadSources();
  }, [token]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLeads(true);
    setRefreshing(false);
  };

  const handleCall = (phoneNumber: string) => {
    if (!phoneNumber) return;
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {
      alert('Unable to place call on this device.');
    });
  };

  const handleEmail = (emailAddress: string) => {
    if (!emailAddress) return;
    Linking.openURL(`mailto:${emailAddress}`).catch(() => {
      alert('Unable to compose email on this device.');
    });
  };

  const formatCurrency = (val: string | number) => {
    const num = parseFloat(String(val || 0));
    return `₹${num.toLocaleString('en-IN')}`;
  };

  const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

  // Filter only my leads
  const myLeads = leads.filter(l => l.agent === userName);

  // Get counts for each category
  const allCount = myLeads.length;
  const contactedCount = myLeads.filter(l => l.status === 'Contacted').length;
  const closedCount = myLeads.filter(l => l.status === 'Closed').length;
  const lostCount = myLeads.filter(l => l.status === 'Lost').length;

  // Filter leads by search query and category pill
  const filteredLeads = myLeads.filter(lead => {
    const matchesSearch = 
      (lead.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (lead.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (lead.contact_number || '').includes(searchQuery) ||
      (lead.remarks || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter = activeFilter === 'All' || lead.status === activeFilter;

    return matchesSearch && matchesFilter;
  });

  // Open Update Modal and prefill fields
  const openUpdateModal = (lead: any) => {
    setSelectedLeadForUpdate(lead);
    setEditStatus(lead.status as FilterType || 'Contacted');
    setEditValue(String(lead.value || ''));
    setEditRemarks(lead.remarks || '');
  };

  // Submit Lead Update API (PUT /api/leads)
  const saveLeadUpdate = async () => {
    if (!token || !selectedLeadForUpdate) return;
    setSavingLead(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      id: selectedLeadForUpdate.id,
      status: editStatus,
      value: editValue,
      remarks: editRemarks,
    };

    try {
      const response = await axios.put('https://workforce.sarsspl.com/api/leads', payload, config);
      if (response.data?.success) {
        alert('Lead updated successfully!');
        setSelectedLeadForUpdate(null);
        fetchLeads(true);
      } else {
        alert(response.data?.error || 'Failed to update lead.');
      }
    } catch (err: any) {
      console.error('Error updating lead:', err);
      alert('Network error while updating lead.');
    } finally {
      setSavingLead(false);
    }
  };

  // Fetch Activity Logs for a Lead (GET /api/activities?lead_id=<id>)
  const fetchLeadLogs = async (leadId: number) => {
    if (!token) return;
    setFetchingLogs(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
      },
    };

    try {
      const response = await axios.get(`https://workforce.sarsspl.com/api/activities?lead_id=${leadId}`, config);
      if (response.data?.success) {
        setLogs(response.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
    } finally {
      setFetchingLogs(false);
    }
  };

  // Fetch logs when log modal opens
  useEffect(() => {
    if (selectedLeadForLogs) {
      fetchLeadLogs(selectedLeadForLogs.id);
      setNewLogDetails('');
      setNewLogType('Call');
    }
  }, [selectedLeadForLogs]);

  // Log New Activity API (POST /api/activities)
  const addNewActivityLog = async () => {
    if (!token || !selectedLeadForLogs) return;
    if (!newLogDetails.trim()) {
      alert('Please enter interaction details.');
      return;
    }

    setLoggingActivity(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      lead_id: selectedLeadForLogs.id,
      agent_name: userName,
      activity_type: newLogType,
      details: newLogDetails.trim(),
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/activities', payload, config);
      if (response.data?.success) {
        setNewLogDetails('');
        // Re-fetch logs list
        fetchLeadLogs(selectedLeadForLogs.id);
        // Refresh home metrics under the hood too
        fetchLeads(true);
      } else {
        alert('Failed to save log.');
      }
    } catch (err) {
      console.error('Error logging activity:', err);
      alert('Network error while logging activity.');
    } finally {
      setLoggingActivity(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading leads...</Text>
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

  return (
    <View style={styles.container}>
      {/* Search Input Box */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search leads by name, email, phone..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
      </View>

      {/* Horizontal Category Filter Pills */}
      <View style={styles.filterWrapper}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.filterScroll}
        >
          <FilterPill 
            label="All" 
            count={allCount} 
            active={activeFilter === 'All'} 
            onPress={() => setActiveFilter('All')} 
          />
          <FilterPill 
            label="Contacted" 
            count={contactedCount} 
            active={activeFilter === 'Contacted'} 
            onPress={() => setActiveFilter('Contacted')} 
            activeColor={COLORS.primary}
          />
          <FilterPill 
            label="Closed" 
            count={closedCount} 
            active={activeFilter === 'Closed'} 
            onPress={() => setActiveFilter('Closed')} 
            activeColor={COLORS.success}
          />
          <FilterPill 
            label="Lost" 
            count={lostCount} 
            active={activeFilter === 'Lost'} 
            onPress={() => setActiveFilter('Lost')} 
            activeColor={COLORS.danger}
          />
        </ScrollView>
      </View>

      {/* Leads List */}
      <ScrollView
        contentContainerStyle={[styles.listContainer, { flexGrow: 1 }]}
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
        {filteredLeads.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyText}>No leads found</Text>
            <Text style={styles.emptySub}>Try adjusting your search query or filter pills.</Text>
          </View>
        ) : (
          filteredLeads.map((lead) => {
            // Determine status badge color
            let statusColor = COLORS.textSecondary;
            let statusBg = 'rgba(156, 163, 175, 0.1)';
            if (lead.status === 'Closed') {
              statusColor = COLORS.success;
              statusBg = 'rgba(16, 185, 129, 0.15)';
            } else if (lead.status === 'Contacted') {
              statusColor = COLORS.primary;
              statusBg = 'rgba(59, 130, 246, 0.15)';
            } else if (lead.status === 'Lost') {
              statusColor = COLORS.danger;
              statusBg = 'rgba(239, 68, 68, 0.15)';
            }

            return (
              <View key={lead.id} style={styles.leadCard}>
                {/* Row 1: Name and Estimated Value */}
                <View style={styles.cardHeader}>
                  <Text style={styles.leadName} numberOfLines={1}>{lead.name || 'Anonymous'}</Text>
                  <Text style={styles.leadValue}>{formatCurrency(lead.value)}</Text>
                </View>

                {/* Row 2: Badges and Date */}
                <View style={styles.cardMetaRow}>
                  <View style={styles.badgesRow}>
                    <View style={[styles.badge, { backgroundColor: statusBg }]}>
                      <Text style={[styles.badgeText, { color: statusColor }]}>
                        {lead.status || 'Pending'}
                      </Text>
                    </View>
                    {lead.source && (
                      <View style={[styles.badge, styles.sourceBadgeBg]}>
                        <Text style={[styles.badgeText, { color: COLORS.purple }]}>
                          {lead.source}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.leadDate}>
                    {lead.created_at ? lead.created_at.split(' ')[0] : 'Recent'}
                  </Text>
                </View>

                {/* Row 3: Remarks Snippet (Single line limit to keep card small) */}
                {lead.remarks ? (
                  <Text style={styles.remarksSnippet} numberOfLines={1}>
                    💬 {lead.remarks}
                  </Text>
                ) : null}

                <View style={styles.cardDivider} />

                {/* Row 4: Left text (Payment Status) & Right Icon buttons */}
                <View style={styles.actionsRowCompact}>
                  <View style={styles.leftActions}>
                    <View style={[styles.paymentBadge, lead.payment_status === 'Paid' ? styles.paidBg : styles.unpaidBg]}>
                      <Text style={[styles.paymentBadgeText, lead.payment_status === 'Paid' ? { color: COLORS.success } : { color: COLORS.textSecondary }]}>
                        {lead.payment_status || 'Unpaid'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.rightIconActions}>
                    {/* Call Icon Button */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: COLORS.primary + '25', backgroundColor: COLORS.primary + '08' }]}
                      onPress={() => handleCall(lead.contact_number)}
                      disabled={!lead.contact_number}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.iconActionText, { color: COLORS.primary }, !lead.contact_number && styles.disabledIcon]}>📞</Text>
                    </TouchableOpacity>

                    {/* Email Icon Button */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: COLORS.warning + '25', backgroundColor: COLORS.warning + '08' }]}
                      onPress={() => handleEmail(lead.email)}
                      disabled={!lead.email}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.iconActionText, { color: COLORS.warning }, !lead.email && styles.disabledIcon]}>✉️</Text>
                    </TouchableOpacity>

                    {/* Update Lead Icon Button */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: COLORS.purple + '25', backgroundColor: COLORS.purple + '08' }]}
                      onPress={() => openUpdateModal(lead)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.iconActionText, { color: COLORS.purple }]}>✏️</Text>
                    </TouchableOpacity>

                    {/* View Logs Icon Button */}
                    <TouchableOpacity
                      style={[styles.iconActionBtn, { borderColor: COLORS.success + '25', backgroundColor: COLORS.success + '08' }]}
                      onPress={() => setSelectedLeadForLogs(lead)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.iconActionText, { color: COLORS.success }]}>📜</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) for adding leads */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          setNewLeadName('');
          setNewLeadEmail('');
          setNewLeadPhone('');
          setNewLeadValue('');
          setNewLeadSource('Google');
          setNewLeadRemarks('');
          setShowSourceDropdown(false);
          setShowAddLeadModal(true);
        }}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* ================= MODAL: ADD LEAD ================= */}
      <Modal
        visible={showAddLeadModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddLeadModal(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={styles.keyboardAvoidContainer}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={[styles.modalCard, styles.addLeadModalCard]}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Create New Lead</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setShowAddLeadModal(false)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.inputLabel}>Lead Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Acme Corporation or Jane Doe"
                  placeholderTextColor={COLORS.textSecondary}
                  value={newLeadName}
                  onChangeText={setNewLeadName}
                />

                <View style={styles.formRow}>
                  <View style={styles.formCol}>
                    <Text style={styles.inputLabel}>Email Address</Text>
                    <TextInput
                      style={styles.modalInput}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="e.g. john@acme.com"
                      placeholderTextColor={COLORS.textSecondary}
                      value={newLeadEmail}
                      onChangeText={setNewLeadEmail}
                    />
                  </View>
                  <View style={styles.formCol}>
                    <Text style={styles.inputLabel}>Contact Number</Text>
                    <TextInput
                      style={styles.modalInput}
                      keyboardType="phone-pad"
                      placeholder="e.g. +1 (555) 012-3456"
                      placeholderTextColor={COLORS.textSecondary}
                      value={newLeadPhone}
                      onChangeText={setNewLeadPhone}
                    />
                  </View>
                </View>

                <View style={styles.formRow}>
                  <View style={styles.formCol}>
                    <Text style={styles.inputLabel}>Source</Text>
                    <TouchableOpacity
                      style={styles.dropdownBtn}
                      onPress={() => setActivePicker('source')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.dropdownBtnText}>{newLeadSource}</Text>
                      <Text style={styles.dropdownArrow}>▼</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.formCol}>
                    <Text style={styles.inputLabel}>Status</Text>
                    <TouchableOpacity
                      style={styles.dropdownBtn}
                      onPress={() => setActivePicker('status')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.dropdownBtnText}>{newLeadStatus}</Text>
                      <Text style={styles.dropdownArrow}>▼</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={styles.inputLabel}>Estimated Value (₹)</Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  placeholder="e.g. 5000.00"
                  placeholderTextColor={COLORS.textSecondary}
                  value={newLeadValue}
                  onChangeText={setNewLeadValue}
                />

                <Text style={styles.inputLabel}>Remarks</Text>
                <TextInput
                  style={[styles.modalInput, styles.multilineInput]}
                  multiline={true}
                  numberOfLines={3}
                  placeholder="General remarks, notes, or background information about this lead..."
                  placeholderTextColor={COLORS.textSecondary}
                  value={newLeadRemarks}
                  onChangeText={setNewLeadRemarks}
                />
              </ScrollView>

              <View style={styles.modalDivider} />

              {/* Footer Buttons: Pinned to bottom of Card outside ScrollView */}
              <View style={styles.modalFooterRowRight}>
                <TouchableOpacity
                  style={styles.cancelActionBtn}
                  onPress={() => setShowAddLeadModal(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelActionText}>Cancel</Text>
                </TouchableOpacity>

                {creatingLead ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginHorizontal: 24 }} />
                ) : (
                  <TouchableOpacity
                    style={styles.createActionBtn}
                    onPress={handleCreateLead}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.createActionText}>Create Lead</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Beautiful Inline Picker Overlay Layer (Locks layout, works natively on iOS) */}
              {activePicker !== null && (
                <View style={StyleSheet.absoluteFillObject}>
                  <View style={styles.inlinePickerContainer}>
                    <Text style={styles.pickerTitle}>
                      {activePicker === 'source' ? 'Select Lead Source' : 'Select Lead Status'}
                    </Text>
                    <View style={styles.pickerDivider} />
                    <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                      {(activePicker === 'source' ? leadSources : ['New', 'Contacted', 'Qualified', 'Closed', 'Lost']).map((opt) => {
                        const active = (activePicker === 'source' ? newLeadSource : newLeadStatus) === opt;
                        return (
                          <TouchableOpacity
                            key={opt}
                            style={[styles.pickerItem, active && styles.pickerItemActive]}
                            onPress={() => {
                              if (activePicker === 'source') {
                                setNewLeadSource(opt);
                              } else {
                                setNewLeadStatus(opt);
                              }
                              setActivePicker(null);
                            }}
                            activeOpacity={0.7}
                          >
                            <Text style={[styles.pickerItemText, active && styles.pickerItemTextActive]}>
                              {opt}
                            </Text>
                            {active && <Text style={styles.pickerCheck}>✓</Text>}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    <TouchableOpacity style={styles.pickerCancelBtn} onPress={() => setActivePicker(null)} activeOpacity={0.8}>
                      <Text style={styles.pickerCancelText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* ================= MODAL: UPDATE LEAD ================= */}
      <Modal
        visible={selectedLeadForUpdate !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedLeadForUpdate(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Lead Status</Text>
            <Text style={styles.modalSubtitle}>{selectedLeadForUpdate?.name}</Text>
            
            <Text style={styles.inputLabel}>Status</Text>
            <View style={styles.statusSelectRow}>
              {(['Contacted', 'Closed', 'Lost'] as FilterType[]).map((status) => {
                const active = editStatus === status;
                let activeColor = COLORS.primary;
                if (status === 'Closed') activeColor = COLORS.success;
                if (status === 'Lost') activeColor = COLORS.danger;
                
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusSelectPill,
                      active && { borderColor: activeColor, backgroundColor: activeColor + '12' }
                    ]}
                    onPress={() => setEditStatus(status)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.statusSelectPillText, active && { color: activeColor, fontWeight: '800' }]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            
            <Text style={styles.inputLabel}>Estimated Value (INR)</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={editValue}
              onChangeText={setEditValue}
              placeholder="Enter lead value"
              placeholderTextColor={COLORS.textSecondary}
            />
            
            <Text style={styles.inputLabel}>Remarks</Text>
            <TextInput
              style={[styles.modalInput, styles.multilineInput]}
              multiline={true}
              numberOfLines={3}
              value={editRemarks}
              onChangeText={setEditRemarks}
              placeholder="Enter lead remarks/notes..."
              placeholderTextColor={COLORS.textSecondary}
            />
            
            {savingLead ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 16 }} />
            ) : (
              <View style={styles.modalActionsRow}>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.cancelBtn]} 
                  onPress={() => setSelectedLeadForUpdate(null)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalBtn, styles.saveBtn]} 
                  onPress={saveLeadUpdate}
                >
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL: ACTIVITY LOGS TIMELINE ================= */}
      <Modal
        visible={selectedLeadForLogs !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedLeadForLogs(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.logsModalCard]}>
            <View style={styles.logsHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Interaction Logs</Text>
                <Text style={styles.modalSubtitle}>
                  👤 {selectedLeadForLogs?.name} {selectedLeadForLogs?.contact_number ? `\n📞 ${selectedLeadForLogs.contact_number}` : ''}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.closeLogsBtn} 
                onPress={() => setSelectedLeadForLogs(null)}
              >
                <Text style={styles.closeLogsBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {fetchingLogs ? (
              <View style={styles.logsLoaderContainer}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.logsLoaderText}>Syncing activity history...</Text>
              </View>
            ) : (
              <ScrollView style={styles.logsScroll} showsVerticalScrollIndicator={false}>
                {logs.length === 0 ? (
                  <Text style={styles.noLogsText}>No logged interactions for this lead.</Text>
                ) : (
                  <View style={styles.timelineContainer}>
                    {logs.map((log, index) => {
                      let dotColor = COLORS.textSecondary;
                      if (log.activity_type === 'Call') dotColor = COLORS.primary;
                      if (log.activity_type === 'Email') dotColor = COLORS.warning;
                      if (log.activity_type === 'Meeting') dotColor = COLORS.success;
                      if (log.activity_type === 'Note') dotColor = COLORS.purple;
                      
                      return (
                        <View key={log.id || index} style={styles.timelineItem}>
                          <View style={styles.timelineLeft}>
                            <View style={[styles.timelineDot, { backgroundColor: dotColor }]} />
                            {index < logs.length - 1 && <View style={styles.timelineLine} />}
                          </View>
                          <View style={styles.timelineContent}>
                            <View style={styles.timelineHeader}>
                              <Text style={styles.timelineType}>{log.activity_type} logged</Text>
                              <Text style={styles.timelineTime}>{log.logged_at ? log.logged_at.split(' ')[1] || log.logged_at : ''}</Text>
                            </View>
                            <Text style={styles.timelineDetails}>{log.details}</Text>
                            <Text style={styles.timelineAgent}>By: {log.agent_name} | {log.logged_at ? log.logged_at.split(' ')[0] : ''}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
                
                <View style={styles.divider} />
                
                {/* Log new activity subform */}
                <Text style={styles.logNewTitle}>Log New Interaction</Text>
                
                <View style={styles.typeSelectRow}>
                  {(['Call', 'Email', 'Meeting', 'Note'] as const).map((type) => {
                    const active = newLogType === type;
                    let activeColor = COLORS.primary;
                    if (type === 'Email') activeColor = COLORS.warning;
                    if (type === 'Meeting') activeColor = COLORS.success;
                    if (type === 'Note') activeColor = COLORS.purple;
                    
                    return (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.typeSelectPill,
                          active && { borderColor: activeColor, backgroundColor: activeColor + '12' }
                        ]}
                        onPress={() => setNewLogType(type)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.typeSelectPillText, active && { color: activeColor, fontWeight: '800' }]}>
                          {type}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                
                <TextInput
                  style={[styles.modalInput, styles.multilineInput]}
                  multiline={true}
                  numberOfLines={2}
                  value={newLogDetails}
                  onChangeText={setNewLogDetails}
                  placeholder="Write details of the interaction..."
                  placeholderTextColor={COLORS.textSecondary}
                />
                
                {loggingActivity ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 12 }} />
                ) : (
                  <TouchableOpacity style={styles.addLogBtn} onPress={addNewActivityLog}>
                    <Text style={styles.addLogBtnText}>Save Log</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL: UPDATE LEAD ================= */}
      <Modal
        visible={selectedLeadForUpdate !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedLeadForUpdate(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Lead Status</Text>
            <Text style={styles.modalSubtitle}>{selectedLeadForUpdate?.name}</Text>
            
            <Text style={styles.inputLabel}>Status</Text>
            <View style={styles.statusSelectRow}>
              {(['Contacted', 'Closed', 'Lost'] as FilterType[]).map((status) => {
                const active = editStatus === status;
                let activeColor = COLORS.primary;
                if (status === 'Closed') activeColor = COLORS.success;
                if (status === 'Lost') activeColor = COLORS.danger;
                
                return (
                  <TouchableOpacity
                    key={status}
                    style={[
                      styles.statusSelectPill,
                      active && { borderColor: activeColor, backgroundColor: activeColor + '12' }
                    ]}
                    onPress={() => setEditStatus(status)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.statusSelectPillText, active && { color: activeColor, fontWeight: '800' }]}>
                      {status}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            
            <Text style={styles.inputLabel}>Estimated Value (INR)</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={editValue}
              onChangeText={setEditValue}
              placeholder="Enter lead value"
              placeholderTextColor={COLORS.textSecondary}
            />
            
            <Text style={styles.inputLabel}>Remarks</Text>
            <TextInput
              style={[styles.modalInput, styles.multilineInput]}
              multiline={true}
              numberOfLines={3}
              value={editRemarks}
              onChangeText={setEditRemarks}
              placeholder="Enter remarks"
              placeholderTextColor={COLORS.textSecondary}
            />
            
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setSelectedLeadForUpdate(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              
              {savingLead ? (
                <ActivityIndicator size="small" color={COLORS.primary} style={{ flex: 1 }} />
              ) : (
                <TouchableOpacity
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={saveLeadUpdate}
                  activeOpacity={0.8}
                >
                  <Text style={styles.saveBtnText}>Update Lead</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Filter Pill Component
interface FilterPillProps {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
  activeColor?: string;
}

function FilterPill({ label, count, active, onPress, activeColor = COLORS.primary }: FilterPillProps) {
  return (
    <TouchableOpacity
      style={[
        styles.pill,
        active && { backgroundColor: 'rgba(99, 102, 241, 0.12)', borderColor: activeColor }
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.pillLabel, active && { color: activeColor, fontWeight: '700' }]}>
        {label}
      </Text>
      <View style={[styles.pillCountBg, active && { backgroundColor: activeColor }]}>
        <Text style={[styles.pillCount, active && { color: '#FFF' }]}>{count}</Text>
      </View>
    </TouchableOpacity>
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
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchInput: {
    height: 44,
    backgroundColor: COLORS.cardBg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 16,
    color: COLORS.text,
    fontSize: 14,
  },
  filterWrapper: {
    height: 48,
    marginBottom: 8,
  },
  filterScroll: {
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyIcon: {
    fontSize: 54,
    marginBottom: 16,
    color: COLORS.textSecondary,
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
  leadDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sourceBadgeBg: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  remarksSnippet: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 6,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 12,
  },
  actionsRowCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftActions: {
    flex: 1,
    justifyContent: 'center',
  },
  paymentBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  paidBg: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  unpaidBg: {
    backgroundColor: 'rgba(156, 163, 175, 0.08)',
  },
  paymentBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  rightIconActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  iconActionText: {
    fontSize: 14,
  },
  disabledIcon: {
    opacity: 0.3,
  },
  valueLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginRight: 6,
  },
  valueText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  // Pill styling
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.cardBg,
    marginRight: 8,
    height: 32,
  },
  pillLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginRight: 6,
  },
  pillCountBg: {
    backgroundColor: '#1E2235',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillCount: {
    fontSize: 10,
    color: COLORS.textSecondary,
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
    width: '92%',
    maxWidth: 460,
    backgroundColor: COLORS.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 20,
  },
  addLeadModalCard: {
    maxHeight: '90%',
  },
  logsModalCard: {
    height: '80%',
    maxHeight: 650,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 8,
  },
  statusSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statusSelectPill: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statusSelectPillText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  modalInput: {
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    color: COLORS.text,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    marginBottom: 12,
  },
  multilineInput: {
    height: 80,
    paddingTop: 10,
    textAlignVertical: 'top',
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },

  // Logs Modal specific styles
  logsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
    paddingBottom: 10,
    marginBottom: 10,
  },
  closeLogsBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeLogsBtnText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  logsLoaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logsLoaderText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 10,
  },
  noLogsText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 40,
  },
  logsScroll: {
    flex: 1,
  },
  timelineContainer: {
    paddingLeft: 8,
    paddingRight: 4,
    paddingVertical: 10,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 12,
    width: 14,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    zIndex: 2,
  },
  timelineLine: {
    width: 1.5,
    backgroundColor: COLORS.divider,
    position: 'absolute',
    top: 14,
    bottom: -16,
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    backgroundColor: 'rgba(8, 9, 14, 0.3)',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(30, 34, 53, 0.4)',
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  timelineType: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  timelineTime: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  timelineDetails: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  timelineAgent: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 6,
    textAlign: 'right',
  },
  logNewTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
    marginTop: 10,
  },
  typeSelectPill: {
    flex: 1,
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 3,
  },
  typeSelectPillText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  typeSelectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addLogBtn: {
    backgroundColor: COLORS.primary,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  addLogBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 12,
  },
  
  // Floating Action Button (FAB)
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  fabText: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '300',
  },

  // Modal Structure
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalScroll: {
    flexShrink: 1,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -4,
  },
  formCol: {
    flex: 1,
    marginHorizontal: 4,
  },
  modalDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 12,
  },

  // Dropdown Styling
  dropdownBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
  },
  dropdownBtnText: {
    fontSize: 12,
    color: COLORS.text,
  },
  dropdownArrow: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  dropdownList: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 6,
    marginBottom: 12,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  dropdownItemActive: {
    backgroundColor: COLORS.primary + '20',
  },
  dropdownItemText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  dropdownItemTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  submitBtn: {
    backgroundColor: COLORS.primary,
    height: 42,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '800',
  },
  
  // Custom Modal Footer Layout
  keyboardAvoidContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalFooterRowRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 4,
  },
  cancelActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginRight: 10,
  },
  cancelActionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  createActionBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  createActionText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // Premium Modal Picker Selector
  inlinePickerContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.cardBg,
    borderRadius: 14,
    padding: 16,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 4,
  },
  pickerDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 12,
  },
  pickerScroll: {
    flex: 1,
    marginVertical: 4,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  pickerItemActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
  },
  pickerItemText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  pickerItemTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  pickerCheck: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '800',
  },
  pickerCancelBtn: {
    marginTop: 10,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerCancelText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
});
