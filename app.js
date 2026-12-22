'use strict';
const $ = id => document.getElementById(id);
const key = 'deskflow.workspace.v1';
const hours = {High:4, Normal:12, Low:24};
const editor = $('editor');
const input = name => editor.elements.namedItem(name);
let editing;
const guides={
  Hardware:'Check power, cabling and device status. Test with a known working accessory before replacing equipment.',
  Network:'Confirm the affected users and location. Check link state, address assignment, gateway and DNS separately.',
  Software:'Record the exact error and version, reproduce the issue, and verify the fix against the original steps.',
  Access:'Confirm requester identity and approved access. Do not record passwords in ticket notes.',
  'Service outage':'Confirm the endpoint and last known good check. Document impact and diagnostics for L2. Verify recovery before closure.',
  Other:'Record the impact, reproduction steps and next action.'
};
function notice(text,error=false){
  $('notice').hidden=false;$('notice').dataset.error=error;$('notice').textContent=text;
}
function updateGuide(){
  $('runbook').textContent=guides[input('category').value];
  input('note').placeholder=input('tier').value==='L2'?'Record the impact, checks completed and what L2 needs to do.':'What happened? What did you check?';
}

function sample() {
  const assets = {'AP-03':'Access point / Floor 3','LT-104':'Laptop / Finance','PR-02':'Printer / Operations','PC-018':'Desktop / Reception','LT-121':'Laptop / Sales'};
  const tickets = [
    ['Wi-Fi drops during meetings','Nadia','AP-03','High','In progress','Ari',315,'Checking signal strength in the conference room.'],
    ['VPN sign-in fails after update','Bima','LT-104','High','Open','',48,'Connection fails after entering credentials.'],
    ['Print queue is not moving','Maya','PR-02','Normal','In progress','Sinta',163,'Checking the spooler and network connection.'],
    ['Set up a second display','Dian','PC-018','Low','Open','',87,'HDMI adapter requested.'],
    ['Restore access to shared files','Farah','LT-121','Normal','Resolved','Ari',255,'Verified access with the requester after remapping the drive.']
  ].map(([subject,requester,asset,priority,state,owner,age,note],i)=>{
    const created = Date.now()-age*60000;
    const resolved = state==='Resolved' ? created+3600000 : null;
    const category=['Network','Access','Hardware','Hardware','Access'][i];
    return {id:105-i,subject,requester,asset,priority,state,owner,created,resolved,category,tier:i===0?'L2':'L1',history:[{at:resolved||created,text:note}]};
  });
  return {assets,tickets};
}
let data = sample(), original = null;
try { original=localStorage.getItem(key); data = JSON.parse(original) || data; }
catch { notice('Storage unavailable or invalid. Use a fresh browser profile to try the demo.',true); }
function save(next) {
  try {
    if(localStorage.getItem(key)!==original){notice('Workspace changed in another tab. Reload before editing.',true);return false;}
    const raw=JSON.stringify(next);localStorage.setItem(key,raw);original=raw;
  }
  catch { $('message').textContent='Unable to save changes. Check available storage.'; return false; }
  data=next; render(); return true;
}
function node(tag,text,cls='') {
  const el=document.createElement(tag); el.textContent=text; el.className=cls; return el;
}
function remaining(t) { return t.created+hours[t.priority]*3600000-(t.resolved??Date.now()); }
function overdue(t) { return !t.resolved && remaining(t)<0; }
function soon(t) { const left=remaining(t);return !t.resolved && left>=0 && left<=3600000; }
function visible(t,filter) {
  switch(filter){
    case 'All tickets':return true;
    case 'Overdue':return overdue(t);
    case 'Due soon':return soon(t);
    case 'Escalated':return !t.resolved&&t.tier==='L2';
    case 'LinkPulse':return !!t.incident;
    default:return t.state===filter;
  }
}
function urgent(a,b){
  if(a.resolved && b.resolved)return b.resolved-a.resolved;
  return Number(!!a.resolved)-Number(!!b.resolved)||a.created-b.created+(hours[a.priority]-hours[b.priority])*3600000;
}
function clock(t) {
  if(t.resolved) return remaining(t)<0?'Missed':'Met';
  const m=Math.ceil(Math.abs(remaining(t))/60000);
  return `${Math.floor(m/60)}h ${m%60}m ${overdue(t)?'late':'left'}`;
}
function render() {
  const {tickets}=data;
  $('metrics').replaceChildren();
  for(const label of ['Open','In progress','Resolved','Overdue']) {
    const card=node('div',label,'metric');
    card.append(node('b',tickets.filter(t=>label==='Overdue'?overdue(t):t.state===label).length));
    $('metrics').append(card);
  }
  const q=$('search').value.toLowerCase().trim(), filter=$('filter').value;
  $('rows').replaceChildren();
  const order=[urgent,(a,b)=>b.created-a.created,(a,b)=>a.created-b.created][$('sort').selectedIndex];
  for(const t of [...tickets].sort(order)) {
    if(!visible(t,filter)) continue;
    if(![t.subject,t.requester,t.asset,t.owner,'#'+t.id,t.category,t.incident?.host,t.incident?.name].join(' ').toLowerCase().includes(q)) continue;
    const tr=node('tr',''), title=node('td',''), status=node('td','');
    const open=node('button',t.subject); open.onclick=()=>edit(t);
    title.append(open,node('span',`#${t.id} · ${t.requester} · ${t.category||'Other'}`,t.incident?'service':''));
    status.append(node('b',t.state,'pill '+t.state.toLowerCase()));
    const owner=node('td',t.owner||'Unassigned');owner.append(node('span',t.tier==='L2'?'L2 · Specialist':'L1 · Service desk',t.tier==='L2'?'tier':''));
    tr.append(title,node('td',t.asset),node('td',t.priority,t.priority==='High'?'late':''),status,owner,node('td',clock(t),remaining(t)<0?'late':soon(t)?'soon':''));
    $('rows').append(tr);
  }
  $('empty').hidden=!!$('rows').children.length;
}
function edit(ticket) {
  editing=ticket;
  editor.reset(); $('error').textContent='';
  $('heading').textContent=ticket?`Ticket #${ticket.id}`:'New ticket';
  input('asset').replaceChildren(new Option('No asset','—'),...Object.keys(data.assets).map(id=>new Option(id,id)));
  input('priority').value='Normal';
  input('category').value=ticket?.category||'Other';input('tier').value=ticket?.tier||'L1';
  $('context').hidden=!ticket?.incident;
  if(ticket?.incident) {
    const s=ticket.incident;
    $('context').textContent=`LinkPulse / ${s.mode} · ${s.host}:${s.port} · ${s.error}\nFirst failed check: ${new Date(s.since).toLocaleString()}\nLast observation at import: ${new Date(s.checked).toLocaleString()}`;
  }
  updateGuide();
  if(ticket) for(const field of ['subject','requester','asset','owner','priority','state']) input(field).value=ticket[field];
  $('history').replaceChildren(...(ticket?.history||[]).map(e=>node('li',`${new Date(e.at).toLocaleString()} · ${e.text}`)));
  $('ticket').showModal();
}
editor.onsubmit=e=>{
  e.preventDefault();
  const {note,...fields}=Object.fromEntries([...new FormData(editor)].map(([k,v])=>[k,v.trim()]));
  if(fields.tier==='L2' && (fields.state==='Open'||(editing?.tier!=='L2' && (!note||!fields.owner||fields.state!=='In progress')))) {
    $('error').textContent='Escalation requires an owner, In progress status and a handover note.'; return;
  }
  if(fields.state!=='Open'&&!fields.owner) { $('error').textContent='Assign an owner first.'; return; }
  if(fields.state==='Resolved'&&!editing?.resolved&&!note) { $('error').textContent='Add a resolution note before closing.'; return; }
  const at=Date.now();
  const old=editing||{id:data.tickets[0].id+1,created:at,history:[]};
  const changes=Object.keys(fields).filter(k=>fields[k]!==old[k]).map(k=>`${k}: ${fields[k]||'—'}`);
  const text=[...changes,note].filter(Boolean).join(' · ');
  const record={...old,...fields,resolved:fields.state==='Resolved'?(old.resolved||at):null,
    history:text?[{at,text},...old.history]:old.history};
  const tickets=editing?data.tickets.map(t=>t.id===record.id?record:t):[record,...data.tickets];
  if(save({...data,tickets})) { $('ticket').close();notice(`Ticket #${record.id} saved · ${record.state} · ${record.tier}`); }
  else $('error').textContent='Save failed. Check browser storage.';
};
function inventory() {
  $('register').replaceChildren(...Object.entries(data.assets).map(([id,label])=>node('li',`${id} · ${label}`)));
}
$('assets').onclick=()=>{inventory();$('assetError').textContent='';$('inventory').showModal();};
$('assetForm').onsubmit=e=>{
  e.preventDefault(); const form=e.target, id=form.elements.code.value.toUpperCase();
  if(Object.hasOwn(data.assets,id)){ $('assetError').textContent='This asset ID already exists.'; return; }
  if(!save({...data,assets:{...data.assets,[id]:form.elements.description.value.trim()}})){ $('assetError').textContent='Save failed.';return; }
  form.reset();$('assetError').textContent='';inventory();
};
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
$('new').onclick=()=>edit(null);
$('reset').onclick=()=>{if(confirm('Replace all local tickets and assets with sample data?')){ $('search').value='';$('filter').selectedIndex=0;$('sort').selectedIndex=0;if(save(sample()))notice('Demo workspace restored.'); }};
$('sort').onchange=$('filter').onchange=$('search').oninput=render;
input('category').onchange=input('tier').onchange=updateGuide;

