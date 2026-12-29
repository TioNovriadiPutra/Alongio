import { useEffect, useRef } from "react";
import { useNavigation } from "@react-navigation/native";
import { doc, getDoc } from "@react-native-firebase/firestore";
import * as Notifications from "expo-notifications";
import type { VisibilityOptionValue } from "@src/components/shared/VisibilityPickerSheet";
import {
  AppNavigationProp,
  AppStack,
  AppTab,
} from "@src/utils/navigation";
import {
  AboutAlongio,
  AccountPassword,
  AccountSettings,
  AddDiaryEntry,
  AddPlan,
  AddRoutine,
  AlongioPlusManage,
  AlongioPlusPaywall,
  AlongioPlusWelcome,
  BillingDetail,
  BillingInvoicePreview,
  BillingInvoices,
  CardDecks,
  ConfirmPartner,
  DailySpark,
  DiaryEntryDetail,
  DiaryEntryPhoto,
  DiaryHistory,
  EditDiaryEntry,
  EditPlan,
  EditProfile,
  EditRoutine,
  EnterPartnerCode,
  ExperienceMode,
  HeartDiary,
  Home,
  InvitePartner,
  LittleSparks,
  LittleUpdates,
  LiveDrawMode,
  Me,
  MonthlyWrapped,
  NotificationSettings,
  PartnerConnected,
  PartnerConnection,
  PartnerInvitation,
  PauseRoutine,
  PlanDetail,
  Plans,
  PrivacySettings,
  RoutineDetail,
  RoutineHistory,
  SharedPlans,
  SparkArchive,
  SparkDetail,
  SparkList,
  SparkMagic,
  TogetherGrowth,
  Us,
} from "@src/pages/app";
import { CustomBottomTab } from "@src/components/custom";
import {
  useActiveCoupleInvite,
  useCoupleSpace,
} from "@src/controllers/coupleController";
import { toDateKey } from "@src/interfaces/plannerInterface";
import { subscribeUserProfile } from "@src/services/authService";
import { toggleTaskComplete } from "@src/services/plannerService";
import { checkInRoutine } from "@src/services/routineService";
import { useAuthStore } from "@src/stores/authStore";
import { firebaseDb } from "@src/utils/firebase";
import {
  cancelTaskReminder,
  configureLocalNotifications,
  MARK_COMPLETE_ACTION_ID,
  ROUTINE_CHECK_IN_ACTION_ID,
} from "@src/utils/notificationHelper";
import { queryClient } from "@src/utils/queryClient";

