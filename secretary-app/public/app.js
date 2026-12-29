{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),p2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),day=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c)},plus=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return ymd(d)};
const WD='日月火水木金土',hm=d=>d.getHours()+':'+p2(d.getMinutes()),md=s=>{const d=day(s);return d.getMonth()+1+'/'+d.getDate()},https=u=>/^https:\/\//.test(u||'')?u:'',isDay=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&ymd(day(s))===s;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),yen=n=>'¥'+(Number(n)||0).toLocaleString('ja-JP');
const ST={todo:'これから',doing:'進行中',wait:'返事待ち',done:'完了'},KIND=['制作','販売','発信','事務','連絡'],REP={'':'なし',week:'毎週',month:'毎月'},OS=['入金待ち','発送待ち','発送済み'],DG=['サイト','販売','ブランド','覚え書き'];
const PRICE=7200,FEE={'本州・四国・九州':1000,'北海道・沖縄・離島':1800};
const V=[['today','今日'],['work','仕事'],['plan','予定'],['orders','注文'],['people','取引先'],['docs','資料']];
let db=null,today=ymd(new Date()),undo=null;
const D={projects:[],tasks:[],orders:[],people:[],docs:[],events:[]},ok={};
let grp='due',pf='',q='';

/* storage */
const ERR='保存できませんでした。通信を確かめて、もう一度お試しください。';
async function save(path,data,merge){if(!db){toast('いまは保存できません。開き直してください。');return false}try{const r=db.doc(path);merge?await r.update(data):await r.set(data);return true}catch(e){toast(ERR);return false}}
async function wipe(path){try{await db.doc(path).delete();return true}catch(e){toast(ERR);return false}}
const strip=({id,...r})=>r,find=(c,id)=>D[c].find(x=>x.id===id),projs=()=>D.projects.filter(p=>!p.archived).sort((a,b)=>(a.created||0)-(b.created||0)),pn=id=>find('projects',id)?.name||'';
let tt;function toast(m,u){undo=u||null;const e=$('toast');e.firstChild.textContent=m;e.lastElementChild.hidden=!u;([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(e);e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),u?7000:4500)}

/* tasks */
const st=t=>t.done?'done':t.status||'todo',open=()=>D.tasks.filter(t=>!t.done&&!find('projects',t.project)?.archived),pinned=t=>!!t.today&&t.today<=today;
const byDue=(a,b)=>(a.due||'9').localeCompare(b.due||'9')||(b.important?1:0)-(a.important?1:0)||(a.created||0)-(b.created||0);
const dueT=t=>{if(!t.due||t.done)return'';const n=Math.round((day(t.due)-day(today))/864e5);return n<0?`<span class="late">${-n}日過ぎ</span>`:n===0?'<b>今日</b>':n===1?'明日':md(t.due)};
const task=t=>`<div class="t ${t.done?'dn':''}"><button class="ck" data-a="toggle" data-id="${esc(t.id)}" aria-label="${t.done?'まだ終えていないことにする':'終える'}"></button><button class="nm" data-a="edit" data-k="task" data-id="${esc(t.id)}"><span class="${t.important?'imp':''}">${esc(t.title)}</span><small>${[esc(pn(t.project)),esc(t.kind||''),t.repeat?REP[t.repeat]:'',st(t)==='wait'&&t.who?esc(t.who)+'の返事待ち':'',t.done&&t.doneOn?md(t.doneOn)+' 完了':''].filter(Boolean).join('　')}${dueT(t)?`<span class="dm">　${dueT(t)}</span>`:''}</small></button><div class="r">${t.done?'':`<select id="st-${esc(t.id)}" data-st="${esc(t.id)}" aria-label="状態">${['todo','doing','wait'].map(s=>`<option value="${s}" ${st(t)===s?'selected':''}>${ST[s]}</option>`).join('')}</select>`}<span class="due">${dueT(t)}</span></div></div>`;
async function toggle(id){const t=find('tasks',id);if(!t)return;if(t.done)return save('tasks/'+id,{done:false,doneOn:null},1);
  let nx=null;if(t.repeat){const b=day(t.due||today),n=new Date(b);do{if(t.repeat==='week')n.setDate(n.getDate()+7);else{const k=(t.dom||b.getDate());n.setDate(1);n.setMonth(n.getMonth()+1);n.setDate(Math.min(k,new Date(n.getFullYear(),n.getMonth()+1,0).getDate()))}}while(ymd(n)<=today);nx=uid();const c=strip(t);delete c.today;if(!await save('tasks/'+nx,{...c,done:false,doneOn:null,status:'todo',due:ymd(n),dom:t.dom||b.getDate(),created:Date.now()}))return;nx=[nx,ymd(n)]}
  if(await save('tasks/'+id,{done:true,doneOn:today},1))toast(nx?`終えました。次は${md(nx[1])}に入れました。`:'終えました。',()=>{save('tasks/'+id,{done:false,doneOn:null},1);if(nx)wipe('tasks/'+nx[0])})}

