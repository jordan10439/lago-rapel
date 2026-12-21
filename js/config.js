// ============================================================
// CONFIG.JS – Configuración central Mirador Llallauquén
// ============================================================

const CONFIG = {

  // ── Marca ────────────────────────────────────────────────
  brand: {
    name: "Mirador Llallauquén",
    tagline: "Casas y cabañas vacacionales"
  },

  // ── Datos de las propiedades ─────────────────────────────
  houses: {
    1: {
      id: 1,
      name: "Casa 1",
      displayName: "Casa 1 – Santa Eliana 294",
      type: "casa",
      slug: "casa1",
      pageUrl: "casa1.html",
      address: "Santa Eliana 294, Llallauquén, Lago Rapel",
      mapsLink: "https://maps.app.goo.gl/ZRKbMKAkWGutcPvq6",
      img: "assets/img/gallery/casa1/foto1_piscina.jpg",
      pricePerNight: 120000,
      extraPersonPrice: 10000,
      maxIncluded: 8,
      description: "Acogedora casa ubicada en Santa Eliana 294, Llallauquén. Casa individual, no compartida, con terreno propio, 2 baños, piscina privada, acceso directo al Lago Rapel, WiFi y TV. Amplio jardín y espacios para disfrutar en familia.",
      amenities: [
        { icon: "🛏️", text: "3 habitaciones" },
        { icon: "🚿", text: "2 baños" },
        { icon: "🍳", text: "Cocina equipada" },
        { icon: "🏊", text: "Piscina privada" },
        { icon: "🌊", text: "Acceso al lago" },
        { icon: "🔥", text: "Quincho propio" },
        { icon: "📶", text: "WiFi" },
        { icon: "📺", text: "TV" },
        { icon: "🌿", text: "Jardín amplio" },
        { icon: "🅿️", text: "Estacionamiento" },
        { icon: "🏡", text: "Casa individual, no compartida" }
      ]
    },
    2: {
      id: 2,
      name: "Cabaña 1",
      displayName: "Cabaña 1 – Santa Eliana 353",
      type: "cabana",
      slug: "cabana1",
      pageUrl: "cabana1.html",
      address: "Santa Eliana 353, Llallauquén, Lago Rapel",
      mapsLink: "https://maps.app.goo.gl/AcaYcqvj52dAUehs5",
      img: "assets/img/casa2_exterior.png",
      pricePerNight: 100000,
      extraPersonPrice: 10000,
      maxIncluded: 8,
      description: "Cabaña independiente ubicada en Santa Eliana 353, frente al lago. Forma parte de un terreno con dos cabañas independientes. Cada cabaña cuenta con su propio quincho y espacios privados. Solo se comparte la piscina (piscina compartida), patios y algunos espacios comunes. Cuenta con WiFi y TV. Totalmente nueva del año, con todo nuevo.",
      amenities: [
        { icon: "🛏️", text: "Dormitorios cómodos" },
        { icon: "🚿", text: "1 Baño" },
        { icon: "🍳", text: "Cocina equipada" },
        { icon: "🏊", text: "Piscina compartida" },
        { icon: "🌊", text: "Lago al frente" },
        { icon: "🔥", text: "Quincho propio privado" },
        { icon: "📶", text: "WiFi" },
        { icon: "📺", text: "TV" },
        { icon: "🌿", text: "Patios y espacios comunes" },
        { icon: "🅿️", text: "Estacionamiento" },
        { icon: "✨", text: "Totalmente nueva del año" }
      ]
    },
    3: {
      id: 3,
      name: "Cabaña 2",
      displayName: "Cabaña 2 – Santa Eliana 353",
      type: "cabana",
      slug: "cabana2",
      pageUrl: "cabana2.html",
      address: "Santa Eliana 353, Llallauquén, Lago Rapel",
      mapsLink: "https://maps.app.goo.gl/AcaYcqvj52dAUehs5",
      img: "assets/img/casa2_exterior.png",
      pricePerNight: 100000,
      extraPersonPrice: 10000,
      maxIncluded: 8,
      description: "Cabaña independiente ubicada en Santa Eliana 353, frente al lago. Forma parte de un terreno con dos cabañas independientes. Cada cabaña cuenta con su propio quincho y espacios privados. Solo se comparte la piscina (piscina compartida), patios y algunos espacios comunes. Cuenta con WiFi y TV. Totalmente nueva del año, con todo nuevo.",
      amenities: [
        { icon: "🛏️", text: "Dormitorios cómodos" },
        { icon: "🚿", text: "1 Baño" },
        { icon: "🍳", text: "Cocina equipada" },
        { icon: "🏊", text: "Piscina compartida" },
        { icon: "🌊", text: "Lago al frente" },
        { icon: "🔥", text: "Quincho propio privado" },
        { icon: "📶", text: "WiFi" },
        { icon: "📺", text: "TV" },
        { icon: "🌿", text: "Patios y espacios comunes" },
        { icon: "🅿️", text: "Estacionamiento" },
        { icon: "✨", text: "Totalmente nueva del año" }
      ]
    }
  },

  // ── Precios (precio único por propiedad, sin temporadas) ──
  pricing: {
    casa1Base:   120000,
    cabanaBase:  100000,
    extraPerson: 10000,
    maxIncluded: 8
  },

  // ── Admin ─────────────────────────────────────────────────

  // ── Contacto ─────────────────────────────────────────────
  contact: {
    whatsapp: "56962849942",
    email:    "miradorllallauquen@gmail.com"
  },

  // ── Horarios ─────────────────────────────────────────────
  checkinHour:  "12:30",
  checkoutHour: "12:00",

  // ── FAQ ──────────────────────────────────────────────────
  faqs: [
    {
      q: "¿El precio es por noche o por día?",
      a: `El valor publicado es <strong>por noche, no por día</strong>.<br><br>
        Cada noche corresponde desde las <strong>12:30 hrs (check-in)</strong> hasta las <strong>12:00 hrs del día siguiente (check-out)</strong>.<br><br>
        <ul>
          <li>📌 <strong>Ejemplo:</strong> si ingresas el viernes desde las 12:30 y te retiras el domingo hasta las 12:00, corresponde a <strong>2 noches</strong> (viernes y sábado), no a 3 días.</li>
          <li>🏠 <strong>Casa 1 – Santa Eliana 294:</strong> $120.000 por noche (hasta 8 personas, adultos y niños incluidos).</li>
          <li>🏡 <strong>Cabaña 1 y Cabaña 2 – Santa Eliana 353:</strong> $100.000 por noche cada una (hasta 8 personas, adultos y niños incluidos).</li>
        </ul>`
    },
    {
      q: "¿Por qué ese precio por noche?",
      a: `El precio refleja los costos reales de mantener la propiedad operativa para cada estadía:
        <ul>
          <li>💡 <strong>Luz:</strong> el consumo eléctrico sube considerablemente con el uso</li>
          <li>💧 <strong>Agua:</strong> duchas, piscina, jardín</li>
          <li>🔥 <strong>Gas:</strong> ducha caliente, cocina</li>
          <li>🏊 <strong>Productos de piscina:</strong> cloro y mantenimiento</li>
          <li>📶 <strong>WiFi y TV</strong></li>
          <li>⛽ <strong>Bencina:</strong> cortadora de pasto</li>
          <li>🧹 <strong>Persona que limpia la casa</strong> después de cada estadía</li>
          <li>✂️ <strong>Persona que mantiene el pasto y jardín</strong></li>
          <li>🏊 <strong>Persona que mantiene la piscina</strong></li>
        </ul>
        Queremos ser transparentes: el arriendo cubre estos costos operativos reales.`
    },
    {
      q: "¿Por qué se cobran los niños igual que los adultos?",
      a: `Los niños generan los mismos (o más) costos operativos que los adultos:
        <ul>
          <li>🚿 <strong>Duchas:</strong> consumen gas y agua igual que un adulto</li>
          <li>🏊 <strong>Piscina:</strong> los niños son quienes más usan la piscina, generando mayor consumo de cloro y mantenimiento</li>
          <li>💧 <strong>Agua y gas:</strong> el consumo se calcula por uso, no por edad</li>
        </ul>
        Por eso, <strong>adultos y niños se consideran dentro de la contabilización de las 8 personas</strong> incluidas en el valor base y se cobran por igual si superan ese número.`
    },
    {
      q: "¿La Casa 1 y las Cabañas son el mismo terreno?",
      a: `<strong>No.</strong> Son propiedades <strong>completamente separadas</strong>:<br><br>
        <ul>
          <li>🏠 <strong>Casa 1 – Santa Eliana 294:</strong> casa individual, terreno propio, piscina privada, acceso al lago, WiFi y TV. No comparte nada con nadie.</li>
          <li>🏡 <strong>Cabaña 1 y Cabaña 2 – Santa Eliana 353:</strong> dos cabañas independientes totalmente nuevas del año dentro del mismo terreno, frente al lago, con WiFi y TV. Tienen piscina compartida y patios en común entre sí, pero cada cabaña cuenta con su propio quincho y espacios privados.</li>
        </ul>`
    },
    {
      q: "¿Cuántas personas puede alojar cada propiedad?",
      a: `Cada propiedad tiene una capacidad base de hasta <strong>8 personas</strong> incluidas en el valor publicado. <strong>Tanto adultos como niños se consideran dentro de esta contabilización de 8 personas.</strong><br><br>
        Si el total entre adultos y niños supera las 8 personas, cada persona adicional tiene un costo extra:
        <ul>
          <li>👥 <strong>Persona extra (sobre 8):</strong> +$10.000 por persona por noche</li>
        </ul>`
    },
    {
      q: "¿Hay descuentos o precios especiales?",
      a: `<strong>No.</strong> El valor publicado en la página es el precio por noche. <strong>No se realizan precios especiales ni descuentos personalizados.</strong><br><br>
        El precio se calcula automáticamente según:
        <ul>
          <li>🏠 La propiedad elegida (Casa 1: $120.000/noche · Cabaña 1 o 2: $100.000/noche)</li>
          <li>🌙 La cantidad de noches (no por días)</li>
          <li>👥 La cantidad de personas (hasta 8 incluidas, +$10.000 por persona extra por noche)</li>
        </ul>
        Esta política es igual para todos los arrendatarios.`
    },
    {
      q: "¿Cómo funciona la reserva?",
      a: `El proceso es simple:
        <ol>
          <li>Selecciona la propiedad que te interesa</li>
          <li>Elige tus fechas en el calendario (🟢 verde = disponible, ⚫ gris = no disponible)</li>
          <li>Ingresa nombre, apellido y cantidad de personas</li>
          <li>Revisa el precio total calculado automáticamente</li>
          <li>Abre WhatsApp desde el formulario y envía tu consulta para verificar la disponibilidad</li>
          <li>Cuando te confirmemos la disponibilidad, transfiere el <strong>abono de $100.000</strong> y envía el comprobante por WhatsApp</li>
          <li>La reserva queda confirmada una vez validado el comprobante</li>
        </ol>`
    }
  ]
};

