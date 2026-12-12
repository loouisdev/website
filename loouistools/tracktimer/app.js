(() => {
  'use strict';
  const $=s=>document.querySelector(s);let running=false,startAt=0,elapsed=0,raf,lastLap=0,laps=[];
  const fmt=ms=>{const s=ms/1000,m=Math.floor(s/60),r=s-m*60;return `${String(m).padStart(2,'0')}:${r.toFixed(1).padStart(4,'0')}`};
  const tick=()=>{if(running){elapsed=performance.now()-startAt;$('#timer').textContent=fmt(elapsed);raf=requestAnimationFrame(tick)}};
  function render(){const root=$('#laps');root.replaceChildren();if(!laps.length){const p=document.createElement('p');p.className='muted';p.textContent='Les tours apparaîtront ici.';root.append(p);$('#summary').textContent='0 tour';return}const best=Math.min(...laps.map(x=>x.split));laps.forEach((x,i)=>{const row=document.createElement('div');row.className='lap';const num=document.createElement('strong'),split=document.createElement('span'),total=document.createElement('span');num.textContent=`#${i+1}`;split.textContent=`${fmt(x.split)}${x.split===best?' · meilleur':''}`;total.textContent=fmt(x.total);row.append(num,split,total);root.append(row)});const d=+$('#lapDist').value*laps.length;$('#summary').textContent=`${laps.length} tour${laps.length>1?'s':''} · ${d} m`}
  $('#start').onclick=()=>{if(!running){running=true;startAt=performance.now()-elapsed;$('#start').textContent='Pause';$('#lap').disabled=false;tick()}else{running=false;cancelAnimationFrame(raf);$('#start').textContent='Reprendre'}};
  $('#lap').onclick=()=>{if(!running)return;const total=elapsed,split=total-lastLap;lastLap=total;laps.push({split,total});render()};
  $('#reset').onclick=()=>{running=false;cancelAnimationFrame(raf);startAt=0;elapsed=0;lastLap=0;laps=[];$('#timer').textContent='00:00.0';$('#start').textContent='Démarrer';$('#lap').disabled=true;render()};
})();
