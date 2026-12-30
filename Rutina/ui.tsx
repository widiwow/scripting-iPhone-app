// Piezas visuales: papel crema, títulos con serifa y etiquetas de máquina de escribir
import {
  Button, Capsule, Chart, Circle, GeometryReader, HStack, Image, LineChart, Rectangle, RoundedRectangle, ScrollView, Spacer,
  Text, VirtualNode, VStack, ZStack,
} from "scripting"

export const C = {
  fondo: "#F9F6F2", tarjeta: "#FDFCFA", borde: "#E6E1D6", tinta: "#1E1B18", gris: "#7D776E",
  cafe: "#7A5E47", oro: "#8F652D", barra: "#BC9155", riel: "#F3EEE6", activo: "#EAE0D2",
  verde: "#5B7D52", rojo: "#A5483A",
} as const

export const serif = (size: number) => ({ name: "Georgia", size })

type Hijos = VirtualNode | null | undefined | (VirtualNode | null | undefined | (VirtualNode | null | undefined)[])[]

// En Scripting el texto hijo puede llegar como lista: se une antes de pasarlo a mayúsculas
export function Etiqueta({ children, tam = 11 }: { children: string | string[]; tam?: number }) {
  const texto = ([] as string[]).concat(children).join("").toUpperCase()
  return <Text font={{ name: "Menlo-Regular", size: tam }} kerning={tam * 0.2}
    foregroundStyle={C.oro} lineLimit={1} minScaleFactor={0.7}>{texto}</Text>
}

// Color crema hasta los bordes: también detrás de la hora y del borde inferior
export const Papel = () => <Rectangle fill={C.fondo} ignoresSafeArea allowsHitTesting={false} />

// Para el contenido de cada hoja: sin esto iOS usa su fondo, negro en modo oscuro
export function Hoja({ children }: { children?: Hijos }) {
  return <VStack spacing={0} frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
    background={<Papel />} presentationBackground={C.fondo} preferredColorScheme="light" tint={C.oro}>
    {children as any}
  </VStack>
}

export function Nota({ children, tam = 14, color = C.gris }: { children: string; tam?: number; color?: any }) {
  return <Text font={tam} foregroundStyle={color} multilineTextAlignment="leading"
    fixedSize={{ horizontal: false, vertical: true }}>{children}</Text>
}

export function Tarjeta({ children, margen = 20, radio = 26, espacio = 10 }:
  { children?: Hijos; margen?: number; radio?: number; espacio?: number }) {
  return <VStack alignment="leading" spacing={espacio} padding={margen}
    frame={{ maxWidth: "infinity", alignment: "leading" }}
    background={<RoundedRectangle cornerRadius={radio} fill={C.tarjeta} />}
    overlay={<RoundedRectangle cornerRadius={radio} allowsHitTesting={false}
      stroke={{ shapeStyle: C.borde, strokeStyle: { lineWidth: 1 } }} />}>
    {children as any}
  </VStack>
}

export function Encabezado({ etiqueta, titulo, texto, icono, accion }:
  { etiqueta: string; titulo: string; texto?: string; icono?: string; accion?: () => void }) {
  return <HStack alignment="top">
    <VStack alignment="leading" spacing={6}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <Text font={serif(26)} foregroundStyle={C.tinta} minScaleFactor={0.7} lineLimit={2}>{titulo}</Text>
      {texto ? <Nota tam={15}>{texto}</Nota> : null}
    </VStack>
    <Spacer />
    {icono && accion ? <BotonRedondo icono={icono} accion={accion} /> : null}
  </HStack>
}

export function BotonRedondo({ icono, accion, tam = 44 }: { icono: string; accion: () => void; tam?: number }) {
  return <Button buttonStyle="plain" action={accion}>
    <ZStack frame={{ width: tam, height: tam }} contentShape="circle">
      <Circle fill={C.tarjeta} />
      <Circle stroke={{ shapeStyle: C.borde, strokeStyle: { lineWidth: 1 } }} />
      <Image systemName={icono} font={tam * 0.38} foregroundStyle={C.tinta} />
    </ZStack>
  </Button>
}

