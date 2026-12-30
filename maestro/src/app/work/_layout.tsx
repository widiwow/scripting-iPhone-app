import { AppTabs } from '@/components/Tabs';
export default function ProfessionalTabs() {
  return <AppTabs items={[
    { name: 'index', title: 'Inicio', icon: 'home-outline', active: 'home' }, { name: 'requests', title: 'Solicitudes', icon: 'inbox-outline', active: 'inbox' },
    { name: 'jobs', title: 'Trabajos', icon: 'briefcase-outline', active: 'briefcase' }, { name: 'messages', title: 'Mensajes', icon: 'message-outline', active: 'message' },
    { name: 'profile', title: 'Perfil', icon: 'account-outline', active: 'account' }]} />;
}
