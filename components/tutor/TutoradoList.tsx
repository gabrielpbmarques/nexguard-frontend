import { User } from "@/types/api";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { TutoradoCard } from "./TutoradoCard";

interface TutoradoListProps {
    tutorados: User[];
    onTutoradoPress?: (tutorado: User) => void;
}

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados, onTutoradoPress }) => {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Meus tutorados</Text>
            <FlatList
                data={tutorados}
                keyExtractor={(item, index) => item.id || `${index}`}
                renderItem={({ item }) => (
                    <TutoradoCard tutorado={item} onPress={onTutoradoPress} />
                )}
                contentContainerStyle={tutorados.length === 0 ? styles.emptyListContent : styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <Text style={styles.emptyText}>Nenhum tutorado encontrado.</Text>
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
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
        alignSelf: 'center',
    },
    listContent: {
        gap: 12,
        paddingBottom: 8,
    },
    emptyListContent: {
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    emptyText: {
        fontSize: 14,
        textAlign: 'center',
    },
});