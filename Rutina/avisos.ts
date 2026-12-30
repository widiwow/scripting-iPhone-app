// Aviso de fin de descanso: lo programa iOS, así suena aunque el teléfono esté bloqueado
import { Notification } from "scripting"

// Los cambios van en fila: marcar dos series seguidas no deja avisos repetidos
let fila: Promise<unknown> = Promise.resolve()
function enFila<R>(tarea: () => Promise<R>): Promise<R | null> {
  const r = fila.then(tarea).catch((e) => {
    console.error("Aviso de descanso: " + String(e))
    return null
  })
  fila = r
  return r
}

// Por ahora los de descanso son los únicos avisos de este script
async function limpiar() {
  await Notification.removeAllPendingsOfCurrentScript()
  await Notification.removeAllDeliveredsOfCurrentScript()
}

export const cancelarAviso = () => enFila(limpiar)

// Devuelve false si iOS no dejó programarlo (avisos desactivados)
export const avisarDescanso = (hasta: number, sigue: string) => enFila(async () => {
  await limpiar()
  const segundos = Math.round((hasta - Date.now()) / 1000)
  if (segundos < 1) return true
  return await Notification.schedule({
    title: "Terminó el descanso",
    body: sigue,
    interruptionLevel: "timeSensitive",
    trigger: new TimeIntervalNotificationTrigger({ timeInterval: segundos, repeats: false }),
    // Solo trae Scripting al frente: el entrenamiento sigue abierto ahí
    tapAction: { type: "openURL", url: "scripting://" },
  })
})