const MainAppRoute = () => {
  return (
    <AppTab.Navigator
      initialRouteName="Home"
      tabBar={(props) => <CustomBottomTab {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <AppTab.Screen name="Home" component={Home} />
      <AppTab.Screen name="Plans" component={Plans} />
      <AppTab.Screen name="Us" component={Us} />
      <AppTab.Screen name="Me" component={Me} />
    </AppTab.Navigator>
  );
};

const AppRoute = () => {
  const user = useAuthStore((state) => state.user);
  const setProfile = useAuthStore((state) => state.setProfile);

  const nav = useNavigation<AppNavigationProp>();
  const handledNotificationRef = useRef<Set<string>>(new Set());
  useCoupleSpace({ live: true });
  useActiveCoupleInvite({ live: true });

  useEffect(() => {
    configureLocalNotifications();

    const resolveCoupleIdForAction = async (
      uid: string,
      visibility?: VisibilityOptionValue,
    ): Promise<string | null> => {
      const currentProfile = useAuthStore.getState().profile;
      const hydratedCoupleId = currentProfile?.coupleId ?? null;
      if (hydratedCoupleId) return hydratedCoupleId;
      if (currentProfile && visibility === "Personal") return null;

      try {
        const snap = await getDoc(doc(firebaseDb, "profiles", uid));
        const raw = snap.exists()
          ? (snap.data() as Record<string, unknown> | undefined)?.coupleId
          : null;
        return typeof raw === "string" && raw.trim() ? raw.trim() : null;
      } catch {
        return null;
      }
    };

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse,
    ) => {
      const responseKey = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledNotificationRef.current.has(responseKey)) return;
      handledNotificationRef.current.add(responseKey);

      const data = response.notification.request.content.data as {
        type?: string;
        taskId?: string;
        routineId?: string;
        visibility?: string;
      };
      const visibility: VisibilityOptionValue | undefined =
        data?.visibility === "Shared" || data?.visibility === "Personal"
          ? data.visibility
          : undefined;

      if (data?.type === "task" && typeof data.taskId === "string") {
        if (response.actionIdentifier === MARK_COMPLETE_ACTION_ID) {
          const taskId = data.taskId;
          const uid = useAuthStore.getState().user?.uid ?? null;
          if (!uid) return;
          void resolveCoupleIdForAction(uid, visibility)
            .then((coupleId) =>
              toggleTaskComplete(
                { id: taskId, isCompleted: true, visibility },
                coupleId,
              ),
            )
            .then(() => {
              void cancelTaskReminder(taskId);
              void Notifications.dismissNotificationAsync(
                response.notification.request.identifier,
              );
              void queryClient.invalidateQueries({
                queryKey: ["plannerTasks", uid],
              });
            })
            .catch(() => null);
          return;
        }

        nav.navigate("PlanDetail", { id: data.taskId });
        return;
      }

      if (data?.type === "routine" && typeof data.routineId === "string") {
        if (response.actionIdentifier === ROUTINE_CHECK_IN_ACTION_ID) {
          const routineId = data.routineId;
          const todayKey = toDateKey(new Date());
          const uid = useAuthStore.getState().user?.uid ?? null;
          if (!uid) return;
          void resolveCoupleIdForAction(uid, visibility)
            .then((coupleId) =>
              checkInRoutine(
                {
                  routineId,
                  dateKey: todayKey,
                  completed: true,
                  visibility,
                },
                coupleId,
              ),
            )
            .then(() => {
              void Notifications.dismissNotificationAsync(
                response.notification.request.identifier,
              );
              void queryClient.invalidateQueries({
                queryKey: ["plannerRoutines", uid],
              });
              void queryClient.invalidateQueries({
                queryKey: ["routineOccurrences", uid],
              });
              void queryClient.invalidateQueries({
                queryKey: ["routineOccurrence", uid],
              });
            })
            .catch(() => null);
          return;
        }

        nav.navigate("RoutineDetail", { id: data.routineId });
      }
    };

    void Notifications.getLastNotificationResponseAsync()
      .then((lastResponse) => {
        if (lastResponse) handleNotificationResponse(lastResponse);
      })
      .catch(() => null);

    const sub = Notifications.addNotificationResponseReceivedListener(
      handleNotificationResponse,
    );

    return () => sub.remove();
  }, [nav]);

  useEffect(() => {
    if (!user?.uid) {
      setProfile(null);
      return;
    }

    return subscribeUserProfile(user.uid, setProfile);
  }, [user?.uid, setProfile]);

  return (
    <AppStack.Navigator
      initialRouteName="MainApp"
      screenOptions={{
        headerShown: false,
      }}
    >
      <AppStack.Screen name="MainApp" component={MainAppRoute} />
      <AppStack.Screen name="HeartDiary" component={HeartDiary} />
      <AppStack.Screen name="LittleSparks" component={LittleSparks} />
      <AppStack.Screen name="DailySpark" component={DailySpark} />
      <AppStack.Screen name="SparkList" component={SparkList} />
      <AppStack.Screen name="SparkDetail" component={SparkDetail} />
      <AppStack.Screen name="CardDecks" component={CardDecks} />
      <AppStack.Screen name="LiveDrawMode" component={LiveDrawMode} />
      <AppStack.Screen name="SparkArchive" component={SparkArchive} />
      <AppStack.Screen name="SparkMagic" component={SparkMagic} />
      <AppStack.Screen name="MonthlyWrapped" component={MonthlyWrapped} />
      <AppStack.Screen name="AddDiaryEntry" component={AddDiaryEntry} />
      <AppStack.Screen name="DiaryEntryDetail" component={DiaryEntryDetail} />
      <AppStack.Screen name="EditDiaryEntry" component={EditDiaryEntry} />
      <AppStack.Screen name="DiaryEntryPhoto" component={DiaryEntryPhoto} />
      <AppStack.Screen name="DiaryHistory" component={DiaryHistory} />
      <AppStack.Screen name="AddPlan" component={AddPlan} />
      <AppStack.Screen name="PlanDetail" component={PlanDetail} />
      <AppStack.Screen name="EditPlan" component={EditPlan} />
      <AppStack.Screen name="AddRoutine" component={AddRoutine} />
      <AppStack.Screen name="RoutineDetail" component={RoutineDetail} />
      <AppStack.Screen name="EditRoutine" component={EditRoutine} />
      <AppStack.Screen name="RoutineHistory" component={RoutineHistory} />
      <AppStack.Screen name="PauseRoutine" component={PauseRoutine} />
      <AppStack.Screen name="TogetherGrowth" component={TogetherGrowth} />
      <AppStack.Screen name="ExperienceMode" component={ExperienceMode} />
      <AppStack.Screen name="EditProfile" component={EditProfile} />
      <AppStack.Screen name="AccountSettings" component={AccountSettings} />
      <AppStack.Screen name="AccountPassword" component={AccountPassword} />
      <AppStack.Screen name="PrivacySettings" component={PrivacySettings} />
      <AppStack.Screen
        name="NotificationSettings"
        component={NotificationSettings}
      />
      <AppStack.Screen name="LittleUpdates" component={LittleUpdates} />
      <AppStack.Screen name="AboutAlongio" component={AboutAlongio} />
      <AppStack.Screen
        name="AlongioPlusPaywall"
        component={AlongioPlusPaywall}
      />
      <AppStack.Screen
        name="AlongioPlusWelcome"
        component={AlongioPlusWelcome}
      />
      <AppStack.Screen
        name="AlongioPlusManage"
        component={AlongioPlusManage}
      />
      <AppStack.Screen name="BillingInvoices" component={BillingInvoices} />
      <AppStack.Screen name="BillingDetail" component={BillingDetail} />
      <AppStack.Screen
        name="BillingInvoicePreview"
        component={BillingInvoicePreview}
      />
      <AppStack.Screen name="SharedPlans" component={SharedPlans} />
      <AppStack.Screen name="InvitePartner" component={InvitePartner} />
      <AppStack.Screen name="PartnerInvitation" component={PartnerInvitation} />
      <AppStack.Screen name="EnterPartnerCode" component={EnterPartnerCode} />
      <AppStack.Screen name="ConfirmPartner" component={ConfirmPartner} />
      <AppStack.Screen name="PartnerConnected" component={PartnerConnected} />
      <AppStack.Screen name="PartnerConnection" component={PartnerConnection} />
    </AppStack.Navigator>
  );
};

export default AppRoute;
