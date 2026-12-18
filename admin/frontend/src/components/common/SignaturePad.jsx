import { useEffect, useRef, useState } from "react";
import Button from "./Button";

export default function SignaturePad({ onChange }) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    const ratio = window.devicePixelRatio || 1;
    el.width = el.offsetWidth * ratio;
    el.height = 180 * ratio;
    const ctx = el.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, el.offsetWidth, 180);
  }, []);

  const point = (event) => {
    const rect = canvas.current.getBoundingClientRect();
    const source = event.touches?.[0] || event;
    return { x: source.clientX - rect.left, y: source.clientY - rect.top };
  };
  const start = (event) => { event.preventDefault(); drawing.current=true; const p=point(event); const ctx=canvas.current.getContext("2d"); ctx.beginPath(); ctx.moveTo(p.x,p.y); };
  const move = (event) => {
    if(!drawing.current)return;
    event.preventDefault(); const p=point(event); const ctx=canvas.current.getContext("2d");
    ctx.strokeStyle="#0f172a";ctx.lineWidth=2;ctx.lineCap="round";ctx.lineTo(p.x,p.y);ctx.stroke();setSigned(true);
  };
  const end = () => { drawing.current=false; if(signed) onChange?.(canvas.current.toDataURL("image/png")); };
  const clear=()=>{const el=canvas.current;const ctx=el.getContext("2d");ctx.clearRect(0,0,el.width,el.height);ctx.fillStyle="#fff";ctx.fillRect(0,0,el.width,el.height);setSigned(false);onChange?.("");};

  return <div>
    <canvas ref={canvas} className="h-[180px] w-full touch-none rounded-lg border border-slate-300 bg-white" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerLeave={end} />
    <div className="mt-2 flex items-center justify-between"><span className="text-xs text-slate-500">{signed ? "Signature enregistrable" : "Signez dans la zone ci-dessus"}</span><Button type="button" variant="outline" onClick={clear}>Effacer</Button></div>
  </div>;
}
