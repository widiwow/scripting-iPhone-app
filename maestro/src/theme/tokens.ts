const light = {
  background: '#F7F8FA', surface: '#FFFFFF', surfaceAlt: '#EFF3F1', primary: '#183B36', onPrimary: '#FFFFFF',
  secondary: '#2F7566', accent: '#E9A23B', accentSoft: '#FCF1DF', onAccentSoft: '#7A4B06', text: '#17211F', textMuted: '#62706C', placeholder: '#7B8582',
  border: '#E8ECEA', success: '#1E7F4F', successSoft: '#E2F4EA', warning: '#8F5A00', warningSoft: '#FCF1DF',
  danger: '#B3261E', dangerSoft: '#FBE9E7', info: '#24598A', infoSoft: '#E5EFF8', overlay: 'rgba(15,25,22,0.45)', shadow: '#17211F',
};
export type Colors = typeof light;
const dark: Colors = {
  background: '#0E1513', surface: '#17201D', surfaceAlt: '#212C28', primary: '#8FD0BF', onPrimary: '#0B211C',
  secondary: '#6DB8A5', accent: '#EFB155', accentSoft: '#3A2C14', onAccentSoft: '#F5CF92', text: '#EDF2F0', textMuted: '#A3B0AC', placeholder: '#8A9793',
  border: '#2A3632', success: '#6FCF97', successSoft: '#173526', warning: '#F0BE6A', warningSoft: '#3A2C14',
  danger: '#F2938B', dangerSoft: '#42201D', info: '#8EC1EC', infoSoft: '#1A2F41', overlay: 'rgba(0,0,0,0.6)', shadow: '#000000',
};
export const palettes = { light, dark };
// #7B8582 sobre blanco no alcanza contraste AA para texto pequeño: se reserva para placeholders
// y el texto secundario usa un tono algo más oscuro.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const font = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' } as const;
export const MAX_WIDTH = 760;
