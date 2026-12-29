type FontsourceLoader = () => Promise<unknown>

export const FONTSOURCE_LOADERS: Record<string, { regular: FontsourceLoader; bold?: FontsourceLoader; italic?: FontsourceLoader; boldItalic?: FontsourceLoader }> = {
  Inter: {
    regular: () => import("@fontsource/inter/400.css"),
    bold: () => import("@fontsource/inter/700.css"),
    italic: () => import("@fontsource/inter/400-italic.css"),
    boldItalic: () => import("@fontsource/inter/700-italic.css"),
  },
  Roboto: {
    regular: () => import("@fontsource/roboto/400.css"),
    bold: () => import("@fontsource/roboto/700.css"),
    italic: () => import("@fontsource/roboto/400-italic.css"),
    boldItalic: () => import("@fontsource/roboto/700-italic.css"),
  },
  "Open Sans": {
    regular: () => import("@fontsource/open-sans/400.css"),
    bold: () => import("@fontsource/open-sans/700.css"),
    italic: () => import("@fontsource/open-sans/400-italic.css"),
    boldItalic: () => import("@fontsource/open-sans/700-italic.css"),
  },
  Lato: {
    regular: () => import("@fontsource/lato/400.css"),
    bold: () => import("@fontsource/lato/700.css"),
    italic: () => import("@fontsource/lato/400-italic.css"),
    boldItalic: () => import("@fontsource/lato/700-italic.css"),
  },
  Montserrat: {
    regular: () => import("@fontsource/montserrat/400.css"),
    bold: () => import("@fontsource/montserrat/700.css"),
    italic: () => import("@fontsource/montserrat/400-italic.css"),
    boldItalic: () => import("@fontsource/montserrat/700-italic.css"),
  },
  Poppins: {
    regular: () => import("@fontsource/poppins/400.css"),
    bold: () => import("@fontsource/poppins/700.css"),
    italic: () => import("@fontsource/poppins/400-italic.css"),
    boldItalic: () => import("@fontsource/poppins/700-italic.css"),
  },
  Nunito: {
    regular: () => import("@fontsource/nunito/400.css"),
    bold: () => import("@fontsource/nunito/700.css"),
    italic: () => import("@fontsource/nunito/400-italic.css"),
    boldItalic: () => import("@fontsource/nunito/700-italic.css"),
  },
  "Source Sans 3": {
    regular: () => import("@fontsource/source-sans-3/400.css"),
    bold: () => import("@fontsource/source-sans-3/700.css"),
    italic: () => import("@fontsource/source-sans-3/400-italic.css"),
    boldItalic: () => import("@fontsource/source-sans-3/700-italic.css"),
  },
  Raleway: {
    regular: () => import("@fontsource/raleway/400.css"),
    bold: () => import("@fontsource/raleway/700.css"),
    italic: () => import("@fontsource/raleway/400-italic.css"),
    boldItalic: () => import("@fontsource/raleway/700-italic.css"),
  },
  "Work Sans": {
    regular: () => import("@fontsource/work-sans/400.css"),
    bold: () => import("@fontsource/work-sans/700.css"),
    italic: () => import("@fontsource/work-sans/400-italic.css"),
    boldItalic: () => import("@fontsource/work-sans/700-italic.css"),
  },
  "DM Sans": {
    regular: () => import("@fontsource/dm-sans/400.css"),
    bold: () => import("@fontsource/dm-sans/700.css"),
    italic: () => import("@fontsource/dm-sans/400-italic.css"),
    boldItalic: () => import("@fontsource/dm-sans/700-italic.css"),
  },
  Manrope: {
    regular: () => import("@fontsource/manrope/400.css"),
    bold: () => import("@fontsource/manrope/700.css"),
  },
  "Nunito Sans": {
    regular: () => import("@fontsource/nunito-sans/400.css"),
    bold: () => import("@fontsource/nunito-sans/700.css"),
    italic: () => import("@fontsource/nunito-sans/400-italic.css"),
    boldItalic: () => import("@fontsource/nunito-sans/700-italic.css"),
  },
  Rubik: {
    regular: () => import("@fontsource/rubik/400.css"),
    bold: () => import("@fontsource/rubik/700.css"),
    italic: () => import("@fontsource/rubik/400-italic.css"),
    boldItalic: () => import("@fontsource/rubik/700-italic.css"),
  },
  Merriweather: {
    regular: () => import("@fontsource/merriweather/400.css"),
    bold: () => import("@fontsource/merriweather/700.css"),
    italic: () => import("@fontsource/merriweather/400-italic.css"),
    boldItalic: () => import("@fontsource/merriweather/700-italic.css"),
  },
  "Playfair Display": {
    regular: () => import("@fontsource/playfair-display/400.css"),
    bold: () => import("@fontsource/playfair-display/700.css"),
    italic: () => import("@fontsource/playfair-display/400-italic.css"),
    boldItalic: () => import("@fontsource/playfair-display/700-italic.css"),
  },
  "Libre Baskerville": {
    regular: () => import("@fontsource/libre-baskerville/400.css"),
    bold: () => import("@fontsource/libre-baskerville/700.css"),
    italic: () => import("@fontsource/libre-baskerville/400-italic.css"),
    boldItalic: () => import("@fontsource/libre-baskerville/700-italic.css"),
  },
  Lora: {
    regular: () => import("@fontsource/lora/400.css"),
    bold: () => import("@fontsource/lora/700.css"),
    italic: () => import("@fontsource/lora/400-italic.css"),
    boldItalic: () => import("@fontsource/lora/700-italic.css"),
  },
  "Source Serif 4": {
    regular: () => import("@fontsource/source-serif-4/400.css"),
    bold: () => import("@fontsource/source-serif-4/700.css"),
    italic: () => import("@fontsource/source-serif-4/400-italic.css"),
    boldItalic: () => import("@fontsource/source-serif-4/700-italic.css"),
  },
  "EB Garamond": {
    regular: () => import("@fontsource/eb-garamond/400.css"),
    bold: () => import("@fontsource/eb-garamond/700.css"),
    italic: () => import("@fontsource/eb-garamond/400-italic.css"),
    boldItalic: () => import("@fontsource/eb-garamond/700-italic.css"),
  },
  Oswald: {
    regular: () => import("@fontsource/oswald/400.css"),
    bold: () => import("@fontsource/oswald/700.css"),
  },
  "Bebas Neue": {
    regular: () => import("@fontsource/bebas-neue/400.css"),
  },
  Anton: {
    regular: () => import("@fontsource/anton/400.css"),
  },
  "Archivo Black": {
    regular: () => import("@fontsource/archivo-black/400.css"),
  },
  Righteous: {
    regular: () => import("@fontsource/righteous/400.css"),
  },
  "Abril Fatface": {
    regular: () => import("@fontsource/abril-fatface/400.css"),
  },
  Caveat: {
    regular: () => import("@fontsource/caveat/400.css"),
    bold: () => import("@fontsource/caveat/700.css"),
  },
  Pacifico: {
    regular: () => import("@fontsource/pacifico/400.css"),
  },
  "Dancing Script": {
    regular: () => import("@fontsource/dancing-script/400.css"),
    bold: () => import("@fontsource/dancing-script/700.css"),
  },
  "Great Vibes": {
    regular: () => import("@fontsource/great-vibes/400.css"),
  },
  "Roboto Mono": {
    regular: () => import("@fontsource/roboto-mono/400.css"),
    bold: () => import("@fontsource/roboto-mono/700.css"),
    italic: () => import("@fontsource/roboto-mono/400-italic.css"),
    boldItalic: () => import("@fontsource/roboto-mono/700-italic.css"),
  },
  "JetBrains Mono": {
    regular: () => import("@fontsource/jetbrains-mono/400.css"),
    bold: () => import("@fontsource/jetbrains-mono/700.css"),
    italic: () => import("@fontsource/jetbrains-mono/400-italic.css"),
    boldItalic: () => import("@fontsource/jetbrains-mono/700-italic.css"),
  },
  "Source Code Pro": {
    regular: () => import("@fontsource/source-code-pro/400.css"),
    bold: () => import("@fontsource/source-code-pro/700.css"),
    italic: () => import("@fontsource/source-code-pro/400-italic.css"),
    boldItalic: () => import("@fontsource/source-code-pro/700-italic.css"),
  },
  "IBM Plex Mono": {
    regular: () => import("@fontsource/ibm-plex-mono/400.css"),
    bold: () => import("@fontsource/ibm-plex-mono/700.css"),
    italic: () => import("@fontsource/ibm-plex-mono/400-italic.css"),
    boldItalic: () => import("@fontsource/ibm-plex-mono/700-italic.css"),
  },
  "Noto Sans Gujarati": {
    regular: () => import("@fontsource/noto-sans-gujarati/400.css"),
    bold: () => import("@fontsource/noto-sans-gujarati/700.css"),
  },
  "Noto Serif Gujarati": {
    regular: () => import("@fontsource/noto-serif-gujarati/400.css"),
    bold: () => import("@fontsource/noto-serif-gujarati/700.css"),
  },
  "Noto Sans Devanagari": {
    regular: () => import("@fontsource/noto-sans-devanagari/400.css"),
    bold: () => import("@fontsource/noto-sans-devanagari/700.css"),
  },
  "Noto Serif Devanagari": {
    regular: () => import("@fontsource/noto-serif-devanagari/400.css"),
    bold: () => import("@fontsource/noto-serif-devanagari/700.css"),
  },
  Hind: {
    regular: () => import("@fontsource/hind/400.css"),
    bold: () => import("@fontsource/hind/700.css"),
  },
  Mukta: {
    regular: () => import("@fontsource/mukta/400.css"),
    bold: () => import("@fontsource/mukta/700.css"),
  },
}
