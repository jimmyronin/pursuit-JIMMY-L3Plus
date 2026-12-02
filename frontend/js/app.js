// ══════════════════════════════════════════════════════════════
// CONSTANTS & CONFIG
// ══════════════════════════════════════════════════════════════
const DAYS = ['monday','tuesday','wednesday','thursday','friday'];
const DAY_SHORT = {monday:'Mon',tuesday:'Tue',wednesday:'Wed',thursday:'Thu',friday:'Fri'};
const DAY_FULL = {monday:'Monday',tuesday:'Tuesday',wednesday:'Wednesday',thursday:'Thursday',friday:'Friday'};
let DAY_DATES = {monday:'',tuesday:'',wednesday:'',thursday:'',friday:''};

const STATIONS = [
  {key:'southeast_asian',label:'SE Asian',    emoji:'🌏',cls:'t-sea',color:'#D4A853'},
  {key:'salad',          label:'Salad',        emoji:'🥗',cls:'t-sal',color:'#7DAB5E'},
  {key:'mexican',        label:'Mexican',      emoji:'🌮',cls:'t-mex',color:'#C4622D'},
  {key:'italian',        label:'Italian',      emoji:'🍝',cls:'t-ita',color:'#D46A55'},
  {key:'international',  label:'International',emoji:'🌍',cls:'t-int',color:'#4A7FA5'},
  {key:'sandwich',       label:'Sandwich',     emoji:'🥪',cls:'t-san',color:'#B0967A'},
];

const ALLERGENS = ['gluten','dairy','eggs','nuts','peanuts','soy','shellfish','fish','sesame'];

const SHOP_CATS = {
  'Proteins':['chicken','beef','pork','shrimp','fish','salmon','tuna','tofu','lamb','turkey','duck','prawn','anchovy','bacon','ham','sausage','steak','clam','squid','mussel','crab','lobster','tempeh','seitan','turkey'],
  'Produce':['onion','garlic','ginger','tomato','pepper','carrot','celery','lettuce','spinach','kale','mushroom','zucchini','eggplant','cucumber','avocado','lime','lemon','cilantro','basil','parsley','scallion','arugula','leek','shallot','broccoli','cauliflower','cabbage','bok choy','jalapeño','chili','corn','potato','sweet potato','beet','fennel','asparagus','bean sprout','mango','papaya'],
  'Dairy & Eggs':['cheese','parmesan','mozzarella','cream','milk','butter','egg','ricotta','feta','yogurt','brie','gruyere','pecorino','goat'],
  'Grains & Bread':['pasta','rice','noodle','bread','flour','panko','tortilla','quinoa','barley','farro','couscous','pita','wrap','roll','baguette','orzo','rigatoni','spaghetti','linguine','penne','fusilli','polenta','breadcrumb','crouton'],
  'Pantry & Sauces':['oil','vinegar','soy sauce','fish sauce','oyster sauce','tomato sauce','stock','broth','wine','coconut milk','miso','tahini','harissa','sugar','salt','pepper','cumin','paprika','turmeric','coriander','cinnamon','cardamom','bay','thyme','oregano','curry','sesame','hot sauce','sriracha','chili paste','hoisin','ponzu','dashi','mirin','sake','lemongrass','ghee','olive'],
};

// ══════════════════════════════════════════════════════════════
// STATE
// ══════════════════════════════════════════════════════════════
let S = {
  view: 'dashboard', meal: 'lunch', nutMeal: 'lunch',
  recFilter: '', recSearch: '',
  menu: {}, recipes: {}, inventory: {},
  notes: {},   // key → chef note
  editTarget: null,
  settings: {
    servings: 500, vegetarianPct: 30,
    stations: {southeast_asian:true,salad:true,mexican:true,italian:true,international:true,sandwich:true},
    dietary: {glutenFree:false,dairyFree:false,nutFree:false},
    lunchStart:'11:30',dinnerStart:'18:00',
    weeks: 1
  }
};

(function loadState(){
  try{
    const p=JSON.parse(localStorage.getItem('chefops-v3')||'{}');
    if(p.menu) S.menu=p.menu;
    if(p.recipes) S.recipes=p.recipes;
    if(p.inventory) S.inventory=p.inventory;
    if(p.notes) S.notes=p.notes;
    if(p.settings) S.settings={...S.settings,...p.settings};
  }catch(_){}
})();

function persist(){
  try{localStorage.setItem('chefops-v3',JSON.stringify({menu:S.menu,recipes:S.recipes,inventory:S.inventory,notes:S.notes,settings:S.settings}));}catch(_){}
  Api.pushState({menu:S.menu,recipes:S.recipes,inventory:S.inventory,notes:S.notes,settings:S.settings});
}

