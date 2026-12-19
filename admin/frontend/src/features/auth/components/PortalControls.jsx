export default function PortalControls({lang,setLang,dark,setDark}){
 return <div className="flex gap-2 justify-end"><select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value)} className="rounded border p-2"><option value="fr">FR</option><option value="en">EN</option><option value="ar">العربية</option></select><button type="button" aria-label="Theme" onClick={()=>setDark(v=>!v)} className="rounded border px-3">{dark?"☀":"☾"}</button></div>;
}
