import {createContext,useContext,useEffect,useState} from 'react';
export const Ctx=createContext(), useApp=()=>useContext(Ctx);
export const Spin=()=><div className="spin"><img src="vow.svg" alt="Loading"/></div>;
export const Wait=({s})=>s.e?<div className="card broken">{s.e}</div>:<Spin/>;
export const Tag=({s})=><span className={'tag '+s}>{s}</span>;
export function useLoad(fn,key){const {nonce}=useApp(),[s,set]=useState({});
 useEffect(()=>{let on=true;fn().then(d=>on&&set({key,d}),e=>on&&set({key,e:e.shortMessage||e.message}));return()=>{on=false}},[key,nonce]);
 return s.key===key?s:{}}
export const useNow=()=>{const [,set]=useState(0);useEffect(()=>{const i=setInterval(()=>set(x=>x+1),1000);return()=>clearInterval(i)},[])};
