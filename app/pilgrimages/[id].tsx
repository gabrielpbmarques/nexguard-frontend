// app/(routes)/PilgrimageCertificateScreen.tsx
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ImageBackground, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import ViewShot from 'react-native-view-shot';

import { Button } from '../../components/ui/Button';
import { ScreenContainer } from '../../components/ui/ScreenContainer';
import { NexguardColors } from '../../constants/Colors';
import { apiService } from '../../services/api';

// Fonts
import { Cinzel_700Bold, Cinzel_900Black, useFonts as useCinzel } from '@expo-google-fonts/cinzel';
import {
  LibreBaskerville_400Regular,
  LibreBaskerville_400Regular_Italic,
  LibreBaskerville_700Bold,
  useFonts as useBaskerville,
} from '@expo-google-fonts/libre-baskerville';

/** ===== Types ===== */
interface PilgrimageDetail {
  id: string;
  user_id: string;
  route_id: string;
  route_name: string;
  started_at: string;
  ended_at?: string;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  distance_total_m?: number;
  time_total_s?: number;
}

/** ===== Gold palette ===== */
const GOLD1 = '#D4AF37';
const GOLD2 = '#F2E6A7';
const GOLD3 = '#B8860B';

/** ===== Util: smoothing & clamp ===== */
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
function lowpass(prev: number, next: number, alpha = 0.12) { return prev + alpha * (next - prev); }

/** ===== Hook: tilt-driven gold gradient ===== */
function useGoldTilt() {
  const [start, setStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [end, setEnd] = useState<{ x: number; y: number }>({ x: 1, y: 1 });
  const [shimmerOpacity, setShimmerOpacity] = useState(0.15);

  useEffect(() => {
    Accelerometer.setUpdateInterval(60);
    let sx = 0, sy = 0, sz = 0;

    const sub = Accelerometer.addListener(({ x, y, z }) => {
      sx = lowpass(sx, x);
      sy = lowpass(sy, y);
      sz = lowpass(sz, z);

      const theta = Math.atan2(sy, sx);
      const r = 0.45;
      const cos = Math.cos(theta), sin = Math.sin(theta);

      const s = { x: clamp(0.5 - r * cos, 0, 1), y: clamp(0.5 - r * sin, 0, 1) };
      const e = { x: clamp(0.5 + r * cos, 0, 1), y: clamp(0.5 + r * sin, 0, 1) };

      setStart(s); setEnd(e);
      setShimmerOpacity(clamp(0.08 + Math.abs(sz) * 0.27, 0.08, 0.35));
    });

    return () => sub && sub.remove();
  }, []);

  return { start, end, shimmerOpacity };
}

/** ===== Component: gold gradient that reacts to tilt ===== */
function ReactiveGold({ style, children }: { style?: any; children?: React.ReactNode }) {
  const { start, end, shimmerOpacity } = useGoldTilt();
  return (
    <LinearGradient colors={[GOLD3, GOLD1, GOLD2, GOLD1, GOLD3]} start={start} end={end} style={style}>
      <LinearGradient
        colors={[`rgba(255,255,255,${shimmerOpacity})`, 'rgba(255,255,255,0)']}
        start={start}
        end={end}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: 0.55 }}
      />
      {children}
    </LinearGradient>
  );
}

