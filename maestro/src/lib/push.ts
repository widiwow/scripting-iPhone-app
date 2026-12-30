import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
export const pushAvailable = Platform.OS !== 'web' && Device.isDevice && !!projectId;
let current: string | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
}
/** Registra el dispositivo. `prompt: false` solo lo hace si el permiso ya estaba concedido. */
export async function registerPush(prompt: boolean): Promise<boolean> {
  if (!pushAvailable) return false;
  // eslint-disable-next-line import/namespace -- se reexporta como enum y el linter no lo resuelve
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'General', importance: Notifications.AndroidImportance.DEFAULT });
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted && prompt) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return false;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase.rpc('save_push_token', { p_token: data });
  if (error) throw error;
  current = data;
  return true;
}
export async function unregisterPush() {
  if (current) await supabase.rpc('remove_push_token', { p_token: current });
  current = null;
}
