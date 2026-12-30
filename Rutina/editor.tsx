// Secciones para editar el perfil: las usan la bienvenida y la pestaña Perfil
import { Button, HStack, Image, ProgressView, RoundedRectangle, Text, TextField, useState, VStack } from "scripting"
import { DIAS, leerNumero, num } from "./datos"
import { EQUIPOS, ESTACIONES, ESTACIONES_BASICAS, OBJETIVOS } from "./ejercicios"
import { analizarConIA, basicas, buscarMaquina, conocida, elegirFoto } from "./maquina"
import type { Hallazgo } from "./maquina"
import { categoriaImc, imc } from "./motor"
import type { Equipo, Estacion, Nivel, Objetivo, Perfil } from "./tipos"
import { Boton, C, Etiqueta, Nota, Opcion, Pildora, serif, Tarjeta } from "./ui"

export type Borrador = { perfil: Perfil; kg: string; cm: string }

export const PERFIL_INICIAL: Perfil = {
  estatura: 0, objetivo: "tonificar", nivel: 1, dias: [1, 3, 5], duracion: 45, equipo: [], maquina: null,
}

export function medidas(b: Borrador) {
  const kg = leerNumero(b.kg)
  let cm = leerNumero(b.cm)
  if (cm != null && cm > 0 && cm < 3) cm = Math.round(cm * 100) // también acepta metros: 1,75
  return {
    kg: kg != null && kg >= 30 && kg <= 300 ? kg : null,
    cm: cm != null && cm >= 120 && cm <= 230 ? cm : null,
  }
}

type Props = { b: Borrador; cambiar: (b: Borrador) => void }
const con = ({ b, cambiar }: Props) => (p: Partial<Perfil>) => cambiar({ ...b, perfil: { ...b.perfil, ...p } })
function alternar<T>(lista: T[], v: T): T[] {
  return lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]
}

export function Entrada({ titulo, valor, cambiar, ejemplo, numero }:
  { titulo: string; valor: string; cambiar: (t: string) => void; ejemplo: string; numero?: boolean }) {
  return <VStack alignment="leading" spacing={8} frame={{ maxWidth: "infinity", alignment: "leading" }}>
    <Etiqueta tam={10}>{titulo}</Etiqueta>
    <TextField title={titulo} labelsHidden value={valor} onChanged={cambiar} prompt={ejemplo} textFieldStyle="plain"
      font={numero ? serif(24) : 16} foregroundStyle={C.tinta} keyboardType={numero ? "decimalPad" : "default"}
      padding={{ horizontal: 14, vertical: 11 }}
      background={<RoundedRectangle cornerRadius={16} fill={C.riel} />} />
  </VStack>
}

export function SeccionCuerpo(props: Props) {
  const { b, cambiar } = props
  const { kg, cm } = medidas(b)
  const v = kg && cm ? imc(kg, cm) : null
  return <Tarjeta espacio={14}>
    <HStack spacing={12}>
      <Entrada numero titulo="Peso (kg)" ejemplo="70" valor={b.kg} cambiar={(t) => cambiar({ ...b, kg: t })} />
      <Entrada numero titulo="Estatura (cm)" ejemplo="170" valor={b.cm} cambiar={(t) => cambiar({ ...b, cm: t })} />
    </HStack>
    <Nota tam={13}>{v == null
      ? "Con esto calculo tus cargas iniciales y qué ejercicios te convienen."
      : `IMC ${num(v)} · ${categoriaImc(v)}. Es una referencia general: no distingue músculo de grasa.`}</Nota>
  </Tarjeta>
}

export function SeccionObjetivo(props: Props) {
  const { b } = props
  return <VStack alignment="leading" spacing={10}>
    {(Object.keys(OBJETIVOS) as Objetivo[]).map((o) => <Opcion key={o} texto={OBJETIVOS[o].nombre} detalle={OBJETIVOS[o].frase}
      icono={OBJETIVOS[o].icono} activa={b.perfil.objetivo === o} accion={() => con(props)({ objetivo: o })} />)}
    <Aviso b={b} />
  </VStack>
}

export function Aviso({ b }: { b: Borrador }) {
  const { kg, cm } = medidas(b)
  if (!kg || !cm) return null
  const v = imc(kg, cm)
  const texto = v < 18.5 && b.perfil.objetivo === "peso"
    ? "Con tu peso y estatura actuales no es recomendable bajar más. Te conviene “Ganar músculo” y conversarlo con un profesional de salud."
    : v >= 30
      ? "Por ahora elegí ejercicios sin saltos ni carrera, para cuidar rodillas y tobillos. Cuando tu peso cambie, actualízalo en Perfil y recalculo la rutina."
      : null
  return texto ? <Tarjeta margen={16} radio={22}>
    <HStack alignment="top" spacing={10}>
      <Image systemName="info.circle" font={16} foregroundStyle={C.oro} />
      <Nota tam={14} color={C.tinta}>{texto}</Nota>
    </HStack>
  </Tarjeta> : null
}

