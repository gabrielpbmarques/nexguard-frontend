import { Tabs } from "expo-router";
import React from "react";

import { HapticTab } from "@/components/HapticTab";
import { HomeHeader } from "@/components/HomeHeader";
import EmergencyButton from "@/components/ui/EmergencyButton";
import TabBarBackground from "@/components/ui/TabBarBackground";
import { TabIcon } from "@/components/ui/TabIcon";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarHideOnKeyboard: true,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarShowLabel: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopWidth: 0,
          borderTopColor: "transparent",
        },
        tabBarItemStyle: {
          alignItems: 'center',
          justifyContent: 'center',
        },
        headerShown: true,
        headerTransparent: true,
        header: ({ navigation }) => (
          <HomeHeader
            onLayout={(event) => navigation.setOptions({
              sceneStyle: {
                paddingTop: event.nativeEvent.layout.height + 16
              }
            })}
          />
        )
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ focused }) => (
            <TabIcon name="home" label="Início" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="emergency"
        options={{
          title: "",
          tabBarIcon: () => <EmergencyButton variant="tab" />,
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
          },
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Configurações",
          tabBarIcon: ({ focused }) => (
            <TabIcon name="settings" label="Config" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
