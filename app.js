'use strict';
const $=id=>document.getElementById(id);
const keys=['flour','hydration','salt','yeast','oil','ball'];
const recipes=[
{name:'Pizza contemporanea 68%',desc:'Impasto diretto, base di prova professionale.',hydration:68,salt:2.8,yeast:2,oil:0,steps:'Impastare controllando la temperatura finale. Riposo, staglio e maturazione da definire in base a farina e ambiente. Cuocere su forno adeguato.'},
{name:'Napoletana classica',desc:'Impasto diretto, senza olio.',hydration:62,salt:2.8,yeast:1,oil:0,steps:'Impastare, riposare e stagliare. Regolare lievito e fermentazione secondo temperatura e tempi. Stendere a mano.'},
{name:'Pinsa romana',desc:'Alta idratazione, forma ovale.',hydration:80,salt:2.5,yeast:2,oil:2,steps:'Usare una miscela di farine adatta. Inserire gradualmente acqua e olio. Fermentare a temperatura controllata, stendere delicatamente.'},
{name:'Pizza romana in teglia',desc:'Alta idratazione e cottura in teglia.',hydration:80,salt:2.5,yeast:2,oil:3,steps:'Impastare, eseguire pieghe, maturare e stendere in teglia oliata. Cuocere regolando platea e cielo.'},
{name:'Pizza tonda romana',desc:'Stesura sottile e croccante.',hydration:58,salt:2.5,yeast:2,oil:3,steps:'Impastare e far riposare. Stendere sottile con bordo contenuto, poi cuocere fino a croccantezza.'}
];
const fmt=n=>Number(n.toFixed(1)).toLocaleString('it-IT',{maximumFractionDigits:1});
function values(){return Object.fromEntries(keys.map(k=>[k,Number($(k).value)]));}
function calculate(){const v=values();if(!Number.isFinite(v.flour)||v.flour<=0||v.hydration<40||v.hydration>120||v.salt<0||v.salt>10||v.oil<0||v.oil>30||v.yeast<0||v.ball<=0||Object.values(v).some(x=>!Number.isFinite(x))){['water','saltg','oilg','total','balls','leftover'].forEach(id=>$(id).textContent='—');return null;}const water=v.flour*v.hydration/100,saltg=v.flour*v.salt/100,oilg=v.flour*v.oil/100,total=v.flour+water+saltg+oilg+v.yeast,balls=Math.floor(total/v.ball);Object.entries({water:fmt(water)+' g',saltg:fmt(saltg)+' g',oilg:fmt(oilg)+' g',total:fmt(total)+' g',balls:String(balls),leftover:fmt(total-balls*v.ball)+' g'}).forEach(([id,t])=>$(id).textContent=t);return {...v,water,saltg,oilg,total,balls};}
keys.forEach(k=>$(k).addEventListener('input',calculate));
function show(tab){document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));['calc','recipes','diary'].forEach(id=>$(id).classList.toggle('hidden',id!==tab));if(tab==='diary')renderEntries();}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
const recipeList=$('recipeList');recipes.forEach((r,i)=>{const wrap=document.createElement('article');wrap.className='recipe';const h=document.createElement('h3');h.textContent=r.name;const p=document.createElement('p');p.textContent=`${r.desc} Idratazione ${r.hydration}%, sale ${r.salt}%, olio ${r.oil}%. ${r.steps}`;const btn=document.createElement('button');btn.textContent='Usa formula';btn.addEventListener('click',()=>{['hydration','salt','yeast','oil'].forEach(k=>$(k).value=r[k]);calculate();show('calc');});wrap.append(h,p,btn);recipeList.append(wrap);});

