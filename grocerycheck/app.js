(() => {'use strict';
const key='grocerycheck:v1'; const $=s=>document.querySelector(s); let filter='all';
const load=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}}; let items=load();
const save=()=>localStorage.setItem(key,JSON.stringify(items));
function render(){const visible=items.filter(x=>filter==='all'||!x.done),root=$('#list');root.replaceChildren();
if(!visible.length){const e=document.createElement('div');e.className='empty';e.textContent=items.length?'Tout est acheté.':'Ajoute ton premier article.';root.append(e)}
for(const x of visible){const row=document.createElement('label');row.className=`item${x.done?' done':''}`;
const c=document.createElement('input');c.type='checkbox';c.checked=x.done;c.dataset.id=x.id;
const copy=document.createElement('div');copy.className='item-copy';const strong=document.createElement('strong');strong.textContent=x.name;
const small=document.createElement('small');small.textContent=[x.qty,x.category].filter(Boolean).join(' · ');copy.append(strong,small);
const del=document.createElement('button');del.type='button';del.className='btn danger';del.textContent='×';del.dataset.del=x.id;row.append(c,copy,del);root.append(row)}
const done=items.filter(x=>x.done).length;$('#counter').textContent=`${done}/${items.length}`;}
$('#form').addEventListener('submit',e=>{e.preventDefault();const name=$('#name').value.trim().slice(0,120);if(!name)return;items.push({id:crypto.randomUUID(),name,qty:$('#qty').value.trim().slice(0,40),category:$('#category').value,done:false});save();e.target.reset();render()});
$('#list').addEventListener('change',e=>{if(!e.target.matches('input[data-id]'))return;const x=items.find(v=>v.id===e.target.dataset.id);if(x)x.done=e.target.checked;save();render()});
$('#list').addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;items=items.filter(x=>x.id!==b.dataset.del);save();render()});
$('#showAll').onclick=()=>{filter='all';render()};$('#showLeft').onclick=()=>{filter='left';render()};$('#clearBought').onclick=()=>{items=items.filter(x=>!x.done);save();render()};render();
})();