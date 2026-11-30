(() => {
'use strict';
const model=window.LES1_MODEL,$=id=>document.getElementById(id),canvas=$('board'),ctx=canvas.getContext('2d'),net=$('network'),nctx=net.getContext('2d');
const SIZE=model.environment.grid,CELL=canvas.width/SIZE,DIRS=[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}],actions=['Tout droit','À droite','À gauche'];
let snake,food,direction,running=false,timer=null,loopTimer=null,loopMode=false,steps=0,score=0,best=model.training.bestScore,games=[],lastQ=[0,0,0],lastLayers=[];
const same=(a,b)=>a.x===b.x&&a.y===b.y,dir=(d,r=0)=>DIRS[(d+r+4)%4],ahead=(d,r=0)=>{const v=dir(d,r);return{x:snake[0].x+v.x,y:snake[0].y+v.y}};
function initStats(){
 const t=model.training,avg=t.recentScores.reduce((a,b)=>a+b,0)/t.recentScores.length;
 const items=[['Épisodes terminés',t.episode.toLocaleString('fr-BE')],['Meilleur score',t.bestScore+' pommes'],['Pas d’entraînement',t.totalSteps.toLocaleString('fr-BE')],['Dernière mise à jour cible',t.lastTargetUpdate.toLocaleString('fr-BE')],['Epsilon actuel',t.epsilon],['Epsilon minimum',t.epsilonMin],['Décroissance epsilon',t.epsilonDecay],['Learning rate',t.learningRate],['Gamma',t.gamma],['Batch size',t.batchSize],['Moyenne des 100 derniers scores',avg.toFixed(2)],['Nombre de scores exportés',t.recentScores.length]];
 $('trainingStats').innerHTML=items.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
 const max=Math.max(...t.recentScores,1);
 $('scoreChart').innerHTML=t.recentScores.map((v,i)=>'<div title="Épisode récent '+(i+1)+' : '+v+'" style="flex:1;min-width:2px;height:'+Math.max(3,v/max*100)+'%;background:#078568;border-radius:3px 3px 0 0;opacity:'+(0.45+v/max*.55)+'"></div>').join('');
 $('scoreSummary').textContent='Score min. : '+Math.min(...t.recentScores)+' · max. : '+max+' · moyenne : '+avg.toFixed(2)+' pommes par épisode.';
 const params=model.online.weights.reduce((n,l)=>n+l.reduce((s,row)=>s+row.length,0),0)+model.online.biases.reduce((n,l)=>n+l.length,0);
 $('paramCount').textContent=params.toLocaleString('fr-BE');$('modelFormat').textContent=model.format+' v'+model.version;$('exportedAt').textContent=new Date(model.exportedAt).toLocaleString('fr-BE');
}
function newFood(){let p;do{p={x:Math.floor(Math.random()*SIZE),y:Math.floor(Math.random()*SIZE)}}while(snake.some(s=>same(s,p)));return p}
function reset(){stop();snake=[{x:5,y:10},{x:4,y:10},{x:3,y:10}];direction=1;steps=score=0;food=newFood();$('score').textContent='0';$('steps').textContent='0';$('liveState').textContent='Prêt';$('status').textContent='Modèle chargé. Prêt à jouer.';$('toggleBtn').textContent='▶ Lancer LES1';$('decision').textContent='En attente de la première décision.';lastQ=[0,0,0];lastLayers=[];draw();drawNetwork();drawQ()}
function dangerous(p){return p.x<0||p.y<0||p.x>=SIZE||p.y>=SIZE||snake.slice(0,-1).some(s=>same(s,p))}
function state(){const f=dir(direction);return[dangerous(ahead(direction))?1:0,dangerous(ahead(direction,1))?1:0,dangerous(ahead(direction,-1))?1:0,f.x===1?1:0,f.x===-1?1:0,f.y===-1?1:0,f.y===1?1:0,food.x<snake[0].x?1:0,food.x>snake[0].x?1:0,food.y<snake[0].y?1:0,food.y>snake[0].y?1:0]}
function predict(input){
 let a=input.slice(),layers=[a.slice()];
 for(let l=0;l<model.online.weights.length;l++){
  const W=model.online.weights[l],B=model.online.biases[l],out=new Array(W.length);
  for(let i=0;i<W.length;i++){let sum=B[i];for(let j=0;j<a.length;j++)sum+=W[i][j]*a[j];out[i]=l===model.online.weights.length-1?sum:Math.max(0,sum)}
  a=out;layers.push(a.slice());
 }
 lastLayers=layers;return a;
}
function move(){
 const s=state();lastQ=predict(s);let a=0;for(let i=1;i<3;i++)if(lastQ[i]>lastQ[a])a=i;
 direction=(direction+(a===1?1:a===2?-1:0)+4)%4;
 const v=dir(direction),head={x:snake[0].x+v.x,y:snake[0].y+v.y},eating=same(head,food),body=eating?snake:snake.slice(0,-1);
 if(head.x<0||head.y<0||head.x>=SIZE||head.y>=SIZE||body.some(p=>same(p,head))){finish();return}
 snake.unshift(head);if(eating){score++;food=newFood()}else snake.pop();steps++;
 $('score').textContent=score;$('steps').textContent=steps;$('best').textContent=Math.max(best,score);
 $('decision').textContent=actions[a]+' · action '+a+' · état : ['+s.join(', ')+']';
 drawQ();drawNetwork();draw();if(steps>SIZE*SIZE*3)finish('Limite de sécurité atteinte.');
}
function finish(msg='Collision : fin de partie.'){
 stop();best=Math.max(best,score);games.unshift({score,steps,at:new Date().toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'})});games=games.slice(0,8);
 $('best').textContent=best;$('liveState').textContent='Partie terminée';$('status').textContent=msg+' Score : '+score+'.';$('toggleBtn').textContent='↻ Relancer LES1';
 $('history').innerHTML=games.map((g,i)=>'<li><span>Partie '+(games.length-i)+' · '+g.score+' pomme(s)</span><small>'+g.steps+' pas · '+g.at+'</small></li>').join('');
 if(loopMode){$('status').textContent=msg+' Score : '+score+'. Nouvelle partie automatique…';loopTimer=setTimeout(()=>{loopTimer=null;if(loopMode){reset();start()}},900)}
}
function start(){if(running)return;if($('liveState').textContent==='Partie terminée')reset();running=true;$('liveState').textContent='En action';$('toggleBtn').textContent='Ⅱ Pause';$('status').textContent='LES1 calcule ses actions avec les poids exportés.';schedule()}
function stop(){running=false;if(timer){clearInterval(timer);timer=null}if(loopTimer){clearTimeout(loopTimer);loopTimer=null}if($('toggleBtn'))$('toggleBtn').textContent='▶ Lancer LES1'}
function schedule(){if(timer)clearInterval(timer);timer=setInterval(()=>{if(running)move()},1000/Number($('speed').value))}
function drawQ(){const m=Math.max(...lastQ.map(Math.abs),.001);$('qBars').innerHTML=lastQ.map((q,i)=>'<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:.73rem;gap:8px"><span>'+actions[i]+'</span><strong>'+q.toFixed(3)+'</strong></div><div class="les-progress"><span style="display:block;width:'+Math.max(1,Math.abs(q)/m*100)+'%"></span></div></div>').join('')}
function draw(){
 ctx.clearRect(0,0,600,600);ctx.fillStyle='#f3fff9';ctx.fillRect(0,0,600,600);ctx.strokeStyle='#e3f3ec';ctx.lineWidth=1;
 for(let i=0;i<=SIZE;i++){ctx.beginPath();ctx.moveTo(i*CELL,0);ctx.lineTo(i*CELL,600);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*CELL);ctx.lineTo(600,i*CELL);ctx.stroke()}
 ctx.fillStyle='#e38b35';ctx.beginPath();ctx.arc((food.x+.5)*CELL,(food.y+.5)*CELL,CELL*.34,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#087f62';snake.forEach((p,i)=>ctx.fillRect(p.x*CELL+(i?3:2),p.y*CELL+(i?3:2),CELL-(i?6:4),CELL-(i?6:4)));
 ctx.fillStyle='#fff';ctx.beginPath();ctx.arc((snake[0].x+.34)*CELL,(snake[0].y+.36)*CELL,2.4,0,Math.PI*2);ctx.arc((snake[0].x+.66)*CELL,(snake[0].y+.36)*CELL,2.4,0,Math.PI*2);ctx.fill();
}
function drawNetwork(){
 const W=net.width,H=net.height; nctx.clearRect(0,0,W,H);nctx.fillStyle='#f7fffb';nctx.fillRect(0,0,W,H);
 const sizes=[11,64,64,3],xs=[70,350,650,930],ys=sizes.map((n,l)=>Array.from({length:n},(_,i)=>H/2+(i-(n-1)/2)*Math.min(7.1,350/n)));
 const acts=lastLayers.length?lastLayers:sizes.map(n=>Array(n).fill(0));
 // Render every trained connection, with sign and strength from the exact exported weights.
 for(let l=0;l<3;l++){const weights=model.online.weights[l],from=ys[l],to=ys[l+1];
  for(let i=0;i<weights.length;i++)for(let j=0;j<weights[i].length;j++){
   const w=weights[i][j];nctx.beginPath();nctx.moveTo(xs[l],from[j]);nctx.lineTo(xs[l+1],to[i]);
   nctx.strokeStyle=w>=0?'rgba(0,130,95,'+Math.min(.5,.04+Math.abs(w)*.09)+')':'rgba(210,91,64,'+Math.min(.48,.04+Math.abs(w)*.09)+')';nctx.lineWidth=.55;nctx.stroke();
  }
 }
 const labels=['Entrées','Couche 1 · ReLU','Couche 2 · ReLU','Sorties Q'];
 for(let l=0;l<4;l++){
  nctx.fillStyle='#174c3e';nctx.font='bold 14px sans-serif';nctx.textAlign='center';nctx.fillText(labels[l],xs[l],28);
  const values=acts[l]||[];
  for(let i=0;i<sizes[l];i++){
   const y=ys[l][i],v=values[i]||0,mag=Math.min(1,Math.abs(v)/(l===3?Math.max(1,...lastQ.map(Math.abs)):3));
   nctx.beginPath();nctx.arc(xs[l],y,l===3?9:4.2,0,Math.PI*2);
   nctx.fillStyle=l===3?(i===lastQ.indexOf(Math.max(...lastQ))?'#078568':'#86cdb8'):'rgba(5,132,100,'+(.18+mag*.82)+')';nctx.fill();
   if(l===0){nctx.fillStyle='#41685d';nctx.font='10px sans-serif';nctx.textAlign='right';nctx.fillText(String(i+1),xs[l]-12,y+3)}
   if(l===3){nctx.fillStyle='#174c3e';nctx.font='12px sans-serif';nctx.textAlign='left';nctx.fillText(actions[i],xs[l]+15,y+4)}
  }
 }
 $('networkSummary').textContent=lastLayers.length?'Activations de la dernière décision · '+lastLayers[0].length+' entrées · '+lastLayers[1].length+' neurones · '+lastLayers[2].length+' neurones · sorties Q : '+lastQ.map(v=>v.toFixed(3)).join(' / '):'Lance une partie pour voir les activations des neurones. Les connexions affichent déjà les poids du modèle.';
}
$('toggleBtn').addEventListener('click',()=>running?(stop(),$('liveState').textContent='En pause',$('status').textContent='Partie en pause.'):start());
$('stepBtn').addEventListener('click',()=>{if(!running&&$('liveState').textContent!=='Partie terminée'){$('liveState').textContent='Pas unique';move()}});
$('resetBtn').addEventListener('click',reset);$('loopBtn').addEventListener('click',()=>{loopMode=!loopMode;$('loopBtn').textContent='Boucle : '+(loopMode?'activée':'désactivée');$('loopBtn').setAttribute('aria-pressed',String(loopMode));if(loopMode&&$('liveState').textContent==='Partie terminée'){reset();start()}else if(loopMode&&!running&&$('liveState').textContent==='Prêt'){start()}if(!loopMode&&loopTimer){clearTimeout(loopTimer);loopTimer=null}});$('speed').addEventListener('input',()=>{$('speedLabel').textContent=$('speed').value+' pas/s';if(running)schedule()});
if(!model||model.format!=='SnakeAI-DQN'||model.environment.stateInputs!==11||model.architecture.join(',')!=='11,64,64,3'){$('status').textContent='Erreur : export du modèle incompatible.';$('toggleBtn').disabled=true;return}
initStats();$('best').textContent=best;$('speedLabel').textContent=$('speed').value+' pas/s';reset();
})();