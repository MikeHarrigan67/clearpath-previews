// Four rugs drawn knot by knot, modelled on rugs in the shop's own photos. Units: rug is 2700 long, 1000 wide, 60 of fringe each end.
(function(){
var L=2700,W=1000,FR=60,TW=2048,K=TW/(L+2*FR),TH=Math.round(W*K),PI=Math.PI;
function rng(s){return function(){s=(s*16807)%2147483647;return s/2147483647}}
function leaf(c,x,y,a,l,w,col,rib){c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(l*.25,-w,l*.7,-w*.8,l,0);c.bezierCurveTo(l*.7,w*.8,l*.25,w,0,0);c.fill();
  if(rib){c.strokeStyle=rib;c.lineWidth=Math.max(2,w*.16);c.beginPath();c.moveTo(l*.1,0);c.lineTo(l*.85,0);c.stroke()}c.restore()}
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function ros(c,x,y,r,n,cs,rot){ // layered rosette, outside in
  cs.forEach(function(col,k){var R=r*(1-k*.27),m=n;if(k===cs.length-1){dot(c,x,y,r*.2,col);return}
    for(var i=0;i<m;i++){var a=(rot||0)+(i+(k%2?.5:0))*2*PI/m;leaf(c,x,y,a,R,R*Math.min(.42,2.3/m),col)}
  })}
function pal(c,x,y,a,r,cs){ // palmette: a fan of petals over a heart
  c.save();c.translate(x,y);c.rotate(a);
  for(var i=-4;i<=4;i++){var t=i*.33;leaf(c,0,0,t,r*(1.05-.045*i*i*.6),r*.17,cs[0])}
  for(i=-3;i<=3;i++)leaf(c,0,0,i*.34,r*(.78-.03*i*i),r*.13,cs[1]);
  for(i=-1;i<=1;i++)leaf(c,0,0,i*.42,r*.52,r*.13,cs[2]);
  dot(c,r*.12,0,r*.13,cs[3]);leaf(c,0,0,PI*.72,r*.5,r*.12,cs[4]);leaf(c,0,0,-PI*.72,r*.5,r*.12,cs[4]);c.restore()}
function scroll(c,x,y,r,rot,dir,line,lw,lf,fl){ // spiral tendril with leaves, flower at the eye
  c.strokeStyle=line;c.lineWidth=lw;c.lineCap='round';c.beginPath();var N=60,p=[];
  for(var i=0;i<=N;i++){var t=i/N,a=rot+dir*t*PI*2.7,q=r*(1-t*.8);p.push([x+Math.cos(a)*q,y+Math.sin(a)*q,a]);c.lineTo(p[i][0],p[i][1])}c.stroke();
  for(i=3;i<46;i+=5){var u=p[i],s=(i%2?1:-1);leaf(c,u[0],u[1],u[2]+dir*PI/2+s*.75,r*.3*(1-i/90),r*.075,lf[i%lf.length])}
  if(fl)fl(x,y,r*.34)}
function lobed(c,rx,ry,n,d){c.beginPath();for(var i=0;i<=360;i++){var a=i*PI/180,q=1+d*Math.abs(Math.cos(a*n/2))-d;c.lineTo(Math.cos(a)*rx*q,Math.sin(a)*ry*q)}c.closePath()}
function fr(c,i,col){c.fillStyle=col;c.fillRect(i,i,L-2*i,W-2*i)}
function sides(c,i,step,fn,corner){ // walk a motif round the border at inset i (centre line)
  [[i,i,0,L-2*i],[L-i,i,PI/2,W-2*i],[L-i,W-i,PI,L-2*i],[i,W-i,-PI/2,W-2*i]].forEach(function(s){
    var n=Math.max(2,Math.round(s[3]/step/2)*2),st=s[3]/n;c.save();c.translate(s[0],s[1]);c.rotate(s[2]);
    for(var k=corner?1:0;k<n;k++){c.save();c.translate(k*st,0);fn(k,st);c.restore()}if(corner)corner(st);c.restore()})}
function mir(c,fn){[[1,1],[-1,1],[1,-1],[-1,-1]].forEach(function(m){c.save();c.translate(L/2,W/2);c.scale(m[0],m[1]);fn();c.restore()})}
function vine(c,i,amp,step,col,lw,fn){[[i,i,0,L-2*i],[L-i,i,PI/2,W-2*i],[L-i,W-i,PI,L-2*i],[i,W-i,-PI/2,W-2*i]].forEach(function(s){
    var n=Math.round(s[3]/step/2)*2,st=s[3]/n;c.save();c.translate(s[0],s[1]);c.rotate(s[2]);c.strokeStyle=col;c.lineWidth=lw;c.beginPath();
    for(var x=0;x<=s[3];x+=6)c.lineTo(x,Math.sin(x/st*PI)*amp);c.stroke();for(var k=0;k<n;k++)fn((k+.5)*st,(k%2?-1:1)*amp,k,st);c.restore()})}
function corners(c,i,h,bg,fn){[[i,i],[L-i,i],[i,W-i],[L-i,W-i]].forEach(function(p){c.fillStyle=bg;c.fillRect(p[0]-h,p[1]-h,2*h,2*h);fn(p[0],p[1])})}
function words(c,a,b,col,edge,w){c.save();c.translate(L/2,W/2);c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
  [[a,-14],[b,0]].forEach(function(t,i){var s=200;c.font=s+'px "Bowlby One"';s=Math.min(190,s*w/c.measureText(t[0]).width);c.font=s+'px "Bowlby One"';
    var y=i?s*.74+22:-22;c.strokeStyle=edge;c.lineWidth=20;c.strokeText(t[0],0,y);c.fillStyle=col;c.fillText(t[0],0,y)});c.restore()}

function red(c){var cr='#96202b',dk='#5e1019',nv='#1c2744',iv='#ead9b4',tan='#c39a5f',gn='#5c6b45',pk='#c8736a',R=rng(7);
  fr(c,0,dk);fr(c,20,cr);fr(c,40,iv);
  sides(c,53,26,function(k){leaf(c,0,9,-.9,24,6,k%2?cr:nv)});
  fr(c,66,nv);vine(c,122,24,84,tan,5,function(x,y,k){(k%2?ros(c,x,-y*.55,42,10,[iv,cr,tan,nv]):pal(c,x,y*1.5,y>0?-PI/2:PI/2,58,[cr,iv,pk,nv,gn]));leaf(c,x+34,y*.4,.7,34,8,gn);leaf(c,x-34,-y*.6,2.5,30,7,pk)});
  corners(c,122,55,nv,function(x,y){for(var i=0;i<4;i++)leaf(c,x,y,PI/4+i*PI/2,68,13,gn);ros(c,x,y,50,12,[iv,cr,tan,nv])});
  fr(c,178,tan);sides(c,190,24,function(k){dot(c,0,0,6,k%2?cr:nv)});fr(c,202,cr);fr(c,210,iv);
  c.save();c.beginPath();c.rect(210,210,L-420,W-420);c.clip();
  mir(c,function(){ // dense flowered cream field
    for(var i=0;i<12;i++)for(var j=0;j<4;j++){var x=40+i*100+(j%2)*50,y=30+j*82;scroll(c,x,y,46,i*1.3+j,(i+j)%2?1:-1,i%2?gn:tan,4,[gn,cr,nv],null)}
    for(i=0;i<130;i++){var x=R()*1150,y=R()*300,r=9+R()*13;ros(c,x,y,r,6,[[cr,nv,pk,tan][i%4],iv,cr],R()*3)}
    // navy corner spandrels
    c.save();c.translate(1140,290);lobed(c,330,215,16,.12);c.fillStyle=tan;c.fill();lobed(c,316,202,16,.12);c.fillStyle=nv;c.fill();
    scroll(c,-110,-70,74,2,1,tan,6,[iv,pk,gn],function(x,y,r){ros(c,x,y,r*1.3,10,[cr,iv,tan,nv])});scroll(c,-225,-35,44,1,-1,tan,5,[iv,pk],null);scroll(c,-40,-150,42,0,-1,tan,5,[iv,gn],null);c.restore()});
  c.restore();
  [-750,750].forEach(function(mx){c.save();c.translate(L/2+mx,W/2);
    [-1,1].forEach(function(s){c.save();c.scale(1,s);pal(c,0,250,PI/2,56,[nv,iv,cr,tan,gn]);c.restore();c.save();c.scale(s,1);pal(c,262,0,0,60,[nv,iv,cr,tan,gn]);c.restore()});
    [[280,262,dk],[268,250,tan],[258,240,cr]].forEach(function(q){lobed(c,q[0],q[1],16,.13);c.fillStyle=q[2];c.fill()});
    for(var i=0;i<16;i++){var a=(i+.5)*PI/8;scroll(c,Math.cos(a)*196,Math.sin(a)*184,25,a,i%2?1:-1,tan,4,[iv,pk],function(x,y,r){dot(c,x,y,r,iv)})}
    [[160,150,tan],[151,141,nv]].forEach(function(q){lobed(c,q[0],q[1],12,.16);c.fillStyle=q[2];c.fill()});
    for(i=0;i<12;i++){a=i*PI/6;leaf(c,Math.cos(a)*78,Math.sin(a)*74,a,58,15,i%2?pk:iv,cr)}
    ros(c,0,0,96,16,[tan,cr,iv,nv]);c.restore()});
  c.save();c.translate(L/2,W/2);[[448,262,dk],[437,251,tan],[427,241,cr]].forEach(function(q){lobed(c,q[0],q[1],20,.07);c.fillStyle=q[2];c.fill()});
  [-1,1].forEach(function(s){c.save();c.scale(1,s);for(var i=-3;i<=3;i++)ros(c,i*92,196-Math.abs(i)*9,17,8,[iv,pk,nv]);c.restore()});c.restore();
  return ['FURNITURE','& LAMPS','#f4e6c6','#4a0c14',700]}

function gold(c){var br='#38231a',g='#b39a4d',lg='#d6c283',dg='#7c662d',iv='#e2d3a0',R=rng(3);
  fr(c,0,br);fr(c,34,g);sides(c,46,30,function(){dot(c,0,0,7,br)});fr(c,58,lg);
  vine(c,122,34,118,dg,8,function(x,y,k){pal(c,x,y*1.2,y>0?-PI/2:PI/2,72,[br,g,lg,br,dg]);scroll(c,x+52,-y*.55,27,k,k%2?1:-1,dg,5,[br,dg],function(a,b,r){dot(c,a,b,r,br)});ros(c,x-52,-y*.5,20,8,[dg,lg,br])});
  corners(c,122,63,lg,function(x,y){for(var i=0;i<4;i++)leaf(c,x,y,PI/4+i*PI/2,78,16,dg,lg);ros(c,x,y,56,12,[br,g,lg,br])});
  fr(c,186,br);fr(c,194,g);sides(c,205,28,function(k){leaf(c,-9,0,0,20,6,br)});fr(c,216,br);
  c.save();c.beginPath();c.rect(222,222,L-444,W-444);c.clip();
  mir(c,function(){
    scroll(c,1010,170,92,3.4,1,g,8,[lg,g,dg],function(x,y,r){ros(c,x,y,r*1.5,12,[lg,dg,g,br])});
    scroll(c,900,70,58,.6,-1,g,7,[lg,dg],function(x,y,r){ros(c,x,y,r*1.4,8,[g,br,lg])});
    scroll(c,560,195,76,5.6,-1,g,8,[lg,g,dg],function(x,y,r){ros(c,x,y,r*1.5,12,[lg,dg,g,br])});
    scroll(c,410,225,46,1.2,1,g,6,[g,lg],function(x,y,r){ros(c,x,y,r*1.4,8,[g,br,lg])});
    scroll(c,250,240,44,4,-1,g,6,[g,lg],null);scroll(c,90,245,44,2,1,g,6,[g,lg],function(x,y,r){ros(c,x,y,r*1.4,8,[g,br,lg])});
    scroll(c,1090,45,40,2.5,1,g,6,[lg,dg],null);
    for(var i=0;i<34;i++){var x=440+R()*690,y=R()*275;leaf(c,x,y,R()*6,26,7,dg)}});
  c.restore();
  [-1,1].forEach(function(s){c.save();c.translate(L/2+s*750,W/2);c.scale(s,1);
    [-1,1].forEach(function(q){c.save();c.scale(1,q);c.strokeStyle=g;c.lineWidth=9;c.beginPath();c.moveTo(-20,20);c.bezierCurveTo(-190,40,-190,190,-60,210);c.bezierCurveTo(40,225,110,180,60,130);c.stroke();
      leaf(c,-150,110,1.9,90,20,lg,dg);leaf(c,-70,208,.2,95,20,lg,dg);leaf(c,60,140,-1.2,70,16,g,br);pal(c,-40,232,PI/2,58,[g,br,lg,dg,g]);c.restore()});
    dot(c,0,0,138,br);pal(c,-52,0,0,205,[dg,br,g,br,lg]);pal(c,-46,0,0,160,[lg,dg,br,lg,g]);ros(c,-30,0,60,14,[lg,br,g,br]);c.restore()});
  c.save();c.translate(L/2,W/2);lobed(c,432,214,20,.05);c.fillStyle=g;c.fill();lobed(c,422,205,20,.05);c.fillStyle=br;c.fill();c.restore();
  return ['RECORDS','& GAMES','#ecdba0','#1f120c',680]}

function key(c,i,h,col){ // Greek key
  var u=h/6;sides(c,i,h*1.12,function(k,st){var q=st/7;c.strokeStyle=col;c.lineWidth=u*1.05;c.lineCap='butt';c.lineJoin='miter';c.beginPath();
    c.moveTo(-.5*q,h/2);c.lineTo(q*.5,h/2);c.lineTo(q*.5,-h/2);c.lineTo(q*5.5,-h/2);c.lineTo(q*5.5,h*.2);c.lineTo(q*2.6,h*.2);c.lineTo(q*2.6,-h*.13);c.lineTo(q*4,-h*.13);c.stroke();
    c.beginPath();c.moveTo(q*.5,h/2);c.lineTo(q*7.5,h/2);c.stroke()},function(){c.fillStyle=col;c.fillRect(-h/2,-h/2,h,h)})}
function rose(c){var gr='#2b302b',iv='#dfcda7',rs='#a75f59',tn='#a9764e',lt='#efe2c2';
  fr(c,0,gr);fr(c,46,iv);key(c,76,38,gr);fr(c,106,gr);fr(c,114,iv);
  sides(c,163,150,function(k){[-1,1].forEach(function(s){for(var j=0;j<6;j++)leaf(c,-48+j*17,0,s*.8,30-j*2.5,5,tn)});c.strokeStyle=tn;c.lineWidth=4;c.beginPath();c.moveTo(-60,0);c.lineTo(62,0);c.stroke();ros(c,75,0,15,8,[rs,iv,gr])});
  corners(c,163,47,iv,function(x,y){ros(c,x,y,40,8,[tn,iv,rs,gr],PI/8)});
  fr(c,212,gr);fr(c,219,iv);key(c,238,24,gr);fr(c,257,gr);fr(c,264,rs);
  function star(x,y,r){c.save();c.translate(x,y);c.fillStyle='#7d3f3b';c.beginPath();for(var p=0;p<2;p++){}c.fill();for(var i=0;i<8;i++)leaf(c,0,0,i*PI/4,i%2?r*.8:r,r*.17,lt);dot(c,0,0,r*.16,rs);c.restore()}
  mir(c,function(){for(var i=0;i<9;i++)for(var j=0;j<3;j++){var x=60+i*120,y=(j+(i%2?.5:0))*112;if(y<222&&x<1070&&!(x<440&&y<190)&&Math.hypot(x-750,y)>215)star(x,y,27)}});
  [-750,750].forEach(function(mx){c.save();c.translate(L/2+mx,W/2);
    c.save();c.rotate(PI/4);[[148,gr],[138,iv],[118,gr],[111,rs]].forEach(function(q){c.fillStyle=q[1];c.fillRect(-q[0],-q[0],q[0]*2,q[0]*2)});c.restore();
    for(var i=0;i<8;i++)leaf(c,0,0,i*PI/4,i%2?98:138,24,i%2?tn:lt,i%2?iv:tn);ros(c,0,0,44,12,[gr,lt,rs,gr]);c.restore()});
  c.save();c.translate(L/2,W/2);[[424,196,gr],[414,186,iv],[402,174,gr]].forEach(function(q){c.fillStyle=q[2];c.fillRect(-q[0],-q[1],q[0]*2,q[1]*2)});c.restore();
  return ['SPORTS','CARDS','#efe2c2','#171b17',640]}

function navy(c){var nv='#1d2740',iv='#e4dac0',gd='#b8a26a',rd='#8d3a34',gn='#5f7152',bl='#55749a';
  fr(c,0,nv);fr(c,26,gd);fr(c,34,iv);
  vine(c,114,30,96,gn,7,function(x,y,k,st){[-1,1].forEach(function(s){leaf(c,x,y,s*.8+(y>0?PI:0),54,13,k%2?gn:bl,iv);leaf(c,x+st*.5*s*.55,-y*.1,(y>0?-1:1)*1.2,34,9,gn)});ros(c,x,-y*.75,27,7,[k%2?rd:bl,iv,gd])});
  corners(c,114,78,iv,function(x,y){for(var i=0;i<4;i++)leaf(c,x,y,PI/4+i*PI/2,84,17,gn,iv);ros(c,x,y,48,8,[bl,iv,rd,gd])});
  fr(c,192,gd);fr(c,200,nv);sides(c,215,30,function(k){c.fillStyle=k%2?iv:gd;c.save();c.rotate(PI/4);c.fillRect(-6,-6,12,12);c.restore()});fr(c,230,gd);fr(c,237,nv);
  c.save();c.beginPath();c.rect(237,237,L-474,W-474);c.clip();
  c.strokeStyle=gd;c.lineWidth=6;var dx=105.6,dy=87.7;for(var i=-12;i<40;i++){[1,-1].forEach(function(s){c.beginPath();c.moveTo(237+i*dx,s>0?237:763);c.lineTo(237+i*dx+6*dx/2*2*.5*2,s>0?237+6*dy:763-6*dy);c.stroke()})}
  c.restore();
  c.save();c.beginPath();c.rect(243,243,L-486,W-486);c.clip();
  for(i=0;i<22;i++)for(var j=0;j<7;j++){var x=237+i*dx,y=237+j*dy;ros(c,x+dx/2,y,17,4,[iv,rd]);ros(c,x,y+dy/2,17,4,[bl,iv]);}
  c.restore();
  [-750,750].forEach(function(mx){c.save();c.translate(L/2+mx,W/2);
    [[250,232,gd],[241,223,iv],[196,180,gd],[189,173,nv]].forEach(function(q){lobed(c,q[0],q[1],8,.17);c.fillStyle=q[2];c.fill()});
    for(var i=0;i<16;i++){var a=(i+.5)*PI/8;leaf(c,Math.cos(a)*178,Math.sin(a)*165,a+1.1,42,9,i%2?gn:rd)}
    for(i=0;i<8;i++){a=i*PI/4;pal(c,Math.cos(a)*76,Math.sin(a)*72,a,66,[i%2?bl:rd,iv,gd,nv,gn])}ros(c,0,0,70,12,[iv,rd,gd,nv]);c.restore()});
  c.save();c.translate(L/2,W/2);[[432,216,gd],[423,207,iv],[408,192,gd],[402,186,nv]].forEach(function(q){lobed(c,q[0],q[1],4,.0);c.beginPath();var a=q[0],b=q[1];c.moveTo(-a+70,-b);c.lineTo(a-70,-b);c.lineTo(a,-b+70);c.lineTo(a,b-70);c.lineTo(a-70,b);c.lineTo(-a+70,b);c.lineTo(-a,b-70);c.lineTo(-a,-b+70);c.closePath();c.fillStyle=q[2];c.fill()});c.restore();
  return ['SOAPS','& LOTIONS','#efe6cd','#0f1626',690]}

var DEF=[{name:'Red runner',says:'Furniture and lamps',draw:red,fr:'#e6d8b8'},{name:'Brown and gold',says:'Records and games',draw:gold,fr:'#cdb983'},{name:'Rose with stars',says:'Sports cards',draw:rose,fr:'#dccba6'},{name:'Navy lattice',says:'Soaps and lotions',draw:navy,fr:'#e4dac0'}];
function knots(cv,seed){var c=cv.getContext('2d'),d=c.getImageData(0,0,cv.width,cv.height),a=d.data,R=rng(seed),w=cv.width,ab=[],v=0;
  for(var x=0;x<w;x++){v=v*.96+(R()-.5)*.018;ab[x]=1+v}
  for(var y=0,i=0;y<cv.height;y++)for(x=0;x<w;x++,i+=4){if(!a[i+3])continue;var k=ab[x]*(.86+R()*.24)*(x%2?1:.95)*(y%2?1:.96);a[i]*=k;a[i+1]*=k;a[i+2]*=k}
  c.putImageData(d,0,0)}
window.RUG={DEF:DEF,L:L,W:W,FR:FR,K:K,make:function(n){var D=DEF[n];if(D.art)return D;
  var cv=document.createElement('canvas');cv.width=TW;cv.height=TH;var c=cv.getContext('2d',{willReadFrequently:true}),R=rng(11+n);
  c.scale(K,K);c.translate(FR,0);
  [0,1].forEach(function(e){for(var i=0;i<84;i++){var y=8+i*11.8,x0=e?L-2:2,s=e?1:-1,l=FR*(.72+R()*.24);c.strokeStyle='rgba(60,45,25,1)';c.lineWidth=9;c.beginPath();c.moveTo(x0,y);c.quadraticCurveTo(x0+s*l*.5,y+(R()-.5)*8,x0+s*l,y+(R()-.5)*10);c.stroke();c.strokeStyle=D.fr;c.lineWidth=5.5;c.stroke()}});
  var w=D.draw(c),bk=document.createElement('canvas');bk.width=1024;bk.height=TH/2|0;bk.getContext('2d').drawImage(cv,0,0,1024,bk.height);
  words(c,w[0],w[1],w[2],w[3],w[4]);knots(cv,31+n);knots(bk,77+n);D.art=cv;D.back=bk;return D}};
})();
