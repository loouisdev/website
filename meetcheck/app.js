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
      [startMinutes-arrivalLead,'Arrivée au stade'],
      [warmupStart,'Début de l’échauffement'],
      [startMinutes-35,'Derniers préparatifs / pointes'],
      [startMinutes-20,'Chambre d’appel'],
      [startMinutes,'Début de l’épreuve']
    ];
    const root=$('#timeline');root.replaceChildren();
    steps.forEach(([minute,label],index)=>{const row=document.createElement('div');row.className='plan-step';const time=document.createElement('b'),text=document.createElement('span');time.textContent=format(minute);text.textContent=label;row.append(time,text);root.append(row)});
    const note=document.createElement('p');note.className='muted';note.style.cssText='font-size:12px;line-height:1.5;margin:12px 0 0';note.textContent='Calcul : arrivée '+arrivalLead+' min avant l’épreuve · trajet '+travel+' min · marge de sécurité '+buffer+' min. Les horaires d’échauffement sont des repères à adapter aux consignes de l’organisateur et de ton entraîneur.';root.append(note);
  }
  function render(){let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}const root=$('#list');root.replaceChildren();items.forEach(text=>{const label=document.createElement('label');label.className=`sport-check${saved[text]?' done':''}`;const input=document.createElement('input');input.type='checkbox';input.dataset.name=text;input.checked=!!saved[text];const span=document.createElement('span'),strong=document.createElement('strong');strong.textContent=text;span.append(strong);label.append(input,span);root.append(label)});const boxes=[...root.querySelectorAll('input')],done=boxes.filter(x=>x.checked).length;$('#count').textContent=`${done}/${boxes.length}`;$('#bar').style.width=`${boxes.length?done/boxes.length*100:0}%`;timeline()}

  const coachKey='meetcheck:coach-items:v1';
  let coachItems=[];
  function saveCoachItems(){
    try{localStorage.setItem(coachKey,JSON.stringify(coachItems))}catch(error){console.warn('Sauvegarde de la checklist coach impossible.',error)}
  }
  function renderCoachItems(){
    const root=$('#coachChecklistEditor');
    if(!root)return;
    root.replaceChildren();
    const included=coachItems.filter(item=>item.included).length;
    $('#coachItemCount').textContent=included+' / '+coachItems.length+' éléments';
    coachItems.forEach((item,index)=>{
      const row=document.createElement('div');row.className='coach-editor-row';
      const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=!!item.included;enabled.setAttribute('aria-label','Inclure cet élément dans le PNG');
      enabled.addEventListener('change',()=>{item.included=enabled.checked;saveCoachItems();$('#coachItemCount').textContent=coachItems.filter(entry=>entry.included).length+' / '+coachItems.length+' éléments'});
      const label=document.createElement('input');label.type='text';label.maxLength=100;label.value=item.label;label.setAttribute('aria-label','Modifier le texte de la consigne');
      label.addEventListener('input',()=>{item.label=label.value;saveCoachItems()});
      const remove=document.createElement('button');remove.type='button';remove.className='coach-remove-item';remove.textContent='×';remove.title='Supprimer cette consigne';remove.setAttribute('aria-label','Supprimer '+item.label);
      remove.addEventListener('click',()=>{coachItems.splice(index,1);saveCoachItems();renderCoachItems()});
      row.append(enabled,label,remove);root.append(row);
    });
  }
  function resetCoachItems(){
    coachItems=items.map(label=>({label,included:true}));
    saveCoachItems();renderCoachItems();
  }
  function buildChecklist(){
    items=[...common,...(extra[$('#discipline').value]||[]),...(extras[$('#discipline').value]||[])];
    render();resetCoachItems();
  }
  function addCoachItem(){
    const field=$('#coachNewItem'),label=field.value.trim();
    if(!label){$('#exportStatus').textContent='Écris une consigne avant de l’ajouter.';field.focus();return}
    if(coachItems.length>=80){$('#exportStatus').textContent='La checklist peut contenir au maximum 80 éléments.';return}
    coachItems.push({label,included:true});field.value='';saveCoachItems();renderCoachItems();$('#exportStatus').textContent='Consigne ajoutée à la checklist du coach.';
  }
  function readChecklistState(){
    try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}
  }
  function exportChecklistPng(){
    const tasks=coachItems.filter(item=>item.included&&item.label.trim()).map(item=>({label:item.label.trim()}));
    if(!tasks.length){$('#exportStatus').textContent='Sélectionne au moins un élément dans la checklist du coach.';return}
    const saved=readChecklistState();
    const keepChecked=$('#includeChecked').checked;
    tasks.forEach(task=>{task.checked=keepChecked&&!!saved[task.label]});
    const done=tasks.filter(task=>task.checked).length;
    const disciplineLabels={sprint:'Sprint',middle:'Demi-fond',distance:'Fond',hurdles:'Haies',jumps:'Sauts'};
    const discipline=disciplineLabels[$('#discipline').value]||'Athlétisme';
    const athlete=$('#athleteName').value.trim()||'Athlète';
    const coach=$('#coachName').value.trim();
    const team=$('#teamName').value.trim();
    const competition=$('#competitionName').value.trim()||'Compétition d’athlétisme';
    const eventName=$('#coachEvent').value.trim();
    const noteText=$('#coachNote').value.trim();
    const dateValue=$('#competitionDate').value;
    const dateLabel=dateValue?new Intl.DateTimeFormat('fr-BE',{day:'numeric',month:'long',year:'numeric'}).format(new Date(dateValue+'T12:00:00')):'À définir';
    const startTime=$('#startTime').value||'15:00';
    const [hour,minute]=startTime.split(':').map(Number);
    const startMinutes=hour*60+minute;
    const number=(id,fallback,min,max)=>{const raw=$(id)?.value;const value=raw===''||raw==null?fallback:Number(raw);return Number.isFinite(value)?Math.min(max,Math.max(min,Math.round(value))):fallback};
    const travel=number('#travelDuration',30,0,600);
    const buffer=number('#travelBuffer',15,0,180);
    const arrivalLead=number('#arrivalLead',120,45,360);
    const warmupDuration=Math.min(40,Math.max(10,arrivalLead-35));
    const schedule=[
      [startMinutes-arrivalLead,'Arrivée au stade'],
      [startMinutes-35-warmupDuration,'Début de l’échauffement'],
      [startMinutes-35,'Derniers préparatifs / pointes'],
      [startMinutes-20,'Chambre d’appel'],
      [startMinutes,'Début de l’épreuve']
    ];
    const formatTime=value=>{const day=Math.floor(value/1440),mins=((value%1440)+1440)%1440;const clock=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');return clock+(day<0?' · veille':day>0?' · lendemain':'')};
    const height=1200+tasks.length*66+(noteText?100:0);
    const canvas=document.createElement('canvas');
    canvas.width=1440;canvas.height=height;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Le navigateur ne permet pas de créer une image.');
    const round=(x,y,w,h,r,fill,stroke)=>{
      ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
    };
    const drawText=(value,x,y,size,color,weight='400',align='left')=>{
      ctx.font=weight+' '+size+'px '+(size>=30?'Sora, Inter':'Inter')+', "Segoe UI", Roboto, Arial, sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(String(value),x,y);
    };
    const fit=(value,max,size,weight='400')=>{
      ctx.font=weight+' '+size+'px '+(size>=30?'Sora, Inter':'Inter')+', "Segoe UI", Roboto, Arial, sans-serif';let text=String(value||'—');
      while(text.length>1&&ctx.measureText(text).width>max)text=text.slice(0,-2)+'…';
      return text;
    };
    const wrap=(value,x,y,max,size,color,weight='400',lineHeight=size*1.35,maxLines=3)=>{
      ctx.font=weight+' '+size+'px '+(size>=30?'Sora, Inter':'Inter')+', "Segoe UI", Roboto, Arial, sans-serif';ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='alphabetic';
      const words=String(value||'').split(/\s+/);let line='',lines=0;
      for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>max&&line){ctx.fillText(line,x,y+lines*lineHeight);lines++;line=word;if(lines>=maxLines-1)break}else line=test}
      const shown=lines>=maxLines-1&&words.length>0?fit(line+'…',max,size,weight):line;
      if(shown)ctx.fillText(shown,x,y+lines*lineHeight);
      return y+(lines+1)*lineHeight;
    };
    const colors={bg:'#F5FFFB',white:'#FEFDFD',ink:'#0D3B30',text:'#234C41',muted:'#4D7167',green:'#068266',mint:'#01B897',line:'#CDEEE2',pale:'#E6FCF3',header:'#D3FCF4',soft:'#F5FFFB',track:'#E6FCF3',check:'#9ABFB2'};
    ctx.fillStyle=colors.bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    round(36,36,1368,height-72,24,colors.white,colors.line);
    round(64,64,1312,190,20,colors.header,colors.line);
    drawText('Meet',88,105,34,colors.ink,'700');
    drawText('Check',170,105,34,colors.green,'700');
    drawText('ATHLÉTISME  ·  COMPÉTITION',88,146,14,colors.green,'700');
    drawText('Plan de compétition',88,204,52,colors.ink,'700');
    drawText('Checklist personnalisée pour le jour J',90,241,21,colors.muted,'400');
    let y=274;
    round(88,y,1264,214,18,colors.soft,colors.line);
    drawText('INFORMATIONS DE LA COMPÉTITION',116,y+39,15,colors.green,'700');
    const fields=[
      ['ATHLÈTE',athlete],['COACH',coach||'—'],
      ['CLUB / ÉQUIPE',team||'—'],['COMPÉTITION',competition],
      ['DATE',dateLabel],['DISCIPLINE',discipline],
      ['ÉPREUVE',eventName||discipline],['HEURE DE L’ÉPREUVE',startTime]
    ];
    fields.forEach((field,index)=>{
      const col=index%2,row=Math.floor(index/2),x=116+col*610,fy=y+83+row*36;
      drawText(field[0],x,fy,12,colors.muted,'700');
      drawText(fit(field[1],510,18,'700'),x+174,fy,18,colors.ink,'700');
    });
    y+=250;
    drawText('CHECKLIST À PRÉPARER',88,y,18,colors.green,'700');
    drawText(done+'/'+tasks.length+' éléments cochés',1350,y,16,colors.muted,'700','right');
    y+=27;
    round(88,y,1264,9,5,colors.track);
    if(done)round(88,y,1264*done/tasks.length,9,5,colors.green);
    y+=28;
    tasks.forEach(task=>{
      round(88,y,1264,56,12,colors.white,colors.line);
      round(108,y+14,28,28,6,task.checked?colors.green:colors.white,task.checked?colors.green:'#9aabc0');
      if(task.checked){ctx.strokeStyle=colors.white;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(115,y+28);ctx.lineTo(122,y+34);ctx.lineTo(131,y+21);ctx.stroke()}
      drawText(fit(task.label,1150,20,'600'),157,y+36,20,colors.ink,'600');
      y+=66;
    });
    y+=22;
    drawText('PLANNING DU JOUR J',88,y,18,colors.green,'700');
    y+=22;
    round(88,y,1264,schedule.length*52+28,16,colors.soft,colors.line);
    schedule.forEach((step,index)=>{
      const sy=y+36+index*52;
      if(index>0){ctx.strokeStyle=colors.line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(112,sy-19);ctx.lineTo(1320,sy-19);ctx.stroke()}
      drawText(formatTime(step[0]),118,sy+4,20,colors.green,'700');
      drawText(step[1],280,sy+4,19,colors.ink,'600');
    });
    y+=schedule.length*52+58;
    drawText('Trajet : '+travel+' min  ·  Marge : '+buffer+' min  ·  Arrivée au stade : '+arrivalLead+' min avant l’épreuve',112,y,15,colors.muted,'400');
    y+=44;
    if(noteText){
      round(88,y,1264,76,14,colors.pale,colors.line);
      drawText('MESSAGE DU COACH',112,y+27,13,colors.green,'700');
      wrap(noteText,112,y+53,1200,17,colors.text,'400',22,2);
      y+=98;
    }
    round(88,y,1264,88,16,colors.pale,colors.line);
    drawText('Créé avec MeetCheck',116,y+37,21,colors.ink,'700');
    drawText('→',380,y+37,22,colors.green,'700');
    drawText('loouis.xyz/meetcheck',418,y+37,21,colors.green,'700');
    drawText('Checklist de compétition · Loouis Launcher',116,y+65,14,colors.muted,'400');
    const slug=(athlete+'-'+competition).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'competition';
    const button=$('#exportPng');
    button.disabled=true;button.textContent='Création du PNG…';
    $('#exportStatus').textContent='Préparation de ton image…';
    canvas.toBlob(blob=>{
      button.disabled=false;button.textContent='Exporter la checklist en PNG ↓';
      if(!blob){$('#exportStatus').textContent='Impossible de créer le PNG. Réessaie dans un autre navigateur.';return}
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download='meetcheck-'+slug+'.png';document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),1500);
      $('#exportStatus').textContent='PNG créé : tu peux maintenant l’envoyer à ton athlète.';
    },'image/png');
  }
    $('#build').onclick=()=>{items=[...common,...(extra[$('#discipline').value]||[]),...(extras[$('#discipline').value]||[])];render()};$('#previewCoach').onclick=resetCoachItems;$('#discipline').addEventListener('change',buildChecklist);$('#coachAddItem').addEventListener('click',addCoachItem);$('#coachNewItem').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();addCoachItem()}});$('#exportPng').addEventListener('click',()=>{try{exportChecklistPng()}catch(error){console.error('Export MeetCheck impossible :',error);$('#exportStatus').textContent='Une erreur a empêché la création du PNG.'}});['#startTime','#travelDuration','#travelBuffer','#arrivalLead'].forEach(selector=>$(selector).addEventListener('input',timeline));document.addEventListener('change',e=>{if(!e.target.matches('.sport-check input'))return;let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}saved[e.target.dataset.name]=e.target.checked;localStorage.setItem(key,JSON.stringify(saved));render()});items=[...common,...extra.middle,...extras.middle];render();
  try{const stored=JSON.parse(localStorage.getItem(coachKey)||'null');coachItems=Array.isArray(stored)?stored.filter(item=>item&&typeof item.label==='string').slice(0,80).map(item=>({label:item.label.slice(0,100),included:item.included!==false})):items.map(label=>({label,included:true}))}catch{coachItems=items.map(label=>({label,included:true}))}
  renderCoachItems();
})();
