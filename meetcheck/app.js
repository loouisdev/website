(() => {
  'use strict';
  const $=s=>document.querySelector(s),common=['Licence / document requis','Dossard ou confirmation d’inscription','Tenue de compétition','Chaussures de compétition','Épingles / porte-dossard','Gourde','Collation','Vêtements chauds pour attendre','Heure et lieu de la chambre d’appel','Plan de l’échauffement','Heure exacte de l’épreuve'],extra={sprint:['Pointes sprint','Blocs si nécessaire'],middle:['Pointes demi-fond','Chronos de passage'],distance:['Chaussures ou pointes adaptées','Ravitaillement si utile'],hurdles:['Pointes','Hauteur et espacement des haies'],jumps:['Pointes','Repères d’élan']},key='meetcheck:v1';let items=[];const extras={sprint:['Épingles de rechange','Maillot du club','Matériel de départ si nécessaire'],middle:['Pointes adaptées à la distance','Chronos de passage notés','Couche chaude après la course'],distance:['Chaussures de rechange','Ravitaillement prévu','Protection contre la météo'],hurdles:['Vérifier les consignes des haies','Pointes adaptées'],jumps:['Vérifier les marques d’élan','Pointes adaptées']};
  function timeline(){
    const timeParts=$('#startTime').value.split(':').map(Number);
    if(timeParts.length!==2||timeParts.some(n=>!Number.isFinite(n))){$('#timeline').textContent='Renseigne une heure d’épreuve valide.';return}
    const startMinutes=timeParts[0]*60+timeParts[1];
    const number=(id,fallback,min,max)=>{const raw=$(id)?.value;const value=raw===''||raw==null?fallback:Number(raw);return Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):fallback};
    const travel=number('#travelDuration',30,0,600);
    const buffer=number('#travelBuffer',15,0,180);
    const arrivalLead=number('#arrivalLead',120,45,360);
    const format=value=>{const day=Math.floor(value/1440),minute=((value%1440)+1440)%1440;const clock=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');return clock+(day<0?' · veille':day>0?' · lendemain':'')};
    const warmupDuration=Math.min(40,Math.max(10,arrivalLead-35));
    const warmupStart=startMinutes-35-warmupDuration;
    const steps=[
      [startMinutes-arrivalLead-travel-buffer,'Départ de la maison'],
      [startMinutes-arrivalLead,'Arrivée au stade'],
      [warmupStart,'Début de l’échauffement'],
      [startMinutes-35,'Derniers préparatifs / pointes'],
      [startMinutes-20,'Chambre d’appel'],
      [startMinutes,'Début de l’épreuve']
    ];
    const root=$('#timeline');root.replaceChildren();
    steps.forEach(([minute,label],index)=>{const row=document.createElement('div');row.className='plan-step';if(index===0)row.classList.add('plan-step-departure');const time=document.createElement('b'),text=document.createElement('span');time.textContent=format(minute);text.textContent=label;row.append(time,text);root.append(row)});
    const note=document.createElement('p');note.className='muted';note.style.cssText='font-size:12px;line-height:1.5;margin:12px 0 0';note.textContent='Calcul : arrivée '+arrivalLead+' min avant l’épreuve · trajet '+travel+' min · marge de sécurité '+buffer+' min. Les horaires d’échauffement sont des repères à adapter aux consignes de l’organisateur et de ton entraîneur.';root.append(note);
  }
  function render(){let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}const root=$('#list');root.replaceChildren();items.forEach(text=>{const label=document.createElement('label');label.className=`sport-check${saved[text]?' done':''}`;const input=document.createElement('input');input.type='checkbox';input.dataset.name=text;input.checked=!!saved[text];const span=document.createElement('span'),strong=document.createElement('strong');strong.textContent=text;span.append(strong);label.append(input,span);root.append(label)});const boxes=[...root.querySelectorAll('input')],done=boxes.filter(x=>x.checked).length;$('#count').textContent=`${done}/${boxes.length}`;$('#bar').style.width=`${boxes.length?done/boxes.length*100:0}%`;timeline()}
  $('#build').onclick=()=>{items=[...common,...(extra[$('#discipline').value]||[]),...(extras[$('#discipline').value]||[])];render()};['#startTime','#travelDuration','#travelBuffer','#arrivalLead'].forEach(selector=>$(selector).addEventListener('input',timeline));document.addEventListener('change',e=>{if(!e.target.matches('.sport-check input'))return;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}saved[e.target.dataset.name]=e.target.checked;localStorage.setItem(key,JSON.stringify(saved));render()});items=[...common,...extra.middle,...extras.middle];render();
})();
