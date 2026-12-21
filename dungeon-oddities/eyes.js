// Two pairs of cat eyes in the dark. They watch the pointer and blink when they feel like it.
(function(){
  var NS='http://www.w3.org/2000/svg', calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  // one eye, 100 wide: outer corner higher than the inner one
  var ALMOND='M3 27C18 3 58 -4 97 13C92 39 70 57 44 53C24 50 10 41 3 27Z';
  var KINDS=[{a:'#f0d277',b:'#a87a1f',c:'#3a2606',slit:5.2},{a:'#e8dc8e',b:'#8f8a34',c:'#2b2d0a',slit:10}];
  var all=[];
  document.querySelectorAll('[data-eyes]').forEach(function(el,n){
    var k=KINDS[n], rays='';
    for(var i=0;i<54;i++){var t=i/54*Math.PI*2,a=9+(i*7%5),b=22+(i*11%6);rays+='M'+(50+Math.cos(t)*a).toFixed(1)+' '+(27+Math.sin(t)*a).toFixed(1)+'L'+(50+Math.cos(t)*b).toFixed(1)+' '+(27+Math.sin(t)*b).toFixed(1)}
    var eye='<g clip-path="url(#c'+n+')"><rect width="100" height="60" y="-2" fill="'+k.c+'"/>'+
      '<g class="iris"><circle cx="50" cy="27" r="31" fill="url(#i'+n+')"/><path d="'+rays+'" stroke="'+k.c+'" stroke-opacity=".34" stroke-width=".9"/>'+
      '<path d="M50 2C'+(50+k.slit*1.5)+' 14 '+(50+k.slit*1.5)+' 40 50 52C'+(50-k.slit*1.5)+' 40 '+(50-k.slit*1.5)+' 14 50 2Z" fill="#050604"/></g>'+
      '<path d="M-2 -8H102V14C70 0 28 6 -2 32Z" fill="#000" opacity=".5" filter="url(#s'+n+')"/>'+
      '<ellipse cx="40" cy="16" rx="5.4" ry="4" fill="#fffbe6" opacity=".92"/><ellipse cx="60" cy="40" rx="3" ry="1.8" fill="#fffbe6" opacity=".25"/>'+
      '<rect class="lid" x="-4" y="-66" width="108" height="64" fill="#070d0a"/></g>'+
      '<path d="'+ALMOND+'" fill="none" stroke="#020403" stroke-width="3"/><path d="M3 27C18 3 58 -4 97 13" fill="none" stroke="#5a5238" stroke-opacity=".55" stroke-width="1" transform="translate(0 -3)"/>';
    var s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 -6 250 66');s.setAttribute('aria-hidden','true');
    s.innerHTML='<defs><clipPath id="c'+n+'"><path d="'+ALMOND+'"/></clipPath><radialGradient id="i'+n+'" gradientUnits="userSpaceOnUse" cx="50" cy="27" r="31"><stop offset=".12" stop-color="'+k.a+'"/><stop offset=".55" stop-color="'+k.a+'"/><stop offset=".85" stop-color="'+k.b+'"/><stop offset="1" stop-color="'+k.c+'"/></radialGradient><filter id="s'+n+'"><feGaussianBlur stdDeviation="3.4"/></filter></defs>'+
      '<g transform="translate(100 0) scale(-1 1)">'+eye+'</g><g transform="translate(150 0)">'+eye+'</g>';
    el.insertBefore(s,el.firstChild);
    all.push({s:s,iris:s.querySelectorAll('.iris'),lids:s.querySelectorAll('.lid')});
  });
  if(calm)return;
  addEventListener('pointermove',function(e){
    all.forEach(function(o){var b=o.s.getBoundingClientRect();if(b.bottom<-200||b.top>innerHeight+200)return;
      var x=(e.clientX-b.left-b.width/2)/innerWidth*2,y=(e.clientY-b.top-b.height/2)/innerHeight*2;
      x=Math.max(-1,Math.min(1,x))*13;y=Math.max(-1,Math.min(1,y))*5;
      o.iris[0].style.transform='translate('+-x+'px,'+y+'px)';o.iris[1].style.transform='translate('+x+'px,'+y+'px)'});
  },{passive:true});
  all.forEach(function(o,n){(function blink(){setTimeout(function(){
    o.lids.forEach(function(l){l.style.transform='translateY(62px)'});
    setTimeout(function(){o.lids.forEach(function(l){l.style.transform=''})},130);blink();
  },2600+n*900+Math.random()*4200)})()});
})();