const special=document.createElement('article');special.className='recipe';
special.innerHTML=`<img src="pizzette.jpg" alt="Pizzette siciliane da rosticceria, immagine illustrativa" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px"><h3>Pizzette siciliane da rosticceria con strutto</h3><p>Impasto soffice, leggermente dolce. Foto illustrativa generata con AI.</p><label>Farina 00 (g) <input id="rostFlour" type="number" min="1" value="500" style="max-width:120px"></label><p id="rostDoses"></p><p>Condimento: pomodoro, mozzarella ben scolata, origano e olio a piacere.</p><p>Impastare farina, acqua, lievito e zucchero; incorporare sale e strutto gradualmente. Lasciare raddoppiare a circa 24 °C, dividere in panetti da circa 80 g, riposare 30 minuti, schiacciare e lasciare lievitare altri 45–60 minuti. Condire e cuocere in forno statico preriscaldato a 220 °C per 12–16 minuti, aggiungendo la mozzarella verso fine cottura. Tempi indicativi.</p>`;
recipeList.append(special);
function rostCalc() {
  const flour = Number($('rostFlour').value);
  const doses = $('rostDoses');
  if (!Number.isFinite(flour) || flour <= 0) {
    doses.textContent = 'Inserisci una quantità valida di farina.';
    return;
  }
  const scale = flour / 500;
  const grams = amount => fmt(amount * scale) + ' g';
  doses.textContent = `Acqua ${grams(300)} · Strutto ${grams(40)} · Zucchero ${grams(30)} · Sale ${grams(14)} · Lievito di birra fresco ${grams(10)} oppure secco ${grams(5)} · Impasto con lievito fresco ${grams(894)} · Circa ${Math.max(1, Math.round(894 * scale / 80))} panetti da 80 g`;
}
$('rostFlour').addEventListener('input',rostCalc);rostCalc();

const storageKey='pizzavibes-pro-diary-v1';function readDiary(){try{const a=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
$('saveTest').addEventListener('click',()=>{const v=calculate();if(!v){alert('Controlla i valori del calcolatore.');return;}try{const a=readDiary();a.unshift({id:Date.now(),date:new Date().toLocaleString('it-IT'),formula:v,note:$('note').value.trim()});localStorage.setItem(storageKey,JSON.stringify(a));show('diary');}catch{alert('Impossibile salvare: spazio insufficiente o archiviazione disabilitata.')}});
function renderEntries(){const root=$('entries');root.replaceChildren();const a=readDiary();if(!a.length){const p=document.createElement('p');p.className='muted';p.textContent='Ancora nessuna prova salvata.';root.append(p);}a.forEach(item=>{const wrap=document.createElement('article');wrap.className='recipe';const h=document.createElement('h3');h.textContent=item.date;const p=document.createElement('p');p.textContent=`Farina ${fmt(item.formula.flour)} g · Idratazione ${item.formula.hydration}% · Totale ${fmt(item.formula.total)} g${item.note?' · '+item.note:''}`;const btn=document.createElement('button');btn.className='secondary';btn.textContent='Elimina';btn.addEventListener('click',()=>{if(confirm('Eliminare questa prova?')){localStorage.setItem(storageKey,JSON.stringify(readDiary().filter(x=>x.id!==item.id)));renderEntries();}});wrap.append(h,p,btn);root.append(wrap);});}
$('copyFormula').addEventListener('click',async()=>{const v=calculate();if(!v)return;const t=`PizzaVibes Pro\nFarina ${v.flour} g\nAcqua ${fmt(v.water)} g\nSale ${fmt(v.saltg)} g\nLievito fresco ${v.yeast} g\nOlio ${fmt(v.oilg)} g\nTotale ${fmt(v.total)} g\nPanetti da ${v.ball} g: ${v.balls}`;try{await navigator.clipboard.writeText(t);alert('Formula copiata.');}catch{prompt('Copia la formula:',t);}});
$('exportDiary').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(readDiary(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='pizzavibes-diario.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').then(()=>{$('status').textContent='Pronta offline';}).catch(()=>{$('status').textContent='Online';}));}
calculate();
