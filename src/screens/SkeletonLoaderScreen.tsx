import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  Animated,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COLORS = {
  bg: '#08090E',
  cardBg: '#13141F',
  cardBorder: '#222535',
};

export default function SkeletonLoaderScreen() {
  const insets = useSafeAreaInsets();
  const shimmerOpacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerOpacity, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerOpacity, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: COLORS.bg, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      
      {/* Header Skeleton */}
      <View style={styles.header}>
        <Animated.View style={[styles.skeletonHamburger, { opacity: shimmerOpacity }]} />
        <Animated.View style={[styles.skeletonHeaderTitle, { opacity: shimmerOpacity }]} />
        <Animated.View style={[styles.skeletonAvatar, { opacity: shimmerOpacity }]} />
      </View>

      <ScrollView contentContainerStyle={styles.screenContainer} scrollEnabled={false}>
        {/* Welcome Card Skeleton */}
        <Animated.View style={[styles.skeletonCardLarge, { opacity: shimmerOpacity }]} />

        {/* Bridge Visual Card Skeleton */}
        <Animated.View style={[styles.skeletonCardMedium, { opacity: shimmerOpacity }]} />

        {/* Info Grid Skeleton */}
        <View style={styles.statsGrid}>
          <Animated.View style={[styles.skeletonCardSmall, { opacity: shimmerOpacity }]} />
          <Animated.View style={[styles.skeletonCardSmall, { opacity: shimmerOpacity }]} />
          <Animated.View style={[styles.skeletonCardSmall, { opacity: shimmerOpacity }]} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  skeletonHamburger: {
    width: 28,
    height: 20,
    backgroundColor: COLORS.cardBorder,
    borderRadius: 4,
  },
  skeletonHeaderTitle: {
    width: 140,
    height: 22,
    backgroundColor: COLORS.cardBorder,
    borderRadius: 4,
  },
  skeletonAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.cardBorder,
  },
  screenContainer: {
    padding: 20,
  },
  skeletonCardLarge: {
    height: 100,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  skeletonCardMedium: {
    height: 180,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  skeletonCardSmall: {
    flex: 1,
    height: 100,
    backgroundColor: COLORS.cardBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    marginHorizontal: 4,
  },
});
