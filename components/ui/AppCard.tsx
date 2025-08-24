import { Ionicons } from '@expo/vector-icons';
import React, { ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { NexguardColors } from '../../constants/Colors';

export type AppCardProps = {
  title?: string;
  description?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  color?: string;
  titleColor?: string;
  onPress?: () => void;
  urgent?: boolean;
  selected?: boolean;
  showChevron?: boolean;
  right?: ReactNode;
  footer?: ReactNode;
  mode?: 'row' | 'selectable' | 'custom';
  style?: ViewStyle | ViewStyle[];
  children?: ReactNode;
};

export function AppCard({
  title,
  description,
  iconName,
  color = NexguardColors.primary,
  titleColor,
  onPress,
  urgent,
  selected,
  showChevron = true,
  right,
  footer,
  mode = 'row',
  style,
  children,
}: AppCardProps) {
  const Container: any = onPress ? TouchableOpacity : View;

  const content = (
    <>
      {(iconName || mode !== 'custom') && (
        <View style={[styles.iconContainer, { backgroundColor: `${color}20` }]}> 
          {iconName && <Ionicons name={iconName} size={24} color={color} />}
        </View>
      )}

      <View style={styles.content}>
        {!!title && (
          <Text style={[styles.title, selected && styles.titleSelected, !!titleColor && { color: titleColor }]}>{title}</Text>
        )}
        {!!description && (
          <Text style={[styles.description, selected && styles.descriptionSelected]}>{description}</Text>
        )}
        {mode === 'custom' && children}
      </View>

      {!!urgent && (
        <View style={styles.urgentBadge}>
          <Text style={styles.urgentText}>!</Text>
        </View>
      )}

      {right ? (
        <View style={styles.right}>{right}</View>
      ) : (
        showChevron && (
          <Ionicons name="chevron-forward" size={20} color={NexguardColors.gray400} />
        )
      )}
    </>
  );

  return (
    <View style={[styles.card, urgent && styles.urgent, selected && styles.selected, mode === 'custom' && styles.customCard, Array.isArray(style) ? style : [style]]}>
      <Container
        activeOpacity={onPress ? 0.7 : 1}
        onPress={onPress}
        style={styles.row}
      >
        {content}
      </Container>
      {!!footer && <View style={styles.footer}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: NexguardColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  customCard: {
    padding: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: NexguardColors.secondary,
    marginBottom: 4,
  },
  titleSelected: {
    color: NexguardColors.primary,
  },
  description: {
    fontSize: 18,
    color: NexguardColors.gray600,
    lineHeight: 18,
  },
  descriptionSelected: {
    color: NexguardColors.gray700,
  },
  urgent: {
    borderLeftWidth: 4,
    borderLeftColor: NexguardColors.error,
  },
  selected: {
    borderWidth: 2,
    borderColor: NexguardColors.primary,
    backgroundColor: `${NexguardColors.primary}05`,
  },
  urgentBadge: {
    backgroundColor: NexguardColors.error,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginRight: 8,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgentText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: NexguardColors.white,
    letterSpacing: 0.5,
  },
  right: {
    marginLeft: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
});
