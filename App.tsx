import { NavigationContainer } from "@react-navigation/native";
import AuthRoute from "@src/routes/AuthRoute";
import { StyleSheet } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@src/utils/queryClient";
import { Toast } from "@src/components/custom";
import { LEGACY_READY_UID, useAuthStore } from "@src/stores/authStore";
import { useCallback, useEffect } from "react";
import { onAuthStateChanged } from "@react-native-firebase/auth";
import { firebaseAuth } from "@src/utils/firebase";
import AppRoute from "@src/routes/AppRoute";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
  duration: 2000,
  fade: true,
});

const App = () => {
  const authState = useAuthStore();

  const [fontsLoaded] = useFonts({
    SpaceBold: require("@src/assets/fonts/SpaceGrotesk-Bold.ttf"),
    DMBold: require("@src/assets/fonts/DMSans-Bold.ttf"),
    DMMedium: require("@src/assets/fonts/DMSans-Medium.ttf"),
    DMRegular: require("@src/assets/fonts/DMSans-Regular.ttf"),
  });

  useEffect(() => {
    let authResolved = false;
    let storageResolved = false;

    const finishIfDone = () => {
      if (!authResolved || !storageResolved) return;
      const { user, readyUid, setReady, setChecking } = useAuthStore.getState();
      if (readyUid === LEGACY_READY_UID) {
        if (user?.emailVerified) {
          void setReady(true, user.uid);
        } else {
          void setReady(false);
        }
      }
      setChecking(false);
    };

    useAuthStore
      .getState()
      .hydrateReady()
      .catch(() => null)
      .finally(() => {
        storageResolved = true;
        finishIfDone();
      });

    const unsubscribe = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      const store = useAuthStore.getState();
      store.setUser(firebaseUser);
      if (!firebaseUser) {
        void store.setReady(false);
      }

      authResolved = true;

      finishIfDone();
    });

    return unsubscribe;
  }, []);

  const appReady = fontsLoaded && !authState.isChecking;

  const onLayoutRootView = useCallback(async () => {
    if (appReady) {
      await SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) return null;

  const isLoggedIn =
    Boolean(authState.user?.emailVerified) &&
    authState.readyUid !== null &&
    authState.readyUid === authState.user?.uid;

  return (
    <GestureHandlerRootView
      style={styles.container}
      onLayout={onLayoutRootView}
    >
      <QueryClientProvider client={queryClient}>
        <NavigationContainer>
          {isLoggedIn ? <AppRoute /> : <AuthRoute />}
        </NavigationContainer>
      </QueryClientProvider>

      <Toast />
    </GestureHandlerRootView>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
