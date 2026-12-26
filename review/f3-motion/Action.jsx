import {useRef,useState} from 'react';
import {Check,RotateCcw} from 'lucide-react';
import {receipt,buzz} from './motion33';
import {products} from '../examples';

export default function Action({study}){
  const [state,set]=useState('idle'),[count,number]=useState(0);
  const [fail,force]=useState(false);
  const [text,write]=useState('Is this available tomorrow?');
  const lock=useRef(false);
  const photos=study===6, message=study===36, pending=state==='busy', done=state==='ok';
  async function run(){
    if(lock.current)return;
    lock.current=true;set('busy');number(0);
    try {
      if(photos){
        for(const [i,p] of products.entries()){
          const img=new Image();
          img.src=p.photo;
          await img.decode();
          if(fail && i===0)throw Error('Test failure');
          number(i+1);
        }
      }else{
        if(fail)throw Error('Test failure');
        await receipt();
      }
      set('ok');buzz();
    }catch{set('error');force(false);}finally{lock.current=false;}
  }
  return <div className="s-stack">
    {message&&<label>Enquiry preview<textarea value={text} onChange={e=>{write(e.target.value);set('idle');}}/></label>}
    <button className="s-action" data-ok={done} disabled={pending||message&&!text.trim()} aria-busy={pending} onClick={run}>
      {pending ? photos?<progress aria-label="Decoded photos" value={count} max={products.length}/>:<progress aria-label="Checking local storage"/>:
        done?<span className="s-done"><Check/>{photos?'Photos checked':message?'Draft checked':'Confirmed'}</span>:
        state==='error'?<><RotateCcw/>Retry</>:photos?'Check photos':message?'Check enquiry':'Confirm changes'}
    </button>
    <small role="status">{state==='error'?'Check failed. Your input is still here.':pending&&photos?count+' of '+products.length:
      done?(photos?count+' photos decoded':message?'Enquiry ready · Nothing sent':'Local write verified'):'Offline review · No network request'}</small>
    <label><input type="checkbox" checked={fail} onChange={e=>{force(e.target.checked);set('idle');}}/> Fail next check</label>
  </div>;
}
