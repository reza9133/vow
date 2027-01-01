import {useEffect,useRef,useState} from 'react';
import {api,rpc,gen,wei,date,now,ADDR} from './lib';
import {useApp,useLoad,useNow,Wait,Tag} from './ui';
import Scene from './Scene';
import docs from './docs.html?raw';
const bonded=v=>v.promises.reduce((a,p)=>a+BigInt(p.bond_wei),0n);
const left=t=>{const s=Math.max(0,Math.round(Number(t)-now()));return `${Math.floor(s/86400)}d ${Math.floor(s/3600)%24}h ${Math.floor(s/60)%60}m ${s%60}s`};
const Field=({label,...p})=><label>{label}<input required {...p}/></label>;
const SAMPLE=['standing','standing','accused','standing','broken'].map((status,i)=>({status,number:i+1}));
export function Home(){const s=useLoad(()=>Promise.all([api.read('get_info'),api.read('get_accounting')]),'stats'),[i,a]=s.d||[];
 return <><section className="hero"><div><p className="eyebrow">An Intelligent Contract on GenLayer</p><h1>Put a bond behind the words on your page</h1><p className="lead">List the promises your license, refund or data policy makes and lock GEN behind each. If one quietly disappears or gets weaker, anyone can challenge it and validators read the page.</p><a className="btn" href="#/create">Create a vow</a> <a className="btn alt" href="#/demo">Watch the demo</a></div><Scene items={SAMPLE}/></section>
  <div className="band">{[['Vows',i?.vow_count],['Bonded',a&&gen(a.total_bonds)],['At stake',a&&gen(a.total_stakes)],['Burned',a&&gen(a.total_burned)]].map(([k,v])=><div key={k}>{k}<b>{v===undefined?'…':String(v)}</b></div>)}</div>
  {s.e&&<p className="broken">Could not reach Studionet: {s.e}</p>}
  <h2>How a vow works</h2><ol className="flow">{[['Deposit','Add GEN as credit.'],['Create','Draft up to 5 promises; bonds lock from credit.'],['Activate','Validators confirm the page states each one.'],['Challenge','Anyone stakes GEN that a promise is gone.'],['Settle','After the cure window anyone settles: repaired, or slashed.']].map(([t,x])=><li key={t}><b>{t}</b>{x}</li>)}</ol>
  <div className="grid">{[['Proof on chain','Every stored passage is found on your page by code and checked against its promise by each validator.'],['Room to repair','An accused promise gets a cure window before any bond moves.'],['No quiet escape','A slashed bond pays the challenger 50% and whoever settles 10%; the rest burns.']].map(([t,x])=><div className="card" key={t}><h3>{t}</h3><p>{x}</p></div>)}</div></>}
export function Registry(){const [page,setPage]=useState(0),[q,setQ]=useState(''),[st,setSt]=useState('all');
 const s=useLoad(()=>api.read('list_vows',[BigInt(page*9),9n]),'list'+page);
 const list=s.d?.entries.filter(v=>(st==='all'||v.status===st)&&(v.vow_id+v.title+v.url).toLowerCase().includes(q.toLowerCase()));
 return <><h1>Registry</h1><form onSubmit={e=>{e.preventDefault();if(q.trim())location.hash='/vow/'+q.trim()}}><label>Search this page, or press Enter to open a vow id<input value={q} onChange={e=>setQ(e.target.value)}/></label></form>
  <div className="chips">{['all','draft','live','closed'].map(x=><button key={x} className={'btn alt'+(st===x?' on':'')} onClick={()=>setSt(x)}>{x}</button>)}</div>
  {!list?<Wait s={s}/>:<div className="grid">{list.map(v=><a className="card" key={v.vow_id} href={'#/vow/'+v.vow_id}><Tag s={v.status}/><h3>{v.title}</h3><div className="url">{v.url}</div><p>{v.promises.length} promise(s), {gen(bonded(v))} bonded</p><div className="bar">{v.promises.map(p=><i key={p.number} className={p.status}/>)}</div></a>)}{!list.length&&<p>No matching vows. <a href="#/create">Create one</a>.</p>}</div>}
  <p>{page>0&&<button className="btn alt" onClick={()=>setPage(page-1)}>Newer</button>} {s.d?.has_more&&<button className="btn alt" onClick={()=>setPage(page+1)}>Older</button>}</p></>}
