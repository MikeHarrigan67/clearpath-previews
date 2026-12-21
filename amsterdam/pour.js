/* Latte art: mathematical marbling. Milk is a set of closed contours; every bit of milk that lands
   pushes all the other points outward, and the moving stream drags the surface with it.
   Units: the liquid surface is a disc of radius 1, y points down. */
(function(){
var cup=document.getElementById('cup'),view=document.getElementById('brew'),jug=document.getElementById('jug'),say=document.getElementById('say');
if(!cup)return;
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var HINT=say.textContent,CAP=.92,MAXP=6500;
var milk,tone,bub,used,full,live=false;
var layer=0,crema=false; // the stream folds crema in between leaves of milk, which is what makes the lines in a rosetta
function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647}}

function fresh(){
  var r=rnd(77),i,k;milk=[];tone=[];bub=[];used=0;full=false;layer=0;crema=false;
  for(i=0;i<15;i++){ // faint streaks already in the crema
    var a=r()*6.28,R=.15+.72*Math.sqrt(r()),L=.25+r()*.55,w=.012+r()*.035,c=[],n=46,sh=r()<.55?1:0;
    for(k=0;k<n;k++){var t=k/n*2,up=t<1,u=up?t:2-t,ww=w*Math.sin(Math.PI*u)*(up?1:-1),b=a+(u-.5)*L/R*1.1,q=R+ww+.03*Math.sin(u*5+i);c.push(q*Math.cos(b),q*Math.sin(b))}
    c.dark=sh;tone.push(c)}
  for(i=0;i<110;i++){var e=r()*6.28,d=r()<.7?.8+.17*r():Math.sqrt(r())*.9;bub.push(Math.cos(e)*d,Math.sin(e)*d,.003+.010*Math.pow(r(),3))}
}
function inside(c,x,y){var h=false,n=c.length,j=n-2;for(var i=0;i<n;j=i,i+=2){var yi=c[i+1],yj=c[j+1];if((yi>y)!==(yj>y)&&x<(c[j]-c[i])*(y-yi)/(yj-yi)+c[i])h=!h}return h}

var S2=.009,LEAF=.036,GAP=.016,PULL=1.5;
function warp(c,st,cx,cy,r2,mx,my){
  for(var i=0,n=c.length;i<n;i+=st){
    var x=c[i],y=c[i+1],dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy,p2=x*x+y*y,ux=0,uy=0;
    if(r2>0){var s=Math.sqrt(1+r2/(d2+1e-7))-1;ux=dx*s;uy=dy*s}
    if(d2<S2*10&&(mx||my)){var g=Math.exp(-d2/(2*S2)),k=(mx*dy-my*dx)*g/S2;ux+=mx*g-k*dy;uy+=my*g+k*dx}
    var w=p2>=1?0:1-p2*p2*p2;x+=ux*w;y+=uy*w;p2=x*x+y*y;
    if(p2>.996){p2=.998/Math.sqrt(p2);x*=p2;y*=p2}
    c[i]=x;c[i+1]=y}
}
function step(cx,cy,r2,mx,my){
  var d=Math.sqrt(cx*cx+cy*cy);if(d>.93){cx*=.93/d;cy*=.93/d}
  if(full)r2=0;
  var add=null;
  if(r2>0){
    var top=milk[milk.length-1];
    if(!top||top.crema!==crema||!inside(top,cx,cy)){add=[];var r=Math.sqrt(r2);for(i=0;i<26;i++)add.push(cx+r*Math.cos(i/26*6.2832),cy+r*Math.sin(i/26*6.2832));add.crema=crema}
    used+=r2;if(used>=CAP&&!full){full=true;if(live)tell('The cup is full. Press Fresh cup to pour another.')}
  }
  for(var i=0;i<milk.length;i++)warp(milk[i],2,cx,cy,r2,mx,my);
  for(i=0;i<tone.length;i++)warp(tone[i],2,cx,cy,r2,mx,my);
  warp(bub,3,cx,cy,r2,mx,my);
  if(add)milk.push(add);
}
function tidy(){ // adaptive resampling, with a ceiling on the number of points
  var t=0,i;for(i=0;i<milk.length;i++)t+=milk[i].length/2;
  var f=Math.max(1,t/MAXP*1.5),mx=.020*f,mn=.0045*f;
  function one(c){
    var n=c.length/2,o=[],i,a=0,b;
    if(n<8)return c;
    for(i=0;i<n;i++){
      var x=c[2*i],y=c[2*i+1],j=(i+1)%n,x2=c[2*j],y2=c[2*j+1],dx=x2-x,dy=y2-y,l=Math.sqrt(dx*dx+dy*dy);
      if(l<mn&&i%2&&n>24)continue;
      o.push(x,y);
      if(l>mx){var h=(i-1+n)%n,k=(i+2)%n,ax=x-c[2*h],ay=y-c[2*h+1],bx=c[2*k]-x2,by=c[2*k+1]-y2,la=Math.sqrt(ax*ax+ay*ay),lb=Math.sqrt(bx*bx+by*by);
        var px=(x+x2)/2,py=(y+y2)/2;
        if(la<4*l&&lb<4*l&&la>l*.25&&lb>l*.25){px+=(ax-bx)/16;py+=(ay-by)/16}
        o.push(px,py)}
    }o.dark=c.dark;o.crema=c.crema;return o}
  for(i=0;i<milk.length;i++)milk[i]=one(milk[i]);
  for(i=0;i<tone.length;i++)if(tone[i].length<420)tone[i]=one(tone[i]);
}

