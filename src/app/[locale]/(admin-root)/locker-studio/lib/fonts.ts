export const STUDIO_FONTS = [
  "Arial",
  "Inter",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Nunito",
  "Source Sans 3",
  "Raleway",
  "Work Sans",
  "Oswald",
  "Merriweather",
  "Playfair Display",
  "Libre Baskerville",
  "Roboto Mono",
] as const

const googleFamilies = STUDIO_FONTS.filter((font) => font !== "Arial")

export const GOOGLE_FONTS_STYLESHEET = `https://fonts.googleapis.com/css2?${googleFamilies
  .map((font) => `family=${font.replace(/ /g, "+")}:ital,wght@0,400;0,700;1,400;1,700`)
  .join("&")}&display=swap`
