import { Divider, HStack, Script, Spacer, Text, VStack, Widget } from "scripting"
import { avances, cambioPeso, clave, conSigno, datos, DIAS, diaDe, fechaDe, marcas, num, proximo, semanas, textoSerie } from "./datos"
import { ejercicio } from "./ejercicios"
import { textoPlan } from "./motor"
import type { Dia, Sesion } from "./tipos"
import { C, Etiqueta, GraficoLinea, serif } from "./ui"

const ahora = new Date()
const perfil = datos.perfil()
const rutina = datos.rutina()
const pesos = datos.pesos()
const sesiones = datos.sesiones()
const bajo = Widget.displaySize.height < 155 // iPhone pequeños
const grande = Widget.family === "systemLarge" || Widget.family === "systemExtraLarge"

type Fila = { id: string; dato: string }

function Filas({ filas, max, conDato = grande }: { filas: Fila[]; max: number; conDato?: boolean }) {
  const lista = filas.slice(0, max)
  const faltan = filas.length - lista.length
  return <VStack alignment="leading" spacing={grande ? 5 : 3}>
    {lista.map((p) => <HStack key={p.id} spacing={6}>
      <Text font={12} foregroundStyle={C.tinta} lineLimit={1}>{ejercicio(p.id).nombre}</Text>
      <Spacer minLength={4} />
      {conDato ? <Text font={12} foregroundStyle={C.gris} lineLimit={1} fixedSize>{p.dato}</Text> : null}
    </HStack>)}
    {faltan > 0 ? <Text font={11} foregroundStyle={C.gris}>{`y ${faltan} más`}</Text> : null}
  </VStack>
}

const delPlan = (dia: Dia): Fila[] => dia.ejercicios.map((p) => ({ id: p.ejercicioId, dato: textoPlan(p).replace("por lado", "c/lado") }))

// Lo logrado hoy: la mejor serie de cada ejercicio
const logrado = (s: Sesion): Fila[] => s.ejercicios.flatMap(({ plan }) => {
  const m = marcas(plan.ejercicioId, [s])[0]
  return m ? [{ id: plan.ejercicioId, dato: textoSerie(plan.ejercicioId, m.serie) }] : []
})

function Medida({ titulo, valor, detalle, color = C.tinta }: { titulo: string; valor: string; detalle: string; color?: any }) {
  return <VStack alignment="leading" spacing={1} frame={{ maxWidth: "infinity", alignment: "leading" }}>
    <Etiqueta tam={8}>{titulo}</Etiqueta>
    <Text font={serif(15)} foregroundStyle={color} lineLimit={1} minScaleFactor={0.6}>{valor}</Text>
    <Text font={10} foregroundStyle={C.gris} lineLimit={1} minScaleFactor={0.8}>{detalle}</Text>
  </VStack>
}

