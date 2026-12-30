import { HStack, Image, Text, VStack } from "scripting"
import { App, lugar } from "./app"
import { corta, marcas, textoSerie } from "./datos"
import { EQUIPOS, ESTACIONES, ejercicio } from "./ejercicios"
import { alternativas, textoPlan } from "./motor"
import type { Prescripcion } from "./tipos"
import { Boton, C, Encabezado, Etiqueta, Nota, Opcion, Pagina, Tarjeta } from "./ui"

// Videos del ejercicio; si es en la multifuncional, con el modelo exacto
const video = (nombre: string, modelo: string | null) =>
  "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${nombre} técnica ${modelo ?? ""}`.trim())

export function HojaEjercicio({ app, plan, diaId, programa, cerrar }:
  { cerrar: () => void; app: App; plan: Prescripcion; diaId?: string; programa: string }) {
  const x = ejercicio(plan.ejercicioId)
  // Con barra la técnica es la misma en cualquier banca: el modelo solo ensucia la búsqueda
  const modelo = x.equipo.includes("multifuncional") && x.estacion !== "banca_barra" ? app.perfil?.maquina?.modelo || null : null
  const historial = marcas(x.id, app.sesiones).slice(-4).reverse()
  const otros = diaId ? alternativas(x.id, programa, app.perfil!, app.kg).slice(0, 5) : []
  const donde = [
    x.estacion ? ESTACIONES[x.estacion].nombre : null,
    ...x.equipo.map((q) => (q === "multifuncional" ? lugar(x.id, app.perfil) : EQUIPOS[q].nombre)),
  ].filter(Boolean).join(" · ") || "Sin equipo"

  return <Pagina>
    <Encabezado etiqueta={donde} titulo={x.nombre} texto={textoPlan(plan)} icono="xmark" accion={cerrar} />
    <Tarjeta>
      <Etiqueta>Cómo se hace</Etiqueta>
      <Nota tam={15} color={C.tinta}>{x.como}</Nota>
      {x.estacion === "banca_barra" ? <Nota tam={13}>Anota solo el peso de los discos, sin contar la barra.</Nota> : null}
      {x.porMano ? <Nota tam={13}>Anota el peso de una sola mancuerna.</Nota> : null}
      {x.porLado ? <Nota tam={13}>Las repeticiones son por cada lado.</Nota> : null}
    </Tarjeta>
    <Boton texto={modelo ? "Ver videos con tu máquina" : "Ver videos"}
      icono="play.rectangle" accion={() => Safari.present(video(x.nombre, modelo), false)} />
    {historial.length > 0 ? <Tarjeta>
      <Etiqueta>Últimas marcas</Etiqueta>
      {historial.map((m) => <HStack key={m.fecha}>
        <Text font={14} foregroundStyle={C.gris} frame={{ maxWidth: "infinity", alignment: "leading" }}>{corta(m.fecha)}</Text>
        <Text font={14} fontWeight="medium" foregroundStyle={C.tinta}>{textoSerie(x.id, m.serie)}</Text>
      </HStack>)}
    </Tarjeta> : null}
    {otros.length > 0 ? <VStack alignment="leading" spacing={10}>
      <HStack spacing={8} padding={{ top: 8 }}>
        <Image systemName="arrow.triangle.2.circlepath" font={12} foregroundStyle={C.oro} />
        <Etiqueta>Cambiar por</Etiqueta>
      </HStack>
      {otros.map((o) => <Opcion key={o.id} texto={o.nombre} activa={false}
        detalle={o.equipo.map((q) => EQUIPOS[q].nombre).join(" · ") || "Sin equipo"}
        accion={() => { app.cambiarEjercicio(diaId!, x.id, o.id); cerrar() }} />)}
    </VStack> : null}
  </Pagina>
}
