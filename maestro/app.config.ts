import type { ExpoConfig } from 'expo/config';

const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
const config: ExpoConfig = {
  name: 'MAESTRO', slug: 'maestro', scheme: 'maestro', version: '1.0.0', orientation: 'portrait', userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: { supportsTablet: true, bundleIdentifier: 'cl.maestro.app' },
  android: {
    package: 'cl.maestro.app',
    adaptiveIcon: { backgroundColor: '#183B36', foregroundImage: './assets/android-icon-foreground.png', monochromeImage: './assets/android-icon-monochrome.png' },
    predictiveBackGestureEnabled: false,
  },
  web: { favicon: './assets/favicon.png', output: 'single', bundler: 'metro' },
  plugins: [
    'expo-router', 'expo-secure-store', 'expo-image', 'expo-web-browser', 'expo-font', 'expo-notifications',
    ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#183B36' }],
    ['expo-location', { locationWhenInUsePermission: 'MAESTRO usa tu ubicación para encontrar profesionales cercanos.' }],
    ['expo-image-picker', { photosPermission: 'MAESTRO necesita acceso a tus fotos para adjuntarlas a solicitudes y mensajes.', cameraPermission: false, microphonePermission: false }],
    ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY ? [['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }] as [string, object]] : []),
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: projectId ? { eas: { projectId } } : {},
};
export default config;
