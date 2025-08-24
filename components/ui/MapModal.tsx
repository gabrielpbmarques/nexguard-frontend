import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React from 'react';
import {
    Alert,
    Dimensions,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { NexguardColors } from '../../constants/Colors';

interface MapModalProps {
  visible: boolean;
  onClose: () => void;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  accuracy?: number;
  updatedAt?: string;
}

const { width, height } = Dimensions.get('window');

const openInNativeMaps = async (latitude: number, longitude: number, label: string) => {
  const location = `${latitude},${longitude}`;
  const encodedLabel = encodeURIComponent(label);
  
  let url: string;
  
  if (Platform.OS === 'ios') {
    // iOS: Tentar Apple Maps primeiro, depois Google Maps
    url = `maps://app?daddr=${location}&q=${encodedLabel}`;
    
    const canOpenAppleMaps = await Linking.canOpenURL(url);
    if (!canOpenAppleMaps) {
      // Fallback para Google Maps no iOS
      url = `comgooglemaps://?daddr=${location}&q=${encodedLabel}`;
      const canOpenGoogleMaps = await Linking.canOpenURL(url);
      if (!canOpenGoogleMaps) {
        // Fallback para Google Maps web
        url = `https://maps.google.com/?q=${location}`;
      }
    }
  } else {
    // Android: Tentar Google Maps primeiro
    url = `geo:${location}?q=${location}(${encodedLabel})`;
    
    const canOpenGeoIntent = await Linking.canOpenURL(url);
    if (!canOpenGeoIntent) {
      // Fallback para Google Maps web
      url = `https://maps.google.com/?q=${location}`;
    }
  }
  
  try {
    await Linking.openURL(url);
  } catch (error) {
    console.error('Erro ao abrir mapa:', error);
    Alert.alert(
      'Erro',
      'Não foi possível abrir o aplicativo de mapas. Verifique se você tem um app de mapas instalado.',
      [{ text: 'OK' }]
    );
  }
};

export const MapModal: React.FC<MapModalProps> = ({
  visible,
  onClose,
  latitude,
  longitude,
  title,
  subtitle,
  accuracy,
  updatedAt,
}) => {
  const region = {
    latitude,
    longitude,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Ionicons name="close" size={24} color={NexguardColors.white} />
          </TouchableOpacity>
          
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{title}</Text>
            {subtitle && (
              <Text style={styles.headerSubtitle}>{subtitle}</Text>
            )}
          </View>
          
          <View style={styles.headerRight} />
        </View>

        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            region={region}
            showsUserLocation={false}
            showsMyLocationButton={false}
            showsCompass={true}
            showsScale={true}
            loadingEnabled={true}
            loadingIndicatorColor={NexguardColors.primary}
            mapType="standard"
          >
            <Marker
              coordinate={{ latitude, longitude }}
              title={title}
              description={subtitle}
              pinColor={NexguardColors.primary}
            />
          </MapView>
        </View>

        {/* Info Footer */}
        <View style={styles.footer}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="location" size={16} color={NexguardColors.primary} />
              <Text style={styles.infoLabel}>Coordenadas</Text>
            </View>
            <Text style={styles.infoValue}>
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </Text>
          </View>

          {accuracy && (
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons name="radio" size={16} color={NexguardColors.warning} />
                <Text style={styles.infoLabel}>Precisão</Text>
              </View>
              <Text style={styles.infoValue}>{Math.round(accuracy)}m</Text>
            </View>
          )}

          {updatedAt && (
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons name="time" size={16} color={NexguardColors.gray500} />
                <Text style={styles.infoLabel}>Atualizado</Text>
              </View>
              <Text style={styles.infoValue}>
                {new Date(updatedAt).toLocaleString('pt-BR')}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => openInNativeMaps(latitude, longitude, title)}
            activeOpacity={0.8}
          >
            <Ionicons name="navigate" size={20} color={NexguardColors.white} />
            <Text style={styles.actionButtonText}>Abrir no Mapa</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NexguardColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: NexguardColors.secondary,
    paddingTop: 50, // Safe area
    paddingBottom: 16,
    paddingHorizontal: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: NexguardColors.white,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: NexguardColors.gray300,
    textAlign: 'center',
    marginTop: 2,
  },
  headerRight: {
    width: 40,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  footer: {
    backgroundColor: NexguardColors.white,
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40, // Safe area bottom
    borderTopWidth: 1,
    borderTopColor: NexguardColors.gray200,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 16,
    color: NexguardColors.gray600,
    marginLeft: 8,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 16,
    color: NexguardColors.gray800,
    fontWeight: '600',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NexguardColors.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  actionButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: NexguardColors.white,
    marginLeft: 8,
  },
});
