// Avisos que maneja iOS: fin de descanso, cuenta regresiva en pantalla bloqueada
// y recordatorio de los días de entrenamiento
import { LiveActivity, Notification } from "scripting"
import { datos, desdeLunes } from "./datos"
import { ActividadDescanso, NOMBRE } from "./live_activity"
import type { EstadoDescanso } from "./live_activity"
import { duracionDia } from "./motor"

const DESCANSO = "rutina-descanso", RECORDATORIO = "rutina-recordatorio"
const icono = (systemImage: string) => ({ systemImage, color: "#D9A35A" as const })

// Los cambios van en fila: marcar dos series seguidas no deja avisos repetidos
function crearFila() {
  let ultimo: Promise<unknown> = Promise.resolve()
  return function <R>(tarea: () => Promise<R>): Promise<R | null> {
    const r = ultimo.then(tarea).catch((e) => {
      console.error("Avisos: " + String(e))
      return null
    })
    ultimo = r
    return r
  }
}
const enFila = crearFila(), enFilaCuenta = crearFila()

// Quita solo los avisos de un tipo. Devuelve false si no pudo distinguirlos.
async function quitar(hilo: string) {
  const pedidos = (lista: any[]) => lista.map((n) => n.request ?? n)
  const ids = (lista: any[]) => pedidos(lista).filter((p) => p.content.threadIdentifier === hilo).map((p) => p.identifier as string)
  try {
    const pendientes = ids(await Notification.getAllPendingsOfCurrentScript())
    if (pendientes.length > 0) await Notification.removePendings(pendientes)
    const entregados = ids(await Notification.getAllDeliveredsOfCurrentScript())
    if (entregados.length > 0) await Notification.removeDelivereds(entregados)
    return true
  } catch (e) {
    console.error("Avisos: " + String(e))
    return false
  }
}

// ── Recordatorio semanal ──────────────────────────────
async function programarRecordatorios() {
  const r = datos.recordatorio(), perfil = datos.perfil(), rutina = datos.rutina()
  if (!r || !perfil || !rutina) return true
  let listo = true
  for (const [i, d] of desdeLunes(perfil.dias).entries()) {
    const dia = rutina.dias[i]
    if (!dia) continue
    const ok = await Notification.schedule({
      title: `Hoy toca: ${dia.nombre}`,
      body: `${dia.ejercicios.length} ejercicios · unos ${duracionDia(dia)} min`,
      threadIdentifier: RECORDATORIO,
      iconImageData: icono("figure.strengthtraining.traditional"),
      // En iOS la semana parte en domingo = 1
      trigger: new CalendarNotificationTrigger({
        dateMatching: new DateComponents({ weekday: d + 1, hour: r.hora, minute: r.minuto }), repeats: true,
      }),
    })
    listo = listo && ok
  }
  return listo
}

// Se llama al cambiar la hora, los días o la rutina
export const actualizarRecordatorios = () => enFila(async () => {
  if (!(await quitar(RECORDATORIO))) await Notification.removeAllPendingsOfCurrentScript()
  return await programarRecordatorios()
})

// ── Fin del descanso ──────────────────────────────────
async function limpiarDescanso() {
  if (await quitar(DESCANSO)) return
  await Notification.removeAllPendingsOfCurrentScript()
  await programarRecordatorios()
}

const nada: EstadoDescanso = { desde: 0, hasta: 1, nombre: "", detalle: "" }

// Las cuentas siguen en pantalla aunque se cierre la app: se buscan por nombre
async function cuentas() {
  const lista: any[] = []
  for (const id of await LiveActivity.getAllActivitiesIds()) {
    const a = await Promise.resolve(LiveActivity.from<EstadoDescanso>(id, NOMBRE)).catch(() => null)
    if (a) lista.push(a)
  }
  return lista
}

export const quitarCuenta = () => enFilaCuenta(async () => {
  for (const a of await cuentas()) await a.end(nada, { dismissTimeInterval: 0 })
})

const mostrarCuenta = (estado: EstadoDescanso) => enFilaCuenta(async () => {
  if (!(await LiveActivity.areActivitiesEnabled())) return
  for (const a of await cuentas()) await a.end(nada, { dismissTimeInterval: 0 })
  if (estado.hasta > Date.now()) await ActividadDescanso().start(estado, { staleDate: estado.hasta })
})

export function cancelarDescanso() {
  enFila(limpiarDescanso)
  quitarCuenta()
}

// Devuelve false si iOS no dejó programar el aviso (notificaciones desactivadas)
export function avisarDescanso(estado: EstadoDescanso) {
  mostrarCuenta(estado)
  return enFila(async () => {
    await limpiarDescanso()
    const segundos = Math.round((estado.hasta - Date.now()) / 1000)
    if (segundos < 1) return true
    return await Notification.schedule({
      title: "Terminó el descanso",
      body: [estado.nombre, estado.detalle].filter(Boolean).join(" · "),
      threadIdentifier: DESCANSO,
      iconImageData: icono("timer"),
      interruptionLevel: "timeSensitive",
      trigger: new TimeIntervalNotificationTrigger({ timeInterval: segundos, repeats: false }),
      // Solo trae Scripting al frente: el entrenamiento sigue abierto ahí
      tapAction: { type: "openURL", url: "scripting://" },
    })
  })
}
