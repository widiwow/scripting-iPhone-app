import { DatePicker, HStack, Spacer, Text, useState, VStack } from "scripting"
import type { App } from "./app"
import { num } from "./datos"
import { Borrador, medidas, PERFIL_INICIAL, SeccionCuerpo, SeccionEquipo, SeccionObjetivo, SeccionPlan } from "./editor"
import { C, Boton, Encabezado, Etiqueta, Avance, Nota, Opcion, Pagina, Tarjeta } from "./ui"

const faltaMedida = () => Dialog.alert({
  title: "Revisa tus medidas", message: "El peso debe estar entre 30 y 300 kg y la estatura entre 120 y 230 cm.",
})

export function PantallaPerfil({ app }: { app: App }) {
  const inicial = (): Borrador => ({ perfil: app.perfil!, kg: num(app.kg), cm: num(app.perfil!.estatura) })
  const [b, cambiar] = useState<Borrador>(inicial)
  const cambio = JSON.stringify(b) !== JSON.stringify(inicial())

  const guardar = async () => {
    const m = medidas(b)
    if (!m.kg || !m.cm) return faltaMedida()
    const perfil = { ...b.perfil, estatura: m.cm }
    app.guardarPerfil(perfil, m.kg !== app.kg ? m.kg : undefined)
    cambiar({ perfil, kg: num(m.kg), cm: num(m.cm) })
    await Dialog.alert({ title: "Rutina actualizada", message: "La recalculé con tus nuevos datos. Tu historial sigue igual." })
  }

  return <Pagina pie={cambio ? <HStack padding={{ horizontal: 20, vertical: 12 }} background={C.fondo}>
    <Boton principal texto="Guardar y recalcular rutina" icono="checkmark" accion={guardar} />
  </HStack> : undefined}>
    <Encabezado etiqueta="Perfil" titulo="Tus datos" texto="Tu rutina se calcula con esto." />
    <SeccionCuerpo b={b} cambiar={cambiar} />
    <Etiqueta>Objetivo</Etiqueta>
    <SeccionObjetivo b={b} cambiar={cambiar} />
    <Etiqueta>Equipo disponible</Etiqueta>
    <SeccionEquipo b={b} cambiar={cambiar} />
    <Etiqueta>Plan semanal</Etiqueta>
    <SeccionPlan b={b} cambiar={cambiar} />
    <Etiqueta>Avisos</Etiqueta>
    <SeccionRecordatorio app={app} />
    <Nota tam={13}>Si tienes una lesión, una enfermedad o un embarazo, consulta a un profesional de salud antes de entrenar. Detente si sientes dolor agudo o mareo.</Nota>
  </Pagina>
}

// Se guarda al instante: no cambia la rutina
function SeccionRecordatorio({ app }: { app: App }) {
  const r = app.recordatorio
  const fecha = new Date()
  if (r) fecha.setHours(r.hora, r.minuto, 0, 0)
  return <VStack spacing={14}>
    <Opcion multiple icono="bell" texto="Recordarme entrenar" detalle="Los días de tu plan, con la rutina que toca"
      activa={r != null} accion={() => app.guardarRecordatorio(r ? null : { hora: 19, minuto: 0 })} />
    {r ? <Tarjeta margen={16}>
      <HStack>
        <Text font={15} fontWeight="medium" foregroundStyle={C.tinta}>Hora del aviso</Text>
        <Spacer />
        <DatePicker title="Hora del aviso" labelsHidden datePickerStyle="compact" displayedComponents={["hourAndMinute"]}
          value={fecha.getTime()} onChanged={(v) => {
            const d = new Date(v)
            app.guardarRecordatorio({ hora: d.getHours(), minuto: d.getMinutes() })
          }} />
      </HStack>
    </Tarjeta> : null}
  </VStack>
}

const PASOS = [
  { titulo: "Empecemos por ti", texto: "Tu peso y estatura definen las cargas y los ejercicios." },
  { titulo: "¿Qué quieres lograr?", texto: "Puedes cambiarlo cuando quieras." },
  { titulo: "¿Con qué equipo cuentas?", texto: "Marca todo lo que tengas a mano." },
  { titulo: "¿Cómo entrenas?", texto: "Último paso antes de armar tu rutina." },
]

export function Bienvenida({ app, salir }: { app: App; salir: () => void }) {
  const [paso, ir] = useState(0)
  const [b, cambiar] = useState<Borrador>({ perfil: PERFIL_INICIAL, kg: "", cm: "" })
  const Seccion = [SeccionCuerpo, SeccionObjetivo, SeccionEquipo, SeccionPlan][paso]

  const seguir = () => {
    const m = medidas(b)
    if (!m.kg || !m.cm) return void faltaMedida()
    if (paso < PASOS.length - 1) return ir(paso + 1)
    app.guardarPerfil({ ...b.perfil, estatura: m.cm }, m.kg)
  }

  return <Pagina key={String(paso)} pie={<HStack spacing={12} padding={{ horizontal: 20, vertical: 12 }} background={C.fondo}>
    {paso > 0 ? <Boton texto="Atrás" accion={() => ir(paso - 1)} /> : null}
    <Boton principal texto={paso === PASOS.length - 1 ? "Crear mi rutina" : "Continuar"} accion={seguir} />
  </HStack>}>
    <Encabezado etiqueta={`Paso ${paso + 1} de ${PASOS.length}`} titulo={PASOS[paso].titulo} texto={PASOS[paso].texto}
      icono="xmark" accion={salir} />
    <Avance valor={(paso + 1) / PASOS.length} alto={6} />
    <Seccion b={b} cambiar={cambiar} />
  </Pagina>
}
