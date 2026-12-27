import React,{useEffect,useState} from 'react';
import{createRoot}from'react-dom/client';
import{supabase,configured}from'./supabase';
import seed from './players.seed.json';
import aiplaLogo from './assets/aipla-2027-mark.svg';
import{Gavel,Users,RefreshCw,LogOut,CheckCircle,XCircle,Shuffle,History,Search,Download,Sparkles,Trophy,Filter,ArrowUpRight,Radio,ListChecks,Building2,BookOpen}from'lucide-react';
import { RULEBOOK } from './rulebook';
import './style.css';
const cr=n=>`₹${Number(n||0).toFixed(2)} Cr`;
const TEAM_COLORS={BTL:'#756967',MS:'#C84E42',MMX:'#617A3E',NSE:'#287595',RCB:'#A96012',SRW:'#8B6A19',SSE:'#805095'};
function increment(b){return b<1?0.05:b<2?0.10:b<5?0.20:0.25}
function RuleBook(){return <section className="rulebook-page"><div className="rulebook-hero"><div className="rulebook-icon"><BookOpen size={23}/></div><div><span className="section-kicker">OFFICIAL DOCUMENT</span><h1>{RULEBOOK.title}</h1><h2>{RULEBOOK.subtitle}</h2><p>{RULEBOOK.description}</p><b>{RULEBOOK.tagline}</b></div></div><div className="rulebook-sections">{RULEBOOK.sections.map((section,index)=><article className="rulebook-section" key={section.title}><div className="rulebook-section-title"><span>{String(index+1).padStart(2,'0')}</span><h3>{section.title}</h3></div>{section.intro&&<p className="rulebook-intro">{section.intro}</p>}{section.type==='table'&&<div className="rule-table-wrap"><table className="rule-table"><thead><tr>{section.headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{section.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell||'—'}</td>)}</tr>)}</tbody></table></div>}{section.type==='columns'&&<div className="rule-columns">{section.columns.map(col=><div className="rule-column" key={col.heading}><h4>{col.heading}</h4><ol>{col.items.map(item=><li key={item}>{item}</li>)}</ol></div>)}</div>}{section.type==='paragraphs'&&section.items.map((item,i)=><p className="rulebook-copy" key={i}>{item}</p>)}{section.type==='numbered'&&<ol className="rule-list">{section.items.map(item=><li key={item}>{item}</li>)}</ol>}{section.after?.map((item,i)=><p className="rulebook-copy" key={i}>{item}</p>)}</article>)}</div><div className="rulebook-closing">{RULEBOOK.closing.map(line=><p key={line}>{line}</p>)}</div></section>}
function App(){
 const [session,setSession]=useState(null),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[tab,setTab]=useState('auction');
 const [players,setPlayers]=useState([]),[teams,setTeams]=useState([]),[bids,setBids]=useState([]),[state,setState]=useState({}),[current,setCurrent]=useState(null),[selected,setSelected]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [isAdmin,setIsAdmin]=useState(false),[role,setRole]=useState(null),[statusFilter,setStatusFilter]=useState('all'),[roleFilter,setRoleFilter]=useState('all'),[teamFilter,setTeamFilter]=useState('all'),[activeGroupKey,setActiveGroupKey]=useState(()=>sessionStorage.getItem('aipla-active-auction-group')),[reauctionRounds,setReauctionRounds]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('aipla-reauction-rounds')||'{}')}catch{return {}}});
 const admin=!!session&&isAdmin;
 async function load(){if(!configured)return;const [p,t,b,s]=await Promise.all([supabase.from('players').select('*').order('id'),supabase.from('teams').select('*').order('name'),supabase.from('bids').select('*').order('created_at',{ascending:false}),supabase.from('auction_state').select('*').eq('id',1).single()]);if(p.data)setPlayers(p.data);if(t.data)setTeams(t.data);if(b.data)setBids(b.data);if(s.data){setState(s.data);setCurrent(p.data?.find(x=>x.id===s.data.current_player_id)||null)}}
 useEffect(()=>{if(!configured)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const{data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));load();const ch=supabase.channel('auction-live').on('postgres_changes',{event:'*',schema:'public'},()=>load()).subscribe();return()=>{subscription.unsubscribe();supabase.removeChannel(ch)}},[]);
 useEffect(()=>{if(!configured)return;load();if(session){supabase.rpc('get_aipla_role').then(({data,error})=>{const r=error?null:data;setRole(r);setIsAdmin(r==='admin');if(!r){supabase.auth.signOut();setNotice('This account has no AIPLA role assigned.')}})}else{setIsAdmin(false);setRole(null)}},[session]);
 async function login(e){e.preventDefault();const{error}=await supabase.auth.signInWithPassword({email,password});if(error){setNotice(error.message);return}const{data,error:roleError}=await supabase.rpc('get_aipla_role');if(roleError||!data){await supabase.auth.signOut();setRole(null);setIsAdmin(false);setNotice(roleError?.message||'This account has no AIPLA role assigned.');return}setRole(data);setIsAdmin(data==='admin');setNotice(`${data==='admin'?'Admin':'Franchise owner'} login successful.`);setTab(data==='admin'?'auction':'results')}
 function changeTab(next){if(!session){setTab('login');return}if(role==='franchise_owner'&&!['results','teams','rules'].includes(next))return;setTab(next)}
 async function importPlayers(){
  if(!admin)return;
  setBusy(true);
  try{
   // Preserve existing auction_status, bids, sold_team_id and sold_price_cr on re-import.
   // New rows receive the database default auction_status='pending'.
   const rows=seed.map(p=>({...p}));
   const {data:existing,error:readError}=await supabase.from('players').select('id,name,source_team_code,auction_status');
   if(readError)throw readError;
   const incoming=new Set(rows.map(p=>`${p.name.trim().toLowerCase()}::${p.source_team_code||''}`));
   const stalePending=(existing||[]).filter(p=>p.auction_status==='pending'&&!incoming.has(`${(p.name||'').trim().toLowerCase()}::${p.source_team_code||''}`)).map(p=>p.id);
   for(let i=0;i<rows.length;i+=100){
    const{error}=await supabase.from('players').upsert(rows.slice(i,i+100),{onConflict:'name,source_team_code'});
    if(error)throw error;
   }
   // Retire old pending rows absent from the new register without deleting auction history.
   if(stalePending.length){
    const{error}=await supabase.from('players').update({availability:'inactive'}).in('id',stalePending);
    if(error)throw error;
   }
   setNotice(`Imported ${rows.length} players from the updated register.${stalePending.length?` ${stalePending.length} old pending records absent from the file were marked inactive.`:''}`);
   await load();
  }catch(e){setNotice('Import failed: '+e.message)}finally{setBusy(false)}
 }
 async function nextPlayer(groupKey=null){if(current){setNotice('Finish the current player before starting another.');return}setBusy(true);let reauctioning=false;try{const group=groupKey?categoryGroups.find(g=>g.key===groupKey):null;let eligible=players.filter(p=>p.auction_status==='pending'&&p.availability!=='inactive');if(group)eligible=eligible.filter(p=>group.players.some(gp=>gp.id===p.id));let chosen;if(group&&!eligible.length){let rounds={...reauctionRounds};if(!Object.prototype.hasOwnProperty.call(rounds,groupKey)){rounds[groupKey]=group.players.filter(p=>p.auction_status==='unsold').map(p=>p.id);setReauctionRounds(rounds);sessionStorage.setItem('aipla-reauction-rounds',JSON.stringify(rounds))}const queue=rounds[groupKey]||[];eligible=players.filter(p=>queue.includes(p.id)&&p.auction_status==='unsold');if(!eligible.length){setNotice(queue.length?'No unsold players remain in this category.':'No players remain in this category.');return}chosen=eligible[Math.floor(Math.random()*eligible.length)];rounds[groupKey]=queue.filter(id=>id!==chosen.id);setReauctionRounds(rounds);sessionStorage.setItem('aipla-reauction-rounds',JSON.stringify(rounds));reauctioning=true}else if(group){chosen=eligible[Math.floor(Math.random()*eligible.length)]}else{if(!eligible.length){setNotice('No pending players remain.');return}const priceGroups=[2,1.5,1,0.75,0.5,0.3];const roleOrder=['Batsman','Bowler','All-rounder','Wicketkeeper'];for(const price of priceGroups){for(const role of roleOrder){const candidates=eligible.filter(p=>Number(p.base_price_cr)===price&&p.role===role);if(candidates.length){chosen=candidates[Math.floor(Math.random()*candidates.length)];break}}if(chosen)break}if(!chosen)chosen=eligible[Math.floor(Math.random()*eligible.length)]}const lot=(state.lot_no||0)+1;const{error:playerError}=await supabase.from('players').update({auction_status:'current',lot_no:lot}).eq('id',chosen.id);if(playerError)throw playerError;const{error:stateError}=await supabase.from('auction_state').update({started:true,current_player_id:chosen.id,lot_no:lot,updated_at:new Date().toISOString()}).eq('id',1);if(stateError)throw stateError;setCurrent(chosen);setNotice(`${reauctioning?'Re-auction: ':''}${chosen.name} is up for bid.`)}catch(e){setNotice(e.message)}finally{setBusy(false)}}
 async function startSpecificUnsold(player){if(current){setNotice('Finish the current player before starting another.');return}if(player.auction_status!=='unsold')return;setBusy(true);try{const lot=(state.lot_no||0)+1;const{error:playerError}=await supabase.from('players').update({auction_status:'current',lot_no:lot}).eq('id',player.id);if(playerError)throw playerError;const{error:stateError}=await supabase.from('auction_state').update({started:true,current_player_id:player.id,lot_no:lot,updated_at:new Date().toISOString()}).eq('id',1);if(stateError)throw stateError;setActiveGroupKey('unsold-players');setCurrent({...player,auction_status:'current',lot_no:lot});setNotice(`${player.name} is back up for bid.`)}catch(e){setNotice(e.message)}finally{setBusy(false)}}

