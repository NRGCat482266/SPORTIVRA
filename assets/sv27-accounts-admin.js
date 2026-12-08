/* SPORTIVRA 2.7 account directory. Account deletion is server-side only. */
(()=>{'use strict';
 if(typeof renderAdmin!=='function'||typeof ADMIN_PAGES==='undefined')return;
 if(!ADMIN_PAGES.includes('👥 Gracze'))ADMIN_PAGES.push('👥 Gracze');
 const deleting = new Set();
 async function deletionError(result, userId) {
  const response = result.error?.context ?? result.response;
  const status = response?.status;
  let body = result.data;
  try {
   if (response && !body) {
    const raw = (await response.clone().text()).trim();
    try { body = JSON.parse(raw); }
    catch { if (raw && !raw.startsWith('<')) body = {message: raw}; }
   }
  } catch { /* The response may have already been consumed by the SDK. */ }
  const reason = [body?.error, body?.message, body?.msg, body?.error_description, body?.code]
   .find(value => typeof value === 'string' && value.trim());
  const hint = /database error deleting user/i.test(reason || '')
   ? 'Sprawdź szczegóły tej próby w Supabase → Logs → Auth.'
   : ({
   401: 'Zaloguj się ponownie w panelu Admin.',
   403: 'Sprawdź uprawnienia konta w panelu Admin.',
   404: 'Sprawdź nazwę funkcji delete-account i wybrane konto.'
  })[status];
  const detail = reason?.slice(0, 400) || (!status && result.error?.message);
  const fallback = status
   ? 'Sprawdź to wywołanie w Supabase → Edge Functions → delete-account → Invocations.'
   : 'Sprawdź połączenie i odśwież listę kont, aby ustalić wynik.';
  const parts = [status && ('HTTP ' + status), detail, hint || (!detail && fallback)];
  if (body?.context?.other_file_count > 0) parts.push('Identyfikator konta w Storage: ' + userId);
  for (const value of [body?.utc, body?.request_id]) {
   if (typeof value === 'string' && /^[0-9a-fTZ:.+-]{10,40}$/i.test(value) && !detail?.includes(value)) parts.push(value);
  }
  return new Error(parts.filter(Boolean).join(' · '));
 }
 const prior=renderAdmin,el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=String(text);if(cls)n.className=cls;return n},button=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b};
 const friendlyNames={fz21_profiles:'Profil gracza',fz26_accounts:'Portfel monet',fz26_transactions:'Historia salda',fz26_bets:'Starsze typy',fz27_tickets:'Kupony',fz27_ticket_legs:'Szczegóły kuponu',fz21_inventory:'Kolekcja',fz21_equipped:'Wyposażenie',fz26_inventory:'Przedmioty gracza',fz21_events:'Historia aktywności',fz27_event_participants:'Udział w wydarzeniach'};
 const readableKey=key=>{if(friendlyNames[key])return friendlyNames[key];const clean=String(key).replace(/^(?:fz|sv)\d+_/i,'').replace(/_/g,' ');return clean?clean[0].toUpperCase()+clean.slice(1):String(key)};
 const labels={id:'Identyfikator',user_id:'Gracz',nickname:'Nick',email:'E-mail',phone:'Telefon',bio:'Opis',avatar_url:'Zdjęcie profilu',theme:'Motyw',accent:'Kolor',privacy:'Prywatność',language:'Język',is_verified:'Niebieski znacznik',points:'Punkty',coins:'Monety',balance:'Saldo',profile_coins:'Monety profilu',wallet_coins:'Portfel monet',created_at:'Data utworzenia',updated_at:'Ostatnia zmiana',acquired_at:'Data zdobycia',placed_at:'Data obstawienia',settled_at:'Data rozliczenia',starts_at:'Początek',ends_at:'Koniec',kickoff:'Termin meczu',status:'Status',result:'Wynik',score_home:'Wynik gospodarzy',score_away:'Wynik gości',sport:'Sport',league:'Liga',country:'Kraj',home:'Gospodarze',away:'Goście',pick:'Typ',odds:'Kurs',stake:'Stawka',payout:'Wypłata',potential_payout:'Możliwa wygrana',quantity:'Liczba',category:'Kategoria',rarity:'Rzadkość',level:'Poziom',experience:'Doświadczenie',xp:'Punkty doświadczenia',event_id:'Wydarzenie',progress:'Postęp',reward:'Nagroda',enabled:'Aktywny',provider:'Metoda logowania',providers:'Metody logowania',confirmed_at:'Potwierdzenie e-maila',last_sign_in_at:'Ostatnie logowanie',banned_until:'Blokada do',is_anonymous:'Konto anonimowe',fixture_id:'Mecz',ticket_id:'Kupon'};
 const humanValue=(key,value)=>{if(value==null||value==='')return 'Brak danych';if(typeof value==='boolean')return value?'Tak':'Nie';if(key==='status')return ({open:'Oczekujący',won:'Wygrany',lost:'Przegrany',refunded:'Zwrócony',scheduled:'Nadchodzący',live:'Na żywo',finished:'Zakończony',cancelled:'Odwołany',pending:'Oczekujący',active:'Aktywny',completed:'Ukończony'})[value]||String(value);if(key==='pick')return ({'1':'Zwycięstwo gospodarzy','X':'Remis','2':'Zwycięstwo gości','1X':'Gospodarze lub remis','X2':'Remis lub goście','12':'Gospodarze lub goście'})[value]||String(value);if(/(?:_at|^kickoff$)/.test(key))return dateText(value);if(Array.isArray(value))return value.length?value.map(x=>x&&typeof x==='object'?'Szczegóły poniżej':String(x)).join(' • '):'Brak danych';return String(value)};
 function humanNode(key,value){if(Array.isArray(value)){const group=el('div',null,'sv27-player-nested');if(!value.length)group.append(el('span','Brak danych'));value.forEach((item,index)=>{const entry=el('div',null,'sv27-player-nested-item');entry.append(el('strong',`Wpis ${index+1}`));entry.append(item&&typeof item==='object'?humanObject(item):el('span',humanValue(key,item)));group.append(entry)});return group}if(value&&typeof value==='object')return humanObject(value);return el('span',humanValue(key,value))}
 const humanObject=value=>{const box=el('div',null,'sv27-player-fields');for(const [key,item] of Object.entries(value||{})){const row=el('div',null,'sv27-player-field');row.append(el('strong',labels[key]||readableKey(key)),humanNode(key,item));box.append(row)}if(!box.children.length)box.append(el('p','Brak zapisanych informacji.'));return box};
 const jsonBlock=(title,value)=>{const d=el('details',null,'card');d.append(el('summary',title),humanObject(value&&typeof value==='object'?value:{wartosc:value}));return d};
 const readableTable=key=>friendlyNames[key]||readableKey(key)+' — pozostałe dane';
 const dateText=value=>{if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?String(value):d.toLocaleString()};
 function betHistory(data){
  const betting=data?.betting||{},classic=betting.classic_bets||{count:0,rows:[]},tickets=betting.tickets||{count:0,rows:[]};
  const state=s=>({open:'Oczekuje na wynik',pending:'Oczekuje na wynik',won:'WYGRANY',lost:'PRZEGRANY',refunded:'ZWRÓCONY'})[s]||s||'Brak statusu';
  const section=el('section',null,'card');section.dataset.playerBetHistory='true';section.append(el('h3','🎟️ Obstawianie gracza'),el('p',`Starsze typy: ${classic.count||0} • Kupony: ${tickets.count||0}. Status jest sprawdzany automatycznie co 10 sekund.`));
  if(!(classic.rows||[]).length)section.append(el('p','Brak starszych typów.'));
  for(const bet of classic.rows||[]){const item=el('article',null,'item');item.append(el('strong',`${bet.home||'Mecz'} — ${bet.away||''}`),el('p',`${bet.sport||'Sport'} · ${bet.league||'Liga'} · ${dateText(bet.kickoff)}`),el('p',`Typ ${bet.pick} · kurs ${bet.odds} · stawka ${bet.stake} · wypłata ${bet.payout??0}`),el('p',`Wynik kuponu: ${state(bet.status)} · zawarto: ${dateText(bet.placed_at)}`));section.append(item)}
  if(!(tickets.rows||[]).length)section.append(el('p','Brak kuponów.'));
  for(const ticket of tickets.rows||[]){const item=el('article',null,'item');item.append(el('strong',`Kupon #${ticket.ticket_id} · ${state(ticket.status)}`),el('p',`Stawka ${ticket.stake} · możliwa wygrana ${ticket.potential_payout} · wypłata ${ticket.payout??0}`),el('p',`Utworzono: ${dateText(ticket.created_at)} · rozliczono: ${dateText(ticket.settled_at)}`));for(const leg of ticket.legs||[])item.append(el('p',`${leg.home||'Mecz'} — ${leg.away||''} · ${leg.sport||''} / ${leg.league||''} · typ ${leg.pick} · kurs ${leg.odds} · ${dateText(leg.kickoff)}${leg.score_home!=null&&leg.score_away!=null?` · wynik ${leg.score_home}:${leg.score_away}`:''}`));section.append(item)}
  return section;
 }
 function playerActions(panel,row,data,handleDelete){
  const style=el('style');style.textContent='.sv27-player-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}.sv27-player-field{display:flex;flex-direction:column;gap:4px;padding:9px;border:1px solid var(--border);border-radius:9px;overflow-wrap:anywhere}.sv27-player-field>strong{font-size:12px;color:var(--muted)}.sv27-player-nested{display:grid;gap:8px}.sv27-player-nested-item{padding:9px;border-left:2px solid var(--accent);background:var(--panel2)}.sv27-player-nested-item>strong{display:block;margin-bottom:6px}.sv27-actions-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px}.sv27-action-buttons{display:flex;gap:7px;flex-wrap:wrap;margin-top:8px}.sv27-action-buttons button{font-size:13px}.sv27-action-field{display:block;color:var(--muted);font-size:13px}.sv27-action-field input,.sv27-action-field select,.sv27-action-field textarea{margin:5px 0 8px}';
  const box=el('section',null,'card'),grid=el('div',null,'sv27-actions-grid'),message=el('p','Wybierz działanie. Każda zmiana jest sprawdzana i zapisywana przez Supabase.');box.append(style,el('h3','⚙️ Wszystkie działania wobec gracza'),message,grid);
  const target=row.user_id,profile=data.profile||{};
  const field=(title,node)=>{const n=el('label',title,'sv27-action-field');n.append(node);return n};
  const input=(type,value)=>{const n=el('input');n.type=type;n.value=value;n.min='1';n.max=type==='number'?'100000':'';return n};
  const select=options=>{const n=el('select');options.forEach(([v,t])=>{const o=el('option',t);o.value=v;n.append(o)});return n};
  const card=(title,desc)=>{const n=el('article',null,'item');n.append(el('h4',title),el('p',desc));const actions=el('div',null,'sv27-action-buttons');n.append(actions);grid.append(n);return actions};
  const act=(title,fn,actions)=>{const b=button(title,async()=>{if(b.disabled)return;b.disabled=true;message.textContent='Zapisywanie…';try{await fn();message.textContent='Zapisano. Odśwież podgląd, aby zobaczyć aktualne dane.'}catch(err){message.textContent='Nie udało się wykonać: '+(err.message||String(err))}finally{b.disabled=false}});actions.append(b);return b};
  const verified=profile.is_verified,verifyActions=card('🔵 Weryfikacja',typeof verified==='boolean'?(verified?'Gracz ma niebieski znacznik.':'Gracz nie ma niebieskiego znacznika.'):'Nie można odczytać statusu. Sprawdź migrację weryfikacji profilu.');
  const vb=act(verified===true?'Odbierz niebieski znacznik':'Nadaj niebieski znacznik',async()=>{const r=await client.rpc('fz27_admin_set_verified',{p_target_user:target,p_verified:verified!==true});if(r.error)throw r.error},verifyActions);if(typeof verified!=='boolean')vb.disabled=true;
  const coins=input('number','100'),points=input('number','100'),wallet=el('article',null,'item'),walletActions=el('div',null,'sv27-action-buttons');wallet.append(el('h4','💰 Wirtualne saldo'),el('p',`Saldo monet: ${money(row.wallet_coins??profile.coins)} · punkty gracza: ${money(profile.points??row.points)}`),field('Liczba monet',coins));walletActions.append();
  const change=(operation,amount)=>async()=>{const n=Number(amount.value);if(!Number.isInteger(n)||n<1||n>100000)throw Error('Wpisz liczbę całkowitą od 1 do 100000.');const r=await client.rpc('fz23_admin_control',{target_user:target,operation,amount:n,feature_name:null,duration_hours:null,reason_text:'Zmiana wykonana z podglądu gracza w panelu Admin.'});if(r.error)throw r.error};
  const walletButtons=el('div',null,'sv27-action-buttons');wallet.append(walletButtons);grid.append(wallet);
  act('Dodaj monety',change('add_coins',coins),walletButtons);act('Odejmij monety',change('subtract_coins',coins),walletButtons);wallet.append(field('Liczba punktów',points));const pointButtons=el('div',null,'sv27-action-buttons');wallet.append(pointButtons);act('Dodaj punkty',change('add_points',points),pointButtons);act('Odejmij punkty',change('subtract_points',points),pointButtons);
  const days=input('number','30'),vip=card('👑 VIP','Nadaj VIP na określoną liczbę dni albo odbierz bieżący status.');vip.prepend(field('Liczba dni VIP',days));act('Nadaj VIP',async()=>{const amount=Number(days.value);if(!Number.isInteger(amount)||amount<1||amount>3650)throw Error('Liczba dni musi wynosić od 1 do 3650.');const r=await client.rpc('fz21_admin_action',{target_user:target,kind:'vip',amount,item:null});if(r.error)throw r.error},vip);act('Odbierz VIP',async()=>{const r=await client.rpc('fz23_admin_control',{target_user:target,operation:'remove_vip',amount:0,feature_name:null,duration_hours:null,reason_text:'Usunięto z podglądu gracza.'});if(r.error)throw r.error},vip);
  const feature=select([['account','Całe konto'],['quiz','Quiz'],['shop','Sklep i ekwipunek'],['profile','Profil i ustawienia'],['ai','Asystent sportowy'],['missions','Misje']]),duration=select([['24','24 godziny'],['72','3 dni'],['168','7 dni'],['720','30 dni'],['','Bezterminowo']]),reason=el('textarea');reason.maxLength=500;reason.placeholder='Powód blokady lub treść ostrzeżenia';const moderation=card('🛡️ Moderacja','Gracz zobaczy przyczynę decyzji i termin jej wygaśnięcia.');moderation.prepend(field('Obszar',feature),field('Czas blokady',duration),field('Powód / ostrzeżenie',reason));const doControl=operation=>async()=>{const r=await client.rpc('fz23_admin_control',{target_user:target,operation,amount:0,feature_name:feature.value,duration_hours:duration.value?Number(duration.value):null,reason_text:reason.value.trim()});if(r.error)throw r.error};act('Zablokuj',doControl('block'),moderation);act('Odblokuj',doControl('unblock'),moderation);act('Dodaj ostrzeżenie',doControl('warn'),moderation);
  const stats=card('📊 Statystyki','Resetuje statystyki. Saldo, zakupy i przedmioty pozostają bez zmian.');act('Resetuj statystyki',async()=>{if(!confirm('Zresetować statystyki gracza '+(profile.nickname||row.nickname||row.email)+'? Saldo, zakupy i przedmioty pozostaną bez zmian.'))return;const r=await client.rpc('fz23_admin_reset_stats',{target_user:target});if(r.error)throw r.error},stats);
  const petId=input('number','1'),petPoints=input('number','10'),pets=card('🐾 Postęp zwierzaka','Punkty można dodać do zwierzaka posiadanego przez gracza.');petId.max='1200';pets.prepend(field('Numer zwierzaka (1–1200)',petId),field('Liczba punktów',petPoints));act('Dodaj punkty poziomu',async()=>{const id=Number(petId.value),amount=Number(petPoints.value);if(!Number.isInteger(id)||id<1||id>1200||!Number.isInteger(amount)||amount<1||amount>100000)throw Error('Sprawdź numer zwierzaka i liczbę punktów.');const r=await client.rpc('fz26_admin_add_pet_points',{p_target_user:target,p_pet_id:id,p_points:amount});if(r.error)throw r.error},pets);
  const decorations=select((typeof decor!=='undefined'?decor:[]).map(x=>[String(x.id),x.name||String(x.id)])),badges=select((typeof badgeCatalog!=='undefined'?badgeCatalog:[]).map(x=>[String(x.id),`${x.icon||''} ${x.name||x.id}`])),gifts=card('🎁 Dekoracje i odznaki','Przyznaj pojedynczy przedmiot z katalogu.');gifts.prepend(field('Dekoracja',decorations));act('Przyznaj dekorację',async()=>{if(!decorations.value)throw Error('Brak dekoracji w katalogu.');const r=await client.rpc('fz21_admin_action',{target_user:target,kind:'decoration',amount:0,item:decorations.value});if(r.error)throw r.error},gifts);gifts.prepend(field('Odznaka',badges));act('Przyznaj odznakę',async()=>{if(!badges.value)throw Error('Brak odznak w katalogu.');const r=await client.rpc('fz21_admin_action',{target_user:target,kind:'badge',amount:0,item:badges.value});if(r.error)throw r.error},gifts);
  const bulk=card('🧹 Wszystkie dekoracje','Operacje zbiorcze mogą przyznać albo odebrać wszystkie dekoracje gracza.');for(const [operation,title,question] of [['remove_one','Odbierz wybraną','Odebrać tę dekorację graczowi?'],['give_all','Przyznaj wszystkie','Przyznać graczowi wszystkie dekoracje?'],['remove_all','Odbierz wszystkie','Odebrać graczowi wszystkie dekoracje?']])act(title,async()=>{if(operation==='remove_one'&&!decorations.value)throw Error('Wybierz dekorację.');if(!confirm(question))return;const r=await client.rpc('fz24_admin_decorations',{target_user:target,operation,item:operation==='remove_one'?decorations.value:null});if(r.error)throw r.error},bulk);
  const noticeTitle=input('text','');noticeTitle.placeholder='Tytuł wiadomości';noticeTitle.maxLength=100;const noticeBody=el('textarea');noticeBody.placeholder='Wiadomość dla tego gracza';noticeBody.maxLength=500;const noticeCard=card('📩 Wiadomość do gracza','Prywatna wiadomość pojawi się w centrum powiadomień gracza.');noticeCard.prepend(field('Tytuł',noticeTitle),field('Treść',noticeBody));act('Wyślij wiadomość',async()=>{if(!noticeTitle.value.trim()||!noticeBody.value.trim())throw Error('Wpisz tytuł i treść wiadomości.');const r=await client.rpc('fz24_admin_notify',{target_user:target,heading:noticeTitle.value.trim(),message:noticeBody.value.trim()});if(r.error)throw r.error;noticeTitle.value='';noticeBody.value=''},noticeCard);
  const del=card('⚠️ Trwałe usunięcie konta','Nieodwracalne. Wymaga wpisania adresu e-mail i ponownego potwierdzenia.'),remove=button('Usuń konto trwale',event=>handleDelete(event,row));remove.dataset.sv27Delete=target;del.append(remove);
  panel.append(box);
 }
 renderAdmin=function(...args){if(active!=='👥 Gracze')return prior.apply(this,args);tabs(ADMIN_PAGES,renderAdmin);const view=document.getElementById('view');if(!view)return;const client=(typeof db!=='undefined'&&db)||window.supabase?.createClient?.(window.SPORTIVRA_CONFIG?.supabaseUrl,window.SPORTIVRA_CONFIG?.supabasePublishableKey);if(!client){view.textContent='Brak połączenia z Supabase.';return}
  const root=el('section',null,'card'),status=el('p','Wczytywanie…'),search=el('input');search.type='search';search.placeholder='E-mail lub nick';search.maxLength=120;const list=el('div');root.append(el('h2','👥 Gracze — wszystkie sprawy w jednym miejscu'),el('p','Znajdź gracza po e-mailu lub nicku. Otwórz jego podgląd, aby zobaczyć dane i użyć dostępnych działań administracyjnych.'),search,button('Szukaj',()=>load()),status,list);const broadcast=el('details',null,'card'),broadcastTitle=el('input'),broadcastBody=el('textarea'),broadcastStatus=el('p','Wiadomość zostanie wysłana do wszystkich graczy.');broadcast.append(el('summary','📣 Wiadomość do wszystkich graczy'));broadcastTitle.maxLength=100;broadcastTitle.placeholder='Tytuł';broadcastBody.maxLength=500;broadcastBody.placeholder='Treść wiadomości';broadcast.append(broadcastTitle,broadcastBody,broadcastStatus,button('Wyślij wszystkim',async event=>{const b=event.currentTarget;if(b.disabled)return;if(!broadcastTitle.value.trim()||!broadcastBody.value.trim()){broadcastStatus.textContent='Wpisz tytuł i treść.';return}b.disabled=true;broadcastStatus.textContent='Wysyłanie…';try{const r=await client.rpc('fz24_admin_notify',{target_user:null,heading:broadcastTitle.value.trim(),message:broadcastBody.value.trim()});if(r.error)throw r.error;broadcastStatus.textContent='Wysłano wiadomość do '+r.data+' graczy.';broadcastTitle.value='';broadcastBody.value=''}catch(err){broadcastStatus.textContent='Nie udało się wysłać: '+(err.message||String(err))}finally{b.disabled=false}}));root.append(broadcast);view.replaceChildren(root);
  const money=v=>Number.isFinite(Number(v))?String(v):'—';
  async function erase(row) {
   if (!row.email) throw Error('To konto nie ma adresu e-mail wymaganego do potwierdzenia.');
   const typed = prompt('Trwałe usunięcie: wpisz dokładnie e-mail konta:\n' + row.email);
   if (typed === null) return;
   if (typed.trim().toLowerCase() !== row.email.toLowerCase()) {
    status.textContent = 'E-mail nie zgadza się — nic nie usunięto.';
    return;
   }
   if (!confirm('Usunąć trwale konto ' + row.email + ', jego dane i prywatne awatary?\n\nAwatary zostaną usunięte jako pierwsze. Jeśli Supabase później zablokuje usunięcie konta, tych zdjęć nie będzie można odzyskać.')) return;
   const {data, error} = await client.auth.getSession();
   if (error || !data?.session?.access_token) throw Error('Sesja wygasła. Zaloguj się ponownie w panelu Admin.');
   if (data.session.user?.id === row.user_id) throw Error('Nie można usunąć własnego konta administratora.');
   status.textContent = 'Usuwanie konta…';
   const result = await client.functions.invoke('delete-account', {
    headers: {Authorization: 'Bearer ' + data.session.access_token},
    body: {user_id: row.user_id, confirm_email: typed.trim(), remove_avatars: true}
   });
   if (result.error || result.data?.error) throw await deletionError(result, row.user_id);
   if (result.data?.deleted !== true) throw Error('Brak potwierdzenia usunięcia. Odśwież listę kont.');
   await load('Konto zostało usunięte.');
  }
  async function handleDelete(event, row) {
   const control = event.currentTarget;
   if (control.disabled || deleting.has(row.user_id)) return;
   deleting.add(row.user_id);
   control.disabled = true;
   try { await erase(row); }
   catch (err) { status.textContent = 'Nie udało się usunąć: ' + (err.message || String(err)); }
   finally {
    deleting.delete(row.user_id);
    for (const b of document.querySelectorAll('[data-sv27-delete]')) {
     if (b.dataset.sv27Delete === row.user_id) b.disabled = false;
    }
   }
  }
  async function load(successMessage = 'Gotowe.') {
   status.textContent = 'Wczytywanie…';
   list.replaceChildren();
   try {
    const result = await client.rpc('sv27_admin_accounts', {p_search: search.value.trim() || null, p_limit: 100});
    if (result.error) throw result.error;
    for (const row of result.data || []) {
     const card = el('article', null, 'card');
     let betStatusTimer=null,betStatusBusy=false;
     const detailButton = button('🔎 Podgląd wszystkich danych', async event => {
      const control = event.currentTarget;
      control.disabled = true;
      if(betStatusTimer){clearInterval(betStatusTimer);betStatusTimer=null}
      let panel = card.querySelector('[data-player-detail]');
      if (!panel) {
       panel = el('section', null, 'card');
       panel.dataset.playerDetail = 'true';
       panel.append(el('h3', 'Szczegóły konta'), el('p', 'Wczytywanie danych…'));
       card.append(panel);
      } else panel.replaceChildren(el('h3', 'Szczegóły konta'), el('p', 'Wczytywanie danych…'));
      try {
       const detail = await client.rpc('sv49_admin_player_detail', {p_user_id: row.user_id});
       if (detail.error) throw detail.error;
       const data = detail.data || {};
       panel.replaceChildren(el('h3', 'Szczegóły gracza'),el('p', 'Dane konta, weryfikacji, sald, obstawiania i zapisanych postępów. Hasła, tokeny, sesje oraz adresy IP nie są pokazywane.'));
       const account=data.account||{},verified=data.profile?.is_verified,verifiedText=verified===true?'TAK — konto ma niebieski znacznik ✓':verified===false?'NIE — konto nie ma znacznika':'Nie można odczytać. Sprawdź migrację weryfikacji profilu.';
       const accountCard=el('section',null,'card');accountCard.append(el('h3','Konto gracza'),el('p','E-mail: '+(account.email||row.email||'—')+' · potwierdzony: '+dateText(account.confirmed_at)),el('p','Telefon: '+(account.phone||'—')+' · potwierdzony: '+dateText(account.phone_confirmed_at)),el('p','ID konta: '+(account.id||row.user_id)),el('p','Utworzono: '+dateText(account.created_at||row.created_at)+' · ostatnia zmiana: '+dateText(account.updated_at)),el('p','Ostatnie logowanie: '+dateText(account.last_sign_in_at)+' · zaproszenie: '+dateText(account.invited_at)),el('p','Stan blokady: '+(account.banned_until&&Date.parse(account.banned_until)>Date.now()?'Zablokowane do '+dateText(account.banned_until):'Brak aktywnej blokady')+' · konto anonimowe: '+(account.is_anonymous?'Tak':'Nie')),el('p','Weryfikacja SPORTIVRA: '+verifiedText),el('p','Nick: '+(data.profile?.nickname||row.nickname||'—')+' · monety: '+money(data.profile?.coins??row.profile_coins)+' · punkty: '+money(data.profile?.points??row.points)+' · portfel monet: '+money(row.wallet_coins)));
       panel.append(accountCard);
       panel.append(betHistory(data));
       panel.append(jsonBlock('Profil i ustawienia',data.profile));
       panel.append(jsonBlock('Dodatkowe informacje konta', {dane_profilu:account.user_metadata,dane_logowania:account.app_metadata}));
       const linked=data.linked_data||{};
       for(const [table,info] of Object.entries(linked))panel.append(jsonBlock(`${readableTable(table)} · ${info?.count??0} rekordów (pokazano do 30)`,info));
       panel.append(el('p','Dane tabel są pogrupowane pod czytelnymi nazwami. W historii obstawiania pokazujemy do 500 wpisów na kategorię, a w pozostałych modułach do 30 rekordów i pełną liczbę. Dane uwierzytelniające i IP są pomijane.'));
       playerActions(panel,row,data,handleDelete);
       betStatusTimer=setInterval(async()=>{
        if(!panel.isConnected||active!=='👥 Gracze'){clearInterval(betStatusTimer);betStatusTimer=null;return}
        if(betStatusBusy)return;betStatusBusy=true;
        try{const latest=await client.rpc('sv49_admin_player_bets',{p_user_id:row.user_id});if(latest.error)throw latest.error;const current=panel.querySelector('[data-player-bet-history]');if(current)current.replaceWith(betHistory({betting:latest.data}))}
        catch(err){const current=panel.querySelector('[data-player-bet-history]');if(current){let note=current.querySelector('[data-refresh-note]');if(!note){note=el('small');note.dataset.refreshNote='true';current.append(note)}note.textContent=' Nie udało się odświeżyć statusów: '+(err.message||String(err))}}
        finally{betStatusBusy=false}
       },10000);
      } catch (err) {
       panel.replaceChildren(el('h3', 'Nie udało się pobrać szczegółów'), el('p', err.message || String(err)));
      } finally { control.disabled = false; }
     });
     card.append(
      el('h3', row.nickname || 'Bez nicku'), el('p', row.email),
      el('p', 'Punkty: '+money(row.points)+' • monety profilu: '+money(row.profile_coins)+' • portfel: '+money(row.wallet_coins)),
      el('p', 'Utworzono: '+new Date(row.created_at).toLocaleString()+(row.duplicate_nickname?' • ⚠️ powtórzony nick':'')),
      detailButton
     );
     list.append(card);
    }
    if (!list.children.length) list.append(el('p', 'Nie znaleziono kont.'));
    status.textContent = successMessage;
   } catch (err) {
    status.textContent = (successMessage === 'Gotowe.' ? '' : successMessage + ' ') +
     'Nie udało się pobrać kont: ' + (err.message || String(err));
   }
  }
  search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();load()}});load();
 };
})();
