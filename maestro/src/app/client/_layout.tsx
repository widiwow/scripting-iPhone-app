import { AppTabs } from '@/components/Tabs';
export default function ClientTabs() {
  return <AppTabs items={[
    { name: 'index', title: 'Inicio', icon: 'home-outline', active: 'home' }, { name: 'search', title: 'Buscar', icon: 'magnify', active: 'magnify' },
    { name: 'bookings', title: 'Contrataciones', icon: 'clipboard-text-outline', active: 'clipboard-text' }, { name: 'messages', title: 'Mensajes', icon: 'message-outline', active: 'message' },
    { name: 'profile', title: 'Perfil', icon: 'account-outline', active: 'account' }]} />;
}