/* render */
const none=m=>`<p class="msg">${m}</p>`,seg=(id,a,cur,act)=>$(id).innerHTML=a.map(([k,n])=>`<button data-a="${act}" data-k="${k}" aria-pressed="${k===cur}">${n}</button>`).join('');
const evs=s=>D.events.filter(e=>e.day===s).sort((a,b)=>(a.at||'').localeCompare(b.at||'')),mins=h=>{const[a,b]=(h||'0:0').split(':').map(Number);return a*60+b};
const evl=e=>`<button data-a="edit" data-k="event" data-id="${esc(e.id)}">${esc(e.title)}</button>`;
function free(){const d=new Date();let c=Math.max(540,Math.min(1260,d.getHours()*60+d.getMinutes())),f=0;for(const e of evs(today)){const a=mins(e.at),z=a+(+e.len||60);if(a>=1260||z<=c)continue;if(a>c)f+=a-c;c=Math.max(c,z)}f+=Math.max(0,1260-c);return f<1?'':`21時まで空き${f>=60?Math.floor(f/60)+'時間':''}${f%60?f%60+'分':''}`}
const todays=()=>open().filter(t=>st(t)!=='wait'&&(pinned(t)||(t.due&&t.due<=today))).sort(byDue);
function render(){
  const d=new Date(),o=open(),tl=todays(),w=o.filter(t=>st(t)==='wait'),po=D.orders.filter(x=>x.status!=='発送済み'),wk=plus(today,-((d.getDay()+6)%7)),dw=D.tasks.filter(t=>t.done&&(t.doneOn||'')>=wk).length;
  $('dd').textContent=d.getDate();$('dm').innerHTML=`${d.getFullYear()}年${d.getMonth()+1}月<br>${WD[d.getDay()]}曜日`;
  const cnt={work:o.length,orders:po.length};$('nav').innerHTML=V.map(([k,n])=>`<a href="#${k}" ${cur()===k?'aria-current="page"':''}>${n}${cnt[k]?`<sup>${cnt[k]}</sup>`:''}</a>`).join('');
  $('tabs').innerHTML=[...V.slice(0,4),['more','ほか']].map(([k,n])=>`<a href="#${k}" ${cur()===k||(k==='more'&&V.slice(4).some(v=>v[0]===cur()))?'aria-current="page"':''}>${n}</a>`).join('');
  $('menu').innerHTML=V.slice(4).map(([k,n])=>`<a href="#${k}">${n}<span class="num">${cnt[k]||''}</span></a>`).join('');
  const ev=evs(today),late=o.filter(t=>t.due&&t.due<today).length,nx=o.filter(t=>t.due>today&&t.due<=plus(today,3)).sort(byDue)[0];
  if(ok.tasks)$('lead').textContent=[ev.length?`今日の予定は${ev.length}件です。`:'今日は予定がありません。',tl.length?`手をつける仕事が${tl.length}件${late?`、うち${late}件は期日を過ぎています`:'あります'}。`:'今日が期日の仕事はありません。',nx?`次の期日は${md(nx.due)}の「${nx.title}」です。`:''].join('');
  $('stats').innerHTML=[['work',tl.length,'今日の仕事'],['work',w.length,'返事待ち'],['orders',po.length,'届けていない注文'],['work',dw,'今週終えた仕事']].map(([k,n,l])=>`<a href="#${k}"><span class="num">${n}</span>${l}</a>`).join('');
  if(ok.tasks)$('tl').innerHTML=tl.map(task).join('')||none('今日の仕事はまだありません。仕事を開いて「今日やる」に印をつけると、ここに並びます。');
  $('te').innerHTML=ev.map(e=>`<div class="ev"><time>${esc(e.at)}</time><div>${evl(e)}</div></div>`).join('')||none('予定はありません。');$('free').textContent=free();
  const care=[...w.map(t=>[t.who||'返事待ち',t.title,'task',t.id]),...po.map(x=>[x.status,`${x.name} 様　${x.qty||1}本`,'order',x.id]),...D.people.filter(p=>p.next&&p.next<=plus(today,2)).map(p=>['連絡 '+md(p.next),p.name,'person',p.id]),...o.filter(t=>t.due>today&&t.due<=plus(today,7)).sort(byDue).map(t=>[md(t.due)+'まで',t.title,'task',t.id])].slice(0,9);
  $('tw').innerHTML=care.map(([a,t,k,id])=>`<button class="ev" style="width:100%;grid-template-columns:92px minmax(0,1fr)" data-a="edit" data-k="${k}" data-id="${esc(id)}"><time>${esc(a)}</time><span>${esc(t)}</span></button>`).join('')||none('一週間以内の期日も、返事待ちもありません。');
  work();plan();
  const m=today.slice(0,7),om=D.orders.filter(x=>(x.date||'').startsWith(m));$('ost').innerHTML=[[OS[0],D.orders.filter(x=>x.status===OS[0]).length],[OS[1],D.orders.filter(x=>x.status===OS[1]).length],['今月の本数',om.reduce((s,x)=>s+(+x.qty||0),0)],['今月の金額',yen(om.reduce((s,x)=>s+(+x.amount||0),0))]].map(([l,n])=>`<a><span class="num">${n}</span>${l}</a>`).join('');
  $('ol').innerHTML=[...D.orders].sort((a,b)=>OS.indexOf(a.status)-OS.indexOf(b.status)||(b.date||'').localeCompare(a.date||'')).map(x=>`<div class="tb o"><span class="soft">${x.date?md(x.date):''}　${esc(x.pay)}</span><button data-a="edit" data-k="order" data-id="${esc(x.id)}">${esc(x.name)} 様　${esc(x.qty)}本</button><span class="small soft x">${esc(x.region)}</span><span class="num x">${yen(x.amount)}</span><select id="os-${esc(x.id)}" data-os="${esc(x.id)}" aria-label="注文の状態">${OS.map(s=>`<option ${s===x.status?'selected':''}>${s}</option>`).join('')}</select></div>`).join('')||none('まだ注文の記録はありません。銀行振込やメールの注文を記すと、入金待ちから発送済みまで追えます。');
  $('pl').innerHTML=[...D.people].sort((a,b)=>(a.next||'9').localeCompare(b.next||'9')).map(p=>`<div class="tb p"><button data-a="edit" data-k="person" data-id="${esc(p.id)}"><b>${esc(p.name)}</b>${p.org?`<br><span class="small soft">${esc(p.org)}</span>`:''}</button><span>${esc(p.role)}</span><span class="small soft">${esc(p.note)}</span><span class="small">${p.next?`<span class="${p.next<today?'late':''}">${md(p.next)} に連絡</span>`:''}</span></div>`).join('')||none('取引先はまだありません。');
  $('dl').innerHTML=DG.map(g=>{const a=D.docs.filter(x=>(x.group||DG[3])===g);return a.length?`<div class="sec"><div class="hd"><h3>${g}</h3></div>${a.map(x=>{const u=https(x.url);return`<div class="tb d">${u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(x.title)}</a>`:`<span>${esc(x.title)}</span>`}<span class="small soft" style="white-space:pre-line">${esc(x.note)}</span><button class="lk" data-a="edit" data-k="doc" data-id="${esc(x.id)}">直す</button></div>`}).join('')}</div>`:''}).join('')||none('資料はまだありません。よく開くページや、忘れたくないことを置けます。');
}
function work(){if(!ok.tasks)return;const all=D.tasks;$('projs').innerHTML=projs().map(p=>{const a=all.filter(t=>t.project===p.id),k=a.filter(t=>t.done).length;return`<button data-a="pf" data-k="${esc(p.id)}" aria-pressed="${pf===p.id}"><span class="num">${k}/${a.length}</span>${esc(p.name)}<i style="--p:${a.length?k/a.length*100:0}%"></i></button>`}).join('')+`<button class="lk" data-a="new" data-k="project" style="align-self:end">プロジェクトを足す</button>`;
  seg('grp',[['due','期日'],['status','状態'],['kind','種類'],['project','プロジェクト'],['done','終えた仕事']],grp,'grp');
  const hit=t=>(!pf||t.project===pf)&&(!q||(t.title+(t.note||'')+(t.who||'')+pn(t.project)).toLowerCase().includes(q.toLowerCase()));let g;const o=open().filter(hit).sort(byDue),end=plus(today,(7-day(today).getDay())%7);
  if(grp==='done')g=[['終えた仕事',all.filter(t=>t.done&&hit(t)).sort((a,b)=>(b.doneOn||'').localeCompare(a.doneOn||'')).slice(0,150)]];
  else if(grp==='status')g=['doing','todo','wait'].map(s=>[ST[s],o.filter(t=>st(t)===s)]);
  else if(grp==='kind')g=[...KIND,''].map(k=>[k||'種類なし',o.filter(t=>(t.kind||'')===k)]);
  else if(grp==='project')g=projs().map(p=>[p.name,o.filter(t=>t.project===p.id)]);
  else g=[['期日を過ぎた',o.filter(t=>t.due&&t.due<today)],['今日',o.filter(t=>t.due===today)],['今週',o.filter(t=>t.due>today&&t.due<=end)],['それ以降',o.filter(t=>t.due>end)],['期日なし',o.filter(t=>!t.due)]];
  g=g.filter(x=>x[1].length);$('wl').innerHTML=(pf?`<div class="row" style="margin-bottom:14px"><button class="lk" data-a="edit" data-k="project" data-id="${esc(pf)}">「${esc(pn(pf))}」を直す</button><button class="lk" data-a="pf" data-k="">すべてを見る</button></div>`:'')+(g.map(([n,a])=>`<div class="sec"><div class="hd"><h3>${esc(n)}<span>${a.length}</span></h3></div>${a.map(task).join('')}</div>`).join('')||none(q?'見つかりませんでした。':'仕事はありません。'))}
function plan(){let h='';for(let i=0;i<14;i++){const s=plus(today,i),d=day(s);h+=`<div class="${i?'':'now'}"><div class="num">${d.getDate()}<small>${WD[d.getDay()]}</small></div>${evs(s).map(e=>`<p><span>${esc(e.at)}</span>${evl(e)}</p>`).join('')}${open().filter(t=>t.due===s).map(t=>`<p><span>期日</span><button data-a="edit" data-k="task" data-id="${esc(t.id)}">${esc(t.title)}</button></p>`).join('')}</div>`}$('cal').innerHTML=`<div class="cal">${h}</div>`}
/* forms */
const opt=a=>a.map(x=>Array.isArray(x)?x:[x,x]);
const F={task:{c:'tasks',n:'仕事',f:()=>[['title','内容','text',{req:1,w:1}],['project','プロジェクト','select',{o:projs().map(p=>[p.id,p.name])}],['kind','種類','select',{o:[['','選ばない'],...KIND]}],['status','状態','select',{o:[['todo',ST.todo],['doing',ST.doing],['wait',ST.wait]]}],['who','誰の返事待ちか','text'],['due','期日','date'],['repeat','くり返し','select',{o:Object.entries(REP)}],['important','重要','check'],['pin','今日やる','check'],['note','覚え書き','area',{w:1}]]},
 order:{c:'orders',n:'注文',f:()=>[['name','お名前','text',{req:1}],['date','注文日','date'],['qty','本数','number'],['region','届け先の地域','select',{o:Object.keys(FEE)}],['amount','金額（送料込み）','number'],['pay','支払い','select',{o:['銀行振込','Square','そのほか']}],['status','状態','select',{o:OS}],['ship','送り状番号','text'],['note','届け先、覚え書き','area',{w:1}]],d:()=>({date:today,qty:1,region:Object.keys(FEE)[0],amount:PRICE+1000,pay:'銀行振込',status:OS[0]})},
 person:{c:'people',n:'取引先',f:()=>[['name','名前','text',{req:1}],['org','所属','text'],['role','関わり','text'],['next','次に連絡する日','date'],['mail','メール','email',{w:1}],['note','覚え書き','area',{w:1}]]},
 doc:{c:'docs',n:'資料',f:()=>[['title','題','text',{req:1,w:1}],['url','リンク（httpsから）','url',{w:1}],['group','分類','select',{o:DG}],['note','覚え書き','area',{w:1}]]},
 project:{c:'projects',n:'プロジェクト',f:()=>[['name','名前','text',{req:1,w:1}],['note','何のためか','text',{w:1}]]},
 event:{c:'events',n:'予定',f:()=>[['title','題','text',{req:1,w:1}],['day','日','date',{req:1}],['at','始まり','time',{req:1}],['len','長さ','select',{o:[['30','30分'],['60','1時間'],['90','1時間半'],['120','2時間'],['180','3時間']]}]],d:()=>({day:today,at:p2(Math.min(23,new Date().getHours()+1))+':00',len:'60'})}};
let C=null;
function form(k,id,v){const S=F[k],x=id?find(S.c,id):null;if(id&&!x)return;v={...(S.d?.()||{}),...(x||{}),...(v||{})};if(k==='task'){v.pin=x?pinned(x):!!v.pin;v.status=v.status||'todo';if(!v.project)v.project=pf||projs()[0]?.id}C={k,id,x};
  $('fh').textContent=S.n;$('fb').innerHTML=S.f().map(([n,l,t,o={}])=>{const i=`id="f-${n}"`,r=o.req?'required':'';return t==='check'?`<label class="c"><input type="checkbox" ${i}>${l}</label>`:`<label class="${o.w?'w':''}">${l}${t==='select'?`<select ${i}>${opt(o.o).map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('')}</select>`:t==='area'?`<textarea ${i} rows="${o.r||3}" maxlength="4000"></textarea>`:`<input ${i} type="${t}" ${r} ${t==='number'?'min="0"':'maxlength="300"'} autocomplete="off">`}</label>`}).join('');
  for(const[n,,t]of S.f()){const e=$('f-'+n);if(t==='check')e.checked=!!v[n];else e.value=v[n]??(t==='select'?e.options[0]?.value??'':'')}
  $('fm').innerHTML=https(v.link)?`<a href="${esc(v.link)}" target="_blank" rel="noopener">元のメールや記事を開く</a>`:'';C.link=v.link;
  $('fa').innerHTML=`<button class="btn fill" id="fgo">保存</button>${k==='task'?'<button type="button" class="btn" data-a="tocal">予定に入れる</button>':''}${id?'<button type="button" class="lk" data-a="del">削除</button>':''}`;if(!$('fd').open)$('fd').showModal()}
const vals=()=>Object.fromEntries(F[C.k].f().map(([n,,t])=>{const e=$('f-'+n);return[n,t==='check'?e.checked:t==='number'?Number(e.value)||0:e.value.trim()]}));
$('ff').oninput=e=>{if(C.k==='order'&&(e.target.id==='f-qty'||e.target.id==='f-region'))$('f-amount').value=PRICE*(+$('f-qty').value||0)+(FEE[$('f-region').value]||0)};
$('ff').onsubmit=async e=>{e.preventDefault();const b=$('fgo'),{k,id,x}=C;if(b.disabled)return;b.disabled=true;const v=vals();let r;
    {if(k==='task'){v.today=v.pin?(x&&pinned(x)?x.today:today):null;delete v.pin;if(v.due!==x?.due)v.dom=v.due?day(v.due).getDate():null;if(!v.project){toast('先にプロジェクトをひとつ足してください。');b.disabled=false;return}if(C.link)v.link=C.link}
    if(k==='doc'&&v.url&&!https(v.url)){$('fm').textContent='リンクは https:// から書いてください。';b.disabled=false;return}
    r=await save(F[k].c+'/'+(id||uid()),id?v:{...v,created:Date.now(),...(k==='task'?{done:false}:{}),},!!id)}
  b.disabled=false;if(r){$('fd').close();toast('保存しました。')}};

/* actions */
const A={toggle:b=>toggle(b.dataset.id),edit:b=>form(b.dataset.k,b.dataset.id),new:b=>form(b.dataset.k),close:b=>b.closest('dialog').close(),undo:()=>{undo?.();$('toast').classList.remove('on')},
 grp:b=>{grp=b.dataset.k;work()},pf:b=>{pf=pf===b.dataset.k?'':b.dataset.k;work()},out:()=>yl.out(),
  tocal:()=>{const v=vals();form('event',null,{title:v.title,...(v.due?{day:v.due}:{})})},
 del:async()=>{const{k,id,x}=C,c=F[k].c;if(k==='project'){if(await save('projects/'+id,{archived:true},1)){pf='';$('fd').close();toast('プロジェクトをしまいました。',()=>save('projects/'+id,{archived:false},1))}}else if(await wipe(c+'/'+id)){$('fd').close();toast('削除しました。',()=>save(c+'/'+id,strip(x)))}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b);else if(e.target.matches?.('dialog'))e.target.close()});
document.addEventListener('change',e=>{const s=e.target.dataset;if(s.st)save('tasks/'+s.st,{status:e.target.value},1);if(s.os)save('orders/'+s.os,{status:e.target.value},1).then(k=>k&&toast('注文の状態を変えました。'))});
$('q').oninput=e=>{q=e.target.value;work()};
const cur=()=>{const h=location.hash.slice(1);return h==='more'||V.some(v=>v[0]===h)?h:'today'};
function route(){document.body.dataset.v=cur();render();scrollTo(0,0)}addEventListener('hashchange',route);route();
setInterval(()=>{const n=ymd(new Date());if(n!==today){today=n;render()}else $('free').textContent=free()},3e4);

/* sign in, then load */
yl.start(d=>{db=d;$('login').hidden=!!d;if(!d){for(const c of Object.keys(D)){D[c]=[];delete ok[c]}document.querySelectorAll('dialog[open]').forEach(x=>x.close());render();return}
  for(const c of Object.keys(D))d.collection(c).onSnapshot(s=>{D[c]=s.docs.map(x=>({...x.data(),id:x.id}));ok[c]=1;render()})});
}