function Vista() {
  if (!perfil || !rutina) return <VStack alignment="leading" spacing={6}>
    <Etiqueta>Rutina</Etiqueta>
    <Text font={serif(20)} foregroundStyle={C.tinta}>Crea tu rutina</Text>
    <Text font={13} foregroundStyle={C.gris}>Toca para empezar</Text>
    <Spacer />
  </VStack>

  const deHoy = diaDe(ahora, rutina, perfil)
  const sigue = proximo(ahora, rutina, perfil)
  const hecha = sesiones.filter((s) => s.fecha === clave(ahora)).pop()
  const dia = hecha ? null : deHoy ?? sigue?.dia ?? null
  const etiqueta = hecha ? "Hecho hoy" : deHoy ? `Hoy · ${DIAS[ahora.getDay()]}` : "Descanso"
  const titulo = hecha ? hecha.nombre : dia?.nombre ?? ""
  const semana = semanas(sesiones, 1)[0]
  const cambio = cambioPeso(pesos)
  const marcasRecientes = avances(sesiones)

  const peso = <Medida titulo="Peso" valor={pesos.length ? `${num(pesos[pesos.length - 1].kg)} kg` : "—"}
    detalle={cambio == null ? "sin cambios aún" : `${conSigno(cambio)} kg en total`} color={C.oro} />
  const marca = (i: number) => {
    const a = marcasRecientes[i]
    return a ? <Medida titulo={a.record ? "Récord" : "Última marca"} valor={textoSerie(a.id, a.actual.serie)}
      detalle={ejercicio(a.id).nombre} color={C.verde} /> : null
  }
  const cabecera = <VStack alignment="leading" spacing={3}>
    <Etiqueta tam={9}>{etiqueta}</Etiqueta>
    <Text font={serif(grande ? 22 : 18)} foregroundStyle={C.tinta} lineLimit={1} minScaleFactor={0.7}>{titulo}</Text>
    {!deHoy && !hecha && sigue ? <Text font={11} foregroundStyle={C.gris}>{`Vuelves ${sigue.cuando}`}</Text> : null}
  </VStack>
  const listaDe = (max: number) => hecha
    ? <Filas filas={logrado(hecha)} max={max} conDato={Widget.family !== "systemSmall"} />
    : dia ? <Filas filas={delPlan(dia)} max={max} /> : null
  const avanceSemana = <Medida titulo="Semana" valor={`${semana.sesiones} de ${perfil.dias.length}`} detalle="entrenamientos" />

  if (Widget.family === "systemSmall") return <VStack alignment="leading" spacing={8}>
    {cabecera}
    {listaDe(bajo ? 2 : 3)}
    <Spacer />
  </VStack>

  if (!grande) return <HStack alignment="top" spacing={14}>
    <VStack alignment="leading" spacing={8} frame={{ maxWidth: "infinity", alignment: "leading" }}>
      {cabecera}
      {listaDe((deHoy || hecha ? 4 : 3) - (bajo ? 1 : 0))}
      <Spacer />
    </VStack>
    <Divider />
    <VStack alignment="leading" spacing={8} frame={{ width: 104 }}>
      {peso}
      {marca(0) ?? avanceSemana}
      {marca(0) ? <Text font={10} foregroundStyle={C.gris} lineLimit={1}>{`${semana.sesiones} de ${perfil.dias.length} esta semana`}</Text> : null}
    </VStack>
  </HStack>

  // Grande: el parámetro "series" cambia el gráfico de peso por el de constancia
  const porSerie = Widget.parameter?.trim().toLowerCase() === "series" || pesos.length < 2
  const puntos = porSerie
    ? semanas(sesiones, 8).map((s) => ({ fecha: fechaDe(s.lunes), valor: s.series }))
    : pesos.slice(-30).map((p) => ({ fecha: fechaDe(p.fecha), valor: p.kg }))
  const hayGrafico = porSerie ? sesiones.length > 0 : true
  return <VStack alignment="leading" spacing={10}>
    {cabecera}
    {/* Sin gráfico todavía, ese espacio muestra la rutina completa */}
    {listaDe((deHoy || hecha ? 4 : 3) + (hayGrafico ? 0 : 3))}
    <Divider />
    <HStack alignment="top" spacing={10}>{peso}{marca(0) ?? avanceSemana}{marca(1) ?? (marca(0) ? avanceSemana : null)}</HStack>
    {hayGrafico ? <Etiqueta tam={9}>{porSerie ? "Series por semana" : "Evolución del peso"}</Etiqueta> : null}
    {hayGrafico
      ? <GraficoLinea compacto puntos={puntos} texto={(v) => (porSerie ? String(v) : `${num(v)} kg`)} />
      : <Text font={11} foregroundStyle={C.gris} lineLimit={1} minScaleFactor={0.8}>Tu gráfico aparece con el primer entrenamiento.</Text>}
    {hayGrafico ? null : <Spacer />}
  </VStack>
}

// Se actualiza al empezar el día siguiente (y cada vez que guardas algo en la app)
const medianoche = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 0, 1)

Widget.present(
  <VStack alignment="leading" padding={14} environments={{ colorScheme: "light" }}
    frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
    widgetBackground={C.fondo} widgetURL={Script.createRunSingleURLScheme(Script.name)}>
    <Vista />
  </VStack>,
  { policy: "after", date: medianoche },
)
