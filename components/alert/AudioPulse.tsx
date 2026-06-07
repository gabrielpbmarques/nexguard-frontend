import { NexguardColors } from '@/constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export interface AudioChunkData {
  alertId: string;
  url: string;
  chunkIndex: number;
  isLastChunk: boolean;
}

interface AudioPulseProps {
  alertId: string;
  /** Externally push chunks into this component */
  chunks?: AudioChunkData[];
  compact?: boolean;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const AudioPulse: React.FC<AudioPulseProps> = ({
  alertId,
  chunks = [],
  compact = false,
}) => {
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Sort chunks by index
  const sortedChunks = useMemo(
    () => [...chunks].sort((a, b) => a.chunkIndex - b.chunkIndex),
    [chunks],
  );

  const currentChunk = sortedChunks[currentChunkIndex];
  const currentUrl = currentChunk?.url || '';

  const player = useAudioPlayer(currentUrl || undefined, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  // Configure audio mode
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
      shouldRouteThroughEarpiece: false,
    });
  }, []);

  // Pulse animation for live state
  useEffect(() => {
    if (isPlaying && !isComplete) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.4,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      animation.start();
      return () => animation.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isPlaying, isComplete, pulseAnim]);

  // Auto-advance to next chunk when current finishes
  useEffect(() => {
    if (status.didJustFinish && isPlaying) {
      const nextIndex = currentChunkIndex + 1;

      if (nextIndex < sortedChunks.length) {
        setCurrentChunkIndex(nextIndex);
      } else if (currentChunk?.isLastChunk) {
        setIsPlaying(false);
        setIsComplete(true);
      }
      // else: still buffering, waiting for next chunk
    }
  }, [status.didJustFinish, isPlaying, currentChunkIndex, sortedChunks.length, currentChunk]);

  // Auto-play newly loaded chunk
  useEffect(() => {
    if (isPlaying && currentUrl && status.isLoaded && !status.playing) {
      player.play();
    }
  }, [isPlaying, currentUrl, status.isLoaded, status.playing, player]);

  const isBuffering = isPlaying && !status.playing && !status.isLoaded && !isComplete;

  const statusLabel = isComplete
    ? 'Transmissão Encerrada'
    : isBuffering
      ? 'Aguardando Áudio...'
      : isPlaying
        ? 'Transmitindo ao Vivo'
        : sortedChunks.length > 0
          ? 'Áudio Disponível'
          : 'Aguardando Áudio...';

  const statusColor = isComplete
    ? NexguardColors.success
    : isPlaying
      ? NexguardColors.primary_container
      : isBuffering
        ? NexguardColors.warning
        : NexguardColors.gray500;

  const togglePlay = useCallback(() => {
    setErrorMessage(null);

    try {
      if (isPlaying) {
        player.pause();
        setIsPlaying(false);
        return;
      }

      if (isComplete) {
        setCurrentChunkIndex(0);
        setIsComplete(false);
      }

      setIsPlaying(true);

      if (currentUrl && status.isLoaded) {
        player.play();
      }
    } catch {
      setErrorMessage('Não foi possível reproduzir o áudio agora.');
    }
  }, [isPlaying, isComplete, player, currentUrl, status.isLoaded]);

  const canPlay = sortedChunks.length > 0;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {/* Status row */}
      <View style={styles.statusRow}>
        <Animated.View
          style={[
            styles.statusDot,
            { backgroundColor: statusColor, opacity: pulseAnim },
          ]}
        />
        <Text style={[styles.statusLabel, { color: statusColor }]}>
          {statusLabel}
        </Text>

        {sortedChunks.length > 0 && (
          <Text style={styles.chunkCounter}>
            {currentChunkIndex + 1}/{sortedChunks.length}
          </Text>
        )}
      </View>

      {/* Player row */}
      <View style={styles.playerRow}>
        <TouchableOpacity
          onPress={togglePlay}
          disabled={!canPlay}
          style={[styles.playButton, !canPlay && styles.playButtonDisabled]}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons
            name={isPlaying ? 'pause' : 'play'}
            size={18}
            color={NexguardColors.secondary}
          />
        </TouchableOpacity>

        {/* Waveform bars */}
        <View style={styles.barsContainer}>
          {Array.from({ length: compact ? 16 : 24 }).map((_, i) => {
            const barActive = isPlaying && !isBuffering;
            const height = barActive
              ? `${20 + Math.floor(Math.random() * 80)}%`
              : sortedChunks.length > 0
                ? '30%'
                : '15%';

            return (
              <View
                key={i}
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: barActive
                      ? NexguardColors.primary_container
                      : NexguardColors.gray600,
                    opacity: barActive ? 0.6 + Math.random() * 0.4 : 0.3,
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Time display */}
        {status.duration > 0 && (
          <Text style={styles.timeText}>
            {formatTime(status.currentTime)} / {formatTime(status.duration)}
          </Text>
        )}
      </View>

      {/* Error */}
      {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NexguardColors.surface_container_low,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  containerCompact: {
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  chunkCounter: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '500',
    color: NexguardColors.gray500,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: NexguardColors.primary_container,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButtonDisabled: {
    opacity: 0.4,
  },
  barsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: 32,
  },
  bar: {
    flex: 1,
    borderRadius: 1,
    minWidth: 2,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '500',
    color: NexguardColors.on_surface_variant,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: NexguardColors.error,
  },
});
