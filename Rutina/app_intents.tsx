// Botón de la tarjeta en la pantalla bloqueada: marca la serie sin abrir la app
import { AppIntentManager, AppIntentProtocol } from "scripting"
import type { SerieId } from "./live_activity"

export const SerieListaIntent = AppIntentManager.register({
  name: "SerieListaIntent",
  protocol: AppIntentProtocol.LiveActivityIntent,
  perform: async (serie: SerieId) => {
    // Se carga aquí y no arriba: la tarjeta importa este archivo y sería un círculo
    const { marcarDesdeTarjeta } = await import("./entreno")
    await marcarDesdeTarjeta(serie)
  },
})
