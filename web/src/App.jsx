import {useEffect,useRef,useState} from 'react';
import {api,ADDR,EXP,CHAIN,RPC,short} from './lib';
import {Ctx,Spin} from './ui';
import * as P from './pages';
const NAV=[['','Home'],['registry','Registry'],['create','Create'],['account','Account'],['docs','Docs'],['demo','Demo']];
const PAGES={'':P.Home,registry:P.Registry,create:P.Create,vow:P.Vow,account:P.Account,docs:P.Docs,demo:P.Demo};
export default function App(){
 const [hash,setHash]=useState(location.hash),[wallets,setWallets]=useState([]),[w,setW]=useState(null),[account,setAccount]=useState(''),[chain,setChain]=useState(''),[modal,setModal]=useState(null),[toasts,setToasts]=useState([]),[nonce,setNonce]=useState(0);
 const dlg=useRef(),auto=useRef(false);
 const toast=m=>{const id=Math.random();setToasts(t=>[...t,{id,m}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),8000)};
 const readChain=async p=>{const c=(await p.request({method:'eth_chainId'})).toLowerCase();setChain(c);return c};
 async function switchNet(p){const sw=()=>p.request({method:'wallet_switchEthereumChain',params:[{chainId:CHAIN}]});
  try{await sw()}catch(e){if(e.code===4001){toast('Network switch was cancelled');return}
   try{await p.request({method:'wallet_addEthereumChain',params:[{chainId:CHAIN,chainName:'GenLayer Studionet',rpcUrls:[RPC],nativeCurrency:{name:'GEN',symbol:'GEN',decimals:18},blockExplorerUrls:[EXP]}]});await sw()}catch(x){toast(x.message);return}}
  return readChain(p)}
 async function connect(d,quiet){try{const p=d.provider,a=await p.request({method:quiet?'eth_accounts':'eth_requestAccounts'});if(!a.length)return;
  setW(d);setAccount(a[0]);setModal(null);localStorage.vowWallet=d.info.rdns;if(await readChain(p)!==CHAIN&&!quiet)await switchNet(p)}catch(e){toast(e.message)}}
 async function disconnect(){const p=w?.provider;localStorage.removeItem('vowWallet');setW(null);setAccount('');
  try{await p?.request({method:'wallet_revokePermissions',params:[{eth_accounts:{}}]})}catch{}toast('Wallet disconnected')}
 useEffect(()=>{const route=()=>{setHash(location.hash);scrollTo(0,0)};
  const found=e=>{const d=e.detail;setWallets(l=>[...l.filter(x=>x.info.rdns!==d.info.rdns),d]);if(!auto.current&&localStorage.vowWallet===d.info.rdns){auto.current=true;connect(d,true)}};
  addEventListener('hashchange',route);addEventListener('eip6963:announceProvider',found);dispatchEvent(new Event('eip6963:requestProvider'));
  return()=>{removeEventListener('hashchange',route);removeEventListener('eip6963:announceProvider',found)}},[]);
 useEffect(()=>{const p=w?.provider;if(!p?.on)return;const a=x=>x.length?setAccount(x[0]):disconnect(),c=x=>setChain(x.toLowerCase());
  p.on('accountsChanged',a);p.on('chainChanged',c);return()=>{p.removeListener?.('accountsChanged',a);p.removeListener?.('chainChanged',c)}},[w]);
 useEffect(()=>{const d=dlg.current;if(modal&&!d.open)d.showModal();if(!modal&&d.open)d.close()},[modal]);
 const pick=()=>setModal({pick:true});
 async function send(f,args=[],value=0n){if(!account){pick();return}
  try{if(await readChain(w.provider)!==CHAIN&&await switchNet(w.provider)!==CHAIN)return;
   setModal({f});await api.write(f,args,value,h=>setModal(m=>m&&{...m,h}),account,w.provider);setModal(null);toast('Transaction confirmed: '+f+'. Check the result on the page.');setNonce(n=>n+1);return true}
  catch(e){setModal(null);toast(e.shortMessage||e.message)}}
 const [,name='',id='']=hash.split('/'),key=PAGES[name]?name:'',Page=PAGES[key];
 return <Ctx.Provider value={{account,send,toast,pick,nonce,refresh:()=>setNonce(n=>n+1)}}>
  <header><a className="brand" href="#/"><img src="vow.svg" alt=""/>Vow</a><nav>{NAV.map(([p,l])=><a key={p} href={'#/'+p} className={p===key?'on':''}>{l}</a>)}</nav>
   <button id="wallet" className="btn" onClick={account?disconnect:pick}>{account?'Disconnect '+short(account):'Connect wallet'}</button></header>
  {account&&chain!==CHAIN&&<div id="netbar">Your wallet is on another network. Writing needs GenLayer Studionet (chain 61999). <button id="switch" className="btn" onClick={()=>switchNet(w.provider)}>Switch network</button></div>}
  <main key={key+id} className="page"><Page id={decodeURIComponent(id)}/></main>
  <footer><a href="https://genlayer.com" target="_blank" rel="noopener">Built on <img src="genlayer.svg" alt="GenLayer"/></a><a href={`${EXP}/address/${ADDR}`} target="_blank" rel="noopener">Contract on Explorer</a><a href="https://github.com/reza9133/vow" target="_blank" rel="noopener">GitHub</a><a href="https://x.com/amirhp771" target="_blank" rel="noopener">@amirhp771 on X</a></footer>
  <dialog ref={dlg} onClose={()=>setModal(null)}>{modal?.pick?<><h3>Choose a wallet</h3>{wallets.map(d=><p key={d.info.rdns}><button data-w className="btn alt" onClick={()=>connect(d)}><img src={d.info.icon} width="22" alt=""/> {d.info.name}</button></p>)}{!wallets.length&&<p>No wallet found. Install an EIP-6963 wallet such as MetaMask or Rabby, then reload.</p>}</>
   :modal&&<><Spin/><h3>{modal.h?'Validators are deliberating':'Confirm in your wallet'}</h3><p>{modal.h?<>This can take a few minutes. <a href={`${EXP}/tx/${modal.h}`} target="_blank" rel="noopener">Follow on Explorer</a></>:modal.f}</p></>}
   <button className="btn alt" onClick={()=>setModal(null)}>{modal?.f?'Hide':'Close'}</button></dialog>
  <div id="toast" role="status">{toasts.map(t=><div key={t.id}>{t.m}</div>)}</div>
 </Ctx.Provider>}
