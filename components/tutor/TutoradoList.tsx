import { NexguardColors } from "@/constants/Colors";
import { User } from "@/types/api";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { TutoradoCard } from "./TutoradoCard";

interface TutoradoListProps {
    tutorados: User[];
    onTutoradoPress?: (tutorado: User) => void;
}

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados, onTutoradoPress }) => {
    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerCopy}>
                    <Text style={styles.eyebrow}>Monitoramento</Text>
                    <Text style={styles.title}>Tutorados</Text>
                    <Text style={styles.subtitle}>
                        Selecione um tutorado para abrir detalhes, contato e historico de alertas.
                    </Text>
                </View>

                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{tutorados.length}</Text>
                </View>
            </View>

            <FlatList
                data={tutorados}
                keyExtractor={(item, index) => item.id || `${index}`}
                renderItem={({ item }) => (
                    <TutoradoCard tutorado={item} onPress={onTutoradoPress} />
                )}
                contentContainerStyle={tutorados.length === 0 ? styles.emptyListContent : styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconWrap}>
                            <MaterialCommunityIcons name="account-search-outline" size={28} color={NexguardColors.outline} />
                        </View>
                        <Text style={styles.emptyTitle}>Nenhum tutorado encontrado</Text>
                        <Text style={styles.emptyText}>
                            Quando houver tutorados vinculados, eles aparecerao aqui para acompanhamento no mapa.
                        </Text>
                    </View>
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        overflow: 'hidden',
        gap: 18,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
    },
    headerCopy: {
        flex: 1,
        gap: 4,
    },
    eyebrow: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        textTransform: 'uppercase',
        color: NexguardColors.primary,
    },
    title: {
        fontSize: 28,
        lineHeight: 32,
        fontWeight: '800',
        color: NexguardColors.on_surface,
    },
    subtitle: {
        fontSize: 14,
        lineHeight: 20,
        color: NexguardColors.on_surface_variant,
    },
    countBadge: {
        minWidth: 40,
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.secondary,
    },
    countText: {
        color: NexguardColors.white,
        fontSize: 16,
        fontWeight: '800',
    },
    listContent: {
        gap: 14,
        paddingBottom: 12,
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    emptyState: {
        width: '100%',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 28,
        borderRadius: 24,
        backgroundColor: NexguardColors.surface_container_low,
    },
    emptyIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: NexguardColors.surface_container_lowest,
        borderWidth: 1,
        borderColor: `${NexguardColors.outline_variant}26`,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: NexguardColors.on_surface,
    },
    emptyText: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
        color: NexguardColors.on_surface_variant,
    },
});