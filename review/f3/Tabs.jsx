import Count from './Count';

export default function Tabs({ui,names,counts}) {
  const index=ui.nav.tab;
  return <div className="u-tabs" role="tablist" aria-label="View" data-count={names.length} data-tab={index}>
    {names.map((name,i)=><button key={name} role="tab" aria-selected={index===i} tabIndex={index===i?0:-1}
      onKeyDown={event=>{
        const key=event.key;
        const j={ArrowLeft:(index+names.length-1)%names.length,ArrowRight:(index+1)%names.length,Home:0,End:names.length-1}[key];
        if (j===undefined) return;
        event.preventDefault();
        ui.patch({tab:j});
        event.currentTarget.parentElement.children[j].focus();
      }} onClick={()=>ui.patch({tab:i})}>{name}{counts && <Count value={counts[i]}/>}</button>)}
  </div>;
}
