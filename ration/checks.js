// One public household checklist. Slot IDs 0–21 keep the original meal history.
const hosted = 'https://ration-jan-7p4m86.givingmulberry128.chatgpt.site';
const pages = typeof location !== 'undefined' && location.hostname === 'paulimagix.github.io';
const endpoint = (pages ? hosted : '') + '/api/marks?v=17';

export function mount(){
  const all = [...document.querySelectorAll('button[data-slot]')];
  const buttons = new Map(all.map(b=>[Number(b.dataset.slot),b]));
  const sync = document.querySelector('.sync');
  const notice = document.querySelector('.notice');
  const note = notice.querySelector('span');
  const retry = notice.querySelector('button');
  const backup = notice.querySelector('a');
  const nav = document.querySelector('.quick');
  const picker = document.querySelector('.jump select');
  const state = Array.from({length:48},(_,slot)=>({slot,checked:false,revision:0}));
  const pending = new Map();
  const lifetime = new AbortController();
  let online = null, reading = false, flashTimer, failure = '', lastDay = '';
  const listen = (el,event,callback) => el.addEventListener(event,callback,{signal:lifetime.signal});
  const dates = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'});
  function today(){
    const date=dates.format(new Date());
    if(date===lastDay) return;
    lastDay=date;
    const day=date.startsWith('2027-01-') ? Number(date.slice(-2)) : 0;
    for(const article of document.querySelectorAll('.day')) {
      const current=article.id==='day-'+day;
      article.classList.toggle('today',current);
      if(current) article.setAttribute('aria-current','date');
      else article.removeAttribute('aria-current');
    }
    const link=nav.querySelector('a:nth-child(2)');
    link.href=day>=1 && day<=11 ? '#day-'+day : '#schedule';
    link.textContent=day>=1 && day<=11 ? 'Сегодня' : 'Расписание';
  }

  function message(text,error=false){
    clearTimeout(flashTimer);
    note.textContent=text;
    retry.hidden=!error;
    backup.hidden=!(error && pages);
    notice.hidden=!text;
    if(!error && text)flashTimer=setTimeout(()=>{notice.hidden=true},2800);
  }
  function paint(){
    if(lifetime.signal.aborted)return;
    const busy=pending.size>0;
    const mode=online===false?'error':online===null||busy?'loading':'ready';
    sync.dataset.state=mode;
    const count=state.reduce((n,row)=>n+Number(row.checked),0);
    const summary=online===false?'Нет связи':online===null?'Загрузка…':busy?'Сохраняю…':'Общие отметки · '+count+' из 48';
    sync.querySelector('span').textContent=summary;
    sync.setAttribute('aria-label',summary+'. Обновить отметки');
    sync.title=summary+'. Обновить отметки';
    for(const [id,button] of buttons){
      const waiting=pending.has(id);
      const value=waiting?pending.get(id):state[id].checked;
      button.disabled=!online||waiting;
      button.setAttribute('aria-busy',String(waiting));
      button.setAttribute('aria-checked',online===null?'mixed':String(value));
    }
  }
  async function request(update){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9500);
    try{
      const response=await fetch(endpoint,{
        method:update?'POST':'GET',cache:'no-store',credentials:'omit',
        signal:controller.signal,
        ...(update?{headers:{'Content-Type':pages?'text/plain;charset=UTF-8':'application/json'},
          body:JSON.stringify(update),keepalive:true}:{})
      });
      if(!response.ok)throw Error('Status '+response.status);
      const data=await response.json();
      if(!Array.isArray(data.rows)||data.rows.some(m=>!buttons.has(m.slot)||typeof m.checked!=='boolean'||
          !Number.isSafeInteger(m.revision)||m.revision<1)||
          (update && !data.rows.some(m=>m.slot===update.slot)))throw Error('Incomplete response');
      if(lifetime.signal.aborted)return;
      for(const row of data.rows){
        if(row.revision>state[row.slot].revision)state[row.slot]=row;
      }
      return data;
    }finally{clearTimeout(timer)}
  }
  function offline(){
    online=false;
    message(failure?'Сохранение не подтверждено. '+failure+'.':'Нет связи. Отметки временно недоступны.',true);
    paint();
  }
  async function refresh(manual=false){
    if(lifetime.signal.aborted||reading||document.hidden)return;
    today();
    reading=true;
    try{
      await request();
      if(lifetime.signal.aborted)return;
      const restored=online===false;
      online=true;
      paint();
      if(failure)message('Проверьте отметку за '+failure+'.');
      else if(manual || restored)message('Отметки обновлены · '+state.filter(m=>m.checked).length+' из 48');
      failure='';
    }catch{if(!lifetime.signal.aborted)offline()}
    finally{reading=false}
  }
  async function toggle(id){
    if(!online||pending.has(id))return;
    const change={...state[id],checked:!state[id].checked};
    pending.set(id,change.checked);
    paint();
    try{
      const data=await request(change);
      if(lifetime.signal.aborted)return;
      if(data.conflict && state[id].checked!==change.checked){
        message('Отметку уже изменили. Показано последнее значение.');
      }
    }catch{
      if(!lifetime.signal.aborted){
        failure=buttons.get(id).getAttribute('aria-label');
        offline();
      }
    }finally{pending.delete(id);paint()}
  }
  for(const [id,button] of buttons)listen(button,'click',()=>toggle(id));
  listen(picker,'change',()=>{
    const day=document.getElementById('day-'+picker.value);
    picker.value='';
    if(day)day.scrollIntoView({block:'start'});
  });
  for(const el of [sync,retry])listen(el,'click',()=>refresh(true));
  listen(document,'visibilitychange',()=>refresh());
  for(const event of ['pageshow','online','focus'])listen(window,event,()=>refresh());
  listen(window,'offline',offline);
  const poll=setInterval(()=>refresh(),5000);
  paint(); refresh();
  return ()=>{lifetime.abort();clearInterval(poll);clearTimeout(flashTimer)};
}