/* one moment of pouring: the stream goes from (x0,y0) to (x1,y1) in dt seconds */
function stream(x0,y0,x1,y1,dt,flow,solid){
  var dx=x1-x0,dy=y1-y0,l=Math.sqrt(dx*dx+dy*dy),v=l/dt,n=Math.max(1,Math.min(22,Math.ceil(l/.016)));
  var q=.135*flow*dt/(1+v*v*.16),k=Math.min(.95,.30+v*.32),sg=.085+.115*Math.max(0,Math.min(1,(v-1.1)/.8));if(!flow)sg=.085;if(solid<1)sg=solid;
  S2=sg*sg; // a fast pull drags a wider patch of surface than a slow wiggle
  if(flow&&v<PULL&&!solid){layer+=q;if(!crema&&layer>LEAF){crema=true;layer=0}else if(crema&&layer>GAP){crema=false;layer=0}}else crema=false;
  for(var i=1;i<=n;i++)step(x0+dx*i/n,y0+dy*i/n,q/n,dx/n*k,dy/n*k);
}

/* scripted pours, the same physics a visitor uses: [seconds, x, y, flow, 1 = no crema lines, below 1 = also the width of the pull] */
function rosetta(){
  var a=[],i,n=330;
  for(i=0;i<=n;i++){var t=i/n;a.push([1/60,(.20-.13*t)*Math.sin(t*Math.PI*2*9),.34-.80*t,1.05-.35*t])}
  return pull(a,-.50)}
function heart(){
  var a=[],i;
  for(i=0;i<170;i++)a.push([1/60,.05*Math.sin(i*.42),.06-.10*i/170,1.15,i<95]);
  for(i=1;i<=12;i++)a.push([1/60,0,-.04-.76*i/12,0]);
  for(i=1;i<=75;i++)a.push([1/60,0,-.80+1.52*i/75,i<32?0:.05,.2*(1-.6*i/75)]);
  return a}
function pull(a,y){ // lift, go to the far edge, draw one thin line back through
  var i;for(i=1;i<=12;i++)a.push([1/60,0,y+(-.80-y)*i/12,0]);
  for(i=1;i<=46;i++)a.push([1/60,0,-.80+1.56*i/46,.22]);
  return a}

