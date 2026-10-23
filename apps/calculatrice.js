(() => {
  'use strict';
  const display=document.getElementById('display'),history=document.getElementById('history');
  let current='0',stored=null,operator=null,waiting=false,justEvaluated=false;
  const pretty=value=>{if(value==='Erreur')return value;const n=Number(value);if(!Number.isFinite(n))return 'Erreur';return new Intl.NumberFormat('fr-BE',{maximumFractionDigits:10}).format(n);};
  const draw=()=>{display.textContent=pretty(current);};
  function inputDigit(d){if(current==='Erreur'||waiting||justEvaluated){current=d;waiting=false;justEvaluated=false;history.textContent='';}else if(current.replace(/[^0-9]/g,'').length<14)current=current==='0'?d:current+d;draw();}
  function chooseOperator(next){if(current==='Erreur')clear();if(operator&&stored!==null&&!waiting)calculate(false);stored=Number(current.replace(',','.'));operator=next;waiting=true;justEvaluated=false;history.textContent=`${pretty(String(stored))} ${operator}`;}
  function calculate(final=true){if(operator===null||stored===null)return;const a=stored,b=Number(current.replace(',','.'));let result;switch(operator){case '+':result=a+b;break;case '−':result=a-b;break;case '×':result=a*b;break;case '÷':result=b===0?NaN:a/b;break;}if(!Number.isFinite(result)){current='Erreur';}else{result=Number(result.toPrecision(12));history.textContent=`${pretty(String(a))} ${operator} ${pretty(String(b))}${final?' =':''}`;current=String(result);}stored=null;operator=null;waiting=false;justEvaluated=final;draw();}
  function clear(){current='0';stored=null;operator=null;waiting=false;justEvaluated=false;history.textContent='';draw();}
  function action(name){if(name==='clear')return clear();if(name==='equals')return calculate();if(name==='decimal'){if(current==='Erreur'||waiting||justEvaluated){current='0.';waiting=false;justEvaluated=false;history.textContent='';}else if(!current.includes('.'))current+='.';draw();return;}if(name==='sign'){if(current!=='0'&&current!=='Erreur')current=current.startsWith('-')?current.slice(1):'-'+current;draw();return;}if(name==='percent'){if(current!=='Erreur')current=String(Number(current.replace(',','.'))/100);draw();}}
  document.querySelector('.calc-keys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.digit!==undefined)inputDigit(b.dataset.digit);else if(b.dataset.op)chooseOperator(b.dataset.op);else if(b.dataset.action)action(b.dataset.action);});
  document.addEventListener('keydown',e=>{if(/^[0-9]$/.test(e.key))inputDigit(e.key);else if(e.key==='.'||e.key===',')action('decimal');else if(e.key==='+')chooseOperator('+');else if(e.key==='-')chooseOperator('−');else if(e.key==='*')chooseOperator('×');else if(e.key==='/'){e.preventDefault();chooseOperator('÷');}else if(e.key==='Enter'||e.key==='='){e.preventDefault();calculate();}else if(e.key==='Escape')clear();else if(e.key==='Backspace'){if(!waiting&&!justEvaluated){current=current.length>1?current.slice(0,-1):'0';draw();}}});
  draw();
})();
