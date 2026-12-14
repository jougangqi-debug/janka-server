const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { randomInt, randomUUID } = require('crypto');
(function(root){const count=(h,t)=>h.filter(x=>x===t).length,term=t=>t>=27||t%9===0||t%9===8,next=t=>t<27?Math.floor(t/9)*9+(t%9+1)%9:t<31?27+(t-26)%4:31+(t-30)%3;function* subsets(h,n,start=0,chosen=[]){if(!n){yield chosen;return}for(let i=start;i<=h.length-n;i++)yield* subsets(h,n-1,i+1,[...chosen,h[i]])}function shapes(h,m=[]){if(m.some(x=>x.kind==='icekan')&&h.length>14-3*m.length)return [...subsets(h,14-3*m.length)].flatMap(v=>shapes(v,m));let a=Array(34).fill(0),out=[];h.forEach(t=>a[t]++);if(h.length!==14-3*m.length)return out;if(!m.length&&a.filter(x=>x===2).length===7)out.push({special:'七対子'});if(!m.length&&h.every(term)&&a.filter(Boolean).length===13)out.push({special:'国士無双'});function walk(g,p){let i=a.findIndex(x=>x);if(i<0){if(g.length+m.length===4)out.push({g:[...g,...m],p});return}if(a[i]>=3){a[i]-=3;walk([...g,{kind:'pon',tiles:[i,i,i],t:i,open:false}],p);a[i]+=3}if(i<27&&i%9<7&&a[i+1]&&a[i+2]){for(let j=0;j<3;j++)a[i+j]--;walk([...g,{kind:'chi',tiles:[i,i+1,i+2],t:i,open:false}],p);for(let j=0;j<3;j++)a[i+j]++}}for(let p=0;p<34;p++)if(a[p]>=2){a[p]-=2;walk([],p);a[p]+=2}return out}function waits(h,m){return Array.from({length:34},(_,i)=>i).filter(t=>count(h,t)+m.reduce((n,g)=>n+count(g.tiles,t),0)<4&&shapes([...h,t],m).length)}function score(g,p,h,tsumo,t){if(g.m[p].some(x=>x.kind==='icekan')&&h.length>14-3*g.m[p].length){let best=null;for(const v of subsets(h,14-3*g.m[p].length)){if(!v.includes(t))continue;const r=score(g,p,v,tsumo,t);if(r&&(!best||r.points>best.points))best=r}return best;}let m=g.m[p],all=[...h,...m.flatMap(x=>x.tiles)],closed=m.every(x=>!x.open),best=null;for(let s of shapes(h,m)){let y=[],han=0,fu=30,ym=0;const add=(n,v)=>{y.push(n+' '+v+'翻');han+=v};if(s.special==='国士無双'){ym++;y.push(s.special)}else{if(g.ready[p])add('立直',1);if(tsumo&&closed)add('門前清自摸和',1);if(tsumo&&g.rin)add('嶺上開花',1);if(all.every(t=>!term(t)))add('断么九',1);let suits=new Set(all.filter(t=>t<27).map(t=>Math.floor(t/9)));if(suits.size===1)add(all.some(t=>t>=27)?'混一色':'清一色',all.some(t=>t>=27)?closed?3:2:closed?6:5);if(all.every(term))add('混老頭',2);if(all.every(t=>t>=27)){ym++;y.push('字一色')}if(s.special){add(s.special,2);fu=25}else{let tr=s.g.filter(x=>x.kind==='pon'||x.kind==='kan'),sq=s.g.filter(x=>x.kind==='chi');if(tr.length===4)add('対々和',2);for(let x of tr){if(x.t>=31)add('役牌',1);if(x.t===27)add('場風 東',1);if(x.t===27+p)add('自風',1)}if(tr.filter(x=>x.t>=31).length===3){ym++;y.push('大三元')}else if(tr.filter(x=>x.t>=31).length===2&&s.p>=31)add('小三元',2);for(let k=0;k<3;k++)if([0,3,6].every(n=>sq.some(x=>x.t===k*9+n))){add('一気通貫',closed?2:1);break}for(let n=0;n<7;n++)if([0,9,18].every(k=>sq.some(x=>x.t===k+n))){add('三色同順',closed?2:1);break}if(closed&&sq.some((x,i)=>sq.some((v,j)=>j>i&&v.t===x.t)))add('一盃口',1);let pf=(s.p===27?2:0)+(s.p===27+p?2:0)+(s.p>=31?2:0),side=sq.some(x=>!x.open&&((t===x.t&&x.t%9!==6)||(t===x.t+2&&x.t%9!==0)));if(closed&&sq.length===4&&!pf&&side){add('平和',1);fu=tsumo?20:30}else{fu=20+pf+(tsumo?2:closed?10:0)+(side?0:2);for(let x of tr)fu+=(x.kind==='kan'?8:2)*(x.open||(!tsumo&&x.t===t)?1:2)*(term(x.t)?2:1);fu=Math.max(30,Math.ceil(fu/10)*10)}}}if(!han&&!ym)continue;let power=g.power?.[p];if(power?.han&&!ym)add("必殺技",power.han);let d=all.reduce((n,t)=>n+[...g.ind.map(next),...(power?.dora||[])].filter(x=>x===t).length,0);if(d&&!ym)add('ドラ',d);let base=ym?8000*ym:han>=13?8000:han>=11?6000:han>=8?4000:han>=6?3000:han>=5?2000:Math.min(2000,fu*2**(han+2)),ceil=x=>Math.ceil(x/100)*100,pay=Array.from({length:4},(_,i)=>i===p?0:ceil(base*(p===0||i===0?2:1))),points=tsumo?pay.reduce((a,b)=>a+b,0):ceil(base*(p===0?6:4));if(power?.mult){pay=pay.map(x=>ceil(x*power.mult));points=tsumo?pay.reduce((a,b)=>a+b,0):ceil(points*power.mult)}if(!best||points>best.points)best={y,han,fu,ym,points,pay}}return best}function init(mode='normal'){let w=Array.from({length:136},(_,i)=>Math.floor(i/4));for(let i=135;i>0;i--){let j=Math.floor(Math.random()*(i+1));[w[i],w[j]]=[w[j],w[i]]}let h=[[],[],[],[]],preset=mode==='call'?[0,1,2,4,4,9,10,11,18,19,20,31,31]:mode==='ready'?[0,1,2,3,4,5,9,10,11,18,19,20,27,33]:null;if(preset){h[0]=preset;preset.forEach(t=>w.splice(w.indexOf(t),1))}if(mode==='call')w.splice(w.indexOf(31),1);let dead=w.splice(0,14);for(let p=0;p<4;p++)if(!h[p].length)h[p]=w.splice(0,p?13:14).sort((a,b)=>a-b);let g={h,w,dead,ind:[dead[4]],m:[[],[],[],[]],r:[[],[],[],[]],hist:[[],[],[],[]],s:[25000,25000,25000,25000],ready:[false,false,false,false],miss:[false,false,false,false],turn:0,phase:'draw',drawn:h[0].at(-1),sticks:0,rin:false,seq:0};if(mode==='call'){g.r[1].push(31);g.hist[1].push(31);g.turn=1;g.pending={p:1,t:31};g.phase='call';g.responses={};}return g}function options(g,p){let h=g.h[p],m=g.m[p],a=[];if(g.phase==='draw'&&g.turn===p){if(score(g,p,h,true,g.drawn))a.push({k:'tsumo'});if(!g.ready[p]&&m.every(x=>!x.open)&&g.s[p]>=1000&&g.w.length>=4)h.forEach((t,i)=>{if(waits(h.filter((_,j)=>j!==i),m).length)a.push({k:'riichi',i})});if(!g.ready[p]&&g.ind.length<5&&g.w.length)for(let t=0;t<34;t++){if(count(h,t)===4)a.push({k:'ankan',t});if(h.includes(t)&&m.some(x=>x.kind==='pon'&&x.t===t))a.push({k:'kakan',t})}}if(g.phase==='call'&&g.pending.p!==p&&!g.responses[p]){let {t,p:q}=g.pending;if(!g.miss[p]&&!g.hist[p].some(x=>waits(h,m).includes(x))&&score(g,p,[...h,t],false,t))a.push({k:'ron'});if(!g.ready[p]&&g.w.length){if(count(h,t)>=2)a.push({k:'pon'});if(count(h,t)>=3&&g.ind.length<5)a.push({k:'kan'});if(p===(q+1)%4&&t<27)for(let i=t-2;i<=t;i++){if(i<0||i%9>6||Math.floor(i/9)!==Math.floor(t/9))continue;let v=[i,i+1,i+2].filter(x=>x!==t);if(v.every(x=>h.includes(x)))a.push({k:'chi',v})}}if(a.length)a.push({k:'pass'})}return a}function event(g,p,k,t){g.event={p,k,t,id:++g.seq}}function draw(g,p){if(!g.w.length){g.phase='end';g.result={text:'流局'};return}g.turn=p;g.drawn=g.w.pop();g.h[p].push(g.drawn);g.phase='draw';g.rin=false;if(!g.ready[p])g.miss[p]=false}function win(g,p,tsumo){let q=g.pending?.p,t=tsumo?g.drawn:g.pending.t,v=score(g,p,tsumo?g.h[p]:[...g.h[p],t],tsumo,t);if(tsumo)v.pay.forEach((n,i)=>g.s[i]-=n);else {let a=g.power?.[q];if(a){v.points=Math.ceil(v.points*(1-Math.max(a.guard||0,a.shield||0))/100)*100;a.shield=0}g.s[q]-=v.points;}g.s[p]+=v.points+g.sticks*1000;g.sticks=0;g.phase='end';g.result={text:tsumo?'ツモ':'ロン',p,...v};event(g,p,tsumo?'tsumo':'ron',t)}function rin(g,p){let n=g.ind.length-1;g.drawn=g.dead[n];g.h[p].push(g.drawn);g.dead[n]=g.w.pop();g.ind.push(g.dead[4+g.ind.length*2]);g.phase='draw';g.rin=true;g.miss[p]=false}function remove(h,a){a.forEach(t=>h.splice(h.indexOf(t),1))}function resolve(g){let q=g.pending.p;for(let p=0;p<4;p++)if(p!==q&&!g.responses[p]&&options(g,p).length)return;let r=Object.entries(g.responses).filter(([p,a])=>a.k!=='pass').sort((a,b)=>({ron:3,pon:2,kan:2,chi:1}[b[1].k]-{ron:3,pon:2,kan:2,chi:1}[a[1].k])||((+a[0]-q+4)%4)-((+b[0]-q+4)%4));if(!r.length){draw(g,(q+1)%4);return}let [p,a]=r[0];p=+p;if(a.k==='ron'){win(g,p,false);return}let t=g.pending.t,v=a.k==='chi'?a.v:Array(a.k==='kan'?3:2).fill(t);remove(g.h[p],v);g.r[q].pop();g.m[p].push({kind:a.k,t:Math.min(t,...v),tiles:[t,...v].sort((a,b)=>a-b),open:true});g.turn=p;g.phase='discard';g.rin=false;event(g,p,a.k,t);if(a.k==='kan')rin(g,p)}function act(g,p,a){let h=g.h[p],opts=options(g,p);if(a.k==='discard'||a.k==='riichi'){if(g.turn!==p||!['draw','discard'].includes(g.phase)||!Number.isInteger(a.i)||a.i<0||a.i>=h.length||g.ready[p]&&a.i!==h.length-1)throw Error('打牌できません');if(a.k==='riichi'){if(!opts.some(x=>x.k==='riichi'&&x.i===a.i))throw Error('リーチできません');g.ready[p]=true;g.s[p]-=1000;g.sticks++}if(g.power)g.power[p].energy=Math.min(100,g.power[p].energy+20);let t=h.splice(a.i,1)[0];h.sort((a,b)=>a-b);g.r[p].push(t);g.hist[p].push(t);g.pending={p,t};g.responses={};g.phase='call';event(g,p,a.k,t);resolve(g);return}let o=opts.find(x=>x.k===a.k&&(x.t===undefined||x.t===a.t)&&(x.v===undefined||JSON.stringify(x.v)===JSON.stringify(a.v)));if(!o)throw Error('操作できません');if(g.phase==='call'){if(a.k!=='ron'&&opts.some(x=>x.k==='ron'))g.miss[p]=true;g.responses[p]=o;resolve(g)}else if(a.k==='tsumo')win(g,p,true);else{let t=o.t;if(a.k==='ankan'){remove(h,Array(4).fill(t));g.m[p].push({kind:'kan',t,tiles:Array(4).fill(t),open:false})}else{remove(h,[t]);let m=g.m[p].find(x=>x.kind==='pon'&&x.t===t);m.kind='kan';m.tiles.push(t)}event(g,p,'kan',t);rin(g,p)}}function view(g,p){return {hand:g.h[p],sizes:g.h.map(h=>h.length),m:g.m,r:g.r,s:g.s,ind:g.ind,remaining:g.w.length,turn:g.turn,phase:g.phase,ready:g.ready,sticks:g.sticks,event:g.event,result:g.result,options:options(g,p),canDiscard:g.turn===p&&['draw','discard'].includes(g.phase)}}const E={init,act,view,options,next,resolve,count};if(typeof module!=='undefined')module.exports=E;else root.E=E})(globalThis);

