import { User } from "@/types/api";
import { StyleSheet, Text, View } from "react-native";
import { TutoradoCard } from "./TutoradoCard";

interface TutoradoListProps {
    tutorados: User[];
    onTutoradoPress?: (tutorado: User) => void;
}

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados, onTutoradoPress }) => {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>Meus tutorados</Text>
            {
                tutorados.map((tutorado) => {
                    return (
                        <TutoradoCard key={tutorado.id} tutorado={tutorado} onPress={onTutoradoPress} />
                    )
                })
            }
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'column',
        gap: 12,
        overflow: 'hidden',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
        alignSelf: 'center',
    }
});