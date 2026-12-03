const randomInt=(min,max)=>min+Math.floor(Math.random()*(max-min));
// 原生 Node.js 联机服务器，无 npm 依赖。金钱、骰子、卡牌在服务端结算。
const tiles=[['start','起点','🚩'],['land','樱花小径','🌸',200,60],['chance','机会卡','💡'],['land','草莓农场','🍓',240,75],['shop','杂货商店','🛍️'],['land','甜心烘焙','🥐',280,90],['rest','野餐公园','⛲'],['land','柠檬茶室','🍋',320,110],['fate','命运卡','🔮'],['land','晴空书屋','📚',360,125],['land','云朵影院','🎬',400,145],['chance','机会卡','💡'],['jail','小镇监狱','🔒'],['land','薄荷花园','🌿',440,160],['shop','奇趣商店','🎁'],['land','森林木屋','🏡',480,180],['fate','命运卡','🔮'],['land','星光乐园','🎡',520,200],['rest','午后休息','☕'],['land','月亮旅馆','🌙',560,225],['chance','机会卡','💡'],['land','珊瑚海湾','🐚',600,250],['fate','命运卡','🔮'],['land','彩虹城堡','🏰',640,280]].map(([type,name,icon,price=0,rent=0])=>({type,name,icon,price,rent}));
const avatars=['🐰','🐻','🐼','🐱'],rooms=new Map();
const decks={chance:[['幸运红包','gain',200],['手作摊大卖','gain',300],['屋顶维修','lose',180],['顺风车','move',3],['迷路啦','move',-2],['违规停车','jail',0]],fate:[['荣誉居民','gain',400],['生日礼物','gain',150],['暴雨维修','lose',350],['建设税单','lose',250],['气球旅行','move',5],['命运玩笑','jail',0]]};
const log=(g,text)=>{g.logs.unshift(text);g.logs=g.logs.slice(0,60);};
const phase=(g,name,event=null)=>{g.phase=name;g.event=event;g.deadline=Date.now()+90000;};
function newGame(names){return {players:names.map((name,i)=>({name,avatar:avatars[i],cash:1500,pos:0,out:false,jailed:false,shield:false,pass:false})),owners:Array(24).fill(null),current:0,round:1,dice:0,phase:'ready',event:null,deadline:Date.now()+90000,over:false,winner:null,logs:['🌱 四位居民带着 ¥1,500 出发！']};}
function winner(g){const alive=g.players.map((p,i)=>p.out?-1:i).filter(i=>i>=0);if(alive.length>1)return false;g.over=true;g.phase='gameover';g.event=null;g.winner=alive[0]??null;g.deadline=0;if(alive.length){g.current=alive[0];log(g,'🏆 '+g.players[g.current].name+'获得胜利！');}return true;}
function finish(g){if(!winner(g))phase(g,'end');}
function next(g){if(winner(g))return;do{g.current=(g.current+1)%4;if(!g.current)g.round++;}while(g.players[g.current].out);phase(g,'ready');}
// 不允许负余额；破产时支付剩余现金，名下土地重新开放。
function pay(g,id,amount,owner=null){const p=g.players[id],paid=Math.min(p.cash,amount);p.cash-=paid;if(owner!==null)g.players[owner].cash+=paid;if(!p.cash){p.out=true;p.jailed=false;g.owners=g.owners.map(o=>o===id?null:o);log(g,'💸 '+p.name+'破产，土地回归市场。');}return paid;}
function move(g,steps){const p=g.players[g.current];for(let i=0;i<Math.abs(steps);i++){p.pos=(p.pos+Math.sign(steps)+24)%24;if(!p.pos&&steps>0){p.cash+=200;log(g,'🚩 '+p.name+'经过起点，获得 ¥200。');}}}
const notice=(g,title,text)=>phase(g,'notice',{title,text});
function jail(g){const p=g.players[g.current];if(p.pass){p.pass=false;return '保释钥匙自动消耗，免于入狱，留在原地。';}p.pos=12;p.jailed=true;return '进入监狱，下一回合停留一次。直接入狱不领取起点奖励。';}
function resolve(g,depth=0){
 const p=g.players[g.current],t=tiles[p.pos],owner=g.owners[p.pos];log(g,t.icon+' '+p.name+'来到'+t.name+'。');
 if(t.type==='land'){
  if(owner===null){phase(g,'land',{title:t.name,price:t.price,rent:t.rent});return;}
  if(owner===g.current){notice(g,'欢迎回家','这是你的土地，无需交租。');return;}
  if(p.shield){p.shield=false;notice(g,'免租盾生效','省下本次 ¥'+t.rent+' 的租金。');return;}
  const paid=pay(g,g.current,t.rent,owner);log(g,p.name+'向'+g.players[owner].name+'支付 ¥'+paid+'。');notice(g,'朋友的土地','应付租金 ¥'+t.rent+'，实付 ¥'+paid+'。'+(p.out?'你已破产淘汰。':''));return;
 }
 if(['chance','fate'].includes(t.type)){
  const deck=decks[t.type].filter(c=>depth<8||c[1]!=='move'),[title,kind,value]=deck[randomInt(0,deck.length)];
  const text=kind==='gain'?'获得 ¥'+value:kind==='lose'?'支付 ¥'+value:kind==='move'?(value>0?'前进 ':'后退 ')+Math.abs(value)+' 格，并触发目的地':'前往监狱，下一回合停留一次';
  log(g,'🃏 抽到「'+title+'」。');phase(g,'card',{title,text,kind,value,depth});return;
 }
 if(t.type==='shop'){phase(g,'shop',{title:t.name});return;}if(t.type==='jail'){notice(g,'小镇监狱',jail(g));return;}if(t.type==='rest'){notice(g,'享受午后时光','免费休息，不需要支付费用。');return;}finish(g);
}
function act(g,id,action){
 if(g.over)throw Error('本局已结束');if(id!==g.current)throw Error('还没轮到你');const p=g.players[id],t=tiles[p.pos],e=g.event;
 if(action==='roll'&&g.phase==='ready'){if(p.jailed){p.jailed=false;log(g,'🔒 '+p.name+'停留一回合，下回合恢复自由。');finish(g);return;}g.dice=randomInt(1,7);log(g,'🎲 '+p.name+'掷出 '+g.dice+' 点。');move(g,g.dice);resolve(g);return;}
 if(action==='end'&&g.phase==='end'){next(g);return;}
 if(action==='skip'&&['land','shop'].includes(g.phase)){finish(g);return;}
 if(action==='buy'&&g.phase==='land'){if(g.owners[p.pos]!==null||p.cash<t.price)throw Error('无法购买：资金不足或土地已售');g.owners[p.pos]=id;pay(g,id,t.price);log(g,'🏡 '+p.name+'购买'+t.name+'，花费 ¥'+t.price+'。');finish(g);return;}
 if(['shield','pass'].includes(action)&&g.phase==='shop'){const price=action==='shield'?160:100;if(p[action]||p.cash<price)throw Error('道具已持有或资金不足');p[action]=true;pay(g,id,price);finish(g);return;}
 if(action==='ok'&&g.phase==='notice'){finish(g);return;}
 if(action==='ok'&&g.phase==='card'){if(e.kind==='gain'){p.cash+=e.value;finish(g);return;}if(e.kind==='lose'){pay(g,id,e.value);finish(g);return;}if(e.kind==='jail'){notice(g,'小镇警官来信',jail(g));return;}if(e.kind==='move'){move(g,e.value);resolve(g,e.depth+1);return;}}
 throw Error('当前阶段不能执行该操作');
}
function forfeit(g,id){g.players[id].out=true;g.players[id].cash=0;g.owners=g.owners.map(o=>o===id?null:o);log(g,g.players[id].name+'弃权离场。');if(!winner(g)&&g.current===id)next(g);}
function expire(g){if(g.over||Date.now()<g.deadline)return false;log(g,'⏳ '+g.players[g.current].name+'超时，自动交棒。');let n=0;while(g.phase==='card'&&!g.over&&n++<12)act(g,g.current,'ok');if(g.phase==='ready')g.players[g.current].jailed=false;if(!g.over)next(g);return true;}