export function SeccionEquipo(props: Props) {
  const { b } = props
  const fijar = con(props)
  const { equipo } = b.perfil
  return <VStack alignment="leading" spacing={10}>
    <Opcion texto="No tengo equipo" detalle="Rutina con tu propio peso" icono="figure.core.training"
      activa={equipo.length === 0} accion={() => fijar({ equipo: [] })} />
    {(Object.keys(EQUIPOS) as Equipo[]).map((k) => <VStack key={k} alignment="leading" spacing={10}>
      <Opcion multiple texto={EQUIPOS[k].nombre} icono={EQUIPOS[k].icono} activa={equipo.includes(k)}
        detalle={k === "multifuncional" ? b.perfil.maquina?.modelo || "Puedes buscar tu modelo exacto" : undefined}
        accion={() => fijar({ equipo: alternar(equipo, k) })} />
      {k === "multifuncional" && equipo.includes(k) ? <BuscarMaquina {...props} /> : null}
    </VStack>)}
  </VStack>
}

function BuscarMaquina(props: Props) {
  const { maquina } = props.b.perfil
  const fijar = con(props)
  const [modelo, escribir] = useState(maquina?.modelo ?? "")
  const [ocupado, ocupar] = useState<string | null>(null)
  const [mensaje, avisar] = useState<string | null>(null)
  const [hallazgo, guardar] = useState<Hallazgo | null>(null)
  const [peso, escribirPeso] = useState(maquina?.pesoMax ? num(maquina.pesoMax) : "")
  const estaciones = maquina?.estaciones ?? ESTACIONES_BASICAS

  const poner = (cambio: { estaciones?: Estacion[]; pesoMax?: number | null; fuentes?: Hallazgo["fuentes"] }) => fijar({
    maquina: { modelo: modelo.trim(), pesoMax: maquina?.pesoMax ?? null, fuentes: maquina?.fuentes ?? [], estaciones, ...cambio },
  })

  const buscar = async () => {
    if (!modelo.trim()) return avisar("Escribe la marca y el modelo.")
    const c = conocida(modelo)
    if (c) {
      poner({ estaciones: c.estaciones, pesoMax: c.pesoMax, fuentes: c.fuentes })
      escribirPeso(num(c.pesoMax))
      return avisar(c.nota)
    }
    ocupar("Buscando en Internet…")
    avisar(null)
    try {
      const h = await buscarMaquina(modelo.trim())
      guardar(h)
      poner({
        estaciones: h.estaciones.length > 0 ? h.estaciones : basicas(modelo),
        pesoMax: h.pesoMax, fuentes: h.fuentes,
      })
      escribirPeso(h.pesoMax ? num(h.pesoMax) : "")
      avisar(h.estaciones.length > 0
        ? `Encontré ${h.estaciones.length} estaciones en ${h.fuentes.length} ${h.fuentes.length === 1 ? "página" : "páginas"}. Revisa que coincidan con tu máquina.`
        : h.fuentes.length > 0
          ? "Encontré el modelo, pero la ficha no detalla las estaciones. Márcalas aquí abajo."
          : "No encontré ese modelo. Revisa cómo está escrito o marca las estaciones a mano.")
    } catch {
      avisar("No pude buscar. Revisa tu conexión o marca las estaciones a mano.")
    } finally {
      ocupar(null)
    }
  }

  const conIA = async (camara?: boolean) => {
    try {
      const foto = camara == null ? undefined : await elegirFoto(camara)
      if (foto === null) return // canceló la foto
      ocupar(foto ? "La IA está mirando tu foto…" : "Analizando con IA…")
      const r = await analizarConIA(modelo.trim(), hallazgo?.texto ?? "", foto)
      if (r.estaciones.length > 0) {
        const kg = r.pesoMax ?? maquina?.pesoMax ?? null
        poner({ estaciones: r.estaciones, pesoMax: kg })
        escribirPeso(kg ? num(kg) : "")
        avisar("La IA actualizó las estaciones. Puede equivocarse: compáralas con tu máquina.")
      } else avisar("La IA no pudo identificarla. Prueba con una foto donde se vea completa o marca las partes a mano.")
    } catch (e) {
      avisar(`El asistente no respondió. Revisa tu proveedor de IA en Scripting. Detalle: ${String(e).slice(0, 160)}`)
    } finally {
      ocupar(null)
    }
  }

  return <Tarjeta espacio={14}>
    <Entrada titulo="Marca y modelo" ejemplo="Ej: Marcy MWM-990" valor={modelo} cambiar={escribir} />
    {ocupado
      ? <HStack spacing={10} frame={{ minHeight: 48 }}>
        <ProgressView progressViewStyle="circular" />
        <Nota>{ocupado}</Nota>
      </HStack>
      : <Boton principal texto="Buscar mi máquina" icono="magnifyingglass" accion={buscar} />}
    {mensaje ? <Nota tam={14} color={C.tinta}>{mensaje}</Nota> : null}
    {!ocupado && Assistant.isAvailable ? <VStack alignment="leading" spacing={10}>
      <HStack spacing={10}>
        <Boton texto="Tomar foto" icono="camera" accion={() => conIA(true)} />
        <Boton texto="Elegir foto" icono="photo" accion={() => conIA(false)} />
      </HStack>
      {mensaje && modelo.trim() ? <Boton texto="Analizar el nombre con IA" icono="sparkles" accion={() => conIA()} /> : null}
      <Nota tam={13}>La IA de Scripting reconoce las partes de tu máquina en la foto.</Nota>
    </VStack> : null}
    {(maquina?.fuentes ?? []).map((f) => <Button key={f.url} buttonStyle="plain" action={() => Safari.present(f.url, false)}>
      <HStack spacing={8} contentShape="rect">
        <Image systemName="link" font={12} foregroundStyle={C.oro} />
        <Text font={13} foregroundStyle={C.oro} lineLimit={1}>{f.titulo}</Text>
      </HStack>
    </Button>)}
    <Etiqueta tam={10}>Partes de tu máquina</Etiqueta>
    {(Object.keys(ESTACIONES) as Estacion[]).map((k) => {
      const activa = estaciones.includes(k)
      return <Button key={k} buttonStyle="plain" action={() => poner({ estaciones: alternar(estaciones, k) })}>
        <HStack spacing={10} frame={{ maxWidth: "infinity", minHeight: 32, alignment: "leading" }} contentShape="rect">
          <Image systemName={activa ? "checkmark.square.fill" : "square"} font={18} foregroundStyle={activa ? C.oro : C.gris} />
          <Text font={15} foregroundStyle={C.tinta}>{ESTACIONES[k].nombre}</Text>
        </HStack>
      </Button>
    })}
    <Entrada numero titulo="Peso total disponible (kg)" ejemplo="Opcional" valor={peso} cambiar={(t) => {
      escribirPeso(t)
      const v = leerNumero(t)
      poner({ pesoMax: v && v <= 400 ? v : null })
    }} />
    <Nota tam={13}>Suma de tus discos o de la torre de placas. No te sugeriré más que eso.</Nota>
  </Tarjeta>
}

