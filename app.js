const ORIGINAL = window.TCG_RESPONSIBILITY_DATA.records;
const ORIGINAL_STAFF = window.TCG_RESPONSIBILITY_DATA.staff;
const STORE_KEY = "tcg_responsibility_hub_records_v1";
const STAFF_KEY = "tcg_responsibility_hub_staff_v1";

let records = loadRecords();
let staff = loadStaff();
let route = { page:"home" };

function loadRecords(){
  try {
    const saved = localStorage.getItem(STORE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(ORIGINAL);
  } catch(e){ return structuredClone(ORIGINAL); }
}
function loadStaff(){
  try {
    const saved = localStorage.getItem(STAFF_KEY);
    return saved ? JSON.parse(saved) : [...ORIGINAL_STAFF];
  } catch(e){ return [...ORIGINAL_STAFF]; }
}
function saveAll(){
  localStorage.setItem(STORE_KEY, JSON.stringify(records));
  localStorage.setItem(STAFF_KEY, JSON.stringify(staff));
  updateStats();
}
function resetData(){
  if(confirm("Reset app data back to the original spreadsheet import?")){
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(STAFF_KEY);
    records = structuredClone(ORIGINAL);
    staff = [...ORIGINAL_STAFF];
    go("home");
  }
}
const app = document.getElementById("app");
const nav = [...document.querySelectorAll(".bottomNav button")];

function updateStats(){
  document.getElementById("totalCount").textContent = `${records.length} Responsibilities`;
  document.getElementById("staffCount").textContent = `${staff.length} Staff`;
  const unassigned = records.filter(r=>!r.first && !r.second && !r.third).length;
  document.getElementById("unassignedCount").textContent = `${unassigned} Unassigned`;
}
function setNav(){
  nav.forEach(b=>b.classList.toggle("active", b.dataset.route === route.page));
}
nav.forEach(b=>b.addEventListener("click",()=>go(b.dataset.route)));

function go(page, params={}){
  route = {page, ...params};
  window.scrollTo({top:0, behavior:"smooth"});
  render();
}
function titleBlock(title, subtitle="", action=""){
  return `<div class="viewTitle"><div><h2>${escapeHtml(title)}</h2>${subtitle?`<p>${escapeHtml(subtitle)}</p>`:""}</div>${action}</div>`;
}
function normalize(v){ return String(v||"").toLowerCase(); }
function escapeHtml(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function render(){
  updateStats(); setNav();
  if(route.page==="home") return renderHome();
  if(route.page==="module") return renderModule(route.main);
  if(route.page==="category") return renderCategory(route.main, route.category);
  if(route.page==="detail") return renderDetail(route.id);
  if(route.page==="team") return renderTeam();
  if(route.page==="person") return renderPerson(route.name);
  if(route.page==="quick") return renderQuick();
  if(route.page==="add") return renderAdd();
  if(route.page==="heat") return renderHeat();
}

function renderHome(){
  const counts = m => records.filter(r=>r.main===m).length;
  app.innerHTML = `
    ${titleBlock("Production responsibility dashboard","Quick ownership lookup for Scanner, Conveyor, Chassis and supporting responsibilities.")}
    <section class="dashboardGrid">
      <button class="bigButton blue" onclick="go('module',{main:'Scanner'})"><strong>Scanner</strong><span>${counts("Scanner")} responsibilities • INASS / SSA / SA / CAB / Tasks</span></button>
      <button class="bigButton" onclick="go('module',{main:'Conveyor'})"><strong>Conveyor</strong><span>${counts("Conveyor")} responsibilities • INASS / SSA / SA / CAB / Tasks</span></button>
      <button class="bigButton green" onclick="go('module',{main:'Chassis'})"><strong>Chassis</strong><span>${counts("Chassis")} responsibilities • INASS / SSA / SA / CAB / Tasks</span></button>
    </section>
    <section class="utilityGrid">
      <button class="utility" onclick="go('team')"><strong>👥 Team View</strong><br><span class="muted">Auto-built First / Second / Third lists</span></button>
      <button class="utility" onclick="go('quick')"><strong>⚡ Quick Update</strong><br><span class="muted">Search and update anything fast</span></button>
      <button class="utility" onclick="go('add')"><strong>➕ Add Role</strong><br><span class="muted">Add a new role or assembly</span></button>
      <button class="utility" onclick="go('module',{main:'Other'})"><strong>⋯ Other</strong><br><span class="muted">${counts("Other")} additional responsibilities</span></button>
    </section>
    <section class="searchHero">
      <label>Who owns this?</label>
      <input id="homeSearch" class="input" placeholder="Search assembly, task, part number, person..." oninput="renderSearchResults(this.value,'homeResults')" autofocus>
      <div id="homeResults" class="cards" style="margin-top:12px"></div>
    </section>
  `;
}

function renderModule(main){
  const subset = records.filter(r=>r.main===main);
  const cats = ["INASS","SSA","SA","CAB","TASKS"];
  const action = `<button class="ghost" onclick="go('home')">Back</button>`;
  app.innerHTML = `
    ${titleBlock(`${main} module`, "Choose a responsibility type to browse and update.", action)}
    <section class="categoryGrid">
      ${cats.map(c=>{
        const n = subset.filter(r=>r.category===c).length;
        return `<button class="categoryBtn" onclick="go('category',{main:'${main}', category:'${c}'})"><strong>${c}</strong><span>${n} items</span></button>`;
      }).join("")}
    </section>
  `;
}

function renderCategory(main, category){
  const action = `<button class="ghost" onclick="go('module',{main:'${main}'})">Back</button>`;
  app.innerHTML = `
    ${titleBlock(`${main} > ${category}`, "Click any card to view or update responsibility assignments.", action)}
    <div class="toolbar">
      <input id="filterText" class="input" placeholder="Search this list..." oninput="paintCards()" />
      <select id="filterPerson" class="input" onchange="paintCards()">
        <option value="">All people</option>
        ${staff.map(s=>`<option>${escapeHtml(s)}</option>`).join("")}
      </select>
      <select id="filterStatus" class="input" onchange="paintCards()">
        <option value="">All status</option>
        <option value="unassigned">Unassigned</option>
        <option value="hasThird">Has third assigned</option>
        <option value="needsThird">Needs third assigned</option>
      </select>
    </div>
    <div id="cardList" class="cards"></div>
  `;
  paintCards();
}

function currentFiltered(){
  let q = normalize(document.getElementById("filterText")?.value);
  let p = document.getElementById("filterPerson")?.value || "";
  let status = document.getElementById("filterStatus")?.value || "";
  return records.filter(r=>{
    if(route.main && r.main !== route.main) return false;
    if(route.category && r.category !== route.category) return false;
    const hay = normalize([r.name,r.notes,r.first,r.second,r.third,r.sourceGroup,r.category].join(" "));
    if(q && !hay.includes(q)) return false;
    if(p && ![r.first,r.second,r.third].includes(p)) return false;
    if(status==="unassigned" && (r.first || r.second || r.third)) return false;
    if(status==="hasThird" && !r.third) return false;
    if(status==="needsThird" && r.third) return false;
    return true;
  });
}
function paintCards(list = currentFiltered(), targetId="cardList"){
  const target = document.getElementById(targetId);
  if(!target) return;
  target.innerHTML = list.length ? list.map(cardHtml).join("") : `<div class="empty panel">No matching responsibilities found.</div>`;
}
function cardHtml(r){
  return `<article class="roleCard">
    <div class="cardTop"><span class="chip">${escapeHtml(r.main)} • ${escapeHtml(r.category)}</span><button class="ghost small" onclick="go('detail',{id:'${r.id}'})">View / Update</button></div>
    <h3>${escapeHtml(r.name)}</h3>
    <p class="muted">${escapeHtml(r.notes || r.sourceGroup || "No notes")}</p>
    <div class="assignmentGrid">
      <div><span>First</span><strong>${escapeHtml(r.first || "—")}</strong></div>
      <div><span>Second</span><strong>${escapeHtml(r.second || "—")}</strong></div>
      <div><span>Third</span><strong>${escapeHtml(r.third || "—")}</strong></div>
    </div>
  </article>`;
}

function renderSearchResults(q, targetId){
  q = normalize(q);
  const target = document.getElementById(targetId);
  if(!target) return;
  if(!q){ target.innerHTML = ""; return; }
  const hits = records.filter(r=>normalize([r.main,r.category,r.name,r.notes,r.first,r.second,r.third,r.sourceGroup].join(" ")).includes(q)).slice(0,12);
  target.innerHTML = hits.length ? hits.map(cardHtml).join("") : `<div class="empty panel">No results found.</div>`;
}

function staffOptions(selected){
  const opts = [''].concat(staff);
  return opts.map(s=>`<option value="${escapeHtml(s)}" ${s===selected?'selected':''}>${s?escapeHtml(s):'None'}</option>`).join("");
}
function renderDetail(id){
  const r = records.find(x=>x.id===id);
  if(!r) return go("home");
  const action = `<button class="ghost" onclick="historyBackSmart()">Back</button>`;
  app.innerHTML = `
    ${titleBlock(r.name, `${r.main} • ${r.category} • Source row ${r.sourceRow}`, action)}
    <section class="panel">
      <div class="formGrid">
        <label>Main Assembly<select id="editMain" class="input"><option>Scanner</option><option>Conveyor</option><option>Chassis</option><option>Other</option></select></label>
        <label>Category<select id="editCategory" class="input"><option>INASS</option><option>SSA</option><option>SA</option><option>CAB</option><option>TASKS</option></select></label>
        <label class="wide">Assembly / Task Name<input id="editName" class="input" value="${escapeHtml(r.name)}"></label>
        <label>First Responsible<select id="editFirst" class="input">${staffOptions(r.first)}</select></label>
        <label>Second Responsible<select id="editSecond" class="input">${staffOptions(r.second)}</select></label>
        <label>Third Responsible<select id="editThird" class="input">${staffOptions(r.third)}</select></label>
        <label>Quantity per machine<input id="editQtyMachine" class="input" value="${escapeHtml(r.qtyMachine)}"></label>
        <label>Quantity per pulse<input id="editQtyPulse" class="input" value="${escapeHtml(r.qtyPulse)}"></label>
        <label>Time to build per machine<input id="editTimeMachine" class="input" value="${escapeHtml(r.timeMachine)}"></label>
        <label>Time to build per pulse<input id="editTimePulse" class="input" value="${escapeHtml(r.timePulse)}"></label>
        <label class="wide">Notes<textarea id="editNotes" class="input" rows="4">${escapeHtml(r.notes)}</textarea></label>
      </div>
      <div class="actions">
        <button class="primary" onclick="saveDetail('${r.id}')">Save Changes</button>
        <button class="ghost" onclick="addStaffPrompt()">Add Staff Name</button>
        <button class="danger" onclick="deleteRecord('${r.id}')">Delete</button>
      </div>
    </section>`;
  document.getElementById("editMain").value = r.main;
  document.getElementById("editCategory").value = r.category;
}
function historyBackSmart(){
  if(route.main && route.category) go('category',{main:route.main,category:route.category});
  else go('quick');
}
function saveDetail(id){
  const r = records.find(x=>x.id===id);
  Object.assign(r, {
    main:document.getElementById("editMain").value,
    category:document.getElementById("editCategory").value,
    name:document.getElementById("editName").value.trim(),
    first:document.getElementById("editFirst").value,
    second:document.getElementById("editSecond").value,
    third:document.getElementById("editThird").value,
    qtyMachine:document.getElementById("editQtyMachine").value.trim(),
    qtyPulse:document.getElementById("editQtyPulse").value.trim(),
    timeMachine:document.getElementById("editTimeMachine").value.trim(),
    timePulse:document.getElementById("editTimePulse").value.trim(),
    notes:document.getElementById("editNotes").value.trim()
  });
  [r.first,r.second,r.third].forEach(s=>{ if(s && !staff.includes(s)) staff.push(s); });
  staff.sort();
  saveAll();
  toast("Saved");
  go('detail',{id});
}
function deleteRecord(id){
  if(confirm("Delete this responsibility from the local app data?")){
    records = records.filter(r=>r.id!==id);
    saveAll(); go("home");
  }
}
function addStaffPrompt(){
  const name = prompt("New staff name:");
  if(name && !staff.includes(name.trim())){
    staff.push(name.trim()); staff.sort(); saveAll(); render();
  }
}

function renderQuick(){
  app.innerHTML = `
    ${titleBlock("Quick update","Search any assembly, task, category or person.")}
    <section class="searchHero">
      <label>Search responsibilities</label>
      <input class="input" placeholder="Example: Power Supply, Reza, CAB, Chassis Stage 1..." oninput="renderSearchResults(this.value,'quickResults')" autofocus>
      <div id="quickResults" class="cards" style="margin-top:12px"></div>
    </section>`;
}

function renderAdd(){
  app.innerHTML = `
    ${titleBlock("Add role or responsibility","Create a new responsibility. It saves locally in this app.")}
    <section class="panel">
      <div class="formGrid">
        <label>Main Assembly<select id="newMain" class="input"><option>Scanner</option><option>Conveyor</option><option>Chassis</option><option>Other</option></select></label>
        <label>Category<select id="newCategory" class="input"><option>INASS</option><option>SSA</option><option>SA</option><option>CAB</option><option>TASKS</option></select></label>
        <label class="wide">Assembly / Task Name<input id="newName" class="input" placeholder="Assembly, task or responsibility name"></label>
        <label>First Responsible<select id="newFirst" class="input">${staffOptions("")}</select></label>
        <label>Second Responsible<select id="newSecond" class="input">${staffOptions("")}</select></label>
        <label>Third Responsible<select id="newThird" class="input">${staffOptions("")}</select></label>
        <label>Quantity per machine<input id="newQtyMachine" class="input"></label>
        <label>Quantity per pulse<input id="newQtyPulse" class="input"></label>
        <label>Time to build per machine<input id="newTimeMachine" class="input"></label>
        <label>Time to build per pulse<input id="newTimePulse" class="input"></label>
        <label class="wide">Notes<textarea id="newNotes" class="input" rows="4"></textarea></label>
      </div>
      <div class="actions">
        <button class="primary" onclick="createRecord()">Save New Responsibility</button>
        <button class="ghost" onclick="addStaffPrompt()">Add Staff Name</button>
      </div>
    </section>`;
}
function createRecord(){
  const name = document.getElementById("newName").value.trim();
  if(!name){ alert("Please enter an assembly or task name."); return; }
  const id = "N" + Date.now();
  records.push({
    id, sourceRow:"New", sourceGroup:"Manual Add",
    main:document.getElementById("newMain").value,
    category:document.getElementById("newCategory").value,
    name,
    first:document.getElementById("newFirst").value,
    second:document.getElementById("newSecond").value,
    third:document.getElementById("newThird").value,
    qtyMachine:document.getElementById("newQtyMachine").value.trim(),
    qtyPulse:document.getElementById("newQtyPulse").value.trim(),
    timeMachine:document.getElementById("newTimeMachine").value.trim(),
    timePulse:document.getElementById("newTimePulse").value.trim(),
    notes:document.getElementById("newNotes").value.trim()
  });
  saveAll(); go("detail",{id});
}

function renderTeam(){
  const personCard = name => {
    const first = records.filter(r=>r.first===name).length;
    const second = records.filter(r=>r.second===name).length;
    const third = records.filter(r=>r.third===name).length;
    return `<button class="person" onclick="go('person',{name:'${escapeHtml(name)}'})"><strong>${escapeHtml(name)}</strong><span>${first} first • ${second} second • ${third} third</span></button>`
  };
  app.innerHTML = `
    ${titleBlock("Team view","Each person’s page automatically rebuilds from the current assignments.", `<button class="ghost" onclick="go('heat')">Responsibility Load</button>`)}
    <section class="teamGrid">${staff.map(personCard).join("")}</section>
    <div class="actions"><button class="ghost" onclick="addStaffPrompt()">Add Staff Name</button><button class="danger" onclick="resetData()">Reset to Spreadsheet Import</button></div>
  `;
}
function renderPerson(name){
  const block = (label,key) => {
    const list = records.filter(r=>r[key]===name);
    return `<div class="panel listBlock"><h3>${label} (${list.length})</h3>${list.length ? list.map(r=>`<div class="taskLine" onclick="go('detail',{id:'${r.id}'})"><strong>${escapeHtml(r.name)}</strong><small>${escapeHtml(r.main)} • ${escapeHtml(r.category)}</small></div>`).join("") : `<p class="muted">No assignments.</p>`}</div>`;
  };
  app.innerHTML = `
    ${titleBlock(name, "Automatically generated responsibility list.", `<button class="ghost" onclick="go('team')">Back</button>`)}
    <section class="columns3">
      ${block("First Responsible","first")}
      ${block("Second Responsible","second")}
      ${block("Third Responsible","third")}
    </section>`;
}
function renderHeat(){
  const loads = staff.map(name=>({
    name, total:records.filter(r=>[r.first,r.second,r.third].includes(name)).length,
    first:records.filter(r=>r.first===name).length
  })).sort((a,b)=>b.total-a.total);
  const max = Math.max(1,...loads.map(x=>x.total));
  app.innerHTML = `
    ${titleBlock("Responsibility load","Fast view of responsibility balance across the team.", `<button class="ghost" onclick="go('team')">Back</button>`)}
    <section class="panel">
      ${loads.map(x=>`<div class="heatRow"><strong>${escapeHtml(x.name)}</strong><div><div class="bar" style="width:${Math.max(3, x.total/max*100)}%"></div></div><span>${x.total}</span></div>`).join("")}
    </section>`;
}
function toast(msg){
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = "position:fixed;left:50%;top:18px;transform:translateX(-50%);background:#ffb347;color:#111;font-weight:900;padding:12px 18px;border-radius:999px;z-index:9999;box-shadow:0 10px 30px rgba(0,0,0,.3)";
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),1200);
}
render();
