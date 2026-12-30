import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Share } from 'react-native';
import { PriceBreakdown, SandboxNotice } from '@/components/cards';
import type { Terms } from '@/api/work';
import { Badge, Button, Card, EmptyState, Line, Screen, SkeletonList, Text } from '@/components/ui';
import { paymentStatus } from '@/lib/domain';
import { longDate, money } from '@/lib/format';
import { supabase, unwrap } from '@/lib/supabase';
import { toast } from '@/store/toast';
import { space } from '@/theme';

export default function Receipt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, isPending } = useQuery({ queryKey: ['payments', 'one', id], queryFn: () => unwrap(supabase.from('payments').select('*, bookings(code, service_name, client_name, professional_name, terms)').eq('id', id).maybeSingle()) });
  if (isPending) return <Screen back title="Comprobante"><SkeletonList count={1} /></Screen>;
  if (!p) return <Screen back title="Comprobante"><EmptyState icon="receipt-text-remove-outline" title="Comprobante no disponible" body="No existe o no tienes acceso." /></Screen>;
  const b = p.bookings;
  const text = `Comprobante MAESTRO ${b.code}\n${b.service_name}\nProfesional: ${b.professional_name}\nMonto: ${money(p.amount)}\nFecha: ${longDate(p.approved_at ?? p.created_at)}\nOperación: ${p.external_id}${p.provider === 'sandbox' ? '\nPAGO DE PRUEBA, SIN VALOR' : ''}`;
  return <Screen back title="Comprobante" footer={<Button variant="secondary" icon="share-variant-outline" title="Compartir" onPress={() => void Share.share({ message: text }).catch(() => toast('Tu navegador no permite compartir desde aquí.', 'info'))} />}>
    {p.provider === 'sandbox' ? <SandboxNotice /> : null}
    <Card style={{ gap: space.md, padding: space.xl }}><Badge {...paymentStatus[p.status]} /><Text variant="display">{money(p.amount)}</Text><Line label="Contratación" value={b.code} /><Line label="Servicio" value={b.service_name} /><Line label="Profesional" value={b.professional_name} /><Line label="Cliente" value={b.client_name} /><Line label="Fecha" value={longDate(p.approved_at ?? p.created_at)} /><PriceBreakdown q={b.terms as unknown as Terms} />{p.refunded_amount ? <Line label="Reembolsado" value={money(p.refunded_amount)} /> : null}<Text variant="caption" selectable>Operación {p.external_id}</Text></Card>
    <Text variant="caption">Este comprobante acredita el pago en la plataforma. No reemplaza la boleta o factura que debe emitir el profesional.</Text></Screen>;
}
