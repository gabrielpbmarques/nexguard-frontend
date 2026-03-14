import { User } from "@/types/api";
import { StyleSheet, View } from "react-native";
import { TutoradoCard } from "./TutoradoCard";

interface TutoradoListProps {
    tutorados: User[];
    onTutoradoPress?: (tutorado: User) => void;
}

export const TutoradoList: React.FC<TutoradoListProps> = ({ tutorados, onTutoradoPress }) => {
    return (
        <View style={styles.container}>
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
    }
});