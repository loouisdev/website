(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const fmt=s=>{s=Math.round(s*10)/10;const m=Math.floor(s/60),r=s-m*60;return m?`${m}:${r.toFixed(r<10?1:0).padStart(r<10?4:2,'0')}`:`${r.toFixed(1)} s`};
  const parse=t=>{const a=t.trim().replace(',','.').split(':').map(Number);if(a.some(Number.isNaN)||a.length>3)return NaN;if(a.length===3)return a[0]*3600+a[1]*60+a[2];if(a.length===2)return a[0]*60+a[1];return a[0]};
  $('#form').addEventListener('submit',e=>{e.preventDefault();const d=+$('#distance').value,t=parse($('#time').value);if(!t||t<=0||t>86400)return;const pace=t/(d/1000),speed=(d/1000)/(t/3600),lap=t*(400/d);$('#sTime').textContent=fmt(t);$('#pace').textContent=fmt(pace);$('#speed').textContent=`${speed.toFixed(2)} km/h`;$('#lap400').textContent=fmt(lap);const marks=[100,200,400,800,1000,1200,1600,2000,3000,5000].filter(x=>x<d);const root=$('#splits');root.replaceChildren();[...new Set([...marks,d])].sort((a,b)=>a-b).forEach(m=>{const row=document.createElement('div');row.className='sport-row';const strong=document.createElement('strong'),span=document.createElement('span');strong.textContent=m>=1000?`${m/1000} km`:`${m} m`;span.textContent=fmt(t*m/d);row.append(strong,span);root.append(row)});$('#result').hidden=false});
})();
