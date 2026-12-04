// Fora dos campos de texto, o botão direito (PC) e o toque longo (celular) não abrem o
// menu do navegador. Nos campos continua valendo, para colar e corrigir texto.
const EDITABLE='input,textarea,select,[contenteditable]:not([contenteditable="false"])';
export function allowsNativeMenu(target:unknown){return typeof (target as {closest?:unknown})?.closest==='function'&&!!(target as Element).closest(EDITABLE);}
export function blockContextMenu(doc:Pick<Document,'addEventListener'>){doc.addEventListener('contextmenu',event=>{if(!allowsNativeMenu(event.target))event.preventDefault();});}
