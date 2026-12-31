GameModes.monster=(()=>{
  const tile = `
<button class="game-tile" type="button" data-mode="monster" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><path d="M24 75V48q0-27 36-27t36 27v27Z" fill="#ee9878" stroke="#30342f" stroke-width="3"/><circle cx="45" cy="48" r="6" fill="#30342f"/><circle cx="75" cy="48" r="6" fill="#30342f"/><path d="M47 64q13 10 26 0M34 28 28 8l22 14m36 6 6-20-22 14" fill="none" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-monster="game">Монстр на подиуме</span>
</button>`;
  const hostScreen = `
<section class="screen duel-screen" id="s-monster">
  <div class="top"><span id="monsterPhase"></span><span class="sketch-clock" id="monsterClock"></span></div>
  <div class="duel-main"><h1 id="monsterCategory"></h1><p id="monsterStatus" role="status"></p><div id="monsterCards"></div><div class="bar"><button id="monsterPrevious" type="button"></button><span id="monsterPage"></span><button id="monsterForward" type="button"></button></div></div>
  <div class="bar"><button class="btn" id="monsterAdvance"></button><button class="btn" id="monsterNext"></button><button class="btn quiet" id="monsterLobby"></button></div>
</section>`;
  const phoneScreen = `
<section id="monster" hidden>
  <p class="eyebrow" id="monsterPhase"></p><h1 id="monsterCategory" tabindex="-1"></h1><p id="monsterLead" role="status"></p>
  <form id="monsterForm" hidden><div id="monsterPreview" aria-label="Предпросмотр монстра"></div>
    <label><span id="monster-body-label"></span><select id="monster-body"></select></label>
    <label><span id="monster-eyes-label"></span><select id="monster-eyes"></select></label>
    <label><span id="monster-top-label"></span><select id="monster-top"></select></label>
    <label><span id="monster-accessory-label"></span><select id="monster-accessory"></select></label>
    <label><span id="monster-color-label"></span><select id="monster-color"></select></label>
    <label><span id="monsterCaptionLabel"></span><input id="monsterCaption" maxlength="60" autocomplete="off"></label><button id="monsterSubmit" type="submit"></button></form>
  <div class="choices" id="monsterVotes" hidden></div><div class="card" id="monsterResult" hidden></div><p id="monsterClock" role="timer"></p><p id="monsterFeedback" role="alert"></p>
</section>`;

  const copy={
    ru:{game:'Монстр на подиуме',description:'Собери монстра и проголосуй за образ.',lobby:'2–20 игроков. Собери монстра из готовых деталей, можно добавить подпись до 60 знаков. Ведущий покажет работы по четыре, затем откроет голосование.',create:'Собираем монстров',review:'Проверка ведущего',gallery:'Подиум',vote:'Голосуем за образ',result:'Итоги подиума',createLead:'Выбери детали и отправь монстра.',sent:'Монстр принят. Жди подиума.',reviewLead:'Ведущий проверяет подписи.',galleryLead:'Смотри работы на общем экране.',voteLead:'Выбери монстра для этой категории. За себя голосовать нельзя.',voted:'Голос принят. До конца времени его можно изменить.',audience:'Ты присоединился после начала. Смотри этот раунд.',category:'Категория: {name}',count:'Работ: {count} из {total}',votes:'Голосов: {count}',body:'Тело',eyes:'Глаза',top:'Верх',accessory:'Аксессуар',color:'Цвет',caption:'Подпись, необязательно',submit:'Отправить монстра',hide:'Скрыть подпись',restore:'Вернуть подпись',advanceCreate:'Проверить работы',advanceReview:'Открыть подиум',advanceGallery:'Начать голосование',advanceVote:'Закрыть голосование',next:'Новый подиум',back:'В лобби',previousPage:'Назад',nextPage:'Дальше',page:'Страница {number} из {total}',winner:'Победители: {names}',noVotes:'Голосов не было',voteSkip:'Не голосовать',seconds:'Осталось {count} с',error:'Не удалось отправить. Проверь связь и попробуй снова.'},
    en:{game:'Monster Runway',description:'Build a monster and vote for a look.',lobby:'2–20 players. Build a monster from ready parts and optionally add a caption up to 60 characters. The host shows four entries at a time, then opens voting.',create:'Building monsters',review:'Host review',gallery:'Runway',vote:'Vote for a look',result:'Runway results',createLead:'Choose parts and submit your monster.',sent:'Monster received. Wait for the runway.',reviewLead:'The host checks captions.',galleryLead:'Watch the entries on the shared screen.',voteLead:'Pick a monster for this category. You cannot vote for yourself.',voted:'Vote received. You can change it before time ends.',audience:'You joined after the start. Watch this round.',category:'Category: {name}',count:'Entries: {count} of {total}',votes:'Votes: {count}',body:'Body',eyes:'Eyes',top:'Top',accessory:'Accessory',color:'Color',caption:'Caption, optional',submit:'Submit monster',hide:'Hide caption',restore:'Restore caption',advanceCreate:'Review entries',advanceReview:'Open runway',advanceGallery:'Start voting',advanceVote:'Close voting',next:'New runway',back:'Back to lobby',previousPage:'Previous',nextPage:'Next',page:'Page {number} of {total}',winner:'Winners: {names}',noVotes:'No votes',voteSkip:'Do not vote',seconds:'{count} s left',error:'Could not send. Check your connection and try again.'},
    kk:{game:'Монстрлар подиумы',description:'Монстр құрастырып, ұнаған бейнеге дауыс бер.',lobby:'2–20 ойыншы. Дайын бөлшектерден монстр құрастыр, қаласаң 60 таңбаға дейін жазу қос. Жүргізуші төрт жұмыстан көрсетіп, дауыс ашады.',create:'Монстрлар құрастырылып жатыр',review:'Жүргізуші тексереді',gallery:'Подиум',vote:'Бейнеге дауыс береміз',result:'Подиум нәтижесі',createLead:'Бөлшектерді таңдап, монстрыңды жібер.',sent:'Монстр қабылданды. Подиумды күт.',reviewLead:'Жүргізуші жазуларды тексереді.',galleryLead:'Ортақ экрандағы жұмыстарды қара.',voteLead:'Осы санатқа сай монстрды таңда. Өзіңе дауыс бере алмайсың.',voted:'Дауыс қабылданды. Уақыт біткенше өзгерте аласың.',audience:'Сен басталғаннан кейін қосылдың. Бұл раундты бақыла.',category:'Санат: {name}',count:'Жұмыс: {count}/{total}',votes:'Дауыс: {count}',body:'Дене',eyes:'Көз',top:'Бас',accessory:'Әшекей',color:'Түс',caption:'Жазу, міндетті емес',submit:'Монстрды жіберу',hide:'Жазуды жасыру',restore:'Жазуды қайтару',advanceCreate:'Жұмыстарды тексеру',advanceReview:'Подиумды ашу',advanceGallery:'Дауысты бастау',advanceVote:'Дауысты жабу',next:'Жаңа подиум',back:'Бөлмеге оралу',previousPage:'Артқа',nextPage:'Алға',page:'{number}/{total} бет',winner:'Жеңімпаздар: {names}',noVotes:'Дауыс жоқ',voteSkip:'Дауыс бермеу',seconds:'{count} с қалды',error:'Жіберілмеді. Байланысты тексеріп, қайта көр.'},
  };
  const labels={ru:{round:'Круглое',tall:'Высокое',wide:'Широкое',two:'Два',one:'Один',three:'Три',horns:'Рога',antenna:'Антенна',crown:'Корона',none:'Нет',bow:'Бант',scarf:'Шарф',coral:'Коралловый',mint:'Мятный',gold:'Золотой',blue:'Синий'},en:{round:'Round',tall:'Tall',wide:'Wide',two:'Two',one:'One',three:'Three',horns:'Horns',antenna:'Antenna',crown:'Crown',none:'None',bow:'Bow',scarf:'Scarf',coral:'Coral',mint:'Mint',gold:'Gold',blue:'Blue'},kk:{round:'Дөңгелек',tall:'Биік',wide:'Кең',two:'Екі',one:'Бір',three:'Үш',horns:'Мүйіз',antenna:'Антенна',crown:'Тәж',none:'Жоқ',bow:'Бантик',scarf:'Шарф',coral:'Маржан',mint:'Жалбыз',gold:'Алтын',blue:'Көк'}};
  const parts={body:['round','tall','wide'],eyes:['two','one','three'],top:['horns','antenna','crown'],accessory:['none','bow','scarf'],color:['coral','mint','gold','blue']};
  const t=(locale,key,values={})=>((copy[locale]??copy.ru)[key]??copy.ru[key]??'').replace(/\{(\w+)\}/g,(_,name)=>values[name]??'');
  const pick=(value,locale)=>value?.[locale]??value?.ru??'';
  const colors={coral:'#ee9878',mint:'#7fb59f',gold:'#f3be63',blue:'#86abc2'};
  const bodies={round:'<ellipse cx="60" cy="63" rx="36" ry="28"/>',tall:'<rect x="31" y="32" width="58" height="59" rx="28"/>',wide:'<rect x="17" y="44" width="86" height="44" rx="21"/>'};
  const tops={horns:'<path d="M38 42 27 12 51 36M82 42l11-30-24 24"/>',antenna:'<path d="M60 36V16"/><circle cx="60" cy="12" r="6"/>',crown:'<path d="M34 40 28 16l20 12 12-20 12 20 20-12-6 24Z"/>'};
  const accessories={none:'',bow:'<path d="m54 70-15-9v18l15-9Zm12 0 15-9v18l-15-9Z"/><circle cx="60" cy="70" r="6"/>',scarf:'<path d="M34 77q26 12 52 0m-18 4 12 17"/>'};
  function monster(partsValue){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 120 110');svg.setAttribute('role','img');svg.setAttribute('aria-label','monster');svg.classList.add('monster-art');
    svg.innerHTML=`<g fill="${colors[partsValue.color]??colors.coral}" stroke="#30342f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${bodies[partsValue.body]??bodies.round}${tops[partsValue.top]??tops.horns}</g><g fill="#30342f">${partsValue.eyes==='one'?'<circle cx="60" cy="54" r="7"/>':partsValue.eyes==='three'?'<circle cx="43" cy="56" r="5"/><circle cx="60" cy="48" r="5"/><circle cx="77" cy="56" r="5"/>':'<circle cx="47" cy="55" r="6"/><circle cx="73" cy="55" r="6"/>'}</g><path d="M49 72q11 9 22 0" fill="none" stroke="#30342f" stroke-width="3"/> <g fill="#fffaf1" stroke="#30342f" stroke-width="3">${accessories[partsValue.accessory]??''}</g>`;return svg;}
  let host,phone;
  function entryCard(entry,locale,options={}){const card=document.createElement('div');card.className='duel-card monster-card';card.append(monster(entry.parts));
    const title=document.createElement('strong');title.textContent=entry.name;card.append(title);
    if(entry.caption){const text=document.createElement('p');text.textContent=entry.caption;card.append(text);}
    if(options.count!==undefined){const count=document.createElement('p');count.textContent=String(options.count);card.append(count);}
    if(options.review){const button=document.createElement('button');button.type='button';button.dataset.author=entry.id;button.dataset.hidden=String(!entry.hidden);button.textContent=t(locale,entry.hidden?'restore':'hide');card.append(button);}
    return card;}
  function initHost(options){host={...options,deadline:0};const{$,api,state}=host;
    $('monsterAdvance').onclick=()=>{const round=state().monster;api('monsterAdvance',{round:round.id,v:round.version});};
    $('monsterNext').onclick=()=>{const round=state().monster;api('monsterNext',{round:round.id,v:round.version});};
    $('monsterLobby').onclick=()=>api('lobby');
    $('monsterPrevious').onclick=()=>page(-1);$('monsterForward').onclick=()=>page(1);
    $('monsterCards').onclick=event=>{const button=event.target.closest('[data-author]');if(!button)return;const round=state().monster;api('monsterHide',{round:round.id,v:round.version,author:button.dataset.author,hidden:button.dataset.hidden==='true'});};
    requestAnimationFrame(tickHost);
  }
  function page(delta){const round=host.state().monster;host.api('monsterPage',{round:round.id,v:round.version,page:round.page+delta});}
  function renderHost(state){if(!host||!state.monster)return;const{$,locale}=host,round=state.monster;host.deadline=performance.now()+round.remainingMs;
    $('monsterPhase').textContent=t(locale,round.phase);$('monsterCategory').textContent=t(locale,'category',{name:pick(round.category,locale)});
    $('monsterStatus').textContent=round.phase==='create'?t(locale,'count',{count:round.submitted,total:round.eligible}):round.phase==='vote'?t(locale,'votes',{count:round.voters}):round.result?.winners.length?t(locale,'winner',{names:round.entries.filter(entry=>round.result.winners.includes(entry.id)).map(entry=>entry.name).join(', ')}):round.phase==='result'?t(locale,'noVotes'):'';
    const entries=round.phase==='review'?state.monsterHost??[]:(round.entries??[]).slice(round.page*4,round.page*4+4);
    $('monsterCards').replaceChildren(...entries.map(entry=>entryCard(entry,locale,{review:round.phase==='review',count:round.phase==='result'?round.result.counts[entry.id]:undefined})));
    $('monsterPage').hidden=!['gallery','vote','result'].includes(round.phase);$('monsterPage').textContent=t(locale,'page',{number:round.page+1,total:round.pageCount});
    $('monsterPrevious').hidden=$('monsterForward').hidden=$('monsterPage').hidden;$('monsterPrevious').disabled=round.page===0;$('monsterForward').disabled=round.page>=round.pageCount-1;
    $('monsterPrevious').textContent=t(locale,'previousPage');$('monsterForward').textContent=t(locale,'nextPage');
    $('monsterAdvance').hidden=round.phase==='result';$('monsterAdvance').textContent=t(locale,{create:'advanceCreate',review:'advanceReview',gallery:'advanceGallery',vote:'advanceVote'}[round.phase]??'next');
    $('monsterNext').hidden=round.phase!=='result';$('monsterNext').textContent=t(locale,'next');$('monsterLobby').textContent=t(locale,'back');$('monsterClock').hidden=['review','gallery','result'].includes(round.phase);
  }
  function tickHost(){if(host)host.$('monsterClock').textContent=t(host.locale,'seconds',{count:Math.ceil(Math.max(0,host.deadline-performance.now())/1000)});requestAnimationFrame(tickHost);}
  function initPhone(options){phone={...options,state:null,connected:false,pending:false,deadline:0,key:''};const{$,locale}=phone;
    for(const[key,values]of Object.entries(parts)){const select=$(`monster-${key}`);select.replaceChildren(...values.map(value=>{const option=document.createElement('option');option.value=value;option.textContent=(labels[locale]??labels.ru)[value];return option;}));select.onchange=preview;}
    $('monsterForm').onsubmit=event=>{event.preventDefault();send('monsterSubmit',{parts:selection(),caption:$('monsterCaption').value.trim()});};
    $('monsterVotes').onclick=event=>{const button=event.target.closest('[data-target]');if(button)send('monsterVote',{target:button.dataset.target||null});};
    preview();requestAnimationFrame(tickPhone);
  }
  function selection(){return Object.fromEntries(Object.keys(parts).map(key=>[key,phone.$(`monster-${key}`).value]));}
  function preview(){phone.$('monsterPreview').replaceChildren(monster(selection()));}
  async function send(action,payload){const{$,state,room,pid,locale}=phone;if(!state?.monster||!phone.connected||phone.pending||state.selfActive===false)return;const round=state.monster;phone.pending=true;$('monsterFeedback').textContent='';
    try{const response=await fetch('./api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,pid,round:round.id,v:round.version,actionId:crypto.randomUUID(),...payload}),signal:AbortSignal.timeout(8000)});const result=await response.json();if(!response.ok)$('monsterFeedback').textContent=result.error||t(locale,'error');}
    catch{$('monsterFeedback').textContent=t(locale,'error');}phone.pending=false;renderPhone(phone.state,phone.connected);
  }
  function renderPhone(state,connected){if(!phone||!state.monster)return;const{$,locale}=phone,round=state.monster,mine=state.monsterMine??{audience:true};phone.state=state;phone.connected=connected;phone.deadline=performance.now()+round.remainingMs;
    if(phone.key!==round.id){phone.key=round.id;$('monsterCaption').value='';$('monsterFeedback').textContent='';}
    $('monsterPhase').textContent=t(locale,round.phase);$('monsterCategory').textContent=t(locale,'category',{name:pick(round.category,locale)});
    $('monsterLead').textContent=mine.audience?t(locale,'audience'):round.phase==='create'?t(locale,mine.submitted?'sent':'createLead'):round.phase==='vote'?t(locale,mine.vote===undefined?'voteLead':'voted'):round.phase==='result'?t(locale,'result'):t(locale,`${round.phase}Lead`);
    $('monsterForm').hidden=round.phase!=='create'||mine.audience||mine.submitted;
    for(const key of Object.keys(parts))$('monster-'+key+'-label').textContent=t(locale,key);
    $('monsterCaptionLabel').textContent=t(locale,'caption');$('monsterSubmit').textContent=t(locale,'submit');$('monsterSubmit').disabled=!connected||phone.pending||state.selfActive===false;
    $('monsterVotes').hidden=round.phase!=='vote'||mine.audience;
    if(round.phase==='vote')$('monsterVotes').replaceChildren(...[...(round.entries??[]).filter(entry=>entry.id!==state.selfId).map(entry=>({id:entry.id,name:entry.name,entry})),{id:'',name:t(locale,'voteSkip')}].map(item=>{const button=document.createElement('button');button.type='button';button.dataset.target=item.id;if(item.entry)button.append(monster(item.entry.parts));button.append(item.name);button.setAttribute('aria-pressed',String(mine.vote===(item.id||null)));button.disabled=!connected||phone.pending||state.selfActive===false;return button;}));
    $('monsterResult').hidden=round.phase!=='result';if(round.phase==='result')$('monsterResult').textContent=round.result.winners.length?t(locale,'winner',{names:round.entries.filter(entry=>round.result.winners.includes(entry.id)).map(entry=>entry.name).join(', ')}):t(locale,'noVotes');
    $('monsterClock').hidden=['review','gallery','result'].includes(round.phase);
  }
  function tickPhone(){if(phone)phone.$('monsterClock').textContent=t(phone.locale,'seconds',{count:Math.ceil(Math.max(0,phone.deadline-performance.now())/1000)});requestAnimationFrame(tickPhone);}
  return { tile, hostScreen, phoneScreen, t,initHost,renderHost,initPhone,renderPhone};
})();
