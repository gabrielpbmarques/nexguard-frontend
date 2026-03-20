import { NexguardColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface AlertAudioPlayerProps {
  audioUrl: string;
  title?: string;
}

const SEEK_STEP_SECONDS = 10;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function formatTime(valueInSeconds: number): string {
  if (!Number.isFinite(valueInSeconds) || valueInSeconds < 0) {
    return '00:00';
  }

  const totalSeconds = Math.floor(valueInSeconds);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export const AlertAudioPlayer: React.FC<AlertAudioPlayerProps> = ({
  audioUrl,
  title = 'Audio do alerta',
}) => {
  const player = useAudioPlayer(audioUrl, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [seeking, setSeeking] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
      shouldRouteThroughEarpiece: false,
    }).catch((e) => {
      console.warn('Silent failure setting audio mode:', e);
    });
  }, []);

  useEffect(() => {
    if (status.didJustFinish) {
      player.seekTo(0).catch((e) => console.warn('Seek failed on finish', e));
    }
  }, [player, status.didJustFinish]);

  const duration = status.duration > 0 ? status.duration : 0;
  const currentTime = status.currentTime > 0 ? status.currentTime : 0;

  const progress = useMemo(() => {
    if (!duration || duration <= 0) {
      return 0;
    }

    return clamp(currentTime / duration, 0, 1);
  }, [currentTime, duration]);

  const seekToPosition = useCallback(async (position: number) => {
    if (!duration || duration <= 0) {
      return;
    }

    const nextTime = clamp(position * duration, 0, duration);

    try {
      setSeeking(true);
      await player.seekTo(nextTime);
    } catch (e) {
      console.warn('seekToPosition failed', e);
    } finally {
      setSeeking(false);
    }
  }, [duration, player]);

  const onTrackLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== trackWidth) {
      setTrackWidth(nextWidth);
    }
  }, [trackWidth]);

  const onTrackPress = useCallback((event: GestureResponderEvent) => {
    if (!trackWidth || trackWidth <= 0 || !duration) {
      return;
    }

    const touchX = event.nativeEvent.locationX as number;
    const nextProgress = clamp(touchX / trackWidth, 0, 1);
    seekToPosition(nextProgress).catch(e => console.warn('Seek failed on track press', e));
  }, [duration, seekToPosition, trackWidth]);

  const togglePlay = useCallback(async () => {
    setErrorMessage(null);

    try {
      if (status.playing) {
        player.pause();
        return;
      }

      player.play();
    } catch (e) {
      console.warn('Playback error:', e);
      setErrorMessage('Nao foi possivel reproduzir o audio agora.');
    }
  }, [player, status.playing]);

  const seekBy = useCallback(async (deltaSeconds: number) => {
    if (!duration || duration <= 0) {
      return;
    }

    try {
      const target = clamp(currentTime + deltaSeconds, 0, duration);
      await player.seekTo(target);
    } catch (e) {
      console.warn('seekBy failed:', e);
    }
  }, [currentTime, duration, player]);

  const isSeekDisabled = seeking || status.isBuffering || !status.isLoaded;
  const isPlayDisabled = seeking;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.iconBadge}>
          <MaterialCommunityIcons name="waveform" size={16} color={NexguardColors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          onPress={() => {
            seekBy(-SEEK_STEP_SECONDS).catch(e => console.warn('rewind failed', e));
          }}
          disabled={isSeekDisabled}
          style={[styles.secondaryControl, isSeekDisabled && styles.controlDisabled]}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="rewind-10" size={20} color={NexguardColors.secondary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            togglePlay().catch(e => console.warn('toggle play failed', e));
          }}
          disabled={isPlayDisabled}
          style={[styles.playControl, isPlayDisabled && styles.controlDisabled]}
          activeOpacity={0.9}
        >
          <MaterialCommunityIcons
            name={status.playing ? 'pause' : 'play'}
            size={22}
            color={NexguardColors.white}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            seekBy(SEEK_STEP_SECONDS).catch(e => console.warn('fast forward failed', e));
          }}
          disabled={isSeekDisabled}
          style={[styles.secondaryControl, isSeekDisabled && styles.controlDisabled]}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="fast-forward-10" size={20} color={NexguardColors.secondary} />
        </TouchableOpacity>
      </View>

      <Pressable onLayout={onTrackLayout} onPress={onTrackPress} style={styles.trackWrapper}>
        <View style={styles.trackBase}>
          <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
          <View style={[styles.trackThumb, { left: `${progress * 100}%` }]} />
        </View>
      </Pressable>

      <View style={styles.timeRow}>
        <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
        <Text style={styles.timeText}>{formatTime(duration)}</Text>
      </View>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    borderRadius: 14,
    backgroundColor: NexguardColors.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${NexguardColors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: NexguardColors.secondary,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  secondaryControl: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: NexguardColors.gray300,
    backgroundColor: NexguardColors.gray100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playControl: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: NexguardColors.secondary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  controlDisabled: {
    opacity: 0.6,
  },
  trackWrapper: {
    width: '100%',
    paddingVertical: 6,
  },
  trackBase: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: NexguardColors.gray200,
    overflow: 'visible',
  },
  trackFill: {
    height: 6,
    borderRadius: 999,
    backgroundColor: NexguardColors.primary,
  },
  trackThumb: {
    position: 'absolute',
    top: -4,
    marginLeft: -7,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: NexguardColors.white,
    backgroundColor: NexguardColors.primary,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: NexguardColors.gray700,
    fontWeight: '600',
  },
  errorText: {
    marginTop: 2,
    fontSize: 12,
    color: NexguardColors.error,
    fontWeight: '600',
  },
});
