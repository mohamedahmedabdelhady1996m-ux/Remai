var ROLE=document.documentElement.getAttribute('data-role')==='o'?'o':'c';
(function(){
var OWN=ROLE==='o',sb=supabase.createClient('https://rejfxlxwcdvcqpdknrik.supabase.co','sb_publishable_Fhcz_dpZveGCR8e_HRMRJA_dHQ4rMMC',{auth:{storageKey:'mr-'+ROLE}});
var ready=false,busy=0,snap={products:{},orders:{},returns:{}};
function clean(p){var c=Object.assign({},p);if(c.old){c.p=c.old;delete c.old;delete c.pct}return c}
function fail(e){console.error(e);toast('تعذر الحفظ، راجع الاتصال')}
function run(q){busy++;return q.then(function(r){busy--;if(r.error)fail(r.error);return r},function(e){busy--;fail(e)})}
function diff(tb,list){var old=snap[tb],now={},jobs=[],fresh=false;
 list.forEach(function(x){var d=tb==='products'?clean(x):x,j=JSON.stringify(d);now[x.id]=j;
  if(old[x.id]===j)return;
  if(!(x.id in old)){fresh=true;jobs.push(run(sb.from(tb).insert(tb==='orders'?{data:d}:{id:x.id,data:d})))}
  else if(OWN)jobs.push(run(sb.from(tb).update({data:d}).eq('id',x.id)))});
 Object.keys(old).forEach(function(id){if(!(id in now))jobs.push(run(sb.from(tb).delete().eq('id',id)))});
 snap[tb]=now;if(fresh&&tb==='orders')Promise.all(jobs).then(pull)}
window.save=function(){if(!ready)return;if(OWN)diff('products',P);diff('orders',O);diff('returns',R)};
async function pull(){if(busy)return;
 var a=await Promise.all(['products','orders','returns'].map(function(t){return sb.from(t).select('*').order('id',{ascending:t==='products'})}));
 if(busy||a.some(function(r){return r.error}))return;
 var seed=OWN&&!a[0].data.length;
 if(a[0].data.length)P=a[0].data.map(function(r){return r.data});
 O=a[1].data.map(function(r){return r.data});R=a[2].data.map(function(r){return r.data});
 ['products','orders','returns'].forEach(function(t,i){snap[t]={};a[i].data.forEach(function(r){snap[t][r.id]=JSON.stringify(r.data)})});
 S.nid=Math.max.apply(null,P.map(function(p){return p.id}).concat(0))+1;
 S.oid=Math.max.apply(null,O.map(function(o){return o.id}).concat(1000))+1;
 ready=true;if(seed)save();
 if(!document.activeElement||!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render()}
function start(){pull();setInterval(pull,20000);document.addEventListener('visibilitychange',function(){if(!document.hidden)pull()})}
async function isAdmin(){var r=await sb.from('admins').select('uid');return !!(r.data&&r.data.length)}
function login(){var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99999;background:#0b0906;display:flex;align-items:center;justify-content:center;padding:24px';
 d.innerHTML='<form style="width:100%;max-width:320px;display:grid;gap:12px;text-align:center;color:#e9d3a0" dir="rtl"><h2>دخول المالك</h2><input type="email" placeholder="الإيميل" required><input type="password" placeholder="كلمة السر" required><button class="btn full">دخول</button><p></p></form>';
 document.body.appendChild(d);var f=d.firstChild,i=f.querySelectorAll('input');
 i.forEach(function(x){x.style.cssText='padding:13px;border-radius:10px;border:1px solid #6b5830;background:#17130c;color:#fff;font:inherit'});
 f.onsubmit=async function(e){e.preventDefault();var r=await sb.auth.signInWithPassword({email:i[0].value,password:i[1].value});
  if(!r.error&&await isAdmin()){d.remove();start()}else{f.querySelector('p').textContent='البيانات غير صحيحة أو الحساب ليس مالكًا';sb.auth.signOut()}}}
(async function(){
 if(OWN){O=[];R=[];render()}
 var s=(await sb.auth.getSession()).data.session;
 if(OWN){if(s&&await isAdmin())start();else login()}
 else{if(!s){var r=await sb.auth.signInAnonymously();if(r.error)return fail(r.error)}O=[];R=[];start()}
})();
})();
