import { router } from 'expo-router';
import { EmptyState, Screen } from '@/components/ui';
export default function NotFound() {
  return <Screen><EmptyState icon="map-marker-question-outline" title="No encontramos esta página" body="El enlace no existe o no tienes acceso." action="Ir al inicio" onAction={() => router.replace('/')} /></Screen>;
}