const E = module.exports;
const roster=[["ソルアリア", "LR", "charge", 30, "swap", 3, "天使", "聖光・ソルアリア", "天界の星環"], ["ヴァルグレム", "LR", "guard", 0.23, "mult", 1.8, "ドラゴン", "竜脈・ヴァルグレム", "竜星の祝祭"], ["ノクティス", "LR", "swap", 3, "guard", 0.6, "精霊", "霊視・ノクティス", "幻界の結界"], ["セラフィナ", "UR", "suit", 1, "han", 3, "妖精", "花星・セラフィナ", "妖精郷の覚醒"], ["ライゼル", "UR", "peek", 3, "pick", 3, "ドラゴン", "竜脈・ライゼル", "竜星の奇跡"], ["フロスティア", "UR", "charge", 25, "swap", 3, "精霊", "霊視・フロスティア", "幻界の星環"], ["イグニス", "UR", "guard", 0.19, "mult", 1.65, "不死鳥", "再生・イグニス", "鳳凰の祝祭"], ["アウレリア", "SSR", "swap", 2, "guard", 0.4, "人間", "心眼・アウレリア", "秘奥の結界"], ["ルナリス", "SSR", "suit", 1, "han", 2, "エルフ", "森羅・ルナリス", "翠嵐の覚醒"], ["ヴィオラ", "SSR", "peek", 2, "pick", 2, "悪魔", "影契・ヴィオラ", "冥界の奇跡"], ["フェンリル", "SSR", "charge", 20, "swap", 2, "獣人", "野性・フェンリル", "獣王の星環"], ["ネブラ", "SSR", "guard", 0.15, "mult", 1.5, "悪魔", "影契・ネブラ", "冥界の祝祭"], ["アンバー", "SSR", "swap", 2, "guard", 0.4, "ドワーフ", "鉱脈・アンバー", "金剛の結界"], ["カグリス", "SSR", "suit", 1, "han", 2, "狐人", "狐火・カグリス", "九尾の覚醒"], ["フェニア", "SSR", "peek", 2, "pick", 2, "不死鳥", "再生・フェニア", "鳳凰の奇跡"], ["ニヴェル", "SSR", "charge", 20, "swap", 2, "雪精", "氷晶・ニヴェル", "銀雪の星環"], ["アストレア", "SSR", "guard", 0.15, "mult", 1.5, "天使", "聖光・アストレア", "天界の祝祭"], ["カメリア", "SR", "swap", 2, "guard", 0.3, "妖精", "花星・カメリア", "妖精郷の結界"], ["ゼフィル", "SR", "suit", 1, "han", 2, "エルフ", "森羅・ゼフィル", "翠嵐の覚醒"], ["リヴィア", "SR", "peek", 2, "pick", 2, "人魚", "潮汐・リヴィア", "海神の奇跡"], ["シオン", "SR", "charge", 15, "swap", 2, "悪魔", "影契・シオン", "冥界の星環"], ["リリエル", "SR", "guard", 0.11, "mult", 1.35, "人間", "心眼・リリエル", "秘奥の祝祭"], ["シルヴァ", "SR", "swap", 2, "guard", 0.3, "獣人", "野性・シルヴァ", "獣王の結界"], ["エルディン", "SR", "suit", 1, "han", 2, "ドワーフ", "鉱脈・エルディン", "金剛の覚醒"], ["ネリス", "SR", "peek", 2, "pick", 2, "人魚", "潮汐・ネリス", "海神の奇跡"], ["ミストラ", "SR", "charge", 15, "swap", 2, "精霊", "霊視・ミストラ", "幻界の星環"], ["ルビア", "SR", "guard", 0.11, "mult", 1.35, "不死鳥", "再生・ルビア", "鳳凰の祝祭"], ["ラピス", "SR", "swap", 2, "guard", 0.3, "ドラゴン", "竜脈・ラピス", "竜星の結界"], ["ハヤテ", "SR", "suit", 1, "han", 2, "狐人", "狐火・ハヤテ", "九尾の覚醒"], ["アルビナ", "SR", "peek", 2, "pick", 2, "雪精", "氷晶・アルビナ", "銀雪の奇跡"], ["ヴェスパ", "SR", "charge", 15, "swap", 2, "悪魔", "影契・ヴェスパ", "冥界の星環"], ["オーロラ", "SR", "guard", 0.11, "mult", 1.35, "天使", "聖光・オーロラ", "天界の祝祭"], ["ベルリィ", "SR", "swap", 2, "guard", 0.3, "妖精", "花星・ベルリィ", "妖精郷の結界"], ["フローラ", "R", "suit", 1, "han", 1, "エルフ", "森羅・フローラ", "翠嵐の覚醒"], ["アオリ", "R", "peek", 1, "pick", 1, "人魚", "潮汐・アオリ", "海神の奇跡"], ["メイプル", "R", "charge", 10, "swap", 1, "悪魔", "影契・メイプル", "冥界の星環"], ["オラクル", "R", "guard", 0.07, "mult", 1.2, "人間", "心眼・オラクル", "秘奥の祝祭"], ["シトラ", "R", "swap", 1, "guard", 0.2, "獣人", "野性・シトラ", "獣王の結界"], ["ユイリ", "R", "suit", 1, "han", 1, "ドワーフ", "鉱脈・ユイリ", "金剛の覚醒"], ["ミコラ", "R", "peek", 1, "pick", 1, "人魚", "潮汐・ミコラ", "海神の奇跡"], ["ハルカ", "R", "charge", 10, "swap", 1, "精霊", "霊視・ハルカ", "幻界の星環"], ["レイナ", "R", "guard", 0.07, "mult", 1.2, "不死鳥", "再生・レイナ", "鳳凰の祝祭"], ["カノン", "R", "swap", 1, "guard", 0.2, "ドラゴン", "竜脈・カノン", "竜星の結界"], ["ツムリ", "R", "suit", 1, "han", 1, "狐人", "狐火・ツムリ", "九尾の覚醒"], ["アンズ", "R", "peek", 1, "pick", 1, "雪精", "氷晶・アンズ", "銀雪の奇跡"], ["ヒイラ", "R", "charge", 10, "swap", 1, "悪魔", "影契・ヒイラ", "冥界の星環"], ["アズラ", "R", "guard", 0.07, "mult", 1.2, "天使", "聖光・アズラ", "天界の祝祭"], ["ソレル", "R", "swap", 1, "guard", 0.2, "妖精", "花星・ソレル", "妖精郷の結界"], ["ナギサ", "R", "suit", 1, "han", 1, "エルフ", "森羅・ナギサ", "翠嵐の覚醒"], ["ルーチェ", "R", "peek", 1, "pick", 1, "人魚", "潮汐・ルーチェ", "海神の奇跡"], ["スミレ", "R", "charge", 10, "swap", 1, "悪魔", "影契・スミレ", "冥界の星環"], ["ユエ", "R", "guard", 0.07, "mult", 1.2, "人間", "心眼・ユエ", "秘奥の祝祭"], ["マコラ", "R", "swap", 1, "guard", 0.2, "獣人", "野性・マコラ", "獣王の結界"], ["カリナ", "R", "suit", 1, "han", 1, "ドワーフ", "鉱脈・カリナ", "金剛の覚醒"], ["スカイ", "N", "peek", 1, "pick", 1, "人魚", "潮汐・スカイ", "海神の奇跡"], ["ナギィ", "N", "charge", 5, "swap", 1, "精霊", "霊視・ナギィ", "幻界の星環"], ["ピーチ", "N", "guard", 0.03, "mult", 1.05, "不死鳥", "再生・ピーチ", "鳳凰の祝祭"], ["テラ", "N", "swap", 1, "guard", 0.1, "ドラゴン", "竜脈・テラ", "竜星の結界"], ["ルクス", "N", "suit", 1, "han", 1, "狐人", "狐火・ルクス", "九尾の覚醒"], ["ソレイ", "N", "peek", 1, "pick", 1, "雪精", "氷晶・ソレイ", "銀雪の奇跡"], ["ミーシャ", "N", "charge", 5, "swap", 1, "悪魔", "影契・ミーシャ", "冥界の星環"], ["カイト", "N", "guard", 0.03, "mult", 1.05, "天使", "聖光・カイト", "天界の祝祭"], ["マリナ", "N", "swap", 1, "guard", 0.1, "妖精", "花星・マリナ", "妖精郷の結界"], ["ユウリ", "N", "suit", 1, "han", 1, "エルフ", "森羅・ユウリ", "翠嵐の覚醒"], ["フィオ", "N", "peek", 1, "pick", 1, "人魚", "潮汐・フィオ", "海神の奇跡"], ["樹霊トルン", "N", "charge", 5, "swap", 1, "悪魔", "影契・樹霊トルン", "冥界の星環"], ["アサヒ", "N", "guard", 0.03, "mult", 1.05, "人間", "心眼・アサヒ", "秘奥の祝祭"], ["ミオラ", "N", "swap", 1, "guard", 0.1, "獣人", "野性・ミオラ", "獣王の結界"], ["シエル", "N", "suit", 1, "han", 1, "ドワーフ", "鉱脈・シエル", "金剛の覚醒"], ["ミレイ", "N", "peek", 1, "pick", 1, "人魚", "潮汐・ミレイ", "海神の奇跡"], ["ミナト", "N", "charge", 5, "swap", 1, "精霊", "霊視・ミナト", "幻界の星環"], ["リッカ", "N", "guard", 0.03, "mult", 1.05, "不死鳥", "再生・リッカ", "鳳凰の祝祭"], ["リーフ", "N", "swap", 1, "guard", 0.1, "ドラゴン", "竜脈・リーフ", "竜星の結界"], ["ナツィ", "N", "suit", 1, "han", 1, "狐人", "狐火・ナツィ", "九尾の覚醒"], ["フユル", "N", "peek", 1, "pick", 1, "雪精", "氷晶・フユル", "銀雪の奇跡"], ["プリマ", "N", "charge", 5, "swap", 1, "悪魔", "影契・プリマ", "冥界の星環"], ["アキル", "N", "guard", 0.03, "mult", 1.05, "天使", "聖光・アキル", "天界の祝祭"], ["スノウ", "N", "swap", 1, "guard", 0.1, "妖精", "花星・スノウ", "妖精郷の結界"], ["星菜", "N", "suit", 1, "han", 1, "妖精", "花星・星菜", "妖精郷の覚醒"],["大冷将軍LALA", "ΩR", "iceSwap", 4, "iceKan", 4, "氷の巨人", "うおｗ", "大冷笑"]];
function abilityOptions(g,p){if(!g.power||g.phase!=='draw'||g.turn!==p)return [];const a=g.power[p],r=roster[g.chars[p]];return [false,true].flatMap(u=>{const k=r[u?4:2],n=r[u?5:3];if(u?(a.ult||a.energy<100):a.used)return [];if(k==='iceSwap'||k==='iceKan'){
 if(g.ready[p]||g.h[p].length<4)return []
 if(u)return g.r.flat().length>=4&&g.m[p].length<4?[{k:'ability',kind:k,u,n}]:[]
 const targets=[0,1,2,3].filter(q=>q!==p&&!g.ready[q]&&g.h[q].length>=4)
 if(!targets.length)return []
 const target=a.iceTarget
 return [{k:'ability',kind:k,u,n,targets,target,tiles:targets.includes(target)?g.h[target]:undefined}]
}
if(g.ready[p]&&['swap','pick'].includes(k))return [];if(k==='swap'&&!g.w.length||['pick','peek','suit'].includes(k)&&g.w.length<4)return [];return [{k:'ability',u,kind:k,n,...(k==='pick'?{candidates:g.w.slice(-3-Math.min(n,g.w.length-3),-3)}:{})}]})}
function iceApply(g,p,u,a){const h=g.h[p],valid=(ids,n)=>Array.isArray(ids)&&ids.length===4&&new Set(ids).size===4&&ids.every(i=>Number.isInteger(i)&&i>=0&&i<n);if(g.ready[p]||!valid(a.ids,h.length))throw Error('手牌4枚を選択してください');if(!u){const q=a.target;if(!Number.isInteger(q)||q<0||q>3||q===p||g.ready[q]||!valid(a.other,g.h[q].length))throw Error('交換先が無効');a.ids.forEach((i,j)=>{let k=a.other[j];[h[i],g.h[q][k]]=[g.h[q][k],h[i]]});}else{const pool=g.r.flatMap((r,q)=>r.map((t,i)=>({q,i,t})));if(!valid(a.other,pool.length))throw Error('捨て牌4枚を選択してください');const tiles=a.ids.map(i=>h[i]),take=a.other.map(i=>pool[i]);[...a.ids].sort((a,b)=>b-a).forEach(i=>h.splice(i,1));g.m[p].push({kind:'icekan',tiles,t:tiles[0],open:false});[...take].sort((a,b)=>b.i-a.i).forEach(x=>g.r[x.q].splice(x.i,1));h.push(...take.map(x=>x.t));}g.drawn=h.at(-1);}
function useAbility(g,p,a){const o=abilityOptions(g,p).find(x=>x.u===a.u);if(!o)throw Error('能力を発動できません');const {kind:k,n,u}=o,b=g.power[p],h=g.h[p],w=g.w;let notice='';if(k==='iceSwap'||k==='iceKan'){if(!u&&(!o.tiles||a.target!==o.target))throw Error('交換相手を選択してください')
iceApply(g,p,u,a);if(!u)delete b.iceTarget}else if(k==='swap'){const ids=a.ids;if(!Array.isArray(ids)||!ids.length||ids.length>Math.min(n,w.length)||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||i<0||i>=h.length))throw Error('交換番号が無効です');const old=ids.map(i=>h[i]);ids.forEach(i=>h[i]=w.pop());w.unshift(...old);g.drawn=h.at(-1)}else if(k==='pick'){if(!Number.isInteger(a.i)||a.i<0||a.i>=o.candidates.length)throw Error('候補番号が無効です');const t=w.splice(w.length-3-o.candidates.length+a.i,1)[0];w.splice(w.length-3,0,t)}else if(k==='peek'||k==='suit'){b.forecast=Array.from({length:n},(_,i)=>w[w.length-4-i*4]).filter(t=>t!==undefined);b.forecastKind=k}else if(k==='dora'){let pool=Array.from({length:34},(_,i)=>i).filter(t=>!b.dora.includes(t));for(let i=0;i<n&&pool.length;i++)b.dora.push(pool.splice(randomInt(pool.length),1)[0])}else if(k==='guard')b[u?'shield':'guard']=n;else if(k==='charge')b.energy=Math.min(100,b.energy+n);else b[k]=n;if(u){b.ult=true;b.energy=k==='charge'?n:0}else b.used=true;g.abilityEvent={id:++g.seq,p,u,char:g.chars[p]};}
const validChar=i=>Number.isInteger(i)&&i>=0&&i<roster.length?i:Math.max(0,roster.findIndex(r=>r[0]==='星菜'));
const app = express();
const server = http.createServer(app);
const io = new Server(server,{cors:{origin:'*',methods:['GET','POST']}});
const rooms = new Map();
app.get('/',(_,res)=>res.sendFile(__dirname+'/index.html'));
app.get('/health',(_,res)=>res.json({status:'ok',cpuLobby:true}));
function update(room){io.to(room.code).emit('roomUpdate',{code:room.code,host:room.host,started:room.started,players:room.players,mode:room.mode})}
io.on('connection',socket=>{
 const fail=m=>socket.emit('roomError',m);
 const current=()=>rooms.get(socket.data.room);
 const human= (name,char)=>({id:socket.id,name:String(name||'雀士').slice(0,20),ready:false,cpu:false,char:validChar(char)});
 function enter(room,event){socket.join(room.code);socket.data.room=room.code;socket.emit(event,room.code);update(room)}
 socket.on('createRoom',data=>{if(current())return fail('既に参加しています');let code;do{code=String(randomInt(100000,1000000))}while(rooms.has(code));const room={code,host:socket.id,started:false,mode:data?.mode==='ability'?'ability':'normal',players:[human(typeof data==='string'?data:data?.name,data?.char)]};rooms.set(code,room);enter(room,'roomCreated')});
 socket.on('joinRoom',data=>{if(!data||current())return fail('参加できません');const room=rooms.get(String(data.code));if(!room)return fail('ルームがありません');if(room.started)return fail('対局中です');if(room.players.length>=4)return fail('満員です');room.players.push(human(data.name,data.char));enter(room,'roomJoined')});
 function changeCpu(add){const room=current();if(!room||room.started||room.host!==socket.id)return fail('ホストのみ操作できます');if(add){if(room.players.length>=4)return fail('満員です');let n=1;while(room.players.some(p=>p.cpu&&p.name==='CPU '+n))n++;room.players.push({id:'cpu-'+randomUUID(),name:'CPU '+n,ready:true,cpu:true,char:randomInt(79)})}else{const i=room.players.findLastIndex(p=>p.cpu);if(i<0)return fail('CPUがいません');room.players.splice(i,1)}update(room)}
 socket.on('addCpu',()=>changeCpu(true));socket.on('removeCpu',()=>changeCpu(false));
 socket.on('ready',()=>{const room=current();if(!room||room.started)return;const p=room.players.find(p=>p.id===socket.id);if(p){p.ready=!p.ready;update(room)}});
 function broadcast(room){room.players.forEach((p,i)=>{if(!p.cpu)io.to(p.id).emit('gameState',{seat:i,players:room.players,revision:room.revision,game:{...E.view(room.game,i),mode:room.mode,chars:room.game.chars,power:room.game.power?.[i],abilityOptions:abilityOptions(room.game,i),abilityEvent:room.game.abilityEvent}})})}
 function advance(room){clearTimeout(room.timer);broadcast(room);const g=room.game;if(g.phase==='end')return;const rev=room.revision;room.timer=setTimeout(()=>{if(!room.started||room.revision!==rev)return;let p=-1,a;if(g.phase==='call'){p=room.players.findIndex((x,i)=>x.cpu&&E.options(g,i).length);if(p>=0){let opts=E.options(g,p);a=opts.find(x=>x.k==='ron')||opts.find(x=>x.k==='pass')}}else if(room.players[g.turn]?.cpu){p=g.turn;for(const o of abilityOptions(g,p)){try{useAbility(g,p,{...o,i:0,ids:[0]})}catch{}}a=E.options(g,p).find(x=>x.k==='tsumo')||{k:'discard',i:g.h[p].length-1}}if(a){E.act(g,p,a);room.revision++;advance(room)}},650)}
 socket.on('startGame',()=>{const room=current();if(!room||room.host!==socket.id||room.started)return;if(room.players.length!==4||!room.players.every(p=>p.ready))return fail('4人全員の準備が必要です');room.game=E.init();room.game.chars=room.players.map(p=>p.char);if(room.mode==='ability')room.game.power=Array.from({length:4},()=>({energy:0,dora:[],used:false,ult:false}));room.revision=0;room.started=true;update(room);advance(room)});
 socket.on('gameAction',data=>{const room=current();if(!room?.started||!data||data.revision!==room.revision)return fail('状態が更新されました。再操作してください');const p=room.players.findIndex(x=>x.id===socket.id);if(p<0||!data.action||typeof data.action.k!=='string')return;try{const g=room.game,a=data.action,b=g.power?.[p]
 if(a.k==='iceInspect'){
  const opt=abilityOptions(g,p).find(x=>x.kind==='iceSwap')
  if(!opt||opt.tiles||!opt.targets.includes(a.target))throw Error('交換相手が無効です')
  b.iceTarget=a.target
 }else if(a.k==='ability')useAbility(g,p,a)
 else {
  E.act(g,p,a)
  if(b?.iceTarget!==undefined){delete b.iceTarget;b.used=true}
 }
 room.revision++;advance(room)}catch(e){fail(e.message);broadcast(room)}});

 function leave(){const room=current();if(!room)return;delete socket.data.room;socket.leave(room.code);room.players=room.players.filter(p=>p.id!==socket.id);const humans=room.players.filter(p=>!p.cpu);if(!humans.length){clearTimeout(room.timer);rooms.delete(room.code);return}if(room.host===socket.id)room.host=humans[0].id;if(room.started){clearTimeout(room.timer);delete room.game;room.started=false;io.to(room.code).emit('gameAborted')}room.players.forEach(p=>p.ready=!!p.cpu);update(room)}
 socket.on('leaveRoom',leave);socket.on('disconnect',leave);
});
// 雀華 v0.70 アカウント・プレゼント機能
;(() => {
  const crypto = require("crypto");
  const { Pool } = require("pg");
  const { promisify } = require("util");
  const scrypt = promisify(crypto.scrypt);

  if(process.env.RENDER && !process.env.DATABASE_URL)throw Error("DATABASE_URL required")
  if(!process.env.SESSION_SECRET&&!process.env.DATABASE_URL)process.env.SESSION_SECRET=crypto.randomBytes(32).toString('hex')
  if(process.env.RENDER)app.set('trust proxy',1)
  const db = !process.env.DATABASE_URL ? require('./local-db') : new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 10000
  });

  const api = express.Router();

  api.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  api.use(express.json({ limit: "16kb" }));

  const wrap = fn => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);

  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function sign(value) {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error("SESSION_SECRET is missing");
    }
    return crypto.createHmac("sha256", secret)
      .update(value).digest("hex");
  }

  function token(id) {
    const value = id + "." + (Date.now() + 604800000);
    return value + "." + sign(value);
  }

  function equal(a, b) {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length &&
      crypto.timingSafeEqual(x, y);
  }

  const auth = wrap(async (req, res, next) => {
    const raw = req.headers.authorization || "";
    const parts = raw.replace(/^Bearer /, "").split(".");
    const [id, expiry, signature] = parts;

    if (parts.length !== 3 ||
        !uuid.test(id) ||
        !(Number(expiry) > Date.now()) ||
        !equal(signature, sign(id + "." + expiry))) {
      return res.status(401).json({ error: "ログインしてください" });
    }

    const result = await db.query(
      "SELECT id, username, tickets, is_admin FROM janka_users WHERE id=$1",
      [id]
    );

    if (!result.rows.length) return res.sendStatus(401);
    req.user = result.rows[0];
    next();
  });

  const attempts = new Map();

  function limit(req, res, next) {
    const key = req.ip;
    const now = Date.now();

    for (const [k, v] of attempts) {
      if (v.until < now) attempts.delete(k);
    }

    const item = attempts.get(key) ||
      { count: 0, until: now + 60000 };

    item.count++;
    attempts.set(key, item);

    if (item.count > 10) {
      return res.status(429).json({ error: "少し待ってから再試行してください" });
    }
    next();
  }

  api.post("/register", limit, wrap(async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== "string" ||
        username.trim().length < 2 ||
        username.length > 20 ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 128) {
      return res.status(400).json({ error: "入力内容を確認してください" });
    }

    sign("check");

    const salt = crypto.randomBytes(16).toString("hex");
    const hash = (await scrypt(password, salt, 64)).toString("hex");

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `INSERT INTO janka_users (username,password_hash)
         VALUES ($1,$2)
         RETURNING id,username,tickets,is_admin`,
        [username.trim(), salt + ":" + hash]
      );

      const user = result.rows[0];
      const starter = roster.findIndex(r => r[0] === "星菜");

      await client.query(
        `INSERT INTO janka_characters (user_id,character_id)
         VALUES ($1,$2)`,
        [user.id, starter]
      );

      await client.query("COMMIT");
      res.json({ user, token: token(user.id) });

    } catch (error) {
      await client.query("ROLLBACK");
      if (error.code === "23505") {
        return res.status(409).json({ error: "使用済みの名前です" });
      }
      throw error;
    } finally {
      client.release();
    }
  }));

  api.post("/login", limit, wrap(async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== "string" ||
        typeof password !== "string" ||
        password.length > 128 ||
        username.length > 20) {
      return res.sendStatus(400);
    }

    const result = await db.query(
      "SELECT * FROM janka_users WHERE username=$1",
      [username.trim()]
    );

    const user = result.rows[0];
    const [salt, hash] = user
      ? user.password_hash.split(":")
      : ["invalid", "invalid"];

    const actual = (await scrypt(password, salt, 64)).toString("hex");

    if (!user || !equal(actual, hash)) {
      return res.status(401).json({ error: "名前またはパスワードが違います" });
    }

    delete user.password_hash;
    res.json({ user, token: token(user.id) });
  }));

  api.get("/me", auth, wrap(async (req, res) => {
    const result = await db.query(
      "SELECT character_id FROM janka_characters WHERE user_id=$1",
      [req.user.id]
    );

    res.json({
      user: req.user,
      characters: result.rows.map(r => r.character_id)
    });
  }));

  api.get("/gifts", auth, wrap(async (req, res) => {
    const result = await db.query(
      `SELECT * FROM janka_gifts
       WHERE user_id=$1 AND claimed=false
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ gifts: result.rows });
  }));

  api.post("/gifts/claim", auth, wrap(async (req, res) => {
    const giftId = req.body?.giftId;

    if (giftId !== "all" && !uuid.test(giftId || "")) {
      return res.sendStatus(400);
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      await client.query("SELECT id FROM janka_users WHERE id=$1 FOR UPDATE", [req.user.id]);
      const result = await client.query(
        `SELECT * FROM janka_gifts
         WHERE user_id=$1 AND claimed=false
         AND ($2::uuid IS NULL OR id=$2::uuid)
         ORDER BY id FOR UPDATE`,
        [req.user.id, giftId === "all" ? null : giftId]
      );

      for (const gift of result.rows) {
        if (gift.gift_type === "ticket") {
          await client.query(
            "UPDATE janka_users SET tickets=tickets+$1 WHERE id=$2",
            [gift.amount, req.user.id]
          );
        } else {
          await client.query(
            `INSERT INTO janka_characters (user_id,character_id)
             VALUES ($1,$2) ON CONFLICT DO NOTHING`,
            [req.user.id, gift.character_id]
          );
        }

        await client.query(
          `UPDATE janka_gifts SET claimed=true,claimed_at=NOW()
           WHERE id=$1`,
          [gift.id]
        );
      }

      await client.query("COMMIT");
      res.json({ success: true, claimed: result.rows.length });

    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }));

  api.post("/admin/send", auth, wrap(async (req, res) => {
    if (!req.user.is_admin) {
      return res.status(403).json({ error: "管理者専用です" });
    }

    const {
      userId, giftType, amount, characterId, title, message
    } = req.body || {};

    if (userId !== "all" && !uuid.test(userId || "")) {
      return res.sendStatus(400);
    }

    if (!["ticket", "character"].includes(giftType)) {
      return res.sendStatus(400);
    }

    if (giftType === "ticket" &&
        (!Number.isInteger(amount) || amount < 1 || amount > 10000)) {
      return res.sendStatus(400);
    }

    if (giftType === "character" &&
        (!Number.isInteger(characterId) ||
         characterId < 0 || characterId >= roster.length)) {
      return res.sendStatus(400);
    }

    const result = await db.query(
      `INSERT INTO janka_gifts
       (user_id,gift_type,amount,character_id,title,message)
       SELECT id,$1,$2,$3,$4,$5 FROM janka_users
       WHERE ($6::uuid IS NULL OR id=$6::uuid)`,
      [
        giftType,
        giftType === "ticket" ? amount : 1,
        giftType === "character" ? characterId : null,
        String(title || "運営からのプレゼント").slice(0,100),
        String(message || "").slice(0,500),
        userId === "all" ? null : userId
      ]
    );

    res.json({ success: true, sent: result.rowCount });
  }));

  api.post("/unlock", auth, wrap(async (req,res)=>{
    const ids=req.body?.ids;
    if(!Array.isArray(ids)||![1,10].includes(ids.length)||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||i<0||i>=roster.length||i===79)) return res.status(400).json({error:"無効な雀士"});
    const c=await db.connect();
    try {
      await c.query("BEGIN");
      const u=(await c.query("SELECT tickets FROM janka_users WHERE id=$1 FOR UPDATE",[req.user.id])).rows[0];
      if(!u||u.tickets<ids.length){await c.query("ROLLBACK");return res.status(409).json({error:"チケット不足"});}
      for(const id of ids){const r=await c.query("INSERT INTO janka_characters(user_id,character_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[req.user.id,id]);if(!r.rowCount){await c.query("ROLLBACK");return res.status(409).json({error:"獲得済みの雀士です"});}}
      await c.query("UPDATE janka_users SET tickets=tickets-$1 WHERE id=$2",[ids.length,req.user.id]);
      await c.query("COMMIT");res.json({success:true});
    }catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}
  }));
  api.use((error, req, res, next) => {
    console.error("Janka API error:", error.code || error.name);
    res.status(500).json({ error: "サーバーエラー" });
  });

  app.use("/api", api);

  sign("startup");
  (async()=>{
    for(const sql of require("fs").readFileSync(__dirname+"/schema.sql","utf8").split(";")){
      if(sql.trim())await db.query(sql)
    }
    server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Janka v0.72 ready'))
  })().catch(e=>{console.error("Database initialization failed",e.code||e.name);process.exit(1)});
})();