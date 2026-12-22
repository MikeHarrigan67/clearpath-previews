/* Bag and board: springs drive real 3D-tilted pieces over a drawn counter; the longbox is two canvases so a comic can slide between the rows. */
(function(){
var $=function(i){return document.getElementById(i)},RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function cl(v,a,b){return v<a?a:v>b?b:v}
var DP=Math.min(window.devicePixelRatio||1,2),FD='"Big Shoulders Display",Impact,sans-serif';

/* ---------- cardboard, used by the counter and every brown box ---------- */
function kraft(c,W,H,seed){var r=rng(seed),i;c.fillStyle='#bd8f5b';c.fillRect(0,0,W,H);
 for(i=0;i<W;i+=7){c.fillStyle='rgba(84,48,14,'+(.045+r()*.05)+')';c.fillRect(i,0,2.4,H);c.fillStyle='rgba(255,226,176,'+(.04+r()*.06)+')';c.fillRect(i+3,0,2,H)}
 for(i=0;i<W*H/150;i++){var l=3+r()*16,d=r()>.45;c.fillStyle=d?'rgba(84,46,12,'+r()*.2+')':'rgba(255,232,190,'+r()*.2+')';c.fillRect(r()*W,r()*H,l,r()>.8?1.5:.8)}}
var kc=document.createElement('canvas');kc.width=kc.height=490;kraft(kc.getContext('2d'),490,490,21);
document.documentElement.style.setProperty('--kraft','url('+kc.toDataURL('image/jpeg',.82)+')');

/* ---------- stencil: bridges and worn ink cut out of real text ---------- */
function stencil(el){var b=el.getBoundingClientRect();if(!b.width)return;var c=document.createElement('canvas'),s=1.5;c.width=b.width*s;c.height=(b.height+20)*s;var x=c.getContext('2d'),r=rng(9);x.scale(s,s);x.fillStyle='#000';x.fillRect(0,0,b.width,b.height+20);x.globalCompositeOperation='destination-out';
 var tw=document.createTreeWalker(el,4),n,g=document.createRange();
 while(n=tw.nextNode()){var f=parseFloat(getComputedStyle(n.parentNode).fontSize);for(var i=0;i<n.length;i++){if(!/[OCADPRQS0689BG]/i.test(n.data[i]))continue;g.setStart(n,i);g.setEnd(n,i+1);var q=g.getBoundingClientRect();if(q.width)x.fillRect(q.left-b.left+q.width/2-f*.014,q.top-b.top,f*.03,q.height)}}
 for(i=0;i<b.width*b.height/190;i++){x.fillStyle='rgba(0,0,0,'+(.25+r()*.6)+')';var z=.6+r()*r()*2.6;x.fillRect(r()*b.width,r()*b.height,z,z)}
 var u='url('+c.toDataURL()+')';el.style.webkitMaskImage=el.style.maskImage=u;el.style.webkitMaskSize=el.style.maskSize=b.width+'px '+(b.height+20)+'px';el.style.webkitMaskRepeat=el.style.maskRepeat='no-repeat'}
function fitName(){var n=document.querySelector('.name'),w=n.clientWidth-parseFloat(getComputedStyle(n).paddingLeft)*2,sp=[].slice.call(n.children);
 n.style.fontSize='';sp.forEach(function(e){e.style.fontSize=''});var rg=document.createRange();function m(a,b){rg.setStartBefore(a);rg.setEndAfter(b);return rg.getBoundingClientRect().width}
 function ink(e){rg.selectNodeContents(e);return rg.getBoundingClientRect().width}
 if(innerWidth<=700)sp.forEach(function(e){e.style.fontSize=parseFloat(getComputedStyle(e).fontSize)*w/ink(e)+'px'});
 else n.style.fontSize=parseFloat(getComputedStyle(n).fontSize)*w/m(sp[0],sp[1])+'px'}
function stencils(){fitName();document.querySelectorAll('[data-stencil]').forEach(function(e){e.style.webkitMaskImage=e.style.maskImage='none';stencil(e)})}

/* ---------- springs ---------- */
var all=[];function Sp(v,k,c){this.v=this.t=v;this.s=0;this.k=k||150;this.c=c||19;all.push(this)}
Sp.prototype.set=function(v){this.v=this.t=v;this.s=0;return this};
function tick(dt){for(var i=0;i<all.length;i++){var a=all[i];if(RM){a.v=a.t;a.s=0;continue}a.s+=((a.t-a.v)*a.k-a.s*a.c)*dt;a.v+=a.s*dt}}
function piece(el){return{el:el,sh:el.querySelector('.sh'),cv:el.querySelector('canvas'),x:new Sp(0,170,21),y:new Sp(0,170,21),z:new Sp(0,120,16),th:new Sp(0,130,18),lf:new Sp(0,190,20),rail:false,op:new Sp(1,60,16)}}
var B=piece($('board')),K=piece($('comic')),pack=$('pack'),
 P={x:new Sp(0,130,18),y:new Sp(0,130,18),z:new Sp(-1.4,120,15),ry:new Sp(0,46,11.5),rx:new Sp(0,110,18),s:new Sp(1,130,18),lf:new Sp(0,150,19),op:new Sp(1,60,16)},
 fa=new Sp(0,120,11),tp=new Sp(0,150,22),gap=new Sp(0,120,13),bul=new Sp(0,26,5.4),glx=new Sp(0,40,11),jolt=new Sp(0,260,11);
var hero=$('counter'),bg=$('bg'),cB=$('boxB'),cF=$('boxF'),grab=$('grab'),say=$('say'),btn=$('next'),flap=$('flap'),wet=$('wet'),fsh=$('fsh'),gls=[].slice.call(document.querySelectorAll('.gl'));
var W,H,mob,g={},step=0,issue=0,filed=[],busy=false,held=null,waits=[],boxes=[],slotT=.3,filing=false;

function fit(cv,w,h){cv.width=Math.round(w*DP);cv.height=Math.round(h*DP);var c=cv.getContext('2d');c.setTransform(DP,0,0,DP,0,0);return c}

function layout(){
 W=hero.clientWidth;H=hero.clientHeight;mob=W<=700;var hr=hero.getBoundingClientRect(),n=hero.querySelector('.name').getBoundingClientRect(),s=hero.querySelector('.slip').getBoundingClientRect();
 var top=n.bottom-hr.top+(mob?10:6),bot=s.top-hr.top-(mob?14:16),ah=bot-top,ch;
 if(mob){g.bx=W/2;g.bw=W*.46;g.bt=s.bottom-hr.top+20;g.bb=H+4;ch=Math.min(ah/1.42,(W-46)/2.07/.658)}
 else{g.bw=Math.min(W*.222,360);g.bx=W-g.bw/2-Math.max(34,W*.028);g.bt=top+30;g.bb=H-104;ch=Math.min(ah/1.2,(g.bx-g.bw/2-W*.034-34)/3.24/.658)}
 g.h=ch;g.w=ch*.658;g.sw=g.w*1.07;g.sh=ch*1.045;g.fl=ch*.115;
 if(mob){g.px=(W-g.sw-g.w-14)/2;g.py=top+g.fl+4;g.kx=g.px+g.sw+14+g.w/2;g.ky=g.py+g.h*.52;g.kz=2.6;g.bdx=W*.47;g.bdy=g.py+g.sh-g.w*.02;g.bdz=-85}
 else{var l=W*.034,rr=g.bx-g.bw/2-34,mid=(l+rr)/2;g.px=mid-g.sw/2;g.py=top+g.fl+(ah-g.sh-g.fl)/2;var cy=g.py+g.sh/2,off=Math.min((rr-l-g.w)/2-6,g.w*1.14);g.bdx=mid-off;g.bdy=cy+6;g.bdz=-4.2;g.kx=mid+off;g.ky=cy-4;g.kz=3.2}
 var d=[B,K];d.forEach(function(p){p.w=g.w;p.h=g.h;p.el.style.width=g.w+'px';p.el.style.height=g.h+'px'});B.w=g.w*1.012;B.h=g.h*1.004;B.el.style.width=B.w+'px';B.el.style.height=B.h+'px';
 pack.style.width=g.sw+'px';pack.style.height=g.sh+'px';flap.style.height=g.fl+'px';flap.style.top=-g.fl+'px';fsh.style.height=g.fl*1.8+'px';
 var tape=$('tape');tape.style.height=g.fl*.5+'px';tape.style.top=-g.fl*.27+'px';
 var dn=$('done');dn.style.fontSize=g.w*(mob?.4:.34)+'px';dn.style.left=(mob?W/2:g.px+g.sw/2)-dn.offsetWidth/2+'px';dn.style.top=g.py+g.sh/2-dn.offsetHeight/2+'px';
 drawBg();drawBoard();drawPlastic();drawComic();makeBoxes();place();drawBoxes();
}
function rest(p){return p===B?[g.bdx-g.px,g.bdy-g.py,g.bdz]:[g.kx-g.px,g.ky-g.py,g.kz]}
function seat(p){return[g.sw/2,g.sh-g.sh*.012-p.h/2]}
function place(){ /* snap everything to where the current step says it is */
 P.x.set(g.px);P.y.set(g.py);
 [[B,0],[K,1]].forEach(function(a){var p=a[0],q=step>a[1]?seat(p).concat(0):rest(p);p.x.set(q[0]);p.y.set(q[1]);p.z.set(q[2]);p.th.set(0);p.lf.set(0);p.rail=step>a[1];p.el.classList.toggle('over',!p.rail&&!mob)});
 setGrab()}

/* ---------- drawing ---------- */
function drawBg(){var c=fit(bg,W,H),r=rng(4),i;kraft(c,W,H,8);
 /* strip light falling across the board */
 var a=c.createLinearGradient(0,0,W*.9,H*.8);a.addColorStop(0,'rgba(60,32,8,.34)');a.addColorStop(.2,'rgba(255,244,214,.08)');a.addColorStop(.38,'rgba(255,248,226,.36)');a.addColorStop(.52,'rgba(255,248,226,.12)');a.addColorStop(.66,'rgba(255,248,226,.24)');a.addColorStop(1,'rgba(52,28,8,.42)');c.fillStyle=a;c.fillRect(0,0,W,H);
 /* score line under the name, where the flap folds */
 var y=hero.querySelector('.name').getBoundingClientRect().bottom-hero.getBoundingClientRect().top+(mob?-2:2);
 if(!mob){c.fillStyle='rgba(70,38,8,.35)';c.fillRect(0,y,W,3);c.fillStyle='rgba(255,236,200,.5)';c.fillRect(0,y+3,W,2);var q=c.createLinearGradient(0,y+5,0,y+46);q.addColorStop(0,'rgba(60,32,8,.2)');q.addColorStop(1,'rgba(60,32,8,0)');c.fillStyle=q;c.fillRect(0,y+5,W,42)}
 stamps(c);
 for(i=0;i<9;i++){c.strokeStyle='rgba(74,42,12,.16)';c.lineWidth=.8+r();c.beginPath();var x=r()*W,Y=y+r()*(H-y);c.moveTo(x,Y);c.quadraticCurveTo(x+60*r(),Y+40*r(),x+140*r(),Y+90*r()-30);c.stroke()}}
/* box stamps printed on the board, uncovered as the pieces are used */
function stamps(c){if(issue>=COVERS.length&&mob)return;var u=g.w/100;function rough(x,y,w,h){var r=rng(17);c.globalCompositeOperation='source-atop';for(var i=0;i<w*h/60;i++){c.fillStyle='rgba(196,150,98,'+r()*.8+')';c.fillRect(x+r()*w,y+r()*h,1+r()*2,1+r())}c.globalCompositeOperation='source-over'}
 c.save();c.translate(g.kx,g.ky);c.rotate(.05);c.globalAlpha=.62;c.strokeStyle=c.fillStyle='#3b2615';c.lineWidth=u*2.6;c.strokeRect(-u*40,-u*18,u*80,u*36);c.textAlign='center';c.textBaseline='middle';c.font='900 '+u*27+'px '+FD;c.fillText('FRAGILE',0,u*1.4,u*70);c.globalAlpha=1;rough(-u*42,-u*20,u*84,u*40);c.restore();
 if(!mob){c.save();c.translate(g.bdx,g.bdy);c.rotate(-.04);c.globalAlpha=.62;c.fillStyle='#3b2615';[-1,1].forEach(function(k){c.save();c.translate(k*u*20,-u*8);c.beginPath();[[0,-34],[15,-14],[6,-14],[6,22],[-6,22],[-6,-14],[-15,-14]].forEach(function(p){c.lineTo(p[0]*u,p[1]*u)});c.fill();c.restore()});c.fillRect(-u*38,u*20,u*76,u*3);c.textAlign='center';c.textBaseline='middle';c.font='900 '+u*17+'px '+FD;c.fillText('THIS END UP',0,u*36);c.globalAlpha=1;rough(-u*40,-u*45,u*80,u*92);c.restore()}}
function drawBoard(){[[B.cv,B.w,B.h]].forEach(function(a){var c=fit(a[0],a[1],a[2]),q=c.createLinearGradient(0,0,a[1],a[2]);q.addColorStop(0,'#fffefa');q.addColorStop(1,'#e4e2da');c.fillStyle=q;c.fillRect(0,0,a[1],a[2]);var r=rng(8);for(var i=0;i<700;i++){c.fillStyle='rgba(120,110,90,'+r()*.09+')';c.fillRect(r()*a[1],r()*a[2],4*r()+1,1)}c.strokeStyle='rgba(90,80,60,.35)';c.strokeRect(.5,.5,a[1]-1,a[2]-1);c.fillStyle='rgba(255,255,255,.9)';c.fillRect(1,1,a[1]-2,1.5)})}
function drawComic(){var c=fit(K.cv,K.w,K.h);c.imageSmoothingQuality='high';c.drawImage(paintCover(issue),0,0,K.w,K.h)}
function crinkle(c,w,h,seed,n){var r=rng(seed);for(var i=0;i<n;i++){var e=r()*4|0,x=e==0?r()*w*.12:e==1?w-r()*w*.12:r()*w,y=e==2?h-r()*h*.08:e==3?r()*h*.07:r()*h,l=10+r()*w*.2,a=e<2?1.2+r()*.7:r()*.6-.3;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.5*Math.cos(a)+4*r(),y+l*.5*Math.sin(a),x+l*Math.cos(a),y+l*Math.sin(a));c.lineWidth=.6+r()*1.5;c.strokeStyle=r()>.35?'rgba(255,255,255,'+(.25+r()*.5)+')':'rgba(40,30,20,'+r()*.2+')';c.stroke()}}
function film(c,w,h){c.fillStyle='rgba(255,255,255,.085)';c.fillRect(0,0,w,h);[[0,1],[w,-1]].forEach(function(s){var q=c.createLinearGradient(s[0],0,s[0]+s[1]*w*.045,0);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(.3,'rgba(255,255,255,.12)');q.addColorStop(.5,'rgba(60,45,30,.16)');q.addColorStop(.65,'rgba(255,255,255,.3)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(s[1]>0?0:w*.955,0,w*.045,h)});c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.4;c.strokeRect(.7,.7,w-1.4,h-1.4)}
function drawPlastic(){var w=g.sw,h=g.sh,c=fit($('sFront').firstElementChild,w,h);film(c,w,h);crinkle(c,w,h,14,46);c.fillStyle='rgba(255,255,255,.5)';c.fillRect(0,h-4,w,1.5);c.fillRect(0,h-9,w,1);
 c=fit($('sRear').firstElementChild,w,h);var q=c.createLinearGradient(0,0,w,h);q.addColorStop(0,'#fdfcf7');q.addColorStop(1,'#dbd9d0');c.fillStyle=q;c.fillRect(w*.03,h*.012,w*.94,h*.976);film(c,w,h);crinkle(c,w,h,52,40);
 c=fit(flap.firstElementChild,w,g.fl);film(c,w,g.fl);crinkle(c,w,g.fl,6,12)}

/* longboxes seen from above, as on the shop's own tables */
var FADE=['#e9e6dc','#f5f3ec','#dedbd1','#f8f7f2','#cfd3d4','#c9b9a4','#a9483f','#3f5f8c','#d8b455','#55756a','#f2efe6','#e4ddcd'];
function makeBoxes(){boxes=[];var n=mob?[-1,0,1]:[0,1];n.forEach(function(k){var r=rng(300+k*17),b={x:g.bx+k*(g.bw+9),main:k===0,rows:[]},N=Math.round((g.bb-g.bt)/(mob?5.2:6.4));
 for(var i=0;i<N;i++)b.rows.push({t:i/N,c:FADE[r()*FADE.length|0],j:(r()-.5)*5,a:(r()-.5)*.018,u:r()*r()*7,hi:r()});
 if(b.main){COVERS.forEach(function(v,i){b.rows.push({t:v.slot-.001,tab:v.tab,col:i%3})});filed.forEach(function(i){b.rows.push({t:COVERS[i].slot-.0015,cover:i})})}
 else{for(i=1;i<7;i++)b.rows.push({t:i/7+r()*.06,tab:'',col:i%3})}
 b.rows.sort(function(p,q){return p.t-q.t});boxes.push(b)});slotT=COVERS[issue]?COVERS[issue].slot-.0012:2}
function by(t){return g.bt+(g.bb-g.bt)*Math.pow(t,1.1)+10}
function bk(t){return .9+.1*t}
function row(c,b,o,dy){var y=by(o.t)+dy,h=b.main?1:1,hw=(g.bw/2-11)*bk(o.t),x=b.x-hw,w=hw*2;
 if(o.cover!=null){var cv=paintCover(o.cover),k=mob?19:58;c.fillStyle='rgba(20,14,8,.5)';c.fillRect(x+3,y-k-2,w-6,3);c.drawImage(cv,0,0,600,912*(k+34)/(w*1.52),x+4,y-k,w-8,k+34);c.fillStyle='rgba(255,255,255,.75)';c.fillRect(x+2,y-k-1,w-4,1.6);c.fillStyle='rgba(255,255,255,.14)';c.fillRect(x+w*.3,y-k,w*.12,k+30);return}
 if(o.tab!=null){var tw=mob?w*.6:w*.5,tx=x+4+(w-8-tw)*o.col/2,th=mob?14:22;c.fillStyle='rgba(20,14,8,.45)';c.fillRect(x,y-8,w,3);c.beginPath();c.moveTo(tx,y-5);c.lineTo(tx+5,y-th-1);c.lineTo(tx+tw-5,y-th-1);c.lineTo(tx+tw,y-5);c.lineTo(x+w,y-5);c.lineTo(x+w,y+44);c.lineTo(x,y+44);c.lineTo(x,y-5);c.closePath();c.fillStyle='#fdfcf8';c.fill();c.strokeStyle='rgba(60,50,40,.45)';c.lineWidth=.8;c.stroke();if(o.tab){c.fillStyle='#23222a';c.font='900 '+(mob?14:20)+'px '+FD;c.textAlign='center';c.textBaseline='middle';c.fillText(o.tab,tx+tw/2,y-th/2+(mob?.5:0),tw-14)}return}
 c.save();c.translate(b.x+o.j*.4,y);c.rotate(o.a);c.fillStyle='rgba(24,18,12,.55)';c.fillRect(-hw+2,-o.u-2,w-4,3);c.fillStyle=o.c;c.fillRect(-hw+3+o.j*.3,-o.u,w-6,46);c.fillStyle='rgba(255,255,255,.88)';c.fillRect(-hw+2,-o.u-.4,w-4,1.7);if(o.hi>.6){c.fillStyle='rgba(255,255,255,.65)';c.fillRect(-hw+w*(o.hi-.55),-o.u+1,w*.2,3.4)}c.restore()}
function shell(c,b,front){var w=g.bw,t=g.bt,x0=b.x-w/2,q,s=w*.05;
 if(!front){c.fillStyle='rgba(44,24,6,.34)';c.beginPath();c.moveTo(x0-16,t+30);c.lineTo(x0+s,t-6);c.lineTo(x0+w-s,t-6);c.lineTo(x0+w,H);c.lineTo(x0-24,H);c.fill();
  c.fillStyle='#2b2723';c.beginPath();c.moveTo(x0+s,t);c.lineTo(x0+w-s,t);c.lineTo(x0+w,H);c.lineTo(x0,H);c.fill();
  c.fillStyle='#f3f2ec';c.fillRect(x0+s-1,t-9,w-2*s+2,9);c.fillStyle='#b9b7ae';c.fillRect(x0+s+7,t,w-2*s-14,12);c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x0+s+7,t+12,w-2*s-14,5);return}
 [[1,x0],[-1,x0+w]].forEach(function(a){var d=a[0],x=a[1];c.beginPath();c.moveTo(x+d*s,t-9);c.lineTo(x+d*(s+8),t-1);c.lineTo(x+d*11,g.bb+18);c.lineTo(x,g.bb+18);c.closePath();q=c.createLinearGradient(x,0,x+d*(s+9),0);q.addColorStop(0,'#fdfcf8');q.addColorStop(.6,'#eceae3');q.addColorStop(1,'#a5a299');c.fillStyle=q;c.fill()});
 if(!mob){var y=g.bb+8;q=c.createLinearGradient(0,y,0,H);q.addColorStop(0,'#faf9f4');q.addColorStop(.3,'#eae8e1');q.addColorStop(1,'#cfcdc4');c.fillStyle='rgba(20,14,8,.45)';c.fillRect(x0+8,y-7,w-16,8);c.fillStyle=q;c.fillRect(x0,y,w,H-y);c.fillStyle='#fff';c.fillRect(x0,y,w,3);
  c.beginPath();c.roundRect(b.x-42,y+34,84,26,13);c.fillStyle='#1f1c1a';c.fill();c.fillStyle='rgba(255,255,255,.8)';c.fillRect(b.x-30,y+60,60,1.5);c.fillStyle='rgba(90,80,60,.12)';for(var i=0;i<w;i+=8)c.fillRect(x0+i,y+3,1,H-y)}}
var cb,cf,lastG=-9;
function drawBoxes(){cb=fit(cB,W,H);cf=fit(cF,W,H);paintBoxes();lastG=gap.v+jolt.v}
function paintBoxes(){cb.clearRect(g.bx-g.bw*2,0,W*2,H);cf.clearRect(g.bx-g.bw*2,0,W*2,H);
 boxes.forEach(function(b){shell(cb,b,false);var op=gap.v,sp=mob?15:26;b.rows.forEach(function(o){var back=!b.main||o.t<slotT,dy=0;if(b.main){var d=Math.abs(o.t-slotT);dy=back?-op*(mob?5:9)*Math.exp(-d*9):op*sp*Math.exp(-d*(mob?4:6.5));dy+=jolt.v*3*Math.exp(-d*8)*(back?-1:1)}row(back?cb:cf,b,o,dy)});shell(b.main?cf:cb,b,true)})}

/* ---------- moving things ---------- */
function wait(ms){return new Promise(function(r){setTimeout(r,RM?20:ms)})}
function until(f,max){return new Promise(function(r){waits.push({f:f,r:r,e:performance.now()+(max||1600)})})}
function near(s,e){return function(){return Math.abs(s.t-s.v)<e}}
function depth(p){return cl((p.y.v+p.h/2)/g.sh,0,1)}
async function insert(p){p.lf.t=1;
 if(!p.rail){p.el.classList.add('over');p.x.t=g.sw/2;p.y.t=-g.fl*.55-p.h/2;p.z.t=0;p.th.t=-68;await until(function(){return Math.abs(p.y.v-p.y.t)<12&&Math.abs(p.x.v-p.x.t)<7},1100);p.rail=true;p.el.classList.remove('over')}
 var s=seat(p);p.x.t=s[0];p.z.t=0;p.y.k=58;p.y.c=13.5;p.y.t=s[1];bul.t=.7;p.lf.t=0;await until(near(p.y,2.5),1700);p.y.k=170;p.y.c=21;p.y.t=s[1];p.th.set(0);bul.t=0;bul.s=5}
async function turn(to){P.lf.t=1;P.s.t=1.05;P.ry.t=to;await until(near(P.ry,4),1500);P.lf.t=0;P.s.t=1;await wait(160)}
var ACT=[
 function(){return insert(B)},
 async function(){await insert(K);await wait(330);await turn(180)},
 async function(){fa.t=-158;await until(function(){return fa.v<-150},1000);await wait(180)},
 async function(){tp.t=1;fa.t=-180;await until(near(tp,.02),1200);await wait(260);await turn(0)},
 async function(){ /* stand it up over its place, open the row, let it down */
  var y=by(slotT),sc=(g.bw-26)*bk(slotT)/g.sw,vis;P.lf.t=1;gap.t=1;P.s.t=sc;P.z.t=0;P.rx.t=-57;P.x.t=g.bx-g.sw/2;P.y.t=y-g.sh/2-g.sh*sc/2-6;
  await until(function(){return Math.abs(P.x.v-P.x.t)<5&&Math.abs(P.y.v-P.y.t)<8&&Math.abs(P.s.v-sc)<.02},1500);
  filing=true;cF.style.zIndex=9;P.lf.t=0;P.y.k=64;P.y.c=12;vis=g.sh*sc*.64;P.y.t+=vis-(mob?16:24);await until(near(P.y,2),1500);
  filed.push(issue);P.y.k=130;P.y.c=18;makeBoxes();paintBoxes();P.op.set(0);gap.t=0;jolt.s=30;cF.style.zIndex='';filing=false;await wait(520)}
];
var SAY=['Drag the white board into the clear sleeve.','Now slide the comic in, in front of the board.','Pull the flap down over the back.','Run along the tape to press it down.','Drop it in the longbox. It finds its own tab.'],
 LAB=['Slide the board in','Slide the comic in','Fold the flap over','Press the tape down','File it'];
function talk(){$('done').classList.toggle('on',issue>=COVERS.length);
 if(issue>=COVERS.length){say.textContent='All five are filed, each behind its own tab.';btn.textContent='Start over'}
 else{say.textContent=(step===0&&filed.length?'Filed by its tab. Next comic: board first.':SAY[step]);btn.textContent=LAB[step]}
 [].forEach.call($('ticks').children,function(l,i){l.className=i<step||issue>=COVERS.length?'on':''})}
function deal(){ /* a fresh sleeve, board and comic land on the counter */
 step=0;P.ry.set(0);P.rx.set(0);P.s.set(1);P.z.set(-1.4);P.lf.set(0);fa.set(0);tp.set(0);bul.set(0);place();drawComic();
 P.op.set(0).t=1;[B,K].forEach(function(p,i){p.y.v-=40+i*26;p.z.v+=i?9:-8;p.lf.set(1).t=0});P.y.v-=20}
async function go(){if(busy)return;
 if(issue>=COVERS.length){issue=0;filed=[];drawBg();makeBoxes();paintBoxes();deal();talk();return}
 busy=true;held=null;btn.setAttribute('aria-disabled','true');grab.hidden=true;await ACT[step]();step++;
 if(step>4){issue++;if(issue<COVERS.length){makeBoxes();paintBoxes();deal()}else{P.op.set(0);drawBg()}}
 busy=false;btn.removeAttribute('aria-disabled');setGrab();talk();kick()}
btn.addEventListener('click',go);

/* ---------- hands ---------- */
function setGrab(){grab.hidden=issue>=COVERS.length||busy;var x,y,w,h,m=10;
 if(step<2){var p=step?K:B,q=rest(p),lie=Math.abs(q[2])>45;w=lie?p.h:p.w;h=lie?p.w:p.h;x=g.px+q[0]-w/2;y=g.py+q[1]-h/2;if(lie){y=g.py+g.sh+2;h=p.w*.56;m=0}}
 else if(step===2){x=g.px;w=g.sw;y=g.py-g.fl*1.3;h=g.fl*2.6}
 else if(step===3){x=g.px;w=g.sw;y=g.py-g.fl*.2;h=Math.max(60,g.fl*2.2)}
 else{x=g.px;y=g.py;w=g.sw;h=g.sh}
 grab.style.transform='translate('+(x-m)+'px,'+(y-m)+'px)';grab.style.width=w+2*m+'px';grab.style.height=h+2*m+'px'}
grab.addEventListener('pointerdown',function(e){if(busy||e.button>0)return;grab.setPointerCapture(e.pointerId);grab.classList.add('held');var p=step?K:B;
 held={x:e.clientX,y:e.clientY,ox:step<2?p.x.v:P.x.v,oy:step<2?p.y.v:P.y.v,f:fa.v,p:p,vx:0};
 if(step<2){p.lf.t=1;p.el.classList.add('over')}else if(step===4)P.lf.t=1;kick()});
grab.addEventListener('pointermove',function(e){if(!held)return;var dx=e.clientX-held.x,dy=e.clientY-held.y,p=held.p;held.mv=Math.max(held.mv||0,Math.hypot(dx,dy));kick();
 if(step<2){var tx=held.ox+dx,ty=held.oy+dy,bt=(ty+p.h/2)/g.sh,ox=Math.abs(tx-g.sw/2)/g.sw;
  if(!p.rail&&ox<.36&&bt<.2){p.rail=true;p.el.classList.remove('over')}
  if(p.rail&&(ox>.62||bt<-.5)){p.rail=false;p.el.classList.add('over')}
  if(p.rail){p.x.t=g.sw/2;p.y.t=cl(ty,-p.h/2-g.fl*.6,seat(p)[1]);p.z.t=0;bul.t=.7*depth(p);if(p.y.t>=seat(p)[1]-3){go();return}}
  else{p.x.t=tx;p.y.t=ty;var n=cl(1.3-ox,0,1);p.z.t=rest(p)[2]*(1-n)+cl(p.x.s*.012,-9,9);p.th.t=-60*n*cl(1-bt,0,1)}}
 else if(step===2){fa.t=cl(held.f-dy/(g.fl*1.9)*180,-178,0);if(fa.t<-172)go()}
 else if(step===3){var r=pack.getBoundingClientRect();tp.t=Math.max(tp.t,cl((e.clientX-r.left-g.sw*.12)/(g.sw*.72),0,1));fa.t=-158-22*tp.t;if(tp.t>.97)go()}
 else{P.x.t=held.ox+dx;P.y.t=held.oy+dy;P.z.t=cl(P.x.s*.01,-10,10);gap.t=over()?1:0}});
function over(){return mob?P.y.t+g.sh/2>g.bt-g.sh*.55:P.x.t+g.sw/2>g.bx-g.bw*.85}
function drop(){if(!held)return;var q=held.p,r,t=step;held.up=1;grab.classList.remove('held');var mv=held.mv||0;held=null;if(busy)return;
 if(t<2){var ox=Math.abs(q.x.t-g.sw/2);if(q.rail||ox<g.sw*.72&&mv>30)go();else{r=rest(q);q.x.t=r[0];q.y.t=r[1];q.z.t=r[2];q.th.t=0;q.lf.t=0;if(mob)q.el.classList.remove('over')}}
 else if(t===2){if(fa.t<-70)go();else fa.t=0}
 else if(t===3){if(tp.t>.75)go()}
 else if(t===4){if(over())go();else{P.x.t=g.px;P.y.t=g.py;P.z.t=-1.4;P.lf.t=0;gap.t=0}}}
grab.addEventListener('pointerup',drop);grab.addEventListener('pointercancel',drop);
hero.addEventListener('pointermove',function(e){glx.t=(e.clientX/W-.5)*2;kick()},{passive:true});

/* ---------- frame ---------- */
function drawPiece(p){var th=p.th.v;if(p.rail)th=p.th.v=-68*Math.pow(1-depth(p),.8),p.th.t=th;var s=1+p.lf.v*.03*(p.rail?0:1);
 p.el.style.transform='translate('+p.x.v+'px,'+p.y.v+'px) rotate('+p.z.v+'deg) translate(0,'+p.h/2+'px) perspective(1100px) rotateX('+th+'deg) scale('+s+') translate('+-p.w/2+'px,'+-p.h+'px)';
 p.sh.style.transform='translate('+(2+p.lf.v*12)+'px,'+(3+p.lf.v*20)+'px)';p.sh.style.opacity=p.rail&&depth(p)>.95?0:.62-p.lf.v*.2}
var t0=0,run=false,vis=true,still=0;
function frame(t){if(!vis){run=false;return}var dt=Math.min((t-t0)/1000,.034);t0=t;for(var i=0;i<4;i++)tick(dt/4);
 drawPiece(B);drawPiece(K);var a=P.ry.v,rear=a>90,an=rear?a-180:a,f=Math.sin(cl(a,0,180)/180*Math.PI);pack.classList.toggle('rear',rear);hero.classList.toggle('fly',step===4&&(busy||!!held));
 pack.style.opacity=cl(P.op.v,0,1);
 pack.style.transform='translate('+(P.x.v+g.sw/2)+'px,'+(P.y.v+g.sh/2-f*14)+'px) rotate('+P.z.v+'deg) scale('+P.s.v+') translate(0,'+g.sh/2+'px) perspective('+(1300+P.rx.v*P.rx.v*4)+'px) rotateX('+P.rx.v+'deg) rotateY('+an+'deg) translate('+-g.sw/2+'px,'+-g.sh+'px)';
 var sh=$('pSh');sh.style.transform='translate('+(2+P.lf.v*14)+'px,'+(3+P.lf.v*24)+'px)';sh.style.opacity=filing?0:(step<2&&!B.rail?.26:.5)-P.lf.v*.12;
 var fr=$('sFront');fr.style.transform='scale('+(1+bul.v*.022)+','+(1+bul.v*.006)+')';
 flap.style.transform='perspective(520px) rotateX('+fa.v+'deg)';flap.style.visibility=!rear&&fa.v<-90?'hidden':'visible';fsh.style.opacity=rear?cl(-fa.v/180,0,1)*(1.15-tp.v*.75):0;
 wet.style.transform='scaleX('+cl(tp.v,0,1)+')';
 var gx=glx.v*9+an*.42+bul.v*4+P.x.v*.012+(RM?0:Math.sin(t/2600)*2.2);gls.forEach(function(e){e.style.transform='translateX('+gx+'%)'});
 var gg=gap.v+jolt.v;if(Math.abs(gg-lastG)>.004){lastG=gg;paintBoxes()}
 for(i=waits.length;i--;){var w=waits[i];if(w.f()||t>w.e)waits.splice(i,1)[0].r()}
 if(RM&&!waits.length&&!held&&++still>6){run=false;return}
 requestAnimationFrame(frame)}
function kick(){still=0;if(!run&&vis&&cb){run=true;t0=performance.now();requestAnimationFrame(frame)}}
new IntersectionObserver(function(e){vis=e[0].isIntersecting||busy;kick()}).observe(hero);

function boot(){for(var i=0;i<1;i++)paintCover(i);stencils();layout();talk();kick();
 (window.requestIdleCallback||setTimeout)(function(){for(var i=1;i<COVERS.length;i++)paintCover(i)})}
var done=false;function once(){if(!done){done=true;boot()}}
Promise.all([document.fonts.load('900 60px "Big Shoulders Display"'),document.fonts.load('400 18px "Libre Franklin"')]).then(once,once);setTimeout(once,1500);
var lw=0,lh=0,rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(busy||(innerWidth===lw&&hero.clientHeight===lh))return;lw=innerWidth;lh=hero.clientHeight;held=null;stencils();layout();kick()},160)});
lw=innerWidth;
window.__oc={state:function(){return{step:step,issue:issue,filed:filed.length,busy:busy}},covers:COVERS};
})();