/** ===== Main Screen ===== */
export default function PilgrimageCertificateScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<PilgrimageDetail | null>(null);
  const viewShotRef = useRef<ViewShot>(null);

  const [loadedCinzel] = useCinzel({ Cinzel_700Bold, Cinzel_900Black });
  const [loadedBaskerville] = useBaskerville({
    LibreBaskerville_400Regular,
    LibreBaskerville_700Bold,
    LibreBaskerville_400Regular_Italic,
  });
  const fontsLoaded = loadedCinzel && loadedBaskerville;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const resp = await apiService.getPilgrimage(id as string);
        if (mounted) setData(resp as PilgrimageDetail);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id]);

  return (
    <ScreenContainer
      title="Certificado de Conclusão"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      {loading || !fontsLoaded ? (
        <View style={styles.center}><ActivityIndicator color={NexguardColors.secondary} /></View>
      ) : !data ? (
        <View style={styles.center}><Text style={styles.error}>Não foi possível carregar o certificado.</Text></View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={{ marginBottom: 12, alignItems: 'center' }}>
            <Button
              title="Compartilhar"
              onPress={async () => {
                const uri = await viewShotRef.current?.capture?.();
                if (uri) await Sharing.shareAsync(uri);
              }}
              variant="secondary"
            />
          </View>

          <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 0.95 }}>
            <View style={styles.certificateShadow}>
              {/* Paper texture */}
              <ImageBackground
                source={require('../../assets/paper/paper-texture.png')}
                imageStyle={{ borderRadius: 24 }}
                style={styles.paperBg}
              >
                {/* Outer reactive gold frame */}
                <ReactiveGold style={styles.outerFrame}>
                  {/* Inner matte */}
                  <View style={styles.innerMatte}>
                    {/* Inner reactive gold line */}
                    <ReactiveGold style={styles.innerGold}>
                      {/* Certificate body */}
                      <View style={styles.certificate}>
                        {/* Watermark */}
                        <View style={styles.watermarkWrap} pointerEvents="none">
                          <Svg width="64%" height="64%" viewBox="0 0 200 200" style={{ opacity: 0.035 }}>
                            <Circle cx="100" cy="100" r="68" stroke={NexguardColors.secondary} strokeWidth="3" fill="none" />
                            <Path d="M100 40 L130 100 L100 160 L70 100 Z" fill={NexguardColors.secondary} />
                          </Svg>
                        </View>

                        {/* Corner ornaments */}
                        <CornerOrnament position="tl" />
                        <CornerOrnament position="tr" />
                        <CornerOrnament position="bl" />
                        <CornerOrnament position="br" />

                        {/* Title (gold with mask) */}
                        <GoldText style={styles.title}>Certificado de Peregrinação</GoldText>
                        <Text style={styles.subtitle}>Parabenizamos pela conclusão desta jornada</Text>

                        <Text style={styles.heroText}>
                          Este certificado celebra sua determinação e fé ao percorrer o Caminho da Iluminação.
                          Que cada passo desta jornada inspire novas conquistas e fortaleça seus propósitos.
                        </Text>

                        <ElegantDivider />

                        {/* Info blocks */}
                        <View style={styles.block}>
                          <Label>Rota</Label>
                          <Value>{data.route_name}</Value>
                        </View>

                        <View style={styles.row2}>
                          <View style={styles.blockHalf}>
                            <Label>Início</Label>
                            <Value>{formatDate(data.started_at)}</Value>
                          </View>
                          <View style={styles.blockHalf}>
                            <Label>Conclusão</Label>
                            <Value>{data.ended_at ? formatDate(data.ended_at) : '—'}</Value>
                          </View>
                        </View>

                        <View style={styles.row2}>
                          <View style={styles.blockHalf}>
                            <Label>Distância</Label>
                            <Value>{formatKm(data.distance_total_m)}</Value>
                          </View>
                          <View style={styles.blockHalf}>
                            <Label>Duração</Label>
                            <Value>{formatTime(data.time_total_s)}</Value>
                          </View>
                        </View>

                        {/* Footer (simple) */}
                        <View style={styles.footerRow}>
                          <Text style={styles.certificateId}>Certificado #{shortId(data.id)}</Text>
                        </View>
                      </View>
                    </ReactiveGold>
                  </View>
                </ReactiveGold>
              </ImageBackground>
            </View>
          </ViewShot>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

/** ===== Visual helpers ===== */

function GoldText({ children, style }: { children: React.ReactNode; style?: any }) {
  // Android fallback (MaskedView pode variar)
  if (Platform.OS === 'android') {
    return <Text style={[style, { color: GOLD1, textShadowColor: 'rgba(0,0,0,0.10)', textShadowRadius: 6 }]}>{children}</Text>;
  }
  return (
    <MaskedView maskElement={<Text style={[style, { backgroundColor: 'transparent', color: '#000' }]}>{children}</Text>}>
      <ReactiveGold>
        <Text style={[style, { opacity: 0 }]}>{children}</Text>
      </ReactiveGold>
    </MaskedView>
  );
}

function ElegantDivider() {
  return (
    <View style={{ alignItems: 'center', marginVertical: 18 }}>
      <Svg width="64%" height="16" viewBox="0 0 300 16">
        <Line x1="0" y1="8" x2="112" y2="8" stroke="#DCDCDC" strokeWidth="1" />
        <Path d="M150 3 C158 6, 158 10, 150 13 C142 10, 142 6, 150 3 Z" fill={GOLD1} />
        <Line x1="188" y1="8" x2="300" y2="8" stroke="#DCDCDC" strokeWidth="1" />
      </Svg>
    </View>
  );
}

function CornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const base = { position: 'absolute' as const, width: 28, height: 28 };
  const pos: any = {
    tl: { top: 14, left: 14, transform: [{ rotate: '0deg' }] },
    tr: { top: 14, right: 14, transform: [{ rotate: '90deg' }] },
    bl: { bottom: 14, left: 14, transform: [{ rotate: '270deg' }] },
    br: { bottom: 14, right: 14, transform: [{ rotate: '180deg' }] },
  }[position];

  return (
    <View style={[base, pos]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 24 24">
        <Path d="M2 22 L2 6 Q2 2, 6 2 L22 2" stroke={GOLD1} strokeWidth="1.2" fill="none" />
      </Svg>
    </View>
  );
}

/** ===== Utils ===== */
function shortId(id: string) { return id ? id.slice(0, 6).toUpperCase() : ''; }
function formatDate(iso?: string) { if (!iso) return ''; const d = new Date(iso); return d.toLocaleDateString(); }
function formatKm(m?: number) { if (!m || m <= 0) return '0 km'; return `${(m / 1000).toFixed(1)} km`; }
function formatTime(s?: number) {
  if (!s || s <= 0) return '0h';
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** ===== Styles ===== */
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: NexguardColors.error },
  scrollContent: { padding: 16, paddingBottom: 80 },

  certificateShadow: {
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOpacity: 0.10,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
  },

  paperBg: { borderRadius: 24, overflow: 'hidden' },
  outerFrame: { borderRadius: 24, padding: 10 },
  innerMatte: { borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.78)', padding: 8 },
  innerGold: { borderRadius: 14, padding: 2 },

  certificate: {
    borderRadius: 12,
    padding: 22,
    backgroundColor: 'rgba(255,255,255,0.94)',
    overflow: 'hidden',
  },

  // Typography
  title: {
    fontFamily: Platform.select({ ios: 'Cinzel-Black', android: 'Cinzel_900Black', default: 'Cinzel_900Black' }),
    fontSize: 28,
    textAlign: 'center',
    marginTop: 4,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.12)',
    textShadowRadius: 6,
  },
  subtitle: {
    fontFamily: Platform.select({ ios: 'LibreBaskerville-Italic', android: 'LibreBaskerville_400Regular_Italic', default: 'LibreBaskerville_400Regular_Italic' }),
    textAlign: 'center',
    color: NexguardColors.gray700,
    marginTop: 6,
  },
  heroText: {
    fontFamily: Platform.select({ ios: 'LibreBaskerville-Regular', android: 'LibreBaskerville_400Regular', default: 'LibreBaskerville_400Regular' }),
    textAlign: 'center',
    color: NexguardColors.gray800,
    marginTop: 12,
    lineHeight: 22,
  },

  block: { marginTop: 10 },
  row2: { flexDirection: 'row', gap: 12, marginTop: 8 },
  blockHalf: { flex: 1 },

  footerRow: { marginTop: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  certificateId: {
    fontFamily: Platform.select({ ios: 'LibreBaskerville-Regular', android: 'LibreBaskerville_400Regular', default: 'LibreBaskerville_400Regular' }),
    color: NexguardColors.gray600, fontSize: 12,
  },

  watermarkWrap: { position: 'absolute', top: '18%', left: '18%', right: 0, bottom: 0 },
});

/** Labeled text components (with new font) */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        fontFamily: Platform.select({ ios: 'LibreBaskerville-Regular', android: 'LibreBaskerville_400Regular', default: 'LibreBaskerville_400Regular' }),
        fontSize: 12, color: NexguardColors.gray600,
      }}
    >
      {children}
    </Text>
  );
}
function Value({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        fontFamily: Platform.select({ ios: 'LibreBaskerville-Bold', android: 'LibreBaskerville_700Bold', default: 'LibreBaskerville_700Bold' }),
        fontSize: 16, color: NexguardColors.gray900, marginTop: 2,
      }}
    >
      {children}
    </Text>
  );
}
