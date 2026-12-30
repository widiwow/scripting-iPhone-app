import { BarChart, Button, Chart, HStack, Image, Menu, Spacer, Text, useState, VStack } from "scripting"
import type { App } from "./app"
import { avances, cambioPeso, conSigno, corta, ejerciciosHechos, fechaDe, leerNumero, marcas, num, semanas, seriesHechas, textoSerie, volumen } from "./datos"
import { ejercicio } from "./ejercicios"
import { categoriaImc, imc } from "./motor"
import { Boton, C, Dato, Encabezado, Etiqueta, GraficoLinea, Linea, Nota, Pagina, Segmentos, serif, Tarjeta } from "./ui"

type Vista = "peso" | "ejercicios" | "historial"

export function Progreso({ app }: { app: App }) {
  const [vista, ver] = useState<Vista>("peso")
  return <Pagina>
    <Encabezado etiqueta="Progreso" titulo="Tu evolución" texto="Peso corporal, marcas y constancia." />
    <Segmentos valor={vista} cambiar={ver} opciones={[
      { id: "peso", texto: "Peso" }, { id: "ejercicios", texto: "Ejercicios" }, { id: "historial", texto: "Historial" },
    ]} />
    {vista === "peso" ? <Peso app={app} /> : vista === "ejercicios" ? <Marcas app={app} /> : <Historial app={app} />}
  </Pagina>
}

export async function pedirPeso(app: App) {
  const t = await Dialog.prompt({ title: "Tu peso de hoy", message: "En kilos", defaultValue: num(app.kg), selectAll: true, keyboardType: "decimalPad", confirmLabel: "Guardar", cancelLabel: "Cancelar" })
  if (t == null) return
  const v = leerNumero(t)
  if (v == null || v < 30 || v > 300) return Dialog.alert({ title: "Revisa el número", message: "Escribe un peso entre 30 y 300 kg." })
  app.guardarPeso(v)
}

function Peso({ app }: { app: App }) {
  const p = app.pesos
  const cambio = cambioPeso(p)
  const v = imc(app.kg, app.perfil!.estatura)
  return <VStack alignment="leading" spacing={14}>
    <Boton principal texto="Registrar peso" icono="plus" accion={() => pedirPeso(app)} />
    <Tarjeta>
      <Etiqueta>Peso actual</Etiqueta>
      <Text font={serif(34)} foregroundStyle={C.tinta}>{`${num(app.kg)} kg`}</Text>
      {p.length > 1
        ? <GraficoLinea alto={200} puntos={p.slice(-60).map((r) => ({ fecha: fechaDe(r.fecha), valor: r.kg }))} texto={(n) => `${num(n)} kg`} />
        : <Nota>Registra tu peso otro día y aquí verás la curva.</Nota>}
    </Tarjeta>
    <HStack spacing={12}>
      <Dato etiqueta="Cambio" valor={cambio == null ? "—" : `${conSigno(cambio)} kg`}
        detalle={cambio == null ? "falta otro registro" : `desde el ${corta(p[0].fecha)}`} color={C.oro} />
      <Dato etiqueta="IMC" valor={num(v)} detalle={categoriaImc(v)} />
    </HStack>
    {p.length > 0 ? <Tarjeta>
      <Etiqueta>Registros</Etiqueta>
      {[...p].reverse().slice(0, 10).map((r) => <HStack key={r.fecha}>
        <Text font={14} foregroundStyle={C.gris}>{corta(r.fecha)}</Text>
        <Spacer />
        <Text font={15} fontWeight="medium" foregroundStyle={C.tinta}>{`${num(r.kg)} kg`}</Text>
        {p.length > 1 ? <Button buttonStyle="plain" action={async () => {
          if (await Dialog.confirm({ title: "¿Borrar registro?", message: `${corta(r.fecha)}: ${num(r.kg)} kg`, confirmLabel: "Borrar", cancelLabel: "Cancelar" })) app.borrarPeso(r.fecha)
        }}>
          <Image systemName="trash" font={13} foregroundStyle={C.gris} frame={{ width: 36, height: 32 }} contentShape="rect" />
        </Button> : null}
      </HStack>)}
    </Tarjeta> : null}
  </VStack>
}

function Vacio({ texto }: { texto: string }) {
  return <Tarjeta>
    <Text font={serif(20)} foregroundStyle={C.tinta}>Todavía no hay datos</Text>
    <Nota>{texto}</Nota>
  </Tarjeta>
}

