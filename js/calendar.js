// ============================================================
// CALENDAR.JS – Componente de Calendario Interactivo
// ============================================================

class Calendar {
  constructor(containerId, houseId, options = {}) {
    this.container = document.getElementById(containerId);
    this.houseId   = houseId;
    this.options   = options; // { onSelect, adminMode }
    this.today     = new Date();
    this.today.setHours(0,0,0,0);

    // Estado de vista
    this.viewYear  = this.today.getFullYear();
    this.viewMonth = this.today.getMonth(); // 0-indexed

    // Selección del usuario
    this.checkIn  = null;
    this.checkOut = null;
    this.selecting = false; // true = esperando check-out

    this.revision=0;
    this.render();
    setInterval(()=>{if(!document.hidden)this.renderMonth()},30000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.renderMonth()});
  }

  render() {
    this.container.innerHTML = `
      <div class="calendar-legend">
        <div class="legend-item"><div class="legend-dot low"></div> Disponible</div>
        <div class="legend-item"><div class="legend-dot blocked"></div> No disponible</div>
        <div class="legend-item"><div class="legend-dot selected"></div> Seleccionado</div>
      </div>
      <div class="cal-actions"><span aria-live="polite" class="cal-note"></span><button type="button" class="cal-clear">Borrar fechas</button></div>
      <div class="calendar-wrap" id="${this.container.id}_wrap"></div>
    `;
    this.clearButton=this.container.querySelector('.cal-clear');
    this.clearButton.onclick=()=>this.reset();
    this.renderMonth();
  }

  async renderMonth() {
    this.clearButton.disabled=!this.checkIn;
    this.container.querySelector('.cal-note').textContent=!this.checkIn?'Elige el ingreso':this.checkOut?'Fechas seleccionadas':'Elige la salida';
    const wrap = document.getElementById(`${this.container.id}_wrap`);
    const DAYS = ["Do","Lu","Ma","Mi","Ju","Vi","Sá"];
    const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

    const firstDay = new Date(this.viewYear, this.viewMonth, 1);
    const lastDay  = new Date(this.viewYear, this.viewMonth + 1, 0);
    const startDow = firstDay.getDay(); // 0=Sunday
    const totalDays = lastDay.getDate();

    const rev=++this.revision;
    const monthKey=this.toDateStr(firstDay).slice(0,7);
    this.loading=true;
    wrap.inert=this.shownMonth!==monthKey;
    if(!wrap.children.length)wrap.textContent='Consultando disponibilidad…';
    wrap.setAttribute('aria-busy','true');
    try{
      const month=this.toDateStr(firstDay).slice(0,7);
      const arrival=this.selecting?this.toDateStr(this.checkIn):null;
      const data=await bookingAPI({op:'calendar',houseId:this.houseId,month,arrival});
      if(rev!==this.revision)return;
      this.disabled=new Set(data.disabled);
    }catch{
      if(rev===this.revision){
        this.loading=false;
        this.queued=null;
        wrap.inert=false;
        wrap.innerHTML='<button type="button">No se pudo consultar disponibilidad. Reintentar</button>';
        wrap.firstChild.onclick=()=>this.renderMonth();
      }
      return;
    }
    wrap.inert=false;
    this.loading=false;
    this.shownMonth=monthKey;
    wrap.removeAttribute('aria-busy');
    let html = `
      <div class="calendar-nav">
        <button class="cal-nav-btn" id="calPrev">‹</button>
        <span class="cal-month-title">${MONTHS[this.viewMonth]} ${this.viewYear}</span>
        <button class="cal-nav-btn" id="calNext">›</button>
      </div>
      <div class="cal-grid">
        ${DAYS.map(d => `<div class="cal-day-header">${d}</div>`).join("")}
    `;

    // Celdas vacías antes del primer día
    for (let i = 0; i < startDow; i++) {
      html += `<div class="cal-day empty"></div>`;
    }

    // Días del mes
    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(this.viewYear, this.viewMonth, day);
      d.setHours(12,0,0,0);
      const classes = this.getDayClasses(d);
      const dateStr = this.toDateStr(d);
      html += `<div class="cal-day ${classes}" data-date="${dateStr}">${day}</div>`;
    }

    html += `</div>`;
    wrap.innerHTML = html;

    // Eventos
    document.getElementById("calPrev").addEventListener("click", () => this.prevMonth());
    document.getElementById("calNext").addEventListener("click", () => this.nextMonth());
    wrap.querySelectorAll(".cal-day[data-date]").forEach(el => {
      el.addEventListener("click", () => this.handleDayClick(el));
      el.addEventListener("mouseover", () => this.handleDayHover(el));
    });
    const queued=this.queued;
    this.queued=null;
    if(queued && queued.startsWith(monthKey)){
      const day=wrap.querySelector('[data-date="'+queued+'"]');
      if(this.disabled.has(queued))showToast("Sin disponibilidad para esas fechas","error");
      else if(day)this.handleDayClick(day);
    }
  }

  getDayClasses(date) {
    const classes = [];

    if (date < this.today) { classes.push("past"); return classes.join(" "); }

    // Hoy
    if (this.toDateStr(date) === this.toDateStr(this.today)) classes.push("today");

    // Disponible (precio único todo el año)
    classes.push("low-season-day");

    // Ocupado / Bloqueado
    if(this.disabled.has(this.toDateStr(date)))classes.push('blocked-day');

    // Selección
    if (this.checkIn && this.toDateStr(date) === this.toDateStr(this.checkIn)) {
      classes.push("selected-start");
    }
    if (this.checkOut && this.toDateStr(date) === this.toDateStr(this.checkOut)) {
      classes.push("selected-end");
    }
    if (this.checkIn && this.checkOut && date > this.checkIn && date < this.checkOut) {
      classes.push("in-range");
    }

    return classes.join(" ");
  }

  handleDayClick(el) {
    const clicked=el.dataset.date;
    if(this.checkIn && clicked===this.toDateStr(this.checkIn))return this.reset();
    if(this.checkOut && clicked===this.toDateStr(this.checkOut)){
      this.queued=null;
      this.checkOut=null;
      this.selecting=true;
      this.options.onStart?.();
      return this.renderMonth();
    }
    if(this.loading){this.queued=el.dataset.date;return}
    const dateStr = el.dataset.date;
    const date = new Date(dateStr + "T12:00:00");

    if (el.classList.contains("past") || el.classList.contains("occupied") || el.classList.contains("blocked-day")) return;

    if (!this.selecting) {
      this.options.onStart?.();
      // Primera selección: check-in
      this.checkIn  = date;
      this.checkOut = null;
      this.selecting = true;
    } else {
      // Segunda selección: check-out
      if (date <= this.checkIn) {
        // Reinicia si seleccionó antes del check-in
        this.checkIn  = date;
        this.checkOut = null;
      } else {
        this.checkOut  = date;
        this.selecting = false;
        if (this.options.onSelect) {
          this.options.onSelect(this.checkIn, this.checkOut);
        }
      }
    }

    this.renderMonth();
  }

  handleDayHover(el) {
    if (!this.selecting || !this.checkIn) return;
    const dateStr = el.dataset.date;
    const hoverDate = new Date(dateStr + "T12:00:00");
    if (this.disabled.has(dateStr) || hoverDate <= this.checkIn) return;

    // Highlight rango provisional
    const wrap = document.getElementById(`${this.container.id}_wrap`);
    wrap.querySelectorAll(".cal-day[data-date]").forEach(dayEl => {
      const d = new Date(dayEl.dataset.date + "T12:00:00");
      dayEl.classList.remove("in-range", "selected-end");
      if (d > this.checkIn && d < hoverDate) dayEl.classList.add("in-range");
      if (this.toDateStr(d) === this.toDateStr(hoverDate)) dayEl.classList.add("selected-end");
    });
  }

  prevMonth() {
    if (this.viewMonth === 0) { this.viewMonth = 11; this.viewYear--; }
    else this.viewMonth--;
    this.renderMonth();
  }

  nextMonth() {
    if (this.viewMonth === 11) { this.viewMonth = 0; this.viewYear++; }
    else this.viewMonth++;
    this.renderMonth();
  }

  reset() {
    this.options.onStart?.();
    this.queued=null;
    this.checkIn  = null;
    this.checkOut = null;
    this.selecting = false;
    this.renderMonth();
  }

  toDateStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2,"0");
    const d = String(date.getDate()).padStart(2,"0");
    return `${y}-${m}-${d}`;
  }
}
