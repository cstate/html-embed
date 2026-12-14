import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.HTMLElement=class {};
globalThis.customElements={get:()=>true};
const {selectStatus,selectMetrics,metricGeometry}=await import('../cstate-widget.mjs');
const fixture=JSON.parse(fs.readFileSync(new URL('../../../cstate/test/fixtures/v7-index.json',import.meta.url),'utf8'));

test('metric geometry uses time, preserves gaps, zero and visible single observations',()=>{
 const at=minutes=>new Date(Date.UTC(2026,9,30,12,minutes)).toISOString();
 const result=metricGeometry([{at:at(0),value:0},{at:at(1),value:5},{at:at(2),value:null},{at:at(10),value:4}]);
 assert.equal(result.dots.length,3);assert.equal((result.path.match(/M/g)||[]).length,2);
 assert.ok(result.dots[1].x-result.dots[0].x<40,'one minute must not occupy half the ten-minute chart');
 assert.equal(result.low,0);assert.equal(metricGeometry([{at:at(0),value:0}]).dots[0].x,150);
 assert.equal(metricGeometry([{at:at(0),value:null}]),null);
});

test('public metric consumers preserve zero/gaps, selected ids, privacy and freshness',()=>{
 const now=Date.parse('2026-10-29T12:00:00Z');
 const metric={id:'api',title:'API latency',unit:'ms',public:true,staleAfterSeconds:60,points:[{at:new Date(now).toISOString(),value:0}]};
 const data={metrics:{schemaVersion:1,series:[metric,{...metric,id:'private',public:false}]}};
 assert.equal(selectMetrics(data,{now})[0].value,0);assert.equal(selectMetrics(data,{now}).length,1);
 assert.equal(selectMetrics(data,{now:now+61000})[0].value,null);assert.equal(selectMetrics(data,{ids:['missing'],now}).length,0);
 assert.equal(selectMetrics({metrics:{schemaVersion:1,series:[{...metric,points:[{at:new Date(now).toISOString(),value:null}]}]}},{now})[0].value,null);
 assert.deepEqual(selectMetrics(fixture),[]);
});

test('floating widget honors canonical v7 status, incident priority and active record lifecycle',()=>{
 const result=selectStatus(fixture);
 assert.equal(result.status,'disrupted');
 const data={...fixture,summaryStatus:'down',systems:[{unresolvedIssues:[{title:'Small disruption',severity:'disrupted',permalink:'/one/'},{title:'Major incident',severity:'down',permalink:'/two/'}]}]};
 assert.equal(selectStatus(data).title,'Major incident');
 const record=fixture.records.find(r=>r.recordType==='experiment');
 assert.equal(selectStatus({...fixture,summaryStatus:'ok'},{showRecords:true}).title,record.title);
 for(const state of ['completed','archived'])assert.equal(selectStatus({...fixture,summaryStatus:'ok',records:[{...record,state}]},{showRecords:true}).record,false);
 assert.equal(selectStatus({...fixture,summaryStatus:'ok',records:[{...record,createdAt:'2099-01-01T00:00:00Z'}]},{showRecords:true}).record,false);
 assert.equal(selectStatus({summaryStatus:'unknown'}),null);
 assert.equal(selectStatus({...fixture,summaryStatus:'ok'}).record,false);
});

test('component and optional record/maintenance/upstream selections stay separate from aggregate health',()=>{
 const now=Date.parse('2026-10-29T12:00:00Z'),data={summaryStatus:'down',systems:[{name:'API',status:'ok',unresolvedIssues:[]},{name:'Private selection',status:'down',unresolvedIssues:[{title:'Other component failure',severity:'down'}]}],records:[{recordType:'agent-run',title:'Completed agent run',state:'completed',affected:['API'],permalink:'/agent-run/'}],maintenance:{schemaVersion:1,events:[{title:'API maintenance',start:'2026-10-29T11:00:00Z',end:'2026-10-29T13:00:00Z',affected:['API']}]},upstreams:{schemaVersion:1,components:[{id:'provider',name:'Provider',status:'down',observedAt:new Date(now).toISOString(),maxAgeSeconds:60},{id:'private',public:false,name:'Hidden',status:'down'}]}};
 assert.equal(selectStatus(data,{components:['API'],now}).status,'ok');assert.equal(selectStatus(data,{components:['missing'],now}).status,'unknown');assert.equal(selectStatus({...data,systems:[{name:'API',status:'unknown'}]},{components:['API'],now}).status,'unknown');
 const record=selectStatus(data,{components:['API'],showRecords:true,recordTypes:['agent-run'],now});assert.equal(record.title,'Completed agent run');assert.equal(record.record,true);
 const maintenance=selectStatus(data,{components:['API'],showMaintenance:true,now});assert.equal(maintenance.title,'API maintenance');assert.equal(maintenance.status,'ok');assert.equal(maintenance.attention,true);
 const upstream=selectStatus(data,{components:['API'],showUpstreams:true,now});assert.equal(upstream.label,'Upstream issue');assert.equal(upstream.status,'ok');assert.equal(upstream.upstreams.length,1);
 assert.equal(selectStatus(data,{components:['API'],showUpstreams:true,now:now+61000}).upstreams[0].status,'unknown');assert.equal(selectStatus(data,{components:['API'],now}).upstreams.length,0);
});


test('measurement columns include zero and do not exaggerate a narrow healthy range',()=>{
 const points=[38,42,null,48].map((value,i)=>({at:new Date(1730000000000+i*60000).toISOString(),value}));
 const result=metricGeometry(points);assert.equal(result.floor,0);assert.ok(result.ceiling>=48);assert.equal(result.missing.length,1);
 assert.ok(Math.abs(result.dots[0].y-result.dots[2].y)<20,'ten milliseconds must not fill the chart');
 const negative=metricGeometry(points.map(p=>({...p,value:p.value===null?null:-p.value})));assert.equal(negative.ceiling,0);assert.ok(negative.floor<=-48);
 const zero=metricGeometry([{at:points[0].at,value:0}]);assert.equal(zero.zero,zero.dots[0].y);assert.ok(zero.ceiling>zero.floor);
});
