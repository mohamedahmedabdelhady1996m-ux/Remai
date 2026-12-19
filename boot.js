/* REMAI boot — first render, creative entrance, offline support */
(function(){
var d=document,own=d.documentElement.getAttribute('data-role')==='o',en=lang==='en';
var sv0=save,tm;save=function(){clearTimeout(tm);tm=setTimeout(sv0,600)};addEventListener('pagehide',sv0);
render();
var s=$('spl');if(!s)return;
var seen=0;try{seen=sessionStorage.getItem('rm_seen')}catch(e){}
function go(){if(go.done)return;go.done=1;try{sessionStorage.setItem('rm_seen','1')}catch(e){}s.classList.add('out');setTimeout(function(){s.remove()},1000)}
if(seen){s.style.transition='opacity .35s';go();return}
var TG=en?['For every woman & girl','Fashion · Accessories · Beauty','A touch that makes the difference']:['لكل ستّ وبنت','أزياء · إكسسوارات · جمال','بلمسة تفرق'];
var CH=en?['Clothing','Accessories','Shoes','Beauty']:['ملابس','إكسسوارات','أحذية','جمال'];
s.querySelector('.tg').innerHTML=TG.map(function(t){return '<b>'+t+'</b>'}).join('');
s.querySelector('.chips').innerHTML=own?'':CH.map(function(c){return '<i>'+c+'</i>'}).join('');
var eb=$('eb'),bar=s.querySelector('.ep em i'),pc=$('epc'),ep=s.querySelector('.ep');
eb.textContent=own?(en?'Enter dashboard':'ادخل لوحة التحكم'):(en?'Enter REMAI':'ادخلي عالم ريماي');
var wm=s.querySelector('.wm');wm.innerHTML='REMAI'.split('').map(function(c,i){return '<span style="animation-delay:'+(1+i*.11)+'s">'+c+'</span>'}).join('');
var C=['#ff9a1f','#ff2a9b','#8a3ffc','#1aa3ff'],h='';
for(var i=0;i<22;i++){var z=2+Math.random()*3.5,c=C[i%4];h+='<span class="d" style="left:'+Math.random()*100+'%;width:'+z+'px;height:'+z+'px;background:'+c+';box-shadow:0 0 10px 2px '+c+';--dx:'+((Math.random()-.5)*120)+'px;animation-duration:'+(5+Math.random()*7)+'s;animation-delay:'+Math.random()*4+'s"></span>'}
s.insertAdjacentHTML('beforeend',h);
var t0=performance.now();(function tk(n){var k=Math.min((n-t0)/2300,1);bar.style.transform='scaleX('+k+')';pc.textContent=Math.round(100*(1-Math.pow(1-k,2.4)))+'%';if(k<1)requestAnimationFrame(tk);else{ep.classList.add('off');eb.classList.add('on');setTimeout(go,2200)}})(t0);
eb.onclick=go;s.addEventListener('click',function(e){if(eb.classList.contains('on')&&!e.target.closest('.eb'))go()});
})();
if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
