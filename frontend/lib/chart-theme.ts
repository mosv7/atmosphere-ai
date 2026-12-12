const darkPalette = ["#89bcff", "#c6a4ff", "#67dec8", "#ff99bd", "#ffbd87"];
const lightPalette = ["#075dcb", "#7043b9", "#007b65", "#b32c6e", "#b2531e"];
export function chartPalette(theme: "dark" | "light") {
  return theme === "dark" ? darkPalette : lightPalette;
}
export function chartColor(color: string | undefined, theme: "dark" | "light") {
  if (!color || theme === "dark") return color;
  const index = darkPalette.indexOf(color.toLowerCase());
  return index >= 0
    ? lightPalette[index]
    : color === "#9dadbf"
      ? "#526676"
      : color;
}
