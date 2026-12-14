const priority={unknown:0,none:0,ok:0,notice:1,disrupted:2,down:3};
const copy={ok:'All systems operational',notice:'Maintenance in progress',disrupted:'Service disruption',down:'Major outage',unknown:'Status unknown'};
const relates=(item,components)=>!components.length||!item.affected?.length||item.affected.some(name=>components.includes(name));
export function selectMetrics(data,{ids=[],now=Date.now()}={}){
 if(data?.metrics?.schemaVersion!==1||!Array.isArray(data.metrics.series))return [];
 return data.metrics.series.filter(s=>s.public===true&&(!ids.length||ids.includes(s.id))).map(s=>{const points=Array.isArray(s.points)?s.points:[],last=points.at(-1),at=Date.parse(last?.at),fresh=Number.isFinite(at)&&at<=now&&now-at<=(s.staleAfterSeconds || 180)*1000;return {id:s.id,title:s.title,unit:s.unit || '',points,updatedAt:s.updatedAt,fresh,value:fresh&&typeof last?.value==='number'&&Number.isFinite(last.value)?last.value:null};});
}
export function selectStatus(data,{showRecords=false,recordTypes=[],components=[],showMaintenance=false,showUpstreams=false,metricIds=null,now=Date.now()}={}){
 if(!['ok','notice','disrupted','down'].includes(data?.summaryStatus))return null;
 const systems=(data.systems || []).filter(s=>!components.length||components.includes(s.name));
 let status=data.summaryStatus;if(components.length){status=systems.length?systems.reduce((state,s)=>(priority[s.status] || 0)>priority[state]?s.status:state,'ok'):'unknown';}
 if(components.length&&status==='ok'&&systems.some(s=>!['ok','notice','disrupted','down'].includes(s.status)))status='unknown';
 const incidents=[...new Map(systems.flatMap(s=>s.unresolvedIssues || []).filter(i=>!i.informational&&!i.resolved).map(i=>[i.permalink || i.title,i])).values()].sort((a,b)=>(priority[b.severity]||0)-(priority[a.severity]||0)||Date.parse(b.lastMod||b.createdAt||0)-Date.parse(a.lastMod||a.createdAt||0));
 const records=showRecords?(data.records || []).filter(r=>relates(r,components)&&!(Date.parse(r.createdAt)>now)&&r.state!=='archived'&&
  (recordTypes.length?recordTypes.includes(r.recordType):(r.state || (r.severity==='ongoing'||['experiment','roadmap'].includes(r.recordType)?'active':'completed'))==='active'&&(r.pin||['notice','disrupted','down'].includes(r.severity)))).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||(priority[b.severity]||0)-(priority[a.severity]||0)):[];
 const maintenance=showMaintenance&&data.maintenance?.schemaVersion===1?(data.maintenance.events || []).filter(e=>relates(e,components)&&Date.parse(e.end)>now&&Number.isFinite(Date.parse(e.start))).map(e=>({...e,state:Date.parse(e.start)>now?'scheduled':'in_progress'})).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)):[];
 const upstreams=showUpstreams&&data.upstreams?.schemaVersion===1?(data.upstreams.components || []).filter(c=>c.public!==false).map(c=>{const at=Date.parse(c.observedAt),fresh=Number.isFinite(at)&&at<=now+60000&&now-at<=(c.maxAgeSeconds || 900)*1000;return {...c,fresh,status:fresh&&Object.hasOwn(copy,c.status)?c.status:'unknown'};}):[];
 const metrics=metricIds===null?[]:selectMetrics(data,{ids:metricIds,now});
 const incident=status==='ok'||status==='unknown'?null:incidents[0],record=status==='ok'?records[0]:null,maintenanceNotice=status==='ok'&&!record?maintenance.find(e=>e.state==='in_progress'):null,dependency=status==='ok'&&!record&&!maintenanceNotice?upstreams.find(c=>['down','disrupted','notice'].includes(c.status)):null;
 const item=incident||record||maintenanceNotice||dependency;
 const label=record?String(record.label || String(record.kind || record.recordType || 'Update').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase())):maintenanceNotice?'Maintenance in progress':dependency?'Upstream issue':copy[status];
 return {status,indicator:maintenanceNotice||dependency?'notice':status,title:item?.title || dependency?.name || copy[status],label,href:item?.permalink || dependency?.url || data.baseURL,updated:item?.lastMod || item?.createdAt,
  key:[status,item?.permalink || dependency?.id,item?.contentRevision || item?.lastMod || item?.createdAt || dependency?.observedAt,item?.title].join('|'),record:!!record,attention:!!(record||maintenanceNotice||dependency),systems,maintenance,upstreams,metrics};
}
