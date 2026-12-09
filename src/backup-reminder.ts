// Lembrete de backup: guarda no aparelho a data do último backup exportado e,
// passado o prazo, o Início sugere exportar de novo. "Lembrar depois" adia 7 dias.
const LAST='controlai:ultimoBackup',SNOOZE='controlai:lembreteBackupAte';
export const BACKUP_EVERY_DAYS=30;
const store=()=>{try{return globalThis.localStorage;}catch{return undefined;}};
const daysBetween=(from:string,to:string)=>Math.round((Date.parse(to)-Date.parse(from))/864e5);
export interface BackupState{last?:string;snoozeUntil?:string}
export const readBackupState=():BackupState=>({last:store()?.getItem(LAST)??undefined,snoozeUntil:store()?.getItem(SNOOZE)??undefined});
// Dias desde o último backup (null = nunca exportou) ou undefined quando ainda não precisa lembrar.
export function backupReminder(state:BackupState,today:string,every=BACKUP_EVERY_DAYS):{days:number|null}|undefined{
 if(state.snoozeUntil&&state.snoozeUntil>today)return;
 if(!state.last)return {days:null};
 const days=daysBetween(state.last,today);return days>=every?{days}:undefined;
}
export const markBackup=(today:string)=>{store()?.setItem(LAST,today);store()?.removeItem(SNOOZE);};
export const snoozeBackup=(today:string,days=7)=>store()?.setItem(SNOOZE,new Date(Date.parse(today)+days*864e5).toISOString().slice(0,10));
