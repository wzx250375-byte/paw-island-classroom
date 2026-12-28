;(function(){
 const base=new URL('.',document.currentScript.src)
 let ctx,worker,seq=0,source,speech,timer,last,previous
 const cache=new Map()
 function stop(){
  seq++;clearTimeout(timer)
  if(previous)previous.textContent=''
  if(source){try{source.stop()}catch{} source=null}
  if(speech){try{speechSynthesis.cancel()}catch{}speech=null}
 }
 function read(text,lang,slow,msg,zh=true,backup=false){
  stop()
  const id=seq,live=()=>id===seq
  previous=msg
  const show=(c,e)=>{if(live())msg.textContent=zh?c:e}
  const fail=()=>{clearTimeout(timer);show('无法播放，请打开媒体音量并用系统浏览器重试。中文需普通话语音包。','No audio? Check media volume and open in Chrome or Safari. Install a Mandarin voice for Chinese.')}
  const playing=()=>show('▶ 正在播放','▶ Playing')
  const end=()=>{if(live()){clearTimeout(timer);show('已播放，可再听一次','Played · Tap to repeat')}}
  show('正在准备声音…','Loading audio…')
  try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{})}catch{}
  const english=lang==='en-US',word=text.trim().toLowerCase()
  const preset=english&&['cat','dog','rabbit','apple','banana','pear'].includes(word)
  let fallback=false
  async function local(){
   if(!live()||fallback)return
   fallback=true;clearTimeout(timer)
   if(speech){speech=null;try{speechSynthesis.cancel()}catch{}}
   if(!ctx||!english){fail();return}
   show('正在加载备用发音，首次加载可能较慢…','Loading backup voice…')
   timer=setTimeout(()=>{if(live())fail()},30000)
   try{
    let buf=cache.get(text)
    if(!buf){
     let bytes
     if(preset)bytes=await fetch(new URL(word+'.mp3',base)).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
     else{
      if(!worker)worker=new Worker(new URL('read.js',base))
      bytes=await new Promise((ok,no)=>{
       worker.onmessage=e=>{if(e.data.id===id)e.data.a?ok(e.data.a.buffer):no()}
       worker.onerror=()=>{worker?.terminate();worker=null;no()}
       worker.postMessage({id,text:text.slice(0,1200)})
      })
     }
     if(!live())return
     buf=await ctx.decodeAudioData(bytes)
     if(cache.size>=30)cache.clear()
     cache.set(text,buf)
    }
    if(!live())return
    if(ctx.state!=='running')await ctx.resume()
    if(!live())return
    if(ctx.state!=='running')throw Error()
    source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination)
    source.playbackRate.value=slow?.78:1;source.onended=end;source.start()
    clearTimeout(timer);playing()
   }catch{if(live()){if(preset&&!speechTried)native();else fail()}}
  }
  let speechTried=false
  function native(){
   if(!live())return
   speechTried=true
   const retry=()=>{if(live()){if(fallback)fail();else local()}}
   try{
    const synth=window.speechSynthesis
    const u=new SpeechSynthesisUtterance(text)
    u.lang=lang;u.rate=slow?.62:.92
    const vs=synth.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase().startsWith(english?'en':'zh'))
    const v=vs.find(v=>v.localService&&v.lang===lang)||vs.find(v=>v.lang===lang)||vs.find(v=>v.localService)
    if(v)u.voice=v
    speech=u
    u.onstart=()=>{if(live()&&speech===u){clearTimeout(timer);playing()}}
    u.onend=()=>{if(live()&&speech===u){speech=null;end()}}
    u.onerror=()=>{if(live()&&speech===u){speech=null;retry()}}
    timer=setTimeout(retry,2200)
    if(synth.paused)synth.resume()
    synth.speak(u)
   }catch{retry()}
  }
  if((backup||preset||cache.has(text))&&english&&ctx)local()
  else if(last&&Date.now()-last<500)setTimeout(native,130)
  else native()
  last=Date.now()
 }
 window.pawVoice={read,stop}
})()