export function Create(){const {account,send,toast}=useApp(),[sum,setSum]=useState({n:0,total:'0 GEN'});
 const read=f=>{const v=Object.fromEntries(new FormData(f));return [v,v.p.split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean)]};
 async function submit(e){e.preventDefault();try{const [v,l]=read(e.currentTarget),b=wei(v.bond),s=wei(v.stake),c=Math.round(v.cure*60),n=Math.round(v.notice*60),t=Math.round(v.term*86400);
  if(l.length<1||l.length>5||l.some(x=>x.length<15||x.length>240)||new Set(l).size!==l.length)throw Error('Give 1 to 5 different promises of 15 to 240 characters');
  if(b<10n**15n||s<10n**14n||s>b/10n)throw Error('Bond is at least 0.001 GEN; stake is 0.0001 GEN up to a tenth of the bond');if(n<Math.max(c,86400))throw Error('Notice window is at least 1 day and not shorter than the cure window');
  if(account&&BigInt(await api.read('get_available_credit',[account]))<b*BigInt(l.length))throw Error('Not enough credit. Deposit on the Account page first.');
  if(await send('create_vow',[v.id,v.title,v.url,l.join('\n'),b,s,BigInt(c),BigInt(n),BigInt(t)]))location.hash='/vow/'+v.id}catch(x){toast(x.message)}}
 return <><h1>Create a vow</h1><p>First time? <a href="#/docs">Read the step-by-step guide</a>.</p><form id="f" className="cert" onSubmit={submit} onInput={e=>{try{const [v,l]=read(e.currentTarget);setSum({n:l.length,total:gen(wei(v.bond)*BigInt(l.length))})}catch{}}}>
  <Field label="Vow id (lowercase, digits, hyphens)" name="id" pattern="[a-z0-9][a-z0-9\-]{2,39}"/><Field label="Title" name="title" minLength="3" maxLength="80"/><Field label="Public https page" name="url" type="url" pattern="https://.*" maxLength="200"/>
  <label>Promises, one per line (1 to 5, each 15 to 240 characters)<textarea name="p" rows="5" required/></label>
  <p>To be marked as the page owner, put <code>vow-owner:{account||'<your wallet address>'}</code> anywhere in the visible text of the page before you activate.</p>
  <div className="grid"><Field label="Bond per promise (GEN, min 0.001)" name="bond" defaultValue="0.01"/><Field label="Challenge stake (GEN, up to a tenth of the bond)" name="stake" defaultValue="0.001"/><Field label="Cure window (minutes, min 2)" name="cure" type="number" min="2" max="43200" defaultValue="60"/><Field label="Notice window (minutes, at least 1440)" name="notice" type="number" min="1440" max="43200" defaultValue="1440"/><Field label="Term (days)" name="term" type="number" min="0.007" max="365" step="any" defaultValue="30"/></div>
  <p className="total">{sum.n} promise(s). <b>{sum.total}</b> will lock from your credit.</p><button className="btn">Lock bonds and create draft</button></form></>}
export function Vow({id}){const {account,send,toast}=useApp(),[text,setText]=useState({});useNow();
 const s=useLoad(()=>api.read('get_vow',[id]),'vow'+id);if(!s.d)return <Wait s={s}/>;
 const v=s.d,me=account.toLowerCase()===v.author.toLowerCase(),t=now(),on=v.status==='live'&&t<Number(v.expires_at);
 const B=(f,l,n)=><button className="btn" data-f={f} onClick={async()=>{const a=[v.vow_id];if(n)a.push(BigInt(n));if(f==='amend')a.push(text[n]||'');
  try{if(f==='challenge'&&account&&BigInt(await api.read('get_available_credit',[account]))<BigInt(v.challenge_stake_wei))return toast('Deposit credit for the stake on the Account page first')}catch(e){return toast(e.message)}send(f,a)}}>{l}</button>;
 return <><section className="split"><div className="cert"><Tag s={v.status}/><h1>{v.title}</h1><p><a href={v.url} target="_blank" rel="noopener">{v.url}</a></p><p>Author <code>{v.author}</code></p>{v.owner_verified!==undefined&&v.activated_at>0&&<p className={v.owner_verified?'':'broken'}>{v.owner_verified?'Owner verified: the page named this author at activation.':'Owner not verified: anyone can bond any page.'}</p>}<p>Bonded {gen(bonded(v))}. Stake to challenge {gen(v.challenge_stake_wei)}. Cure {Number(v.cure_window)/60} min, notice {Number(v.notice_window)/60} min.</p><p>{on?<>Ends in <b>{left(v.expires_at)}</b></>:<>Expires: {date(v.expires_at)}</>}</p>{v.note&&<p className="broken">Activation failed. {v.note.startsWith('not_on_page')?'Not stated on the page: promise '+v.note.split(':')[1]:{page_unreadable:'The page could not be loaded, or is longer than 16,000 characters.',text_addresses_the_judges:'Some text addresses the judges.'}[v.note]||v.note}</p>}
   {me&&v.status==='draft'&&<>{B('activate','Activate')} {B('cancel_vow','Cancel draft')}</>}{me&&v.status==='live'&&!on&&!Number(v.open_cases)&&B('reclaim','Reclaim bonds')}</div>
  <Scene items={v.promises} onPick={n=>document.getElementById('p'+n)?.scrollIntoView({behavior:'smooth',block:'center'})}/></section>
  {v.promises.map(p=>{const pend=p.pending_text&&t>=Number(p.pending_at),n=p.number;return <article id={'p'+n} className={'card edge '+p.status} key={n}><Tag s={p.status}/> Promise {n}, bond {gen(p.bond_wei)}<h3>{pend?p.pending_text:p.text}</h3>
   {p.pending_text&&!pend&&<p>New wording from {date(p.pending_at)}: {p.pending_text}</p>}{p.proof&&(p.proven_wording===undefined||p.proven_wording===(pend?p.pending_text:p.text))&&<blockquote>{p.proof}</blockquote>}{v.status==='live'&&p.status==='standing'&&p.proven_wording!==undefined&&p.proven_wording!==(pend?p.pending_text:p.text)&&<p>Validators have not yet checked this wording on the page.</p>}<p>Last checked: {date(p.checked_at)}. Challenges: {String(p.challenges)}</p>
   {p.status==='accused'&&<><p>Found {p.finding}. Charged wording: {p.charged_text}</p>{t>=Number(p.cure_until)?<>{B('settle','Settle case',n)}<p>Anyone may settle. If the promise is slashed, a settler other than the author earns 10% of the bond. An unreadable page cannot be slashed within a day of the challenge.</p>{v.owner_verified!==undefined&&t>=Number(p.cure_until)+2592000&&B('drop_case','Drop case (no verdict possible)',n)}</>:<p>Cure window ends in <b>{left(p.cure_until)}</b></p>}</>}
   {on&&p.status==='standing'&&(me?<><label>New wording of the same promise<input minLength="15" maxLength="240" value={text[n]||''} onChange={e=>setText({...text,[n]:e.target.value})}/></label>{B('amend','Amend',n)}</>:B('challenge','Challenge this promise',n))}</article>})}</>}