/* ---------- picture ---------- */
var N=innerWidth<700?720:960,mask=document.createElement('canvas');mask.width=mask.height=N;
var m2=mask.getContext('2d');view.width=view.height=N;
var gl=view.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});
function path(c){var h=N/2,k=h*.94;m2.moveTo(h+c[0]*k,h+c[1]*k);for(var i=2;i<c.length;i+=2)m2.lineTo(h+c[i]*k,h+c[i+1]*k);m2.closePath()}
function paint(){
  var i,h=N/2,k=h*.94;
  // milk and folded-in crema, in the order they landed, then streaks and bubbles added in their own channels
  m2.globalCompositeOperation='source-over';m2.fillStyle='#000';m2.fillRect(0,0,N,N);
  for(i=0;i<milk.length;i++){m2.fillStyle=milk[i].crema?'#000':'#f00';m2.beginPath();path(milk[i]);m2.fill()}
  m2.globalCompositeOperation='lighter';m2.fillStyle='rgb(0,128,0)';m2.fillRect(0,0,N,N);
  for(i=0;i<tone.length;i++){m2.fillStyle=tone[i].dark?'rgba(0,0,0,0)':'rgba(0,97,0,.7)';m2.beginPath();path(tone[i]);m2.fill()}
  m2.globalCompositeOperation='multiply';
  for(i=0;i<tone.length;i++)if(tone[i].dark){m2.fillStyle='rgb(255,110,255)';m2.beginPath();path(tone[i]);m2.fill()}
  m2.globalCompositeOperation='lighter';
  m2.fillStyle='rgb(0,0,255)';m2.beginPath();for(i=0;i<bub.length;i+=3){var x=h+bub[i]*k,y=h+bub[i+1]*k,r=bub[i+2]*k;m2.moveTo(x+r,y);m2.arc(x,y,r,0,6.3)}m2.fill();
}
var U={};
if(gl){
  var FS='precision highp float;uniform sampler2D T;uniform vec2 S;uniform float P,F,A;varying vec2 v;'+
  'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}'+
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
  'float fb(vec2 p){return .5*n(p)+.25*n(p*2.1+3.)+.125*n(p*4.3+7.)+.0625*n(p*8.7);}'+
  'vec3 tx(vec2 p){return texture2D(T,p*.47+.5).rgb;}'+
  'vec3 ring(vec2 p,float r){vec3 s=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.7854+.3;s+=tx(p+r*vec2(cos(a),sin(a)));}return s*.125;}'+
  'void main(){vec2 p=v*1.064;float R=mix(.985,1.028,F);p/=R;float r=length(p);float aa=1.6*1.064/A;'+
  'if(r>1.+aa){gl_FragColor=vec4(0);return;}'+
  'vec2 ps=p+.0035*(vec2(n(p*34.),n(p*34.+9.))-.5);'+ // foam frays the edge a little
  'vec3 c0=tx(ps),c1=ring(ps,.0055),c2=ring(ps,.018),c3=ring(ps,.05);'+
  'float m=smoothstep(.22,.80,c0.r*.4+c1.r*.6),near=c3.r*.6+c2.r*.4,t=c0.g*.25+c1.g*.35+c2.g*.4;'+
  'float f1=fb(p*5.),f2=fb(p*42.),gr=h(floor((p+2.)*A*.5));'+
  'float tn=(t-.5)*1.15+(f1-.47)*.55+(f2-.47)*.42-.34*smoothstep(.72,1.,r);'+
  'vec3 cr=mix(vec3(.70,.405,.165),vec3(.42,.195,.065),clamp(-tn*1.5,0.,1.));cr=mix(cr,vec3(.86,.60,.31),clamp(tn*1.5,0.,1.));'+
  'cr=mix(cr,vec3(.84,.59,.33),.42*near*(1.-m));cr*=.95+.09*gr;'+
  'vec3 mk=mix(vec3(.93,.80,.61),vec3(.985,.965,.92),smoothstep(.45,.98,near+.18));mk*=.985+.03*f2;'+
  'vec3 c=mix(cr,mk,m);'+
  'float e=.012;vec2 g=vec2(ring(ps+vec2(e,0),.012).r-ring(ps-vec2(e,0),.012).r,ring(ps+vec2(0,e),.012).r-ring(ps-vec2(0,e),.012).r);'+
  'vec2 w=vec2(fb(p*3.+1.),fb(p*3.+8.))-.47;float ds=length(p-S);float rp=P*sin(ds*62.-P*5.)*exp(-ds*7.)*.55;vec2 rd=(p-S)/max(ds,.02);'+
  'vec3 nn=normalize(vec3(-g*.30+w*.22+rd*rp+p*.55*pow(r,16.),1.));'+
  'vec3 L=normalize(vec3(-.52,-.50,.69));float df=dot(nn,L);'+
  'float up=1.-smoothstep(.90,1.02,length(p+vec2(-.52,-.50)*.155));'+ // shadow of the rim
  'c*=.60+.58*df*mix(.35,1.,up);'+
  'vec3 H=normalize(L+vec3(0,0,1));float sp=pow(max(dot(nn,H),0.),60.);'+
  'vec2 q=p-vec2(-.50,-.52)+w*.10+nn.xy*.25;float a=.785;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;'+ // window reflected in the wet surface
  'float win=smoothstep(.29,.22,abs(q.x+q.y*q.y*.35))*smoothstep(.075,.035,abs(q.y+q.x*q.x*.9));win*=smoothstep(.012,.03,abs(q.x));'+
  'c+=vec3(1.,.96,.88)*(win*.20*up+sp*.05);'+
  'float b=c0.b*(1.-m*.75),bl=tx(ps+vec2(.0045,.0045)).b;c=mix(c,c*.48,b*.85);c+=.35*max(bl-b,0.)*(1.-m)*vec3(1.,.85,.6);'+
  'c*=1.-.42*smoothstep(.955,1.,r);c+=vec3(.9,.72,.5)*.30*smoothstep(.022,.0,abs(r-.972))*smoothstep(-.1,1.,dot(p,vec2(.6,.6)));'+
  'float al=1.-smoothstep(1.-aa,1.+aa,r);gl_FragColor=vec4(clamp(c,0.,1.)*al,al);}';
  var mk=function(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
  var setup=function(){
    var pr=gl.createProgram();gl.attachShader(pr,mk(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,-a.y);gl_Position=vec4(a,0,1);}'));gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var l=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(q){gl.texParameteri(gl.TEXTURE_2D,q[0],q[1])});
    ['S','P','F','A'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)})};
  setup();
  view.addEventListener('webglcontextlost',function(e){e.preventDefault()});
  view.addEventListener('webglcontextrestored',function(){setup();dirty=true;wake()});
}
function draw(){
  paint();
  if(gl){gl.viewport(0,0,N,N);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,mask);
    gl.uniform2f(U.S,lx,ly);gl.uniform1f(U.P,rip);gl.uniform1f(U.F,Math.min(1,used/CAP));gl.uniform1f(U.A,N);gl.drawArrays(gl.TRIANGLES,0,3)}
  else{var g=view.getContext('2d'),h=N/2;g.fillStyle='#b8783a';g.beginPath();g.arc(h,h,h*.96,0,7);g.fill();milk.forEach(function(c){g.fillStyle=c.crema?'#b8783a':'#f7efe0';g.beginPath();var s=m2;m2=g;path(c);m2=s;g.fill()})}
}
function copy(sel){document.querySelectorAll(sel).forEach(function(c){var g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(view,0,0,c.width,c.height)})}

