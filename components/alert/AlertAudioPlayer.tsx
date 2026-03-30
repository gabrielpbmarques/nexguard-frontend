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

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const AlertAudioPlayer: React.FC<AlertAudioPlayerProps> = ({
  audioUrl,
  title = 'Áudio da Ocorrência',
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
    });
  }, []);

  useEffect(() => {
    if (status.didJustFinish) {
      player.seekTo(0);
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
    seekToPosition(nextProgress);
  }, [duration, seekToPosition, trackWidth]);

  const togglePlay = useCallback(async () => {
    setErrorMessage(null);

    try {
      if (status.playing) {
        player.pause();
        return;
      }

      player.play();
    } catch {
      setErrorMessage('Nao foi possivel reproduzir o audio agora.');
    }
  }, [player, status.playing]);

  const isTrackDisabled = seeking || status.isBuffering || !status.isLoaded;
  const isPlayDisabled = seeking;

  const formattedCurrent = formatTime(currentTime / 1000);
  const formattedDuration = formatTime(duration / 1000);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={() => {
          togglePlay();
        }}
        disabled={isPlayDisabled}
        style={[styles.playControl, isPlayDisabled && styles.controlDisabled]}
        activeOpacity={0.9}
      >
        <MaterialCommunityIcons
          name={status.playing ? 'pause' : 'play'}
          size={24}
          color={NexguardColors.white}
        />
      </TouchableOpacity>

      <View style={styles.contentColumn}>
        <View style={styles.infoRow}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.timeText}>{formattedCurrent} / {formattedDuration}</Text>
        </View>

        <Pressable
          onLayout={onTrackLayout}
          onPress={onTrackPress}
          disabled={isTrackDisabled}
          style={[styles.trackWrapper, isTrackDisabled && styles.controlDisabled]}
        >
          <View style={styles.trackBase}>
            <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
          </View>
        </Pressable>

        {errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  playControl: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: NexguardColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: NexguardColors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  controlDisabled: {
    opacity: 0.6,
  },
  contentColumn: {
    flex: 1,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 10,
    fontWeight: '600',
    color: NexguardColors.primary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '500',
    color: NexguardColors.on_surface_variant,
  },
  trackWrapper: {
    paddingVertical: 2,
  },
  trackBase: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: `${NexguardColors.outline_variant}4D`,
    overflow: 'hidden',
  },
  trackFill: {
    height: 6,
    borderRadius: 999,
    backgroundColor: NexguardColors.primary,
  },
  errorText: {
    marginTop: 2,
    fontSize: 12,
    color: NexguardColors.error,
    fontWeight: '600',
  },
});
