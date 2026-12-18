import { useEffect, useState } from "react";
import { getPhoto, initial, onPhotoChange } from "../../utils/avatar";

// Photo du compte si elle existe, sinon la lettre de l'e-mail dans un rond (comme Facebook)
export default function Avatar({ user, size = 36, className = "" }) {
  const [photo, setPhoto] = useState(() => getPhoto(user));
  useEffect(() => {
    setPhoto(getPhoto(user));
    return onPhotoChange(() => setPhoto(getPhoto(user)));
  }, [user?.id, user?.photo]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = { width: size, height: size, fontSize: size * 0.45 };
  return photo ? (
    <img src={photo} alt="" style={box} className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span aria-hidden="true" style={box} className={`grid shrink-0 place-items-center rounded-full bg-brand font-bold text-white ${className}`}>{initial(user)}</span>
  );
}
