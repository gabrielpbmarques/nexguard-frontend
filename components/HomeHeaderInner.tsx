import { NexguardColors } from "@/constants/Colors";
import { AccessMode } from "@/types/accessMode";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';
import React, { useMemo, useRef } from "react";
import { LayoutChangeEvent, PanResponder, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuickActions } from "./ui/QuickActionsContext";

interface HomeHeaderInnerProps {
  user: any;
  mode: AccessMode;
  currentTime: Date;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
  unreadNotificationsCount: number;
  onPressNotifications?: () => void;
  showDateRow?: boolean;
  onLayout?: (e: LayoutChangeEvent) => void;
}

export const HomeHeaderInner: React.FC<HomeHeaderInnerProps> = ({
  user,
  currentTime,
  formatDate,
  formatTime,
  unreadNotificationsCount,
  onPressNotifications,
  showDateRow = true,
  onLayout,
}) => {
  const insets = useSafeAreaInsets();

  const { open } = useQuickActions();
  const hasTriggered = useRef(false);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
        onPanResponderMove: (_, g) => {
          if (!hasTriggered.current && g.dy > 24) {
            hasTriggered.current = true;
            try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { }
            open();
          }
        },
        onPanResponderRelease: () => {
          hasTriggered.current = false;
        },
        onPanResponderTerminate: () => {
          hasTriggered.current = false;
        },
      }),
    [open]
  );

  return (
    <View onLayout={onLayout} style={[styles.header, { paddingTop: insets.top + 16 }]}>
      {/* Row 1: Avatar + Name + Notification */}
      <View style={styles.topRow}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarInitial}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View>
            <Text style={styles.welcomeText}>
              Olá, <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'Usuário'}</Text>
            </Text>
            <Text style={styles.subtitle}>NexGuard</Text>
          </View>
        </View>
        {
          onPressNotifications && (
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={onPressNotifications}
            >
              <Ionicons name="notifications-outline" size={24} color={NexguardColors.white} />
              {unreadNotificationsCount > 0 && (
                <View style={styles.notificationDot} />
              )}
            </TouchableOpacity>
          )
        }
      </View>

      {/* Row 2: Date + Time */}
      {showDateRow && (
        <View style={styles.dateTimeSection}>
          <View style={styles.dateContainer}>
            <Ionicons name="calendar-outline" size={14} color={NexguardColors.primary_container} />
            <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
          </View>
          <View style={styles.timeContainer}>
            <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.7)" />
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          </View>
        </View>
      )}

      {/* Grabber for QuickActions */}
      <View style={styles.homeGrabberWrap} {...panResponder.panHandlers} pointerEvents="box-only">
        <View style={styles.homeGrabber} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: NexguardColors.inverse_surface,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.primary_container,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: 'bold',
    color: NexguardColors.on_primary_container,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  userName: {
    color: NexguardColors.primary_container,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '500',
    color: NexguardColors.gray500,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: NexguardColors.error,
    borderWidth: 2,
    borderColor: NexguardColors.inverse_surface,
  },
  dateTimeSection: {
    gap: 4,
    marginTop: 24,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '500',
    color: NexguardColors.primary_container,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: -0.5,
  },
  homeGrabberWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30,
  },
  homeGrabber: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
});