export function SeccionPlan(props: Props) {
  const { perfil: p } = props.b
  const fijar = con(props)
  return <Tarjeta espacio={14}>
    <Etiqueta>Experiencia</Etiqueta>
    <HStack spacing={8}>
      {([[1, "Principiante"], [2, "Intermedio"], [3, "Avanzado"]] as [Nivel, string][]).map(([n, t]) =>
        <Pildora key={t} texto={t} activa={p.nivel === n} accion={() => fijar({ nivel: n })} />)}
    </HStack>
    <Etiqueta>Días de entrenamiento</Etiqueta>
    <HStack spacing={6}>
      {[1, 2, 3, 4, 5, 6, 0].map((d) => <Pildora key={DIAS[d]} texto={DIAS[d][0].toUpperCase() === "M" && d === 3 ? "X" : DIAS[d][0].toUpperCase()}
        activa={p.dias.includes(d)} accion={() => {
          const dias = alternar(p.dias, d)
          if (dias.length >= 1 && dias.length <= 6) fijar({ dias })
        }} />)}
    </HStack>
    <Nota tam={13}>{`${p.dias.length} ${p.dias.length === 1 ? "día" : "días"} por semana. Deja al menos uno de descanso.`}</Nota>
    <Etiqueta>Tiempo por sesión</Etiqueta>
    <HStack spacing={8}>
      {([30, 45, 60] as const).map((m) => <Pildora key={String(m)} texto={`${m} min`} activa={p.duracion === m} accion={() => fijar({ duracion: m })} />)}
    </HStack>
  </Tarjeta>
}
