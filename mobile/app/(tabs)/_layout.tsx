import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/lib/theme";
import { View, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";

function TabIcon({ name, color, focused }: { name: any; color: string; focused: boolean }) {
  return (
    <Ionicons
      name={focused ? name : `${name}-outline` as any}
      size={24}
      color={color}
    />
  );
}

function NotifIcon({ color, focused }: { color: string; focused: boolean }) {
  const { data } = useQuery({
    queryKey: ["unread-count"],
    queryFn: async () => {
      const r = await notificationsApi.unreadCount();
      return r.data.unread_count as number;
    },
    refetchInterval: 30000,
  });

  return (
    <View>
      <Ionicons name={focused ? "notifications" : "notifications-outline"} size={24} color={color} />
      {!!data && data > 0 && (
        <View style={{
          position: "absolute", top: -4, right: -6,
          backgroundColor: "#ef4444", borderRadius: 10,
          width: 18, height: 18, alignItems: "center", justifyContent: "center",
        }}>
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
            {data > 9 ? "9+" : data}
          </Text>
        </View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#111827",
          borderTopColor: "rgba(255,255,255,0.07)",
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: "rgba(255,255,255,0.35)",
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => <TabIcon name="grid" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, focused }) => <TabIcon name="search" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="pipeline"
        options={{
          title: "Pipeline",
          tabBarIcon: ({ color, focused }) => <TabIcon name="git-branch" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="outreach"
        options={{
          title: "Outreach",
          tabBarIcon: ({ color, focused }) => <TabIcon name="mail" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: "AI",
          tabBarIcon: ({ color, focused }) => <TabIcon name="sparkles" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color, focused }) => <TabIcon name="menu" color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
