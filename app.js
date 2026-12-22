'use strict';
const $ = id => document.getElementById(id);
const key = 'deskflow.workspace.v1';
const hours = {High:4, Normal:12, Low:24};
const editor = $('editor');
const input = name => editor.elements.namedItem(name);
let editing;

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
    return {id:105-i,subject,requester,asset,priority,state,owner,created,resolved,history:[{at:resolved||created,text:note}]};
  });
  return {assets,tickets};
}
let data = sample();
try { data = JSON.parse(localStorage.getItem(key)) || data; }
catch { $('message').textContent='Storage unavailable. Please enable browser storage.'; }
function save(next) {
  try { localStorage.setItem(key,JSON.stringify(next)); }
  catch { $('message').textContent='Unable to save changes. Check available storage.'; return false; }
  data=next; render(); return true;
}
function node(tag,text,cls='') {
  const el=document.createElement(tag); el.textContent=text; el.className=cls; return el;
}
function remaining(t) { return t.created+hours[t.priority]*3600000-(t.resolved??Date.now()); }
function overdue(t) { return !t.resolved && remaining(t)<0; }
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
  for(const t of tickets) {
    if(filter!=='All tickets' && (filter==='Overdue'?!overdue(t):filter!==t.state)) continue;
    if(![t.subject,t.requester,t.asset,t.owner,'#'+t.id].join(' ').toLowerCase().includes(q)) continue;
    const tr=node('tr',''), title=node('td',''), status=node('td','');
    const open=node('button',t.subject); open.onclick=()=>edit(t);
    title.append(open,node('span',`#${t.id} · ${t.requester}`));
    status.append(node('b',t.state,'pill '+t.state.toLowerCase()));
    tr.append(title,node('td',t.asset),node('td',t.priority,t.priority==='High'?'late':''),status,node('td',t.owner||'Unassigned'),node('td',clock(t),remaining(t)<0?'late':''));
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
  if(ticket) for(const field of ['subject','requester','asset','owner','priority','state']) input(field).value=ticket[field];
  $('history').replaceChildren(...(ticket?.history||[]).map(e=>node('li',`${new Date(e.at).toLocaleString()} · ${e.text}`)));
  $('ticket').showModal();
}
editor.onsubmit=e=>{
  e.preventDefault();
  const {note,...fields}=Object.fromEntries([...new FormData(editor)].map(([k,v])=>[k,v.trim()]));
  if(fields.state!=='Open'&&!fields.owner) { $('error').textContent='Assign an owner first.'; return; }
  if(fields.state==='Resolved'&&!editing?.resolved&&!note) { $('error').textContent='Add a resolution note before closing.'; return; }
  const at=Date.now();
  const old=editing||{id:data.tickets[0].id+1,created:at,history:[]};
  const changes=Object.keys(fields).filter(k=>fields[k]!==old[k]).map(k=>`${k}: ${fields[k]||'—'}`);
  const text=[...changes,note].filter(Boolean).join(' · ');
  const record={...old,...fields,resolved:fields.state==='Resolved'?(old.resolved||at):null,
    history:text?[{at,text},...old.history]:old.history};
  const tickets=editing?data.tickets.map(t=>t.id===record.id?record:t):[record,...data.tickets];
  if(save({...data,tickets})) $('ticket').close();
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
$('reset').onclick=()=>{if(confirm('Replace all local tickets and assets with sample data?')){ $('search').value='';$('filter').selectedIndex=0;save(sample()); }};
$('filter').onchange=$('search').oninput=render;
render();setInterval(render,30000);
