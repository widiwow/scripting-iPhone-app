import { AppEvents, Button, Capsule, HStack, Image, Navigation, RoundedRectangle, Script, Text, useEffect, useState, VStack, Widget, ZStack } from "scripting"
import { useApp } from "./app"
import { actualizarRecordatorios, quitarCuenta } from "./avisos"
import { datos } from "./datos"
import { Hoy } from "./hoy"
import { Bienvenida, PantallaPerfil } from "./perfil"
import { Progreso } from "./progreso"
import { Rutinas } from "./rutinas"
import { nuevaSesion, PantallaSesion } from "./sesion"
import { C, Papel } from "./ui"

type Pestana = "hoy" | "rutinas" | "progreso" | "perfil"
const PESTANAS: { id: Pestana; texto: string; icono: string }[] = [
  { id: "hoy", texto: "Hoy", icono: "figure.strengthtraining.traditional" },
  { id: "rutinas", texto: "Rutinas", icono: "list.bullet.rectangle" },
  { id: "progreso", texto: "Progreso", icono: "chart.xyaxis.line" },
  { id: "perfil", texto: "Perfil", icono: "person" },
]

function Barra({ valor, cambiar }: { valor: Pestana; cambiar: (p: Pestana) => void }) {
  return <HStack spacing={0} padding={{ horizontal: 10, vertical: 8 }}
    background={<RoundedRectangle cornerRadius={32} fill={C.tarjeta} />}
    overlay={<RoundedRectangle cornerRadius={32} allowsHitTesting={false}
      stroke={{ shapeStyle: C.borde, strokeStyle: { lineWidth: 1 } }} />}>
    {PESTANAS.map((p) => {
      const activa = p.id === valor
      return <Button key={p.id} buttonStyle="plain" action={() => cambiar(p.id)}>
        <VStack spacing={4} frame={{ maxWidth: "infinity" }} contentShape="rect">
          <Image systemName={p.icono} font={17} foregroundStyle={activa ? C.oro : C.gris}
            frame={{ width: 50, height: 32 }} background={<Capsule fill={activa ? C.activo : "clear"} />} />
          <Text font={11} fontWeight={activa ? "semibold" : "regular"} foregroundStyle={activa ? C.oro : C.gris}>{p.texto}</Text>
        </VStack>
      </Button>
    })}
  </HStack>
}

function Raiz() {
  const app = useApp()
  const salir = Navigation.useDismiss()
  const [pestana, ir] = useState<Pestana>("hoy")
  const [entrenando, entrenar] = useState(false)

  useEffect(() => {
    if (!app.actual) return
    // Lo marcado en la pantalla bloqueada aparece aquí al volver, o en un segundo si ya estaba abierta
    const alVolver = (fase: string) => { if (fase === "active") app.recargar() }
    const id = setInterval(app.recargar, 1000)
    AppEvents.scenePhase.addListener(alVolver)
    return () => {
      clearInterval(id)
      AppEvents.scenePhase.removeListener(alVolver)
    }
  }, [app.actual])

  let vista
  if (!app.perfil || !app.rutina) vista = <Bienvenida app={app} salir={() => salir()} />
  else if (entrenando && app.actual) vista = <PantallaSesion app={app} volver={() => entrenar(false)} />
  else vista = <VStack spacing={0}>
    {pestana === "hoy" ? <Hoy app={app} salir={() => salir()} entrenar={(dia) => {
      if (!app.actual) app.guardarActual(nuevaSesion(app, dia))
      entrenar(true)
    }} />
      : pestana === "rutinas" ? <Rutinas app={app} />
      : pestana === "progreso" ? <Progreso app={app} />
      : <PantallaPerfil app={app} />}
    <VStack padding={{ horizontal: 16, top: 6, bottom: 4 }}><Barra valor={pestana} cambiar={ir} /></VStack>
  </VStack>

  return <ZStack background={<Papel />} preferredColorScheme="light" tint={C.oro}
    frame={{ maxWidth: "infinity", maxHeight: "infinity" }}>{vista}</ZStack>
}

async function main() {
  // Sin entrenamiento en curso no debe quedar una tarjeta en la pantalla bloqueada
  if (!datos.actual()) quitarCuenta()
  if (datos.recordatorio()) actualizarRecordatorios() // con los pesos al día
  await Navigation.present({ element: <Raiz />, modalPresentationStyle: "fullScreen" })
  Widget.reloadAll()
  Script.exit()
}
main()