export function Boton({ texto, icono, accion, principal, apagado }:
  { texto: string; icono?: string; accion: () => void; principal?: boolean; apagado?: boolean }) {
  return <Button buttonStyle="plain" action={accion} disabled={apagado} opacity={apagado ? 0.45 : 1}>
    <HStack spacing={9} padding={{ horizontal: 14 }} contentShape="capsule"
      frame={{ maxWidth: "infinity", minHeight: 48 }}
      background={<Capsule fill={principal ? C.cafe : C.tarjeta} />}
      overlay={<Capsule allowsHitTesting={false}
        stroke={{ shapeStyle: principal ? C.cafe : C.borde, strokeStyle: { lineWidth: 1 } }} />}>
      {icono ? <Image systemName={icono} font={14} foregroundStyle={principal ? "#FFFFFF" : C.oro} /> : null}
      <Text font={15} fontWeight="medium" lineLimit={1} minScaleFactor={0.75}
        foregroundStyle={principal ? "#FFFFFF" : C.tinta}>{texto}</Text>
    </HStack>
  </Button>
}

export function Segmentos<T extends string>({ opciones, valor, cambiar }:
  { opciones: { id: T; texto: string }[]; valor: T; cambiar: (v: T) => void }) {
  return <HStack spacing={0} padding={4} background={<Capsule fill={C.riel} />}>
    {opciones.map((o) => <Button key={o.id} buttonStyle="plain" action={() => cambiar(o.id)}>
      <Text font={14} fontWeight="medium" foregroundStyle={o.id === valor ? C.tinta : C.gris}
        lineLimit={1} minScaleFactor={0.7}
        frame={{ maxWidth: "infinity", minHeight: 36 }} contentShape="capsule"
        background={<Capsule fill={o.id === valor ? C.tarjeta : "clear"} />}>{o.texto}</Text>
    </Button>)}
  </HStack>
}

// Opción marcable: el estado se ve por el icono además del color
export function Opcion({ texto, detalle, icono, activa, accion, multiple }:
  { texto: string; detalle?: string; icono?: string; activa: boolean; accion: () => void; multiple?: boolean }) {
  return <Button buttonStyle="plain" action={accion}>
    <HStack spacing={12} padding={{ horizontal: 16, vertical: 12 }} contentShape="rect"
      frame={{ maxWidth: "infinity", minHeight: 52 }}
      background={<RoundedRectangle cornerRadius={20} fill={activa ? C.activo : C.tarjeta} />}
      overlay={<RoundedRectangle cornerRadius={20} allowsHitTesting={false}
        stroke={{ shapeStyle: activa ? C.barra : C.borde, strokeStyle: { lineWidth: 1 } }} />}>
      {icono ? <Image systemName={icono} font={18} foregroundStyle={C.oro} frame={{ width: 28 }} /> : null}
      <VStack alignment="leading" spacing={2}>
        <Text font={15} fontWeight="medium" foregroundStyle={C.tinta}>{texto}</Text>
        {detalle ? <Nota tam={13}>{detalle}</Nota> : null}
      </VStack>
      <Spacer />
      <Image font={18} foregroundStyle={activa ? C.oro : C.borde}
        systemName={activa ? (multiple ? "checkmark.square.fill" : "checkmark.circle.fill") : (multiple ? "square" : "circle")} />
    </HStack>
  </Button>
}

export function Pildora({ texto, activa, accion }: { texto: string; activa: boolean; accion: () => void }) {
  return <Button buttonStyle="plain" action={accion}>
    <Text font={14} fontWeight="medium" foregroundStyle={activa ? "#FFFFFF" : C.tinta} lineLimit={1} minScaleFactor={0.7}
      frame={{ maxWidth: "infinity", minHeight: 40 }} contentShape="capsule"
      background={<Capsule fill={activa ? C.cafe : C.tarjeta} />}
      overlay={<Capsule allowsHitTesting={false}
        stroke={{ shapeStyle: activa ? C.cafe : C.borde, strokeStyle: { lineWidth: 1 } }} />}>{texto}</Text>
  </Button>
}

