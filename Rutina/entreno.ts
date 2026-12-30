// Avance del entrenamiento en curso. Lo usan la app y el botón de la pantalla
// bloqueada, que corren por separado y se entienden por lo guardado en Storage.
import { avisarDescanso, mostrarCuenta, quitarAvisoDescanso } from "./avisos"
import { datos, seriesHechas, textoSerie } from "./datos"
import { ejercicio } from "./ejercicios"
import type { EstadoTarjeta } from "./live_activity"
import type { Descanso, Sesion } from "./tipos"

const totalSeries = (s: Sesion) => s.ejercicios.reduce((t, e) => t + e.series.length, 0)

// La serie que toca: primero el ejercicio en que ibas, después los siguientes
export function turno(s: Sesion) {
  const n = s.ejercicios.length
  for (let i = 0; i < n; i++) {
    const ie = ((s.ultimo ?? 0) + i) % n
    const is = s.ejercicios[ie].series.findIndex((q) => !q.hecha)
    if (is >= 0) return { ie, is }
  }
  return null
}

export function marcarSerie(s: Sesion, ie: number, is: number, hecha: boolean): Sesion {
  return {
    ...s, ultimo: ie,
    ejercicios: s.ejercicios.map((e, i) => i !== ie ? e
      : { ...e, series: e.series.map((q, j) => (j === is ? { ...q, hecha } : q)) }),
  }
}

// ── Del botón a la app abierta ────────────────────────
// La app abierta puede no ver lo que otro proceso guardó en Storage, así que
// el botón deja una copia en un archivo y la app la trae a su Storage.
const archivo = () => FileManager.appGroupDocumentsDirectory + "/rutina_avance.json"
let visto = Date.now()

function publicarAvance(sesion: Sesion, descanso: Descanso | null) {
  visto = Date.now()
  try {
    FileManager.writeAsStringSync(archivo(), JSON.stringify({ momento: visto, sesion, descanso }))
  } catch (e) {
    console.error("No pude avisar a la app: " + String(e))
  }
}

export function traerAvance() {
  try {
    if (!FileManager.existsSync(archivo())) return
    const a = JSON.parse(FileManager.readAsStringSync(archivo())) as { momento: number; sesion: Sesion; descanso: Descanso | null }
    if (a.momento <= visto) return
    visto = a.momento
    // Un entrenamiento que ya se guardó o descartó no vuelve
    if (datos.actual()?.id !== a.sesion.id) return
    datos.guardarActual(a.sesion)
    datos.guardarDescanso(a.descanso)
  } catch (e) {
    console.error("No pude leer el avance: " + String(e))
  }
}

// Descanso que corresponde después de marcar una serie del ejercicio
export function descansoTras(s: Sesion, ie: number): Descanso | null {
  const segundos = s.ejercicios[ie].plan.descanso
  if (segundos === 0 || !turno(s)) return null
  const desde = Date.now()
  return { desde, hasta: desde + segundos * 1000 }
}

export function tarjetaDe(s: Sesion, d: Descanso | null): EstadoTarjeta {
  const etiqueta = `${seriesHechas(s)} de ${totalSeries(s)} series`
  const t = turno(s)
  if (!t) return { etiqueta, nombre: "Entrenamiento completo", detalle: "Abre la app para guardarlo", desde: 0, hasta: 0, serie: null }
  const { plan, series } = s.ejercicios[t.ie]
  const descansa = d != null && d.hasta > Date.now()
  return {
    etiqueta,
    nombre: ejercicio(plan.ejercicioId).nombre,
    detalle: `Serie ${t.is + 1} de ${series.length} · ${textoSerie(plan.ejercicioId, series[t.is])}`,
    desde: descansa ? d.desde : 0, hasta: descansa ? d.hasta : 0,
    serie: { sesion: s.id, ejercicio: plan.ejercicioId, numero: t.is },
  }
}

// Vuelve a dibujar la tarjeta con lo último guardado
export function refrescarTarjeta() {
  traerAvance()
  const s = datos.actual()
  return s ? mostrarCuenta(tarjetaDe(s, datos.descanso())) : Promise.resolve(null)
}

export async function marcarDesdeTarjeta(serie: { sesion: string; ejercicio: string; numero: number }) {
  const s = datos.actual()
  const ie = s && s.id === serie.sesion ? s.ejercicios.findIndex((e) => e.plan.ejercicioId === serie.ejercicio) : -1
  const q = s?.ejercicios[ie]?.series[serie.numero]
  // Si ya estaba marcada (dos toques seguidos), solo se actualiza la tarjeta
  if (!s || !q || q.hecha) return void (await refrescarTarjeta())
  const nueva = marcarSerie(s, ie, serie.numero, true)
  const d = descansoTras(nueva, ie)
  datos.guardarActual(nueva)
  datos.guardarDescanso(d)
  publicarAvance(nueva, d)
  await refrescarTarjeta()
  if (d) await avisarDescanso(d, tarjetaDe(nueva, d))
  else await quitarAvisoDescanso()
}
