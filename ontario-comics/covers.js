/* Five made-up covers, painted once each onto a 600 x 912 canvas. */
(function(){
var W=600,H=912,F='"Big Shoulders Display",Impact,sans-serif';
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
function P(c,pts,f){c.beginPath();pts.forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])});c.closePath();c.fillStyle=f;c.fill()}
function R(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function E(c,x,y,a,b,f,r){c.beginPath();c.ellipse(x,y,a,b,r||0,0,7);c.fillStyle=f;c.fill()}
function G(c,x0,y0,x1,y1,s){var g=c.createLinearGradient(x0,y0,x1,y1);s.forEach(function(k,i){Array.isArray(k)?g.addColorStop(k[0],k[1]):g.addColorStop(i/(s.length-1),k)});return g}
function L(c,x0,y0,x1,y1,w,f){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineWidth=w;c.strokeStyle=f;c.lineCap='round';c.stroke()}
/* text fitted to a width */
function T(c,s,x,y,w,f,al){c.font='900 100px '+F;var k=w/c.measureText(s).width;c.save();c.translate(x,y);c.scale(k,k);c.fillStyle=f;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(s,0,0);c.restore();return k*100}
function tree(c,x,y,a,l,w,r,f){if(l<9)return;var X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;L(c,x,y,X,Y,w,f);var n=r()>.72?3:2;for(var i=0;i<n;i++)tree(c,X,Y,a+(r()-.5)*1.35,l*(.68+r()*.16),w*.66,r,f)}
function man(c,x,y,h,f){ /* coat, hat, feet at x,y */
 var u=h/100;P(c,[[x-13*u,y-72*u],[x-7*u,y-80*u],[x+7*u,y-80*u],[x+13*u,y-72*u],[x+18*u,y-22*u],[x-18*u,y-22*u]],f);R(c,x-10*u,y-24*u,8*u,24*u,f);R(c,x+3*u,y-24*u,8*u,24*u,f);E(c,x,y-87*u,7*u,8.5*u,f);R(c,x-13*u,y-93*u,26*u,3.4*u,f);R(c,x-8*u,y-102*u,16*u,10*u,f)}
/* point on a wall seen at an angle: u along, v up; x0/x1 ends with their top and bottom */
function wall(x0,t0,b0,x1,t1,b1){return function(u,v){var x=x0+(x1-x0)*u,t=t0+(t1-t0)*u,b=b0+(b1-b0)*u;return[x,t+(b-t)*v]}}
function Q(c,w,u0,v0,u1,v1,f){P(c,[w(u0,v0),w(u1,v0),w(u1,v1),w(u0,v1)],f)}

function corner(c){
 R(c,0,0,W,H,G(c,0,0,0,700,['#0b1738','#16357a','#3f6fb8','#f0a45c']));
 E(c,456,356,122,122,'#ffe9b0');E(c,456,356,122,122,G(c,340,240,570,470,['rgba(255,255,255,.5)','rgba(240,170,80,.35)']));
 var r=rng(77),i;tree(c,512,690,-1.62,118,19,r,'#0a1026');
 /* street */
 R(c,0,640,W,272,G(c,0,640,0,912,['#4b3f58','#1a1c38','#0a0f26']));
 var L1=wall(212,300,720,-60,372,664),Rw=wall(212,300,720,470,416,664),j;
 Q(c,L1,0,0,1,1,G(c,212,0,0,0,['#7d2a26','#3b1220']));
 for(j=0;j<26;j++)for(i=0;i<9;i++){var u=(i+(j%2)*.5)/9.5;Q(c,L1,u,j/26+.004,u+.098,j/26+.032,r()>.5?'rgba(255,160,120,.10)':'rgba(10,0,20,.20)')}
 Q(c,Rw,0,0,1,.47,G(c,212,0,470,0,['#fdf6e6','#c7c5d6']));Q(c,Rw,0,.47,1,1,G(c,212,0,470,0,['#2f6bc4','#153468']));
 for(i=0;i<4;i++){Q(c,Rw,.30+i*.2,-.03,.345+i*.2,1,'rgba(255,255,255,.22)');Q(c,Rw,.345+i*.2,0,.365+i*.2,1,'rgba(8,16,50,.35)')}
 Q(c,Rw,0,-.035,1,.02,'#8f1b22');Q(c,L1,0,-.035,1,.02,'#5e0f1a');
 /* door with light */
 Q(c,Rw,.07,.52,.25,.985,'#0a1026');Q(c,Rw,.09,.55,.23,.985,G(c,0,500,0,720,['#fff3bf','#ffc64a']));Q(c,Rw,.155,.55,.165,.985,'#7a4a10');Q(c,Rw,.05,.47,.27,.54,'#d3222a');
 for(i=0;i<3;i++)Q(c,Rw,.42+i*.2,.6,.52+i*.2,.76,'#ffd97a');
 P(c,[[228,716],[262,712],[430,912],[150,912]],'rgba(255,205,96,.42)');
 /* sign hung off the corner */
 P(c,[[150,392],[352,418],[352,506],[150,488]],'#a3121b');P(c,[[158,401],[344,425],[344,498],[158,480]],'#fff8e8');
 c.save();c.transform(1,.128,0,1,166,470);T(c,'COMICS',0,0,170,'#d3222a');c.restore();
 /* posts, man, long shadow */
 [[318,742],[398,722]].forEach(function(p){R(c,p[0],p[1]-62,17,66,'#ffcf33');R(c,p[0]+11,p[1]-62,6,66,'#b9851b');E(c,p[0]+8.5,p[1]-62,8.5,5,'#ffe27d')});
 P(c,[[196,816],[222,816],[120,912],[40,912]],'rgba(3,6,20,.7)');man(c,209,820,178,'#070b1d');
 for(i=0;i<46;i++)R(c,r()*W,742+r()*170,20+r()*70,1.6,'rgba(255,214,140,'+(r()*.22)+')');
 T(c,'THE CORNER OF',36,96,330,'#ffd23e');T(c,'ONTARIO STREET',34,214,532,'#fff8e8');
}
function strip(c){
 R(c,0,0,W,H,'#0b1210');var vx=316,vy=470,i,s,k,r=rng(5);
 function pt(x,z){return vx+(x-vx)*z} function py(y,z){return vy+(y-vy)*z}
 P(c,[[-300,980],[920,980],[vx+20,vy+20],[vx-20,vy+20]],G(c,0,490,0,912,['#eafc9a','#c6f03f','#a7d32a']));
 /* shelves of thin books, both sides */
 for(s=-1;s<=1;s+=2){var X=s<0?-160:790;
  P(c,[[X,-60],[pt(X,.07),py(-60,.07)],[pt(X,.07),py(1000,.07)],[X,1000]],s<0?'#13382c':'#0e2b24');
  for(k=0;k<6;k++){var z=1.25;while(z>.09){var z2=z*(.945-r()*.03),y0=40+k*150,col=['#c6f03f','#f4f7df','#2c7a5a','#e8502f','#0b1210','#f4f7df','#1d5a45'][r()*7|0],hh=.2+r()*.14;
   P(c,[[pt(X,z),py(y0+130*hh,z)],[pt(X,z2),py(y0+130*hh,z2)],[pt(X,z2),py(y0+128,z2)],[pt(X,z),py(y0+128,z)]],col);z=z2}
   P(c,[[pt(X,1.3),py(y0+128,1.3)],[pt(X,.08),py(y0+128,.08)],[pt(X,.08),py(y0+142,.08)],[pt(X,1.3),py(y0+142,1.3)]],'#050807')}}
 /* tubes */
 [[1.3,.78],[.7,.46],[.42,.3],[.27,.2],[.18,.14]].forEach(function(z){[[230,262],[290,322],[-0,0]].slice(0,2).forEach(function(x){P(c,[[pt(x[0],z[0]),py(-40,z[0])],[pt(x[1],z[0]),py(-40,z[0])],[pt(x[1],z[1]),py(-40,z[1])],[pt(x[0],z[1]),py(-40,z[1])]],'#fbffe8')});
  P(c,[[pt(262,z[0]),py(-52,z[0])],[pt(290,z[0]),py(-52,z[0])],[pt(290,z[1]),py(-52,z[1])],[pt(262,z[1]),py(-52,z[1])]],'#7f948a')});
 E(c,vx,vy+8,30,38,'#fbffe8');
 P(c,[[vx-9,548],[vx+11,548],[vx+66,770],[vx-96,770]],'#1c3d10');man(c,vx,552,92,'#0b1210');
 R(c,0,706,W,206,'#c6f03f');P(c,[[0,706],[600,682],[600,712],[0,712]],'#c6f03f');
 T(c,'STRIP LIGHT',30,884,540,'#0b1210');
}
function cardman(c){
 R(c,0,0,W,H,G(c,0,0,0,800,['#ff4f2e','#ff8a35','#ffc65a','#ffe6a3']));var r=rng(31),i,j;
 E(c,420,440,150,150,'#fff0bd');
 for(i=0;i<5;i++)R(c,-20+i*30,330+i*46,260-i*20,7,'rgba(255,240,190,.5)');
 function box(x,y,w,h,d,f){P(c,[[x,y],[x+w,y],[x+w+d,y-d*.6],[x+d,y-d*.6]],'#e9bd84');P(c,[[x+w,y],[x+w+d,y-d*.6],[x+w+d,y+h-d*.6],[x+w,y+h]],'#6e421d');R(c,x,y,w,h,f||G(c,x,y,x+w*.4,y+h,['#cf9d62','#a87340']));
  for(var k=0;k<w;k+=6)R(c,x+k,y,1.4,h,'rgba(90,50,14,.13)')}
 c.save();c.translate(20,0);
 /* far leg, near leg */
 box(300,640,88,220,24);box(158,664,96,210,26);
 /* far arm raised */
 c.save();c.translate(430,470);c.rotate(-.9);box(0,-30,170,60,18);box(160,-46,70,86,20);c.restore();
 box(140,420,280,256,50);R(c,262,420,40,256,'rgba(247,222,170,.75)');
 c.save();c.translate(142,466);c.rotate(1.15);box(0,-30,186,60,18);box(176,-46,74,86,20);c.restore();
 box(196,280,180,132,38);R(c,224,322,44,20,'#1d0f16');R(c,304,322,44,20,'#1d0f16');R(c,230,326,20,12,'#ffe25a');R(c,310,326,20,12,'#ffe25a');R(c,244,370,84,12,'#1d0f16');
 P(c,[[196,280],[150,240],[250,236],[286,280]],'#d9a96c');P(c,[[376,280],[430,226],[330,226],[290,280]],'#b98048');
 [[186,1],[352,1]].forEach(function(a){var x=a[0];P(c,[[x,500],[x+26,532],[x+10,532],[x+10,590],[x-10,590],[x-10,532],[x-26,532]],'#43210f')});R(c,158,604,56,8,'#43210f');R(c,324,604,56,8,'#43210f');
 c.restore();
 /* rowhouse roofs in front */
 for(i=0;i<7;i++){var x=-24+i*92,y=742+(i%3)*14,f=['#4a1639','#5c1d42','#3a1132'][i%3];R(c,x,y,92,180,f);R(c,x-3,y-10,98,14,'#2a0b26');R(c,x+68,y-46,16,40,'#2a0b26');for(j=0;j<2;j++){R(c,x+16+j*36,y+34,22,38,(i+j)%3?'#ffc65a':'#240a22');R(c,x+16+j*36,y+100,22,38,(i*j)%2?'#ffc65a':'#240a22')}}
 for(i=0;i<3;i++){c.beginPath();c.moveTo(0,700+i*12);c.quadraticCurveTo(330,760+i*12,600,676+i*12);c.lineWidth=2.4;c.strokeStyle='#2a0b26';c.stroke()}
 R(c,556,640,12,280,'#2a0b26');R(c,524,668,76,8,'#2a0b26');
 T(c,'THIS END UP',32,156,456,'#2a0b26');
}
function diver(c){
 R(c,0,0,W,H,G(c,0,0,0,912,['#7fe0d0','#1fa7a4','#0b5f73','#062c42']));var r=rng(99),i,k;
 for(i=0;i<6;i++){c.save();c.globalAlpha=.13;P(c,[[60+i*95,-10],[110+i*95,-10],[20+i*130,760],[-120+i*130,760]],'#e8fff2');c.restore()}
 /* drifting pages */
 for(i=0;i<17;i++){var x=r()*640-20,y=240+r()*430,s=.5+r()*.9;if(x>150&&x<440)continue;c.save();c.translate(x,y);c.rotate(r()*6);c.transform(1,.25,-.35,1,0,0);R(c,-19*s,-28*s,38*s,56*s,['#fff6df','#ffb199','#f7f0d8'][i%3]);R(c,-14*s,-22*s,28*s,26*s,['#ff6b4a','#0b5f73','#f2b632'][i%3]);R(c,-14*s,8*s,28*s,3*s,'#0b5f73');R(c,-14*s,15*s,18*s,3*s,'#0b5f73');c.restore()}
 /* reef of longboxes */
 [[-40,770,190,90],[118,816,210,110],[330,790,190,130],[498,744,160,180],[-20,850,170,80],[70,700,120,72],[540,676,90,70]].forEach(function(b,i){var x=b[0],y=b[1],w=b[2],h=b[3];P(c,[[x,y],[x+w,y],[x+w-18,y-26],[x+18,y-26]],'#0a4256');for(k=0;k<w-44;k+=7)R(c,x+22+k,y-34-r()*9,4.5,34,['#fff6df','#ff8d6e','#9be4d6','#f2b632'][r()*4|0]);R(c,x,y,w,h,G(c,0,y,0,y+h,['#e6f4ea','#69aeb0']));R(c,x,y,w,6,'#fff');c.beginPath();c.roundRect(x+w/2-22,y+24,44,13,7);c.fillStyle='#06303f';c.fill()});
 /* hose */
 c.beginPath();c.moveTo(318,330);c.bezierCurveTo(440,250,520,330,470,200);c.bezierCurveTo(440,120,520,60,500,-10);c.lineWidth=13;c.strokeStyle='#7c2519';c.stroke();c.lineWidth=6;c.strokeStyle='#ff6b4a';c.stroke();
 /* diver */
 c.save();c.translate(300,500);c.rotate(-.1);
 var suit=G(c,-90,0,90,0,['#ffd9b0','#f28a52','#a83c25']);
 c.lineCap='round';function limb(p,w){c.beginPath();c.moveTo(p[0],p[1]);c.quadraticCurveTo(p[2],p[3],p[4],p[5]);c.lineWidth=w;c.strokeStyle='#5e1d18';c.stroke();c.lineWidth=w-9;c.strokeStyle=suit;c.stroke()}
 limb([-26,100,-62,170,-34,242],62);limb([32,100,66,150,86,214],62);
 P(c,[[-66,236],[-2,236],[4,274],[-88,274]],'#33241d');P(c,[[56,218],[116,196],[140,226],[66,256]],'#33241d');
 limb([-62,-20,-134,10,-128,92],52);limb([62,-20,128,-30,150,-104],52);
 E(c,-128,104,24,26,'#5e1d18');E(c,152,-116,24,26,'#5e1d18');
 c.beginPath();c.roundRect(-74,-46,148,172,40);c.fillStyle='#5e1d18';c.fill();c.beginPath();c.roundRect(-69,-41,138,162,36);c.fillStyle=suit;c.fill();
 R(c,-70,64,140,22,'#33241d');R(c,-16,60,32,30,'#f2b632');
 P(c,[[-80,-34],[-56,-66],[56,-66],[80,-34],[52,-8],[-52,-8]],'#8a5a12');P(c,[[-72,-36],[-52,-60],[52,-60],[72,-36],[48,-14],[-48,-14]],G(c,-70,0,70,0,['#ffeaa0','#e2a52c','#8a5a12']));
 E(c,0,-122,78,76,'#6e4408');E(c,0,-124,73,71,G(c,-60,-180,60,-60,['#fff3bd','#eab33a','#935f10']));
 E(c,0,-116,45,45,'#6e4408');E(c,0,-116,37,37,G(c,-20,-150,20,-80,['#0c5668','#03202e']));E(c,-13,-130,10,15,'rgba(255,255,255,.75)',.6);L(c,-37,-116,37,-116,5,'#935f10');L(c,0,-153,0,-79,5,'#935f10');E(c,-70,-120,10,20,'#6e4408');E(c,70,-120,10,20,'#6e4408');
 /* the find */
 c.save();c.translate(158,-150);c.rotate(.3);R(c,-34,-50,68,100,'#fff6df');R(c,-29,-45,58,90,'#d3222a');E(c,0,8,20,20,'#ffd23e');R(c,-22,-38,44,12,'#fff6df');c.restore();
 c.restore();
 for(i=0;i<12;i++){var b=4+r()*13,bx=196+r()*50-i*3,by=330-i*13;c.beginPath();c.arc(bx,by,b,0,7);c.lineWidth=2.5;c.strokeStyle='rgba(235,255,248,.85)';c.stroke()}
 T(c,'THE BACK ISSUE',34,92,340,'#062c42');T(c,'DIVER',32,238,300,'#fff6df');
}
function rocket(c){
 R(c,0,0,W,H,G(c,0,0,0,900,['#ffbe1a','#ffd451','#fff0b6']));var r=rng(12),i,j;
 function cloud(x,y,s,f){[[0,0,60],[-56,18,44],[58,16,48],[-104,34,28],[108,34,30]].forEach(function(k){E(c,x+k[0]*s,y+k[1]*s,k[2]*s,k[2]*s*.86,f)})}
 cloud(92,360,.55,'#fff');cloud(524,300,.62,'#fff');cloud(516,540,.42,'#fff');
 function house(x,y,w,h,br,tr,on){
  R(c,x,y,w,h,br);for(j=0;j<h/13;j++)for(i=0;i<w/24;i++){var bx=x+i*24+(j%2)*12;if(bx+22<x+w)R(c,bx,y+j*13,22,11,r()>.5?'rgba(255,190,150,.13)':'rgba(40,0,20,.13)')}
  R(c,x-9,y-22,w+18,26,tr);R(c,x-14,y-30,w+28,10,tr);for(i=0;i<w/18;i++)R(c,x+4+i*18,y-6,7,12,tr);
  var ww=w*.24,wh=h*.2;[[.14,.1],[.62,.1],[.62,.55]].forEach(function(p){var X=x+w*p[0],Y=y+h*p[1]+8;R(c,X-6,Y-8,ww+12,wh+16,'#fff7e2');R(c,X,Y,ww,wh,on?'#ffe25a':'#24204f');P(c,[[X,Y],[X+ww*.45,Y],[X,Y+wh*.8]],on?'#fff7e2':'#4b437f');P(c,[[X+ww,Y],[X+ww*.55,Y],[X+ww,Y+wh*.8]],on?'#fff7e2':'#4b437f');R(c,X,Y+wh/2-2,ww,4,'#fff7e2')});
  R(c,x+w*.1,y+h*.52,w*.32,h*.4,'#fff7e2');R(c,x+w*.135,y+h*.56,w*.25,h*.36,'#1f4f96');R(c,x+w*.17,y+h*.6,w*.18,h*.12,'#ffe25a');E(c,x+w*.35,y+h*.77,3.5,3.5,'#ffe25a');
  [0,1,2].forEach(function(k){R(c,x+w*(.07-k*.02),y+h*(.92+k*.027),w*(.38+k*.04),h*.03,k%2?'#d9d2c6':'#fff')})}
 /* the row left behind */
 for(i=0;i<6;i++){if(i==2||i==3)continue;house(-66+i*122+(i>3?12:0),704+(i%2)*10,118,230,['#7b2450','#5b2a6b','#a23350'][i%3],'#24204f',0)}
 /* plume */
 var cols=['#24204f','#f0567a','#ff9fb0','#fff'];cols.forEach(function(f,k){var q=1-k*.2;for(var n=0;n<9;n++){var y=640+n*34,sp=(20+n*n*2.9)*q;E(c,300-sp,y+k*7,(40+n*7)*q,(36+n*5)*q,f);E(c,300+sp,y+k*7,(40+n*7)*q,(36+n*5)*q,f);E(c,300,y+k*5,(46+n*6)*q,46*q,f)}});
 P(c,[[238,612],[362,612],[330,716],[300,772],[270,716]],'#ff4a1f');P(c,[[258,612],[342,612],[318,690],[300,728],[282,690]],'#ffe25a');
 c.save();c.translate(300,440);c.rotate(.07);c.translate(-300,-440);
 P(c,[[206,560],[156,640],[206,622]],'#24204f');P(c,[[394,560],[444,640],[394,622]],'#24204f');
 R(c,336,250,26,60,'#7a1c2c');R(c,330,244,38,12,'#24204f');R(c,382,300,14,322,'#7a1c2c');
 house(206,300,182,320,G(c,206,0,388,0,['#e0483a','#b92a30']),'#24204f',1);
 c.restore();
 for(i=0;i<7;i++){var a=[[150,500],[470,480],[130,610],[486,626],[176,400],[440,390],[110,540]][i];L(c,a[0],a[1],a[0]-3,a[1]+34,5,'#24204f')}
 T(c,'ROWHOUSE',30,122,360,'#24204f');T(c,'ROCKET',28,226,330,'#d3222a');
}
window.COVERS=[{t:'The Corner of Ontario Street',tab:'CORNER',slot:.34,p:corner},{t:'Rowhouse Rocket',tab:'ROWHOUSE',slot:.62,p:rocket},{t:'The Back Issue Diver',tab:'BACK ISSUE',slot:.2,p:diver},{t:'Strip Light',tab:'STRIP LIGHT',slot:.76,p:strip},{t:'This End Up',tab:'THIS END UP',slot:.48,p:cardman}];
window.paintCover=function(i){
 var k=COVERS[i];if(k.cv)return k.cv;var cv=document.createElement('canvas');cv.width=W;cv.height=H;var c=cv.getContext('2d');k.p(c);
 /* paper grain, issue corner, spine and staples */
 var r=rng(3+i);for(var n=0;n<5200;n++){c.fillStyle=r()>.5?'rgba(255,255,255,.055)':'rgba(0,0,0,.055)';c.fillRect(r()*W,r()*H,2,2)}
 R(c,506,22,72,72,'#fff8e8');R(c,510,26,64,64,'#16181b');c.fillStyle='#fff8e8';c.textAlign='center';c.font='900 14px '+F;c.fillText('ONTARIO',542,43);c.font='900 42px '+F;c.fillText(String(i+1),542,83);
 R(c,0,0,26,H,G(c,0,0,26,0,['rgba(0,0,0,.34)','rgba(255,255,255,.2)','rgba(0,0,0,.12)','rgba(0,0,0,0)']));
 R(c,W-6,0,6,H,'rgba(0,0,0,.14)');
 return k.cv=cv};
})();
