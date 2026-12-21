// ============================================================
// STORAGE.JS – LocalStorage wrapper para Lago Rapel
// ============================================================

const StorageManager = {
  PREFIX: "lagorapel_",

  set(key, value) {
    try { localStorage.setItem(this.PREFIX + key, JSON.stringify(value)); }
    catch(e) { console.warn("Storage error:", e); }
  },

  get(key, fallback = null) {
    try {
      const item = localStorage.getItem(this.PREFIX + key);
      return item !== null ? JSON.parse(item) : fallback;
    } catch(e) { return fallback; }
  },

  remove(key) { localStorage.removeItem(this.PREFIX + key); },

  // ── Galería de fotos por casa ─────────────────────────────
  getGallery(houseId)    { return this.get(`gallery_${houseId}`, []); },
  addGalleryImage(houseId, base64) {
    const gallery = this.getGallery(houseId);
    gallery.push({ id: Date.now(), data: base64 });
    this.set(`gallery_${houseId}`, gallery);
  },
  removeGalleryImage(houseId, imageId) {
    const gallery = this.getGallery(houseId).filter(img => img.id !== imageId);
    this.set(`gallery_${houseId}`, gallery);
  },

};
async function bookingAPI(data){
  const response=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error||'Error de conexión');
  return result;
}
