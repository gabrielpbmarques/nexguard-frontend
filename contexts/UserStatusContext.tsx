import apiService from "@/services/api";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import { logger } from "react-native-reanimated/lib/typescript/common";

interface UserStatusContextData {
    isOnline: boolean;
    hasConnectivity: boolean;
}

interface UserStatusProviderProps {
  children: ReactNode;
}

export const UserStatusContext = createContext<UserStatusContextData>({} as UserStatusContextData);

export function UserStatusProvider({ children }: UserStatusProviderProps) {
    const [appState, setAppState] = useState(AppState.currentState);

    useEffect(() => {
        const subscription = AppState.addEventListener("change", nextAppState => {
            setAppState(nextAppState);
            try {
                apiService.updateUserOnlineStatus(nextAppState === "active" ? "online" : "offline");
            } catch {
                logger.error("Failed to update user online status on app state change");
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const contextValue: UserStatusContextData = {
        isOnline: appState === "active",
        hasConnectivity: true,
    };

    return (
        <UserStatusContext.Provider value={contextValue}>
            {children}
        </UserStatusContext.Provider>
    );
}

export const useUserStatus = (): UserStatusContextData => {
    const context = useContext(UserStatusContext);

    if (!context) {
        throw new Error("useUserStatus must be used within a UserStatusProvider");
    }

    return context;
};
