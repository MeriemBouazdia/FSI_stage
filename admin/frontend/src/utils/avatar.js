// Photo de profil : gardée sur l'appareil, par compte (le back-end n'a pas encore de colonne « photo »).
// Si l'API renvoie un jour `user.photo`, elle est utilisée en priorité.
const key = (id) => `stagepro-photo-${id}`;
const EVT = "stagepro-photo";

export const getPhoto = (user) => (user ? user.photo || localStorage.getItem(key(user.id)) || "" : "");

export function setPhoto(id, dataUrl) {
  if (dataUrl) localStorage.setItem(key(id), dataUrl);
  else localStorage.removeItem(key(id));
  window.dispatchEvent(new Event(EVT));
}
export const onPhotoChange = (fn) => { window.addEventListener(EVT, fn); return () => window.removeEventListener(EVT, fn); };

// Nom affiché : celui du compte ; à défaut, la partie avant @ de l'e-mail
export const displayName = (u) => (u?.nom || "").trim() || (u?.email || "").split("@")[0] || "Utilisateur";
// Initiale : première lettre de l'e-mail, en majuscule (sinon du nom)
export const initial = (u) => ((u?.email || u?.nom || "?").trim()[0] || "?").toUpperCase();
export const ROLE_LABELS = { etudiant: "Étudiant", encadrant: "Encadrant", admin: "Administrateur", responsable:"Responsable" };

// Redimensionne l'image choisie (carré 256 px, JPEG) pour qu'elle reste légère
export function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = Object.assign(document.createElement("canvas"), { width: size, height: size });
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image illisible.")); };
    img.src = url;
  });
}
