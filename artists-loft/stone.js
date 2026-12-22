// The mosaic stone. Every piece is a small height map lit from the top left, baked once, then moved as a sprite.
(function(){
'use strict';
var $=function(i){return document.getElementById(i)},RM=matchMedia('(prefers-reduced-motion:reduce)');
var sin=Math.sin,cos=Math.cos,PI=Math.PI,abs=Math.abs,min=Math.min,max=Math.max,sqrt=Math.sqrt,floor=Math.floor;
function rng(s){return function(){s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var P=new Float32Array(65536);(function(){var r=rng(7);for(var i=0;i<65536;i++)P[i]=r()})();
function vn(x,y){var a=floor(x),b=floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);a&=255;b&=255;var a1=(a+1)&255,b1=((b+1)&255)<<8;b<<=8;
  var p=P[b+a],q=P[b1+a];p+=(P[b+a1]-p)*u;q+=(P[b1+a1]-q)*u;return p+(q-p)*v}
function fb(x,y){return vn(x,y)*.55+vn(x*2.1+9,y*2.1)*.3+vn(x*4.3,y*4.3+5)*.15}
function st(a,b,x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
function mk(w,h){var c=document.createElement('canvas');c.width=max(1,Math.round(w));c.height=max(1,Math.round(h));return c}
var L=(function(){var x=-.5,y=-.62,z=.72,l=sqrt(x*x+y*y+z*z);return[x/l,y/l,z/l]})(),HV=(function(){var x=L[0],y=L[1],z=L[2]+1,l=sqrt(x*x+y*y+z*z);return[x/l,y/l,z/l]})();

// height map + colour -> lit canvas
function light(w,h,H,A,col,o){
  var c=mk(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data,rgb=[0,0,0],am=o.amb,ks=o.ks||0,gl=o.gl||30,win=o.win||0,tx=o.tx||0,ty=o.ty||0;
  for(var y=0,i=0;y<h;y++)for(var x=0;x<w;x++,i++){
    var al=A?A[i]:1;if(al<=0)continue;
    var nx=(x?H[i-1]:H[i])-(x<w-1?H[i+1]:H[i]),ny=(y?H[i-w]:H[i])-(y<h-1?H[i+w]:H[i]);nx=nx*.5+tx;ny=ny*.5+ty;
    var l=1/sqrt(nx*nx+ny*ny+1);nx*=l;ny*=l;var nz=l;
    var df=(nx*L[0]+ny*L[1]+nz*L[2])/L[2];df=df<0?0:df>1.45?1.45:df;
    col(rgb,i,x,y,nx,ny);var k=am+(1-am)*df,s=0;
    if(ks){s=nx*HV[0]+ny*HV[1]+nz*HV[2];s=s>0?Math.pow(s,gl)*ks:0}
    if(win){var rx=2*nz*nx,ry=2*nz*ny;s+=win*st(-.86,-.7,rx)*(1-st(-.3,-.16,rx))*st(-.9,-.76,ry)*(1-st(-.3,-.14,ry))*(1-.55*(1-st(.012,.05,abs(rx+.52))))}
    var j=i*4;d[j]=rgb[0]*k+s*255;d[j+1]=rgb[1]*k+s*255;d[j+2]=rgb[2]*k+s*255;d[j+3]=al*255}
  g.putImageData(im,0,0);return c}
function blur(a,w,h,r){if(r<1)return a;var t=new Float32Array(a.length),n=r*2+1,x,y,s,i;
  for(var p=0;p<2;p++){for(y=0;y<h;y++){s=0;i=y*w;for(x=-r;x<w;x++){if(x+r<w)s+=a[i+x+r];if(x-r-1>=0)s-=a[i+x-r-1];if(x>=0)t[i+x]=s/n}}
    for(x=0;x<w;x++){s=0;for(y=-r;y<h;y++){if(y+r<h)s+=t[(y+r)*w+x];if(y-r-1>=0)s-=t[(y-r-1)*w+x];if(y>=0)a[y*w+x]=s/n}}}return a}
function maskOf(w,h,draw){var c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=g.strokeStyle='#fff';draw(g);var d=g.getImageData(0,0,c.width,c.height).data,a=new Float32Array(c.width*c.height);for(var i=0;i<a.length;i++)a[i]=d[i*4+3]/255;return a}

// china pattern: blue transfer print, tileable enough to cut chips from
var CH=512,china=maskOf(CH,CH,function(g){var r=rng(31);g.lineCap='round';
  for(var i=0;i<46;i++){g.save();g.translate(r()*CH,r()*CH);g.rotate(r()*6.3);var s=14+r()*20,k,j;
    if(i%3){g.lineWidth=2;g.beginPath();g.moveTo(-s*2.4,0);g.quadraticCurveTo(0,-s*.8,s*2.4,0);g.stroke();
      for(k=-3;k<4;k++)for(j=-1;j<2;j+=2){g.save();g.translate(k*s*.62,-s*.32);g.rotate(j*.95);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(s*.45,-s*.36,s*.95,0);g.quadraticCurveTo(s*.45,s*.36,0,0);if((k+i)%2)g.fill();else{g.lineWidth=1.6;g.stroke();g.beginPath();g.moveTo(0,0);g.lineTo(s*.8,0);g.stroke()}g.restore()}}
    else{for(k=0;k<8;k++){g.rotate(PI/4);g.beginPath();g.ellipse(s*.72,0,s*.42,s*.25,0,0,7);g.lineWidth=2.2;g.stroke();for(j=-2;j<3;j++){g.lineWidth=1.1;g.beginPath();g.moveTo(s*.4,j*2);g.lineTo(s*.95,j*3);g.stroke()}}g.beginPath();g.arc(0,0,s*.26,0,7);g.fill()}
    g.restore()}
});
function mix(o,a,b,t){o[0]=a[0]+(b[0]-a[0])*t;o[1]=a[1]+(b[1]-a[1])*t;o[2]=a[2]+(b[2]-a[2])*t}
var G={blue:[[24,58,136],[60,112,196],[142,180,232]],teal:[[6,84,96],[20,138,142],[126,208,196]]},
 F={verm:[[226,56,40],[168,28,20]],lilac:[[150,130,196],[104,84,156]],cel:[[176,206,182],[120,160,134]],white:[[240,243,240],[204,212,210]],plum:[[92,70,150],[56,40,104]],navy:[[44,86,166],[24,48,110]],
 clay:[[206,150,122],[170,112,86]],copper:[[214,150,104],[140,82,48]],pearl:[[236,238,232],[180,190,190]],bigteal:[[16,82,94],[8,54,64]],bigblue:[[42,88,160],[26,60,120]],bigverm:[[208,46,34],[160,28,20]]};
function paint(m,c,x,y,d,b,seed){ // x,y in stone units
  var e=1-st(0,b*1.1,d),n;
  if(G[m]){var g=G[m];n=fb(x*.022+seed,y*.05+seed*1.7+vn(x*.03,y*.03+seed)*2.2);n=st(.28,.74,n);if(n<.5)mix(c,g[0],g[1],n*2);else mix(c,g[1],g[2],n*2-1);n=1-.34*e;c[0]*=n;c[1]*=n;c[2]*=n}
  else if(m==='china'){var u=((x*2.7+seed*97)|0)&511,v=((y*2.7+seed*53)|0)&511,k=china[v*CH+u];c[0]=240-k*198;c[1]=243-k*160;c[2]=242-k*82;n=1-.08*e;c[0]*=n;c[1]*=n}
  else{var f=F[m];n=fb(x*.03+seed,y*.03+seed);mix(c,f[0],f[1],st(.4,.95,n)*.55+(m==='clay'?0:e*.35));if(m==='cel'){var q=abs(vn(x*.07+seed,y*.07)-.5);if(q<.014){c[0]*=.86;c[1]*=.88;c[2]*=.86}}
    if(P[(((x*3)|0)&255)+((((y*3)|0)&255)<<8)]>.985){c[0]*=.8;c[1]*=.8;c[2]*=.8}}}

// polygons, clockwise on screen
function clip(p,nx,ny,c){var o=[],n=p.length;for(var i=0;i<n;i++){var a=p[i],b=p[(i+1)%n],s=nx*a[0]+ny*a[1]-c,t=nx*b[0]+ny*b[1]-c;if(s<=0)o.push(a);if(s*t<0){var k=s/(s-t);o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])}}return o}
function area(p){var s=0;for(var i=0,n=p.length;i<n;i++){var a=p[i],b=p[(i+1)%n];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
function cen(p){var s=0,x=0,y=0;for(var i=0,n=p.length;i<n;i++){var a=p[i],b=p[(i+1)%n],k=a[0]*b[1]-b[0]*a[1];s+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k}return[x/3/s,y/3/s]}
function edges(p){var o=[];for(var i=0,n=p.length;i<n;i++){var a=p[i],b=p[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=sqrt(dx*dx+dy*dy);if(l<.5)continue;o.push([-dy/l,dx/l,(-dy*a[0]+dx*a[1])/l])}return o}
function inset(p,g){var o=p;edges(p).forEach(function(e){o=clip(o,-e[0],-e[1],-(e[2]+g))});return o}
function trace(g,p,ox,oy,s){g.beginPath();for(var i=0;i<p.length;i++)g[i?'lineTo':'moveTo'](ox+p[i][0]*s,oy+p[i][1]*s);g.closePath()}

function chip(p,m,seed,s,o){o=o||{};var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;p.forEach(function(q){x0=min(x0,q[0]);x1=max(x1,q[0]);y0=min(y0,q[1]);y1=max(y1,q[1])});
  x0-=2;y0-=2;x1+=2;y1+=2;var w=Math.ceil((x1-x0)*s),h=Math.ceil((y1-y0)*s),E=edges(p),n=E.length,D=new Float32Array(w*h),H=new Float32Array(w*h),A=new Float32Array(w*h),b=o.b||9,k=o.r||2.2,wob=o.wob==null?1:o.wob,wf=o.wf||1,glass=!!G[m],flat=m==='clay';
  for(var y=0,i=0;y<h;y++)for(var x=0;x<w;x++,i++){var X=x0+(x+.5)/s,Y=y0+(y+.5)/s,lo=1e9,j,t,sm=0;
    for(j=0;j<n;j++){t=E[j][0]*X+E[j][1]*Y-E[j][2];if(t<lo)lo=t}
    if(lo<-1.5/s-.5)continue;if(lo<k*7){for(j=0;j<n;j++){t=E[j][0]*X+E[j][1]*Y-E[j][2];if(t-lo<k*5)sm+=Math.exp((lo-t)/k)}lo-=k*Math.log(sm)}
    D[i]=lo;A[i]=max(0,min(1,lo*s+.5));t=max(0,min(1,lo/b));H[i]=(b*.8*sqrt(1-(1-t)*(1-t))+(vn(X*.045*wf+seed,Y*.045*wf)-.5)*(glass?9:6)*wob+(flat?vn(X*.6,Y*.6)*.9:0))*s}
  var r=rng(seed*1000|0),tl=o.tilt==null?.09:o.tilt;
  return{c:light(w,h,H,A,function(c,i,x,y){paint(m,c,x0+x/s,y0+y/s,D[i],b,seed)},{amb:flat?.35:.42,ks:flat?.04:glass?.75:.5,gl:glass?70:44,win:flat?0:glass?.6:.5,tx:(r()-.5)*tl,ty:(r()-.5)*tl}),x:x0,y:y0,w:w/s,h:h/s}}

// ---- stone geometry, in units (stone is about 956 wide)
function sup(a,b,n,t){var c=cos(t),s=sin(t);return Math.pow(Math.pow(abs(c/a),n)+Math.pow(abs(s/b),n),-1/n)}
function rS(t){return sup(478,322,2.25,t)*(1+.022*sin(2*t+.8)+.014*cos(3*t))}
function rF(t){return sup(410,268,2.3,t)*(1+.018*sin(2*t+.8)+.01*cos(3*t))}
var FY=-30,SY=16,SCH={
 love:{tile:'verm',ink:[58,4,6],sc:['navy'],bead:'pearl',seed:4,m:['china','china','china','teal','blue','china','cel','china','verm','teal']},
 be:{tile:'lilac',ink:[26,14,56],sc:['plum'],bead:'daisy',seed:11,m:['cel','china','lilac','verm','china','lilac','cel','teal','china','lilac']},
 conshy:{tile:'white',ink:[14,38,104],sc:['white'],bead:'copper',seed:23,m:['teal','blue','teal','cel','blue','teal','white','blue','cel','teal']}};
function tilePath(w,g,s,x,y){var i,t;g.beginPath();
  if(w==='love'){for(i=0;i<=360;i++){t=i/360*2*PI;var r=1+.045*abs(sin(t*7));g[i?'lineTo':'moveTo'](x+cos(t)*172*r*s,y+sin(t)*94*r*s)}}
  else if(w==='be'){[[0,-122],[196,0],[0,122],[-196,0]].forEach(function(p,i){g[i?'lineTo':'moveTo'](x+p[0]*s,y+p[1]*s)})}
  else g.rect(x-190*s,y-66*s,380*s,132*s);g.closePath()}
function tileHalf(w,x,y){ // half plane that keeps chips off the word tile: returns [nx,ny,c] with n.p>=c outside
  if(w==='love'){var a=180,b=101,t=Math.atan2(y/b,x/a),nx=cos(t)/a,ny=sin(t)/b,l=sqrt(nx*nx+ny*ny);return[nx/l,ny/l,1/l]}
  if(w==='be'){var k=sqrt(122*122+196*196),sx=x<0?-1:1,sy=y<0?-1:1;return[sx*122/k,sy*196/k,122*196/k]}
  return abs(x)/190>abs(y)/66*.92||abs(y)<66?[x<0?-1:1,0,190]:[0,y<0?-1:1,66]}

function layout(w){var S=SCH[w],r=rng(S.seed),N=34,out=[],pts=[],i,j,k,t;
  for(i=0;i<72;i++){t=i/72*2*PI;var q=rF(t)*.775;out.push([cos(t)*q,sin(t)*q])}
  while(pts.length<N){var x=(r()*2-1)*330,y=(r()*2-1)*215,h=tileHalf(w,x,y);if(h[0]*x+h[1]*y>h[2]+14&&Math.hypot(x,y)<rF(Math.atan2(y,x))*.75)pts.push([x,y])}
  var cells;for(k=0;k<14;k++){cells=pts.map(function(a,i){var p=out,h=tileHalf(w,a[0],a[1]);p=clip(p,-h[0],-h[1],-h[2]-2);
      for(j=0;j<N;j++)if(j!==i){var b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1];if(dx*dx+dy*dy>1e5)continue;p=clip(p,dx,dy,(b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1])/2);if(p.length<3)break}return p});
    if(k<13)pts=cells.map(function(p,i){if(p.length<3||area(p)<50)return[pts[i][0]+r()*20-10,pts[i][1]+r()*20-10];var c=cen(p),z=k<9?0:16;return[c[0]+(r()-.5)*z,c[1]+(r()-.5)*z]})}
  var sl=cells.filter(function(p){return p.length>2}).map(function(p){return inset(p,4.6)}).filter(function(p){return p.length>2&&area(p)>420}).map(function(p,i){var c=cen(p);return{p:p,c:c,m:S.m[i%S.m.length],seed:r()*50+i,set:true,tl:[r()-.5,r()-.5]}});
  sl.slice().sort(function(a,b){return Math.hypot(a.c[0]-250,a.c[1]-110)-Math.hypot(b.c[0]-250,b.c[1]-110)}).slice(0,Math.round(sl.length/3)).forEach(function(s){s.set=false});
  // edge scallops and beads, evenly spaced along the curve
  function along(f,n){var L=[],tot=0,p=null,o=[];for(var i=0;i<=720;i++){var t=i/720*2*PI,q=[cos(t)*f(t),sin(t)*f(t),t];if(p)tot+=Math.hypot(q[0]-p[0],q[1]-p[1]);q.push(tot);L.push(q);p=q}
    for(var k=0,j=0;k<n;k++){while(L[j][3]<tot*k/n)j++;var a=L[(j+719)%720],b=L[(j+1)%720];o.push([L[j][0],L[j][1],Math.atan2(-(b[0]-a[0]),b[1]-a[1]),tot/n])}return o}
  var sc=along(function(t){return rF(t)*.93},34).map(function(e,i){var p=[],R=e[3]*.46,ca=cos(e[2]),sa=sin(e[2]);for(var k=0;k<=12;k++){var t=-PI/2+k/12*PI,x=cos(t)*R*1.12,y=sin(t)*R;p.push([e[0]+x*ca-y*sa,e[1]+x*sa+y*ca])}if(area(p)<0)p.reverse();return{p:p,c:cen(p),m:S.sc[i%S.sc.length],seed:i*1.7+2,tl:[r()-.5,r()-.5]}});
  return{sl:sl,sc:sc,bd:along(function(t){return rF(t)*.852},58)}}

var bg=$('bg'),fx=$('fx'),bx=bg.getContext('2d'),X=fx.getContext('2d'),bench=$('bench'),spot=$('spot'),trayEl=$('tray'),kl=$('kloth'),say=$('say'),go=$('go');
var D=1,W=0,HT=0,S=1,cx=0,cy=0,R={},stone,cloth,boards={},word='love',B,TM=['china','blue','verm','teal','lilac','cel'],NM={china:'Blue and white china',blue:'Cobalt glass',verm:'Vermilion glaze',teal:'Teal glass',lilac:'Lilac glaze',cel:'Celadon glaze'},tc=[];
var SHP=[[[-34,-20],[8,-32],[36,-6],[22,30],[-28,24]],[[-30,-30],[26,-26],[34,18],[-16,32]],[[-36,-8],[2,-32],[34,-14],[28,26],[-22,28]],[[-26,-32],[32,-18],[26,28],[-32,22]],[[-34,-24],[20,-30],[36,12],[0,32],[-30,18]],[[-30,-20],[10,-34],[34,10],[14,32],[-30,24]]];
TM.forEach(function(m,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',NM[m]+' chip');trayEl.appendChild(b);tc.push({m:m,b:b,p:SHP[i],s:1})});

function rect(e){var a=e.getBoundingClientRect(),b=bench.getBoundingClientRect();return{x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height}}
function soft(g,blurPx,dx,dy,col,draw){g.save();g.shadowColor=col;g.shadowBlur=blurPx*D;g.shadowOffsetX=(dx+6000)*D;g.shadowOffsetY=dy*D;g.fillStyle='#000';g.translate(-6000,0);draw(g);g.fill();g.restore()}

function bakeTable(){var w=Math.ceil(W),h=Math.ceil(HT),H=new Float32Array(w*h),V=new Float32Array(w*h),i=0,x,y;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){var wv=vn(x*.004,y*.02)*5,a=vn(x*.007+3,y*.42+wv),b=vn(x*.022+40,y*1.1+wv);H[i]=a*.34+b*.42;V[i]=vn(x*.0024,y*.03+wv*.3)*.6+vn(x*.004,y*.2+wv)*.4}
  var r=rng(5),sp=new Uint8Array(w*h);for(i=0;i<w*h/2600;i++)sp[(r()*w*h)|0]=40+r()*110;
  return light(w,h,H,null,function(c,i,x,y){var k=1.12-.3*(x/w)-.26*(y/h)+(V[i]-.5)*.2,s=sp[i]*.5;c[0]=13*k+s;c[1]=75*k+s;c[2]=87*k+s},{amb:.42,ks:.05,gl:12})}
function bakeBurlap(s){var A=452,Bh=352,F=26,w=Math.ceil((A+F)*2*s),h=Math.ceil((Bh+F)*2*s),H=new Float32Array(w*h),Al=new Float32Array(w*h),pd=max(3.6/s,8.4),i=0;
  for(var y=0;y<h;y++)for(var x=0;x<w;x++,i++){var X0=x/s-A-F,Y0=y/s-Bh-F,X=X0+(vn(Y0*.02,3)-.5)*12,Y=Y0+(vn(X0*.02,9)-.5)*12,u=X/pd+500,v=Y/pd+500,iu=floor(u),iv=floor(v),tu=.36+.16*P[(iu&255)+256*9],tv=.36+.16*P[(iv&255)+256*17],du=abs(u-iu-.5),dv=abs(v-iv-.5);
    var fu=abs(Y)<Bh+F*P[(iu&255)+256*3]-4,fv=abs(X)<A+F*P[(iv&255)+256*5]-4,hu=fu&&du<tu&&abs(X)<A?sqrt(1-du*du/tu/tu):0,hv=fv&&dv<tv&&abs(Y)<Bh?sqrt(1-dv*dv/tv/tv):0,up=(iu+iv)&1;
    var a=hu?hu+(up?.55:0)*(1-dv):0,b=hv?hv+(up?0:.55)*(1-du):0,q=max(a,b);if(q>0){Al[i]=min(1,q*2.4);H[i]=q*pd*s*.42+vn(X*1.2,Y*1.2)*.5}else if(abs(X)<A&&abs(Y)<Bh){Al[i]=.72;H[i]=0}}
  var c=light(w,h,H,Al,function(c,i,x,y){var n=fb(x/s*.012,y/s*.012),t=P[((y/s/pd)&255)+256*40]*.16+P[((x/s/pd)&255)+256*41]*.14,k=(.62+n*.36+t)*(H[i]?1:.32);c[0]=170*k;c[1]=141*k;c[2]=98*k},{amb:.38});
  return{c:c,w:w/s,h:h/s}}
function bakeStone(s){var w=Math.ceil(1010*s),h=Math.ceil(720*s),H=new Float32Array(w*h),A=new Float32Array(w*h),Q=new Float32Array(w*h),T=new Float32Array(1025),U=new Float32Array(1025),i;
  for(i=0;i<1025;i++){T[i]=rS(i/512*PI-PI);U[i]=rF(i/512*PI-PI)}
  i=0;for(var y=0;y<h;y++)for(var x=0;x<w;x++,i++){var X=x/s-505,Y=y/s-360,ys=Y-SY,r=sqrt(X*X+ys*ys),q=r/T[((Math.atan2(ys,X)/PI+1)*512)|0];if(q>1.02)continue;
    A[i]=max(0,min(1,(1-q)*300*s+.5));var yf=Y-FY,qf=sqrt(X*X+yf*yf)/U[((Math.atan2(yf,X)/PI+1)*512)|0];qf+=(vn(X*.09,Y*.09)-.5)*.022;var f=1-st(.972,.99,qf);Q[i]=f;
    var z=q>=1?0:Math.pow(1-Math.pow(q,3.1),.52)*215,zz=(1-qf*qf*.8)*34+178;H[i]=(z*(1-f)+(max(z,150)*.0+zz)*f+fb(X*.05,Y*.05)*7*(1-f)+vn(X*.55,Y*.55)*(1-f)*1.5+(vn(X*.7,Y*.7)*1.5+vn(X*.2,Y*.2)*1.6)*f)*s}
  return light(w,h,H,A,function(c,i,x,y){var X=x/s,Y=y/s,n=fb(X*.012+3,Y*.02),g=P[(((X*1.7)|0)&255)+((((Y*1.7)|0)&255)<<8)],k=.78+n*.4+(g>.9?.16:g<.1?-.16:0),f=Q[i],v=vn(X*.006+20,Y*.03+X*.012);v=1-st(.0,.03,abs(v-.5));k+=v*.13;
    var a=132*k,b=143*k,d=145*k,e=.86+vn(X*.5,Y*.5)*.16+n*.12;c[0]=a+(178*e-a)*f;c[1]=b+(183*e-b)*f;c[2]=d+(178*e-d)*f},{amb:.4,ks:.1,gl:14})}
function bakeTile(w,s){var pw=Math.ceil(420*s),ph=Math.ceil(276*s),x=pw/2,y=ph/2,sc=SCH[w];
  var M=maskOf(pw,ph,function(g){tilePath(w,g,s,x,y);g.fill()}),Bv=blur(M.slice(),pw,ph,max(1,Math.round(5*s)));
  var T=maskOf(pw,ph,function(g){g.font='800 '+(w==='conshy'?55:w==='be'?84:78)*s+'px Syne, sans-serif';g.textAlign='center';g.textBaseline='alphabetic';if('letterSpacing' in g)g.letterSpacing=(w==='conshy'?3:5)*s+'px';g.fillText(w==='be'?'be':w,x+2*s,y+(w==='conshy'?14:w==='be'?22:18)*s);
    g.lineWidth=5*s;g.lineCap='round';if(w==='be')for(var e=0;e<4;e++){var sx=e%2?1:-1,sy=e<2?-1:1;for(var k=1;k<10;k++){var t=k/10,ax=sx*196*(1-t),ay=sy*122*t;g.beginPath();g.moveTo(x+ax*.94*s,y+ay*.94*s);g.lineTo(x+ax*.94*s-sx*9*s,y+ay*.94*s-sy*17*s);g.stroke()}}
    if(w==='conshy'){g.lineWidth=3*s;g.strokeRect(x-174*s,y-50*s,348*s,100*s)}
    if(w==='love'){for(e=0;e<44;e++){t=e/44*2*PI;g.beginPath();g.arc(x+cos(t)*150*s,y+sin(t)*76*s,3*s,0,7);g.fill()}}}),Tb=blur(T.slice(),pw,ph,max(1,Math.round(.9*s)));
  var H=new Float32Array(pw*ph);for(var i=0;i<H.length;i++){var X=i%pw/s,Y=floor(i/pw)/s;H[i]=(st(.25,1,Bv[i])*13-Tb[i]*6.5+(vn(X*.012,Y*.012)-.5)*9)*s}
  return light(pw,ph,H,M,function(c,i,xx,yy){paint(sc.tile,c,xx/s+300,yy/s,60*st(.4,1,Bv[i]),20,3);var k=Tb[i]*.95;c[0]+=(sc.ink[0]-c[0])*k;c[1]+=(sc.ink[1]-c[1])*k;c[2]+=(sc.ink[2]-c[2])*k},{amb:.42,ks:.45,gl:48,win:.34})}
function bakeBead(t,s){var R=11.5,n=Math.ceil(R*2.2*s),H=new Float32Array(n*n),A=new Float32Array(n*n),i=0,c0=n/2;for(var y=0;y<n;y++)for(var x=0;x<n;x++,i++){var d=Math.hypot(x+.5-c0,y+.5-c0)/s;A[i]=max(0,min(1,(R-d)*s+.5));H[i]=sqrt(max(0,1-d*d/R/R))*(t==='daisy'?4:9)*s}
  return light(n,n,H,A,function(c,i,x,y){if(t!=='daisy'){paint(t,c,x/s,y/s,9,9,1);return}var X=(x+.5-c0)/s,Y=(y+.5-c0)/s,d=Math.hypot(X,Y),p=5.6+3*abs(cos(Math.atan2(Y,X)*3.5));if(d<3.4)mix(c,[242,190,40],[242,190,40],0);else if(d<p)mix(c,[246,248,246],[246,248,246],0);else mix(c,[60,96,72],[60,96,72],0)},{amb:.4,ks:.6,gl:40})}
function bakeOak(r,cells){var s=D,w=Math.ceil(r.w*s),h=Math.ceil(r.h*s),H=new Float32Array(w*h),A=new Float32Array(w*h),K=new Float32Array(w*h),i=0,vert=r.h>r.w;
  for(var y=0;y<h;y++)for(var x=0;x<w;x++,i++){var X=x/s,Y=y/s,rr=12,qx=max(0,abs(X-r.w/2)-r.w/2+rr),qy=max(0,abs(Y-r.h/2)-r.h/2+rr),d=rr-sqrt(qx*qx+qy*qy);A[i]=max(0,min(1,d*s+.5));var z=min(1,max(0,d/5)),hh=5*sqrt(1-(1-z)*(1-z)),sh=0;
    for(var j=0;j<cells.length;j++){var c=cells[j],a=abs(X-c.x)-c.w/2+8,b=abs(Y-c.y)-c.h/2+8,e=8-(sqrt(max(a,0)*max(a,0)+max(b,0)*max(b,0))+min(max(a,b),0));if(e>-1){hh-=st(-1,3,e)*5;if(e>0){var top=Y-(c.y-c.h/2),lf=X-(c.x-c.w/2);sh=.62-.4*st(0,16,min(top,lf*1.3))}}}
    K[i]=sh;H[i]=hh*s}
  return light(w,h,H,A,function(c,i,x,y){var X=(vert?x:y)/s,Y=(vert?y:x)/s,n=vn(X*.16+vn(X*.02,Y*.012)*6,Y*.012),p=vn(X*1.3,Y*.05),k=(.72+n*.36+(p>.74?-.2:0))*(1-K[i]);c[0]=196*k;c[1]=126*k;c[2]=66*k},{amb:.4,ks:.12,gl:20})}
function bakeCloth(w0,h0){var s=D,w=Math.ceil(w0*s),h=Math.ceil(h0*s),H=new Float32Array(w*h),A=new Float32Array(w*h),i=0,u=w0/200,pd=max(3,7*u);
  for(var y=0;y<h;y++)for(var x=0;x<w;x++,i++){var X=x/s/u,Y=y/s/u,mh=h0/u,ex=min(X-5-vn(Y*.05,2)*7,195-vn(Y*.04,8)*7-X),ey=min(Y-5-vn(X*.05,4)*7,mh-5-vn(X*.04,6)*7-Y),r=12,e=min(ex,ey);if(ex<r&&ey<r)e=r-Math.hypot(r-ex,r-ey);A[i]=max(0,min(1,e*u*s+.5));
    var t=max(0,min(1,e/11)),z=11*sqrt(1-(1-t)*(1-t)),fold=st(-1.5,3,X-(118+vn(Y*.03,1)*7))*7,wr=fb(X*.011+Y*.008,Y*.014)*20;H[i]=(z+fold+wr+(sin(X*u/pd*6.283)+sin(Y*u/pd*6.283))*.42)*u*s*.9}
  return light(w,h,H,A,function(c,i,x,y){var X=x/s/u,Y=y/s/u,mh=h0/u,q=(Y>mh-36&&Y<mh-27)||(Y>mh-23&&Y<mh-19),f=1-.3*(1-st(0,7,abs(X-120)))*(X<121?1:0);c[0]=(q?206:226)*f;c[1]=(q?52:233)*f;c[2]=(q?40:231)*f},{amb:.36})}

function at(g,sp,x,y,s){g.drawImage(sp.c,x+sp.x*s,y+sp.y*s,sp.w*s,sp.h*s)}
function press(g,sp,bs,ox,oy,sh){g.save();g.shadowColor='rgba(10,20,24,.55)';g.shadowBlur=sh*bs;g.shadowOffsetX=sh*.45*bs;g.shadowOffsetY=sh*.6*bs;at(g,sp,ox,oy,bs);g.restore()}
var OX=505,OY=360;
function board(w){var b=boards[w];if(!b){b=boards[w]=layout(w);b.phase='set';b.haze=null}
  if(b.cv)return b;var s=S*D,c=b.cv=mk(stone.width,stone.height),g=c.getContext('2d'),ox=OX*s,oy=(OY+FY)*s;b.g=g;g.drawImage(stone,0,0);
  b.sl.forEach(function(q){gap(g,q,ox,oy,s)});
  b.sc.forEach(function(q){press(g,chip(q.p,q.m,q.seed,s,{b:12}),s,ox,oy,6)});
  var bd=bakeBead(SCH[w].bead,s);b.bd.forEach(function(q){g.save();g.shadowColor='rgba(10,20,24,.5)';g.shadowBlur=4*s;g.shadowOffsetX=1.5*s;g.shadowOffsetY=2.4*s;g.drawImage(bd,ox+q[0]*s-bd.width/2,oy+q[1]*s-bd.height/2);g.restore()});
  var t=bakeTile(w,s);g.save();g.shadowColor='rgba(10,20,24,.6)';g.shadowBlur=10*s;g.shadowOffsetX=4*s;g.shadowOffsetY=6*s;g.drawImage(t,ox-t.width/2,oy-t.height/2);g.restore();
  b.sl.forEach(function(q){if(q.set)press(g,q.sp=chip(q.p,q.m,q.seed,s),s,ox,oy,5)});
  if(b.phase==='haze'){b.phase='set';b.haze=null;hazeOn(b)}
  return b}
function gap(g,q,ox,oy,s){if(q.set)return;var c=q.c;g.save();trace(g,q.p,ox,oy,s);g.fillStyle='#6f7a7a';g.fill();g.clip();
  g.lineWidth=2.4*s;for(var k=-60;k<60;k+=9){g.strokeStyle='rgba(28,42,46,.34)';g.beginPath();g.moveTo(ox+(c[0]-60)*s,oy+(c[1]+k-12)*s);g.lineTo(ox+(c[0]+60)*s,oy+(c[1]+k+12)*s);g.stroke();g.strokeStyle='rgba(230,238,236,.2)';g.beginPath();g.moveTo(ox+(c[0]-60)*s,oy+(c[1]+k-9)*s);g.lineTo(ox+(c[0]+60)*s,oy+(c[1]+k+15)*s);g.stroke()}
  g.shadowColor='rgba(6,18,22,.95)';g.shadowBlur=9*s;g.shadowOffsetX=4*s;g.shadowOffsetY=5*s;g.lineWidth=5*s;g.strokeStyle='#59646400';g.strokeStyle='#626d6d';trace(g,q.p,ox,oy,s);g.stroke();g.restore()}

function build(){
  var d=min(window.devicePixelRatio||1,2);W=bench.clientWidth;HT=bench.clientHeight;D=d;
  [bg,fx].forEach(function(c){c.width=Math.round(W*D);c.height=Math.round(HT*D)});
  R={s:rect(spot),t:rect(trayEl),k:rect(kl)};S=min(R.s.w/985,R.s.h/772);cx=R.s.x+R.s.w/2;cy=R.s.y+R.s.h/2;
  bx.setTransform(D,0,0,D,0,0);bx.imageSmoothingQuality='high';bx.drawImage(bakeTable(),0,0,W,HT);
  var bl=bakeBurlap(S*D),bw=bl.w*S,bh=bl.h*S;
  bx.save();bx.translate(cx,cy);bx.rotate(-.035);bx.shadowColor='rgba(2,20,26,.6)';bx.shadowBlur=14*D;bx.shadowOffsetX=5*D;bx.shadowOffsetY=8*D;bx.drawImage(bl.c,-bw/2,-bh/2,bw,bh);bx.restore();
  function sil(k,dy){return function(g){g.beginPath();for(var i=0;i<=120;i++){var t=i/60*PI,r=rS(t)*S*k;g[i?'lineTo':'moveTo'](cx+cos(t)*r,cy+(SY+dy)*S+sin(t)*r)}}}
  soft(bx,60*S,34*S,38*S,'rgba(12,10,4,.6)',sil(.98,4));soft(bx,14*S,8*S,10*S,'rgba(12,8,2,.75)',sil(.985,3));
  tc.forEach(function(t){var q=rect(t.b);t.x=q.x+q.w/2;t.y=q.y+q.h/2;t.w=q.w;t.h=q.h;t.k=min(q.w,q.h)/92});
  var ok=bakeOak(R.t,tc.map(function(t){return{x:t.x-R.t.x,y:t.y-R.t.y,w:t.w,h:t.h}}));
  bx.save();bx.shadowColor='rgba(2,20,26,.65)';bx.shadowBlur=18*D;bx.shadowOffsetX=6*D;bx.shadowOffsetY=10*D;bx.drawImage(ok,R.t.x,R.t.y,R.t.w,R.t.h);bx.restore();
  tc.forEach(function(t,i){t.sp=chip(t.p,t.m,i*7.3+2,t.k*D,{r:3});
    for(var j=0;j<2;j++){var u=chip(SHP[(i+j+2)%6],t.m,i*3.1+j*5+9,t.k*D*.86,{r:3});bx.save();bx.translate(t.x+(j?1:-1)*t.w*.17,t.y+(j?.14:-.12)*t.h);bx.rotate(j?1.9:-.8);bx.shadowColor='rgba(20,8,0,.6)';bx.shadowBlur=5*D;bx.shadowOffsetX=2*D;bx.shadowOffsetY=3*D;at(bx,u,0,0,t.k*.86);bx.restore()}});
  cloth=bakeCloth(R.k.w,R.k.h);kp.x=kp.hx=R.k.x+R.k.w/2;kp.y=kp.hy=R.k.y+R.k.h/2;
  stone=bakeStone(S*D);for(var w in boards){boards[w].cv=null;boards[w].hz=null}
  B=board(word);dirty=true}

// ---- haze and wiping
function hazeOn(b){b.phase='haze';var s=S*D*.5,w=Math.ceil(1010*s),h=Math.ceil(720*s),c=b.hz=mk(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
  for(var y=0,i=0;y<h;y++)for(var x=0;x<w;x++,i+=4){var X=x/s-OX,Y=y/s-OY-FY,r=Math.hypot(X,Y),q=r/rF(Math.atan2(Y,X));if(q>1.06)continue;var n=fb(X*.013+5,Y*.02+vn(X*.01,Y*.01)*2),m=vn(X*.09+Y*.05,Y*.012);d[i]=208;d[i+1]=212;d[i+2]=207;d[i+3]=255*(1-st(.98,1.05,q))*(.5+n*.38+m*.1)}
  g.putImageData(im,0,0);b.hg=g;b.ha=RM.matches?1:0;b.pts=[];for(y=-240;y<=240;y+=34)for(x=-380;x<=380;x+=34)if(Math.hypot(x,y)<rF(Math.atan2(y,x))*.96)b.pts.push([x,y,0])}
function wipe(x0,y0,x1,y1){ // page px within bench
  if(B.phase!=='haze')return;var s=S*D*.5,a=[(x0-cx)/S,(y0-cy)/S-FY],b=[(x1-cx)/S,(y1-cy)/S-FY],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/26)+1,R0=104,g=B.hg;g.globalCompositeOperation='destination-out';
  for(var i=1;i<=n;i++){var x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n,X=(x+OX)*s,Y=(y+OY+FY)*s,r=g.createRadialGradient(X,Y,R0*s*.35,X,Y,R0*s);r.addColorStop(0,'rgba(0,0,0,.62)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(X-R0*s,Y-R0*s,R0*s*2,R0*s*2);
    B.pts.forEach(function(p){if(Math.hypot(p[0]-x,p[1]-y)<R0*.82)p[2]++})}
  var done=B.pts.filter(function(p){return p[2]>1}).length/B.pts.length;dirty=true;if(done>.93)clean()}
function clean(){B.phase='clear';sweep=0;tell('Clean. Pick another word or start over.');ui()}

// ---- state
var kp={x:0,y:0,hx:0,hy:0,tx:0,ty:0,on:false,rot:0,k:1},fly=[],drag=null,lp=[-.3,-.3],lt=[-.3,-.3],mouse=false,sweep=-1,glow=[],dirty=true,auto=null,last=0,t0=0,seen=true,raf=0;
function tell(t){say.textContent=t}
function left(){return B.sl.filter(function(q){return!q.set&&!q.res})}
function ui(){go.textContent=B.phase==='set'?'Fill it in':B.phase==='haze'?'Wipe it for me':'Start over'}
function count(){var n=B.sl.filter(function(q){return!q.set}).length;if(n)tell(n===1?'One gap left.':n+' gaps left.')}
function near(x,y){var u=(x-cx)/S,v=(y-cy)/S-FY,b=null,bd=1e9;left().forEach(function(q){var d=Math.hypot(q.c[0]-u,q.c[1]-v);if(d<bd){bd=d;b=q}});return{q:b,d:bd,on:Math.hypot(u,v)<rF(Math.atan2(v,u))*1.18}}
function scr(q){return[cx+q.c[0]*S,cy+(q.c[1]+FY)*S]}
function send(q,m,x,y,r,k,sp,delay){q.res=true;q.m=m;q.sp=chip(q.p,m,q.seed,S*D);var f={q:q,b:B,x:x,y:y,r:r,k:k,a:sp,t:-(delay||0),d:380,r1:(q.seed%2?1:-1)*(.5+q.seed%1)};if(RM.matches){land(f);return}fly.push(f);wake()}
function land(f){var q=f.q,b=f.b;q.set=true;q.res=false;if(b.cv)press(b.g,q.sp,S*D,OX*S*D,(OY+FY)*S*D,5);glow.push({q:q,b:b,t:0});dirty=true;
  if(b!==B)return;if(b.sl.every(function(q){return q.set})){hazeOn(b);tell('Grouted. Now drag the damp cloth across it.');ui()}else count()}
function put(t){if(B.phase!=='set'){tell(B.phase==='haze'?'No gaps left. Drag the damp cloth across it.':'This one is finished. Start over or pick another word.');return}
  var l=left();if(!l.length)return;l.sort(function(a,b){return Math.hypot(a.c[0]-100,a.c[1]+20)-Math.hypot(b.c[0]-100,b.c[1]+20)});send(l[0],t.m,t.x,t.y,0,t.k,t.sp);t.s=0;wake()}
function pos(e){var b=bench.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}
function bound(p){var a=R.s,b=R.t,x0=a.x+20,y0=a.y+16,x1=max(a.x+a.w,b.x+b.w)-20,y1=max(a.y+a.h,b.y+b.h)-16;return[max(x0,min(x1,p[0])),max(y0,min(y1,p[1]))]}
tc.forEach(function(t){var st0=null;
  t.b.addEventListener('pointerdown',function(e){if(e.button)return;st0=[e.clientX,e.clientY];try{t.b.setPointerCapture(e.pointerId)}catch(_){}});
  t.b.addEventListener('pointermove',function(e){if(!st0)return;if(!drag&&Math.hypot(e.clientX-st0[0],e.clientY-st0[1])>6){if(B.phase!=='set'){st0=null;put(t);return}drag={t:t,x:t.x,y:t.y,vx:0,vy:0,r:0,k:t.k};t.s=0;t.moved=true}
    if(drag){var p=bound(pos(e));drag.px=p[0];drag.py=p[1]-(e.pointerType==='touch'?34:0);wake()}});
  function up(e){st0=null;if(!drag||drag.t!==t)return;var g=drag,n=near(g.px==null?g.x:g.px,g.py==null?g.y:g.py);drag=null;if(e.type==='pointerup'&&n.q&&n.on)send(n.q,t.m,g.x,g.y,g.r,g.k,t.sp);else fly.push({home:t,x:g.x,y:g.y,r:g.r,k:g.k,a:t.sp,t:0,d:320});wake()}
  t.b.addEventListener('pointerup',up);t.b.addEventListener('pointercancel',up);
  t.b.addEventListener('click',function(){if(t.moved){t.moved=false;return}put(t)})});
var lastM=0;spot.addEventListener('click',function(e){if(B.phase!=='set')return;var p=pos(e),n=near(p[0],p[1]);if(n.q&&n.d<70){var t=tc[lastM++%6];send(n.q,t.m,t.x,t.y,0,t.k,t.sp);t.s=0}});
// cloth
function kstart(e){if(e.button)return;if(B.phase!=='haze'){if(e.currentTarget===kl)tell(B.phase==='set'?'Fill the gaps first, then wipe.':'Already clean.');return}auto=null;kp.on=true;var p=pos(e);kp.tx=p[0];kp.ty=p[1];try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}kl.style.cursor='grabbing';wake()}
function kmove(e){if(!kp.on)return;var a=R.s,p=pos(e),lo=min(a.x,R.k.x);kp.tx=max(lo+30,min(a.x+a.w-30,p[0]));kp.ty=max(a.y+30,min(max(a.y+a.h,R.k.y+R.k.h)-30,p[1]));wake()}
function kend(){kp.on=false;kl.style.cursor='';wake()}
[kl,spot].forEach(function(el){el.addEventListener('pointerdown',kstart);el.addEventListener('pointermove',kmove);el.addEventListener('pointerup',kend);el.addEventListener('pointercancel',kend)});
function wipeAll(){if(B.phase!=='haze')return;if(RM.matches){B.hz=null;clean();dirty=true;wake();return}auto={t:0};wake()}
kl.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();if(B.phase==='haze')wipeAll();else tell(B.phase==='set'?'Fill the gaps first, then wipe.':'Already clean.')}});
go.addEventListener('click',function(){if(B.phase==='set'){var l=left().sort(function(a,b){return Math.hypot(a.c[0],a.c[1]*1.5)-Math.hypot(b.c[0],b.c[1]*1.5)});l.forEach(function(q,i){var t=tc[max(0,TM.indexOf(q.m))];send(q,q.m,t.x,t.y,0,t.k,t.sp,i*55)})}
  else if(B.phase==='haze')wipeAll();else{delete boards[word];fly=fly.filter(function(f){return f.b!==B});B=board(word);tell('Drag a chip onto a gap, or just tap one.');ui();dirty=true;wake()}});
document.querySelectorAll('[name=wd]').forEach(function(r){r.checked=r.value==='love';r.addEventListener('change',function(){auto=null;kp.on=false;fly.forEach(function(f){if(f.q)land(f)});fly=[];word=r.value;B=board(word);ui();if(B.phase==='set')count();else tell(B.phase==='haze'?'Drag the damp cloth across it.':'This one is finished.');dirty=true;wake()})});
bench.addEventListener('pointermove',function(e){if(e.pointerType!=='mouse')return;mouse=true;var p=pos(e);lt=[(p[0]-cx)/(480*S)*.8,(p[1]-cy)/(330*S)*.8]});
bench.addEventListener('pointerleave',function(){mouse=false});

// ---- frame
function eo(t){return 1-Math.pow(1-t,3)}
function sprite(sp,x,y,r,k,lift,al){X.save();X.globalAlpha=al==null?1:al;X.translate(x,y);X.rotate(r);X.shadowColor='rgba(6,14,18,'+(.55-.2*min(1,lift))+')';X.shadowBlur=(3+16*lift)*D;X.shadowOffsetX=(1.5+9*lift)*D;X.shadowOffsetY=(2+15*lift)*D;at(X,sp,0,0,k);X.restore()}
function frame(now){raf=0;var dt=Math.max(1,min(40,now-last||16));last=now;t0+=dt;var busy=false,i,f,oy=cy+FY*S,rm=RM.matches;
  if(!mouse&&!rm)lt=[sin(t0*.00042)*.62,cos(t0*.00031)*.42];lp[0]+=(lt[0]-lp[0])*.07;lp[1]+=(lt[1]-lp[1])*.07;
  X.setTransform(D,0,0,D,0,0);X.clearRect(0,0,W,HT);X.drawImage(B.cv,cx-OX*S,cy-OY*S,B.cv.width/D,B.cv.height/D);
  // light catching each chip at its own tilt
  if(sweep>=0){sweep+=dt/1500;busy=true;if(sweep>1)sweep=-1}
  var hz=B.phase==='haze'?.25:1,all=B.sl.concat(B.sc);X.fillStyle='#fff';
  for(i=0;i<all.length;i++){var q=all[i];if(q.set===false)continue;var a=0,gx=q.c[0]/420,gy=q.c[1]/280;if(!rm){var dx=lp[0]-gx*.7-q.tl[0]*.8,dy=lp[1]-gy*.7-q.tl[1]*.8;a=max(0,1-(dx*dx+dy*dy)/.2);a=a*a*(i<B.sl.length?.3:.16)*hz}
    if(sweep>=0){var w=1-abs(gx+gy*.35-(sweep*3.4-1.7))/.3;if(w>0)a=max(a,w*.62)}
    if(a>.012){X.globalAlpha=a;trace(X,q.p,cx,oy,S);X.fill()}}
  X.globalAlpha=1;
  for(i=glow.length;i--;){f=glow[i];f.t+=dt/460;if(f.t>=1||f.b!==B||rm){glow.splice(i,1);continue}busy=true;X.save();trace(X,f.q.p,cx,oy,S);X.clip();var gx0=cx+(f.q.c[0]-70+f.t*150)*S,gy0=oy+f.q.c[1]*S,lg=X.createLinearGradient(gx0-26*S,gy0-14*S,gx0+26*S,gy0+14*S);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,'rgba(255,255,255,.9)');lg.addColorStop(1,'rgba(255,255,255,0)');X.fillStyle=lg;X.fillRect(gx0-120*S,gy0-80*S,240*S,160*S);X.restore()}
  // where the chip will go
  if(drag){var n=near(drag.px||drag.x,drag.py||drag.y);if(n.q&&n.on){trace(X,n.q.p,cx,oy,S);X.fillStyle='rgba(255,255,255,.34)';X.fill();X.lineWidth=2.5;X.strokeStyle='#fff';X.stroke();drag.r+=(.22*sin(now*.006)-drag.r)*.1}}
  if(B.hz&&B.phase!=='set'){B.ha+=((B.phase==='haze'?1:0)-B.ha)*min(1,dt/170);if(B.ha<.01&&B.phase==='clear')B.hz=null;else{X.globalAlpha=B.ha;X.drawImage(B.hz,cx-OX*S,cy-OY*S,B.hz.width*2/D,B.hz.height*2/D);X.globalAlpha=1;if(B.ha<.99)busy=true}}
  tc.forEach(function(t){if(t.s<1&&!(drag&&drag.t===t)&&!t.back){t.s=rm?1:min(1,t.s+dt/260);busy=true}if(t.s>0)sprite(t.sp,t.x,t.y,(1-t.s)*.5,t.k*(.55+.45*eo(t.s)),.05,t.s)});
  // cloth
  if(auto){auto.t+=dt/1900;var u=auto.t;busy=true;if(u>=1){auto=null;if(B.phase==='haze')clean()}else{kp.tx=cx+sin(u*PI*7-PI/2)*330*S*(.62+.38*sin(u*PI));kp.ty=cy+(-215+430*u)*S}}
  var act=kp.on||auto,hx=act?kp.tx:kp.hx,hy=act?kp.ty:kp.hy,ox=kp.x,oyy=kp.y,e=1-Math.exp(-dt/(act?38:110));kp.x+=(hx-kp.x)*e;kp.y+=(hy-kp.y)*e;var vx=kp.x-ox,vy=kp.y-oyy;kp.rot+=(max(-.3,min(.3,vx*.02))-kp.rot)*.2;
  var tk=act?max(.62,230*S/R.k.w):1;kp.k+=(tk-kp.k)*.16;if(act)wipe(ox,oyy,kp.x,kp.y);if(act||abs(vx)+abs(vy)>.05||abs(kp.k-tk)>.004)busy=true;
  X.save();X.translate(kp.x,kp.y);X.rotate(kp.rot-.05);X.scale(kp.k*(1+min(.1,abs(vx)*.004)),kp.k*(1-min(.08,abs(vx)*.003)));var lf=act?.12:.2;X.shadowColor='rgba(3,16,20,.55)';X.shadowBlur=(6+14*lf)*D;X.shadowOffsetX=5*D;X.shadowOffsetY=7*D;X.drawImage(cloth,-R.k.w/2,-R.k.h/2,R.k.w,R.k.h);X.restore();
  // chips in the air
  for(i=fly.length;i--;){f=fly[i];f.t+=dt;busy=true;if(f.t<0)continue;var p=min(1,f.t/f.d),z=eo(p),up=sin(p*PI)*.7+(1-p)*.3;
    if(f.home){sprite(f.a,f.x+(f.home.x-f.x)*z,f.y+(f.home.y-f.y)*z,f.r*(1-z),f.k,up);if(p>=1){fly.splice(i,1);f.home.s=1}continue}
    if(f.b!==B){fly.splice(i,1);continue}var c=scr(f.q),x=f.x+(c[0]-f.x)*z,y=f.y+(c[1]-f.y)*z,kk=f.k+(S-f.k)*z,rr=f.r+f.r1*(1-z)*z*3*(p<1?1:0),m=st(.35,.7,p);
    if(m<1)sprite(f.a,x,y,rr,kk*(1+.25*up),up,1);if(m>0){X.save();X.globalAlpha=m;X.translate(x,y);X.rotate(rr);var g=kk*(1+.25*up);X.shadowColor='rgba(6,14,18,.5)';X.shadowBlur=(3+14*up)*D;X.shadowOffsetX=(1+8*up)*D;X.shadowOffsetY=(2+13*up)*D;X.drawImage(f.q.sp.c,(f.q.sp.x-f.q.c[0])*g,(f.q.sp.y-f.q.c[1])*g,f.q.sp.w*g,f.q.sp.h*g);X.restore()}
    if(p>=1){fly.splice(i,1);land(f)}}
  if(drag){busy=true;if(drag.px==null){drag.px=drag.x;drag.py=drag.y}drag.vx=(drag.vx+(drag.px-drag.x)*.22)*.66;drag.vy=(drag.vy+(drag.py-drag.y)*.22)*.66;drag.x+=drag.vx;drag.y+=drag.vy;drag.k+=(max(S*1.35,.62)-drag.k)*.16;drag.r+=(max(-.5,min(.5,drag.vx*.03))-drag.r)*.12;sprite(drag.t.sp,drag.x,drag.y,drag.r,drag.k,1)}
  dirty=false;if(seen&&(busy||!rm))raf=requestAnimationFrame(frame)}
function wake(){if(!raf&&seen&&B){last=performance.now();raf=requestAnimationFrame(frame)}}
new IntersectionObserver(function(e){seen=e[0].isIntersecting;if(seen)wake()}).observe(bench);

// ---- shelf tiles and the week, fired in the same glazes
function glaze(host,items,pad){var r=host.getBoundingClientRect(),d=min(devicePixelRatio||1,1.5),c=host.querySelector('canvas');if(!c){c=mk(1,1);c.setAttribute('aria-hidden','true');host.prepend(c)}
  c.width=(r.width+pad*2)*d;c.height=(r.height+pad*2)*d;c.style.width=r.width+pad*2+'px';c.style.height=r.height+pad*2+'px';var g=c.getContext('2d');
  items.forEach(function(t,i){var sp=chip(t.p.map(function(q){return[q[0]+pad,q[1]+pad]}),t.m,i*3.7+2,d,{b:t.b||13,r:4,wob:3.2,wf:.16,tilt:.05});g.save();g.shadowColor='rgba(14,28,32,.5)';g.shadowBlur=(t.up?18:7)*d;g.shadowOffsetX=(t.up?5:2)*d;g.shadowOffsetY=(t.up?10:4)*d;at(g,sp,0,0,d);g.restore()})}
var big={teal:'bigteal',verm:'bigverm',blue:'bigblue',cel:'cel',lilac:'lilac',white:'white'};
function wall(){var h=$('wall'),r=h.getBoundingClientRect();glaze(h,[].slice.call(h.querySelectorAll('li[data-t]')).map(function(li){var b=li.getBoundingClientRect(),cp=getComputedStyle(li).clipPath.match(/[\d.]+%\s+[\d.]+%/g);return{m:big[li.dataset.t],p:cp.map(function(s){var q=s.split(/\s+/);return[b.left-r.left+parseFloat(q[0])/100*b.width,b.top-r.top+parseFloat(q[1])/100*b.height]})}}),0);h.classList.add('lit')}
function week(){var h=$('week'),r=h.getBoundingClientRect(),q=rng(77),M=['bigteal','bigblue','bigteal','clay','clay','bigblue','bigteal'];glaze(h,[].slice.call(h.querySelectorAll('li')).map(function(li,i){var b=li.getBoundingClientRect(),x=b.left-r.left,y=b.top-r.top,j=function(){return q()*5-1},td=li.classList.contains('today')&&i!==3&&i!==4;return{m:td?'bigverm':M[i],up:td,b:14,p:[[x+j(),y+j()],[x+b.width-j(),y+j()],[x+b.width-j(),y+b.height-j()],[x+j(),y+b.height-j()]]}}),20)}
function once(el,fn){new IntersectionObserver(function(e,o){if(e[0].isIntersecting){o.disconnect();fn();el._on=true}},{rootMargin:'600px'}).observe(el)}

var lw=0,lh=0,rt;function start(){lw=innerWidth;lh=bench.clientHeight;build();ui();wake();once($('wall'),wall);once($('week'),week)}
addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(innerWidth===lw&&abs(bench.clientHeight-lh)<2)return;lw=innerWidth;lh=bench.clientHeight;fly.forEach(function(f){if(f.q)land(f)});fly=[];drag=null;build();wake();if($('wall')._on)wall();if($('week')._on)week()},160)});
Promise.race([Promise.all([document.fonts.load('800 40px Syne'),document.fonts.load('400 18px "Instrument Sans"')]),new Promise(function(r){setTimeout(r,900)})]).then(start,start);
})();
