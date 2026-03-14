import { User } from "@/types/api";
import { StyleSheet, Text, View } from "react-native";

interface TutoradoListProps {
    tutorados: User[];
}

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados }) => {
    return (
        <View style={styles.container}>
            {
                tutorados.map((tutorado) => {
                    return (
                        <Text key={tutorado.id}>{tutorado.name}</Text>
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
    }
});