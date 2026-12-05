/* Additional UI regressions. Load after browser-validation.js. */
GBCheck.home = function () {
  var home = this.button('回到主页');
  if (home) home.click();
  else if (this.button('退出对局')) this.button('退出对局').click();
  else renderHome();
};
GBCheck.practice = function () {
  this.home();
  document.querySelector('.menu button').click();
  this.assert(G.practice && G.board[7].card.cid === 'c08', 'practice entry failed');
};
GBCheck.regressions = async function () {
  this.active=true;
  var record={label:'练习、取消与末手回归',status:'running',checks:[]};
  this.results.push(record);
  try {
    this.practice();
    var protectedCard=G.board[7].card;
    this.clickMove(0,{hi:0,ti:2});
    await this.wait(function(){return G.turn===0&&!lockedBattle();});
    this.assert(G.board[7].card===protectedCard,'saving move lost main card');
    record.checks.push('星云蟹救下5分主力，电脑正常应手');
    this.practice();
    this.clickMove(0,{hi:1,ti:6});
    await this.wait(function(){return G.turn===0&&!lockedBattle();});
    this.assert(!G.board[7].card,'unanswered windup did not hit main card');
    record.checks.push('另走一手后白瓷起势命中主力');
    this.practice();
    this.clickMove(0,{hi:0,ti:2});
    this.button('退出对局').click();
    this.assert(G===null,'animation exit did not reach home');
    document.querySelector('.menu button').click();
    var restarted=G;
    await new Promise(function(r){setTimeout(r,3000);});
    this.assert(G===restarted&&G.practiceOpening&&!G.busy&&G.turn===0&&G.hands[0].length===5,'old animation polluted restarted battle');
    record.checks.push('动画中退出重开，旧回调未污染新局');
    this.clickMove(0,{hi:0,ti:2});
    await this.wait(function(){return G.turn===1&&!G.busy;});
    this.button('退出对局').click();
    document.querySelector('.menu button').click();
    restarted=G;
    await new Promise(function(r){setTimeout(r,1600);});
    this.assert(G===restarted&&G.turn===0&&G.practiceOpening&&G.board[7].card.cid==='c08','old AI timer polluted restarted battle');
    record.checks.push('电脑思考期间退出重开，旧AI定时器已取消');
    this.home();
    startBattle('pvp',-1);
    clearTimeout(G.turnTimer);
    G.hands=[['c04'],[]];G.decks=[[],[]];G.swapDone=[true,true];G.localShownSeat=0;G.pvpReady=true;
    renderBattle();
    this.clickMove(0,{hi:0,ti:0});
    this.assert(!G.ended&&!document.querySelector('#overlayRoot .overlay'),'last-card settlement appeared during animation');
    await this.wait(function(){return G.ended;});
    this.assert(!G.busy&&G.result.total[0]===3,'last-card settlement incorrect');
    record.checks.push('末手先播完动画，再经双方合法轮空结算');
    record.status='passed';
  } catch(e) {record.status='failed';record.error=e.stack;}
  this.active=false;
  return record;
};
'regressions loaded';
