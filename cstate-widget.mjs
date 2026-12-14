const safeURL=(value,base)=>{try{const url=new URL(value,base);return ['https:','http:'].includes(url.protocol)?url.href:new URL(base).href;}catch{return base;}};
import {selectStatus,selectMetrics} from './status-contract.mjs';
export {selectStatus,selectMetrics} from './status-contract.mjs';
const iconClose='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const iconArrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
export function metricGeometry(points){
  const samples=points.slice(-60).filter(p=>Number.isFinite(Date.parse(p.at))), values=samples.filter(p=>typeof p.value==='number'&&Number.isFinite(p.value));
  if(!values.length)return null;
  const start=Date.parse(samples[0].at),end=Date.parse(samples.at(-1).at),low=Math.min(...values.map(p=>p.value)),high=Math.max(...values.map(p=>p.value));
  const extent=Math.max(0,high)-Math.min(0,low) || 1,power=10**Math.floor(Math.log10(extent/4));
  const step=([1,2,5,10].find(n=>n*power>=extent/4)||10)*power;
  const floor=Math.floor(Math.min(0,low)/step)*step,upper=Math.ceil(Math.max(0,high)/step)*step,ceiling=upper===floor?floor+step:upper;
  const span=Math.max(1,end-start),range=ceiling-floor,y=value=>72-(value-floor)/range*64;let gap=true;
  const x=stamp=>end===start?150:8+(stamp-start)/span*284;
  const intervals=samples.slice(1).map((p,i)=>Date.parse(p.at)-Date.parse(samples[i].at)).filter(n=>n>0).sort((a,b)=>a-b);
  const barWidth=end===start?16:Math.max(1,Math.min(16,(intervals[Math.floor(intervals.length/2)]||span)/span*284*.65));
  const dots=[],path=samples.map(p=>{if(typeof p.value!=='number'||!Number.isFinite(p.value)){gap=true;return '';}
    const px=x(Date.parse(p.at)),py=y(p.value);
    dots.push({x:px,y:py,value:p.value,at:p.at});const command=gap?'M':'L';gap=false;return command+px.toFixed(2)+' '+py.toFixed(2);
  }).join(' ');
  const missing=samples.filter(p=>typeof p.value!=='number'||!Number.isFinite(p.value)).map(p=>({x:x(Date.parse(p.at)),at:p.at}));
  return {path,dots,missing,barWidth,zero:y(0),floor,ceiling,start,end,low,high};
}
export class CStateWidget extends HTMLElement{
  static observedAttributes=['src','variant','theme','position','show-records','show-healthy','poll','components','record-types','show-maintenance','show-upstreams','metrics'];
  constructor(){
    super();this.attachShadow({mode:'open'});this.dismissed=null;
    this.shadowRoot.innerHTML=`<style>
      :host{--widget-bg:#fff;--widget-ink:#171c22;--widget-muted:#5f6975;--widget-accent:#bc3347;display:block;position:fixed;z-index:2147483000;bottom:max(24px,env(safe-area-inset-bottom));left:24px;width:360px;max-width:calc(100vw - 32px);font:14px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--widget-ink);color-scheme:light}
      :host([hidden]){display:none!important}:host([position$=right]){left:auto;right:24px}:host([position$=center]){left:50%;transform:translateX(-50%)}:host([position^=top]){bottom:auto;top:max(24px,env(safe-area-inset-top))}
      :host([theme=dark]){--widget-bg:#1b2027;--widget-ink:#f2f5f8;--widget-muted:#afb8c4;color-scheme:dark}
      @media(prefers-color-scheme:dark){:host(:not([theme=light])){--widget-bg:#1b2027;--widget-ink:#f2f5f8;--widget-muted:#afb8c4;color-scheme:dark}}
      *{box-sizing:border-box}::selection{background:#dce8f9;color:#171c22}a{color:inherit;text-decoration:none;text-underline-offset:3px}a:hover{text-decoration:underline}button{font:inherit}
      .surface{background:var(--widget-bg);border-radius:16px;box-shadow:0 12px 40px #10192826,0 2px 6px #10192812;padding:20px;overflow-wrap:anywhere}
      .heading{display:grid;grid-template-columns:20px 1fr 32px;gap:12px;align-items:start}.dot{height:10px;width:10px;border-radius:50%;background:var(--widget-accent);margin:6px 5px}
      h2{font-size:16px;line-height:1.4;font-weight:650;margin:0;letter-spacing:-.015em;text-wrap:pretty}.close{border:0;background:transparent;color:var(--widget-muted);padding:12px;cursor:pointer;width:44px;height:44px;margin:-10px -10px -10px 0}.close:hover{color:var(--widget-ink)}svg{width:20px;height:20px;display:block}
      .supplement{margin:14px 0 0 32px;display:grid;gap:10px}.supplement-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;border-top:1px solid #8b97a52b;padding-top:10px;font-size:12px}.supplement-row span:last-child{color:var(--widget-muted);white-space:nowrap}.metric-chart{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 24px;gap:8px;margin-top:4px}.spark{width:100%;height:80px;color:var(--widget-muted)}.metric-grid{stroke:currentColor;stroke-opacity:.2;fill:none;stroke-width:1;vector-effect:non-scaling-stroke}.metric-bar{fill:currentColor;opacity:.8}.metric-bar--last{fill:var(--widget-ink);opacity:1}.metric-missing{stroke:currentColor;stroke-width:1.3;fill:none;vector-effect:non-scaling-stroke}.metric-scale{display:flex;flex-direction:column;justify-content:space-between;padding:0 0 0;font-size:12px;color:var(--widget-muted);font-variant-numeric:tabular-nums;text-align:right}.metric-context{grid-column:1/-1;margin-right:32px;display:flex;justify-content:space-between;gap:12px;color:var(--widget-muted);font-size:12px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
      .meta{margin:8px 24px 0 32px;color:var(--widget-muted);font-size:13px}.link{display:inline-flex;align-items:center;gap:8px;margin:18px 0 0 32px;font-size:14px;font-weight:600}.link svg{width:18px;height:18px}:focus-visible{outline:2px solid var(--widget-accent);outline-offset:4px;border-radius:3px}
      :host([variant=compact]){width:max-content}.compact{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px}.compact .dot{margin:0}.compact a{font-weight:600}.compact .close{margin-left:8px}
      :host([variant=badge]){position:static!important;inset:auto!important;transform:none!important;width:max-content;max-width:100%;z-index:auto}.badge{display:flex;align-items:center;gap:8px;font-size:13px}.badge .dot{height:8px;width:8px;margin:0}
      @media(max-width:480px){:host{left:16px;bottom:max(16px,env(safe-area-inset-bottom));width:calc(100vw - 32px)}:host([position$=right]){right:16px}:host([position^=top]){top:max(16px,env(safe-area-inset-top))}.surface{padding:18px}}
      @media(prefers-reduced-motion:no-preference){.surface{animation:arrive .25s cubic-bezier(.16,1,.3,1)}@keyframes arrive{from{transform:translateY(6px)}to{transform:translateY(0)}}}
    </style><div id="content" aria-live="polite"></div>`;
  }
  connectedCallback(){this.hidden=true;this.restart();}
  disconnectedCallback(){clearInterval(this.timer);this.request?.abort();this.request=null;}
  attributeChangedCallback(name,before,after){
    if(name==='src'&&before!==after){this.payload=null;this.feedError=null;this.receivedAt=null;this.dismissed=null;this.renderedSignature=null;if(this.isConnected)this.hidden=true;}
    if(this.isConnected)this.restart();
  }
  set data(value){if(!selectStatus(value))throw new Error('Not a cState homepage feed. Use the status page URL or its root index.json.');this.payload=value;this.feedError=null;this.receivedAt=Date.now();this.render(value);}
  showUnavailable(message="Status feed unavailable"){this.feedError=message;this.render(this.payload);}
  restart(){
    clearInterval(this.timer);this.request?.abort();this.request=null;
    if(this.payload)this.render(this.payload);
    if(!this.getAttribute('src'))return;
    this.refresh();
    const seconds=Math.max(10,Number(this.getAttribute('poll'))||60);
    this.timer=setInterval(()=>{if(!document.hidden)this.refresh();},seconds*1000);
  }
  async refresh(){
    this.request?.abort();const request=new AbortController();this.request=request;
    const timeout=setTimeout(()=>request.abort(),10000);
    try{
      const root=new URL(this.getAttribute('src'),document.baseURI);
      const url=root.pathname.endsWith('.json')?root:new URL('index.json',root.href.replace(/\/?$/,'/'));
      const response=await fetch(url,{signal:request.signal,credentials:'omit'});
      if(!response.ok)throw new Error(`Status feed returned ${response.status}`);
      const data=await response.json();if(this.request!==request)return;
      this.data=data;this.dispatchEvent(new CustomEvent('cstate:load'));
    }catch(error){if(this.request===request&&this.isConnected){this.showUnavailable(error.name==='AbortError'?'Status request timed out':error.message);this.dispatchEvent(new CustomEvent('cstate:error',{detail:{message:this.feedError}}));}}
    finally{clearTimeout(timeout);}
  }
  render(data){
    const list=name=>(this.getAttribute(name) || '').split(',').map(s=>s.trim()).filter(Boolean);
    let selected=selectStatus(data,{showRecords:this.hasAttribute('show-records'),recordTypes:list('record-types'),components:list('components'),showMaintenance:this.hasAttribute('show-maintenance'),showUpstreams:this.hasAttribute('show-upstreams'),metricIds:this.hasAttribute('metrics')?list('metrics'):null});
    if(this.feedError){const previous=selected;selected={status:'unknown',indicator:'unknown',title:'Status unavailable',label:previous?`Last known: ${previous.label} · Received ${new Date(this.receivedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`:'Could not load status',key:'unavailable:'+previous?.key,href:previous?.href,attention:true,maintenance:[],upstreams:[],metrics:[]};}
    this.dispatchEvent(new CustomEvent('cstate:status',{detail:{data,selected},bubbles:true}));
    const base=safeURL(this.getAttribute('src') || data?.baseURL || '/',document.baseURI);
    const variant=this.getAttribute('variant') || 'card';
    const storageKey='cstate-widget:'+base+':'+variant;
    if(variant!=='badge'&&!this.dismissed){try{this.dismissed=sessionStorage.getItem(storageKey);}catch{}}
    this.hidden=!selected || (selected.status==='ok'&&!selected.attention&&!this.hasAttribute('show-healthy')) || variant!=='badge'&&selected.key===this.dismissed;
    if(this.hidden)return;
    this.style.setProperty('--widget-accent',({ok:'#228464',notice:'#2675b7',disrupted:'#ad6709',down:'#cf304e',unknown:'#64748b'})[selected.indicator || selected.status]);
    if(this.getAttribute('theme')==='dark')this.style.setProperty('--widget-accent',({ok:'#5fd4ae',notice:'#80bdff',disrupted:'#f0b65b',down:'#ff839a',unknown:'#a8b7cb'})[selected.indicator || selected.status]);
    const container=this.shadowRoot.getElementById('content');
    const signature=JSON.stringify({selected,base,variant});if(signature===this.renderedSignature)return;this.renderedSignature=signature;
    const focused=this.shadowRoot.activeElement,restoreFocus=focused?.matches('a')?'a':focused?.matches('button')?'button':null;container.replaceChildren();
    const root=document.createElement('div');root.setAttribute('part','surface');
    root.className=variant==='badge'?'badge':variant==='compact'?'surface compact':'surface';
    const dot=document.createElement('span');dot.className='dot';dot.setAttribute('aria-hidden','true');
    const close=document.createElement('button');close.className='close';close.type='button';close.setAttribute('aria-label','Dismiss status notice');close.innerHTML=iconClose;
    close.addEventListener('click',()=>{this.dismissed=selected.key;this.hidden=true;try{sessionStorage.setItem(storageKey,selected.key);}catch{};this.dispatchEvent(new CustomEvent('cstate:dismiss'));});
    const link=document.createElement('a');link.href=safeURL(selected.href || base,base);link.target='_blank';link.rel='noopener noreferrer';
    if(variant==='card'){
      const heading=document.createElement('div');heading.className='heading';const title=document.createElement('h2');title.textContent=selected.title;
      heading.append(dot,title,close);root.append(heading);
      if(selected.title!==selected.label){const meta=document.createElement('p');meta.className='meta';meta.textContent=selected.label;root.append(meta);}
      const supplement=document.createElement('div');supplement.className='supplement';
      const row=(name,value)=>{const r=document.createElement('div');r.className='supplement-row';const a=document.createElement('span'),b=document.createElement('span');a.textContent=name;b.textContent=value;r.append(a,b);supplement.append(r);return r;};
      for(const event of selected.maintenance.filter(e=>e.title!==selected.title).slice(0,1))row(event.title,event.state==='scheduled'?'Scheduled':'In progress');
      for(const upstream of selected.upstreams.slice(0,2))row('Upstream · '+upstream.name,({ok:'Operational',down:'Down',disrupted:'Disrupted',notice:'Notice',unknown:'Unknown'})[upstream.status]);
      for(const metric of selected.metrics.slice(0,2)){
        const r=row(metric.title,metric.value===null?'No fresh value':metric.value+' '+metric.unit), geometry=metricGeometry(metric.points);
        if(!geometry)continue;
        const plot=document.createElement('div');plot.className='metric-chart';
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','spark');svg.setAttribute('viewBox','0 0 300 80');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
        const grid=document.createElementNS(svg.namespaceURI,'path');grid.setAttribute('d',`M0 8H300M0 ${geometry.zero}H300`);grid.setAttribute('class','metric-grid');svg.append(grid);
        for(const [i,dot] of geometry.dots.entries()){
          const bar=document.createElementNS(svg.namespaceURI,'rect');bar.setAttribute('x',dot.x-geometry.barWidth/2);bar.setAttribute('y',Math.min(dot.y,geometry.zero)- (dot.value===0?1:0));bar.setAttribute('width',geometry.barWidth);bar.setAttribute('height',Math.max(2,Math.abs(dot.y-geometry.zero)));bar.setAttribute('rx','1');bar.setAttribute('class',i===geometry.dots.length-1?'metric-bar metric-bar--last':'metric-bar');svg.append(bar);
        }
        for(const gap of geometry.missing){const mark=document.createElementNS(svg.namespaceURI,'path');mark.setAttribute('d',`M${gap.x-2} ${geometry.zero-2}l4 4m-4 0l4 -4`);mark.setAttribute('class','metric-missing');svg.append(mark);}
        const axis=document.createElement('div');axis.className='metric-scale';axis.setAttribute('aria-hidden','true');
        for(const value of [geometry.ceiling,geometry.floor]){const label=document.createElement('span');label.textContent=Number(value.toPrecision(6)).toLocaleString();axis.append(label);}plot.append(svg,axis);
        const context=document.createElement('div');context.className='metric-context';
        const span=document.createElement('span'),scale=document.createElement('span');const time=value=>new Date(value).toLocaleString([], { ...(new Date(geometry.start).toDateString()!==new Date(geometry.end).toDateString()?{month:'short',day:'numeric'}:{}),hour:'numeric',minute:'2-digit'});
        span.textContent=time(geometry.start);scale.textContent=geometry.start===geometry.end?'':time(geometry.end);
        context.append(span,scale);const equivalent=document.createElement('span');equivalent.className='sr-only';equivalent.textContent=`${geometry.dots.length} observations, ${time(geometry.start)}–${time(geometry.end)}, range ${geometry.low}–${geometry.high} ${metric.unit}. ${geometry.missing.length} missing observations are marked with a cross. Scale ${geometry.floor}–${geometry.ceiling} ${metric.unit}.`;r.append(plot,context,equivalent);
      }
      if(supplement.children.length)root.append(supplement);
      link.className='link';link.append(document.createTextNode('View updates'));const arrow=document.createElement('span');arrow.innerHTML=iconArrow;link.append(arrow);root.append(link);
    }else{link.textContent=selected.label;root.append(dot,link);if(variant!=='badge')root.append(close);}
    container.append(root);if(restoreFocus)root.querySelector(restoreFocus)?.focus({preventScroll:true});
  }
}
if(!customElements.get('cstate-widget'))customElements.define('cstate-widget',CStateWidget);