export function Avance({ valor, alto = 9 }: { valor: number; alto?: number }) {
  const v = Math.max(0, Math.min(1, valor))
  return <GeometryReader frame={{ height: alto }}>
    {(g) => <ZStack alignment="leading">
      <Capsule fill={C.riel} frame={{ width: g.size.width, height: alto }} />
      {v > 0 ? <Capsule fill={C.barra} frame={{ width: Math.max(alto, g.size.width * v), height: alto }} /> : null}
    </ZStack>}
  </GeometryReader>
}

export function Dato({ etiqueta, valor, detalle, color = C.tinta }:
  { etiqueta: string; valor: string; detalle: string; color?: any }) {
  return <Tarjeta margen={16} radio={24} espacio={6}>
    <Etiqueta tam={10}>{etiqueta}</Etiqueta>
    <Text font={serif(20)} foregroundStyle={color} lineLimit={1} minScaleFactor={0.6}>{valor}</Text>
    <Text font={13} foregroundStyle={C.gris} lineLimit={1} minScaleFactor={0.7}>{detalle}</Text>
  </Tarjeta>
}

export function Linea() {
  return <RoundedRectangle cornerRadius={0} fill={C.borde} frame={{ height: 1, maxWidth: "infinity" }} />
}

export type Punto = { fecha: Date; valor: number }

// Línea de una sola serie. El último punto lleva su valor escrito.
export function GraficoLinea({ puntos, texto, alto, compacto }:
  { puntos: Punto[]; texto: (v: number) => string; alto?: number; compacto?: boolean }) {
  const v = puntos.map((p) => p.valor)
  const holgura = Math.max((Math.max(...v) - Math.min(...v)) * 0.25, 1)
  // La etiqueta va del lado contrario a la línea para no taparla
  const baja = v.length > 1 && v[v.length - 1] < v[v.length - 2]
  return <Chart chartLegend="hidden"
    frame={alto ? { height: alto } : { maxWidth: "infinity", maxHeight: "infinity" }}
    chartYScale={{ domain: { from: Math.max(0, Math.min(...v) - holgura), to: Math.max(...v) + holgura }, type: "linear" }}
    chartXAxis={{ values: { type: "automatic", desiredCount: compacto ? 3 : 4 }, gridLine: false, tick: false, valueLabel: true }}
    chartYAxis={{
      values: { type: "automatic", desiredCount: compacto ? 3 : 4 }, tick: false, valueLabel: true,
      gridLine: { stroke: { lineWidth: 0.5 } },
    }}>
    <LineChart marks={puntos.map((p, i) => {
      const ultimo = i === puntos.length - 1
      return {
        label: p.fecha, value: p.valor, foregroundStyle: C.oro, interpolationMethod: "monotone" as const,
        lineStyle: { lineWidth: 2, lineCap: "round" as const, lineJoin: "round" as const },
        symbol: "circle" as const, symbolSize: puntos.length > 20 && !ultimo ? 8 : 40,
        ...(ultimo ? {
          annotation: {
            position: baja ? "bottom" as const : "top" as const, spacing: 4, overflowResolution: { x: "fit" as const, y: "fit" as const },
            content: <Text font={11} fontWeight="semibold" foregroundStyle={C.tinta}>{texto(p.valor)}</Text>,
          },
        } : {}),
      }
    })} />
  </Chart>
}

// El margen de arriba y el pie quedan fuera del ScrollView: así el contenido se corta
// en esos límites y no pasa por detrás de la hora ni de los botones.
export function Pagina({ children, pie }: { children: Hijos; pie?: VirtualNode }) {
  return <VStack spacing={0} padding={{ top: 1 }} frame={{ maxWidth: "infinity", maxHeight: "infinity" }}>
    <ScrollView scrollIndicator="hidden" scrollDismissesKeyboard="interactively"
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}>
      <VStack alignment="leading" spacing={14} padding={{ horizontal: 20, top: 17, bottom: 28 }}>
        {children as any}
      </VStack>
    </ScrollView>
    {pie ?? null}
  </VStack>
}
