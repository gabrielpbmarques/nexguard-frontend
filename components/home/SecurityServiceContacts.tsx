import { NexguardColors } from "@/constants/Colors";
import { SecurityServiceContactList } from "@/constants/SecurityServiceContactList";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export function SecurityServiceContacts() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Telefones de Emergência</Text>
            {
                SecurityServiceContactList.map((contact, index) => (
                    <View key={index} style={styles.contactItem}>
                        <View style={styles.numberAvatar}>
                            <Text style={styles.numberText}>{contact.phone}</Text>
                        </View>
                        <View style={styles.contactInfo}>
                            <Text style={styles.contactName}>{contact.name}</Text>
                            <Text style={styles.contactDescription}>{contact.description}</Text>
                        </View>
                    </View>
                ))
            }
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: NexguardColors.surface_container,
        borderRadius: 24,
        padding: 24,
        gap: 24,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    contactItem: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 8,
    },
    contactInfo: {
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'center',
    },
    contactName: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    contactDescription: {
        flex: 1,
        fontSize: 12,
        color: NexguardColors.outline,
    },
    numberAvatar: {
        width: 46,
        height: 46,
        borderRadius: 16,
        backgroundColor: NexguardColors.info,
        justifyContent: 'center',
        alignItems: 'center',
    },
    numberText: {
        color: NexguardColors.white,
        fontSize: 18,
        fontWeight: 'bold',
    },
});