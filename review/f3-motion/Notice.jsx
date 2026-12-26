import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Notice({entry,notify}) {
  const {id,text,undo}=entry;
  useEffect(()=>{
    if(undo)return;
    const timer=setTimeout(()=>notify(queue=>queue.filter(n=>n.id!==id)),4000);
    return ()=>clearTimeout(timer);
  },[id,notify,undo]);
  const close=()=>notify(queue=>queue.filter(n=>n.id!==id));
  return <div className="u-toast" data-confirm={!!undo||/^(Enquiry|Message sent)/.test(text)||text.startsWith("Changes saved")}>{(undo||/^(Enquiry|Message sent)/.test(text)||text.startsWith("Changes saved"))&&<span aria-hidden="true" className="s-receipt"><span className="tick32"/></span>}{text}
    {undo && <button onClick={()=>{undo();close();}}>Undo</button>}
    <button aria-label="Dismiss" onClick={close}><X/></button></div>;
}
