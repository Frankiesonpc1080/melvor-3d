// No public traffic. Simulate a failed module and a dropped MQTT connection.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage();
    let attempts=0;
    await p.route('**/src/net/MultiplayerClient.js*',r=>++attempts===1?r.abort():r.continue());
    await p.goto(process.argv[2]||'http://127.0.0.1:8129/?room=frost',{waitUntil:'commit'});
    await p.waitForSelector('#reg-username');
    assert.equal(attempts,2);
    const result=await p.evaluate(async()=>{
      const {MultiplayerClient}=await import('./src/net/MultiplayerClient.js');
      const sockets=[];
      window.WebSocket=class {
        static OPEN=1;
        readyState=1;
        constructor(url){this.url=url;this.sent=[];sockets.push(this)}
        send(bytes){this.sent.push(new TextDecoder().decode(bytes))}
        close(){this.readyState=3;this.onclose?.()}
        accept(){this.onopen();this.onmessage({data:new Uint8Array([32,2,0,0]).buffer})}
      };
      const mp=new MultiplayerClient();
      mp.connectRoom(mp.room);
      sockets[0].accept();
      sockets[0].close();
      mp.sendChat('queued once');
      await new Promise(resolve=>setTimeout(resolve,850));
      sockets[1].accept();
      sockets[1].close();
      mp.sendChat('old room');
      mp.setRoom('garden');
      sockets[2].accept();
      sockets[2].close();
      await new Promise(resolve=>setTimeout(resolve,800));
      sockets[3].close(); // primary retry fails
      await new Promise(resolve=>setTimeout(resolve,2800));
      sockets[4].accept();
      await new Promise(resolve=>setTimeout(resolve,4300));
      sockets[5].accept();
      const restored=sockets[4].url!==sockets[0].url && sockets[5].url===sockets[0].url &&
        mp.mqtt.ws===sockets[5] && sockets[4].readyState===3;
      mp.disconnect();
      return [sockets[0].url===sockets[1].url,
        sockets[1].sent.filter(x=>x.includes('queued once')).length,
        sockets[2].sent.some(x=>x.includes('old room')),restored];
    });
    assert.deepEqual(result,[true,1,false,true]);
    console.log('Startup retry, same broker reconnect, queued delivery room isolation and fallback recovery passed');
  } finally {await b.close()}
})();
