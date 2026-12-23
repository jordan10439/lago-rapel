// ============================================================
// ADMIN.JS – Panel de Administración Mirador Llallauquén
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  const HOUSE_IDS = [1, 2, 3];
  const HOUSE_NAMES = {
    1: "Casa 1 – Santa Eliana 294",
    2: "Cabaña 1 – Santa Eliana 353",
    3: "Cabaña 2 – Santa Eliana 353"
  };

  // ── Login ──────────────────────────────────────────────
  const loginSection = document.getElementById("loginSection");
  const adminApp     = document.getElementById("adminApp");

  const el=id=>document.getElementById(id);
  let state;
  StorageManager.getAllRequests=()=>state.rows.filter(r=>r.status!=='block');
  StorageManager.getBlockedDates=id=>state.rows.filter(r=>r.status==='block'&&r.houseId===id).map(r=>({...r,start:r.checkIn,end:r.checkOut}));
  async function checkAuth(){
    try{state=await bookingAPI({op:'read'});showApp();draw();if(location.hash==="#calendario")el("jumpMonth").click();if(location.hash==="#nueva-reserva"){history.replaceState(null,"",location.pathname);openStay()}}
    catch(e){if(state)alert(e.message);else location.reload()}
  }
  el('loginForm').onsubmit=async e=>{
    e.preventDefault();
    try{
      await bookingAPI({op:'login',user:el('loginUser').value,pass:el('loginPass').value});
      el('loginPass').value='';
      await checkAuth();
    }catch{el('loginError').textContent='Revisa el correo electrónico y la contraseña o vuelve a intentarlo.';el('loginError').classList.add('show')}
  };
  el('logoutBtn').onclick=async()=>{await bookingAPI({op:'logout'});location.reload()};
  function showApp() {
    loginSection.style.display = "none";
    adminApp.style.display = "grid";
    loadDashboard();
    loadSolicitudesPanel();
    loadReservationsPanel();
    loadBlockDatesPanel();
    initContentEditor();
  }

  // ── Navigation ─────────────────────────────────────────
  document.querySelectorAll(".admin-nav-item").forEach(item => {
    item.addEventListener("click", () => {
      const panel = item.dataset.panel;el('newStay').hidden=panel==='panelReservations';
      window.scrollTo(0,0);document.querySelector('.admin-content').scrollTop=0;
      document.querySelectorAll(".admin-nav-item").forEach(i => i.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
      item.classList.add("active");
      document.getElementById(panel)?.classList.add("active");
    });
  });

  // ══════════════════════════════════════════════════════
  // PANEL 1: DASHBOARD
  // ══════════════════════════════════════════════════════
  function loadDashboard() {
    const requests = StorageManager.getAllRequests();
    const pending  = requests.filter(r => r.status === "pending");
    const accepted = requests.filter(r => r.status === "accepted");

    const today        = new Date().toISOString().split("T")[0];
    const totalRevenue = accepted.reduce((s, r) => s + (r.totalPrice || 0), 0);

    setEl("stat-pending", pending.length);
    setEl("stat-active",  accepted.length);
    setEl("stat-casa1",   accepted.filter(r => r.houseId === 1).length);
    setEl("stat-casa2",   accepted.filter(r => r.houseId === 2).length);
    setEl("stat-casa3",   accepted.filter(r => r.houseId === 3).length);
    setEl("stat-revenue", formatCLP(totalRevenue));
    const known=accepted.filter(r=>r.paid!=null);
    setEl('paySummary','Abonado '+formatCLP(known.reduce((s,r)=>s+r.paid,0))+' · Por cobrar '+formatCLP(known.reduce((s,r)=>s+r.totalPrice-r.paid,0))+' · Sin registrar '+(accepted.length-known.length));

    const upcoming = accepted
      .filter(r => r.checkOut >= today)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .slice(0, 5);

    const tbody = document.getElementById("upcomingBody");
    if (tbody) {
      tbody.innerHTML = upcoming.length === 0
        ? `<tr><td colspan="5" class="empty-state">No hay próximas reservas</td></tr>`
        : upcoming.map(r => `
          <tr>
            <td><span class="res-badge house${r.houseId === 1 ? 1 : 2}">${HOUSE_NAMES[r.houseId] || r.houseName}</span></td>
            <td>${r.guestName || `${r.firstName || ""} ${r.lastName || ""}`}</td>
            <td>${r.checkIn} · ${r.arrival||"12:30"} → ${r.checkOut} · ${r.departure||"12:00"}</td>
            <td>${r.persons} personas</td>
            <td>${payment(r)}</td>
          </tr>
        `).join("");
    }
  }

  // ══════════════════════════════════════════════════════
  // PANEL 2: RESERVAS CONFIRMADAS (desde solicitudes aceptadas)
  // ══════════════════════════════════════════════════════
  function loadReservationsPanel() {
    HOUSE_IDS.forEach(id => renderReservationTable(id));

    document.getElementById("resFilter")?.addEventListener("change", (e) => {
      const val = e.target.value;
      HOUSE_IDS.forEach(id => {
        const wrap = document.getElementById(`resTable${id}Wrap`);
        if (wrap) wrap.style.display = (val === "all" || val === String(id)) ? "block" : "none";
      });
    });
  }

  function renderReservationTable(houseId) {
    const tbody = document.getElementById(`resBody${houseId}`);
    if (!tbody) return;
    const list = StorageManager.getAllRequests()
      .filter(r => r.houseId === houseId && r.status === "accepted")
      .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-state">Sin reservas confirmadas</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(r => {
      const nights = r.nights || Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 86400000);
      return `<tr>
        <td>${r.guestName || `${r.firstName || ""} ${r.lastName || ""}`}</td>
        <td>${r.checkIn} · ${r.arrival||"12:30"}</td>
        <td>${r.checkOut} · ${r.departure||"12:00"}</td>
        <td>${nights}</td>
        <td>${r.persons} personas</td>
        <td>${payment(r)}</td>
        <td><button class="del-btn" onclick="deleteSolicitud(${r.id})">🗑 Eliminar</button></td>
      </tr>`;
    }).join("");
  }

  // ══════════════════════════════════════════════════════
  // PANEL 3: BLOQUEAR FECHAS
  // ══════════════════════════════════════════════════════
  function loadBlockDatesPanel() {
    HOUSE_IDS.forEach(id => renderBlockedList(id));

    const blockForm = document.getElementById("blockForm");
    if (blockForm) {
      blockForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const houseId = parseInt(document.getElementById("blockHouse").value);
        const start   = document.getElementById("blockStart").value;
        const end     = document.getElementById("blockEnd").value;
        const reason  = document.getElementById("blockReason").value;

        if (!start || !end || start > end) {
          showAdminToast("Fechas inválidas", "error");
          return;
        }

        if(await change({op:'block',houseId,checkIn:start,checkOut:end,reason}))blockForm.reset();
      });
    }
  }

  function renderBlockedList(houseId) {
    const list = StorageManager.getBlockedDates(houseId);
    const el   = document.getElementById(`blockedList${houseId}`);
    if (!el) return;

    if (list.length === 0) {
      el.innerHTML = `<div class="empty-state">Sin fechas bloqueadas</div>`;
      return;
    }

    el.innerHTML = list.map(b => `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:rgba(255,255,255,0.04);border-radius:8px;margin-bottom:8px;">
        <div>
          <span style="color:#fff;font-size:0.88rem;">📅 ${b.start} → ${b.end}</span>
          ${b.reason ? `<span style="color:rgba(255,255,255,0.5);font-size:0.8rem;margin-left:8px;">${b.reason}</span>` : ""}
        </div>
        <button class="del-btn" onclick="deleteBlock(${houseId}, ${b.id})">Eliminar</button>
      </div>
    `).join("");
  }

  window.deleteBlock=(_,id)=>remove(id);
  // ── Admin Toast ────────────────────────────────────────
  function showAdminToast(msg, type = "info") {
    const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add("toast-exit"); setTimeout(() => toast.remove(), 350); }, 3000);
  }

  // ── Utils ──────────────────────────────────────────────
  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  // ══════════════════════════════════════════════════════
  // PANEL 4: EDITAR PROPIEDADES (imágenes, desc, dirección)
  // ══════════════════════════════════════════════════════
  function initContentEditor() {
    HOUSE_IDS.forEach(id => {
      const house      = CONFIG.houses[id];
      const previewImg = document.getElementById(`previewImg${id}`);
      const imgInput   = document.getElementById(`imgInput${id}`);
      const descInput  = document.getElementById(`descInput${id}`);
      const addrInput  = document.getElementById(`addrInput${id}`);
      const saveBtn    = document.getElementById(`saveEdit${id}`);
      const resetBtn   = document.getElementById(`resetEdit${id}`);

      const savedImg  = StorageManager.get(`custom_img_${id}`);
      const savedDesc = StorageManager.get(`custom_desc_${id}`);
      const savedAddr = StorageManager.get(`custom_addr_${id}`);

      if (savedImg  && previewImg) previewImg.src = savedImg;
      if (!savedImg && previewImg) previewImg.src = house.img;
      if (descInput) descInput.value = savedDesc || house.description;
      if (addrInput) addrInput.value = savedAddr || house.address;

      imgInput?.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { showAdminToast("Imagen muy grande (máx 5MB)", "error"); return; }
        const reader = new FileReader();
        reader.onload = (ev) => {
          StorageManager.set(`custom_img_${id}`, ev.target.result);
          if (previewImg) previewImg.src = ev.target.result;
          showAdminToast(`✅ Imagen principal de ${house.name} actualizada`, "success");
        };
        reader.readAsDataURL(file);
      });

      saveBtn?.addEventListener("click", () => {
        const desc = descInput?.value?.trim();
        const addr = addrInput?.value?.trim();
        if (desc) StorageManager.set(`custom_desc_${id}`, desc);
        if (addr) StorageManager.set(`custom_addr_${id}`, addr);
        showAdminToast(`✅ ${house.name} guardada`, "success");
      });

      resetBtn?.addEventListener("click", () => {
        if (!confirm(`¿Restaurar ${house.name} a valores originales?`)) return;
        StorageManager.remove(`custom_img_${id}`);
        StorageManager.remove(`custom_desc_${id}`);
        StorageManager.remove(`custom_addr_${id}`);
        if (previewImg) previewImg.src = house.img;
        if (descInput)  descInput.value = house.description;
        if (addrInput)  addrInput.value = house.address;
        showAdminToast(`↺ ${house.name} restaurada`, "info");
      });

      const galleryInput = document.getElementById(`galleryInput${id}`);
      galleryInput?.addEventListener("change", (e) => {
        const files = Array.from(e.target.files);
        let processed = 0;
        files.forEach(file => {
          if (file.size > 8 * 1024 * 1024) {
            showAdminToast(`"${file.name}" muy grande (máx 8MB)`, "error");
            return;
          }
          const reader = new FileReader();
          reader.onload = (ev) => {
            StorageManager.addGalleryImage(id, ev.target.result);
            processed++;
            if (processed === files.length) {
              showAdminToast(`✅ ${processed} foto(s) agregada(s) a ${house.name}`, "success");
              renderGalleryAdmin(id);
            }
          };
          reader.readAsDataURL(file);
        });
        e.target.value = "";
      });

      renderGalleryAdmin(id);
    });
  }

  function renderGalleryAdmin(houseId) {
    const container = document.getElementById(`galleryPreview${houseId}`);
    if (!container) return;
    const photos = StorageManager.getGallery(houseId);
    if (!photos.length) {
      container.innerHTML = `<div style="font-size:0.8rem;color:rgba(255,255,255,0.3);padding:8px 0;">Sin fotos en galería</div>`;
      return;
    }
    container.innerHTML = photos.map(img => `
      <div class="admin-gallery-thumb-wrap">
        <img src="${img.data}" class="admin-gallery-thumb" alt="Foto galería">
        <button class="admin-gallery-del" onclick="deleteGalleryImg(${houseId},${img.id})" title="Eliminar foto">✕</button>
      </div>
    `).join("");
  }

  window.deleteGalleryImg = function(houseId, imgId) {
    StorageManager.removeGalleryImage(houseId, imgId);
    renderGalleryAdmin(houseId);
    showAdminToast("Foto eliminada", "success");
  };

  // ── Solicitudes de Reserva ─────────────────────────────
  let currentFilter = "pending";
  el('guestSearch').oninput=renderSolicitudes;
  document.querySelectorAll('.admin-nav-item,#logoutBtn').forEach(node=>{
    node.tabIndex=0;node.setAttribute('role','button');
    node.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();node.click()}};
  });
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
    if(b.dataset.go==='panelSolicitudes'){el('guestSearch').value='';filterSolicitudes('pending')}
    document.querySelector('[data-panel="'+b.dataset.go+'"]').click();
  });

  function loadSolicitudesPanel() {
    renderSolicitudes();
    updateSolicitudesBadge();
  }

  function updateSolicitudesBadge() {
    const pending = StorageManager.getAllRequests().filter(r => r.status === "pending");
    const badge   = document.getElementById("solicitudesBadge");
    if (!badge) return;
    if (pending.length > 0) {
      badge.textContent = pending.length;
      badge.style.display = "inline-block";
    } else {
      badge.style.display = "none";
    }
  }

  window.filterSolicitudes = function(status) {
    currentFilter = status;
    renderSolicitudes();
  };

  function renderSolicitudes() {
    const container = document.getElementById("solicitudesList");
    if (!container) return;

    let list = StorageManager.getAllRequests();
    if (currentFilter !== "all") {
      list = list.filter(r => r.status === currentFilter);
    }
    const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const term=normalize(el('guestSearch').value.trim());
    list=list.filter(r=>normalize([r.guestName,r.firstName,r.lastName,r.checkIn,r.checkOut,formatDateCL(r.checkIn),formatDateCL(r.checkOut)].join(' ')).includes(term)).reverse();
    document.querySelectorAll('[id^="fBtn_"]').forEach(b=>b.setAttribute('aria-pressed',String(b.id==='fBtn_'+currentFilter)));

    if (!list.length) {
      const labels = {
        all:      "No hay solicitudes aún.",
        pending:  "No hay solicitudes pendientes.",
        accepted: "No hay solicitudes aceptadas.",
        rejected: "No hay solicitudes rechazadas."
      };
      container.innerHTML = `<div style="color:rgba(255,255,255,0.5);text-align:center;padding:40px;">${term ? "Sin resultados para esta búsqueda." : labels[currentFilter] || "Sin resultados."}</div>`;
      return;
    }

    const STATUS_LABELS = {
      pending:  { label: "⏳ Pendiente", color: "#fde047", bg: "rgba(234,179,8,0.15)"  },
      accepted: { label: "✅ Aceptada",  color: "#86efac", bg: "rgba(22,163,74,0.15)"  },
      rejected: { label: "❌ Rechazada", color: "#fca5a5", bg: "rgba(220,38,38,0.12)"  }
    };

    container.innerHTML = list.map(req => {
      const st     = STATUS_LABELS[req.status] || STATUS_LABELS.pending;
      const dt     = new Date(req.createdAt);
      const dtStr  = `${dt.toLocaleDateString("es-CL")} ${dt.toLocaleTimeString("es-CL", {hour:"2-digit",minute:"2-digit"})}`;
      const nights = req.nights || Math.round((new Date(req.checkOut) - new Date(req.checkIn)) / 86400000);
      const total  = (req.totalPrice || 0).toLocaleString("es-CL");

      const actionBtns = req.status === "pending" ? `
        <div style="display:flex;gap:10px;margin-top:16px;">
          <button onclick="acceptSolicitud(${req.id})"
            style="flex:1;background:#16a34a;color:#fff;border:none;border-radius:8px;padding:10px 0;font-weight:700;cursor:pointer;font-size:0.9rem;">
            ✅ Aceptar – Bloquear Fechas
          </button>
          <button onclick="rejectSolicitud(${req.id})"
            style="flex:1;background:#dc2626;color:#fff;border:none;border-radius:8px;padding:10px 0;font-weight:700;cursor:pointer;font-size:0.9rem;">
            ❌ Rechazar
          </button>
        </div>` : `
        <div style="margin-top:12px;display:flex;justify-content:flex-end;">
          <button onclick="deleteSolicitud(${req.id})"
            style="background:rgba(255,255,255,0.08);color:rgba(255,255,255,0.5);border:1px solid rgba(255,255,255,0.15);border-radius:6px;padding:6px 14px;cursor:pointer;font-size:0.78rem;">
            🗑 Eliminar del historial
          </button>
        </div>`;

      return `
        <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:20px;margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            <div>
              <div style="font-weight:700;font-size:1rem;color:#fff;">🏡 ${req.status==='pending'&&req.houseId!==1?'Cabañas Santa Eliana 353 · '+(req.suggestion?'Sugerencia: '+HOUSE_NAMES[req.suggestion]:'Sin disponibilidad'):HOUSE_NAMES[req.houseId]}</div>
              <div style="font-size:0.78rem;color:rgba(255,255,255,0.45);margin-top:2px;">Solicitud recibida: ${dtStr}</div>
            </div>
            <span style="background:${st.bg};color:${st.color};border-radius:999px;padding:4px 12px;font-size:0.78rem;font-weight:700;white-space:nowrap;">${st.label}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;font-size:0.85rem;">
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">NOMBRE</span><strong style="color:#fff;">${req.firstName || ""} ${req.lastName || ""}</strong></div>
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">PERSONAS</span><strong style="color:#fff;">${req.manual?req.persons+" · Manual":req.persons+" ("+req.adults+" adultos, "+req.children+" niños)"}</strong></div>
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">INGRESO</span><strong style="color:#fff;">${req.checkIn} · ${req.arrival||"12:30"}</strong></div>
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">RETIRO</span><strong style="color:#fff;">${req.checkOut} · ${req.departure||"12:00"}</strong></div>
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">NOCHES</span><strong style="color:#fff;">${nights}</strong></div>
            <div><span style="color:rgba(255,255,255,0.45);display:block;font-size:0.72rem;margin-bottom:2px;">PAGOS</span><strong style="color:#a3e635;font-size:1rem;">${req.status==="rejected"?"$"+total:payment(req)}</strong></div>
          </div>
          ${req.status==='pending'&&req.houseId!==1?'<select class="chooseUnit" id="pick'+req.id+'"><option value="0">Asignación sugerida</option><option value="2">Cabaña 1</option><option value="3">Cabaña 2</option></select>':''}
          ${actionBtns}
        </div>`;
    }).join("");
  }

  const dlg=el('stayDialog'),form=el('stayForm'),fields=form.elements;
  let editing,openedVersion;
  function balance(){
    const total=Number(fields.totalPrice.value),paid=Number(fields.paid.value);
    fields.paid.max=String(total);
    el('outstanding').textContent=!fields.totalPrice.value||!fields.paid.value?'Completa ambos montos':paid>total?'El abono supera el total':paid===total?'Pagado · Saldo $0':'Saldo pendiente '+formatCLP(total-paid);
  }
  function openStay(r){
    editing=r;openedVersion=state.version;
    form.reset();el('stayError').textContent='';
    el('stayFields').hidden=el('stayFields').disabled=!!r;
    el('stayTitle').textContent=r?'Reserva #'+r.id:'Reserva manual';
    el('stayInfo').textContent=r?r.guestName+' · '+r.persons+(r.persons===1?' persona':' personas')+' · '+HOUSE_NAMES[r.houseId]+' · '+formatDateCL(r.checkIn)+' al '+formatDateCL(r.checkOut):'Al guardar se confirmará la reserva y se ocuparán las noches seleccionadas.';
    fields.totalPrice.value=r?.totalPrice??'';
    fields.paid.value=r?(r.paid??''):0;
    fields.arrival.value=r?.arrival||'12:30';fields.departure.value=r?.departure||'12:00';
    el('staySave').textContent=r?'Guardar':'Confirmar reserva';
    balance();dlg.showModal();dlg.scrollTop=0;
  }
  el('newStay').onclick=el('addFromReservations').onclick=()=>openStay();
  el('stayClose').onclick=()=>dlg.close();
  el('markPaid').onclick=()=>{
    const amount=fields.totalPrice;
    if(!amount.reportValidity())return;
    fields.paid.value=amount.value;
    balance();
    el('outstanding').textContent+=editing?' · Pulsa Guardar para registrar el pago.':' · Confirma la reserva para registrar el pago.';
  };
  form.oninput=balance;
  form.onsubmit=async e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form));
    for(const key of ['houseId','persons','paid','totalPrice'])if(key in data)data[key]=Number(data[key]);
    el('staySave').disabled=true;
    try{
      await bookingAPI({...data,op:editing?'payment':'manual',id:editing?.id,version:openedVersion});
      dlg.close();
      if(!editing){
        el('period').value=data.checkIn.slice(0,7);chosenUnit=data.houseId;chosenDate=data.checkIn;
        el('resFilter').value='all';
        el('resFilter').dispatchEvent(new Event('change'));
        document.querySelector('[data-panel="panelReservations"]').click();
      }
      await refresh().catch(()=>location.reload());
      if(!editing)el('resBody'+data.houseId).closest('.admin-card')?.scrollIntoView({block:'start'});
      showAdminToast(editing?'Cambios guardados':'Reserva registrada y fechas ocupadas','success');
    }catch(err){el('stayError').textContent=err.message;el('stayError').scrollIntoView({block:'nearest'})}
    finally{el('staySave').disabled=false}
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-stay]');
    if(b)openStay(state.rows.find(r=>r.id===Number(b.dataset.stay)));
  });
  function payment(r){
    return '<div class="payRow">Total '+formatCLP(r.totalPrice||0)+'<br>'+
    (r.paid==null?'Abono sin registrar':'Abonado '+formatCLP(r.paid)+'<br><b>'+(r.paid===r.totalPrice?'✓ Pagado · ':'')+'Saldo '+formatCLP(r.totalPrice-r.paid)+'</b>')+
    '<br><button type="button" class="payBtn" data-stay="'+r.id+'">Editar pagos y horarios</button></div>';
  }
  async function refresh(){
    const fresh=await bookingAPI({op:'read'});
    if(fresh.version<state.version)return;
    state=fresh;
    renderSolicitudes();updateSolicitudesBadge();loadDashboard();
    HOUSE_IDS.forEach(id=>{renderReservationTable(id);renderBlockedList(id)});
    draw();
  }
  async function change(payload,preview=false){
    const data={...payload,version:state.version};
    try{
      if(preview){
        const {changes}=await bookingAPI(data);
        if(!changes.length)return alert('La distribución actual ya es óptima.');
        const lines=changes.map(c=>c.name+' · '+c.start+' → '+c.end+' · '+HOUSE_NAMES[c.to]);
        if(!confirm(lines.join('\n')+'\n\n¿Aplicar esta distribución?'))return;
        data.apply=true;
      }
      await bookingAPI(data);
      await refresh();showAdminToast('Cambios guardados','success');return true;
    }catch(e){alert(e.message);await refresh().catch(()=>location.reload())}
  }
  function remove(id){
    if(confirm('¿Eliminar este registro y liberar sus fechas si corresponde?'))return change({op:'delete',id})
  }
  window.acceptSolicitud=id=>change({op:'accept',id,unit:Number(el('pick'+id)?.value)||0},true);
  window.rejectSolicitud=id=>confirm('¿Rechazar la solicitud?')&&change({op:'reject',id});
  window.deleteSolicitud=remove;
  el('refresh').onclick=()=>refresh().catch(()=>location.reload());
  el('optimize').onclick=()=>change({op:'optimize'},true);
  let chosenUnit=1,chosenDate='';
  const santiagoDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago'}).format(new Date());
  function daySpans(rows,id,date){
    const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
    return rows.filter(r=>r.houseId===id&&r.checkIn<=date&&r.checkOut>=date&&['accepted','block'].includes(r.status)).map(r=>{
      const blocked=r.status==='block';
      const start=r.checkIn===date?mins(r.arrival||'12:30'):0;
      const late=r.checkOut===date&&r.departure>'12:00';
      const end=r.checkOut===date&&!late?mins(r.departure||'12:00'):1440;
      return {r,start,end,blocked,late};
    }).filter(v=>v.end>v.start).sort((a,b)=>a.start-b.start);
  }
  function stayColor(id){
    return ['#553391','#174990','#842351','#81330b','#124558','#412666','#982531'][id%7];
  }
  function visitDay(date,spans){
    const visits=spans.filter(v=>!v.blocked);
    if(!visits.length){el('dayInfo').scrollIntoView({block:'nearest'});return}
    if(visits.length===1){openStay(visits[0].r);return}
    const pick=el('stayPick'),rows=el('pickRows');rows.replaceChildren();
    el('pickTitle').textContent=formatDateCL(date)+' · '+visits.length+' reservas';
    for(const {r} of visits){
      const action=r.checkOut===date?'Salida '+(r.departure||'12:00'):'Ingreso '+(r.arrival||'12:30');
      button(rows,action+' · #'+r.id+' · '+r.guestName+' · '+r.persons+(r.persons===1?' persona':' personas'),()=>{pick.close();openStay(r)});
      rows.lastElementChild.style.backgroundColor=stayColor(r.id);
    }
    pick.showModal();
  }
  function paintMonth(){
    const month=el('period').value;if(!month)return;
    const today=santiagoDate(),[year,m]=month.split('-').map(Number);
    const grid=el('dayGrid'),info=el('dayInfo');
    grid.replaceChildren();
    if(!chosenDate.startsWith(month))chosenDate=today.startsWith(month)?today:month+'-01';
    document.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.unit===chosenUnit)));
    const pad=n=>String(n).padStart(2,'0');
    const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60);
    const describe=v=>v.late?"Salida a las "+v.r.departure+" · Tarde completa bloqueada":(v.blocked?'Bloqueado':'Ocupado')+' '+clock(v.start)+' – '+clock(v.end);
    const days=new Date(year,m,0).getDate();
    for(let n=1;n<=days;n++){
      const date=month+'-'+pad(n),spans=daySpans(state.rows,chosenUnit,date);
      const b=document.createElement('button');b.type='button';
      if(n===1)b.style.gridColumnStart=String((new Date(year,m-1,1).getDay()+6)%7+1);
      b.setAttribute('aria-label',formatDateCL(date)+' '+(spans.map(v=>describe(v)+(v.blocked?'':' · #'+v.r.id+' '+v.r.guestName)).join(', ')||'Libre'));
      if(date===today)b.setAttribute('aria-current','date');
      b.setAttribute('aria-pressed',String(date===chosenDate));
      for(const v of spans){
        const mark=document.createElement('i');
        mark.style.left=v.start/14.4+'%';mark.style.width=(v.end-v.start)/14.4+'%';
        if(v.blocked)mark.className='hold';
        b.append(mark);
      }
      const num=document.createElement('span');num.textContent=n;b.append(num);
      for(const {r,blocked} of spans){
        if(blocked)continue;
        const tag=document.createElement('small');
        tag.textContent='#'+r.id;tag.style.backgroundColor=stayColor(r.id);b.append(tag);
      }
      b.title=b.getAttribute('aria-label');
      b.onclick=()=>{chosenDate=date;paintMonth();grid.children[n-1].focus({preventScroll:true});visitDay(date,spans)};grid.append(b);
      if(date!==chosenDate)continue;
      info.replaceChildren();
      const title=document.createElement('strong');title.textContent=HOUSE_NAMES[chosenUnit].split(' – ')[0]+' · '+formatDateCL(date);info.append(title);
      if(!spans.length)info.append(' · Libre todo el día');
      for(const v of spans){
        const line=document.createElement('p'),r=v.r;
        line.textContent=(v.blocked?'':'#'+r.id+' · ')+describe(v)+' · '+(r.guestName||r.reason||'Bloqueo');info.append(line);
        if(!v.blocked)button(info,'Abrir reserva #'+r.id,()=>openStay(r));
      }
      if(!spans.some(v=>v.late||v.r.checkOut>date)){
        button(info,'Agregar reserva',()=>{openStay();fields.houseId.value=chosenUnit;fields.checkIn.value=date});
      }
    }
  }
  el('jumpMonth').onclick=()=>{
    document.querySelector('[data-panel="panelDashboard"]').click();
    el('units').scrollIntoView({block:'start'});
  };
  document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{chosenUnit=Number(b.dataset.unit);paintMonth()});
  function stepMonth(delta){
    const [y,m]=(el('period').value||santiagoDate().slice(0,7)).split('-').map(Number);
    const d=new Date(y,m-1+delta,1);
    el('period').value=toISODate(d).slice(0,7);draw();
  }
  el('goBackMonth').onclick=()=>stepMonth(-1);
  el('goNextMonth').onclick=()=>stepMonth(1);
  el('period').value=santiagoDate().slice(0,7);
  el('period').onchange=draw;
  function button(parent,label,action){
    const b=document.createElement('button');b.textContent=label;b.onclick=action;parent.append(b);
  }
  function draw(){
    paintMonth();
    const migration=el('migration');
    const requests=StorageManager.get('requests',[]);
    const blocks=HOUSE_IDS.flatMap(houseId=>StorageManager.get('blocked_'+houseId,[]).map(b=>({...b,houseId,checkIn:b.start,checkOut:b.end})));
    const history=HOUSE_IDS.flatMap(houseId=>StorageManager.get('reservations_'+houseId,[]).map(a=>({...a,houseId})));
    migration.textContent=state.ready?'':'Antes de confirmar reservas, importa los datos de cada navegador anterior y revisa las fechas. ';
    if(requests.length||blocks.length||history.length){
      button(migration,'Importar datos locales ('+requests.length+' solicitudes, '+blocks.length+' bloqueos)',()=>confirm('Se conservarán los originales. Los bloqueos asociados a una reserva se cuentan una sola vez. ¿Importar?')&&change({op:'import',requests,blocks,history}));
    }
    if(history.length)migration.append(' Hay '+history.length+' registros históricos locales sin bloqueo. Verifica los vigentes antes de habilitar confirmaciones.');
    if(state.archive?.length){
      const details=document.createElement('details'),summary=document.createElement('summary');
      summary.textContent='Historial anterior sin bloqueo ('+state.archive.length+')';
      details.append(summary);
      for(const h of state.archive){
        const line=document.createElement('p');
        line.textContent=HOUSE_NAMES[h.houseId]+' · '+(h.guestName||h.name||'Sin nombre')+' · '+(h.checkIn||h.start||'')+' → '+(h.checkOut||h.end||'');
        details.append(line);
      }
      migration.append(details);
    }
    if(!state.ready)button(migration,'Habilitar confirmaciones',()=>confirm('¿Revisaste las reservas y bloqueos de todos los dispositivos anteriores?')&&change({op:'ready'}));
    const month=el('period').value;if(!month)return;
    const list=state.rows.filter(r=>['accepted','block'].includes(r.status)&&r.checkIn.slice(0,7)<=month&&(r.checkOut>month+'-01'||(r.checkOut===month+'-01'&&r.departure>'12:00'))).sort((a,b)=>a.checkIn.localeCompare(b.checkIn));
    const box=el('assignments');box.replaceChildren();
    for(const id of [1,2,3]){
      const h=document.createElement('h4');h.textContent=HOUSE_NAMES[id];box.append(h);
      const items=list.filter(r=>r.houseId===id);
      if(!items.length)box.append('Todo el mes disponible');
      for(const r of items){
        const line=document.createElement('div');box.append(line);
        line.textContent=r.checkIn+' → '+r.checkOut+' · '+(r.guestName||'Bloqueo · '+r.reason);
        if(r.status==='accepted'){line.append(' · Salida '+(r.departure||'12:00'));button(line,'Pagos y horarios',()=>openStay(r))}
        if(r.status==='block'||id===1)continue;
        if(!r.locked&&!r.immutable)button(line,'Mover a Cabaña '+(4-id),()=>change({op:'move',id:r.id,unit:5-id},true));
        button(line,r.locked?'🔒 Desbloquear':'Fijar asignación',()=>change({op:'lock',id:r.id}));
      }
    }
    const table=document.createElement('table');
    table.innerHTML='<thead><tr><th>Noche</th><th>Casa 1</th><th>Cabaña 1</th><th>Cabaña 2</th></tr></thead>';
    const days=new Date(...month.split('-').map(Number),0).getDate();
    for(let i=1;i<=days;i++){
      const date=month+'-'+String(i).padStart(2,'0');
      const row=table.insertRow(-1);row.insertCell().textContent=i;
      for(const id of [1,2,3]){
        const item=list.find(r=>r.houseId===id&&r.checkIn<=date&&(date<r.checkOut||(date===r.checkOut&&r.departure>'12:00')));
        const cell=row.insertCell();cell.textContent=item?(item.guestName||item.reason):'Libre';
        cell.className=!item?'free':item.status==='block'?'blocked':'booked';
      }
    }
    el('nights').replaceChildren(table);
  }
  const tables=document.querySelectorAll('.reservation-table');
  for(const table of tables){
    const label=()=>table.querySelectorAll('tbody tr').forEach(row=>Array.from(row.cells).forEach((c,i)=>{
      if(!c.hasAttribute('colspan'))c.dataset.label=table.querySelectorAll('thead th')[i]?.textContent||'';
    }));
    new MutationObserver(label).observe(table,{subtree:true,childList:true});label();
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  checkAuth();
});
