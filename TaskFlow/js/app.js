const STORAGE_KEY = "taskflow.tasks.v1";
let tasks = loadTasks();
let editingId = null;
let overviewChart = null, statusChart = null, priorityChart = null, calendar = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const makeId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  renderAll();
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function isOverdue(task) {
  return !!task.dueDate && task.dueDate < todayISO() && task.status !== "Completed";
}
function formatDate(date) {
  if (!date) return "No due date";
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {day:"numeric", month:"short", year:"numeric"});
}
function priorityClass(value) { return `priority-${value.toLowerCase()}`; }
function statusClass(value) { return `status-${value.toLowerCase().replaceAll(" ", "-")}`; }
function openModal(task = null) {
  editingId = task?.id || null;
  $("modalTitle").textContent = task ? "Edit task" : "Create a task";
  $("saveTaskButton").textContent = task ? "Save changes" : "Save task";
  $("taskTitle").value = task?.title || "";
  $("taskDescription").value = task?.description || "";
  $("taskCategory").value = task?.category || "Personal";
  $("taskPriority").value = task?.priority || "Medium";
  $("taskStatus").value = task?.status || "Pending";
  $("taskDue").value = task?.dueDate || "";
  $("taskModal").classList.add("open");
  $("taskModal").setAttribute("aria-hidden", "false");
  setTimeout(() => $("taskTitle").focus(), 50);
}
function closeModal() {
  $("taskModal").classList.remove("open");
  $("taskModal").setAttribute("aria-hidden", "true");
  $("taskForm").reset();
  editingId = null;
}
function upsertTask(event) {
  event.preventDefault();
  const title = $("taskTitle").value.trim();
  if (!title) return;
  const existing = tasks.find(t => t.id === editingId);
  const task = {
    id: editingId || makeId(), title,
    description: $("taskDescription").value.trim(),
    category: $("taskCategory").value,
    priority: $("taskPriority").value,
    status: $("taskStatus").value,
    dueDate: $("taskDue").value,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  if (existing) tasks = tasks.map(t => t.id === editingId ? task : t);
  else tasks.unshift(task);
  closeModal();
  saveTasks();
  showToast(existing ? "Task updated successfully." : "Task created successfully.");
}
function setTaskStatus(id, status) {
  tasks = tasks.map(t => t.id === id ? {...t, status, updatedAt:new Date().toISOString()} : t);
  saveTasks();
}
function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task || !confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  showToast("Task deleted.");
}
function duplicateTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  tasks.unshift({...task, id:makeId(), title:`${task.title} (copy)`, status:"Pending", createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()});
  saveTasks();
  showToast("Task duplicated.");
}
function taskCard(task) {
  const due = task.dueDate ? formatDate(task.dueDate) : "No due date";
  return `<article class="task-card">
    <div class="task-card-top">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHTML(task.title)} completed" data-action="complete" data-id="${task.id}" ${task.status === "Completed" ? "checked" : ""}>
      <div class="task-card-content">
        <h3 class="${task.status === "Completed" ? "done" : ""}">${escapeHTML(task.title)}</h3>
        ${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ""}
      </div>
    </div>
    <div class="task-card-tags"><span class="category-tag">${escapeHTML(task.category)}</span><span class="priority-tag ${priorityClass(task.priority)}">${escapeHTML(task.priority)} priority</span><span class="status-tag ${statusClass(task.status)}">${escapeHTML(task.status)}</span></div>
    <div class="task-card-footer"><span class="due-label ${isOverdue(task) ? "overdue" : ""}">${isOverdue(task) ? "Overdue · " : "Due · "}${due}</span>
      <div class="card-actions"><button class="mini-button" data-action="edit" data-id="${task.id}">Edit</button><button class="mini-button" data-action="duplicate" data-id="${task.id}" title="Duplicate">Copy</button><button class="mini-button" data-action="delete" data-id="${task.id}" title="Delete">Delete</button></div>
    </div></article>`;
}
function taskRow(task) {
  return `<div class="task-row"><input class="task-check" type="checkbox" data-action="complete" data-id="${task.id}" aria-label="Complete task" ${task.status === "Completed" ? "checked" : ""}>
    <div class="task-row-main"><div class="task-row-title ${task.status === "Completed" ? "done" : ""}">${escapeHTML(task.title)}</div><div class="task-row-meta">${escapeHTML(task.category)} · ${task.dueDate ? formatDate(task.dueDate) : "No due date"}</div></div>
    <span class="priority-tag ${priorityClass(task.priority)}">${task.priority}</span></div>`;
}
function renderDashboard() {
  const total = tasks.length, completed = tasks.filter(t => t.status === "Completed").length;
  const inProgress = tasks.filter(t => t.status === "In Progress").length, overdue = tasks.filter(isOverdue).length;
  $("totalStat").textContent = total; $("completedStat").textContent = completed;
  $("progressStat").textContent = inProgress; $("overdueStat").textContent = overdue;
  $("navTaskCount").textContent = total;
  const percent = total ? Math.round(completed / total * 100) : 0;
  $("completionPercent").textContent = `${percent}%`; $("completionBar").style.width = `${percent}%`;
  $("completionMessage").textContent = total ? `${completed} of ${total} tasks completed.` : "Create your first task to see your progress.";
  const recent = [...tasks].sort((a,b) => b.createdAt.localeCompare(a.createdAt)).slice(0,5);
  $("recentTasks").innerHTML = recent.length ? recent.map(taskRow).join("") : `<div class="empty-state"><strong>No tasks yet</strong>Create a task to get started.</div>`;
  const upcoming = tasks.filter(t => t.dueDate && t.status !== "Completed" && t.dueDate >= todayISO()).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,3);
  $("upcomingTasks").innerHTML = upcoming.length ? upcoming.map(t=>`<div class="upcoming-item"><div class="upcoming-date">${formatDate(t.dueDate)}</div><div class="upcoming-title">${escapeHTML(t.title)}</div><div class="upcoming-category">${escapeHTML(t.category)} · ${escapeHTML(t.priority)} priority</div></div>`).join("") : `<div class="empty-state">No upcoming deadlines. You're all caught up!</div>`;
  renderOverviewChart();
}
function filteredTasks() {
  const query = $("searchInput").value.trim().toLowerCase();
  const status = $("statusFilter").value, category = $("categoryFilter").value, priority = $("priorityFilter").value;
  const result = tasks.filter(t => {
    const matchesText = !query || `${t.title} ${t.description} ${t.category}`.toLowerCase().includes(query);
    return matchesText && (status === "all" || t.status === status) && (category === "all" || t.category === category) && (priority === "all" || t.priority === priority);
  });
  const sort = $("sortFilter").value;
  const rank = {High:3, Medium:2, Low:1};
  return result.sort((a,b) => sort === "due" ? (a.dueDate || "9999").localeCompare(b.dueDate || "9999") : sort === "priority" ? rank[b.priority]-rank[a.priority] : sort === "title" ? a.title.localeCompare(b.title) : b.createdAt.localeCompare(a.createdAt));
}
function renderTasks() {
  const filtered = filteredTasks();
  $("taskResultCount").textContent = `${filtered.length} ${filtered.length === 1 ? "task" : "tasks"}`;
  $("allTasks").innerHTML = filtered.length ? filtered.map(taskCard).join("") : `<div class="panel empty-state" style="grid-column:1/-1"><strong>No matching tasks</strong>Try changing your filters or create a new task.</div>`;
}
function chartDefaults() {
  return {responsive:true, maintainAspectRatio:false, plugins:{legend:{labels:{usePointStyle:true,boxWidth:8,font:{family:"DM Sans",size:10},color:getComputedStyle(document.body).getPropertyValue("--muted")}}}};
}
function renderOverviewChart() {
  if (!window.Chart) return;
  const data = ["Completed","In Progress","Pending"].map(s => tasks.filter(t=>t.status===s).length);
  if (overviewChart) overviewChart.destroy();
  overviewChart = new Chart($("overviewChart"), {type:"doughnut",data:{labels:["Completed","In Progress","Pending"],datasets:[{data,backgroundColor:["#16a36a","#8b5cf6","#cbd5e1"],borderWidth:0,hoverOffset:5}]},options:{...chartDefaults(),cutout:"72%",plugins:{legend:{position:"bottom",labels:{usePointStyle:true,boxWidth:7,padding:14,font:{family:"DM Sans",size:10}}}}}});
}
function renderAnalytics() {
  const total=tasks.length, completed=tasks.filter(t=>t.status==="Completed").length;
  const now=new Date(); const weekEnd=new Date(); weekEnd.setDate(now.getDate()+7);
  $("rateStat").textContent=`${total?Math.round(completed/total*100):0}%`;
  $("highStat").textContent=tasks.filter(t=>t.priority==="High" && t.status!=="Completed").length;
  $("weekStat").textContent=tasks.filter(t=>t.dueDate && t.dueDate>=todayISO() && new Date(`${t.dueDate}T00:00:00`)<=weekEnd && t.status!=="Completed").length;
  if (!window.Chart) return;
  const opts=chartDefaults();
  if(statusChart) statusChart.destroy();
  statusChart=new Chart($("statusChart"),{type:"bar",data:{labels:["Pending","In Progress","Completed"],datasets:[{label:"Tasks",data:["Pending","In Progress","Completed"].map(s=>tasks.filter(t=>t.status===s).length),backgroundColor:["#cbd5e1","#8b5cf6","#2563eb"],borderRadius:7,maxBarThickness:48}]},options:{...opts,scales:{y:{beginAtZero:true,ticks:{precision:0},grid:{color:"#edf1f7"}},x:{grid:{display:false}}},plugins:{legend:{display:false}}}});
  if(priorityChart) priorityChart.destroy();
  priorityChart=new Chart($("priorityChart"),{type:"doughnut",data:{labels:["High","Medium","Low"],datasets:[{data:["High","Medium","Low"].map(p=>tasks.filter(t=>t.priority===p).length),backgroundColor:["#ef8b72","#f2bd59","#54b98a"],borderWidth:0}]},options:{...opts,cutout:"65%"}});
  const cats=["Personal","Work","Study","Shopping"];
  $("categoryBreakdown").innerHTML=cats.map(c=>`<div class="category-box"><strong>${tasks.filter(t=>t.category===c).length}</strong><span>${c}</span></div>`).join("");
}
function renderCalendar() {
  const el=$("calendar");
  if (!window.FullCalendar || !el) { el.innerHTML="<p class='muted'>Calendar library could not load. Check your internet connection.</p>"; return; }
  if (!calendar) {
    calendar=new FullCalendar.Calendar(el,{initialView:"dayGridMonth",height:"auto",headerToolbar:{left:"prev,next today",center:"title",right:"dayGridMonth,timeGridWeek,listWeek"},events:[],eventClick(info){const task=tasks.find(t=>t.id===info.event.id);if(task)openModal(task);},dateClick(info){openModal({dueDate:info.dateStr});}});
    calendar.render();
  }
  calendar.removeAllEvents();
  tasks.filter(t=>t.dueDate).forEach(t=>calendar.addEvent({id:t.id,title:t.title,start:t.dueDate,allDay:true,backgroundColor:t.status==="Completed"?"#16a36a":t.priority==="High"?"#e78a72":"#2563eb",borderColor:"transparent"}));
}
function renderAll() {
  renderDashboard(); renderTasks(); renderAnalytics();
  if(calendar) renderCalendar();
}
function showView(view) {
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  $(`${view}View`).classList.add("active");
  document.querySelectorAll(".nav-link[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  const names={dashboard:"Dashboard",tasks:"My Tasks",calendar:"Calendar",analytics:"Analytics"};
  $("breadcrumbCurrent").textContent=names[view];
  if(view==="calendar") setTimeout(renderCalendar,30);
  if(view==="analytics") renderAnalytics();
  $("sidebar").classList.remove("open");
}
function exportCSV() {
  if (!tasks.length) { showToast("There are no tasks to export yet."); return; }
  const columns=["title","description","category","priority","status","dueDate","createdAt"];
  const quote=value=>`"${String(value??"").replaceAll('"','""')}"`;
  const csv=[columns.join(","),...tasks.map(t=>columns.map(k=>quote(t[k])).join(","))].join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url;a.download=`taskflow-tasks-${todayISO()}.csv`;a.click();URL.revokeObjectURL(url);
  showToast("CSV export downloaded.");
}
async function enableNotifications() {
  if (!("Notification" in window)) { showToast("This browser does not support notifications."); return; }
  const permission=await Notification.requestPermission();
  if(permission==="granted"){showToast("Deadline notifications enabled while TaskFlow is open.");checkDeadlines();}
  else showToast("Notification permission was not granted.");
}
function checkDeadlines() {
  if (!("Notification" in window) || Notification.permission!=="granted") return;
  const today = todayISO();
  const tomorrowDate = new Date(`${today}T00:00:00`);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth()+1).padStart(2,"0")}-${String(tomorrowDate.getDate()).padStart(2,"0")}`;
  tasks.filter(t => (t.dueDate === today || t.dueDate === tomorrow) && t.status !== "Completed").forEach(t => {
    const key = `taskflow.notified.${t.id}.${t.dueDate}`;
    if (!sessionStorage.getItem(key)) {
      const when = t.dueDate === today ? "due today" : "due tomorrow";
      new Notification("TaskFlow deadline reminder", {body:`"${t.title}" is ${when}.`});
      sessionStorage.setItem(key, "1");
    }
  });
}
function handleAction(event) {
  const control=event.target.closest("[data-action]");
  if(!control)return;
  const {action,id}=control.dataset;
  if(action==="complete")setTaskStatus(id,control.checked?"Completed":"Pending");
  if(action==="edit"){const task=tasks.find(t=>t.id===id);if(task)openModal(task);}
  if(action==="delete")deleteTask(id);
  if(action==="duplicate")duplicateTask(id);
}
function init() {
  $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  $("taskForm").addEventListener("submit",upsertTask);
  ["closeModal","cancelModal"].forEach(id=>$(id).addEventListener("click",closeModal));
  $("taskModal").addEventListener("click",e=>{if(e.target===$("taskModal"))closeModal();});
  ["topAddButton","taskPageAdd","calendarAdd"].forEach(id=>$(id).addEventListener("click",()=>openModal()));
  document.querySelectorAll(".nav-link[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
  ["searchInput","statusFilter","categoryFilter","priorityFilter","sortFilter"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",renderTasks));
  $("clearFilters").addEventListener("click",()=>{["searchInput"].forEach(id=>$(id).value="");["statusFilter","categoryFilter","priorityFilter"].forEach(id=>$(id).value="all");$("sortFilter").value="created";renderTasks();});
  document.addEventListener("click",handleAction);
  ["dashboardExport","analyticsExport"].forEach(id=>$(id).addEventListener("click",exportCSV));
  $("notificationButton").addEventListener("click",enableNotifications);
  $("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");const dark=document.body.classList.contains("dark");$("themeToggle").innerHTML=`<span class="nav-icon">${dark?"☀":"◐"}</span> ${dark?"Light mode":"Dark mode"}`;localStorage.setItem("taskflow.dark",dark?"1":"0");renderAll();});
  $("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();showView("tasks");$("searchInput").focus();}});
  if(localStorage.getItem("taskflow.dark")==="1"){$("themeToggle").click();}
  renderAll();
  checkDeadlines();
  setInterval(checkDeadlines,60000);
}
document.addEventListener("DOMContentLoaded",init);
