// Cuenta regresiva del descanso en la pantalla bloqueada y la isla dinámica.
// iOS mueve el reloj y la barra solo: la app no necesita seguir activa.
import {
  EmptyView, HStack, Image, LiveActivity, LiveActivityUI, LiveActivityUIExpandedBottom, LiveActivityUIExpandedLeading,
  LiveActivityUIExpandedTrailing, ProgressView, Spacer, Text, TimerIntervalLabel, VStack,
} from "scripting"
import type { LiveActivityUIBuilder } from "scripting"
import { C, Etiqueta, serif } from "./ui"

export type EstadoDescanso = { desde: number; hasta: number; nombre: string; detalle: string }
export const NOMBRE = "RutinaDescanso"

function Reloj({ s, tam, ancho, color }: { s: EstadoDescanso; tam: number; ancho: number; color: any }) {
  // Ancho fijo: el reloj de iOS ocupa todo el espacio si se le deja
  return <TimerIntervalLabel from={s.desde} to={s.hasta} showsHours={false} monospacedDigit
    font={tam} fontWeight="semibold" foregroundStyle={color} multilineTextAlignment="trailing" lineLimit={1}
    frame={{ width: ancho, alignment: "trailing" }} />
}

const Barra = ({ s }: { s: EstadoDescanso }) =>
  <ProgressView timerFrom={s.desde} timerTo={s.hasta} progressViewStyle="linear" tint={C.barra}
    label={<EmptyView />} currentValueLabel={<EmptyView />} />

const Bloqueada = ({ s }: { s: EstadoDescanso }) =>
  <VStack spacing={10} padding={16} activityBackgroundTint={{ light: C.fondo, dark: C.fondo }}>
    <HStack spacing={12}>
      <VStack alignment="leading" spacing={3}>
        <Etiqueta tam={10}>Descanso · sigue</Etiqueta>
        <Text font={serif(18)} foregroundStyle={C.tinta} lineLimit={1} minScaleFactor={0.7}>{s.nombre}</Text>
        <Text font={13} foregroundStyle={C.gris} lineLimit={1}>{s.detalle}</Text>
      </VStack>
      <Spacer minLength={4} />
      <Reloj s={s} tam={34} ancho={96} color={C.tinta} />
    </HStack>
    <Barra s={s} />
  </VStack>

// La isla dinámica siempre es negra: ahí van colores claros
const builder: LiveActivityUIBuilder<EstadoDescanso> = (s) => <LiveActivityUI
  content={<Bloqueada s={s} />}
  compactLeading={<Image systemName="timer" foregroundStyle={C.barra} />}
  compactTrailing={<Reloj s={s} tam={14} ancho={42} color={C.barra} />}
  minimal={<Image systemName="timer" foregroundStyle={C.barra} />}>
  <LiveActivityUIExpandedLeading>
    <Image systemName="timer" font={24} foregroundStyle={C.barra} />
  </LiveActivityUIExpandedLeading>
  <LiveActivityUIExpandedTrailing>
    <Reloj s={s} tam={26} ancho={80} color="#FFFFFF" />
  </LiveActivityUIExpandedTrailing>
  <LiveActivityUIExpandedBottom>
    <VStack alignment="leading" spacing={6}>
      <Text font={15} fontWeight="medium" foregroundStyle="#FFFFFF" lineLimit={1}>{s.nombre}</Text>
      <Text font={13} foregroundStyle={C.activo} lineLimit={1}>{s.detalle}</Text>
      <Barra s={s} />
    </VStack>
  </LiveActivityUIExpandedBottom>
</LiveActivityUI>

export const ActividadDescanso = LiveActivity.register<EstadoDescanso>(NOMBRE, builder)