/* 客户端只负责显示：所有操作携带座位令牌及 revision，防止越权和重复结算。 */
'use strict';
const $=id=>document.getElementById(id),colors=['#ec9690','#dab26b','#88b2d1','#b3a0cf'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let config,snapshot,session,busy=false,pollTimer,offset=0,lastRevision=-1;
let storageUnavailable = false;
const note = text => { $('status').textContent = text + (storageUnavailable ? ' · 本次进度仅保留在当前页面' : ''); };
try{session=JSON.parse(localStorage.getItem('townSoloSession')||'null');if(session&&(!/^[A-F0-9]{8}$/.test(session.code)||!/^[a-f0-9]{48}$/.test(session.token)))session=null;}catch{session=null;}
function persistTown(key, value) {
 try {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(value));
 } catch {
  storageUnavailable = true;
 }
}
function save(){persistTown('townSoloSession',session);}
const validIndex = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
function canRestoreRoom(room, seat) {
 if (!room || !seat || room.code !== seat.code || room.token !== seat.token ||
     !Number.isSafeInteger(room.revision) || room.revision < 0 ||
     !Array.isArray(room.members) || room.members.length !== avatars.length ||
     !room.members.every(member => typeof member?.name === 'string')) return false;
 const g = room.game;
 if (!g || !Array.isArray(g.players) || g.players.length !== avatars.length ||
     !validIndex(g.current, avatars.length) || !Number.isSafeInteger(g.round) || g.round < 1 ||
     !validIndex(g.dice, 7) || !Number.isFinite(g.deadline)) return false;
 if (!g.players.every(p => typeof p?.name === 'string' && typeof p.avatar === 'string' &&
     Number.isSafeInteger(p.cash) && p.cash >= 0 && validIndex(p.pos, tiles.length))) return false;
 if (!Array.isArray(g.owners) || g.owners.length !== tiles.length ||
     !g.owners.every(owner => owner === null || validIndex(owner, avatars.length)) ||
     !Array.isArray(g.logs) || !g.logs.every(entry => typeof entry === 'string')) return false;
 if (g.over) return g.phase === 'gameover' && (g.winner === null || validIndex(g.winner, avatars.length));
 if (g.phase === 'ready' || g.phase === 'end') return true;
 const e = g.event;
 if (typeof e?.title !== 'string') return false;
 const tile = tiles[g.players[g.current].pos];
 if (g.phase === 'land') return tile.type === 'land' && e.price === tile.price && e.rent === tile.rent;
 if (g.phase === 'shop') return tile.type === 'shop';
 if (g.phase === 'notice') return typeof e.text === 'string';
 if (g.phase === 'card') return typeof e.text === 'string' && validIndex(e.depth, 9) &&
  (decks[tile.type] || []).some(([title, kind, value]) => e.title === title && e.kind === kind && e.value === value);
 return false;
}
let localRoom = null;
let invalidSave = false;
if (session) {
 try {
  const stored = JSON.parse(localStorage.getItem('townSoloSave'));
  if (canRestoreRoom(stored, session)) localRoom = stored;
 } catch {}
 if (!localRoom) {
  invalidSave = true;
  session = null;
  save();
 }
}
async function api(path, body) {
 if (path === '/api/config') return {tiles, avatars};
 if (path === '/api/create') {
  const names = [body.name, '电脑小熊', '电脑熊猫', '电脑小猫'];
  localRoom = {code: 'AABBCCDD', token: 'a'.repeat(48), revision: 0,
   members: names.map(name => ({name})), game: newGame(names)};
  persistTown('townSoloSave', localRoom);
 } else {
  if (!localRoom) {
   const error = Error('请开始新游戏');
   error.status = 404;
   throw error;
  }
  const game = localRoom.game;
  if (body?.action === 'leave') {
   localRoom = null;
   persistTown('townSoloSave', null);
   return {};
  }
  if (body?.action === 'start') {
   localRoom.game = newGame(localRoom.members.map(member => member.name));
  } else if (!expire(game)) {
   if (body) {
    act(game, 0, body.action);
   } else if (!game.over && game.current !== 0) {
    const player = game.players[game.current];
    let action = 'ok';
    if (game.phase === 'ready') action = 'roll';
    if (game.phase === 'end') action = 'end';
    if (game.phase === 'land') action = player.cash >= game.event.price + 150 ? 'buy' : 'skip';
    if (game.phase === 'shop') action = 'skip';
    act(game, game.current, action);
   } else {
    return roomSnapshot();
   }
  }
  localRoom.revision++;
  persistTown('townSoloSave', localRoom);
 }
 return roomSnapshot();
}
function roomSnapshot() {
 return {...localRoom, me: 0, host: 0, serverNow: Date.now()};
}
function schedule(){clearTimeout(pollTimer);if(session)pollTimer=setTimeout(async()=>{if(!busy)await refresh();schedule();},1600);}
async function refresh(){if(!session)return;try{apply(await api('/api/room/'+session.code));}catch(e){if([401,404].includes(e.status)){reset();note(e.message);}else note('读取本局进度失败，请刷新后重试。');}}
function reset(){session=null;snapshot=null;lastRevision=-1;save();clearTimeout(pollTimer);$('game').hidden=true;$('lobby').hidden=false;lobby();}
async function command(action){if(busy||!session)return;busy=true;actions();try{const data=await api('/api/room/'+session.code,{action,revision:snapshot.revision});if(action==='leave'){reset();note('本局已结束，可以重新开始。');return;}apply(data);}catch(e){note(e.message);await refresh();}finally{busy=false;actions();schedule();}}
async function enter(kind){if(busy)return;const name=$('name').value.trim(),code=$('code').value.trim().toUpperCase();if(!name){note('先给自己起个昵称吧。');return;}busy=true;document.querySelectorAll('#lobbyBody button').forEach(b=>b.disabled=true);try{const data=await api('/api/'+kind,{name,code});session={code:data.code,token:data.token};save();apply(data);schedule();}catch(e){note(e.message);}finally{busy=false;actions();document.querySelectorAll('#lobbyBody button').forEach(b=>b.disabled=false);}}
function lobby(){
 if(!snapshot){$('lobbyBody').innerHTML='<label for="name">你的昵称</label><input id="name" maxlength="12" placeholder="起一个小镇昵称"><button class="primary" id="create">开始单机试玩</button><div class="divider">本网页由三名电脑玩家陪你游玩</div><input id="code" hidden maxlength="8" placeholder="例如 AB12CD34"><button id="join" hidden>加入房间 →</button>';$('code').value=new URLSearchParams(location.search).get('room')||'';$('create').onclick=()=>enter('create');$('join').onclick=()=>enter('join');return;}
 const s=snapshot,host=s.me===s.host;$('lobbyBody').innerHTML='<b>等朋友，一起出发</b><strong class="roomcode">'+esc(s.code)+'</strong>'+Array.from({length:4},(_,i)=>'<div class="waiting">'+config.avatars[i]+' '+(s.members[i]?esc(s.members[i].name)+(i===s.host?' · 房主':'')+(i===s.me?' · 你':''):'等待朋友加入…')+'</div>').join('')+'<button id="copyLobby">复制邀请链接</button><button id="start" class="primary" '+(!host||s.members.length<4?'disabled':'')+'>'+(host?'四人到齐，开始游戏':'等待房主开始')+'</button><button id="quitLobby">离开房间</button>';
 $('copyLobby').onclick=invite;$('start').onclick=()=>command('start');$('quitLobby').onclick=()=>command('leave');
}
async function invite(){const link=location.origin+'/?room='+session.code;try{await navigator.clipboard.writeText(link);note('邀请链接已复制，发给朋友即可。');}catch{note('邀请链接：'+link);}}
// 索引与布局分离：上 7 格、右 6 格、下 6 格、左 5 格，合计 24 格。
function coordinates(i){return i<=6?[1,i+1]:i<=12?[i-5,7]:i<=18?[7,19-i]:[25-i,1];}
function board(){document.querySelectorAll('.tile').forEach(el=>el.remove());config.tiles.forEach((t,i)=>{const tile=document.createElement('div'),[row,col]=coordinates(i);tile.id='tile'+i;tile.className='tile '+t.type;tile.style.gridRow=row;tile.style.gridColumn=col;tile.title=(i+1)+'号 '+t.name+(t.price?' · 价格 ¥'+t.price+' · 租金 ¥'+t.rent:'');tile.innerHTML='<span class="tile-icon">'+t.icon+'</span><span class="tile-name">'+t.name+'</span><small>'+(t.price?'¥'+t.price:t.type==='start'?'+ ¥200':t.type==='jail'?'停留一次':'好运小镇')+'</small><div class="tokens"></div>';$('board').appendChild(tile);});}
function apply(data){snapshot=data;offset=data.serverNow-Date.now();if(data.revision===lastRevision)return;lastRevision=data.revision;const g=data.game;$('lobby').hidden=!!g;$('game').hidden=!g;note('单机试玩 · '+(data.members[data.me]?.name||'居民')+' 与三名电脑伙伴');if(!g){lobby();return;}
 $('roomLabel').textContent='单机棋局';$('round').textContent='第 '+g.round+' 轮';
 $('players').replaceChildren(...g.players.map((player, i) => {
  const row = document.createElement('div');
  row.className = 'player';
  row.classList.toggle('active', i === g.current);
  row.classList.toggle('out', Boolean(player.out));
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = player.avatar;
  const details = document.createElement('div');
  const name = document.createElement('b');
  name.textContent = player.name + (i === data.me ? ' · 你' : '');
  const location = document.createElement('small');
  location.textContent = (player.out ? '已破产' : player.jailed ? '🔒 服刑中' : config.tiles[player.pos].name) +
   (player.shield ? ' 🛡️' : '') + (player.pass ? ' 🔑' : '');
  details.append(name, location);
  const balance = document.createElement('div');
  balance.className = 'balance';
  balance.style.color = colors[i];
  balance.textContent = '¥' + player.cash.toLocaleString();
  const properties = document.createElement('small');
  properties.textContent = g.owners.filter(owner => owner === i).length + ' 处地产';
  balance.append(properties);
  row.append(avatar, details, balance);
  return row;
 }));
 document.querySelectorAll('.tokens').forEach(el=>el.replaceChildren());document.querySelectorAll('.owner').forEach(el=>el.remove());
 config.tiles.forEach((_,i)=>{const el=$('tile'+i);el.classList.toggle('current',i===g.players[g.current].pos&&!g.over);if(g.owners[i]!==null){const flag=document.createElement('i');flag.className='owner';flag.style.background=colors[g.owners[i]];flag.title='地主：'+g.players[g.owners[i]].name;el.appendChild(flag);}});
 g.players.forEach((p,i)=>{if(p.out)return;const token=document.createElement('span');token.className='token';token.textContent=p.avatar;token.title=p.name;token.style.background=colors[i];$('tile'+p.pos).querySelector('.tokens').appendChild(token);});
 $('dice').textContent=g.dice?['⚀','⚁','⚂','⚃','⚄','⚅'][g.dice-1]:'?';$('logs').replaceChildren();g.logs.forEach(text=>{const el=document.createElement('p');el.textContent=text;$('logs').appendChild(el);});
 $('event').hidden=!g.event;$('event').innerHTML=g.event?'<b>'+esc(g.event.title)+'</b><br>'+esc(g.event.text||(g.phase==='land'?'价格 ¥'+g.event.price+' · 租金 ¥'+g.event.rent:'每次限购一件，道具自动生效')):'';actions();}
