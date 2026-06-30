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
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  divider: '#1C1D2A',
};

export default function SalesAssociateAbout() {
  return (
    <ScrollView contentContainerStyle={styles.screenContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.screenTitle}>About</Text>
      
      <View style={styles.listCard}>
        <Text style={styles.aboutHeader}>Dhurandhar Setu ⚡</Text>
        <Text style={styles.aboutParagraph}>
          Dhurandhar Setu is a state-of-the-art secure bridging client designed to manage, link, and audit highly encrypted network bridges.
        </Text>
        <Text style={styles.aboutParagraph}>
          Built on a solid, high-performance architecture, this interface gives network administrators live diagnostics, custom routing toggles, and cryptographic controls over active communication streams.
        </Text>
        <View style={styles.dividerLine} />
        <Text style={styles.aboutParagraph}>
          Designed for maximum flexibility and bulletproof reliability in advanced networking operations.
        </Text>
      </View>
    </ScrollView>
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
  listCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  aboutHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  aboutParagraph: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 12,
  },
  dividerLine: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
  },
});
