export const THEME_STORAGE_KEY = 'theme'

// Runs inline in <head> before first paint: saved choice wins, else the OS setting.
// Without it, dark-mode visitors would see a flash of the light theme.
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`
