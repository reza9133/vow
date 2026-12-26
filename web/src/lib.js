import {createClient} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';
export const ADDR='0x3B1929Ab099C00Ca71BA0b2c92F773a5b0A2365E', EXP='https://explorer-studio.genlayer.com', CHAIN='0xf22f', RPC='https://studio.genlayer.com/api';
export const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
export const short=a=>a.slice(0,6)+'…'+a.slice(-4), now=()=>Date.now()/1000, date=t=>Number(t)?new Date(Number(t)*1000).toLocaleString():'Not yet';
export const gen=w=>{const s=BigInt(w).toString().padStart(19,'0'),f=s.slice(-18).replace(/0+$/,'');return s.slice(0,-18)+(f?'.'+f:'')+' GEN'};
export const wei=v=>{const m=/^(\d*)(?:\.(\d{0,18}))?$/.exec(v.trim());if(!m||!(m[1]||m[2]))throw Error('Enter an amount such as 0.01');return BigInt(m[1]||0)*10n**18n+BigInt((m[2]||'').padEnd(18,'0'))};
export const plain=v=>v instanceof Map?Object.fromEntries([...v].map(([k,x])=>[k,plain(x)])):Array.isArray(v)?v.map(plain):v;
const reader=createClient({chain:studionet});
export const api={
 read:async(f,args=[])=>plain(await reader.readContract({address:ADDR,functionName:f,args})),
 async write(f,args,value,step,account,provider){const c=createClient({chain:studionet,account,provider});
  const hash=await c.writeContract({address:ADDR,functionName:f,args,value});step(hash);
  const r=await c.waitForTransactionReceipt({hash,status:'ACCEPTED',interval:5000,retries:120,fullTransaction:true});
  const l=r.consensus_data?.leader_receipt?.[0];
  if(l?.execution_result==='ERROR'||r.txExecutionResultName==='FINISHED_WITH_ERROR'){const m=JSON.stringify(l??'').match(/\[EXPECTED\] ([^"\\]+)/);throw Error(m?m[1]:'The contract rejected this transaction. Open it in the explorer for details.')}
  if(/UNDETERMINED|CANCELED|TIMEOUT/.test(r.statusName||r.status_name||''))throw Error('Validators did not agree. Nothing changed; try again.')}};
