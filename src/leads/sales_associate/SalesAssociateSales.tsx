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
  primary: '#3B82F6',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  purple: '#8B5CF6',
};

interface SalesScreenProps {
  user: any;
  token: string | null;
}

type SalesStatusType = 'Pending' | 'Processing' | 'Delivered' | 'Cancelled';

const PAYMENT_METHODS = [
  'Select Method',
  'Bank Transfer',
  'UPI / QR Code',
  'Credit/Debit Card',
  'Cash',
  'Cheque',
  'Other',
];

export default function SalesAssociateSales({ user, token }: SalesScreenProps) {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [selectedSale, setSelectedSale] = useState<any | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [fetchingPayments, setFetchingPayments] = useState(false);

  // Deal Execution Form States
  const [deliveryStatus, setDeliveryStatus] = useState<SalesStatusType>('Pending');
  const [deliveryRemarks, setDeliveryRemarks] = useState('');
  const [savingDelivery, setSavingDelivery] = useState(false);

  // Record Payment Form States
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Select Method');
  const [payDateObj, setPayDateObj] = useState(new Date());
  const [tempDate, setTempDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [payReference, setPayReference] = useState('');
  const [recordingPayment, setRecordingPayment] = useState(false);

  // Payment Method Dropdown State
  const [showMethodDropdown, setShowMethodDropdown] = useState(false);
  // Delivery Status Dropdown State
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  const fetchLeads = async (isRefreshing = false) => {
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
      const response = await axios.get('https://workforce.sarsspl.com/api/leads', config);
      if (response.data?.success) {
        setLeads(response.data.data || []);
      } else {
        setError('Failed to fetch sales database.');
      }
    } catch (err: any) {
      console.error('Error fetching leads:', err);
      setError('Unable to sync sales data. Please check your network connection.');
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

  const userName = `${user?.first_name || 'Vishal'} ${user?.last_name || 'Yadav'}`;

  // Filter only my closed-won leads (status Closed or Converted)
  const mySales = leads.filter(l =>
    l.agent === userName && (l.status === 'Closed' || l.status === 'Converted')
  );

  // Calculations
  const totalSalesRevenue = mySales.reduce((acc, l) => acc + parseFloat(String(l.value || 0)), 0);
  const totalPaymentsReceived = mySales.reduce((acc, l) => acc + parseFloat(String(l.received_payment || 0)), 0);
  const outstandingBalance = totalSalesRevenue - totalPaymentsReceived;
  const completedSalesCount = mySales.filter(l => l.sales_status === 'Delivered').length;

  const formatCurrency = (val: number) =>
    `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;


  // Fetch Payment Installments log
  const fetchPayments = async (leadId: number) => {
    if (!token) return;
    setFetchingPayments(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
      },
    };

    try {
      const response = await axios.get(`https://workforce.sarsspl.com/api/payments?lead_id=${leadId}`, config);
      if (response.data?.success) {
        setPayments(response.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching payments log:', err);
    } finally {
      setFetchingPayments(false);
    }
  };

  // Fetch payments when a sale is clicked
  useEffect(() => {
    if (selectedSale) {
      fetchPayments(selectedSale.id);
      setPayAmount('');
      setPayMethod('Select Method');
      const now = new Date();
      setPayDateObj(now);
      setTempDate(now);
      setShowDatePicker(false);
      setPayReference('');
      setDeliveryStatus(selectedSale.sales_status as SalesStatusType || 'Pending');
      setDeliveryRemarks(selectedSale.finalization_remarks || '');
      setShowMethodDropdown(false);
      setShowStatusDropdown(false);
    }
  }, [selectedSale]);

  // Submit Payment Installment API (POST /api/payments)
  const recordInstallment = async () => {
    if (!token || !selectedSale) return;
    if (!payAmount.trim() || parseFloat(payAmount) <= 0) {
      alert('Please enter a valid payment amount.');
      return;
    }
    if (payMethod === 'Select Method') {
      alert('Please select a payment method.');
      return;
    }
    if (!payReference.trim()) {
      alert('Please enter a Reference / UTR ID.');
      return;
    }

    setRecordingPayment(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    // Format Date object to yyyy-mm-dd for API
    const yyyy = payDateObj.getFullYear();
    const mm = String(payDateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(payDateObj.getDate()).padStart(2, '0');
    const apiDate = `${yyyy}-${mm}-${dd}`;

    const payload = {
      lead_id: selectedSale.id,
      amount: parseFloat(payAmount),
      payment_method: payMethod,
      payment_date: apiDate,
      transaction_reference: payReference.trim(),
      remarks: '',
    };

    try {
      const response = await axios.post('https://workforce.sarsspl.com/api/payments', payload, config);
      if (response.data?.success) {
        alert('Payment installment recorded successfully!');
        setPayAmount('');
        setPayMethod('Select Method');
        setPayReference('');
        await fetchPayments(selectedSale.id);
        await fetchLeads(true);
      } else {
        alert(response.data?.error || 'Failed to record payment.');
      }
    } catch (err: any) {
      console.error('Error recording payment:', err);
      alert('Network error while recording installment.');
    } finally {
      setRecordingPayment(false);
    }
  };

  // Submit Delivery Status Update API (PUT /api/leads)
  const saveDeliveryStatus = async () => {
    if (!token || !selectedSale) return;
    setSavingDelivery(true);

    const config = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': String(user?.tenant_id || 1),
        'Content-Type': 'application/json',
      },
    };

    const payload = {
      id: selectedSale.id,
      sales_status: deliveryStatus,
      finalization_remarks: deliveryRemarks.trim() || null,
    };

    try {
      const response = await axios.put('https://workforce.sarsspl.com/api/leads', payload, config);
      if (response.data?.success) {
        alert('Sales status updated!');
        setSelectedSale(null);
        fetchLeads(true);
      } else {
        alert(response.data?.error || 'Failed to update status.');
      }
    } catch (err: any) {
      console.error('Error updating delivery:', err);
      alert('Network error while updating delivery.');
    } finally {
      setSavingDelivery(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Syncing sales history...</Text>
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

  // Compute values for selected sale in modal
  const saleValue = parseFloat(String(selectedSale?.value || 0));
  const saleCollected = parseFloat(String(selectedSale?.received_payment || 0));
  const saleOutstanding = saleValue - saleCollected;
  const salePercent = saleValue > 0 ? Math.min(100, Math.round((saleCollected / saleValue) * 100)) : 0;

  return (
    <View style={styles.container}>
      {/* Metrics Dashboard Cards Grid */}
      <View style={styles.metricsWrapper}>
        <View style={styles.metricsRow}>
          <MetricCard title="Total Won Revenue" value={formatCurrency(totalSalesRevenue)} icon="🏆" color={COLORS.primary} />
          <MetricCard title="Collected Payments" value={formatCurrency(totalPaymentsReceived)} icon="💰" color={COLORS.success} />
        </View>
        <View style={styles.metricsRow}>
          <MetricCard title="Outstanding Balance" value={formatCurrency(outstandingBalance)} icon="⚖️" color={outstandingBalance > 0 ? COLORS.warning : COLORS.success} />
          <MetricCard title="Completed Deliveries" value={`${completedSalesCount} Deals`} icon="📦" color={COLORS.purple} />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Closed-Won Conversions</Text>
      </View>

      {/* Sales List */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        {mySales.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💰</Text>
            <Text style={styles.emptyText}>No sales recorded yet</Text>
            <Text style={styles.emptySub}>Close deals in the pipeline to generate ledger entries.</Text>
          </View>
        ) : (
          mySales.map((lead) => {
            const value = parseFloat(String(lead.value || 0));
            const collected = parseFloat(String(lead.received_payment || 0));
            const percent = value > 0 ? Math.min(100, Math.round((collected / value) * 100)) : 0;

            let payColor = COLORS.textSecondary;
            let payBg = 'rgba(156, 163, 175, 0.08)';
            if (lead.payment_status === 'Paid') { payColor = COLORS.success; payBg = 'rgba(16, 185, 129, 0.12)'; }
            else if (lead.payment_status === 'Partially Paid') { payColor = COLORS.warning; payBg = 'rgba(245, 158, 11, 0.12)'; }

            let saleColor = COLORS.textSecondary;
            let saleBg = 'rgba(156, 163, 175, 0.08)';
            if (lead.sales_status === 'Delivered') { saleColor = COLORS.success; saleBg = 'rgba(16, 185, 129, 0.12)'; }
            else if (lead.sales_status === 'Processing') { saleColor = COLORS.primary; saleBg = 'rgba(59, 130, 246, 0.12)'; }
            else if (lead.sales_status === 'Cancelled') { saleColor = COLORS.danger; saleBg = 'rgba(239, 68, 68, 0.12)'; }

            return (
              <View key={lead.id} style={styles.saleCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.clientName} numberOfLines={1}>{lead.name}</Text>
                  <Text style={styles.dealVal}>{formatCurrency(value)}</Text>
                </View>

                <View style={styles.badgesRow}>
                  <View style={[styles.badge, { backgroundColor: payBg }]}>
                    <Text style={[styles.badgeText, { color: payColor }]}>💳 {lead.payment_status || 'Unpaid'}</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: saleBg }]}>
                    <Text style={[styles.badgeText, { color: saleColor }]}>📦 {lead.sales_status || 'Pending'}</Text>
                  </View>
                </View>

                <View style={styles.progressSection}>
                  <View style={styles.progressLabelRow}>
                    <Text style={styles.progressLabel}>Collected: {formatCurrency(collected)}</Text>
                    <Text style={styles.progressPercent}>{percent}%</Text>
                  </View>
                  <View style={styles.progressBarBg}>
                    <View style={[styles.progressBarFill, { width: `${percent}%`, backgroundColor: percent === 100 ? COLORS.success : COLORS.primary }]} />
                  </View>
                </View>

                <View style={styles.cardDivider} />

                <View style={styles.cardActionsRow}>
                  <Text style={styles.createdDate}>Date: {lead.created_at ? lead.created_at.split(' ')[0] : 'Recent'}</Text>
                  <TouchableOpacity style={styles.manageBtn} onPress={() => setSelectedSale(lead)} activeOpacity={0.8}>
                    <Text style={styles.manageBtnText}>Manage Sale ⚙️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ================= MODAL: FINALIZE SALE & PAYMENTS ================= */}
      <Modal
        visible={selectedSale !== null}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedSale(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={[styles.modalCard, styles.saleModalCard]}>
            {/* Modal Header Title */}
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle} numberOfLines={1}>Finalize Sale & Payments: {selectedSale?.name}</Text>
              <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedSale(null)}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Summary Bar */}
            <View style={styles.summaryBar}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>TOTAL DEAL VALUE</Text>
                <Text style={styles.summaryValue}>{formatCurrency(saleValue)}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>TOTAL PAID SO FAR</Text>
                <Text style={[styles.summaryValue, { color: COLORS.success }]}>{formatCurrency(saleCollected)}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>OUTSTANDING</Text>
                <Text style={[styles.summaryValue, { color: COLORS.danger }]}>{formatCurrency(saleOutstanding)}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>PAYMENT STATUS</Text>
                <View style={[styles.statusTag, {
                  backgroundColor: selectedSale?.payment_status === 'Paid' ? COLORS.success :
                    selectedSale?.payment_status === 'Partially Paid' ? COLORS.warning : COLORS.danger
                }]}>
                  <Text style={styles.statusTagText}>{selectedSale?.payment_status || 'Unpaid'}</Text>
                </View>
              </View>
            </View>

            {/* Progress Row */}
            <View style={styles.collectionProgressRow}>
              <Text style={styles.collectionProgressLabel}>Collection Progress</Text>
              <Text style={styles.collectionProgressPercent}>{salePercent}% Collected</Text>
            </View>
            <View style={styles.progressBarBgModal}>
              <View style={[styles.progressBarFillModal, { width: `${salePercent}%` }]} />
            </View>

            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* ---- SECTION: Deal Execution & Status ---- */}
              <Text style={styles.sectionLabel}>Deal Execution & Status</Text>

              <Text style={styles.fieldLabel}>Sales Status *</Text>
              <TouchableOpacity
                style={styles.dropdownBtn}
                onPress={() => setShowStatusDropdown(!showStatusDropdown)}
                activeOpacity={0.8}
              >
                <Text style={styles.dropdownBtnText}>{deliveryStatus}</Text>
                <Text style={styles.dropdownArrow}>{showStatusDropdown ? '▲' : '▼'}</Text>
              </TouchableOpacity>
              {showStatusDropdown && (
                <View style={styles.dropdownList}>
                  {(['Pending', 'Processing', 'Delivered', 'Cancelled'] as SalesStatusType[]).map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.dropdownItem, deliveryStatus === s && styles.dropdownItemActive]}
                      onPress={() => { setDeliveryStatus(s); setShowStatusDropdown(false); }}
                    >
                      <Text style={[styles.dropdownItemText, deliveryStatus === s && styles.dropdownItemTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.fieldLabel}>Remarks & Delivery Notes</Text>
              <TextInput
                style={[styles.inputField, styles.multilineInput]}
                multiline={true}
                numberOfLines={3}
                placeholder="Enter delivery notes, SLA parameters, or closing remarks..."
                placeholderTextColor={COLORS.textSecondary}
                value={deliveryRemarks}
                onChangeText={setDeliveryRemarks}
              />

              {savingDelivery ? (
                <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />
              ) : (
                <TouchableOpacity style={styles.saveStatusBtn} onPress={saveDeliveryStatus}>
                  <Text style={styles.saveStatusBtnText}>Save Status</Text>
                </TouchableOpacity>
              )}

              <View style={styles.divider} />

              {/* ---- SECTION: Installments / Payments Log ---- */}
              <Text style={styles.sectionLabel}>Installments / Payments Log</Text>

              {fetchingPayments ? (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.fetchingText}>Syncing ledger...</Text>
                </View>
              ) : payments.length === 0 ? (
                <Text style={styles.noPaymentsText}>No payments recorded yet.</Text>
              ) : (
                <View style={styles.paymentTimeline}>
                  {payments.map((pmt, idx) => (
                    <View key={pmt.id || idx} style={styles.timelineItem}>
                      <View style={styles.timelinePoint} />
                      <View style={styles.timelineBox}>
                        <View style={styles.timelineHeader}>
                          <Text style={styles.timelineAmount}>+{formatCurrency(parseFloat(String(pmt.amount)))}</Text>
                          <Text style={styles.timelineDate}>{pmt.payment_date}</Text>
                        </View>
                        <Text style={styles.timelineMeta}>Method: {pmt.payment_method} | Ref: {pmt.transaction_reference}</Text>
                        {pmt.remarks ? <Text style={styles.timelineRemarks}>Note: {pmt.remarks}</Text> : null}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.divider} />

              {/* ---- SECTION: Record Payment ---- */}
              <View style={styles.recordPaymentHeader}>
                <Text style={styles.sectionLabel}>Record Installment / Payment</Text>
                <TouchableOpacity onPress={() => { setPayAmount(String(saleOutstanding > 0 ? saleOutstanding : 0)); }}>
                  <Text style={styles.payOutstandingLink}>Pay Outstanding ({formatCurrency(saleOutstanding)})</Text>
                </TouchableOpacity>
              </View>

              {/* Row: Amount + Payment Method */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.fieldLabel}>Amount (₹) *</Text>
                  <TextInput
                    style={styles.inputField}
                    keyboardType="numeric"
                    placeholder="e.g. 5000"
                    placeholderTextColor={COLORS.textSecondary}
                    value={payAmount}
                    onChangeText={setPayAmount}
                  />
                </View>
                <View style={styles.formCol}>
                  <Text style={styles.fieldLabel}>Payment Method *</Text>
                  <TouchableOpacity
                    style={styles.dropdownBtn}
                    onPress={() => setShowMethodDropdown(!showMethodDropdown)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.dropdownBtnText, payMethod === 'Select Method' && { color: COLORS.textSecondary }]}>
                      {payMethod}
                    </Text>
                    <Text style={styles.dropdownArrow}>{showMethodDropdown ? '▲' : '▼'}</Text>
                  </TouchableOpacity>
                  {showMethodDropdown && (
                    <View style={styles.dropdownList}>
                      {PAYMENT_METHODS.map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[styles.dropdownItem, payMethod === m && styles.dropdownItemActive]}
                          onPress={() => { setPayMethod(m); setShowMethodDropdown(false); }}
                        >
                          <Text style={[styles.dropdownItemText, payMethod === m && styles.dropdownItemTextActive]}>{m}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>

              {/* Row: Payment Date + Reference */}
              <View style={styles.formRow}>
                <View style={styles.formCol}>
                  <Text style={styles.fieldLabel}>Payment Date *</Text>
                  <TouchableOpacity
                    style={styles.datePickerBtn}
                    onPress={() => {
                      setTempDate(payDateObj);
                      setShowDatePicker(true);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.datePickerText}>
                      {payDateObj.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                    </Text>
                    <Text style={styles.datePickerIcon}>📅</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.formCol}>
                  <Text style={styles.fieldLabel}>Reference / UTR ID *</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="e.g. UTR123456"
                    placeholderTextColor={COLORS.textSecondary}
                    value={payReference}
                    onChangeText={setPayReference}
                  />
                </View>
              </View>

              {showDatePicker && Platform.OS === 'android' && (
                <DateTimePicker
                  value={payDateObj}
                  mode="date"
                  display="default"
                  onChange={(event: any, selectedDate?: Date) => {
                    setShowDatePicker(false);
                    if (selectedDate) {
                      setPayDateObj(selectedDate);
                    }
                  }}
                />
              )}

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
                        <Text style={styles.datePickerTitle}>Select Date</Text>
                        <TouchableOpacity onPress={() => {
                          setPayDateObj(tempDate);
                          setShowDatePicker(false);
                        }}>
                          <Text style={styles.datePickerDoneText}>Confirm</Text>
                        </TouchableOpacity>
                      </View>
                      <DateTimePicker
                        value={tempDate}
                        mode="date"
                        display="spinner"
                        themeVariant="dark"
                        onChange={(event: any, selectedDate?: Date) => {
                          if (selectedDate) {
                            setTempDate(selectedDate);
                          }
                        }}
                      />
                    </View>
                  </View>
                </Modal>
              )}

              {recordingPayment ? (
                <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 12 }} />
              ) : (
                <TouchableOpacity style={styles.submitBtn} onPress={recordInstallment}>
                  <Text style={styles.submitBtnText}>Record Payment</Text>
                </TouchableOpacity>
              )}

              <View style={{ height: 30 }} />
            </ScrollView>

            {/* Close Button */}
            <TouchableOpacity style={styles.modalCloseFooter} onPress={() => setSelectedSale(null)}>
              <Text style={styles.modalCloseFooterText}>Close</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// Subcomponents
interface MetricCardProps {
  title: string;
  value: string;
  icon: string;
  color: string;
}

function MetricCard({ title, value, icon, color }: MetricCardProps) {
  return (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <View style={styles.metricHeader}>
        <Text style={styles.metricIcon}>{icon}</Text>
        <Text style={styles.metricTitle} numberOfLines={1}>{title}</Text>
      </View>
      <Text style={styles.metricVal} numberOfLines={1}>{value}</Text>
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

  metricsWrapper: { padding: 16, paddingBottom: 4 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  metricCard: { flex: 1, backgroundColor: COLORS.cardBg, borderRadius: 8, borderWidth: 1, borderColor: COLORS.cardBorder, borderLeftWidth: 4, padding: 12, marginHorizontal: 4 },
  metricHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  metricIcon: { fontSize: 14, marginRight: 6 },
  metricTitle: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600', flex: 1 },
  metricVal: { fontSize: 14, fontWeight: '800', color: COLORS.text },

  sectionHeader: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },

  listContainer: { padding: 16, paddingTop: 4, paddingBottom: 32 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16, opacity: 0.6 },
  emptyText: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: 20 },

  saleCard: { backgroundColor: COLORS.cardBg, borderRadius: 12, borderWidth: 1, borderColor: COLORS.cardBorder, padding: 12, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clientName: { fontSize: 14, fontWeight: '800', color: COLORS.text, flex: 1, marginRight: 10 },
  dealVal: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  badgesRow: { flexDirection: 'row', marginVertical: 6 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 8 },
  badgeText: { fontSize: 9, fontWeight: '700' },
  progressSection: { marginVertical: 4 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  progressLabel: { fontSize: 10, color: COLORS.textSecondary },
  progressPercent: { fontSize: 10, fontWeight: '700', color: COLORS.text },
  progressBarBg: { height: 4, backgroundColor: COLORS.divider, borderRadius: 2 },
  progressBarFill: { height: '100%', borderRadius: 2 },
  cardDivider: { height: 1, backgroundColor: COLORS.divider, marginVertical: 8 },
  cardActionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  createdDate: { fontSize: 11, color: COLORS.textSecondary },
  manageBtn: { backgroundColor: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.3)', borderWidth: 1, paddingHorizontal: 12, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  manageBtnText: { color: COLORS.text, fontSize: 11, fontWeight: '700' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { width: '92%', maxWidth: 420, backgroundColor: COLORS.cardBg, borderRadius: 16, borderWidth: 1, borderColor: COLORS.cardBorder, padding: 16 },
  saleModalCard: { height: '88%', maxHeight: 720 },

  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, flex: 1, marginRight: 10 },
  closeBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(239,68,68,0.12)', justifyContent: 'center', alignItems: 'center' },
  closeBtnText: { color: COLORS.danger, fontSize: 12, fontWeight: '800' },

  // Summary Bar
  summaryBar: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.bg, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 8 },
  summaryItem: { width: '50%', marginBottom: 8 },
  summaryLabel: { fontSize: 8, color: COLORS.textSecondary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryValue: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  statusTag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, marginTop: 2 },
  statusTagText: { color: '#FFF', fontSize: 9, fontWeight: '800' },

  // Collection Progress
  collectionProgressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, paddingHorizontal: 2 },
  collectionProgressLabel: { fontSize: 10, color: COLORS.textSecondary },
  collectionProgressPercent: { fontSize: 10, color: COLORS.textSecondary },
  progressBarBgModal: { height: 4, backgroundColor: COLORS.divider, borderRadius: 2, marginBottom: 12 },
  progressBarFillModal: { height: '100%', borderRadius: 2, backgroundColor: COLORS.primary },

  modalScroll: { flex: 1 },

  sectionLabel: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 10, marginTop: 4 },

  fieldLabel: { fontSize: 11, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  inputField: { backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, color: COLORS.text, paddingHorizontal: 10, height: 38, fontSize: 12, marginBottom: 10 },
  multilineInput: { height: 70, paddingTop: 8, textAlignVertical: 'top' },

  // Dropdown
  dropdownBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.bg, borderRadius: 6, borderWidth: 1, borderColor: COLORS.cardBorder, paddingHorizontal: 10, height: 38, marginBottom: 4 },
  dropdownBtnText: { fontSize: 12, color: COLORS.text },
  dropdownArrow: { fontSize: 10, color: COLORS.textSecondary },
  dropdownList: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.cardBorder, borderRadius: 6, marginBottom: 10, overflow: 'hidden' },
  dropdownItem: { paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider },
  dropdownItemActive: { backgroundColor: COLORS.primary + '20' },
  dropdownItemText: { fontSize: 12, color: COLORS.textSecondary },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: '700' },

  saveStatusBtn: { backgroundColor: COLORS.primary, height: 36, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginTop: 4, marginBottom: 8 },
  saveStatusBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },

  divider: { height: 1, backgroundColor: COLORS.divider, marginVertical: 14 },

  centerContainer: { alignItems: 'center', paddingVertical: 20 },
  fetchingText: { color: COLORS.textSecondary, fontSize: 12, marginTop: 8 },
  noPaymentsText: { color: COLORS.textSecondary, fontSize: 12, fontStyle: 'italic', textAlign: 'center', marginVertical: 16 },

  paymentTimeline: { paddingLeft: 6, marginBottom: 8 },
  timelineItem: { flexDirection: 'row', marginBottom: 8 },
  timelinePoint: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.success, marginTop: 6, marginRight: 10 },
  timelineBox: { flex: 1, backgroundColor: 'rgba(8,9,14,0.4)', borderRadius: 6, borderWidth: 1, borderColor: 'rgba(30,34,53,0.4)', padding: 8 },
  timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timelineAmount: { color: COLORS.success, fontSize: 12, fontWeight: '800' },
  timelineDate: { color: COLORS.textSecondary, fontSize: 10 },
  timelineMeta: { color: COLORS.textSecondary, fontSize: 10, marginTop: 2 },
  timelineRemarks: { color: COLORS.textSecondary, fontSize: 11, fontStyle: 'italic', marginTop: 4 },

  recordPaymentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 4 },
  payOutstandingLink: { fontSize: 10, color: COLORS.success, fontWeight: '700' },

  formRow: { flexDirection: 'row', justifyContent: 'space-between' },
  formCol: { flex: 1, marginHorizontal: 4 },

  submitBtn: { backgroundColor: COLORS.primary, height: 38, borderRadius: 6, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },

  modalCloseFooter: { borderTopWidth: 1, borderTopColor: COLORS.divider, paddingVertical: 12, alignItems: 'flex-end', marginTop: 4 },
  modalCloseFooterText: { color: COLORS.textSecondary, fontWeight: '700', fontSize: 13, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: 'rgba(156,163,175,0.08)' },

  // Date Picker Styling
  datePickerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 10,
    height: 38,
    marginBottom: 10,
  },
  datePickerText: {
    fontSize: 12,
    color: COLORS.text,
  },
  datePickerIcon: {
    fontSize: 14,
  },
  dateModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  datePickerContainer: {
    backgroundColor: COLORS.cardBg,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  datePickerTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  datePickerCancelText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  datePickerDoneText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});