function Marcas({ app }: { app: App }) {
  const ids = ejerciciosHechos(app.sesiones)
  const [elegido, elegir] = useState<string | null>(null)
  if (ids.length === 0) return <Vacio texto="Termina tu primer entrenamiento para ver tus marcas en cada ejercicio." />
  const id = elegido && ids.includes(elegido) ? elegido : ids[0]
  const x = ejercicio(id)
  const m = marcas(id, app.sesiones)
  const mejor = m.reduce((a, b) => (b.valor > a.valor ? b : a))
  const conPeso = x.modo === "peso"
  return <VStack alignment="leading" spacing={14}>
    <Menu label={<Tarjeta margen={16} radio={22}>
      <HStack>
        <Text font={15} fontWeight="medium" foregroundStyle={C.tinta}>{x.nombre}</Text>
        <Spacer />
        <Image systemName="chevron.down" font={13} foregroundStyle={C.gris} />
      </HStack>
    </Tarjeta>}>
      {ids.map((k) => <Button key={k} title={ejercicio(k).nombre} action={() => elegir(k)} />)}
    </Menu>
    <Tarjeta>
      <Etiqueta>{conPeso ? "Fuerza estimada (1RM)" : "Mejor serie"}</Etiqueta>
      <Text font={serif(34)} foregroundStyle={C.tinta}>{conPeso ? `${num(m[m.length - 1].valor)} kg` : textoSerie(id, m[m.length - 1].serie)}</Text>
      {m.length > 1
        ? <GraficoLinea alto={200} puntos={m.slice(-40).map((q) => ({ fecha: fechaDe(q.fecha), valor: q.valor }))} texto={(n) => num(n)} />
        : <Nota>Repite este ejercicio en otra sesión para ver la curva.</Nota>}
      {conPeso ? <Nota tam={13}>Lo máximo que podrías levantar una vez, calculado con tu mejor serie de cada día. No hace falta que lo pruebes.</Nota> : null}
    </Tarjeta>
    <HStack spacing={12}>
      <Dato etiqueta="Récord" valor={textoSerie(id, mejor.serie)} detalle={corta(mejor.fecha)} color={C.verde} />
      <Dato etiqueta="Sesiones" valor={String(m.length)} detalle="con este ejercicio" />
    </HStack>
    <Tarjeta>
      <Etiqueta>Todos los ejercicios</Etiqueta>
      {avances(app.sesiones).map((a) => <VStack key={a.id} spacing={10}>
        <Linea />
        <HStack>
          <VStack alignment="leading" spacing={2}>
            <Text font={14} fontWeight="medium" foregroundStyle={C.tinta} multilineTextAlignment="leading">{ejercicio(a.id).nombre}</Text>
            <Text font={12} foregroundStyle={C.gris}>{corta(a.actual.fecha)}</Text>
          </VStack>
          <Spacer />
          <VStack alignment="trailing" spacing={2}>
            <Text font={14} foregroundStyle={C.tinta}>{textoSerie(a.id, a.actual.serie)}</Text>
            {a.record ? <Text font={12} foregroundStyle={C.verde}>Récord</Text> : null}
          </VStack>
        </HStack>
      </VStack>)}
    </Tarjeta>
  </VStack>
}

function Historial({ app }: { app: App }) {
  if (app.sesiones.length === 0) return <Vacio texto="Aquí quedará cada entrenamiento que termines." />
  const s = semanas(app.sesiones, 8)
  return <VStack alignment="leading" spacing={14}>
    <Tarjeta>
      <Etiqueta>Series por semana</Etiqueta>
      <Text font={serif(34)} foregroundStyle={C.tinta}>{String(s[s.length - 1].series)}</Text>
      <Nota>esta semana</Nota>
      <Chart frame={{ height: 170 }} chartLegend="hidden"
        chartXAxis={{ gridLine: false, tick: false, valueLabel: true }}
        chartYAxis={{ values: { type: "automatic", desiredCount: 4 }, tick: false, valueLabel: true, gridLine: { stroke: { lineWidth: 0.5 } } }}>
        <BarChart marks={s.map((w) => {
          const f = fechaDe(w.lunes)
          return { label: `${f.getDate()}/${f.getMonth() + 1}`, value: w.series, foregroundStyle: C.barra, cornerRadius: 4 }
        })} />
      </Chart>
    </Tarjeta>
    {[...app.sesiones].reverse().slice(0, 30).map((q) => {
      const kilos = volumen(q)
      return <Tarjeta key={q.id} margen={16} radio={22} espacio={8}>
        <HStack>
          <Text font={serif(18)} foregroundStyle={C.tinta}>{q.nombre}</Text>
          <Spacer />
          <Text font={13} foregroundStyle={C.gris}>{corta(q.fecha)}</Text>
          <Button buttonStyle="plain" action={async () => {
            if (await Dialog.confirm({ title: "¿Borrar entrenamiento?", message: `${q.nombre}, ${corta(q.fecha)}`, confirmLabel: "Borrar", cancelLabel: "Cancelar" })) app.borrarSesion(q.id)
          }}>
            <Image systemName="trash" font={13} foregroundStyle={C.gris} frame={{ width: 32, height: 28 }} contentShape="rect" />
          </Button>
        </HStack>
        <Nota tam={13}>{[
          `${seriesHechas(q)} series`,
          kilos > 0 ? `${num(kilos, 0)} kg movidos` : "",
          q.fin ? `${Math.max(1, Math.round((q.fin - q.inicio) / 60000))} min` : "",
        ].filter(Boolean).join(" · ")}</Nota>
      </Tarjeta>
    })}
  </VStack>
}
