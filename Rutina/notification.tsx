// Detalle del recordatorio: se ve al mantener presionada la notificación
import { HStack, Notification, Spacer, Text, VStack } from "scripting"
import type { DetalleDia } from "./avisos"
import { C, Etiqueta, Linea, serif } from "./ui"

function Detalle() {
  const contenido = Notification.current?.request.content
  let dia: DetalleDia | null = null
  try {
    dia = JSON.parse(String(contenido?.userInfo?.dia))
  } catch {
    // sin detalle: se muestra solo el título
  }
  const filas = dia?.ejercicios ?? []
  return <VStack alignment="leading" spacing={9} padding={18} background={C.fondo}
    frame={{ maxWidth: "infinity", height: 106 + filas.length * 36, alignment: "topLeading" }}>
    <Etiqueta tam={10}>{dia?.etiqueta ?? "Rutina"}</Etiqueta>
    <Text font={serif(24)} foregroundStyle={C.tinta} lineLimit={1} minScaleFactor={0.7}>{dia?.nombre ?? contenido?.title ?? ""}</Text>
    {filas.map((f) => <VStack key={f.nombre} spacing={9}>
      <Linea />
      <HStack spacing={8}>
        <Text font={14} foregroundStyle={C.tinta} lineLimit={1} minScaleFactor={0.8}>{f.nombre}</Text>
        <Spacer minLength={4} />
        <Text font={13} foregroundStyle={C.gris} lineLimit={1} fixedSize>{f.plan}</Text>
        {f.carga ? <Text font={serif(15)} foregroundStyle={C.oro} lineLimit={1} fixedSize>{f.carga}</Text> : null}
      </HStack>
    </VStack>)}
    <Spacer />
  </VStack>
}

Notification.present(<Detalle />)
