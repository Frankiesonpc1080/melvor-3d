const key = 'island-display-v1';
export function displaySettings(sc,ui) {
  const opts = {quality:'auto', motion:matchMedia('(prefers-reduced-motion:reduce)').matches, size:100, stats:false};
  try { Object.assign(opts, JSON.parse(localStorage.getItem(key))); } catch {}
  const output = document.createElement('output');
  output.style.cssText='position:fixed;left:50%;bottom:38px;transform:translateX(-50%);z-index:22;padding:5px 12px;border-radius:9px;background:#092d31ed;color:#ffe3ab;font:12px monospace;pointer-events:none;white-space:nowrap';
  const css=document.createElement('style');
  css.textContent='body.calm-ui :is(button,.action-card,.toast,.skill-row){animation:none!important;transition:none!important} body[style*="--isle-font"] :is(.modal-card,.action-card,.card-meta,.subtab,.btn,.osrs-chat-line){font-size:var(--isle-font)}';
  document.head.append(css);
  document.body.append(output);
  let auto=innerWidth<720?1:2, frames=0, time=0, stable=0;
  function apply(){
    const quality=opts.quality==='auto'?auto:({mobile:0,balanced:1,high:2}[opts.quality]??1);
    const ratio=Math.min(devicePixelRatio,[.8,1.25,2][quality]);
    if(sc.renderer.getPixelRatio()!==ratio)sc.renderer.setPixelRatio(ratio);
    sc.renderer.shadowMap.enabled=quality>0;
    sc.effects.limit=opts.motion?18:[60,135,240][quality];
    sc.reducedMotion=!!opts.motion;
    sc.peerRange=[19,32,52][quality];
    sc.controls.enableDamping=!opts.motion;
    output.hidden=!opts.stats;
    document.body.classList.toggle('calm-ui',opts.motion);
    if(opts.size===100) document.body.style.removeProperty('--isle-font');
    else document.body.style.setProperty('--isle-font',Math.max(12,Math.min(20,14*opts.size/100))+'px');
  }
  apply();
  ui.displaySettings=parent=>{
    const box=document.createElement('details');
    box.className='extra-tools';
    box.innerHTML='<summary>Graphics & accessibility</summary><label>Quality <select name="quality"><option value="auto">Automatic</option><option value="mobile">Mobile</option><option value="balanced">Balanced</option><option value="high">High</option></select></label><br><label>Text size <select name="size"><option value="100">Default</option><option value="115">Large</option><option value="135">Extra large</option></select></label><br><label><input type="checkbox" name="motion"> Reduce motion & particles</label><br><label><input type="checkbox" name="stats"> Show FPS, draw calls & GPU resources</label>';
    parent.querySelector('.save-tools').before(box);
    for(const field of box.querySelectorAll('input,select')){
      const prop=field.type==='checkbox'?'checked':'value';
      field[prop]=opts[field.name];
      field.onchange=()=>{
        opts[field.name]=field.name==='size'?Number(field.value):field[prop];
        apply();
        try {localStorage.setItem(key,JSON.stringify(opts))} catch {}
      };
    }
  };
  return dt=>{
    if(dt<=0||dt>1)return;
    frames++;time+=dt;
    if(time<3)return;
    const fps=frames/time, info=sc.renderer.info;
    if(opts.stats)output.textContent=Math.round(fps)+' FPS · '+info.render.calls+' draws · '+info.memory.geometries+' meshes · '+info.memory.textures+' textures';
    if(opts.quality==='auto'){
      const next=fps<25?auto-1:fps>52 && ++stable>=4?auto+1:auto;
      if(fps<=52)stable=0;
      if(next!==auto && next>=0 && next<=2){auto=next;stable=0;apply()}
    }
    frames=time=0;
  };
}