function actions(){const s=snapshot,g=s?.game;if(!g)return;const mine=s.me===g.current,p=g.players[g.current];$('turnTitle').textContent=g.over?(g.winner===null?'本局结束':g.players[g.winner].name+'获胜！'):p.name+'的回合'+(mine?' · 轮到你啦':'');$('actions').replaceChildren();const button=(label,action,disabled=false)=>{const el=document.createElement('button');el.className='primary';el.textContent=label;el.disabled=busy||disabled;el.onclick=()=>command(action);$('actions').appendChild(el);};
 if(g.over){if(s.me===s.host&&s.members.every(Boolean)&&s.members.length===4)button('再来一局','start');return;}if(!mine)return;
 if(g.phase==='ready')button(p.jailed?'🔒 服刑一回合':'🎲 掷骰子','roll');
 if(g.phase==='end')button('结束回合 →','end');if(['notice','card'].includes(g.phase))button(g.phase==='card'?'确认卡牌，结算事件':'知道啦 →','ok');
 if(g.phase==='land'){button('购买土地','buy',p.cash<g.event.price);button('暂时路过','skip');}
 if(g.phase==='shop'){button('🛡️ 免租盾 · ¥160','shield',p.shield||p.cash<160);button('🔑 保释钥匙 · ¥100','pass',p.pass||p.cash<100);button('下次再逛','skip');}}
