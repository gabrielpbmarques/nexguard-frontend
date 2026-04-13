import apiService from "@/services/api";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";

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
    console.log("Initial app state:", appState);

    useEffect(() => {
        const subscription = AppState.addEventListener("change", nextAppState => {
            console.log("App state changed to:", nextAppState);
            setAppState(nextAppState);
            try {
                apiService.updateUserOnlineStatus(nextAppState === "active" ? "online" : "offline");
            } catch {
                console.error("Failed to update user online status on app state change");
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
