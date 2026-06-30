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
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import axios from 'axios';
import DateTimePicker from '@react-native-community/datetimepicker';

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

interface TasksScreenProps {
  user: any;
  token: string | null;
}

export default function SalesAssociateTasks({ user, token }: TasksScreenProps) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tabs
  const [activeTab, setActiveTab] = useState<'Pending' | 'Completed' | 'All'>('Pending');

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Schedule Task Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [dueDateObj, setDueDateObj] = useState(new Date());
  const [tempDueDate, setTempDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [savingTask, setSavingTask] = useState(false);

  // Lead Dropdown Search
  const [leadSearchText, setLeadSearchText] = useState('');
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);

  const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

  const fetchTasksAndLeads = async (isRefreshing = false) => {
    if (!token) {
      setError('Authentication token missing.');
      setLoading(false);
      return;
    }

    if (!isRefreshing) setLoading(true);
    setError(null);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
      },
    };

    try {
      // 1. Fetch Tasks
      const tasksUrl = `https://workforce.sarsspl.com/api/tasks?agent_name=${encodeURIComponent(userName)}`;
      const tasksResponse = await axios.get(tasksUrl, config);
      
      // 2. Fetch Leads (to link tasks to leads in creation form)
      const leadsResponse = await axios.get('https://workforce.sarsspl.com/api/leads', config);

      if (tasksResponse.data?.success) {
        setTasks(tasksResponse.data.data || []);
      } else {
        setError('Failed to fetch tasks list.');
      }

      if (leadsResponse.data?.success) {
        // Filter leads assigned to current agent
        const myLeads = (leadsResponse.data.data || []).filter((l: any) => l.agent === userName);
        setLeads(myLeads);
      }
    } catch (err: any) {
      console.error('Error syncing tasks page:', err);
      setError('Unable to sync tasks. Please check your network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksAndLeads();
  }, [token]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTasksAndLeads(true);
    setRefreshing(false);
  };

  // Toggle Task Status
  const toggleTaskStatus = async (task: any) => {
    if (!token) return;
    const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';

    // Optimistic Update
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      id: task.id,
      status: newStatus,
    };

    try {
      const response = await axios.put('https://workforce.sarsspl.com/api/tasks', payload, config);
      if (!response.data?.success) {
        // Rollback on failure
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: task.status } : t));
        alert(response.data?.error || 'Failed to update task status.');
      }
    } catch (err) {
      console.error('Error toggling task status:', err);
      // Rollback
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: task.status } : t));
      alert('Network error while updating task status.');
    }
  };

  // Schedule Task API
  const handleScheduleTask = async () => {
    if (!token) return;
    if (!newTaskTitle.trim()) {
      alert('Please enter a task title.');
      return;
    }

    setSavingTask(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    // Format Date to YYYY-MM-DD
    const yyyy = dueDateObj.getFullYear();
    const mm = String(dueDateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dueDateObj.getDate()).padStart(2, '0');
    const formattedDueDate = `${yyyy}-${mm}-${dd}`;

    const payload = {
      agent_name: userName,
      title: newTaskTitle.trim(),
      due_date: formattedDueDate,
      lead_id: selectedLeadId || null,
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/tasks', payload, config);
      if (response.data?.success) {
        alert('Task scheduled successfully!');
        setNewTaskTitle('');
        setSelectedLeadId(null);
        setDueDateObj(new Date());
        setLeadSearchText('');
        setShowScheduleModal(false);
        await fetchTasksAndLeads(true);
      } else {
        alert(response.data?.error || 'Failed to schedule task.');
      }
    } catch (err: any) {
      console.error('Error scheduling task:', err);
      alert('Network error while scheduling task.');
    } finally {
      setSavingTask(false);
    }
  };

  // Calculations & Filtering
  const todayStr = new Date().toISOString().split('T')[0];
  
  const pendingTasks = tasks.filter(t => t.status === 'Pending');
  const completedTasks = tasks.filter(t => t.status === 'Completed');
  const overdueTasksCount = pendingTasks.filter(t => t.due_date && t.due_date !== '0000-00-00' && t.due_date < todayStr).length;

  const filteredTasks = tasks.filter(task => {
    // 1. Filter by Tab
    if (activeTab === 'Pending' && task.status !== 'Pending') return false;
    if (activeTab === 'Completed' && task.status !== 'Completed') return false;

    // 2. Filter by Search Query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const titleMatch = task.title?.toLowerCase().includes(query);
      const leadMatch = task.lead_name?.toLowerCase().includes(query);
      return titleMatch || leadMatch;
    }
    return true;
  });

  const selectedLead = leads.find(l => l.id === selectedLeadId);

  // Filter leads in search dropdown
  const filteredLeadsDropdown = leads.filter(l =>
    l.name?.toLowerCase().includes(leadSearchText.toLowerCase()) ||
    l.phone?.toLowerCase().includes(leadSearchText.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Syncing tasks & schedules...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => fetchTasksAndLeads()}>
          <Text style={styles.retryButtonText}>Retry Sync</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Task Summary Badges */}
      <View style={styles.statsRow}>
        <View style={[styles.statBox, { borderLeftColor: COLORS.warning }]}>
          <Text style={styles.statVal}>{pendingTasks.length}</Text>
          <Text style={styles.statLabel}>Pending Tasks</Text>
        </View>
        <View style={[styles.statBox, { borderLeftColor: COLORS.danger }]}>
          <Text style={[styles.statVal, { color: COLORS.danger }]}>{overdueTasksCount}</Text>
          <Text style={styles.statLabel}>Overdue</Text>
        </View>
        <View style={[styles.statBox, { borderLeftColor: COLORS.success }]}>
          <Text style={[styles.statVal, { color: COLORS.success }]}>{completedTasks.length}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Tabs Menu */}
      <View style={styles.tabsContainer}>
        {(['Pending', 'Completed', 'All'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabButtonText, activeTab === tab && styles.tabButtonTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search Input Bar */}
      <View style={styles.searchWrapper}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search tasks or associated clients..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
            <Text style={styles.clearSearchText}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Task List */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        {filteredTasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No tasks found</Text>
            <Text style={styles.emptySub}>Schedule follow-ups and complete checklists to stay organized.</Text>
          </View>
        ) : (
          filteredTasks.map((task) => {
            const isCompleted = task.status === 'Completed';
            const hasDueDate = task.due_date && task.due_date !== '0000-00-00';
            const isOverdue = !isCompleted && hasDueDate && task.due_date < todayStr;
            const isDueToday = !isCompleted && hasDueDate && task.due_date === todayStr;

            let dateBadgeColor = COLORS.textSecondary;
            let dateBadgeBg = 'rgba(156, 163, 175, 0.08)';
            if (isOverdue) {
              dateBadgeColor = COLORS.danger;
              dateBadgeBg = 'rgba(239, 68, 68, 0.12)';
            } else if (isDueToday) {
              dateBadgeColor = COLORS.warning;
              dateBadgeBg = 'rgba(245, 158, 11, 0.12)';
            } else if (isCompleted) {
              dateBadgeColor = COLORS.success;
              dateBadgeBg = 'rgba(16, 185, 129, 0.08)';
            }

            return (
              <View key={task.id} style={[styles.taskCard, isCompleted && styles.taskCardCompleted]}>
                {/* Circular checkbox status */}
                <TouchableOpacity
                  style={[styles.checkbox, isCompleted && styles.checkboxChecked]}
                  onPress={() => toggleTaskStatus(task)}
                  activeOpacity={0.8}
                >
                  {isCompleted ? <Text style={styles.checkMark}>✓</Text> : null}
                </TouchableOpacity>

                {/* Content */}
                <View style={styles.taskContent}>
                  <Text style={[styles.taskTitle, isCompleted && styles.taskTitleCompleted]}>
                    {task.title}
                  </Text>
                  
                  {task.lead_name ? (
                    <Text style={styles.leadAssociation}>
                      👤 Client: <Text style={styles.leadNameHighlight}>{task.lead_name}</Text>
                    </Text>
                  ) : (
                    <Text style={styles.leadAssociationNone}>General Task</Text>
                  )}

                  {/* Due Date Badge */}
                  {hasDueDate ? (
                    <View style={[styles.dateBadge, { backgroundColor: dateBadgeBg }]}>
                      <Text style={[styles.dateBadgeText, { color: dateBadgeColor }]}>
                        📅 Due: {task.due_date} {isOverdue ? '(Overdue)' : isDueToday ? '(Today)' : ''}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Floating Action Button for scheduling tasks */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          setNewTaskTitle('');
          setSelectedLeadId(null);
          setDueDateObj(new Date());
          setLeadSearchText('');
          setShowLeadDropdown(false);
          setShowScheduleModal(true);
        }}
        activeOpacity={0.9}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* ================= MODAL: SCHEDULE NEW TASK ================= */}
      <Modal
        visible={showScheduleModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Schedule New Task</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setShowScheduleModal(false)}>
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
                <Text style={styles.fieldLabel}>Task Title *</Text>
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. Call client to verify documents"
                  placeholderTextColor={COLORS.textSecondary}
                  value={newTaskTitle}
                  onChangeText={setNewTaskTitle}
                />

                <Text style={styles.fieldLabel}>Associate with Lead (Optional)</Text>
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setShowLeadDropdown(!showLeadDropdown)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dropdownBtnText, !selectedLeadId && { color: COLORS.textSecondary }]}>
                    {selectedLead ? `${selectedLead.name} (${selectedLead.phone || 'No phone'})` : 'Select Associated Lead'}
                  </Text>
                  <Text style={styles.dropdownArrow}>{showLeadDropdown ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {showLeadDropdown && (
                  <View style={styles.dropdownContainer}>
                    <TextInput
                      style={styles.dropdownSearchInput}
                      placeholder="Search leads by name or phone..."
                      placeholderTextColor={COLORS.textSecondary}
                      value={leadSearchText}
                      onChangeText={setLeadSearchText}
                    />
                    <ScrollView style={styles.dropdownList} keyboardShouldPersistTaps="handled">
                      <TouchableOpacity
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSelectedLeadId(null);
                          setShowLeadDropdown(false);
                        }}
                      >
                        <Text style={[styles.dropdownItemText, !selectedLeadId && { color: COLORS.primary, fontWeight: '700' }]}>
                          None (General Task)
                        </Text>
                      </TouchableOpacity>
                      {filteredLeadsDropdown.map((lead) => (
                        <TouchableOpacity
                          key={lead.id}
                          style={[styles.dropdownItem, selectedLeadId === lead.id && { backgroundColor: COLORS.primary + '15' }]}
                          onPress={() => {
                            setSelectedLeadId(lead.id);
                            setShowLeadDropdown(false);
                          }}
                        >
                          <Text style={[styles.dropdownItemText, selectedLeadId === lead.id && { color: COLORS.primary, fontWeight: '700' }]}>
                            {lead.name} {lead.phone ? `(${lead.phone})` : ''}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {filteredLeadsDropdown.length === 0 && (
                        <Text style={styles.dropdownEmptyText}>No matching leads found.</Text>
                      )}
                    </ScrollView>
                  </View>
                )}

                <Text style={styles.fieldLabel}>Due Date *</Text>
                <TouchableOpacity
                  style={styles.datePickerBtn}
                  onPress={() => {
                    setTempDueDate(dueDateObj);
                    setShowDatePicker(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.datePickerText}>
                    {dueDateObj.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                  </Text>
                  <Text style={styles.datePickerIcon}>📅</Text>
                </TouchableOpacity>

                {savingTask ? (
                  <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 20 }} />
                ) : (
                  <TouchableOpacity style={styles.submitBtn} onPress={handleScheduleTask}>
                    <Text style={styles.submitBtnText}>Schedule Task</Text>
                  </TouchableOpacity>
                )}

                <View style={{ height: 20 }} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* iOS Date Picker Drawer Modal */}
      {showDatePicker && Platform.OS === 'ios' && (
        <Modal
          transparent={true}
          animationType="fade"
          visible={showDatePicker}
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.dateModalOverlay}>
            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.datePickerCancelText}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.datePickerTitle}>Select Due Date</Text>
                <TouchableOpacity onPress={() => {
                  setDueDateObj(tempDueDate);
                  setShowDatePicker(false);
                }}>
                  <Text style={styles.datePickerDoneText}>Confirm</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDueDate}
                mode="date"
                display="spinner"
                themeVariant="dark"
                onChange={(event: any, selectedDate?: Date) => {
                  if (selectedDate) {
                    setTempDueDate(selectedDate);
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Native Date Picker */}
      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={dueDateObj}
          mode="date"
          display="default"
          onChange={(event: any, selectedDate?: Date) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setDueDateObj(selectedDate);
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  loadingContainer: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { color: COLORS.textSecondary, marginTop: 14, fontSize: 14, fontWeight: '600' },
  errorIcon: { fontSize: 48, marginBottom: 16 },
  errorText: { color: COLORS.danger, fontSize: 14, textAlign: 'center', marginBottom: 20 },
  retryButton: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryButtonText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

  // Stats
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, marginBottom: 10 },
  statBox: { flex: 1, backgroundColor: COLORS.cardBg, borderRadius: 8, borderWidth: 1, borderColor: COLORS.cardBorder, borderLeftWidth: 4, padding: 12, marginHorizontal: 4 },
  statVal: { fontSize: 18, fontWeight: '800', color: COLORS.warning, marginBottom: 2 },
  statLabel: { fontSize: 9, color: COLORS.textSecondary, fontWeight: '600' },

  // Tabs
  tabsContainer: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: COLORS.cardBg, borderRadius: 8, padding: 4, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 10 },
  tabButton: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  tabButtonActive: { backgroundColor: COLORS.primary },
  tabButtonText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '700' },
  tabButtonTextActive: { color: '#FFF' },

  // Search
  searchWrapper: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 10, position: 'relative' },
  searchInput: { flex: 1, backgroundColor: COLORS.cardBg, borderColor: COLORS.cardBorder, borderRadius: 8, borderWidth: 1, color: COLORS.text, paddingHorizontal: 14, height: 42, fontSize: 12 },
  clearSearchBtn: { position: 'absolute', right: 12, top: 12, width: 18, height: 18, justifyContent: 'center', alignItems: 'center' },
  clearSearchText: { color: COLORS.textSecondary, fontSize: 12 },

  // List
  listContainer: { padding: 16, paddingTop: 4, paddingBottom: 80 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16, opacity: 0.6 },
  emptyText: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 20 },

  // Cards
  taskCard: { flexDirection: 'row', backgroundColor: COLORS.cardBg, borderRadius: 12, borderWidth: 1, borderColor: COLORS.cardBorder, padding: 12, marginBottom: 10, alignItems: 'flex-start' },
  taskCardCompleted: { opacity: 0.7, borderColor: COLORS.divider },
  checkbox: { width: 22, height: 22, borderRadius: 11, borderColor: COLORS.primary, borderWidth: 1.5, marginRight: 12, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  checkboxChecked: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  checkMark: { color: '#FFF', fontSize: 12, fontWeight: '800' },

  taskContent: { flex: 1 },
  taskTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, lineHeight: 18 },
  taskTitleCompleted: { textDecorationLine: 'line-through', color: COLORS.textSecondary },
  leadAssociation: { fontSize: 11, color: COLORS.textSecondary, marginTop: 4 },
  leadNameHighlight: { color: COLORS.primary, fontWeight: '600' },
  leadAssociationNone: { fontSize: 10, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 4 },
  dateBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 8 },
  dateBadgeText: { fontSize: 9, fontWeight: '700' },

  // FAB
  fab: { position: 'absolute', right: 20, bottom: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 5 },
  fabText: { color: '#FFF', fontSize: 28, fontWeight: '300' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '92%', maxWidth: 420, backgroundColor: COLORS.cardBg, borderRadius: 16, borderWidth: 1, borderColor: COLORS.cardBorder, padding: 16, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  closeBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.12)', justifyContent: 'center', alignItems: 'center' },
  closeBtnText: { color: COLORS.danger, fontSize: 12, fontWeight: '800' },
  modalScroll: { flexGrow: 0 },

  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text, marginBottom: 6, marginTop: 10 },
  inputField: { backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, color: COLORS.text, paddingHorizontal: 12, height: 40, fontSize: 12, marginBottom: 12 },

  // Dropdown Link to Lead
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 12, height: 40, marginBottom: 12 },
  dropdownBtnText: { fontSize: 12, color: COLORS.text },
  dropdownArrow: { fontSize: 10, color: COLORS.textSecondary },
  
  dropdownContainer: { backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 12, maxHeight: 200, padding: 8 },
  dropdownSearchInput: { backgroundColor: COLORS.cardBg, borderRadius: 4, borderWidth: 1, borderColor: COLORS.cardBorder, color: COLORS.text, paddingHorizontal: 8, height: 32, fontSize: 11, marginBottom: 8 },
  dropdownList: { maxHeight: 150 },
  dropdownItem: { paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  dropdownItemText: { fontSize: 12, color: COLORS.textSecondary },
  dropdownEmptyText: { fontSize: 11, color: COLORS.textSecondary, fontStyle: 'italic', padding: 8, textAlign: 'center' },

  // Date
  datePickerBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 12, height: 40, marginBottom: 20 },
  datePickerText: { fontSize: 12, color: COLORS.text },
  datePickerIcon: { fontSize: 14 },

  submitBtn: { backgroundColor: COLORS.primary, height: 42, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },

  // Date Picker Modal (iOS)
  dateModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  datePickerContainer: { backgroundColor: COLORS.cardBg, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 24, borderWidth: 1, borderColor: COLORS.cardBorder },
  datePickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  datePickerTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  datePickerCancelText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  datePickerDoneText: { color: COLORS.primary, fontSize: 13, fontWeight: '800' },
});