// ══════════════════════════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════════════════════════
function nav(view){
  document.querySelectorAll('.view').forEach(el=>el.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(el=>el.classList.remove('active'));
  document.getElementById('view-'+view).classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(el=>{
    if(el.getAttribute('onclick')===`nav('${view}')`) el.classList.add('active');
  });
  S.view=view;
  updateNavBadges();
  ({dashboard:renderDash,menu:renderMenu,recipes:()=>renderRec(),nutrition:renderNut,
    inventory:renderInv,shopping:renderShop,settings:renderSettings})[view]?.();
}

function updateNavBadges(){
  let dishes=0;
  DAYS.forEach(d=>['lunch','dinner'].forEach(m=>STATIONS.forEach(s=>{if(S.menu[d]?.[m]?.[s.key])dishes++;})));
  const recs=Object.values(S.recipes).filter(r=>r&&r!=='loading').length;
  const shop=buildShop();
  const toBuy=Object.values(shop).filter(i=>i.toBuy>0).length;
  document.getElementById('nb-menu').textContent=dishes||0;
  document.getElementById('nb-rec').textContent=recs||0;
  document.getElementById('nb-shop').textContent=toBuy||0;
}

// ══════════════════════════════════════════════════════════════
// CLAUDE API
// ══════════════════════════════════════════════════════════════
// AI calls go through the backend (see js/api.js). The Anthropic key lives in backend/.env,
// never in the browser.
function getApiKey(){
  return Api.aiReady ? 'server' : '';
}

function requireApiKey(){
  if(!Api.online){
    toast('Backend offline. Start it with: cd backend && npm start','error');
    nav('settings');
    return false;
  }
  if(!Api.aiReady){
    toast('AI not configured. Add ANTHROPIC_API_KEY to backend/.env and restart.','error');
    nav('settings');
    return false;
  }
  return true;
}

async function claude(prompt,sys=''){
  return Api.generate(prompt,sys);
}

function parseJSON(text){
  // try bare JSON first
  try{return JSON.parse(text.trim());}catch(_){}
  // try to find a JSON object
  const m=text.match(/\{[\s\S]*\}/);
  if(!m) throw new Error('No JSON in response');
  return JSON.parse(m[0]);
}

// ══════════════════════════════════════════════════════════════
// MENU GENERATION — with real-time progress
// ══════════════════════════════════════════════════════════════
async function generateMenu(){
  if(!requireApiKey()) return;
  const btn=document.getElementById('gen-btn');
  const panel=document.getElementById('gen-progress-panel');
  btn.disabled=true;
  panel.classList.remove('hidden');

  const activeStations=STATIONS.filter(s=>S.settings.stations[s.key]);
  const stList=activeStations.map(s=>`${s.key} (${s.label})`).join(', ');
  const srv=S.settings.servings;
  const vegPct=S.settings.vegetarianPct;

  // Build step indicators
  const steps=['Lunch Menu','Dinner Menu','Review'];
  document.getElementById('gp-steps').innerHTML=steps.map((_,i)=>`<div class="gp-step" id="gps-${i}"></div>`).join('');

  function setStep(i,state){
    const el=document.getElementById(`gps-${i}`);
    if(!el)return;
    el.className=`gp-step ${state}`;
  }
  function logLine(txt){
    document.getElementById('gp-log').innerHTML=`<div class="gp-log-line">→ ${txt}</div>`;
  }
  function setPct(n){document.getElementById('gp-pct').textContent=n+'%';}

  try{
    // ── Generate Lunch ──
    setStep(0,'active');
    logLine('Crafting 5-day lunch menu across all stations…');
    setPct(10);
    document.getElementById('gp-title-txt').textContent='Generating lunch menu…';

    const lunchPrompt=`Generate a creative, varied 5-day LUNCH menu for a Google office catering operation serving ${srv} health-conscious, globally curious tech employees.
Stations: ${stList}
Rules: ~${vegPct}% vegetarian dishes; names must be specific & appetizing (6-9 words); no same main protein two consecutive days per station; lunch = lighter fare.
Return ONLY valid JSON:
{"monday":{"${activeStations.map(s=>s.key).join('":"...","')}":"..."},"tuesday":{...},"wednesday":{...},"thursday":{...},"friday":{...}}`;

    const lunchText=await claude(lunchPrompt);
    const lunchData=parseJSON(lunchText);
    setPct(40);
    setStep(0,'done');

    // ── Generate Dinner ──
    setStep(1,'active');
    logLine('Crafting 5-day dinner menu…');
    document.getElementById('gp-title-txt').textContent='Generating dinner menu…';

    const dinnerPrompt=`Generate a creative, varied 5-day DINNER menu for a Google office catering operation serving ${srv} health-conscious, globally curious tech employees.
Stations: ${stList}
Rules: ~${vegPct}% vegetarian; names must be specific & appetizing (6-9 words); dinner = heartier than lunch; different dishes from the lunch menu.
LUNCH ALREADY PLANNED (do not repeat same main proteins per day):
${JSON.stringify(lunchData,null,1)}
Return ONLY valid JSON:
{"monday":{...},"tuesday":{...},"wednesday":{...},"thursday":{...},"friday":{...}}`;

    const dinnerText=await claude(dinnerPrompt);
    const dinnerData=parseJSON(dinnerText);
    setPct(85);
    setStep(1,'done');

    // ── Merge ──
    setStep(2,'active');
    logLine('Finalizing and saving menu…');
    DAYS.forEach(d=>{
      S.menu[d]={
        lunch:lunchData[d]||{},
        dinner:dinnerData[d]||{}
      };
    });
    S.recipes={};
    persist();
    setPct(100);
    setStep(2,'done');

    setTimeout(()=>{
      panel.classList.add('hidden');
      renderMenu();
      renderDash();
      updateNavBadges();
      toast('✨ Full week menu generated!','success');
    },600);

  }catch(e){
    panel.classList.add('hidden');
    toast('⚠️ '+e.message,'error');
  }finally{
    btn.disabled=false;
  }
}

async function regenStation(day,meal,sk){
  if(!requireApiKey()) return;
  const st=STATIONS.find(s=>s.key===sk);
  const key=`${day}_${meal}_${sk}`;
  const el=document.querySelector(`[data-key="${key}"] .s-dish`);
  if(el){el.innerHTML='<div class="loader" style="width:10px;height:10px;border-width:1.5px;display:inline-block"></div>';}

  const srv=S.settings.servings;
  const vegPct=S.settings.vegetarianPct;
  const prompt=`Generate ONE creative, specific dish name (6-9 words) for the ${st?.label} station at a Google office catering (${srv} people). Meal: ${meal}. ~${vegPct}% vegetarian mix. Return ONLY the dish name, nothing else.`;
  try{
    const text=await claude(prompt);
    const name=text.trim().replace(/^["']|["']$/g,'');
    if(!S.menu[day])S.menu[day]={};
    if(!S.menu[day][meal])S.menu[day][meal]={};
    S.menu[day][meal][sk]=name;
    delete S.recipes[key];
    persist();
    renderMenu();
    updateNavBadges();
    toast('🔄 Dish regenerated!');
  }catch(e){
    toast('⚠️ '+e.message,'error');
    renderMenu();
  }
}

// ══════════════════════════════════════════════════════════════
// BULK RECIPE LOADER
// ══════════════════════════════════════════════════════════════
async function bulkLoadRecipes(){
  if(!requireApiKey()) return;
  const keys=[];
  DAYS.forEach(d=>['lunch','dinner'].forEach(m=>STATIONS.forEach(s=>{
    const k=`${d}_${m}_${s.key}`;
    if(S.menu[d]?.[m]?.[s.key]&&(!S.recipes[k]||S.recipes[k]==='loading'||S.recipes[k]===null)) keys.push({day:d,meal:m,sk:s.key,key:k});
  })));

  if(!keys.length){toast('✅ All recipes already loaded!','success');return;}

  const btn=document.getElementById('bulk-btn');
  btn.disabled=true;
  const total=keys.length;
  let done=0;
  toast(`📚 Loading ${total} recipes… this may take a minute`,'info');

  // 3 concurrent
  async function loadOne({day,meal,sk,key}){
    const dish=S.menu[day]?.[meal]?.[sk];
    S.recipes[key]='loading';
    try{
      const text=await claude(buildRecipePrompt(dish));
      const rec=parseJSON(text);
      S.recipes[key]=rec;
    }catch(e){S.recipes[key]=null;}
    done++;
    btn.innerHTML=`📚 Loading… ${done}/${total}`;
    if(done===total){persist();updateNavBadges();}
  }

  // chunk into groups of 3
  for(let i=0;i<keys.length;i+=3){
    await Promise.all(keys.slice(i,i+3).map(k=>loadOne(k)));
  }
  btn.disabled=false;
  btn.innerHTML='📚 Load All Recipes';
  persist();
  if(S.view==='recipes')renderRec();
  if(S.view==='nutrition')renderNut();
  if(S.view==='shopping')renderShop();
  updateNavBadges();
  toast(`✅ All ${total} recipes loaded!`,'success');
}

// ══════════════════════════════════════════════════════════════
// RECIPE LOADING
// ══════════════════════════════════════════════════════════════
function buildRecipePrompt(dish){
  const srv=S.settings.servings;
  return `Create a complete professional recipe for "${dish}" for a commercial kitchen serving exactly ${srv} people.

Return ONLY valid JSON (no markdown, no commentary):
{
  "name": "${dish}",
  "servings": ${srv},
  "prep_time": "XX min",
  "cook_time": "XX min",
  "nutrition": {"calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"fiber_g":0},
  "allergens": [],
  "ingredients": [{"name":"...","quantity":"...","unit":"...","notes":"..."}],
  "steps": ["Step 1…","Step 2…"],
  "plating_notes": "…",
  "chef_tip": "One professional tip for high-volume production"
}

Rules:
- Scale ALL quantities for exactly ${srv} servings
- allergens: ONLY include applicable from: ${ALLERGENS.join(', ')}
- 8–14 ingredients, 6–9 steps
- Quantities in practical commercial units (lbs, kg, liters, gallons, cases)`;
}

async function loadRecipe(day,meal,sk){
  if(!requireApiKey()) return;
  const key=`${day}_${meal}_${sk}`;
  const dish=S.menu[day]?.[meal]?.[sk];
  if(!dish)return;

  const st=STATIONS.find(s=>s.key===sk);
  document.getElementById('mr-title').textContent=dish;
  document.getElementById('mr-meta').innerHTML=`
    <span class="st-tag ${st?.cls||''}">${st?.emoji||''} ${st?.label||sk}</span>
    <span class="badge b-warn">${meal}</span>
    <span class="badge b-muted">${DAY_FULL[day]}</span>
    <span class="badge b-blue">👥 ${S.settings.servings} servings</span>`;
  document.getElementById('mr-body').innerHTML='<div class="loading-state"><div class="loader"></div><span>Generating full recipe for '+S.settings.servings+' servings…</span></div>';
  document.getElementById('mr-print-btn').onclick=()=>{window.print();};
  openModal('modal-recipe');

  if(S.recipes[key]&&S.recipes[key]!=='loading'&&S.recipes[key]!==null){
    renderRecipeModal(S.recipes[key]);return;
  }
  S.recipes[key]='loading';

  try{
    const text=await claude(buildRecipePrompt(dish));
    const rec=parseJSON(text);
    S.recipes[key]=rec;
    persist();
    if(S.view==='recipes')renderRec();
    if(S.view==='nutrition')renderNut();
    renderRecipeModal(rec);
    updateNavBadges();
  }catch(e){
    S.recipes[key]=null;
    document.getElementById('mr-body').innerHTML=`
      <div class="empty"><div class="empty-ico">⚠️</div><h3>Failed to Load</h3>
      <p>${e.message}</p><br>
      <button class="btn btn-primary btn-sm" onclick="loadRecipe('${day}','${meal}','${sk}')">Try Again</button></div>`;
  }
}

function renderRecipeModal(r){
  const alHTML=(r.allergens||[]).map(a=>`<span class="al-badge al-${a}">⚠️ ${a}</span>`).join('');
  const ingHTML=(r.ingredients||[]).map(i=>`<tr><td>${i.name}</td><td>${i.quantity} ${i.unit||''}</td><td style="color:var(--text-3)">${i.notes||'—'}</td></tr>`).join('');
  const stpHTML=(r.steps||[]).map((s,i)=>`<li class="step"><div class="step-n">${i+1}</div><div class="step-t">${s}</div></li>`).join('');
  document.getElementById('mr-body').innerHTML=`
    <div class="sec-title" style="font-size:14px">Nutrition Per Serving</div>
    <div class="nut-grid">
      <div class="nut-item"><div class="nut-val">${r.nutrition?.calories||'—'}</div><div class="nut-lbl">Calories</div></div>
      <div class="nut-item"><div class="nut-val">${r.nutrition?.protein_g||'—'}g</div><div class="nut-lbl">Protein</div></div>
      <div class="nut-item"><div class="nut-val">${r.nutrition?.carbs_g||'—'}g</div><div class="nut-lbl">Carbs</div></div>
      <div class="nut-item"><div class="nut-val">${r.nutrition?.fat_g||'—'}g</div><div class="nut-lbl">Fat</div></div>
    </div>
    ${alHTML?`<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:11px">${alHTML}</div>`:'<div style="margin-top:8px;font-size:12px;color:var(--green)">✓ No major allergens detected</div>'}
    <div style="display:flex;gap:16px;margin-top:12px;font-size:12px;color:var(--text-3)">
      <span>⏱ Prep: ${r.prep_time||'—'}</span><span>🔥 Cook: ${r.cook_time||'—'}</span><span>👥 Serves ${r.servings||S.settings.servings}</span>
    </div>
    ${r.chef_tip?`<div style="background:var(--card-2);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:6px;padding:10px 13px;margin-top:12px;font-size:12px;color:var(--text-2);line-height:1.6"><strong style="color:var(--accent)">💡 Chef's Tip:</strong> ${r.chef_tip}</div>`:''}
    <div class="divider"></div>
    <div class="sec-title" style="font-size:14px">Ingredients (${r.servings||S.settings.servings} servings)</div>
    <table class="ing-table"><thead><tr><th>Ingredient</th><th>Quantity</th><th>Notes</th></tr></thead><tbody>${ingHTML}</tbody></table>
    <div class="divider"></div>
    <div class="sec-title" style="font-size:14px">Preparation Steps</div>
    <ul class="steps">${stpHTML}</ul>
    ${r.plating_notes?`<div class="divider"></div><div class="sec-title" style="font-size:14px">Plating &amp; Service</div>
    <p style="font-size:13px;color:var(--text-2);line-height:1.7">${r.plating_notes}</p>`:''}`;
}

// ══════════════════════════════════════════════════════════════
// RENDER MENU
// ══════════════════════════════════════════════════════════════
function renderMenu(){
  const grid=document.getElementById('menu-grid');
  const meal=S.meal;
  grid.innerHTML=DAYS.map(day=>{
    const dm=S.menu[day]?.[meal]||{};
    const filledCount=STATIONS.filter(s=>S.settings.stations[s.key]&&dm[s.key]).length;
    const totalCount=STATIONS.filter(s=>S.settings.stations[s.key]).length;
    const compClass=filledCount===totalCount?'done':filledCount>0?'partial':'';
    const compTxt=filledCount===totalCount?'Complete':filledCount>0?`${filledCount}/${totalCount}`:'Empty';

    const stHTML=STATIONS.filter(s=>S.settings.stations[s.key]).map(st=>{
      const dish=dm[st.key];
      const key=`${day}_${meal}_${st.key}`;
      const recLoaded=S.recipes[key]&&S.recipes[key]!=='loading'&&S.recipes[key]!==null;
      return `<div class="s-item" data-key="${key}">
        <div class="s-dot" style="background:${st.color}"></div>
        <div class="s-info">
          <div class="s-label">${st.emoji} ${st.label}</div>
          <div class="s-dish${dish?'':' empty'}">${dish||'Not set'}</div>
        </div>
        ${recLoaded?'<div class="s-recipe-loaded" title="Recipe loaded"></div>':''}
        <div class="s-actions">
          ${dish?`<div class="s-act-btn" onclick="event.stopPropagation();loadRecipe('${day}','${meal}','${st.key}')" title="View Recipe">👁</div>`:''}
          <div class="s-act-btn" onclick="event.stopPropagation();openEdit('${day}','${meal}','${st.key}')" title="Edit">✏</div>
          <div class="s-act-btn" onclick="event.stopPropagation();regenStation('${day}','${meal}','${st.key}')" title="Regenerate">↺</div>
        </div>
      </div>`;
    }).join('');

    return `<div class="day-card">
      <div class="day-hdr">
        <div><div class="day-name">${DAY_SHORT[day]}</div><div class="day-date">${DAY_DATES[day]}</div></div>
        <span class="day-comp ${compClass}">${compTxt}</span>
      </div>
      <div class="day-stations">${stHTML||'<div style="padding:8px 4px;font-size:11px;color:var(--text-3)">No stations enabled</div>'}</div>
    </div>`;
  }).join('');
}

function switchMeal(meal){
  S.meal=meal;
  document.querySelectorAll('#meal-tabs .tab').forEach((t,i)=>t.classList.toggle('active',(meal==='lunch'&&i===0)||(meal==='dinner'&&i===1)));
  renderMenu();
}

// ══════════════════════════════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════════════════════════════
function renderDash(){
  // Onboarding banner
  const banner=document.getElementById('onboarding-banner');
  if(banner){
    const hasKey=!!getApiKey();
    const hasMenu=DAYS.some(d=>S.menu[d]);
    if(!hasKey){
      banner.innerHTML=`
        <div style="background:linear-gradient(135deg,rgba(196,90,58,.12),rgba(212,136,58,.08));border:1px solid rgba(196,90,58,.35);border-radius:12px;padding:18px 20px;margin-bottom:20px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div style="font-size:28px">🔑</div>
          <div style="flex:1;min-width:200px">
            <div style="font-size:14px;font-weight:700;color:var(--text-1);margin-bottom:3px">AI Backend Not Ready</div>
            <div style="font-size:12px;color:var(--text-2);line-height:1.5">Start the backend (cd backend &amp;&amp; npm start) and put ANTHROPIC_API_KEY in backend/.env to enable menu generation and recipes.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="nav('settings')">⚙️ Check Status</button>
        </div>`;
    } else if(!hasMenu){
      banner.innerHTML=`
        <div style="background:linear-gradient(135deg,rgba(212,136,58,.1),rgba(125,171,94,.06));border:1px solid rgba(212,136,58,.25);border-radius:12px;padding:18px 20px;margin-bottom:20px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div style="font-size:28px">✨</div>
          <div style="flex:1;min-width:200px">
            <div style="font-size:14px;font-weight:700;color:var(--text-1);margin-bottom:3px">Ready to Generate Your Week</div>
            <div style="font-size:12px;color:var(--text-2);line-height:1.5">AI backend is connected. Head to Menu Planner and click <strong>Generate Week</strong> to create your full 5-day lunch &amp; dinner menu across all 6 stations.</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="nav('menu')">📅 Generate Menu</button>
        </div>`;
    } else {
      banner.innerHTML='';
    }
  }
  // Stats
  let dishes=0,vegDishes=0;
  DAYS.forEach(d=>['lunch','dinner'].forEach(m=>STATIONS.forEach(s=>{if(S.menu[d]?.[m]?.[s.key])dishes++;})));
  const recs=Object.values(S.recipes).filter(r=>r&&r!=='loading').length;
  const shop=buildShop();
  const toBuy=Object.values(shop).filter(i=>i.toBuy>0).length;
  const allCals=Object.values(S.recipes).filter(r=>r&&r!=='loading'&&r.nutrition?.calories).map(r=>r.nutrition.calories);
  const avgCal=allCals.length?Math.round(allCals.reduce((a,b)=>a+b,0)/allCals.length):null;

  document.getElementById('dash-stats').innerHTML=`
    <div class="stat-card"><div class="stat-bar" style="background:var(--accent)"></div>
      <div class="stat-icon">🍽️</div><div class="stat-lbl">Dishes Planned</div>
      <div class="stat-val">${dishes||'—'}</div><div class="stat-desc">Across ${STATIONS.filter(s=>S.settings.stations[s.key]).length} active stations</div></div>
    <div class="stat-card"><div class="stat-bar" style="background:var(--green)"></div>
      <div class="stat-icon">👥</div><div class="stat-lbl">Employees Served</div>
      <div class="stat-val">${S.settings.servings}+</div><div class="stat-desc">Daily lunch &amp; dinner</div></div>
    <div class="stat-card"><div class="stat-bar" style="background:var(--sea)"></div>
      <div class="stat-icon">📋</div><div class="stat-lbl">Recipes Loaded</div>
      <div class="stat-val">${recs}</div>
      <div class="stat-desc">${dishes>0?Math.round(recs/dishes*100)+'% coverage':'Load recipes for data'}</div></div>
    <div class="stat-card"><div class="stat-bar" style="background:${avgCal?'var(--int)':'var(--red)'}"></div>
      <div class="stat-icon">${toBuy>0?'🛒':'✅'}</div><div class="stat-lbl">${avgCal?'Avg Calories':'Items to Buy'}</div>
      <div class="stat-val">${avgCal||toBuy||'—'}</div>
      <div class="stat-desc">${avgCal?'Per serving avg':'Ingredient lines needed'}</div></div>`;

  // Overview
  const ov=document.getElementById('dash-overview');
  const hasMenu=DAYS.some(d=>S.menu[d]);
  if(!hasMenu){
    ov.innerHTML=`<div class="empty"><div class="empty-ico">📅</div><h3>No Menu Yet</h3>
      <p>Generate your weekly menu to get started.</p><br>
      <button class="btn btn-primary" onclick="nav('menu')">Generate Menu →</button></div>`;
  }else{
    ov.innerHTML=`<div class="grid-5" style="gap:10px">${DAYS.map(day=>{
      const lm=S.menu[day]?.lunch||{};
      return `<div class="card card-sm" style="cursor:pointer;padding:12px" onclick="nav('menu')">
        <div style="font-weight:700;font-size:12px;margin-bottom:8px">${DAY_SHORT[day]}<span style="color:var(--text-3);font-weight:400;font-size:9px;margin-left:4px">${DAY_DATES[day]}</span></div>
        ${STATIONS.filter(s=>S.settings.stations[s.key]).map(s=>`
          <div style="display:flex;align-items:center;gap:5px;margin-bottom:4px;min-width:0">
            <span style="font-size:10px;flex-shrink:0">${s.emoji}</span>
            <span style="font-size:10px;color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${lm[s.key]||'—'}</span>
          </div>`).join('')}
      </div>`;
    }).join('')}</div>`;
  }

  // Station coverage
  const cov=document.getElementById('dash-coverage');
  cov.innerHTML=`<div style="display:flex;flex-direction:column;gap:8px">${STATIONS.filter(s=>S.settings.stations[s.key]).map(st=>{
    let filled=0,total=DAYS.length*2;
    DAYS.forEach(d=>['lunch','dinner'].forEach(m=>{if(S.menu[d]?.[m]?.[st.key])filled++;}));
    const pct=Math.round(filled/total*100);
    return `<div class="nut-bar-row" style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,.04)">
      <div style="width:100px;font-size:11px;color:var(--text-2);flex-shrink:0">${st.emoji} ${st.label}</div>
      <div class="nut-bar-wrap" style="flex:1;height:5px;background:var(--border);border-radius:3px;overflow:hidden">
        <div style="width:${pct}%;height:100%;background:${st.color};border-radius:3px;transition:width .5s"></div>
      </div>
      <div style="font-size:11px;color:var(--text-2);width:32px;text-align:right;flex-shrink:0">${pct}%</div>
    </div>`;
  }).join('')}</div>`;

  // Allergen snapshot
  const als=document.getElementById('dash-allergens');
  const alCount={};
  ALLERGENS.forEach(a=>{alCount[a]=0;});
  Object.values(S.recipes).filter(r=>r&&r!=='loading').forEach(r=>(r.allergens||[]).forEach(a=>{if(alCount[a]!==undefined)alCount[a]++;}));
  const topAl=Object.entries(alCount).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  als.innerHTML=topAl.length?`<div style="display:flex;flex-wrap:wrap;gap:6px">${topAl.map(([a,c])=>`
    <div style="background:var(--card);border:1px solid var(--border);border-radius:8px;padding:8px 12px;text-align:center">
      <div style="font-size:17px">⚠️</div>
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:var(--red);margin-top:3px">${a}</div>
      <div style="font-family:'Playfair Display',serif;font-size:18px;color:var(--text-1)">${c}</div>
      <div style="font-size:9px;color:var(--text-3)">dishes</div>
    </div>`).join('')}</div>`:`<div style="font-size:12px;color:var(--text-3);padding:14px 0">Load recipes to see allergen data</div>`;

  updateNavBadges();
}

// ══════════════════════════════════════════════════════════════
// RENDER RECIPES
// ══════════════════════════════════════════════════════════════
let _recFilter='',_recSearch='';
function setRecFilter(el,f){
  _recFilter=f;
  document.querySelectorAll('#rec-filter-tabs .tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  renderRec();
}
function filterRec(v){_recSearch=v;renderRec();}

function renderRec(){
  const cont=document.getElementById('recipes-container');
  if(!document.getElementById('rec-srv-lbl'))return;
  document.getElementById('rec-srv-lbl').textContent=S.settings.servings;

  if(!DAYS.some(d=>S.menu[d])){
    cont.innerHTML=`<div class="empty"><div class="empty-ico">🍽️</div><h3>No Menu Generated</h3>
      <p>Generate your weekly menu first, then load individual recipes or use Bulk Load.</p><br>
      <button class="btn btn-primary" onclick="nav('menu')">Menu Planner →</button></div>`;return;
  }

  const all=[];
  DAYS.forEach(day=>['lunch','dinner'].forEach(meal=>STATIONS.forEach(st=>{
    const dish=S.menu[day]?.[meal]?.[st.key];
    if(!dish)return;
    if(_recFilter&&st.key!==_recFilter)return;
    if(_recSearch&&!dish.toLowerCase().includes(_recSearch.toLowerCase())&&!st.label.toLowerCase().includes(_recSearch.toLowerCase()))return;
    all.push({day,meal,st,dish,key:`${day}_${meal}_${st.key}`,recipe:S.recipes[`${day}_${meal}_${st.key}`]});
  })));

  if(!all.length){cont.innerHTML=`<div class="empty"><h3>No Results</h3><p>Try a different filter or search term.</p></div>`;return;}

  const byStation={};
  STATIONS.forEach(s=>{byStation[s.key]=[];});
  all.forEach(i=>byStation[i.st.key]?.push(i));

  cont.innerHTML=STATIONS.map(st=>{
    const items=byStation[st.key];
    if(!items.length)return'';
    return `<div style="margin-bottom:22px">
      <div class="sec-title"><span class="st-tag ${st.cls}">${st.emoji} ${st.label}</span>
        <span style="font-size:11px;color:var(--text-3)">${items.filter(i=>i.recipe&&i.recipe!=='loading').length}/${items.length} loaded</span>
      </div>
      ${items.map(item=>{
        const r=item.recipe;
        const has=r&&r!=='loading'&&r!==null;
        const isLoading=r==='loading';
        return `<div class="rec-card">
          <div class="rec-card-hdr" onclick="toggleRec('${item.key}','${item.day}','${item.meal}','${item.st.key}')">
            <div style="flex:1;min-width:0">
              <div class="rec-card-name">${item.dish}</div>
              <div class="rec-card-meta">
                <span class="badge ${item.meal==='lunch'?'b-warn':'b-green'}">${item.meal}</span>
                <span style="font-size:11px;color:var(--text-3)">${DAY_SHORT[item.day]}</span>
                ${has?`<span class="badge b-green">✓ Loaded</span>
                  <span style="font-size:11px;color:var(--text-3)">· ${r.nutrition?.calories||'?'} cal</span>
                  ${(r.allergens||[]).map(a=>`<span class="al-badge al-${a}">⚠️ ${a}</span>`).join('')}`
                  :isLoading?`<span class="badge b-blue"><div class="loader" style="width:9px;height:9px;border-width:1.5px;display:inline-block;margin-right:3px;vertical-align:middle"></div>Loading…</span>`
                  :`<span class="badge b-muted">Click to load</span>`}
              </div>
            </div>
            <div style="display:flex;gap:7px;align-items:center;flex-shrink:0">
              ${!has&&!isLoading?`<button class="btn btn-primary btn-xs" onclick="event.stopPropagation();loadRecipe('${item.day}','${item.meal}','${item.st.key}')">Load</button>`:''}
              <div class="chev" id="chev-${item.key}" style="transform:${has?'':'rotate(0deg)'}">›</div>
            </div>
          </div>
          ${has?`<div class="rec-card-body" id="rb-${item.key}">
            <div style="padding-top:11px">
              <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--text-3);margin-bottom:10px">
                <span>⏱ ${r.prep_time}</span><span>🔥 ${r.cook_time}</span><span>👥 ${r.servings||S.settings.servings}</span>
              </div>
              <div class="nut-grid">
                <div class="nut-item"><div class="nut-val">${r.nutrition?.calories||'—'}</div><div class="nut-lbl">cal</div></div>
                <div class="nut-item"><div class="nut-val">${r.nutrition?.protein_g||'—'}g</div><div class="nut-lbl">protein</div></div>
                <div class="nut-item"><div class="nut-val">${r.nutrition?.carbs_g||'—'}g</div><div class="nut-lbl">carbs</div></div>
                <div class="nut-item"><div class="nut-val">${r.nutrition?.fat_g||'—'}g</div><div class="nut-lbl">fat</div></div>
              </div>
              <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:5px">
                ${(r.ingredients||[]).slice(0,6).map(i=>`<span class="chip">${i.quantity} ${i.unit||''} ${i.name}</span>`).join('')}
                ${r.ingredients?.length>6?`<span style="font-size:11px;color:var(--text-3);align-self:center">+${r.ingredients.length-6} more</span>`:''}
              </div>
              <div style="margin-top:11px;display:flex;gap:7px">
                <button class="btn btn-secondary btn-sm" onclick="loadRecipe('${item.day}','${item.meal}','${item.st.key}')">📖 Full Recipe</button>
                <button class="btn btn-ghost btn-sm" onclick="openEdit('${item.day}','${item.meal}','${item.st.key}')">✏ Edit</button>
              </div>
            </div>
          </div>`:''}
        </div>`;
      }).join('')}
    </div>`;
  }).join('');
}

function toggleRec(key,day,meal,sk){
  const body=document.getElementById('rb-'+key);
  const chev=document.getElementById('chev-'+key);
  if(!body){loadRecipe(day,meal,sk);return;}
  const open=body.classList.toggle('open');
  if(chev)chev.style.transform=open?'rotate(90deg)':'rotate(0deg)';
}

// ══════════════════════════════════════════════════════════════
// NUTRITION ANALYTICS
// ══════════════════════════════════════════════════════════════
function switchNutMeal(m,el){
  S.nutMeal=m;
  document.querySelectorAll('#nut-meal-tabs .tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  renderNut();
}

function renderNut(){
  const cont=document.getElementById('nut-container');
  const nm=S.nutMeal;
  const meals=nm==='both'?['lunch','dinner']:[nm];

  const recList=[];
  DAYS.forEach(d=>meals.forEach(m=>STATIONS.forEach(s=>{
    const k=`${d}_${m}_${s.key}`;
    const r=S.recipes[k];
    if(r&&r!=='loading'&&r.nutrition)recList.push({day:d,meal:m,station:s,recipe:r});
  })));

  if(!recList.length){
    const hasMenu=DAYS.some(d=>S.menu[d]);
    cont.innerHTML=`<div class="empty"><div class="empty-ico">📊</div>
      <h3>${hasMenu?'No Recipes Loaded':'No Menu Generated'}</h3>
      <p>${hasMenu?'Load recipes to see nutrition analytics.':'Generate your menu first.'}</p><br>
      <button class="btn btn-primary" onclick="nav('${hasMenu?'menu':'menu'}')">${hasMenu?'Go to Recipes':'Menu Planner'} →</button></div>`;return;
  }

  // Avg nutrition
  const avg={calories:0,protein_g:0,carbs_g:0,fat_g:0,fiber_g:0};
  recList.forEach(({recipe:r})=>{Object.keys(avg).forEach(k=>{avg[k]+=(r.nutrition[k]||0);});});
  Object.keys(avg).forEach(k=>{avg[k]=Math.round(avg[k]/recList.length);});

  // Allergen matrix data
  const alMatrix={};
  DAYS.forEach(d=>meals.forEach(m=>{
    const key=`${d}_${m}`;
    alMatrix[key]={day:d,meal:m,allergens:new Set()};
    STATIONS.forEach(s=>{
      const r=S.recipes[`${d}_${m}_${s.key}`];
      if(r&&r!=='loading')(r.allergens||[]).forEach(a=>alMatrix[key].allergens.add(a));
    });
  }));

  // Calorie bar chart data
  const maxCal=Math.max(...recList.map(i=>i.recipe.nutrition?.calories||0),1);

  // Station nutrition avg
  const stNut={};
  STATIONS.forEach(s=>{stNut[s.key]={cals:[],st:s};});
  recList.forEach(({station:s,recipe:r})=>{if(r.nutrition?.calories)stNut[s.key].cals.push(r.nutrition.calories);});

  // Vegetarian estimate (simple: <400 cal dishes or no meat keywords)
  const meatKw=['chicken','beef','pork','shrimp','fish','salmon','tuna','lamb','turkey','duck','prawn','bacon','ham'];
  const vegCount=recList.filter(({recipe:r})=>{
    const ingNames=(r.ingredients||[]).map(i=>i.name.toLowerCase()).join(' ');
    return !meatKw.some(k=>ingNames.includes(k));
  }).length;
  const vegPct=Math.round(vegCount/recList.length*100);

  cont.innerHTML=`
    <div class="grid-4 mg-b">
      <div class="stat-card"><div class="stat-bar" style="background:var(--accent)"></div>
        <div class="stat-icon">🔥</div><div class="stat-lbl">Avg Calories</div>
        <div class="stat-val">${avg.calories}</div><div class="stat-desc">Per serving · ${nm}</div></div>
      <div class="stat-card"><div class="stat-bar" style="background:var(--blue)"></div>
        <div class="stat-icon">💪</div><div class="stat-lbl">Avg Protein</div>
        <div class="stat-val">${avg.protein_g}g</div><div class="stat-desc">Per serving</div></div>
      <div class="stat-card"><div class="stat-bar" style="background:var(--green)"></div>
        <div class="stat-icon">🥦</div><div class="stat-lbl">Vegetarian</div>
        <div class="stat-val">${vegPct}%</div><div class="stat-desc">${vegCount} of ${recList.length} dishes</div></div>
      <div class="stat-card"><div class="stat-bar" style="background:var(--sea)"></div>
        <div class="stat-icon">📋</div><div class="stat-lbl">Dishes Analyzed</div>
        <div class="stat-val">${recList.length}</div><div class="stat-desc">With full nutrition data</div></div>
    </div>
    <div class="grid-2 mg-b">
      <div class="card">
        <div class="sec-title">Calorie Range by Dish</div>
        <div style="max-height:320px;overflow-y:auto">
          ${recList.sort((a,b)=>(b.recipe.nutrition?.calories||0)-(a.recipe.nutrition?.calories||0)).map(({day,meal,station:s,recipe:r})=>{
            const cal=r.nutrition?.calories||0;
            const pct=Math.round(cal/maxCal*100);
            const color=cal>700?'var(--red)':cal>500?'var(--sea)':'var(--green)';
            return `<div class="nut-bar-row">
              <div class="nut-bar-label" title="${r.name}">${s.emoji} ${r.name?.substring(0,22)||'—'}</div>
              <div class="nut-bar-wrap"><div class="nut-bar-fill" style="width:${pct}%;background:${color}"></div></div>
              <div class="nut-bar-val">${cal}</div>
              <div class="nut-bar-unit">cal</div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <div>
        <div class="card mg-b-sm">
          <div class="sec-title">Average Nutrition Per Serving</div>
          ${[
            {lbl:'Calories',val:avg.calories,unit:'kcal',max:900,color:'var(--accent)'},
            {lbl:'Protein',val:avg.protein_g,unit:'g',max:80,color:'var(--blue)'},
            {lbl:'Carbs',val:avg.carbs_g,unit:'g',max:100,color:'var(--sea)'},
            {lbl:'Fat',val:avg.fat_g,unit:'g',max:60,color:'var(--ita)'},
            {lbl:'Fiber',val:avg.fiber_g,unit:'g',max:20,color:'var(--green)'},
          ].map(n=>`<div class="nut-bar-row">
            <div class="nut-bar-label">${n.lbl}</div>
            <div class="nut-bar-wrap"><div class="nut-bar-fill" style="width:${Math.min(100,Math.round(n.val/n.max*100))}%;background:${n.color}"></div></div>
            <div class="nut-bar-val">${n.val}</div>
            <div class="nut-bar-unit">${n.unit}</div>
          </div>`).join('')}
        </div>
        <div class="card">
          <div class="sec-title">Avg Calories by Station</div>
          ${STATIONS.map(st=>{
            const cals=stNut[st.key].cals;
            if(!cals.length)return`<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:12px;border-bottom:1px solid rgba(255,255,255,.03)"><span>${st.emoji} ${st.label}</span><span style="color:var(--text-3)">No data</span></div>`;
            const avg=Math.round(cals.reduce((a,b)=>a+b,0)/cals.length);
            return`<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.03)">
              <span style="font-size:12px;width:100px;flex-shrink:0">${st.emoji} ${st.label}</span>
              <div style="flex:1;height:5px;background:var(--border);border-radius:2px"><div style="width:${Math.min(100,Math.round(avg/900*100))}%;height:100%;background:${st.color};border-radius:2px;transition:width .5s"></div></div>
              <span style="font-size:12px;font-weight:600;color:var(--text-1);width:40px;text-align:right">${avg}</span>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
    <div class="card">
      <div class="sec-title">Allergen Matrix by Day</div>
      <div style="overflow-x:auto">
        <table class="al-matrix" style="min-width:700px">
          <thead><tr>
            <th>Day / Meal</th>
            ${ALLERGENS.map(a=>`<th style="text-align:center">${a}</th>`).join('')}
          </tr></thead>
          <tbody>
            ${Object.values(alMatrix).map(row=>`<tr>
              <td style="font-weight:600;color:var(--text-1)">${DAY_SHORT[row.day]} ${row.meal}</td>
              ${ALLERGENS.map(a=>row.allergens.has(a)
                ?`<td style="text-align:center"><div class="al-dot-yes">!</div></td>`
                :`<td style="text-align:center"><div class="al-dot-no"></div></td>`
              ).join('')}
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ══════════════════════════════════════════════════════════════
// SHOPPING LIST
// ══════════════════════════════════════════════════════════════
function buildShop(){
  const agg={};
  Object.entries(S.recipes).forEach(([,r])=>{
    if(!r||r==='loading')return;
    (r.ingredients||[]).forEach(ing=>{
      const nm=ing.name.toLowerCase().trim();
      const qty=parseFloat(ing.quantity)||0;
      if(!agg[nm])agg[nm]={name:ing.name,totalQty:0,unit:ing.unit||''};
      agg[nm].totalQty+=qty;
    });
  });
  const result={};
  Object.entries(agg).forEach(([nm,item])=>{
    const inStock=S.inventory[nm]?.qty||0;
    result[nm]={...item,inStock,toBuy:Math.max(0,item.totalQty-inStock)};
  });
  return result;
}

function renderShop(){
  const cont=document.getElementById('shop-container');
  const list=buildShop();
  if(!Object.keys(list).length){
    cont.innerHTML=`<div class="empty"><div class="empty-ico">🛒</div><h3>Shopping List Empty</h3>
      <p>Load recipes to auto-build your aggregated ingredient list.</p><br>
      <button class="btn btn-primary" onclick="nav('menu')">Go to Menu →</button></div>`;return;
  }

  const total=Object.keys(list).length;
  const toBuy=Object.values(list).filter(i=>i.toBuy>0).length;
  const covered=total-toBuy;

  // Categorize
  const cats={};
  Object.keys(SHOP_CATS).forEach(c=>{cats[c]=[];});
  cats['Other']=[];
  Object.values(list).forEach(item=>{
    const nl=item.name.toLowerCase();
    let placed=false;
    for(const[cat,kws]of Object.entries(SHOP_CATS)){
      if(kws.some(k=>nl.includes(k))){cats[cat].push(item);placed=true;break;}
    }
    if(!placed)cats['Other'].push(item);
  });

  cont.innerHTML=`
    <div class="grid-3 mg-b">
      <div class="card card-sm">
        <div style="font-size:10px;color:var(--text-3);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Total Ingredients</div>
        <div style="font-family:'Playfair Display',serif;font-size:26px;margin:3px 0">${total}</div>
        <div style="font-size:11px;color:var(--text-2)">Across all loaded recipes</div>
      </div>
      <div class="card card-sm" style="border-color:rgba(196,90,58,.25)">
        <div style="font-size:10px;color:var(--text-3);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">To Purchase</div>
        <div style="font-family:'Playfair Display',serif;font-size:26px;margin:3px 0;color:${toBuy>0?'var(--red)':'var(--green)'}">${toBuy}</div>
        <div style="font-size:11px;color:var(--text-2)">${toBuy>0?'After inventory deduction':'All covered by inventory ✓'}</div>
      </div>
      <div class="card card-sm" style="border-color:rgba(125,171,94,.25)">
        <div style="font-size:10px;color:var(--text-3);text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">In Stock</div>
        <div style="font-family:'Playfair Display',serif;font-size:26px;margin:3px 0;color:var(--green)">${covered}</div>
        <div style="font-size:11px;color:var(--text-2)">Covered by inventory</div>
      </div>
    </div>
    <div class="grid-2">
      ${Object.entries(cats).map(([cat,items])=>{
        if(!items.length)return'';
        const need=items.filter(i=>i.toBuy>0).length;
        return `<div class="card" style="padding:16px">
          <div class="shop-cat-hdr">
            <span class="shop-cat-ttl">${cat}</span>
            <div style="display:flex;gap:5px;margin-left:auto">
              ${need?`<span class="badge b-red">${need} needed</span>`:''}
              <span class="badge b-muted">${items.length} total</span>
            </div>
          </div>
          ${items.map(item=>`
            <div class="chk-item" onclick="this.classList.toggle('done')">
              <input type="checkbox" onclick="event.stopPropagation();this.closest('.chk-item').classList.toggle('done')">
              <div style="flex:1;min-width:0">
                <div class="shop-name">${item.name}</div>
                ${item.inStock>0?`<div class="shop-sub">✓ ${round(item.inStock)} ${item.unit} in stock</div>`:''}
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div class="shop-qty">${item.toBuy>0?round(item.toBuy)+' '+item.unit:'—'}</div>
                ${item.toBuy===0?`<div class="shop-covered">Covered ✓</div>`:''}
              </div>
            </div>`).join('')}
        </div>`;
      }).join('')}
    </div>`;
}

function uncheckAll(){
  document.querySelectorAll('#shop-container .chk-item').forEach(el=>{
    el.classList.remove('done');
    el.querySelector('input[type=checkbox]').checked=false;
  });
}

// ══════════════════════════════════════════════════════════════
// INVENTORY
// ══════════════════════════════════════════════════════════════
function renderInv(){
  const cont=document.getElementById('inv-container');
  const list=buildShop();
  if(!Object.keys(list).length){
    cont.innerHTML=`<div class="empty"><div class="empty-ico">📦</div><h3>No Items to Track</h3>
      <p>Load recipes first to see which ingredients need tracking.</p><br>
      <button class="btn btn-primary" onclick="nav('menu')">Load Recipes →</button></div>`;return;
  }
  const items=Object.values(list);
  const cats={};
  Object.keys(SHOP_CATS).forEach(c=>{cats[c]=[];});
  cats['Other']=[];
  items.forEach(item=>{
    const nl=item.name.toLowerCase();
    let placed=false;
    for(const[cat,kws]of Object.entries(SHOP_CATS)){
      if(kws.some(k=>nl.includes(k))){cats[cat].push(item);placed=true;break;}
    }
    if(!placed)cats['Other'].push(item);
  });

  const covered=items.filter(i=>(S.inventory[i.name.toLowerCase()]?.qty||0)>=i.totalQty).length;
  cont.innerHTML=`
    <div style="padding:12px 15px;background:var(--card);border:1px solid var(--border);border-radius:9px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div style="font-size:13px;color:var(--text-2);line-height:1.5">📦 Enter stock quantities. Shopping list auto-updates.</div>
      <div style="display:flex;gap:8px;align-items:center">
        <span class="badge b-green">${covered}/${items.length} Covered</span>
        <div style="width:80px;height:5px;background:var(--border);border-radius:2px;overflow:hidden">
          <div style="width:${Math.round(covered/items.length*100)}%;height:100%;background:var(--green);border-radius:2px"></div>
        </div>
      </div>
    </div>
    ${Object.entries(cats).map(([cat,catItems])=>{
      if(!catItems.length)return'';
      return`<div style="margin-bottom:20px">
        <div style="font-size:11px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:1px;margin-bottom:9px;padding-bottom:5px;border-bottom:1px solid var(--border)">${cat}</div>
        <div class="inv-grid">
          ${catItems.map(item=>{
            const nm=item.name.toLowerCase();
            const inv=S.inventory[nm]||{};
            const pct=Math.min(100,Math.round((inv.qty||0)/Math.max(1,item.totalQty)*100));
            const pfClass=pct>=100?'pf-hi':pct>=50?'pf-med':'pf-low';
            return`<div class="inv-item">
              <div class="inv-label" title="${item.name}">${item.name}</div>
              <div class="inv-row">
                <input type="number" class="inv-input" min="0" step="0.1" placeholder="0"
                  value="${inv.qty||''}" data-ing="${nm}" data-unit="${item.unit}" oninput="liveInv(this)">
                <span class="inv-unit">${item.unit}</span>
              </div>
              <div class="prog"><div class="prog-fill ${pfClass}" style="width:${pct}%"></div></div>
              <div style="font-size:9px;color:var(--text-3);margin-top:4px;display:flex;justify-content:space-between">
                <span>Need: ${round(item.totalQty)}</span>
                <span style="color:${pct>=100?'var(--green)':'var(--text-3)'}">${pct}%</span>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
    }).join('')}`;
}

function liveInv(input){
  S.inventory[input.getAttribute('data-ing')]={qty:parseFloat(input.value)||0,unit:input.getAttribute('data-unit')};
}
function saveInv(){
  document.querySelectorAll('.inv-input').forEach(el=>{
    S.inventory[el.getAttribute('data-ing')]={qty:parseFloat(el.value)||0,unit:el.getAttribute('data-unit')};
  });
  persist();
  if(S.view==='shopping')renderShop();
  updateNavBadges();
  toast('💾 Inventory saved!','success');
}
function clearInv(){
  confirm2('Clear All Inventory','This will reset all stock quantities to zero. The shopping list will update to require all ingredients.','🗑 Clear',()=>{
    S.inventory={};persist();renderInv();if(S.view==='shopping')renderShop();updateNavBadges();toast('🗑 Inventory cleared');
  });
}
function fillRandom(){
  const list=buildShop();
  Object.entries(list).forEach(([nm,item])=>{
    const fill=Math.random()>.4?Math.round(item.totalQty*(0.3+Math.random()*0.9)*10)/10:0;
    S.inventory[nm]={qty:fill,unit:item.unit};
  });
  persist();renderInv();if(S.view==='shopping')renderShop();updateNavBadges();toast('🎲 Demo inventory filled!');
}

function updateKeyBadge(){
  const badge=document.getElementById('key-badge');
  if(!badge)return;
  badge.innerHTML=!Api.online
    ?'<span style="color:var(--red);font-size:10px">● Backend offline</span>'
    :Api.aiReady
      ?'<span style="color:var(--green);font-size:10px">● AI online</span>'
      :'<span style="color:var(--sea);font-size:10px">● AI key missing</span>';
}

// ══════════════════════════════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════════════════════════════
function renderSettings(){
  const ss=S.settings;
  document.getElementById('settings-container').innerHTML=`
    <div class="settings-section" style="border-color:${Api.aiReady?'rgba(125,171,94,.3)':'rgba(196,90,58,.4)'}">
      <h3>🔌 Backend &amp; AI Status</h3>
      <div class="toggle-row"><div class="toggle-info">API server</div>
        <span class="badge ${Api.online?'b-green':'b-red'}">${Api.online?'Online':'Offline'}</span></div>
      <div class="toggle-row"><div class="toggle-info">Claude AI</div>
        <span class="badge ${Api.aiReady?'b-green':'b-red'}">${Api.aiReady?'Ready':'Key missing'}</span></div>
      <div class="toggle-row"><div class="toggle-info">Database</div>
        <span class="badge ${Api.online?'b-green':'b-muted'}">${Api.online?'SQLite connected':'Using browser storage'}</span></div>
      <p style="font-size:12px;color:var(--text-3);margin-top:12px;line-height:1.6">
        The Anthropic key is stored server-side in <code>backend/.env</code> (<code>ANTHROPIC_API_KEY</code>).
        Start the server with <code>cd backend &amp;&amp; npm start</code>, then reload.
      </p>
      <button class="btn btn-secondary btn-sm" style="margin-top:10px" onclick="Api.init().then(()=>{updateKeyBadge();renderSettings();})">↻ Re-check</button>
    </div>
    <div class="settings-section">
      <h3>👥 Operation Settings</h3>
      <div class="range-wrap">
        <div class="range-lbl"><span>Employees Served per Service</span><span id="srv-val">${ss.servings}</span></div>
        <input type="range" min="100" max="2000" step="50" value="${ss.servings}" oninput="document.getElementById('srv-val').textContent=this.value;S.settings.servings=+this.value;document.getElementById('sb-count').textContent=this.value+'+';document.getElementById('sb-srv').textContent=this.value+' 👥'">
      </div>
      <div class="range-wrap">
        <div class="range-lbl"><span>Target Vegetarian %</span><span id="veg-val">${ss.vegetarianPct}%</span></div>
        <input type="range" min="0" max="70" step="5" value="${ss.vegetarianPct}" oninput="document.getElementById('veg-val').textContent=this.value+'%';S.settings.vegetarianPct=+this.value">
      </div>
      <div class="form-row" style="margin-top:12px">
        <div class="form-group"><label class="form-lbl">Lunch Service Start</label>
          <input type="time" class="form-input" value="${ss.lunchStart}" onchange="S.settings.lunchStart=this.value"></div>
        <div class="form-group"><label class="form-lbl">Dinner Service Start</label>
          <input type="time" class="form-input" value="${ss.dinnerStart}" onchange="S.settings.dinnerStart=this.value"></div>
      </div>
    </div>
    <div class="settings-section">
      <h3>🏪 Active Stations</h3>
      ${STATIONS.map(st=>`
        <div class="toggle-row">
          <div><div class="toggle-info">${st.emoji} ${st.label}</div></div>
          <label class="toggle">
            <input type="checkbox" ${ss.stations[st.key]?'checked':''} onchange="S.settings.stations['${st.key}']=this.checked">
            <span class="toggle-slider"></span>
          </label>
        </div>`).join('')}
    </div>
    <div class="settings-section">
      <h3>🥗 Dietary Restrictions (applies to generation)</h3>
      <div class="toggle-row">
        <div><div class="toggle-info">Gluten-Free Options</div><div class="toggle-sub">AI will include gluten-free alternatives</div></div>
        <label class="toggle"><input type="checkbox" ${ss.dietary.glutenFree?'checked':''} onchange="S.settings.dietary.glutenFree=this.checked"><span class="toggle-slider"></span></label>
      </div>
      <div class="toggle-row">
        <div><div class="toggle-info">Dairy-Free Options</div><div class="toggle-sub">Reduce dairy-containing dishes</div></div>
        <label class="toggle"><input type="checkbox" ${ss.dietary.dairyFree?'checked':''} onchange="S.settings.dietary.dairyFree=this.checked"><span class="toggle-slider"></span></label>
      </div>
      <div class="toggle-row">
        <div><div class="toggle-info">Nut-Free Kitchen</div><div class="toggle-sub">Flag and avoid nut allergens</div></div>
        <label class="toggle"><input type="checkbox" ${ss.dietary.nutFree?'checked':''} onchange="S.settings.dietary.nutFree=this.checked"><span class="toggle-slider"></span></label>
      </div>
    </div>
    <div class="settings-section">
      <h3>🗄 Data Management</h3>
      <div class="toggle-row">
        <div><div class="toggle-info">Clear All Menu Data</div><div class="toggle-sub">Removes menu, recipes, and notes</div></div>
        <button class="btn btn-danger btn-sm" onclick="clearAllData()">Clear Menu</button>
      </div>
      <div class="toggle-row">
        <div><div class="toggle-info">Clear Inventory</div><div class="toggle-sub">Reset all stock quantities</div></div>
        <button class="btn btn-danger btn-sm" onclick="clearInv()">Clear Inventory</button>
      </div>
    </div>`;
}

function saveSettings(){
  persist();
  document.getElementById('rec-srv-lbl')&&(document.getElementById('rec-srv-lbl').textContent=S.settings.servings);
  toast('⚙️ Settings saved!','success');
}

function clearAllData(){
  confirm2('Clear All Menu Data','This permanently removes the entire menu, all recipes, and chef notes. Inventory will remain.','🗑 Clear Everything',()=>{
    S.menu={};S.recipes={};S.notes={};persist();
    renderDash();renderMenu();updateNavBadges();
    toast('🗑 Menu data cleared');
    nav('dashboard');
  });
}

// ══════════════════════════════════════════════════════════════
// EDIT MODAL
// ══════════════════════════════════════════════════════════════
function openEdit(day,meal,sk){
  const st=STATIONS.find(s=>s.key===sk);
  S.editTarget={day,meal,sk};
  const key=`${day}_${meal}_${sk}`;
  document.getElementById('edit-ctx-lbl').textContent=`${st?.emoji||''} ${st?.label||sk} · ${DAY_FULL[day]} · ${meal}`;
  document.getElementById('edit-name').value=S.menu[day]?.[meal]?.[sk]||'';
  document.getElementById('edit-notes').value=S.notes[key]||'';
  openModal('modal-edit');
  setTimeout(()=>document.getElementById('edit-name').focus(),80);
}

function saveEdit(){
  const{day,meal,sk}=S.editTarget||{};
  if(!day)return;
  const name=document.getElementById('edit-name').value.trim();
  if(!name){toast('⚠️ Please enter a dish name','error');return;}
  const notes=document.getElementById('edit-notes').value.trim();
  const key=`${day}_${meal}_${sk}`;
  if(!S.menu[day])S.menu[day]={};
  if(!S.menu[day][meal])S.menu[day][meal]={};
  S.menu[day][meal][sk]=name;
  if(notes)S.notes[key]=notes; else delete S.notes[key];
  delete S.recipes[key];
  persist();
  renderMenu();renderDash();
  if(S.view==='recipes')renderRec();
  closeModal('modal-edit');
  toast('✏️ Dish updated!');
}

// ══════════════════════════════════════════════════════════════
// EXPORT
// ══════════════════════════════════════════════════════════════
function exportCSV(){
  const list=buildShop();
  if(!Object.keys(list).length){toast('⚠️ Nothing to export','error');return;}
  const rows=[['Ingredient','Total Needed','Unit','In Stock','To Buy','Status']];
  Object.values(list).forEach(i=>rows.push([i.name,round(i.totalQty),i.unit,round(i.inStock||0),round(i.toBuy),i.toBuy===0?'In Stock':'Needs Purchase']));
  const csv=rows.map(r=>r.map(v=>`"${v}"`).join(',')).join('\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='chefops-shopping-list.csv';a.click();URL.revokeObjectURL(url);
  toast('📥 CSV downloaded!','success');
}

// ══════════════════════════════════════════════════════════════
// MODAL HELPERS
// ══════════════════════════════════════════════════════════════
function openModal(id){document.getElementById(id).classList.remove('hidden');}
function closeModal(id){document.getElementById(id).classList.add('hidden');}

function confirm2(title,msg,okLbl,onOk){
  document.getElementById('conf-title').textContent=title;
  document.getElementById('conf-msg').textContent=msg;
  document.getElementById('conf-ok').textContent=okLbl;
  document.getElementById('conf-ok').onclick=()=>{closeModal('modal-confirm');onOk();};
  openModal('modal-confirm');
}

document.querySelectorAll('.modal-overlay').forEach(el=>{
  el.addEventListener('click',e=>{if(e.target===el)el.classList.add('hidden');});
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m=>m.classList.add('hidden'));
  if(e.key==='Enter'&&!document.getElementById('modal-edit').classList.contains('hidden'))saveEdit();
});

// ══════════════════════════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════════════════════════
let _tt;
function toast(msg,type='info'){
  const el=document.getElementById('toast');
  document.getElementById('toast-icon').textContent=type==='error'?'⚠️':type==='success'?'✓':'ℹ';
  document.getElementById('toast-msg').textContent=msg;
  el.style.borderColor=type==='error'?'var(--red)':type==='success'?'var(--green)':'var(--border)';
  el.classList.add('show');clearTimeout(_tt);_tt=setTimeout(()=>el.classList.remove('show'),3400);
}

// ══════════════════════════════════════════════════════════════
// UTILITIES
// ══════════════════════════════════════════════════════════════
function round(n){return Math.round(n*10)/10;}

// ══════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════
(function init(){
  const now=new Date();
  const hr=now.getHours();
  const greet=hr<12?'morning':hr<17?'afternoon':'evening';
  document.getElementById('greeting-time').textContent=greet;
  document.getElementById('dash-date').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const dow=now.getDay();
  const mon=new Date(now);
  mon.setDate(now.getDate()-(dow===0?6:dow-1));
  const fmt=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const fri=new Date(mon);fri.setDate(mon.getDate()+4);
  document.getElementById('week-display').textContent=`${fmt(mon)} – ${fmt(fri)}`;
  DAYS.forEach((day,i)=>{
    const d=new Date(mon);d.setDate(mon.getDate()+i);
    DAY_DATES[day]=fmt(d);
  });
  document.getElementById('sb-count').textContent=S.settings.servings+'+';
  document.getElementById('sb-srv').textContent=S.settings.servings+' 👥';
  updateKeyBadge();
  renderDash();
  renderMenu();
  updateNavBadges();
  Api.init().then(async()=>{
    if(Api.online){
      const remote=await Api.pullState();
      const hasRemote=remote&&remote.menu&&Object.keys(remote.menu).length;
      if(hasRemote){
        S.menu=remote.menu;S.recipes=remote.recipes||{};S.inventory=remote.inventory||{};
        S.notes=remote.notes||{};S.settings={...S.settings,...(remote.settings||{})};
        try{localStorage.setItem('chefops-v3',JSON.stringify({menu:S.menu,recipes:S.recipes,inventory:S.inventory,notes:S.notes,settings:S.settings}));}catch(_){}
      }else if(DAYS.some(d=>S.menu[d])){
        Api.pushState({menu:S.menu,recipes:S.recipes,inventory:S.inventory,notes:S.notes,settings:S.settings});
      }
    }
    updateKeyBadge();renderDash();renderMenu();updateNavBadges();
  });
})();
