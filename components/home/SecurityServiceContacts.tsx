import { NexguardColors } from "@/constants/Colors";
import { SecurityServiceContactList } from "@/constants/SecurityServiceContactList";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

const CARD_SHADOW_COLOR = "#1A2332";

export function SecurityServiceContacts() {
    const handleCall = async (phone: string) => {
        const phoneUrl = `tel:${phone}`;

        try {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}

        try {
            const canOpen = await Linking.canOpenURL(phoneUrl).catch(() => false);

            if (!canOpen) {
                throw new Error("cannot-open-phone-url");
            }

            await Linking.openURL(phoneUrl);
        } catch {
            Alert.alert(
                "Ligação indisponível",
                "Não foi possível iniciar a ligação para este contato.",
                [{ text: "OK" }],
            );
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerContent}>
                    <Text style={styles.title}>Telefones de Emergência</Text>
                </View>
            </View>

            <View style={styles.list}>
                {SecurityServiceContactList.map((contact) => (
                    <Pressable
                        key={contact.phone}
                        accessibilityRole="button"
                        accessibilityLabel={`Ligar para ${contact.name}`}
                        accessibilityHint={`Disca o número ${contact.phone}`}
                        android_ripple={{ color: `${NexguardColors.primary}10` }}
                        onPress={() => {
                            void handleCall(contact.phone);
                        }}
                        style={({ pressed }) => [
                            styles.contactItem,
                            pressed && styles.contactItemPressed,
                        ]}
                    >
                        <View style={styles.numberAvatar}>
                            <Text style={styles.numberText}>{contact.phone}</Text>
                        </View>
                        <View style={styles.contactInfo}>
                            <Text style={styles.contactName}>{contact.name}</Text>
                            <Text numberOfLines={2} style={styles.contactDescription}>
                                {contact.description}
                            </Text>
                        </View>
                        <View style={styles.callAction}>
                            <Ionicons name="call-outline" size={18} color={NexguardColors.primary} />
                        </View>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: NexguardColors.surface_container_lowest,
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: `${NexguardColors.outline_variant}18`,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    headerContent: {
        flex: 1,
        alignItems: 'center',
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: NexguardColors.on_surface,
    },
    list: {
        gap: 12,
    },
    contactItem: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        backgroundColor: NexguardColors.surface_container_low,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: `${NexguardColors.outline_variant}14`,
    },
    contactItemPressed: {
        backgroundColor: NexguardColors.surface_container,
        borderColor: `${NexguardColors.primary}22`,
    },
    contactInfo: {
        flex: 1,
    },
    contactName: {
        fontSize: 14,
        fontWeight: '700',
        color: NexguardColors.on_surface,
    },
    contactDescription: {
        fontSize: 12,
        lineHeight: 18,
        color: NexguardColors.on_surface_variant,
        marginTop: 2,
    },
    numberAvatar: {
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: `${NexguardColors.primary}12`,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: `${NexguardColors.primary}18`,
    },
    numberText: {
        color: NexguardColors.primary,
        fontSize: 20,
        fontWeight: '700',
    },
    callAction: {
        width: 36,
        height: 36,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: `${NexguardColors.primary}10`,
    },
});