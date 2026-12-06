// Sample data for demonstrating the interface, not a real routing service.
const routes = [
 {name:'A',duration:28,walk:5,changes:1,cost:1.85,reliable:3,steps:['Walk 5 minutes to the bus stop','Take a bus','Change to a second bus','Arrive at destination']},
 {name:'B',duration:30,walk:8,changes:2,cost:3.20,reliable:2,steps:['Walk 8 minutes to the station','Take a train','Change to another train','Take a bus to destination']},
 {name:'C',duration:35,walk:10,changes:0,cost:1.85,reliable:1,steps:['Walk 10 minutes to the bus stop','Take a direct bus','Arrive at destination']}
];
const $ = id => document.getElementById(id);
let commitment = '09:00';
let selected = routes[0];
let priorities = ['walk','reliable'];
let buffer = 5;
let defaultPriorities = ['walk','reliable'];
let defaultBuffer = 5;
let currentPage = 'home';
let preferenceReturn = 'plan';
let stepIndex = 0;
let activeJourney = null;
function resetJourneyPreferences(){ priorities=[...defaultPriorities]; buffer=defaultBuffer; }
function startSearch(){resetJourneyPreferences();show('results');}
function useSavedJourney(){ $('from').value='Home';$('to').value='Brunel University';startSearch(); }
function timeBefore(time, minutes){
 const [h,m] = time.split(':').map(Number);
 const total = ((h*60+m-minutes)%1440+1440)%1440;
 return `${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
}
function score(r, prefs=priorities){
 return r.duration/10 + (prefs.includes('walk')?r.walk:0) + (prefs.includes('changes')?r.changes*10:0) + (prefs.includes('cost')?r.cost*5:0) - (prefs.includes('reliable')?r.reliable*4:0);
}
function ranked(){return [...routes].sort((a,b)=>score(a)-score(b));}
function summary(r){return `${r.duration} min · £${r.cost.toFixed(2)} · ${r.walk} min walk · ${r.changes} ${r.changes===1?'change':'changes'}`;}
function refreshHome(){
 const r=[...routes].sort((a,b)=>score(a,defaultPriorities)-score(b,defaultPriorities))[0];
 $('homeTime').textContent=commitment;
 $('homeRoute').textContent=`Route ${r.name} · ${r.duration} min · £${r.cost.toFixed(2)}`;
 $('departure').textContent=`Suggested departure: ${timeBefore(commitment,r.duration+defaultBuffer)}`;
 $('override').textContent=commitment==='09:00'?'':`Today only: ${commitment}`;
}
function show(page){
 if(page==='plan' && ['home','routines','profile'].includes(currentPage)) resetJourneyPreferences();
 if(page==='preferences'){
  preferenceReturn=currentPage==='results'?'results':'plan';
  const values=priorities;
  document.querySelectorAll('input[name=priority]').forEach(x=>x.checked=values.includes(x.value));
  $('buffer').value=buffer;
 }
 if(page==='profile'){
  document.querySelectorAll('input[name=defaultPriority]').forEach(x=>x.checked=defaultPriorities.includes(x.value));
  $('defaultBuffer').value=defaultBuffer;
 }
 currentPage=page;
 document.querySelector('nav').hidden=['guidance','arrived'].includes(page);
 document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!==page);
 const parent=page==='edit'?'routines':['preferences','results','details'].includes(page)?'plan':page;
 document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.go===parent)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 if(page==='results')renderRoutes();
 if(page==='home')refreshHome();
 if(page==='edit')$('newTime').value=commitment==='09:00'?'11:00':commitment;
 document.querySelector('main').scrollTop=0;
}
function renderRoutes(){
 $('journeyLabel').textContent=`${$('from').value} → ${$('to').value}`;
 $('arrivalLabel').textContent=`Arrive by ${timeBefore(commitment,buffer)} (commitment ${commitment})`;
 $('routeList').replaceChildren();
 ranked().forEach((r,i)=>{
 const button=document.createElement('button');button.className='route';
 if(i===0){const tag=document.createElement('span');tag.className='tag';tag.textContent='Recommended';button.append(tag,document.createElement('br'));}
 const heading=document.createElement('strong');heading.textContent=`Route ${r.name} · ${r.duration} min`;
 const p=document.createElement('p');p.textContent=summary(r);
 const small=document.createElement('small');small.textContent=`Depart ${timeBefore(commitment,buffer+r.duration)} · Arrive ${timeBefore(commitment,buffer)}`;
 button.append(heading,p,small);button.addEventListener('click',()=>details(r));$('routeList').append(button);
 });
}
function details(r){
 selected=r;$('detailTitle').textContent=`Route ${r.name}`;$('detailSummary').textContent=summary(r);
 const best=ranked()[0];const reasons=[];
 if(priorities.includes('walk'))reasons.push(`${r.walk} minutes of walking`);
 if(priorities.includes('changes'))reasons.push(`${r.changes} changes`);
 if(priorities.includes('cost'))reasons.push(`£${r.cost.toFixed(2)} fare`);
 if(priorities.includes('reliable'))reasons.push('sample reliability rating '+r.reliable+'/3');
 $('explanation').textContent=(r===best?'This route ranks highest for your selected priorities. ':'This is an alternative to Route '+best.name+'. ')+(reasons.length?'Consider '+reasons.join(', ')+'. ':'Journey duration is used for ranking. ')+`Trade-off: ${r.duration} minutes total, compared with ${best.duration} minutes on the recommended route.`;
 $('steps').replaceChildren();r.steps.forEach(s=>{const p=document.createElement('p');p.textContent=s;$('steps').append(p);});show('details');
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.go)));
$('editForm').addEventListener('submit',e=>{e.preventDefault();commitment=$('newTime').value;refreshHome();useSavedJourney();});
$('planForm').addEventListener('submit',e=>{e.preventDefault();show('results');});
$('savedJourney').onclick=useSavedJourney;
$('homeView').onclick=useSavedJourney;
$('prefsBack').onclick=()=>show(preferenceReturn);
$('prefsForm').addEventListener('submit',e=>{e.preventDefault();priorities=[...document.querySelectorAll('input[name=priority]:checked')].map(x=>x.value);buffer=Number($('buffer').value);show(preferenceReturn);});
$('confirm').addEventListener('click',()=>{
 activeJourney={route:selected,destination:$('to').value,arrival:timeBefore(commitment,buffer)};
 stepIndex=0;show('guidance');renderGuidance();
});
function renderGuidance(){
 const r=activeJourney.route;const total=r.steps.length;
 $('guideDestination').textContent=activeJourney.destination;
 $('guideArrival').textContent='Estimated arrival: '+activeJourney.arrival;
 $('guideCount').textContent=`Step ${stepIndex+1} of ${total}`;
 $('guideProgress').style.width=`${stepIndex/total*100}%`;
 $('guideInstruction').textContent=r.steps[stepIndex];
 $('guideSteps').replaceChildren();
 r.steps.forEach((step,i)=>{
  const el=document.createElement('div');el.className='guide-step'+(i===stepIndex?' active':i<stepIndex?' done':'');
  const title=document.createElement('strong');title.textContent=(i<stepIndex?'✓ ':i===stepIndex?'● ':'○ ')+`Step ${i+1}`+(i===stepIndex?' · Current':'');
  const p=document.createElement('p');p.textContent=step;el.append(title,p);$('guideSteps').append(el);
 });
 const distance=stepIndex/Math.max(1,total-1)*328;
 const point=distance<88?[32+distance,95]:distance<143?[120,95-(distance-88)]:[120+distance-143,40];
 $('guideMarker').setAttribute('cx',point[0]);$('guideMarker').setAttribute('cy',point[1]);
 $('nextStep').textContent=stepIndex===total-1?'Finish journey':'Next step →';
}
$('nextStep').onclick=()=>{
 if(!activeJourney)return;
 if(stepIndex<activeJourney.route.steps.length-1){stepIndex++;renderGuidance();document.querySelector('main').scrollTop=0;}
 else{$('arrivedDestination').textContent=activeJourney.destination;activeJourney=null;show('arrived');}
};
$('endJourney').onclick=()=>{if(window.confirm('End this journey?')){activeJourney=null;show('plan');}};
function saveDefaults(){
 defaultPriorities=[...document.querySelectorAll('input[name=defaultPriority]:checked')].map(x=>x.value);
 defaultBuffer=Number($('defaultBuffer').value);resetJourneyPreferences();refreshHome();$('profileStatus').textContent='Default preferences updated.';
}
document.querySelectorAll('input[name=defaultPriority],#defaultBuffer').forEach(x=>x.addEventListener('change',saveDefaults));
function tab(weekly){$('weekly').hidden=!weekly;$('saved').hidden=weekly;$('weeklyTab').setAttribute('aria-pressed',weekly);$('savedTab').setAttribute('aria-pressed',!weekly);}
$('weeklyTab').onclick=()=>tab(true);$('savedTab').onclick=()=>tab(false);
refreshHome();