/* ---------- moving parts ---------- */
var lx=0,ly=0,vx=0,vy=0,tx=0,ty=0,rip=0,down=false,run=null,ri=0,rspeed=1,acc=0,last=0,raf=0,seen=true,dirty=true,lift=0,settle=0;
function tell(t){if(say.textContent!==t)say.textContent=t}
function wake(){if(!raf&&seen){last=0;raf=requestAnimationFrame(tick)}}
function place(){
  if(lift){var R=cup.clientWidth/2.128;
    var c=cup.offsetLeft+cup.clientWidth/2+lx*R,d=cup.offsetTop+cup.clientHeight/2+ly*R;
    jug.style.transform='translate3d('+(c-jug.offsetLeft)+'px,'+(d-jug.offsetTop)+'px,0)'}
  else jug.style.transform='';
}
function up(on){if(lift===on)return;lift=on;jug.classList.toggle('up',!!on);if(on)jug.classList.add('fast');place();
  if(on)setTimeout(function(){},0)}
function tick(now){
  raf=0;var dt=last?Math.min(.034,(now-last)/1000):1/60;last=now;var ox=lx,oy=ly,busy=false;
  if(run){busy=true;acc+=dt*rspeed;
    while(ri<run.length&&acc>0){var s=run[ri++];acc-=s[0];stream(lx,ly,s[1],s[2],s[0],s[3],s[4]);lx=s[1];ly=s[2];if(ri%2)tidy()}
    jug.classList.toggle('dry',ri<run.length&&!run[ri][3]);rip+=(1-rip)*.1;
    if(ri>=run.length){run=null;up(0);settle=24;tell(HINT);if(full)tell('The cup is full. Press Fresh cup to pour another.')}
  }else if(down||Math.abs(vx)+Math.abs(vy)>.02&&settle>0){busy=true;
    // the stream chases the hand on a spring, so it has weight and carries on after you let go
    var k=420,cd=36,n=2,q=dt/n;for(var i=0;i<n;i++){if(down){vx+=((tx-lx)*k-vx*cd)*q;vy+=((ty-ly)*k-vy*cd)*q}else{vx*=Math.exp(-7*q);vy*=Math.exp(-7*q)}lx+=vx*q;ly+=vy*q}
    var d=Math.hypot(lx,ly);if(d>.93){lx*=.93/d;ly*=.93/d}
    stream(ox,oy,lx,ly,dt,down?1:0);tidy();rip+=((down&&!full?1:0)-rip)*.12;jug.classList.toggle('dry',full);
  }
  if(!busy&&settle>0){busy=true}
  if(!run&&!down){rip*=.86;if(settle>0){settle--;if(settle===0){rip=0;dirty=true}}}
  if(lift)place();
  if(busy||dirty){dirty=false;draw();if(!run&&!down&&settle===0)copy('.mine')}
  if(busy)wake();
}
function play(s,speed){run=s;ri=0;acc=0;rspeed=speed||1;lx=s[0][1];ly=s[0][2];vx=vy=0;down=false;up(1);dirty=true;wake()}
function done(s){for(var i=0;i<s.length;i++){stream(i?s[i-1][1]:s[0][1],i?s[i-1][2]:s[0][2],s[i][1],s[i][2],s[i][0],s[i][3],s[i][4]);if(i%2)tidy()}}