async function resetAuction() {
  if (!admin) return;

  if (!window.confirm(
    'Reset the entire AIPLA auction? This will clear all bids, sold/unsold results and restore every franchise purse to ₹68 Cr. This cannot be undone.'
  )) return;

  setBusy(true);

  try {
    // 1. Delete all bids
    let r = await supabase
      .from('bids')
      .delete()
      .not('id', 'is', null);

    if (r.error) throw r.error;

    // 2. Reset every player
    r = await supabase
      .from('players')
      .update({
        auction_status: 'pending',
        sold_team_id: null,
        sold_price_cr: null,
        lot_no: null
      })
      .not('id', 'is', null);

    if (r.error) throw r.error;

    // 3. Restore all seven team purses
    r = await supabase
      .from('teams')
      .update({ purse_cr: 68 })
      .not('id', 'is', null);

    if (r.error) throw r.error;

    // 4. Reset auction state
    r = await supabase
      .from('auction_state')
      .update({
        started: false,
        current_player_id: null,
        lot_no: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', 1);

    if (r.error) throw r.error;

    setCurrent(null);
    setSelected('');
    setActiveGroupKey(null);
    setReauctionRounds({});
    sessionStorage.removeItem('aipla-reauction-rounds');

    await load();

    setNotice(
      'Auction reset successfully. All players are pending and all purses are restored.'
    );

  } catch (e) {
    setNotice('Reset failed: ' + e.message);
  } finally {
    setBusy(false);
  }
}

 const currentBids=bids.filter(b=>b.player_id===current?.id);const topBid=currentBids[0];const topAmount=topBid?Number(topBid.amount_cr):Number(current?.base_price_cr||0);const nextAmount=topBid?topAmount+increment(topAmount):Number(current?.base_price_cr||0);
 async function recordBid(){if(!selected||!current)return setNotice('Select a franchise first.');const team=teams.find(t=>t.id===selected);if(!team)return;const already=Number(team.purse_cr);if(nextAmount>already)return setNotice('This franchise does not have enough purse.');setBusy(true);const{error}=await supabase.from('bids').insert({player_id:current.id,team_id:selected,amount_cr:nextAmount});setBusy(false);setNotice(error?.message||`${team.name} bid ${cr(nextAmount)}.`);load()}
 async function finish(status){if(!current)return;setBusy(true);try{if(status==='sold'){if(!topBid)return setNotice('Record at least one bid before marking sold.');const team=teams.find(t=>t.id===topBid.team_id);await supabase.from('players').update({auction_status:'sold',sold_team_id:team.id,sold_price_cr:topBid.amount_cr}).eq('id',current.id);await supabase.from('teams').update({purse_cr:Number(team.purse_cr)-Number(topBid.amount_cr)}).eq('id',team.id)}else await supabase.from('players').update({auction_status:'unsold'}).eq('id',current.id);await supabase.from('auction_state').update({current_player_id:null,updated_at:new Date().toISOString()}).eq('id',1);setCurrent(null);setSelected('');await load();setNotice(status==='sold'?'Player marked sold.':'Player marked unsold.')}finally{setBusy(false)}}
 const pendingPlayers=players.filter(p=>p.auction_status==='pending'&&p.availability!=='inactive');
 const allCategoryGroups=[{label:'₹2 Cr',prices:[2]},{label:'₹1 Cr / ₹1.5 Cr',prices:[1,1.5]},{label:'₹0.3 Cr / ₹0.5 Cr / ₹0.75 Cr',prices:[0.3,0.5,0.75]}].flatMap(band=>['Batsman','Bowler','All-rounder','Wicketkeeper'].flatMap(role=>['Indian','Overseas'].map(nationality=>({key:`${band.label}-${role}-${nationality}`,band:band.label,role,nationality,players:players.filter(p=>band.prices.includes(Number(p.base_price_cr))&&p.role===role&&p.nationality===nationality&&p.availability!=='inactive').sort((a,b)=>a.name.localeCompare(b.name))}))));
 const categoryGroups=[...allCategoryGroups.filter(group=>group.band==='₹2 Cr'||group.nationality==='Indian'),{key:'overseas-below-2cr',band:'Below ₹2 Cr',role:'All roles · ₹1 / ₹1.5 Cr and ₹0.3 / ₹0.5 / ₹0.75 Cr',nationality:'Overseas',players:players.filter(p=>p.nationality==='Overseas'&&Number(p.base_price_cr)!==2&&p.availability!=='inactive').sort((a,b)=>a.name.localeCompare(b.name))}];
 const activeGroup=categoryGroups.find(group=>group.key===activeGroupKey)||null;
 const hasNextInGroup=group=>group.players.some(p=>p.auction_status==='pending')||(!Object.prototype.hasOwnProperty.call(reauctionRounds,group.key)&&group.players.some(p=>p.auction_status==='unsold'))||(reauctionRounds[group.key]||[]).some(id=>group.players.some(p=>p.id===id&&p.auction_status==='unsold'));
 useEffect(()=>{if(activeGroupKey)sessionStorage.setItem('aipla-active-auction-group',activeGroupKey);else sessionStorage.removeItem('aipla-active-auction-group')},[activeGroupKey]);
 const filtered=players.filter(p=>p.availability!=='inactive'&&(!query||`${p.name} ${p.source_team_code||''} ${p.nationality||''}`.toLowerCase().includes(query.toLowerCase()))&&(statusFilter==='all'||p.auction_status===statusFilter)&&(roleFilter==='all'||p.role===roleFilter)&&(teamFilter==='all'||p.sold_team_id===teamFilter));
 const sold=players.filter(p=>p.auction_status==='sold').length,unsold=players.filter(p=>p.auction_status==='unsold').length,pending=players.filter(p=>p.auction_status==='pending').length;
 const unsoldPlayers=players.filter(p=>p.auction_status==='unsold'&&p.availability!=='inactive').sort((a,b)=>a.name.localeCompare(b.name));
 const inProgress=players.filter(p=>p.auction_status==='current'&&p.availability!=='inactive').length,playerPool=players.filter(p=>p.availability!=='inactive').length,chartTotal=pending+sold+unsold+inProgress;
 const pendingEnd=chartTotal?pending/chartTotal*100:0,soldEnd=chartTotal?(pending+sold)/chartTotal*100:0,unsoldEnd=chartTotal?(pending+sold+unsold)/chartTotal*100:0;
 if(!configured)return <main className="setup"><h1>AIPLA 2027 Auction</h1><p>Connect your Supabase project to run the multi-device auction.</p><ol><li>Copy <code>.env.example</code> to <code>.env</code></li><li>Fill in your Supabase URL and anon key</li><li>Run the SQL in <code>supabase/schema.sql</code></li><li>Restart the dev server</li></ol></main>;
 return <div className="app"><header><div className="brand"><img className="brand-logo" src={aiplaLogo} alt="AIPLA 2027 auction logo"/><div><b>AIPLA 2027</b><small>AUCTION MANAGEMENT</small></div></div><div className="headright"><span className="live-dot"/> LIVE {session?<><span>{role==='admin'?'Admin':'Franchise owner'}</span><button className="ghost" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Logout</button></>:null}</div></header>
 {!session?<form className="login panel" onSubmit={login}><h2>Sign in</h2><input type="email" required placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input placeholder="Password" type="password" required value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary">Sign in</button><p>Accounts are created by the AIPLA administrator.</p></form>:<><nav className="main-nav"><div className="nav-links">{admin&&<button className={tab==='auction'?'active':''} onClick={()=>changeTab('auction')}><Radio size={15}/> Auction</button>}<button className={tab==='results'?'active':''} onClick={()=>changeTab('results')}><ListChecks size={15}/> Sold / Unsold</button><button className={tab==='teams'?'active':''} onClick={()=>changeTab('teams')}><Building2 size={15}/> Franchises</button><button className={tab==='rules'?"active":""} onClick={()=>changeTab('rules')}><BookOpen size={15}/> Rule Book</button></div>{admin&&<div className="nav-actions"><button onClick={importPlayers} disabled={busy}><Download size={14}/> Import register</button><button className="reset-button" onClick={resetAuction} disabled={busy}><RefreshCw size={14}/> Reset auction</button></div>}</nav>
 {admin&&tab==='auction'&&<><div className="layout"><section className="panel playerpanel"><div className="panelhead"><div><small>CURRENT LOT · #{state.lot_no||'—'}</small><h2>{current?.name||'No player selected'}</h2></div><span className="pill">{current?.auction_status||'Waiting'}</span></div>{current?<><div className="tags player-tags"><span className="player-meta-chip role-chip">{current.role}</span><span className="player-meta-chip source-chip">{current.source_team_code||"Team not listed"}</span><span className="player-meta-chip nation-chip">{current.nationality||"Nationality N/A"}</span><span className={"player-meta-chip state-chip "+(String(current.source_status||"").toLowerCase().includes("retain")?"retained":"")}>{current.source_status||"Status not listed"}</span></div><div className="pricegrid"><div><small>BASE PRICE</small><b>{cr(current.base_price_cr)}</b></div><div><small>HIGHEST BID</small><b>{cr(topBid?.amount_cr||current.base_price_cr)}</b></div><div><small>NEXT VALID BID</small><b className="green">{cr(nextAmount)}</b></div></div><div className="bidform"><div className="team-picks">{teams.map(t=><button type="button" key={t.id} aria-pressed={selected===t.id} className={"team-pick "+(selected===t.id?"selected":"")} disabled={!admin||busy||Number(t.purse_cr)<nextAmount} style={{"--team-color":TEAM_COLORS[t.id]||"#64748b"}} onClick={()=>setSelected(t.id)}><span className="team-pick-name">{t.name}</span><span className="team-pick-info"><b>{t.id}</b><small>{cr(t.purse_cr)} left</small></span></button>)}</div><button className="primary" disabled={!admin||busy||!selected} onClick={recordBid}>Record next bid · {cr(nextAmount)}</button></div><div className="actions"><button className="success" disabled={!admin||busy} onClick={()=>finish('sold')}><CheckCircle/> Mark SOLD</button><button className="warning" disabled={!admin||busy} onClick={()=>finish('unsold')}><XCircle/> Mark UNSOLD</button></div><div className="history"><h3><History size={16}/> Bid history</h3>{currentBids.length?currentBids.map(b=><div className="historyrow" key={b.id}><span>{teams.find(t=>t.id===b.team_id)?.name||b.team_id}</span><b>{cr(b.amount_cr)}</b><small>{new Date(b.created_at).toLocaleTimeString()}</small></div>):<p>No bids recorded yet.</p>}</div></>:<div className="empty"><Gavel size={40}/><p>{activeGroupKey==="unsold-players"?"Unsold players selected. Click Bid this player to bring them back.":activeGroup&&!hasNextInGroup(activeGroup)?"This group is complete. Select another category to continue.":"Choose a category on the right and click Bid to start the auction."}</p></div>}{admin&&activeGroup&&hasNextInGroup(activeGroup)&&<button className="next" disabled={busy||Boolean(current)} onClick={()=>nextPlayer(activeGroupKey)}><Shuffle size={17}/> NEXT FROM SELECTED GROUP</button>}</section>
 <aside className="rightstack"><section className="panel stats-dashboard"><div className="stats-dashboard-head"><div><span className="section-kicker">AUCTION SNAPSHOT</span><h3>Player status</h3></div><span className="stats-live"><i/> LIVE</span></div><div className="stats-chart-layout"><div className="status-donut" style={{backgroundImage:"conic-gradient(#d9ad52 0% "+pendingEnd+"%, #35a27f "+pendingEnd+"% "+soldEnd+"%, #d7766d "+soldEnd+"% "+unsoldEnd+"%, #5787bd "+unsoldEnd+"% 100%)"}}><div className="donut-center"><b>{playerPool}</b><small>PLAYER POOL</small></div></div><div className="status-legend"><div><i className="legend-pending"/><span>Pending</span><b>{pending}</b></div><div><i className="legend-sold"/><span>Sold</span><b>{sold}</b></div><div><i className="legend-unsold"/><span>Unsold</span><b>{unsold}</b></div><div><i className="legend-current"/><span>In progress</span><b>{inProgress}</b></div></div></div></section></aside></div><section className="panel category-panel"><div className="category-heading"><div><span className="section-kicker">PLAYER REGISTER</span><h3>Player categories</h3><p>Grouped by base price, role and nationality</p></div><span className="category-total">{categoryGroups.length} groups</span></div><div className="category-grid">{categoryGroups.map(group=><section className="category-card" key={group.key}><div className="category-card-heading"><div><b>{group.nationality} · {group.band}</b><small>{group.role}</small></div><span>{group.players.length}</span></div>{group.players.length?<div className="category-players">{group.players.map(p=><div className="category-player" key={p.id}><span>{p.name}</span><span className={`category-status ${p.auction_status}`}>{p.auction_status==='current'?'In progress':p.auction_status}</span></div>)}</div>:<div className="category-empty">No players in this category</div>}<button className="category-bid-button" disabled={busy||Boolean(current)||!hasNextInGroup(group)} onClick={()=>{setActiveGroupKey(group.key);nextPlayer(group.key)}}><Gavel size={13}/>{activeGroupKey===group.key?"Bid next":"Bid"}</button></section>)}</div></section><section className="unsold-wide"><div className="category-heading"><div><span className="section-kicker">SECOND CHANCE</span><h3>Unsold players</h3><p>Select this group, then choose a player to bring back to auction.</p></div><span className="category-total">{unsoldPlayers.length} players</span></div><button className={"unsold-group-button "+(activeGroupKey==="unsold-players"?"selected":"")} disabled={busy||Boolean(current)||!unsoldPlayers.length} onClick={()=>setActiveGroupKey("unsold-players")}><Gavel size={14}/>{activeGroupKey==="unsold-players"?"Unsold group selected":"Bid unsold players"}</button>{unsoldPlayers.length?<div className="unsold-player-list">{unsoldPlayers.map(player=><div className="unsold-player-row" key={player.id}><div><b>{player.name}</b><small>{player.role} · {player.nationality} · {cr(player.base_price_cr)}</small></div><span className="category-status unsold">Unsold</span><button disabled={busy||Boolean(current)||activeGroupKey!=="unsold-players"} onClick={()=>startSpecificUnsold(player)}>Bid this player</button></div>)}</div>:<div className="category-empty">There are no unsold players right now.</div>}</section></>}
 {tab==='results'&&<section className="panel results-panel"><div className="results-heading"><div><span className="section-kicker">THE AUCTION FLOOR</span><h2>Sold / Unsold</h2><p>Track every player, result and winning franchise.</p></div><div className="results-count"><b>{filtered.length}</b><span>players shown</span></div></div><div className="filterbar"><label className="search"><Search size={16}/><input placeholder="Search name, country or team" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="filter-select"><Filter size={15}/><select aria-label="Filter by auction status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="sold">Sold</option><option value="unsold">Unsold</option><option value="pending">Pending</option><option value="current">In progress</option></select></label><label className="filter-select"><select aria-label="Filter by player role" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="all">All roles</option>{[...new Set(players.map(p=>p.role).filter(Boolean))].sort().map(r=><option key={r} value={r}>{r}</option>)}</select></label><label className="filter-select"><select aria-label="Filter by franchise" value={teamFilter} onChange={e=>setTeamFilter(e.target.value)}><option value="all">All franchises</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>{(query||statusFilter!=='all'||roleFilter!=='all'||teamFilter!=='all')&&<button className="clear-filters" onClick={()=>{setQuery('');setStatusFilter('all');setRoleFilter('all');setTeamFilter('all')}}>Clear filters</button>}</div><div className="tablewrap"><table className="results-table"><thead><tr><th>Player</th><th>Role & nationality</th><th>Status</th><th>Winning franchise</th><th>Base price</th><th>IPL price</th><th>AIPLA price</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id} className={p.auction_status==='sold'?'row-sold':p.auction_status==='unsold'?'row-unsold':''} style={p.auction_status==='sold'?{"--team-color":TEAM_COLORS[p.sold_team_id]||"#dff0e5"}:undefined}><td><b className="player-name">{p.name}</b><small className="player-meta">{p.source_team_code||'AIPLA register'}{p.source_status?` · ${p.source_status}`:''}</small></td><td><span>{p.role}</span><small className="player-meta">{p.nationality||'Nationality not listed'}</small></td><td><span className={`status-tag ${p.auction_status}`}>{p.auction_status==='current'?'In progress':p.auction_status}</span></td><td>{teams.find(t=>t.id===p.sold_team_id)?.name||<span className="table-muted">—</span>}</td><td>{cr(p.base_price_cr)}</td><td>{p.source_sold_price_cr?cr(p.source_sold_price_cr):<span className="table-muted">—</span>}</td><td><b>{p.sold_price_cr?cr(p.sold_price_cr):<span className="table-muted">—</span>}</b></td></tr>)}</tbody></table>{!filtered.length&&<div className="no-results"><Search size={20}/><b>No players match these filters</b><span>Try another search or clear a filter.</span></div>}</div></section>}
 {tab==='teams'&&<section className="franchise-page"><div className="franchise-heading"><div><span className="section-kicker">SEASON 2027</span><h2>Franchises</h2><p>Every squad, every signing, every rupee left to play.</p></div><div className="franchise-summary"><Users size={18}/><b>{teams.length}</b><span>franchises</span></div></div><div className="franchise-grid">{teams.map((t,index)=>{const roster=players.filter(p=>p.sold_team_id===t.id);const spent=roster.reduce((sum,p)=>sum+Number(p.sold_price_cr||0),0);return <article className="franchise-card" key={t.id} style={{"--team-color":TEAM_COLORS[t.id]||"#7da1d0"}}><div className="franchise-card-top"><span className={`team-mark mark-${index%7}`}>{t.id}</span><span className="team-rank">FRANCHISE {String(index+1).padStart(2,'0')}</span><span className="team-card-icon"><Trophy size={17}/></span></div><h3>{t.name}</h3><div className="purse-meter"><div><span>PURSE REMAINING</span><b>{cr(t.purse_cr)}</b></div><div className="meter-track"><i style={{width:`${Math.max(0,Math.min(100,(Number(t.purse_cr)/68)*100))}%`}}/></div><small>{cr(spent)} invested · {roster.length} {roster.length===1?'player':'players'} signed</small></div><div className="signed-heading">SQUAD <span>{roster.length}</span></div>{roster.length?<div className="roster-grid">{roster.map(p=><div className="roster-card" key={p.id}><div><b>{p.name}</b><small>{p.role}</small></div><strong>{cr(p.sold_price_cr)}</strong></div>)}</div>:<div className="roster-empty"><Users size={17}/><span>No players signed yet</span></div>}</article>})}</div></section>}{tab==='rules'&&<RuleBook/>}</>}
 {notice&&<div className="toast" onClick={()=>setNotice('')}>{notice} ×</div>}<footer>Admin controls are private · Franchise owner views are read-only · AIPLA 2027</footer></div>
}
createRoot(document.getElementById('root')).render(<App/>);
