import { MaterialCommunityIcons } from "@expo/vector-icons";

export type Feature = {
    title: string;
    description: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    color: string;
    onPress: () => void;
    urgent?: boolean;
    isActive: boolean;
};