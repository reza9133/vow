// Offline check: a write must carry a fee deposit on a fee-enforcing chain. RPC and wallet are fakes.
const A='0x8334435387c50fe6b05d94be599553b0f7b971f3';let sent;
const answer=async(method,params)=>({sim_getFeeConfig:{enabled:true,policy:{genPerTimeUnit:'1000',storageUnitPrice:'1000',receiptGasPrice:'1000',timeUnitOverlayBps:'1000'}},eth_getBalance:'0x'+(10n**21n).toString(16),eth_chainId:'0xf22f',eth_getTransactionCount:'0x1',eth_gasPrice:'0x0',eth_estimateGas:'0x30d40'})[method];
globalThis.fetch=async(u,o)=>{const q=JSON.parse(o.body);const result=await answer(q.method,q.params);const body={jsonrpc:'2.0',id:q.id,...(result===undefined?{error:{code:-32601,message:'no '+q.method}}:{result})};return new Response(JSON.stringify(body),{headers:{'Content-Type':'application/json'}})};
const provider={request:async({method,params})=>{if(method==='eth_sendTransaction'){sent=params[0];throw Error('captured')}return answer(method,params)}};
const {api}=await import('./src/lib.js');
for(const [f,value] of [['deposit',5n*10n**16n],['withdraw',0n]]){sent=undefined;try{await api.write(f,[],value,()=>{},A,provider)}catch(e){if(!sent)console.log(f,'FAILED:',e.message)}
 if(sent)console.log(f,'sent; fee deposit (fake prices) =',BigInt(sent.value)-value,BigInt(sent.value)>value?'OK':'MISSING')}
