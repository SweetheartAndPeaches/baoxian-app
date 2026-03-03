import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox } from 'react-native';
import Toast from 'react-native-toast-message';
import { AuthProvider } from "@/contexts/AuthContext";
import { ColorSchemeProvider } from '@/hooks/useColorScheme';
import { ThemeProvider } from '@/hooks/useTheme';

LogBox.ignoreLogs([
  "TurboModuleRegistry.getEnforcing(...): 'RNMapsAirModule' could not be found",
  // 添加其它想暂时忽略的错误或警告信息
]);

export default function RootLayout() {
  return (
    <AuthProvider>
      <ColorSchemeProvider>
        <ThemeProvider>
          <GestureHandlerRootView style={{ flex: 1 }}>
          <StatusBar style="dark"></StatusBar>
          <Stack screenOptions={{
            animation: 'slide_from_right',
            gestureEnabled: true,
            gestureDirection: 'horizontal',
            headerShown: false
          }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="create/video-script" options={{ headerShown: false }} />
            <Stack.Screen name="create/poster-copy" options={{ headerShown: false }} />
            <Stack.Screen name="create/xiaohongshu" options={{ headerShown: false }} />
            <Stack.Screen name="create/wechat-copy" options={{ headerShown: false }} />
            <Stack.Screen name="create/avatar-video" options={{ headerShown: false }} />
            <Stack.Screen name="profile/history" options={{ headerShown: false }} />
            <Stack.Screen name="profile/upgrade" options={{ headerShown: false }} />
            <Stack.Screen name="profile/favorites" options={{ headerShown: false }} />
            <Stack.Screen name="profile/orders" options={{ headerShown: false }} />
            <Stack.Screen name="profile/settings" options={{ headerShown: false }} />
            <Stack.Screen name="profile/help" options={{ headerShown: false }} />
            <Stack.Screen name="profile/guide" options={{ headerShown: false }} />
            <Stack.Screen name="profile/payment" options={{ headerShown: false }} />
            <Stack.Screen name="scenarios/[id]" options={{ headerShown: false }} />
          </Stack>
          <Toast />
        </GestureHandlerRootView>
        </ThemeProvider>
      </ColorSchemeProvider>
    </AuthProvider>
  );
}
