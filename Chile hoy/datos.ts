import { fetch } from "scripting"

const CLAVE = "chile_hoy"
const ESPERA_MS = 8000
export const MAGNITUD_MINIMA = 4 // cambia este número para ver sismos más chicos o más grandes

export type Indicadores = { uf: number; dolar: number; utm: number }
export type Sismo = { magnitud: string; lugar: string; fecha: string }
// hora: última vez que ambas APIs respondieron
type Guardado = { indicadores?: Indicadores; sismo?: Sismo; hora?: string }

// desactualizado: true si algo viene de lo guardado y no de internet
export type Datos = Guardado & { desactualizado: boolean }

// Si la API no responde a tiempo, se corta para no dejar el widget en blanco
async function pedir(url: string): Promise<any> {
  const limite = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("Sin respuesta")), ESPERA_MS)
  })
  const consulta = async () => {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Error ${res.status}`)
    return res.json()
  }
  return Promise.race([consulta(), limite])
}

async function leerIndicadores(): Promise<Indicadores> {
  const d = await pedir("https://mindicador.cl/api")
  const r = { uf: d.uf?.valor, dolar: d.dolar?.valor, utm: d.utm?.valor }
  if (Object.values(r).some((v) => typeof v !== "number")) {
    throw new Error("Faltan indicadores")
  }
  return r
}

const esFuerte = (magnitud: string) => Number(magnitud) >= MAGNITUD_MINIMA

// Devuelve null si la API respondió, pero no hay sismos tan fuertes en la lista
async function leerSismo(): Promise<Sismo | null> {
  const lista = await pedir("https://api.gael.cloud/general/public/sismos")
  if (!lista[0]?.Fecha) throw new Error("Sin sismos")
  const s = lista.find((x: any) => esFuerte(x.Magnitud)) // el más reciente viene primero
  if (!s) return null
  return { magnitud: s.Magnitud, lugar: s.RefGeografica, fecha: s.Fecha }
}

// Cada API falla por separado: si una se cae, se usa su último dato guardado
export async function cargar(): Promise<Datos> {
  const guardado = Storage.get<Guardado>(CLAVE) ?? {}
  const [indicadores, sismo] = await Promise.all([
    leerIndicadores().catch(() => undefined),
    leerSismo().catch(() => undefined),
  ])
  const desactualizado = !indicadores || sismo === undefined
  // Lo guardado puede tener un sismo menor al mínimo actual
  const anterior = guardado.sismo && esFuerte(guardado.sismo.magnitud) ? guardado.sismo : undefined
  const datos = {
    indicadores: indicadores ?? guardado.indicadores,
    sismo: sismo ?? anterior,
    hora: desactualizado ? guardado.hora : horaTexto(),
  }
  if (indicadores || sismo !== undefined) Storage.set(CLAVE, datos)
  return { ...datos, desactualizado }
}

function horaTexto(ahora = new Date()): string {
  const dos = (n: number) => String(n).padStart(2, "0")
  return `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`
}

// 41662.42 -> "$41.662,42"
export function pesos(valor: number, decimales = 0): string {
  const [entero, dec] = valor.toFixed(decimales).split(".")
  const miles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return dec ? `$${miles},${dec}` : `$${miles}`
}

// "2026-12-29 21:34:10" -> "29/12 21:34"
export function fechaCorta(fecha: string): string {
  const [dia, hora] = fecha.split(" ")
  const [, m, d] = dia.split("-")
  return `${d}/${m} ${hora.slice(0, 5)}`
}
