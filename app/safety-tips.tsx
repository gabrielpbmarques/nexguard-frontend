import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import MapBox from '@/components/MapBox';
import { ScreenContainer } from '../components/ui/ScreenContainer';
import { NexguardColors } from '../constants/Colors';

export default function SafetyTipsScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);

  return (
    <ScreenContainer
      title="Teste Mapa"
      onBackPress={() => router.back()}
      headerBackgroundColor={NexguardColors.secondary}
    >
      <StatusBar style="light" />
      <View>
        <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
          <MapBox />
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
});