// ── Compatibilidad: precio único sin temporadas ──────────────────────────────
function isHighSeason() {
  return false;
}

function getHousePricing(houseId) {
  const house = CONFIG.houses[houseId];
  if (house) {
    return {
      base: house.pricePerNight,
      extraPerson: house.extraPersonPrice,
      maxIncluded: house.maxIncluded
    };
  }
  return {
    base: CONFIG.pricing.casa1Base,
    extraPerson: CONFIG.pricing.extraPerson,
    maxIncluded: CONFIG.pricing.maxIncluded
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function toISODate(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function formatCLP(n) {
  return "$" + Number(n).toLocaleString("es-CL");
}

function formatDateCL(date) {
  return date.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/**
 * Calcula el precio total para un rango de fechas y cantidad de personas.
 * Precio único por noche según la propiedad (sin temporadas).
 * Retorna null si el rango es inválido.
 */
function calculatePrice(checkIn, checkOut, persons, houseId) {
  const nights = Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  if (nights <= 0) return null;

  const pricing      = getHousePricing(houseId);
  const extraPersons = Math.max(0, persons - pricing.maxIncluded);
  const baseTotal    = pricing.base * nights;
  const extraTotal   = extraPersons * pricing.extraPerson * nights;
  const total        = baseTotal + extraTotal;

  const breakdown = [];
  for (let i = 0; i < nights; i++) {
    const d = new Date(checkIn.getTime());
    d.setDate(d.getDate() + i);
    const extras = extraPersons * pricing.extraPerson;
    breakdown.push({
      date: new Date(d),
      base: pricing.base,
      extras,
      nightPrice: pricing.base + extras
    });
  }

  return {
    nights,
    breakdown,
    basePerNight: pricing.base,
    extraPerPerson: pricing.extraPerson,
    maxIncluded: pricing.maxIncluded,
    extraPersons,
    baseTotal,
    extraTotal,
    total
  };
}

if(typeof module!=="undefined") module.exports={calculatePrice};
