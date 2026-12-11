/* 客厅连接只发送本席操作；私密恢复令牌只存于当前手机标签页。 */
(function(){
  'use strict';
  function connect(options){
    options=Object.assign({},options||{});
    var handlers={state:[],error:[],joined:[],configured:[],status:[],ack:[]};
    var stopped=false,socket=null,reconnectTimer=0,attempt=0,joined=null,latest=null,status='connecting';
    var key='guobao_room_resume_'+options.roomId,resume=options.resumeToken||'';
    try{resume=resume||sessionStorage.getItem(key)||'';}catch(_){}
    var client={latest:null,joined:null,status:status,send:send,close:close,onstate:function(fn){return subscribe('state',fn,latest);},onerror:function(fn){return subscribe('error',fn);},onjoined:function(fn){return subscribe('joined',fn,joined);},onconfigured:function(fn){return subscribe('configured',fn);},onstatus:function(fn){return subscribe('status',fn,{status:status});},onack:function(fn){return subscribe('ack',fn);}};
    function emit(kind,value){handlers[kind].slice().forEach(function(fn){try{fn(value);}catch(e){setTimeout(function(){throw e;},0);}});}
    function subscribe(kind,fn,cached){if(typeof fn!=='function')return function(){};handlers[kind].push(fn);if(cached)Promise.resolve().then(function(){if(handlers[kind].indexOf(fn)>=0)fn(cached);});return function(){var i=handlers[kind].indexOf(fn);if(i>=0)handlers[kind].splice(i,1);};}
    function setStatus(value){status=value;client.status=value;emit('status',{status:value});}
    function send(message){if(!socket||socket.readyState!==WebSocket.OPEN||!joined){emit('error',{type:'error',message:'连接尚未就绪，请稍候'});return false;}socket.send(JSON.stringify(message));return true;}
    function close(){stopped=true;clearTimeout(reconnectTimer);if(socket){socket.onclose=null;socket.close();socket=null;}setStatus('closed');}
    function open(){
      if(stopped)return;
      if(location.protocol!=='http:'&&location.protocol!=='https:'){setStatus('error');emit('error',{type:'error',message:'请通过电脑上的客厅启动地址打开'});return;}
      joined=null;client.joined=null;setStatus(attempt?'reconnecting':'connecting');
      var socketUrl=new URL('/ws',location.href);
      socketUrl.protocol=location.protocol==='https:'?'wss:':'ws:';
      socketUrl.searchParams.set('room',options.roomId);
      socket=new WebSocket(socketUrl.href);
      socket.onopen=function(){socket.send(JSON.stringify({type:'join',roomId:options.roomId,role:options.role||'player',token:options.token,joinCode:options.joinCode||options.code,resumeToken:resume||undefined}));};
      socket.onmessage=function(event){
        var message;try{message=JSON.parse(event.data);}catch(_){return;}
        if(message.type==='joined'){
          attempt=0;joined=message;client.joined=message;latest=message;client.latest=message;
          if(message.resumeToken){resume=message.resumeToken;try{sessionStorage.setItem(key,resume);}catch(_){}}
          setStatus('connected');emit('joined',message);emit('state',message);
        }else if(message.type==='state'){
          latest=message;client.latest=message;emit('state',message);
        }else if(message.type==='configured')emit('configured',message);
        else if(message.type==='ack')emit('ack',message);
        else if(message.type==='error'){
          emit('error',message);
          // 身份/房间错误不无限重试；已有身份的短暂断线由onclose恢复。
          if(!joined){stopped=true;setStatus('error');socket.close();}
        }
      };
      socket.onerror=function(){if(!stopped)emit('error',{type:'error',message:'客厅连接暂时中断，正在尝试恢复'});};
      socket.onclose=function(){
        if(stopped)return;joined=null;client.joined=null;setStatus('reconnecting');attempt++;
        reconnectTimer=setTimeout(open,Math.min(5000,400*Math.pow(1.5,Math.min(attempt,8))));
      };
    }
    Promise.resolve().then(open);
    return client;
  }
  window.GuobaoRoom={connect:connect};
}());
