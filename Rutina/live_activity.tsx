// Tarjeta del entrenamiento en la pantalla bloqueada y la isla dinámica.
// iOS mueve el reloj y la barra solo: la app no necesita seguir activa.
import {
  Button, Capsule, EmptyView, HStack, Image, LiveActivity, LiveActivityUI, LiveActivityUIExpandedBottom,
  LiveActivityUIExpandedLeading, LiveActivityUIExpandedTrailing, ProgressView, Spacer, Text, TimerIntervalLabel, VStack,
} from "scripting"
import type { LiveActivityUIBuilder } from "scripting"
import { C, Etiqueta, serif } from "./ui"

export type SerieId = { sesion: string; ejercicio: string; numero: number }
export type EstadoTarjeta = {
  etiqueta: string; nombre: string; detalle: string
  desde: number; hasta: number // en 0 si no hay descanso
  serie: SerieId | null        // la que marca el botón; null si ya no quedan
}
export const NOMBRE = "RutinaDescanso"

// app_intents.tsx entrega el botón, así los dos archivos no se importan entre sí
let crearIntent: ((s: SerieId) => any) | null = null
export const conectarBoton = (f: (s: SerieId) => any) => { crearIntent = f }

function Reloj({ s, tam, ancho, color }: { s: EstadoTarjeta; tam: number; ancho: number; color: any }) {
  if (!s.hasta) return s.serie
    ? <Text font={serif(tam * 0.7)} foregroundStyle={color} lineLimit={1}>Ahora</Text>
    : <Image systemName="checkmark.circle.fill" font={tam * 0.8} foregroundStyle={color} />
  // Ancho fijo: el reloj de iOS ocupa todo el espacio si se le deja
  return <TimerIntervalLabel from={s.desde} to={s.hasta} showsHours={false} monospacedDigit
    font={tam} fontWeight="semibold" foregroundStyle={color} multilineTextAlignment="trailing" lineLimit={1}
    frame={{ width: ancho, alignment: "trailing" }} />
}

function Barra({ s }: { s: EstadoTarjeta }) {
  return s.hasta ? <ProgressView timerFrom={s.desde} timerTo={s.hasta} progressViewStyle="linear" tint={C.barra}
    label={<EmptyView />} currentValueLabel={<EmptyView />} /> : <EmptyView />
}

function SerieLista({ s }: { s: EstadoTarjeta }) {
  if (!s.serie || !crearIntent) return <EmptyView />
  return <Button buttonStyle="plain" intent={crearIntent(s.serie)}>
    <HStack spacing={8} frame={{ maxWidth: "infinity", height: 38 }} background={<Capsule fill={C.cafe} />}>
      <Image systemName="checkmark" font={13} foregroundStyle="#FFFFFF" />
      <Text font={15} fontWeight="medium" foregroundStyle="#FFFFFF">Serie lista</Text>
    </HStack>
  </Button>
}

function Bloqueada({ s }: { s: EstadoTarjeta }) {
  return <VStack spacing={9} padding={{ horizontal: 16, vertical: 13 }}
    activityBackgroundTint={{ light: C.fondo, dark: C.fondo }}>
    <HStack spacing={12}>
      <VStack alignment="leading" spacing={2}>
        <Etiqueta tam={9}>{s.serie ? `Sigue · ${s.etiqueta}` : s.etiqueta}</Etiqueta>
        <Text font={serif(18)} foregroundStyle={C.tinta} lineLimit={1} minScaleFactor={0.7}>{s.nombre}</Text>
        <Text font={13} foregroundStyle={C.gris} lineLimit={1} minScaleFactor={0.8}>{s.detalle}</Text>
      </VStack>
      <Spacer minLength={4} />
      <Reloj s={s} tam={32} ancho={92} color={s.hasta ? C.tinta : C.cafe} />
    </HStack>
    <Barra s={s} />
    <SerieLista s={s} />
  </VStack>
}

// La isla dinámica siempre es negra: ahí van colores claros
const builder: LiveActivityUIBuilder<EstadoTarjeta> = (s) => <LiveActivityUI
  content={<Bloqueada s={s} />}
  compactLeading={<Image systemName="figure.strengthtraining.traditional" foregroundStyle={C.barra} />}
  compactTrailing={<Reloj s={s} tam={14} ancho={42} color={C.barra} />}
  minimal={<Image systemName="figure.strengthtraining.traditional" foregroundStyle={C.barra} />}>
  <LiveActivityUIExpandedLeading>
    <Image systemName="figure.strengthtraining.traditional" font={24} foregroundStyle={C.barra} />
  </LiveActivityUIExpandedLeading>
  <LiveActivityUIExpandedTrailing>
    <Reloj s={s} tam={26} ancho={80} color="#FFFFFF" />
  </LiveActivityUIExpandedTrailing>
  <LiveActivityUIExpandedBottom>
    <VStack alignment="leading" spacing={6}>
      <Text font={15} fontWeight="medium" foregroundStyle="#FFFFFF" lineLimit={1}>{s.nombre}</Text>
      <Text font={13} foregroundStyle={C.activo} lineLimit={1}>{s.detalle}</Text>
      <Barra s={s} />
      <SerieLista s={s} />
    </VStack>
  </LiveActivityUIExpandedBottom>
</LiveActivityUI>

export const ActividadEntreno = LiveActivity.register<EstadoTarjeta>(NOMBRE, builder)
