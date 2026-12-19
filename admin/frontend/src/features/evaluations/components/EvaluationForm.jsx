import {useState} from "react";
import Button from "../../../components/common/Button";
// Existing database stores one final grade, not separate criteria or draft state.
export default function EvaluationForm({initial,onSubmit}){
 const [grade,setGrade]=useState(initial?.grade??10),[remarque,setRemarque]=useState(initial?.remarque||""),[msg,setMsg]=useState("");
 async function submit(e){e.preventDefault();try{await onSubmit({grade:Number(grade),remarque});setMsg("Note finale publiée.")}catch(e){setMsg(e.response?.data?.message||e.message)}}
 return <form onSubmit={submit} className="max-w-md space-y-3 rounded bg-white p-5 shadow"><p>La note finale sera visible par l’étudiant.</p><label className="block">Note /20<input required type="number" step=".01" min="0" max="20" value={grade} onChange={e=>setGrade(e.target.value)} className="ml-3 rounded border p-2"/></label><label className="block">Remarques<textarea maxLength={5000} value={remarque} onChange={e=>setRemarque(e.target.value)} className="block w-full rounded border p-2"/></label><Button>Publier la note</Button>{msg&&<p role="status">{msg}</p>}</form>;
}
