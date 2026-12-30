// Avisos que maneja iOS: fin de descanso, cuenta regresiva en pantalla bloqueada
// y recordatorio de los días de entrenamiento
import { LiveActivity, Notification } from "scripting"
import { datos, desdeLunes, DIAS, num } from "./datos"
import { ejercicio } from "./ejercicios"
import { ActividadEntreno, NOMBRE } from "./live_activity"
import type { EstadoTarjeta } from "./live_activity"
import { duracionDia, sugerirSegun, textoPlan } from "./motor"
import type { Descanso, Dia, Perfil } from "./tipos"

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
export type DetalleDia = { etiqueta: string; nombre: string; ejercicios: { nombre: string; plan: string; carga: string }[] }

function detalleDe(dia: Dia, d: number, p: Perfil): DetalleDia {
  const sesiones = datos.sesiones(), kg = datos.pesos().pop()?.kg ?? 70
  return {
    etiqueta: `${DIAS[d]} · unos ${duracionDia(dia)} min`, nombre: dia.nombre,
    ejercicios: dia.ejercicios.map((plan) => {
      const x = ejercicio(plan.ejercicioId)
      return {
        nombre: x.nombre, plan: textoPlan(plan).replace("por lado", "c/lado"),
        carga: x.modo === "peso" ? `${num(sugerirSegun(sesiones, plan, p, kg).kg)} kg` : "",
      }
    }),
  }
}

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
      // notification.tsx dibuja el detalle al mantener presionado
      customUI: true,
      userInfo: { dia: JSON.stringify(detalleDe(dia, d, { ...perfil, objetivo: rutina.objetivo })) },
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

export const quitarAvisoDescanso = () => enFila(limpiarDescanso)

// Devuelve false si iOS no dejó programar el aviso (notificaciones desactivadas)
export const avisarDescanso = (d: Descanso, sigue: EstadoTarjeta) => enFila(async () => {
  await limpiarDescanso()
  const segundos = Math.round((d.hasta - Date.now()) / 1000)
  if (segundos < 1) return true
  return await Notification.schedule({
    title: "Terminó el descanso",
    body: `${sigue.nombre} · ${sigue.detalle}`,
    threadIdentifier: DESCANSO,
    iconImageData: icono("timer"),
    interruptionLevel: "timeSensitive",
    trigger: new TimeIntervalNotificationTrigger({ timeInterval: segundos, repeats: false }),
    // Solo trae Scripting al frente: el entrenamiento sigue abierto ahí
    tapAction: { type: "openURL", url: "scripting://" },
  })
})

// ── Tarjeta en la pantalla bloqueada ──────────────────
const vacia: EstadoTarjeta = { etiqueta: "", nombre: "", detalle: "", desde: 0, hasta: 0, serie: null }

// La tarjeta sigue en pantalla aunque se cierre la app: se busca por nombre
async function tarjetas() {
  const lista: any[] = []
  for (const id of await LiveActivity.getAllActivitiesIds()) {
    const a = await Promise.resolve(LiveActivity.from<EstadoTarjeta>(id, NOMBRE)).catch(() => null)
    if (a) lista.push(a)
  }
  return lista
}

export const quitarCuenta = () => enFilaCuenta(async () => {
  for (const a of await tarjetas()) await a.end(vacia, { dismissTimeInterval: 0 })
})

// Actualiza la tarjeta que ya está; si no hay, la crea (solo se puede con la app abierta)
export const mostrarCuenta = (estado: EstadoTarjeta) => enFilaCuenta(async () => {
  if (!(await LiveActivity.areActivitiesEnabled())) return
  let lista = false
  for (const a of await tarjetas()) {
    const fase = await a.getActivityState()
    if (!lista && (fase === "active" || fase === "stale")) {
      await a.update(estado)
      lista = true
    } else await a.end(vacia, { dismissTimeInterval: 0 })
  }
  if (!lista) await ActividadEntreno().start(estado)
})
