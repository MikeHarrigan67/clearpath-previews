// Fills [data-hours] with the week and [data-now] with today's status, in the shop's own time zone.
// window.HOURS = Sunday..Saturday, each null (closed), a note to print as is, or a list of [open, close] in 24h decimals.
(function(){
  var H=window.HOURS, D=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var n=new Date(new Date().toLocaleString('en-US',{timeZone:'America/New_York'})), d=n.getDay(), t=n.getHours()+n.getMinutes()/60;
  function f(x){var h=Math.floor(x),m=Math.round((x-h)*60);return (h%12||12)+(m?':'+('0'+m).slice(-2):'')+(h<12?' AM':' PM')}
  function r(a){return typeof a==='string'?a:a?a.map(function(s){return f(s[0])+' to '+f(s[1])}).join(', '):'Closed'}
  document.querySelectorAll('[data-hours]').forEach(function(el){
    for(var i=1;i<8;i++){var k=i%7,li=document.createElement('li');if(k===d)li.className='today';if(!H[k])li.classList.add('off');
      li.innerHTML='<b>'+D[k]+'</b><span>'+r(H[k])+'</span>';el.appendChild(li)}
  });
  var s='',x=(Array.isArray(H[d])?H[d]:[]).find(function(a){return t<a[1]});
  if(x)s=t>=x[0]?'Open today until '+f(x[1]):'Opens today at '+f(x[0]);
  else for(var j=1;j<8;j++){var q=(d+j)%7;if(typeof H[q]==='string'){s='Closed now. Call for '+D[q]+'\'s hours';break}if(Array.isArray(H[q])){s='Closed now. Opens '+(j===1?'tomorrow':D[q])+' at '+f(H[q][0][0]);break}}
  if(typeof H[d]==='string')s='Call to check today\'s hours';
  document.querySelectorAll('[data-now]').forEach(function(e){e.textContent=s});
})();
