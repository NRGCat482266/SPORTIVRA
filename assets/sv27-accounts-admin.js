/* SPORTIVRA 2.7 account directory. Account deletion is server-side only. */
(()=>{'use strict';
 if(typeof renderAdmin!=='function'||typeof ADMIN_PAGES==='undefined')return;
 if(!ADMIN_PAGES.includes('👥 Konta'))ADMIN_PAGES.push('👥 Konta');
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
 const friendlyNames={fz21_profiles:'Profil gracza',fz26_accounts:'Portfel monet',fz26_transactions:'Historia salda',fz24_fantasy_wallet:'Portfel Fantasy',fz26_bets:'Starsze typy',fz27_tickets:'Kupony',fz27_ticket_legs:'Szczegóły kuponu',fz21_inventory:'Kolekcja',fz21_equipped:'Wyposażenie',fz26_inventory:'Przedmioty gracza',fz21_events:'Historia aktywności',fz27_event_participants:'Udział w wydarzeniach'};
 const readableKey=key=>{if(friendlyNames[key])return friendlyNames[key];const clean=String(key).replace(/^(?:fz|sv)\d+_/i,'').replace(/_/g,' ');return clean?clean[0].toUpperCase()+clean.slice(1):String(key)};
 const readableData=value=>Array.isArray(value)?value.map(readableData):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,val])=>[readableKey(key),readableData(val)])):value;
 const jsonBlock=(title,value)=>{const d=el('details',null,'card'),s=el('summary',title),pre=el('pre',JSON.stringify(readableData(value??{}),null,2));pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:55vh;overflow:auto;background:var(--panel2);padding:14px;border-radius:10px;font:12px/1.5 ui-monospace,monospace';d.append(s,pre);return d};
 const readableTable=key=>friendlyNames[key]||readableKey(key)+' — pozostałe dane';
 const dateText=value=>{if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?String(value):d.toLocaleString()};
 function appendBetHistory(panel,data){
  const betting=data?.betting||{},classic=betting.classic_bets||{count:0,rows:[]},tickets=betting.tickets||{count:0,rows:[]};
  const section=el('section',null,'card');section.append(el('h3','🎟️ Obstawianie gracza'),el('p',`Starsze typy: ${classic.count||0} • Kupony: ${tickets.count||0}. Pokazywanych maksymalnie 500 wpisów z każdego rodzaju.`));
  if(!(classic.rows||[]).length)section.append(el('p','Brak starszych typów.'));
  for(const bet of classic.rows||[]){const item=el('article',null,'item');item.append(el('strong',`${bet.home||'Mecz'} — ${bet.away||''}`),el('p',`${bet.sport||'Sport'} · ${bet.league||'Liga'} · ${dateText(bet.kickoff)}`),el('p',`Typ ${bet.pick} · kurs ${bet.odds} · stawka ${bet.stake} · wypłata ${bet.payout??0}`),el('p',`Status: ${bet.status} · zawarto: ${dateText(bet.placed_at)}`));section.append(item)}
  if(!(tickets.rows||[]).length)section.append(el('p','Brak kuponów.'));
  for(const ticket of tickets.rows||[]){const item=el('article',null,'item');item.append(el('strong',`Kupon #${ticket.ticket_id} · ${ticket.status}`),el('p',`Stawka ${ticket.stake} · możliwa wygrana ${ticket.potential_payout} · wypłata ${ticket.payout??0}`),el('p',`Utworzono: ${dateText(ticket.created_at)} · rozliczono: ${dateText(ticket.settled_at)}`));for(const leg of ticket.legs||[])item.append(el('p',`${leg.home||'Mecz'} — ${leg.away||''} · ${leg.sport||''} / ${leg.league||''} · typ ${leg.pick} · kurs ${leg.odds} · ${dateText(leg.kickoff)}${leg.score_home!=null&&leg.score_away!=null?` · wynik ${leg.score_home}:${leg.score_away}`:''}`));section.append(item)}
  panel.append(section);
 }
 renderAdmin=function(...args){if(active!=='👥 Konta')return prior.apply(this,args);tabs(ADMIN_PAGES,renderAdmin);const view=document.getElementById('view');if(!view)return;const client=(typeof db!=='undefined'&&db)||window.supabase?.createClient?.(window.SPORTIVRA_CONFIG?.supabaseUrl,window.SPORTIVRA_CONFIG?.supabasePublishableKey);if(!client){view.textContent='Brak połączenia z Supabase.';return}
  const root=el('section',null,'card'),status=el('p','Wczytywanie…'),search=el('input');search.type='search';search.placeholder='E-mail lub nick';search.maxLength=120;const list=el('div');root.append(el('h2','👥 Konta graczy'),el('p','Wyszukaj konto, sprawdź salda i postępy. Supabase nie pozwala na zduplikowany e-mail; znacznik ostrzega wyłącznie o powtórzonym nicku.'),search,button('Szukaj',()=>load()),status,list);view.replaceChildren(root);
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
     const detailButton = button('🔎 Podgląd wszystkich danych', async event => {
      const control = event.currentTarget;
      control.disabled = true;
      let panel = card.querySelector('[data-player-detail]');
      if (!panel) {
       panel = el('section', null, 'card');
       panel.dataset.playerDetail = 'true';
       panel.append(el('h3', 'Szczegóły konta'), el('p', 'Wczytywanie danych…'));
       card.insertBefore(panel, card.querySelector('[data-sv27-delete]'));
      } else panel.replaceChildren(el('h3', 'Szczegóły konta'), el('p', 'Wczytywanie danych…'));
      try {
       const detail = await client.rpc('sv49_admin_player_detail', {p_user_id: row.user_id});
       if (detail.error) throw detail.error;
       const data = detail.data || {};
       panel.replaceChildren(el('h3', 'Szczegóły gracza'),el('p', 'Dane konta, weryfikacji, sald, obstawiania i zapisanych postępów. Hasła, tokeny, sesje oraz adresy IP nie są pokazywane.'));
       const account=data.account||{},verified=data.profile?.is_verified,verifiedText=verified===true?'TAK — konto ma niebieski znacznik ✓':verified===false?'NIE — konto nie ma znacznika':'Nie można odczytać. Sprawdź migrację weryfikacji profilu.';
       const accountCard=el('section',null,'card');accountCard.append(el('h3','Konto gracza'),el('p','E-mail: '+(account.email||row.email||'—')+' · potwierdzony: '+dateText(account.confirmed_at)),el('p','Telefon: '+(account.phone||'—')+' · potwierdzony: '+dateText(account.phone_confirmed_at)),el('p','ID konta: '+(account.id||row.user_id)),el('p','Utworzono: '+dateText(account.created_at||row.created_at)+' · ostatnia zmiana: '+dateText(account.updated_at)),el('p','Ostatnie logowanie: '+dateText(account.last_sign_in_at)+' · zaproszenie: '+dateText(account.invited_at)),el('p','Stan blokady: '+(account.banned_until&&Date.parse(account.banned_until)>Date.now()?'Zablokowane do '+dateText(account.banned_until):'Brak aktywnej blokady')+' · konto anonimowe: '+(account.is_anonymous?'Tak':'Nie')),el('p','Weryfikacja SPORTIVRA: '+verifiedText),el('p','Nick: '+(data.profile?.nickname||row.nickname||'—')+' · monety: '+money(data.profile?.coins??row.profile_coins)+' · punkty: '+money(data.profile?.points??row.points)+' · portfel monet: '+money(row.wallet_coins)+' · portfel Fantasy: '+money(row.fantasy_balance)));
       panel.append(accountCard);
       appendBetHistory(panel,data);
       panel.append(jsonBlock('Profil i ustawienia',data.profile));
       panel.append(jsonBlock('Dodatkowe informacje konta', {dane_profilu:account.user_metadata,dane_logowania:account.app_metadata}));
       const linked=data.linked_data||{};
       for(const [table,info] of Object.entries(linked))panel.append(jsonBlock(`${readableTable(table)} · ${info?.count??0} rekordów (pokazano do 30)`,info));
       panel.append(el('p','Dane tabel są pogrupowane pod czytelnymi nazwami. W historii obstawiania pokazujemy do 500 wpisów na kategorię, a w pozostałych modułach do 30 rekordów i pełną liczbę. Dane uwierzytelniające i IP są pomijane.'));
      } catch (err) {
       panel.replaceChildren(el('h3', 'Nie udało się pobrać szczegółów'), el('p', err.message || String(err)));
      } finally { control.disabled = false; }
     });
     const remove = button('🗑 Usuń konto trwale', event => handleDelete(event, row));
     remove.dataset.sv27Delete = row.user_id;
     remove.disabled = deleting.has(row.user_id);
     card.append(
      el('h3', row.nickname || 'Bez nicku'), el('p', row.email),
      el('p', 'Punkty: '+money(row.points)+' • monety profilu: '+money(row.profile_coins)+' • portfel: '+money(row.wallet_coins)+' • Fantasy: '+money(row.fantasy_balance)),
      el('p', 'Utworzono: '+new Date(row.created_at).toLocaleString()+(row.duplicate_nickname?' • ⚠️ powtórzony nick':'')),
      detailButton,
      remove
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