export function Account(){const {account,send,pick,toast,refresh}=useApp();
 const faucet=async()=>{try{await rpc('sim_fundAccount',[account,5e18]);toast('5 test GEN sent to your wallet');refresh()}catch(e){toast('Faucet failed: '+e.message)}};
 const s=useLoad(async()=>account?Promise.all([api.read('get_available_credit',[account]),rpc('eth_getBalance',[account,'latest']).then(BigInt)]):[0n,0n],'acc'+account);
 if(!account)return <><h1>Account</h1><div className="cert"><p>Connect a wallet to see your credit.</p><button className="btn" onClick={pick}>Connect wallet</button></div></>;
 if(!s.d)return <Wait s={s}/>;
 const [credit,balance]=s.d;
 return <><h1>Account</h1><div className="band two"><div>Wallet balance<b>{gen(balance)}</b><code>{account}</code></div><div>Credit inside the Vow contract<b>{gen(credit)}</b>Deposit moves GEN from your wallet to here.</div></div>
  <p><button className="btn alt" onClick={faucet}>Get 5 test GEN (Studionet)</button></p>
  <form id="d" className="card" onSubmit={e=>{e.preventDefault();try{const a=wei(e.currentTarget.elements.amt.value);if(!a)throw Error('Deposit must be positive');send('deposit',[],a)}catch(x){toast(x.message)}}}><Field label="Deposit (GEN)" name="amt" defaultValue="0.05"/><p>Every transaction also holds a fee deposit from your wallet. The unused part is refunded.</p><button className="btn">Deposit</button></form>
  <button className="btn alt" onClick={()=>BigInt(credit)?send('withdraw'):toast('No available credit')}>Withdraw all credit</button></>}
export function Docs(){const ref=useRef(),[h,setH]=useState([]);useEffect(()=>setH([...ref.current.querySelectorAll('h2')]),[]);
 return <div className="docs"><nav className="toc">{h.map(x=><button key={x.textContent} onClick={()=>x.scrollIntoView({behavior:'smooth'})}>{x.textContent}</button>)}</nav><div ref={ref} dangerouslySetInnerHTML={{__html:docs.replaceAll('{ADDR}',ADDR)}}/></div>}
export function Demo(){const ref=useRef(),[ch,setCh]=useState([]);
 useEffect(()=>{let u,on=true;const set=x=>{if(on&&ref.current)ref.current.src=x};
  fetch('demo.mp4').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>set(u=URL.createObjectURL(b))).catch(()=>set('demo.mp4'));
  fetch('chapters.json').then(r=>r.json()).then(setCh).catch(()=>{});return()=>{on=false;u&&URL.revokeObjectURL(u)}},[]);
 return <><h1>Demo</h1><p>Recorded on this site with sample data and a simulated wallet. Drag the timeline or pick a chapter.</p><video ref={ref} controls playsInline preload="metadata"/><div className="chips">{ch.map(([s,l])=><button className="btn alt" key={s} onClick={()=>{ref.current.currentTime=s;ref.current.play()}}>{l}</button>)}</div></>}
