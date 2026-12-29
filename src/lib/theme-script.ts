/** Where a visitor's choice of theme is kept, on their device. */
export const THEME_KEY = "theme";

/**
 * Applies a stored choice before the first paint, so the page never flashes the other
 * theme. Without one, the stylesheet follows the system by itself.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;