// File-based handoff: a service can have only one unresolved ticket. A closed
// ticket also suppresses repeats of the same failure, but not a later outage.
function incidentKey(s){return JSON.stringify([s.mode,s.name,s.host,s.port]);}
function normalize(payload){
  const {schema,mode,incidents}=payload;
  if(schema!=='linkpulse/outages-v1'||!['demo','live','load'].includes(mode)||!Array.isArray(incidents)||!incidents.length||incidents.length>12)throw Error();
  const text=x=>typeof x==='string'&&x.trim()&&x.length<=255&&!/[\x00-\x1f]/.test(x);
  return incidents.map(({name,host,port,error,since,checked})=>{
    if(![name,host,error,since,checked].every(text)||!Number.isInteger(port)||port<1||port>65535||
      !Number.isFinite(Date.parse(since))||!Number.isFinite(Date.parse(checked))||Date.parse(since)>Date.parse(checked))throw Error();
    return {name,host,port,error,since,checked,mode:mode==='demo'?'demo':'snapshot'};
  });
}
let pending=[];
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try {
    if(file.size>100000)throw Error();
    const incidents=normalize(JSON.parse(await file.text()));
    const seen=new Set();pending=[];
    for(const s of incidents){
      const key=incidentKey(s);
      if(seen.has(key)||data.tickets.some(t=>t.incident&&incidentKey(t.incident)===key&&
        (!t.resolved||Date.parse(s.since)<=Date.parse(t.incident.checked))))continue;
      seen.add(key);pending.push(s);
    }
    $('origin').textContent=`${incidents[0].mode==='demo'?'Simulated data':'Imported readings'} · ${pending.length} new · ${incidents.length-pending.length} duplicates skipped`;
    $('incidents').replaceChildren(...pending.map(s=>node('li',`${s.name} · ${s.host}:${s.port} · ${s.error} · ${new Date(s.checked).toLocaleString()}`)));
    $('accept').disabled=!pending.length;$('preview').showModal();
  } catch {notice('Invalid outage file. Use Export outages in LinkPulse, not the raw snapshot.',true);}
  finally {e.target.value='';}
};
$('accept').onclick=()=>{
  if(!pending.length)return;
  const created=Date.now(),start=data.tickets[0].id;
  const added=pending.map((s,i)=>({id:start+pending.length-i,subject:`${s.name} · TCP unavailable`.slice(0,100),requester:s.mode==='demo'?'LinkPulse (demo)':'LinkPulse',
    priority:'High',tier:'L1',owner:'',category:'Service outage',state:'Open',asset:'—',created,resolved:null,incident:s,
    history:[{at:created,text:`Imported ${s.host}:${s.port} · ${s.error}. Verify service availability.`}]}));
  $('search').value='';$('filter').selectedIndex=0;
  if(save({...data,tickets:[...added,...data.tickets]}))notice(`Created ${added.length} service outage ticket(s). Filter by LinkPulse to review.`);
  pending=[];$('preview').close();
};
function shiftReport(){
  const active=data.tickets.filter(t=>!t.resolved).sort(urgent),closed=data.tickets.filter(t=>t.resolved);
  const summary=`${active.length} active · ${active.filter(overdue).length} overdue · ${active.filter(soon).length} due within 1h · ${active.filter(t=>t.tier==='L2').length} at L2 · SLA met: ${closed.filter(t=>remaining(t)>=0).length}/${closed.length} resolved`;
  $('overview').textContent=summary;
  const entries=active.map(t=>`#${t.id} ${t.subject}\n${t.tier||'L1'} / ${t.owner||'Unassigned'} / ${t.priority} / ${clock(t)}\n${t.history[0].text}`);
  $('handover').textContent=entries.join('\n\n')||'No active tickets.';
  return `Deskflow · ${new Date().toLocaleString()}\n${summary}\n\n${$('handover').textContent}\n`;
}
$('report').onclick=()=>{shiftReport();$('shift').showModal();};
$('download').onclick=()=>{
  const a=node('a','');a.href=URL.createObjectURL(new Blob([shiftReport()],{type:'text/plain;charset=utf-8'}));
  a.download='deskflow-handover.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
render();setInterval(render,30000);
