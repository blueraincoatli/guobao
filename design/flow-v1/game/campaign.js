/* 本机成长账本。余额由迁移余额和不可重复的交易计算，导入旧备份不会撤销消费。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GuobaoCampaign=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  var STARTER=['c01','c01','c02','c02','c03','c03','c04','c04','c05','c13','c14','c06','c07','c08','c11'];
  var rewards=['c09','c10','c12','c22','c38','c32'],difficulty=[1,2,2,3,4,5];
  function validNpc(npc){return Number.isInteger(npc)&&npc>=0&&npc<rewards.length;}
  var drop=['c11','c13','c14','c15','c16','c17','c18','c19','c20','c21','c23','c24','c25','c26','c27','c28','c29','c30','c31','c32','s01','s02','s03','s04','r01','r02','r03','u01','u02','c33','c34','c35','c36','c37','c38','c39'];
  function copy(v){return JSON.parse(JSON.stringify(v));}
  function unique(a){return Array.from(new Set(a));}
  function id(x){return typeof x==='string'&&/^(c\d\d|s\d\d|r\d\d|u\d\d)$/.test(x);}
  function validName(name){
    return typeof name==='string' && name===name.trim() && /^[\p{L}\p{N} ·_-]{1,12}$/u.test(name) && /[\p{L}\p{N}]/u.test(name);
  }
  function valid(c){return !!c&&[c.nickname,c.partner].every(n=>n===undefined||validName(n))&&c.version===1&&Number.isSafeInteger(c.baseDust)&&c.baseDust>=0&&Array.isArray(c.owned)&&c.owned.every(id)&&Array.isArray(c.slots)&&c.slots.length===6&&c.slots.every(function(s){return s&&typeof s.name==='string'&&s.name.length<=24&&Array.isArray(s.cards)&&s.cards.length<=15&&s.cards.every(id);})&&Number.isInteger(c.slot)&&c.slot>=0&&c.slot<6&&c.baseWins&&c.baseFirst&&Array.isArray(c.transactions)&&new Set(c.transactions.map(function(t){return t&&t.id;})).size===c.transactions.length&&c.transactions.every(function(t){return t&&typeof t.id==='string'&&t.id.length<160&&Number.isSafeInteger(t.dust)&&Array.isArray(t.cards)&&t.cards.every(id)&&(t.match===undefined||validMatch(t))&&(!t.reward||validNpc(t.npc)&&[-1,0,1].indexOf(t.winner)>=0);})&&Number.isSafeInteger(balance(c))&&balance(c)>=0;}
  function migrate(old){
    old=old||{};var slots=[];
    for(var i=0;i<6;i++){var s=(old.decks||[])[i];slots.push({name:String(s&&s.name||'牌组'+(i+1)).slice(0,24),cards:((s&&s.cards)||(i===0?(old.deck||STARTER):[])).filter(id).slice(0,15)});}
    return {version:1,baseDust:Math.max(0,Math.floor(Number(old.dust)||0)),owned:unique((Array.isArray(old.owned)?old.owned:STARTER).filter(id)),baseWins:copy(old.wins||{}),baseFirst:copy(old.firstWin||{}),slot:Math.max(0,Math.min(5,Number(old.deckSlot)||0)),slots:slots,transactions:[]};
  }
  function merge(local,incoming,onConflict){
    if(!valid(incoming))throw Error('成长备份无效');if(!local)return copy(incoming);
    var result=copy(incoming),seen=new Set(local.transactions.map(function(t){return t.id;}));
    for(const key of ['nickname','partner'])if(!result[key]&&local[key])result[key]=local[key];
    result.transactions=copy(local.transactions).concat(incoming.transactions.filter(function(t){return !seen.has(t.id);}));
    var detailed=new Map(incoming.transactions.filter(function(t){return t.match;}).map(function(t){return [t.id,t];}));
    result.transactions.forEach(function(t){
      var other=detailed.get(t.id);
      if(!t.match&&other&&other.npc===t.npc&&other.winner===t.winner)t.match=copy(other.match);
    });
    result.baseDust=Math.max(local.baseDust,incoming.baseDust);result.owned=unique(local.owned.concat(incoming.owned));
    ['baseWins','baseFirst'].forEach(function(key){Object.keys(local[key]).forEach(function(k){result[key][k]=Math.max(Number(local[key][k])||0,Number(result[key][k])||0);});});
    if(!valid(result)){
      if(onConflict && onConflict(local,incoming))return copy(incoming);
      throw Error('两份成长档案消费冲突，已保留本机档案。');
    }
    return result;
  }
  function balance(c){return c.baseDust+c.transactions.reduce(function(sum,t){return sum+t.dust;},0);}
  function owned(c){return unique(c.owned.concat.apply(c.owned,c.transactions.map(function(t){return t.cards;})));}
  function first(c,npc){return !!c.baseFirst['npc'+npc]||c.transactions.some(function(t){return t.reward&&t.npc===npc&&t.winner===0;});}
  function wins(c,npc){return (Number(c.baseWins['npc'+npc])||0)+c.transactions.filter(function(t){return t.reward&&t.npc===npc&&t.winner===0;}).length;}
  function claim(c,matchId,npc,winner,random){
    if(typeof matchId!=='string'||!matchId||!validNpc(npc)||[-1,0,1].indexOf(winner)<0)throw Error('征战结果无效');
    var key='reward:'+matchId,existing=c.transactions.find(function(t){return t.id===key;});if(existing)return existing;
    var cards=[],have=owned(c);random=random||Math.random;
    if(winner===0){if(!first(c,npc)){if(have.indexOf(rewards[npc])<0)cards.push(rewards[npc]);}else if(random()<0.5){var pool=drop.filter(function(cid){return have.indexOf(cid)<0;});if(pool.length)cards.push(pool[Math.floor(random()*pool.length)]);}}
    var tx={id:key,reward:true,npc:npc,winner:winner,dust:winner===0?60+difficulty[npc]*20:winner===1?15:30,cards:cards};c.transactions.push(tx);return tx;
  }
  function price(card){return card.type==='summon'?500:({common:80,rare:180,epic:350})[card.rar];}
  // 固定交易 ID 让重练、导入和跨设备合并只计算一次，不写入比赛或首胜。
  function trainingRewards(c,mastered,cards){
    var groups=[
      {kind:'puzzle',ids:['margin','salvage','surge'],preferred:'c26'},
      {kind:'map',ids:['outpost','divide','reactor'],preferred:'c38'}
    ];
    var rare=Object.values(cards).filter(function(card){return card.rar==='rare';});
    var result={};
    groups.forEach(function(group){
      var key='training:'+group.kind,prior=c.transactions.find(function(t){return t.id===key;});
      var count=group.ids.filter(function(id){return mastered.includes(id);}).length;
      var tx=prior;
      if(!tx){
        var have=owned(c),pool=rare.filter(function(card){return !have.includes(card.id);});
        var card=pool.find(function(x){return x.id===group.preferred;})||pool.find(function(x){
          return !groups.some(function(g){return g.preferred===x.id;})&&!rewards.includes(x.id);
        })||pool[0];
        tx={id:key,dust:card?0:price(cards[group.preferred]),cards:card?[card.id]:[]};
        if(count===group.ids.length)c.transactions.push(tx);
      }
      var received=!!prior||count===group.ids.length;
      result[group.kind]={count:count,received:received,fresh:received&&!prior,cid:tx.cards[0],
        label:tx.cards.length?'稀有卡「'+cards[tx.cards[0]].name+'」':tx.dust+' 信用点（稀有卡已集齐）'};
    });
    return result;
  }
  function purchase(c,cards,cid,random){
    random=random||Math.random;var have=owned(c),pool=cards.filter(function(card){return have.indexOf(card.id)<0;}),cost=cid?price(cards.find(function(card){return card.id===cid;})||{}):160;
    if(!Number.isFinite(cost))throw Error('无法识别卡牌');if(balance(c)<cost)throw Error('信用点不足，还需 '+(cost-balance(c)));if(!pool.length)throw Error('已集齐全部卡牌');
    var got=pool.find(function(card){return card.id===cid;});
    if(cid&&!got)throw Error('这张卡已经解锁');
    if(!cid){var roll=random()*100,tier=roll<10&&pool.some(function(x){return x.rar==='epic';})?'epic':roll<45&&pool.some(function(x){return x.rar==='rare';})?'rare':'common';var picks=pool.filter(function(x){return x.rar===tier;});if(!picks.length)picks=pool;got=picks[Math.floor(random()*picks.length)];}
    var tx={id:'buy:'+Date.now().toString(36)+':'+Math.random().toString(36).slice(2),dust:-cost,cards:[got.id],pack:!cid};c.transactions.push(tx);return tx;
  }
  function validMatch(t){
    var m=t.match;
    if(!m||!Array.isArray(m.total)||m.total.length!==2||!m.total.every(function(n){return Number.isSafeInteger(n)&&n>=0;}))return false;
    return validNpc(t.npc)&&Number.isSafeInteger(m.at)&&m.at>0&&m.at<=8640000000000000&&
      t.winner===(m.total[0]===m.total[1]?-1:m.total[0]>m.total[1]?0:1);
  }
  function recordSolo(c,matchId,npc,result,isCampaign,story){
    var key=(isCampaign?'reward:':'solo:')+matchId;
    var tx=c.transactions.find(function(t){return t.id===key;});
    if(tx&&tx.match)return tx;
    var match={at:Date.now(),total:result.total.slice()};
    if(isCampaign&&story)match.story={hero:story.hero,index:story.index};
    if(!validMatch({match:match,npc:npc,winner:result.winner}))throw Error('单人比分无效');
    if(isCampaign)tx=claim(c,matchId,npc,result.winner);
    else if(!tx){
      tx={id:key,npc:npc,winner:result.winner,dust:0,cards:[]};
      c.transactions.push(tx);
    }
    tx.match=match;
    return tx;
  }
  function tier(points){
    var names=['黑铁','青铜','白银','黄金','铂金','钻石','拳王'];
    var index=Math.min(names.length-1,Math.max(0,Math.floor(points/100)));
    return {name:names[index],next:names[index+1],remaining:(index+1)*100-points};
  }
  // 从去重后的交易按时间重算，导入备份不会重复加分。
  function soloRank(c,matchId){
    var score=0,delta=0,peak=0;
    var games=c.transactions.filter(t=>t.reward&&t.match).sort((a,b)=>a.match.at-b.match.at||a.id.localeCompare(b.id));
    for(const t of games){
      var before=score;
      score=Math.max(0,score+(t.winner===0?25:t.winner===1?-15:0));
      if(t.id==='reward:'+matchId)delta=score-before;
      peak=Math.max(peak,score);
    }
    return {score,delta,peak,games:games.length,tier:tier(score)};
  }
  function rankText(rank){
    return '单人 '+rank.tier.name+' '+rank.score+' 分（'+(rank.delta>0?'+':'')+rank.delta+'）';
  }
  function recordBook(c){
    var legacyWins=0;
    for(var i=0;i<4;i++){
      var count=Number(c.baseWins['npc'+i]);
      if(Number.isSafeInteger(count)&&count>0)legacyWins+=count;
    }
    var book={played:legacyWins,wins:legacyWins,points:0,best:null,unscored:legacyWins,recent:[]};
    c.transactions.forEach(function(t){
      if(!t.reward&&!t.match)return;
      book.played++;
      if(t.winner===0)book.wins++;
      if(!t.match){book.unscored++;return;}
      var points=t.match.total[0];
      book.points+=points;
      book.best=Math.max(book.best||0,points);
      book.recent.push(t);
    });
    book.recent.sort(function(a,b){return b.match.at-a.match.at;});
    book.recent=book.recent.slice(0,5);
    return book;
  }
  return {trainingRewards,validName,soloRank,rankText,starter:STARTER.slice(),rewards:rewards,difficulty:difficulty,migrate:migrate,valid:valid,merge:merge,balance:balance,owned:owned,first:first,wins:wins,claim:claim,price:price,purchase:purchase,recordSolo:recordSolo,recordBook:recordBook};
});
