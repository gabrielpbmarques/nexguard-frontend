import { NexguardColors } from "@/constants/Colors";
import { AccessMode } from "@/types/accessMode";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from 'expo-haptics';
import { useMemo, useRef } from "react";
import { PanResponder, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useQuickActions } from "./ui/QuickActionsContext";

interface HomeHeaderInnerProps {
  user: any;
  insets: { top: number };
  mode: AccessMode;
  setMode: (m: AccessMode) => void;
  currentTime: Date;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
  unreadNotificationsCount: number;
  onPressNotifications: () => void;
}

export const HomeHeaderInner: React.FC<HomeHeaderInnerProps> = ({
    user,
    insets,
    mode,
    setMode,
    currentTime,
    formatDate,
    formatTime,
    unreadNotificationsCount,
    onPressNotifications
}) => {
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
    <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerContent}>
        <TouchableOpacity style={styles.settingsButton} onPress={() => { /* navegação para settings */ }}>
          <View style={styles.settingsAvatar}>
            <Text style={styles.settingsInitial}>
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.userInfoContainer}>
          <Text style={styles.welcomeText}>
            Olá, <Text style={styles.userName}>{user?.name?.split(' ')[0] || 'Usuário'}</Text>
          </Text>
          <View style={styles.dateContainer}>
            <Ionicons name="calendar-outline" size={16} color={NexguardColors.gray300} />
            <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
          </View>
          <View style={styles.timeContainer}>
            <View style={styles.liveIndicator} />
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.notificationButton}
          onPress={onPressNotifications}
        >
          <Ionicons name="notifications-outline" size={24} color={NexguardColors.white} />
          {unreadNotificationsCount > 0 && (
            <View style={styles.notificationBadge}>
              <Text style={styles.notificationBadgeText}>
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
      <View style={styles.homeGrabberWrap} {...panResponder.panHandlers} pointerEvents="box-only">
        <View style={styles.homeGrabber} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
      header: {
    backgroundColor: NexguardColors.secondary,
    paddingHorizontal: 24,
    paddingBottom: 0,
    position: 'relative',
  },
  topTabsContainer: {
    flexDirection: 'row',
    backgroundColor: NexguardColors.secondaryLight,
    padding: 4,
    borderRadius: 12,
    marginTop: 12,
  },
  topTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTabActive: {
    backgroundColor: NexguardColors.white,
  },
  topTabInactive: {
    backgroundColor: 'transparent',
  },
  topTabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  topTabTextActive: {
    color: NexguardColors.secondary,
  },
  topTabTextInactive: {
    color: NexguardColors.gray200,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  homeGrabberWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30
  },
  homeGrabber: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
    userInfoContainer: {
    flex: 1,
    marginLeft: 28,
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: NexguardColors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: NexguardColors.secondary,
  },
  notificationBadgeText: {
    color: NexguardColors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  settingsAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: NexguardColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: NexguardColors.white,
    marginRight: 12,
    marginLeft: 12
  },
  settingsInitial: {
    fontSize: 28,
    fontWeight: 'bold',
    color: NexguardColors.white,
  },
  userName: {
    color: NexguardColors.primary,
    fontWeight: '700',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  liveIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: NexguardColors.primary,
    shadowColor: NexguardColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 2,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: NexguardColors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: NexguardColors.white,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 16,
    color: NexguardColors.gray400,
    marginBottom: 2,
  },
  timeText: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.primary,
  },
});