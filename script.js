const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "pocketwise_transactions_v1";
const BUDGET_KEY = "pocketwise_budget_v1";
const categories = ["Food","Transport","Education","Shopping","Entertainment","Other"];
const categoryColors = {Food:"#a99af7",Transport:"#83d7ba",Education:"#f3b58f",Shopping:"#91b9ed",Entertainment:"#e6c77f",Other:"#c3c9d7"};
const categoryIcons = {Food:"☕",Transport:"↗",Education:"▤",Shopping:"◇",Entertainment:"♫",Other:"＋"};
let budget = Number(localStorage.getItem(BUDGET_KEY)) || 25000;
let transactions = loadTransactions();
let toastTimer;

function localDateString(date = new Date()) {
  const y = date.getFullYear(), m = String(date.getMonth()+1).padStart(2,"0"), d = String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch(e) {}
  const today = new Date();
  const ago = (n) => { const d = new Date(today); d.setDate(d.getDate()-n); return localDateString(d); };
  const demo = [
    {id:1,title:"Lunch at campus",category:"Food",amount:450,date:ago(0)},
    {id:2,title:"University commute",category:"Transport",amount:280,date:ago(1)},
    {id:3,title:"Course notebook",category:"Education",amount:650,date:ago(2)},
    {id:4,title:"Coffee with friends",category:"Food",amount:320,date:ago(3)},
    {id:5,title:"Mobile data package",category:"Other",amount:500,date:ago(4)}
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
  return demo;
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  localStorage.setItem(BUDGET_KEY, String(budget));
}
function money(n) { return "Rs. " + Number(n || 0).toLocaleString("en-PK", {maximumFractionDigits:0}); }
function prettyDate(s) {
  if (!s) return "—";
  const d = new Date(s+"T00:00:00");
  return d.toLocaleDateString("en-PK",{day:"numeric",month:"short",year:"numeric"});
}
function currentMonthItems() {
  const now = new Date();
  return transactions.filter(t => { const d = new Date(t.date+"T00:00:00"); return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear(); });
}
function total(items) { return items.reduce((sum,t)=>sum+Number(t.amount),0); }
function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function showToast(message) {
  const el=$("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2400);
}
function openDashboard(section="overview") {
  $("landingView").classList.add("hidden"); $("appView").classList.remove("hidden");
  showSection(section); renderAll(); window.scrollTo(0,0);
}
function showLanding() {
  $("appView").classList.add("hidden"); $("landingView").classList.remove("hidden"); window.scrollTo(0,0);
}
function showSection(name) {
  ["overview","transactions","budgets"].forEach(s=>$(`${s}Section`).classList.toggle("hidden",s!==name));
  document.querySelectorAll(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.section===name));
  $("pageTitle").textContent = name==="overview"?"Overview":name==="transactions"?"Transactions":"Budget planner";
}
function renderAll() {
  const items=currentMonthItems(), spent=total(items), remaining=budget-spent, pct=budget>0?Math.round(spent/budget*100):0;
  $("todayDate").textContent=new Date().toLocaleDateString("en-PK",{weekday:"short",day:"numeric",month:"short"});
  $("monthLabel").textContent=new Date().toLocaleDateString("en-PK",{month:"long",year:"numeric"});
  $("budgetStat").textContent=money(budget); $("spentStat").textContent=money(spent); $("remainingStat").textContent=money(Math.max(0,remaining));
  $("budgetFoot").textContent="Your spending limit";
  $("remainingTag").textContent=remaining<0?"Over budget":"Available";
  $("budgetPercent").textContent=pct+"%";
  $("heroProgressFill").style.width=Math.min(pct,100)+"%";
  renderCategory(items); renderRecent(items); renderTransactions(); renderBudget(items,spent,remaining,pct);
}
function renderCategory(items) {
  const sums=categories.map(c=>({name:c,value:items.filter(t=>t.category===c).reduce((a,t)=>a+Number(t.amount),0)}));
  const max=Math.max(...sums.map(x=>x.value),1);
  $("categoryChart").innerHTML=sums.map(x=>`<div class="cat-column"><div class="cat-bar" title="${x.name}: ${money(x.value)}" style="height:${Math.max(x.value?5:2,x.value/max*100)}%"></div><small>${x.name.slice(0,5)}</small></div>`).join("");
  const active=sums.filter(x=>x.value>0);
  $("categoryLegend").innerHTML=active.length?active.map(x=>`<span><i style="background:${categoryColors[x.name]}"></i>${x.name} · ${money(x.value)}</span>`).join(""):'<span>No category data yet</span>';
}
function rowHTML(t, withDelete=false) {
  return `<tr><td><div class="desc-cell"><span class="transaction-icon">${categoryIcons[t.category]||"＋"}</span>${escapeHTML(t.title)}</div></td><td><span class="category-pill">${escapeHTML(t.category)}</span></td><td>${prettyDate(t.date)}</td><td class="align-right amount">${money(t.amount)}</td>${withDelete?`<td class="align-right"><button class="delete-btn" data-delete="${t.id}" aria-label="Delete ${escapeHTML(t.title)}">Delete</button></td>`:""}</tr>`;
}
function renderRecent(items) {
  const sorted=[...items].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,5);
  $("recentRows").innerHTML=sorted.map(t=>rowHTML(t)).join("");
  $("recentEmpty").classList.toggle("hidden",sorted.length>0);
}
function renderTransactions() {
  const q=$("searchInput").value.toLowerCase(), cat=$("categoryFilter").value;
  const filtered=[...transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).filter(t=>(t.title.toLowerCase().includes(q)||t.category.toLowerCase().includes(q))&&(cat==="all"||t.category===cat));
  $("allRows").innerHTML=filtered.map(t=>rowHTML(t,true)).join("");
  $("allEmpty").classList.toggle("hidden",filtered.length>0);
  $("transactionCount").textContent=`${filtered.length} ${filtered.length===1?"expense":"expenses"}`;
}
function renderBudget(items,spent,remaining,pct) {
  $("budgetInput").value=budget; $("summarySpent").textContent=money(spent); $("summaryBudget").textContent=money(budget);
  $("summaryRemaining").textContent=money(Math.max(0,remaining)); $("summaryCount").textContent=items.length;
  $("wideProgress").style.width=Math.min(pct,100)+"%";
}
function openModal() {
  $("expenseModal").classList.remove("hidden"); $("expenseDate").value=localDateString(); $("expenseTitle").focus();
}
function closeModal() { $("expenseModal").classList.add("hidden"); $("expenseForm").reset(); }
function deleteTransaction(id) {
  transactions=transactions.filter(t=>String(t.id)!==String(id)); save(); renderAll(); showToast("Expense deleted.");
}
function exportCSV() {
  if (!transactions.length) { showToast("There are no transactions to export."); return; }
  const rows=[["Description","Category","Date","Amount (PKR)"],...transactions.map(t=>[t.title,t.category,t.date,t.amount])];
  const csv=rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"}), url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download="pocketwise-transactions.csv"; a.click(); URL.revokeObjectURL(url);
}
function wireEvents() {
  ["navOpenApp","mobileOpenApp","heroOpenApp","ctaOpenApp"].forEach(id=>$(id).addEventListener("click",()=>openDashboard()));
  $("backHome").addEventListener("click",e=>{e.preventDefault();showLanding();});
  $("mobileBack").addEventListener("click",showLanding);
  document.querySelectorAll(".side-link").forEach(b=>b.addEventListener("click",()=>{showSection(b.dataset.section);renderAll();}));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{showSection(b.dataset.go);renderAll();}));
  ["addExpenseTop","addExpenseTransactions"].forEach(id=>$(id).addEventListener("click",openModal));
  $("closeModal").addEventListener("click",closeModal); $("cancelModal").addEventListener("click",closeModal);
  $("expenseModal").addEventListener("click",e=>{if(e.target===$("expenseModal"))closeModal();});
  $("quickExpenseForm").addEventListener("submit",e=>{
    e.preventDefault();
    const title=$("quickTitle").value.trim(), amount=Number($("quickAmount").value), category=$("quickCategory").value;
    if(!title||!Number.isFinite(amount)||amount<=0){showToast("Enter a description and a valid amount.");return;}
    transactions.push({id:Date.now(),title,amount,category,date:localDateString()}); save(); $("quickExpenseForm").reset(); renderAll(); showToast("Expense added to your transactions.");
  });
  $("expenseForm").addEventListener("submit",e=>{
    e.preventDefault();
    const title=$("expenseTitle").value.trim(), amount=Number($("expenseAmount").value), date=$("expenseDate").value, category=$("expenseCategory").value;
    if(!title||!Number.isFinite(amount)||amount<=0||!date){showToast("Please enter valid expense details.");return;}
    transactions.push({id:Date.now(),title,amount,category,date}); save(); closeModal(); renderAll(); showToast("Expense saved successfully.");
  });
  $("searchInput").addEventListener("input",renderTransactions); $("categoryFilter").addEventListener("change",renderTransactions);
  $("clearFilters").addEventListener("click",()=>{$("searchInput").value="";$("categoryFilter").value="all";renderTransactions();});
  $("allRows").addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(b&&confirm("Delete this expense?"))deleteTransaction(b.dataset.delete);});
  $("exportCsv").addEventListener("click",exportCSV);
  $("saveBudget").addEventListener("click",()=>{
    const value=Number($("budgetInput").value);
    if(!Number.isFinite(value)||value<=0){showToast("Enter a budget greater than zero.");return;}
    budget=value;save();renderAll();showToast("Monthly budget updated.");
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});
}
wireEvents();