setInterval(()=>{const g=snapshot?.game;if(g)$('timer').textContent=g.over?'最后一位居民成为大富翁':'剩余 '+Math.max(0,Math.ceil((g.deadline-Date.now()-offset)/1000))+' 秒 · 超时自动交棒';},1000);
$('backCampus').onclick = e => {
 if (new URLSearchParams(location.search).get('from') !== 'campus') return;
 if (history.length > 1) {
  const referrer = document.referrer && new URL(document.referrer);
  const campus = new URL(e.currentTarget.href);
  if (referrer && referrer.origin === campus.origin && referrer.pathname === campus.pathname) {
   e.preventDefault(); history.back();
  }
  return;
 }
 e.preventDefault();
 const fallback = e.currentTarget.href;
 window.close();
 setTimeout(() => {if (!window.closed) location.assign(fallback);}, 100);
};
$('rules').onclick=()=>$('dialog').showModal();$('closeRules').onclick=()=>$('dialog').close();$('invite').hidden=true;$('invite').onclick=invite;$('leave').onclick=()=>{if(confirm('结束本局并清除棋局进度？想下次继续，可以选择「返回校园」。'))command('leave');};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy)refresh();});
// 配置和棋盘加载后再恢复会话，避免刷新页面时访问尚未初始化的数据。
(async()=>{try{config=await api('/api/config');board();if(session){await refresh();schedule();}else{lobby();note(invalidSave ? '上次的本地存档无法恢复，请输入昵称重新开始。' : '网页单机试玩：输入昵称开始，三名电脑玩家自动加入。');}}catch{note('棋盘暂时无法载入，请刷新页面重试。');}})();
