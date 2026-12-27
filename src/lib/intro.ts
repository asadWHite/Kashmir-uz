export const INTRO_HOLD_MS = 700;
export const INTRO_FADE_MS = 500;
export const INTRO_DURATION_MS = INTRO_HOLD_MS + INTRO_FADE_MS;

// Runs before first paint. Fail open on blocked storage or restricted devices.
export const introScript = `(function(){try{
 if(!/^\\/(uz|ru|en)?\\/?$/.test(location.pathname)||location.hash||sessionStorage.getItem("kd:intro:signature"))return;
 sessionStorage.setItem("kd:intro:signature","1");
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData||navigator.hardwareConcurrency<=2)return;
 document.documentElement.dataset.curtain="opening";
 }catch{}})()`;