function pt(e){var b=cup.getBoundingClientRect(),R=b.width/2.128;return[(e.clientX-b.left-b.width/2)/R,(e.clientY-b.top-b.height/2)/R]}
function begin(x,y){live=true;run=null;tx=lx=x;ty=ly=y;vx=vy=0;down=true;settle=30;up(1);
  tell(full?'The cup is full. Press Fresh cup to pour another.':'Pouring. Wiggle up the cup, then pull straight down.');wake()}
function end(){if(!down)return;down=false;settle=30;up(0);if(!full)tell(HINT);wake()}
cup.addEventListener('pointerdown',function(e){if(e.button)return;e.preventDefault();cup.focus({preventScroll:true});try{cup.setPointerCapture(e.pointerId)}catch(_){ }var p=pt(e);begin(p[0],p[1])});
cup.addEventListener('pointermove',function(e){if(!down)return;var p=pt(e);tx=p[0];ty=p[1]});
['pointerup','pointercancel','lostpointercapture'].forEach(function(t){cup.addEventListener(t,end)});
cup.addEventListener('contextmenu',function(e){e.preventDefault()});
cup.addEventListener('blur',end);
// keyboard: arrows move the stream, space starts and stops it
cup.addEventListener('keydown',function(e){var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(d){e.preventDefault();if(!down){lx+=d[0]*.08;ly+=d[1]*.08}else{tx=Math.max(-.9,Math.min(.9,tx+d[0]*.12));ty=Math.max(-.9,Math.min(.9,ty+d[1]*.12))}}
  else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(e.repeat)return;if(down)end();else{if(Math.hypot(lx,ly)>.9)lx=ly=0;begin(lx,ly)}}});

function pour(mk,name){live=true;fresh();if(calm){done(mk());up(0);settle=1;tell(name+' poured.');dirty=true;wake()}else{tell('Pouring a '+name.toLowerCase()+'.');play(mk())}}
document.getElementById('heart').addEventListener('click',function(){pour(heart,'Heart')});
document.getElementById('rosetta').addEventListener('click',function(){pour(rosetta,'Rosetta')});
document.getElementById('fresh').addEventListener('click',function(){live=true;run=null;down=false;up(0);fresh();vx=vy=0;settle=1;dirty=true;tell('Fresh cup. '+HINT);wake()});

new IntersectionObserver(function(es){seen=es[0].isIntersecting;document.getElementById('top').classList.toggle('away',!seen);if(seen)wake()}).observe(cup);

/* first look: most of the rosetta is already in the cup, then the last leaves are poured in front of you */
fresh();draw();copy('.plain');
var s=rosetta();
if(calm){done(s);settle=1}else{var cut=Math.floor(s.length*.55);done(s.slice(0,cut));draw();copy('.mine');play(s.slice(cut),1);}
dirty=true;wake();
window.__pour={test:function(a){run=null;lift=0;up(0);jug.style.display='none';fresh();done(a);settle=0;rip=0;draw()},stats:function(){var t=0;milk.forEach(function(c){t+=c.length/2});return{points:t,contours:milk.length,used:used,full:full,busy:!!(run||down)}}};
})();
