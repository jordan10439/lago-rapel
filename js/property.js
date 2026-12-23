// ============================================================
// PROPERTY.JS – Lógica compartida de casa1.html, cabana1.html y cabana2.html
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  const houseId = parseInt(document.body.dataset.house);
  const house   = CONFIG.houses[houseId];
  if (!house) return;

  // ── Navbar ──────────────────────────────────────────────
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar?.classList.toggle("scrolled", window.scrollY > 10);
  });
  document.getElementById("navToggle")?.addEventListener("click", () => {
    document.querySelector(".nav-links")?.classList.toggle("open");
  });

  // ── Cargar contenido personalizado (del admin) ───────────
  const customImg  = StorageManager.get(`custom_img_${houseId}`);
  const customDesc = StorageManager.get(`custom_desc_${houseId}`);
  const customAddr = StorageManager.get(`custom_addr_${houseId}`);

  // ── Hero ─────────────────────────────────────────────────
  const heroImg = document.getElementById("heroImg");
  if (heroImg) {
    heroImg.src = houseId == 1 ? (customImg || house.img) : house.img;
    heroImg.alt = `${house.displayName} – ${CONFIG.brand.name}`;
  }
  const titleEl = document.getElementById("propertyTitle");
  if (titleEl) titleEl.textContent = house.displayName;
  const addrEl = document.getElementById("propertyAddress");
  if (addrEl) addrEl.textContent = customAddr || house.address;

  // ── Descripción ──────────────────────────────────────────
  const descEl = document.getElementById("propertyDesc");
  if (descEl) descEl.textContent = customDesc || house.description;

  // ── Amenidades ───────────────────────────────────────────
  const amenGrid = document.getElementById("amenitiesGrid");
  if (amenGrid) {
    amenGrid.innerHTML = "";
    house.amenities.forEach(am => {
      const div = document.createElement("div");
      div.className = "amenity-item";
      div.innerHTML = `<span>${am.icon}</span><span>${am.text}</span>`;
      amenGrid.appendChild(div);
    });
  }

  // ── Galería de fotos ─────────────────────────────────────
  const galleryEl = document.getElementById("photoGallery");

  // Fotos estáticas por propiedad (archivos en el servidor)
  const cabinPhotos = [
      "assets/img/gallery/cabanas/matrimonial-2026.jpg",
      "assets/img/gallery/cabanas/matrimonial-ventanal-2026.jpg",
      "assets/img/gallery/cabanas/camarote-2026.jpg",
      "assets/img/gallery/cabanas/cama-ventana-2026.jpg",
      "assets/img/gallery/cabanas/dormitorio-triple-2026.jpg",
      "assets/img/gallery/cabanas/camarote-entrada-2026.jpg",
      "assets/img/gallery/cabanas/bano-2026.jpg",
      "assets/img/gallery/cabanas/sala-2026.jpg",
      "assets/img/gallery/cabanas/comedor-2026.jpg",
      "assets/img/gallery/cabanas/sala-tv-2026.jpg",
      "assets/img/gallery/cabanas/barra-2026.jpg",
      "assets/img/gallery/cabanas/cocina-2026.jpg",
      "assets/img/gallery/cabanas/cocina-barra-2026.jpg",
      "assets/img/gallery/cabanas/lavaplatos-2026.jpg",
      "assets/img/gallery/cabanas/parrilla-2026.jpg",
      "assets/img/gallery/cabanas/fachada-2026.jpg",
      "assets/img/gallery/cabanas/piscina-2026.jpg",
      "assets/img/gallery/cabanas/vista-exterior-2026.jpg"
  ];
  const STATIC_GALLERY = {
    1: [
      "assets/img/gallery/casa1/matrimonial-jardin-2026.jpg",
      "assets/img/gallery/casa1/matrimonial-ventana-2026.jpg",
      "assets/img/gallery/casa1/dormitorio-2026.jpg",
      "assets/img/gallery/casa1/camas-2026.jpg",
      "assets/img/gallery/casa1/camarote-2026.jpg",
      "assets/img/gallery/casa1/bano-2026.jpg",
      "assets/img/gallery/casa1/bano-exterior-2026.webp",
      "assets/img/gallery/casa1/living-2026.jpg",
      "assets/img/gallery/casa1/comedor-2026.jpg",
      "assets/img/gallery/casa1/cocina-2026.jpg",
      "assets/img/gallery/casa1/quincho-exterior-2026.jpg",
      "assets/img/gallery/casa1/quincho-2026.jpg",
      "assets/img/gallery/casa1/quincho-interior-2026.jpg",
      "assets/img/gallery/casa1/parrilla-2026.jpg",
      "assets/img/gallery/casa1/cocina-quincho-2026.jpg",
      "assets/img/gallery/casa1/meson-2026.jpg",
      "assets/img/gallery/casa1/lago-2026.jpg",
      "assets/img/gallery/casa1/piscina-jardin-2026.jpg",
      "assets/img/gallery/casa1/piscina-sol-2026.jpg",
      "assets/img/gallery/casa1/piscina-2026.jpg",
      "assets/img/gallery/casa1/jardin-2026.jpg",
      "assets/img/gallery/casa1/fachada-2026.jpg",
      "assets/img/gallery/casa1/entrada-lateral-2026.jpg",
      "assets/img/gallery/casa1/palmeras-2026.jpg",
      "assets/img/gallery/casa1/patio-2026.jpg",
      "assets/img/gallery/casa1/acceso-lago-2026.jpg",
      "assets/img/gallery/casa1/atardecer-2026.jpg"
    ],
    2: cabinPhotos,
    3: cabinPhotos
  };

  if (galleryEl) loadGallery();

  function loadGallery() {
    const staticPhotos = (STATIC_GALLERY[houseId] || []).map(src => ({ data: src, static: true }));
    const adminPhotos  = StorageManager.getGallery(houseId);
    const allPhotos    = [...staticPhotos, ...adminPhotos];

    if (!allPhotos.length) { galleryEl.style.display = "none"; return; }
    galleryEl.style.display = "grid";
    const photos = allPhotos.map(p=>p.data);
    galleryEl.replaceChildren();
    photos.forEach((src,i)=>{
      const thumb=document.createElement('img');
      thumb.src=src;thumb.loading='lazy';thumb.className='gallery-thumb';
      thumb.alt=house.displayName+' · Foto '+(i+1);
      thumb.tabIndex=0;thumb.setAttribute('role','button');
      thumb.onclick=()=>openLightbox(photos,i,thumb);
      thumb.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();thumb.click()}};
      galleryEl.append(thumb);
    });
  }

  function openLightbox(photos,i,thumb) {
    const box=document.createElement('dialog');
    box.className='viewer';box.setAttribute('aria-label','Galería de '+house.displayName);
    box.innerHTML='<button aria-label="Cerrar" class="close">×</button><img draggable="false"><div><button aria-label="Anterior">‹</button><output aria-live="polite"></output><button aria-label="Siguiente">›</button></div>';
    const [close,prev,next]=box.querySelectorAll('button'),img=box.querySelector('img');
    function move(step){
      i=(i+step+photos.length)%photos.length;
      img.src=photos[i];img.alt=house.displayName+' · Foto '+(i+1);
      box.querySelector('output').textContent=(i+1)+' de '+photos.length;
    }
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);close.onclick=()=>box.close();
    box.onclick=e=>{if(e.target===box)box.close()};
    box.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)};
    let start;
    box.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
    box.ontouchend=e=>{
      if(!start)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){e.preventDefault();move(dx<0?1:-1)}
    };
    box.onclose=()=>{box.remove();thumb.focus({preventScroll:true})};
    document.body.append(box);move(0);box.showModal();
  }

  // ── Mapa ─────────────────────────────────────────────────
  const mapAddrEl = document.getElementById("mapAddress");
  if (mapAddrEl) mapAddrEl.textContent = customAddr || house.address;

  // ── Calendar ─────────────────────────────────────────────
  const cal = new Calendar("calendarContainer", houseId, {
    onStart: () => {
      for(const id of ['formCheckIn','formCheckOut']){
        const field=document.getElementById(id);
        if(field)field.value='';
      }
      if(priceSummary)priceSummary.style.display="none";
      if(pricePlaceholder)pricePlaceholder.style.display="block";
    },
    onSelect: (checkIn, checkOut) => {
      updatePriceSummary(checkIn, checkOut);
    }
  });

  // ── Personas ─────────────────────────────────────────────
  const adultInput = document.getElementById("adultCount");
  const childInput = document.getElementById("childCount");
  const totalEl    = document.getElementById("totalPersons");

  function getAdults()       { return Math.max(0, parseInt(adultInput?.value) || 0); }
  function getChildren()     { return Math.max(0, parseInt(childInput?.value) || 0); }
  function getTotalPersons() { return getAdults() + getChildren(); }

  function onPersonsChange() {
    if (totalEl) totalEl.textContent = getTotalPersons();
    if (cal?.checkIn && cal?.checkOut) updatePriceSummary(cal.checkIn, cal.checkOut);
  }
  adultInput?.addEventListener("input",  onPersonsChange);
  adultInput?.addEventListener("change", onPersonsChange);
  childInput?.addEventListener("input",  onPersonsChange);
  childInput?.addEventListener("change", onPersonsChange);

  // ── Price Summary ─────────────────────────────────────────
  const pricePlaceholder = document.getElementById("pricePlaceholder");
  const priceSummary     = document.getElementById("priceSummary");

  function updatePriceSummary(checkIn, checkOut) {
    const adults   = getAdults();
    const children = getChildren();
    const persons  = adults + children;
    if (persons === 0) { showToast("Ingresa al menos 1 persona", "warning"); return; }

    const result = calculatePrice(checkIn, checkOut, persons, houseId);
    if (!result || result.nights <= 0) return;

    if (pricePlaceholder) pricePlaceholder.style.display = "none";
    if (!priceSummary) return;
    priceSummary.style.display = "block";

    const nightLabel = result.nights === 1 ? "noche" : "noches";
    const extraP     = result.extraPersons;

    let html = `
      <div class="price-summary-row">
        <span>Valor base (hasta ${result.maxIncluded} personas)</span>
        <span>${formatCLP(result.basePerNight)} &times; ${result.nights} ${nightLabel}</span>
      </div>
      <div class="price-summary-row ps-sub" style="font-weight:600;padding-top:0">
        <span style="font-size:0.78rem;opacity:0.75">Subtotal base</span>
        <span>${formatCLP(result.baseTotal)}</span>
      </div>`;

    if (extraP > 0) {
      const pLabel = extraP === 1 ? "persona" : "personas";
      html += `<div class="price-summary-row ps-extra" style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(0,0,0,0.12)">
        <span>Personas adicionales: ${extraP} ${pLabel} &times; ${formatCLP(result.extraPerPerson)} c/u &times; ${result.nights} ${nightLabel}</span>
        <span>${formatCLP(result.extraTotal)}</span>
      </div>`;
    }

    html += `
      <div style="font-size:0.74rem;opacity:0.78;margin-top:8px;padding-top:6px;border-top:1px dashed rgba(0,0,0,0.12)">
        ℹ️ Cobro <strong>por noche</strong> (ingreso 12:30 hrs a retiro 12:00 hrs del día siguiente), no por día. Adultos y niños cuentan dentro de las 8 personas.
      </div>
      <div class="price-summary-total">
        <span>💰 TOTAL (${result.nights} ${nightLabel} · ${persons} personas)</span>
        <span>${formatCLP(result.total)}</span>
      </div>`;

    priceSummary.innerHTML = html;

    // Update hidden fields
    const ciEl = document.getElementById("formCheckIn");
    const coEl = document.getElementById("formCheckOut");
    if (ciEl) ciEl.value = toISODate(checkIn);
    if (coEl) coEl.value = toISODate(checkOut);
    if (totalEl) totalEl.textContent = persons;
  }

  // ── Booking Form ─────────────────────────────────────────
  const bookingForm = document.getElementById("bookingForm");
  if (bookingForm) {
    bookingForm.addEventListener("submit", async e => {
      e.preventDefault();

      const checkIn  = cal?.checkIn;
      const checkOut = cal?.checkOut;
      if (!checkIn || !checkOut) {
        showToast("Por favor selecciona las fechas en el calendario", "error");
        return;
      }

      const adults   = getAdults();
      const children = getChildren();
      const persons  = adults + children;
      if (persons === 0) {
        showToast("Ingresa al menos 1 persona", "error");
        return;
      }

      const firstName = document.getElementById("guestFirstName")?.value?.trim();
      const lastName  = document.getElementById("guestLastName")?.value?.trim();
      if (!firstName || !lastName) {
        showToast("Ingresa tu nombre y apellido", "error");
        return;
      }

      const result = calculatePrice(checkIn, checkOut, persons, houseId);
      const nights = result?.nights || Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));

      // Guardar como SOLICITUD (no bloquea fechas hasta que admin acepte)
      const request = {
        houseId,
        houseName:    house.displayName,
        houseAddress: house.address,
        guestName:    `${firstName} ${lastName}`,
        firstName, lastName,
        checkIn:      toISODate(checkIn),
        checkOut:     toISODate(checkOut),
        nights,
        adults, children, persons,
        totalPrice:   result?.total || 0
      };
      if(bookingForm.dataset.sending)return;
      bookingForm.dataset.sending='1';
      const popup=window.open('about:blank','_blank');
      if(popup)popup.opener=null;
      try{
        const saved=await bookingAPI({...request,op:'request'});
        result.total=saved.total;
      }catch(err){
        popup?.close();
        showToast(err.message.replace(/[<>]/g,""),'error');
        cal.reset();
        return;
      }finally{delete bookingForm.dataset.sending}

      // Construir mensaje WhatsApp
      const adultsLabel   = `${adults} adulto${adults !== 1 ? "s" : ""}`;
      const childrenLabel = children > 0 ? `, ${children} niño${children !== 1 ? "s" : ""}` : "";
      const nightLabel    = nights === 1 ? "noche" : "noches";
      const msg = encodeURIComponent(
        (houseId===1 ?
        `Hola, quisiera consultar la disponibilidad de Casa 1 en ${CONFIG.brand.name}.\n` +
        `Propiedad: ${house.displayName} (${house.address})\n`  : "Solicitud de reserva – Cabañas Santa Eliana 353\n") +
        `Nombre: ${firstName} ${lastName}\n` +
        `Cantidad de personas: ${persons} (${adultsLabel}${childrenLabel})\n` +
        `Fecha de ingreso: ${formatDateCL(checkIn)}\n` +
        `Fecha de salida: ${formatDateCL(checkOut)}\n` +
        `Estadía: ${nights} ${nightLabel}\n` +
        `Total estimado: ${formatCLP(result?.total || 0)}\n\n` +
        "Me gustaría consultar si tienen disponibilidad para estas fechas. ¡Muchas gracias!"
      );

      showToast(houseId===1 ? "Abriendo WhatsApp para tu consulta…" : "✅ Solicitud guardada. Abriendo WhatsApp...", "success");

      // Reset
      bookingForm.reset();
      cal.reset();
      if (priceSummary)     priceSummary.style.display = "none";
      if (pricePlaceholder) pricePlaceholder.style.display = "block";
      if (totalEl) totalEl.textContent = "0";

      const url=`https://wa.me/${CONFIG.contact.whatsapp}?text=${msg}`;
      if(popup&&!popup.closed)popup.location.replace(url);
      else location.assign(url);
    });
  }

  // ── FAQ ──────────────────────────────────────────────────
  const faqList = document.getElementById("faqList");
  if (faqList) {
    CONFIG.faqs.forEach(faq => {
      const item = document.createElement("div");
      item.className = "faq-item";
      item.innerHTML = `
        <div class="faq-question">
          <span class="faq-question-text">${faq.q}</span>
          <span class="faq-icon">+</span>
        </div>
        <div class="faq-answer">
          <div class="faq-answer-inner">${faq.a}</div>
        </div>`;
      item.querySelector(".faq-question").addEventListener("click", () => {
        const open = item.classList.contains("open");
        faqList.querySelectorAll(".faq-item.open").forEach(el => el.classList.remove("open"));
        if (!open) item.classList.add("open");
      });
      faqList.appendChild(item);
    });
  }
});
