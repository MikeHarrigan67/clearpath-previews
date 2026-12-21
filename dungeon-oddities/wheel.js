// The lens wheel. A brass and black enamel disc carries eight lens cells past a fixed collar.
// Lenses come in pairs: one of each pair is ground wrong, the other is right.
// The metal is lit from the upper left and the light stays put while the disc turns.
(function(){
  var TAU=Math.PI*2, STEP=TAU/8;
  var cv=document.getElementById('wheel'), g=cv.getContext('2d'), exam=document.getElementById('exam');
  var said=document.getElementById('said'), keys=[].slice.call(document.querySelectorAll('[data-slot]')), next=document.querySelector('[data-next]');
  var calm=matchMedia('(prefers-reduced-motion:reduce)');

  // blur [x,y] in px on a 400px lens, turn = angle of the blur, ghost = second image offset,
  // fringe = colour separation at the edge, tint = glass colour, duo = red/green test glass
  var VIEWS=[
    {img:'wall',right:1, bad:{blur:[24,24],fringe:.012},
      no:'One. Colored lights, possibly a building. Try the other.',
      yes:'Two. The optometrist’s sign, above a cabinet of old medicine bottles. He is not in.'},
    {img:'witch',right:0, bad:{blur:[1.4,1.4],ghost:[62,16],fringe:.01},
      no:'Two. Now there are two of her. Nobody needs two of her. Try the other.',
      yes:'One. A lady in a velvet hat, delighted that you can see her.'},
    {img:'nerves',right:1, bad:{blur:[9,9],duo:1},
      no:'One. That is the red and green glass. It has helped no one here. Try the other.',
      yes:'Two. An old Postum poster about nerves, one spare hand, and a jar marked Ext. Opii.'},
    {img:'plates',right:1, bad:{blur:[1.2,30],turn:.18,fringe:.008},
      no:'One. Astigmatism, or somebody dropped the china. Try the other.',
      yes:'Two. A dinner plate that says Home Sweet Haunted Home.'},
    {img:'skulls',right:0, bad:{blur:[15,15],tint:'#5f86d8',fringe:.022},
      no:'Two. Everything is blue and nothing is clear. Try the other.',
      yes:'One. Three skulls and a jaw. Two are framed, one is under glass, one is just sitting there.'},
    {img:'deer',right:1, bad:{blur:[26,2],turn:-.5,ghost:[-34,30],tint:'#d9b36a'},
      no:'One. Too many antlers. Try the other.',
      yes:'Two. A deer, looking just past your shoulder. That is the end of the exam. The rest has to be seen in person.'}
  ];
  var COUNT=VIEWS.length*2;
  function lensAt(i){var n=((i%COUNT)+COUNT)%COUNT,v=VIEWS[n>>1],s=n%2;return {n:n,view:v,slot:s,good:s===v.right}}

  /* ---------- geometry ---------- */
  var W,H,dpr,r,ro,R,axis,home,rim,cx,cy; // home = angle, seen from the axis, where the collar sits
  var base,collar;                        // pre-lit metal, drawn once per resize
  function layout(){
    W=exam.clientWidth;H=exam.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=W*dpr;cv.height=H*dpr;
    var phone=W<=860, panel=document.querySelector('.panel');
    if(phone){
      var chart=document.querySelector('.chart'), top=chart.offsetTop+chart.offsetHeight, ph=panel.offsetHeight||210;
      var room=H-ph-14-top;                                     // height left between the chart and the panel
      r=Math.min(158,W*.36,(room+10)/2-31);ro=r+17;
      cx=W/2;cy=top+room/2-1;home=-Math.PI/2;
      exam.style.setProperty('--px','50%');exam.style.setProperty('--pw',Math.min(W-28,460)+'px');exam.style.setProperty('--py',(H-ph-14)+'px');
    }else{
      r=Math.min(236,H*.247,W*.158);ro=r+27;
      cx=W*.6;cy=Math.max(ro+44,H*.375);home=Math.PI;
      exam.style.setProperty('--px',cx+'px');exam.style.setProperty('--pw',Math.min(470,W*.36)+'px');
      exam.style.setProperty('--py',Math.min(H-218,cy+ro+34)+'px');
    }
    R=(2*ro+(phone?16:34))/(2*Math.sin(STEP/2));
    rim=R+ro+(phone?24:46);
    axis={x:cx-Math.cos(home)*R,y:cy-Math.sin(home)*R};
    base=sheet(drawDisc);collar=sheet(drawCollar);
    cache={};paint();
  }
  function sheet(fn){var c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;var x=c.getContext('2d');x.scale(dpr,dpr);fn(x);return c}

  /* ---------- metal ---------- */
  function conic(x,px,py,stops,turn){var c=x.createConicGradient(turn||0,px,py);stops.forEach(function(s){c.addColorStop(s[0],s[1])});return c}
  // turned brass: narrow highlights where the lathe grooves face the light
  var BRASS=[[0,'#8a6428'],[.06,'#c79d4f'],[.11,'#6e4d1b'],[.2,'#8f6a2c'],[.3,'#4a3210'],[.4,'#8d682b'],[.5,'#b98f45'],[.57,'#e9cb85'],[.62,'#fff3cb'],[.66,'#e2bd6f'],[.74,'#8c662a'],[.83,'#c39a4c'],[.88,'#f0d596'],[.93,'#a57d38'],[1,'#8a6428']];
  var BRASS_IN=[[0,'#c9a256'],[.08,'#f6dfa4'],[.14,'#d2aa5b'],[.26,'#94702f'],[.4,'#a98240'],[.52,'#5a3f16'],[.64,'#3c280b'],[.78,'#644818'],[.92,'#a27a36'],[1,'#c9a256']];
  var ENAMEL=[[0,'#0d110f'],[.1,'#1f2623'],[.17,'#0c100e'],[.38,'#090c0b'],[.5,'#141a17'],[.585,'#323b36'],[.625,'#59645d'],[.66,'#2c3430'],[.76,'#0f1412'],[.88,'#222a26'],[.94,'#0f1311'],[1,'#0d110f']];
  function ring(x,px,py,a,b,fill){x.beginPath();x.arc(px,py,a,0,TAU);x.arc(px,py,b,0,TAU,true);x.fillStyle=fill;x.fill()}
  function circle(x,px,py,a,color,w){x.beginPath();x.arc(px,py,a,0,TAU);x.lineWidth=w;x.strokeStyle=color;x.stroke()}
  function grooves(x,px,py,a,b,gap){for(var q=a;q<b;q+=gap){circle(x,px,py,q,'rgba(40,24,4,.26)',.5);circle(x,px,py,q+.6,'rgba(255,240,200,.16)',.5)}}

  function drawDisc(x){
    var a=axis;
    x.save();x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=60*dpr;x.shadowOffsetX=-10*dpr;x.shadowOffsetY=18*dpr;
    x.beginPath();x.arc(a.x,a.y,rim-2,0,TAU);x.fillStyle='#000';x.fill();x.restore();
    ring(x,a.x,a.y,rim,rim-17,conic(x,a.x,a.y,BRASS));                          // rim, knurled in paint()
    ring(x,a.x,a.y,rim-17,rim-20,'#1c1206');
    x.beginPath();x.arc(a.x,a.y,rim-20,0,TAU);x.fillStyle=conic(x,a.x,a.y,ENAMEL);x.fill();
    // soft window light pooled on the enamel
    var l=x.createRadialGradient(cx-ro*.7,cy-ro*1.25,10,cx-ro*.7,cy-ro*1.25,ro*2.4);
    l.addColorStop(0,'rgba(196,222,204,.2)');l.addColorStop(1,'rgba(196,222,204,0)');
    x.save();x.beginPath();x.arc(a.x,a.y,rim-20,0,TAU);x.clip();x.fillStyle=l;x.fillRect(0,0,W,H);x.restore();
    ring(x,a.x,a.y,rim-26,rim-29,conic(x,a.x,a.y,BRASS));                       // brass inlay lines
    circle(x,a.x,a.y,rim-29.5,'rgba(0,0,0,.8)',1);
    var inner=R-ro-14; ring(x,a.x,a.y,inner,inner-9,conic(x,a.x,a.y,BRASS));grooves(x,a.x,a.y,inner-8,inner-1,2);
    circle(x,a.x,a.y,inner+.8,'rgba(0,0,0,.8)',1.6);
    for(var q=30;q<inner-160;q+=5)circle(x,a.x,a.y,q,'rgba(210,225,214,.028)',1); // lathe marks on the hub plate
  }

  // the fixed collar in front of the chosen lens, engraved like a trial frame
  function drawCollar(x){
    var phone=W<=860, i=ro-4, o=ro+(phone?15:27);
    x.save();x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=26*dpr;x.shadowOffsetX=5*dpr;x.shadowOffsetY=13*dpr;
    // bracket and thumb screws sit behind the ring
    [[-2.45,1],[-.7,1]].forEach(function(k){knob(x,cx+Math.cos(k[0])*(o+3),cy+Math.sin(k[0])*(o+3),k[0],phone?.62:1)});
    x.beginPath();x.arc(cx,cy,o,0,TAU);x.arc(cx,cy,i,0,TAU,true);x.fillStyle='#0b0e0c';x.fill();x.restore();
    ring(x,cx,cy,o,i,conic(x,cx,cy,ENAMEL));
    ring(x,cx,cy,o,o-4,conic(x,cx,cy,BRASS));circle(x,cx,cy,o-4.5,'rgba(0,0,0,.85)',1);
    ring(x,cx,cy,i+4,i,conic(x,cx,cy,BRASS_IN));circle(x,cx,cy,i+4.6,'rgba(0,0,0,.75)',1);
    // inner lip shadow falling on the lens cell
    var s=x.createRadialGradient(cx-3,cy-5,i-13,cx,cy,i);s.addColorStop(0,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.6)');
    x.beginPath();x.arc(cx,cy,i,0,TAU);x.arc(cx,cy,i-14,0,TAU,true);x.fillStyle=s;x.fill();
    // axis scale
    for(var d=0;d<360;d+=phone?10:5){
      var t=-d*Math.PI/180, long=d%30===0, a=o-6.5, b=a-(long?7:d%10===0?5:3);
      x.beginPath();x.moveTo(cx+Math.cos(t)*a,cy+Math.sin(t)*a);x.lineTo(cx+Math.cos(t)*b,cy+Math.sin(t)*b);
      x.lineWidth=long?1.5:.8;x.strokeStyle='rgba(232,226,204,.85)';x.stroke();
      if(long&&!phone){x.save();x.translate(cx+Math.cos(t)*(i+9.6),cy+Math.sin(t)*(i+9.6));x.rotate(t+Math.PI/2);x.fillStyle='#e4dfcb';x.font='500 10px Rokkitt';x.textAlign='center';x.textBaseline='middle';x.fillText(d%180||(d?180:0),0,0);x.restore()}
    }
  }
  function knob(x,px,py,t,k){
    x.save();x.translate(px,py);x.rotate(t);x.scale(k,k);
    var q=x.createLinearGradient(0,-13,0,13);[[0,'#5b4016'],[.22,'#d9b364'],[.36,'#fff0c4'],[.5,'#c2984a'],[.8,'#5e4318'],[1,'#2e1f09']].forEach(function(s){q.addColorStop(s[0],s[1])});
    x.fillStyle=q;x.fillRect(-8,-5,14,10);
    x.beginPath();x.roundRect(5,-13,20,26,2.5);x.fill();x.shadowColor='transparent';
    for(var y=-12;y<13;y+=2.6){x.fillStyle='rgba(30,18,2,.5)';x.fillRect(7,y,16,1);x.fillStyle='rgba(255,240,200,.25)';x.fillRect(7,y+1,16,.6)}
    x.restore();
  }

  function cell(px,py,spin,lens,active,off){
    // brass cell: outer face lit from the upper left, inner bevel lit the other way round
    g.save();g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=14*dpr;g.shadowOffsetX=3*dpr;g.shadowOffsetY=7*dpr;
    g.beginPath();g.arc(px,py,ro,0,TAU);g.fillStyle='#20160a';g.fill();g.restore();
    ring(g,px,py,ro,r+9,conic(g,px,py,BRASS));grooves(g,px,py,r+11,ro-3,2.2);
    circle(g,px,py,ro-.7,'rgba(255,240,205,.35)',1);
    ring(g,px,py,r+9,r+6,'#120b03');
    ring(g,px,py,r+6,r-1,conic(g,px,py,BRASS_IN));
    // two spanner slots in the retaining ring turn with the disc
    [0,Math.PI].forEach(function(h){g.save();g.translate(px,py);g.rotate(spin+h+.6);g.fillStyle='#150d04';g.fillRect(r+10,-4,(ro-r)*.42,8);g.fillStyle='rgba(255,238,196,.55)';g.fillRect(r+10,4,(ro-r)*.42,1);g.restore()});
    // glass
    g.save();g.beginPath();g.arc(px,py,r,0,TAU);g.clip();g.fillStyle='#0a0f0c';g.fillRect(px-r,py-r,2*r,2*r);
    var pic=look(lens,off);if(pic)g.drawImage(pic,px-r,py-r,2*r,2*r);
    var e=g.createRadialGradient(px+2,py+4,r*.8,px,py,r);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(.8,'rgba(0,0,0,.18)');e.addColorStop(1,'rgba(0,0,0,.72)');
    g.fillStyle=e;g.fillRect(px-r,py-r,2*r,2*r);
    // coating: a thin crescent of reflected light, and a green one opposite
    g.globalCompositeOperation='screen';
    crescent(px,py,-2.3,'rgba(214,226,255,',.42);crescent(px,py,.86,'rgba(120,220,170,',.2);
    g.restore();
  }
  function crescent(px,py,t,color,a){
    var ox=px-Math.cos(t)*r*.11,oy=py-Math.sin(t)*r*.11;
    g.save();g.beginPath();g.arc(px,py,r-3,0,TAU);g.arc(ox,oy,r*.955,0,TAU,true);
    var q=g.createLinearGradient(px+Math.cos(t)*r,py+Math.sin(t)*r,px+Math.cos(t)*r*.3,py+Math.sin(t)*r*.3);
    q.addColorStop(0,color+a+')');q.addColorStop(1,color+'0)');g.fillStyle=q;g.fill('evenodd');g.restore();
  }

  /* ---------- optics ---------- */
  // Real defocus is every point of the scene spread over a small disc, so the view is
  // averaged over a cloud of offsets. An oval cloud is astigmatism, two clouds is double vision.
  var pics={},cache={};
  VIEWS.forEach(function(v){var i=new Image();i.onload=function(){pics[v.img]=mips(i);cache={};paint()};i.src='img/lens-'+v.img+'.jpg'});
  function mips(i){var a=[i],w=i.naturalWidth;for(var k=0;k<4;k++){w=w>>1;var c=document.createElement('canvas');c.width=c.height=w;var x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a[k],0,0,w,w);a.push(c)}return a}
  function pad(w){var c=document.createElement('canvas');c.width=c.height=w;return c}

  function look(lens,off){
    var m=pics[lens.view.img];if(!m)return null;
    var o=lens.good?{}:lens.view.bad, soft=lens.good?Math.min(26,Math.abs(off)*62):0;
    soft=Math.round(soft*3)/3;
    var key=lens.n+':'+soft;if(cache[key])return cache[key];
    var bx=o.blur?o.blur[0]:soft, by=o.blur?o.blur[1]:soft, wide=Math.max(bx,by);
    var px=Math.round(2*r*(wide<1?dpr:wide<4?1.4:.8)), k=px/400;      // blurred glass needs fewer pixels
    var c=pad(px),x=c.getContext('2d'),ghost=o.ghost,pts=[],N=wide<.4?1:Math.min(60,20+Math.round(wide*1.6)),t=o.turn||0;
    for(var i=0;i<N;i++){
      var q=N===1?0:Math.sqrt((i+.5)/N),f=i*2.39996,u=Math.cos(f)*q*bx,v=Math.sin(f)*q*by,X=u*Math.cos(t)-v*Math.sin(t),Y=u*Math.sin(t)+v*Math.cos(t);
      if(ghost){pts.push([X-ghost[0]/2,Y-ghost[1]/2],[X+ghost[0]/2,Y+ghost[1]/2])}else pts.push([X,Y]);
    }
    var gap=N===1?0:Math.sqrt(Math.PI*Math.max(bx,1)*Math.max(by,1)/N)*k, full=px*1.3, lvl=0;
    while(lvl<4&&m[0].naturalWidth/full/Math.pow(2,lvl+1)>=1/Math.max(1,gap))lvl++;
    x.imageSmoothingQuality='high';
    pts.forEach(function(p,i){x.globalAlpha=1/(i+1);x.drawImage(m[lvl],(px-full)/2+p[0]*k,(px-full)/2+p[1]*k,full,full)});
    x.globalAlpha=1;
    if(o.fringe){                                                    // red bends least, blue bends most
      var out=pad(px),y=out.getContext('2d');y.fillStyle='#000';y.fillRect(0,0,px,px);
      [['#f00',1],['#0f0',0],['#00f',-1]].forEach(function(ch){
        var one=pad(px),z=one.getContext('2d'),s=px*(1+o.fringe*(ch[1]+1)*1.5);
        z.drawImage(c,0,0);z.globalCompositeOperation='multiply';z.fillStyle=ch[0];z.fillRect(0,0,px,px);
        y.globalCompositeOperation='lighter';y.drawImage(one,(px-s)/2,(px-s)/2,s,s)});
      c=out;x=c.getContext('2d');
    }
    x.globalCompositeOperation='multiply';
    if(o.tint){x.fillStyle=o.tint;x.fillRect(0,0,px,px)}
    if(o.duo){var d=x.createLinearGradient(0,0,px,0);d.addColorStop(0,'#e8432f');d.addColorStop(.485,'#e8432f');d.addColorStop(.515,'#3fbf6a');d.addColorStop(1,'#3fbf6a');x.fillStyle=d;x.fillRect(0,0,px,px)}
    x.globalCompositeOperation='source-over';
    var ks=Object.keys(cache);if(ks.length>50)delete cache[ks[0]];
    return cache[key]=c;
  }

  /* ---------- one frame ---------- */
  var pos=1;            // which lens is in front; whole numbers are detents
  function paint(){
    if(!base)return;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.drawImage(base,0,0);g.setTransform(dpr,0,0,dpr,0,0);
    // knurled rim: teeth turn with the disc
    var teeth=Math.round(TAU*rim/6.4), turn=-pos*STEP;
    g.lineWidth=1.7;
    for(var pass=0;pass<2;pass++){
      g.beginPath();
      for(var i=0;i<teeth;i++){var t=turn+i/teeth*TAU+(pass?.0021:0),c=Math.cos(t),s=Math.sin(t),X=axis.x+c*rim,Y=axis.y+s*rim;if(X<-9||X>W+9||Y<-9||Y>H+9)continue;g.moveTo(X-c,Y-s);g.lineTo(axis.x+c*(rim-13),axis.y+s*(rim-13))}
      g.strokeStyle=pass?'rgba(255,238,190,.34)':'rgba(24,14,2,.62)';g.stroke();
    }
    hub();
    var near=Math.round(pos);
    for(var j=near-3;j<=near+3;j++){
      var a=home+(j-pos)*STEP*(home===Math.PI?-1:1), x=axis.x+Math.cos(a)*R, y=axis.y+Math.sin(a)*R;
      // screw and engraved numeral sit on the enamel around each cell
      var half=a+STEP/2, sx=axis.x+Math.cos(half)*(R+ro*.62), sy=axis.y+Math.sin(half)*(R+ro*.62);
      if(sx>-20&&sx<W+20&&sy>-20&&sy<H+20)screw(sx,sy,half*3+j);
      if(x<-ro||x>W+ro||y<-ro||y>H+ro)continue;
      cell(x,y,a,lensAt(j),j===near,j-pos);
    }
    g.setTransform(1,0,0,1,0,0);g.drawImage(collar,0,0);
  }
  // inner plate: engraved instruction and a ring of small trial apertures, all turning with the disc
  function hub(){
    if(home!==Math.PI)return;
    var inner=R-ro-14, q=inner-104, n=16, s=27, i, t, x, y;
    for(i=0;i<n;i++){
      t=home-(i-pos*2)*TAU/n;x=axis.x+Math.cos(t)*q;y=axis.y+Math.sin(t)*q;
      if(x>W+40||y<-40||y>H+40)continue;
      ring(g,x,y,s+1.5,s,'rgba(0,0,0,.8)');ring(g,x,y,s,s-6,conic(g,x,y,BRASS));ring(g,x,y,s-6,s-8,'#140c03');
      var c=['#3a1012','#0f2f22','#10192b','#0a0d0b'][((i%4)+4)%4],f=g.createRadialGradient(x-6,y-8,1,x,y,s-8);
      f.addColorStop(0,'#cfd8c8');f.addColorStop(.12,c);f.addColorStop(1,'#050706');g.beginPath();g.arc(x,y,s-8,0,TAU);g.fillStyle=f;g.fill();
    }
    arcText('DRAG THE WHEEL OR TAP A LENS',inner-42,home);
  }
  function arcText(str,rad,mid){
    g.save();g.font='800 17px Rokkitt';g.textAlign='center';g.textBaseline='middle';
    var w=[].map.call(str,function(c){return g.measureText(c).width+3.4}),sum=w.reduce(function(a,b){return a+b}),t=mid-sum/2/rad;
    for(var i=0;i<str.length;i++){t+=w[i]/2/rad;
      g.save();g.translate(axis.x+Math.cos(t)*rad,axis.y+Math.sin(t)*rad);g.rotate(t+Math.PI/2);
      g.fillStyle='rgba(0,0,0,.9)';g.fillText(str[i],0,-1.2);g.fillStyle='#d9c48d';g.fillText(str[i],0,0);g.restore();t+=w[i]/2/rad}
    g.restore();
  }
  function screw(x,y,t){
    var s=W<=860?6:9;
    g.save();g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=5*dpr;g.shadowOffsetY=2*dpr;
    var q=g.createRadialGradient(x-s*.35,y-s*.45,.5,x,y,s);q.addColorStop(0,'#fff0c2');q.addColorStop(.45,'#c49a4c');q.addColorStop(1,'#59401a');
    g.beginPath();g.arc(x,y,s,0,TAU);g.fillStyle=q;g.fill();g.restore();
    g.save();g.translate(x,y);g.rotate(t);g.fillStyle='#22160a';g.fillRect(-s*.82,-1.2,s*1.64,2.4);g.restore();
  }

  /* ---------- turning ---------- */
  var raf=0;
  function settle(i){
    var l=lensAt(i);
    keys.forEach(function(k){k.setAttribute('aria-pressed',+k.dataset.slot===l.slot)});
    said.textContent=l.good?l.view.yes:l.view.no;
  }
  function turnTo(i,quiet){
    cancelAnimationFrame(raf);if(!quiet)settle(i);
    if(calm.matches){pos=i;paint();return}
    var from=pos,dist=i-from,t0=performance.now(),ms=520+Math.min(3,Math.abs(dist))*170;
    (function frame(now){
      var p=Math.min(1,Math.max(0,(now-t0)/ms)),b=.9;                 // slides past the detent a little, then drops in
      var e=1+(b+1)*Math.pow(p-1,3)+b*Math.pow(p-1,2);
      pos=p<1?from+dist*e:i;paint();if(p<1)raf=requestAnimationFrame(frame);
    })(t0);
  }
  var at=1;
  function go(i){at=i;turnTo(i)}
  keys.forEach(function(k){k.addEventListener('click',function(){go(at-lensAt(at).slot+ +k.dataset.slot)})});
  // a new pair always starts on the lens that is wrong
  next.addEventListener('click',function(){var first=at-lensAt(at).slot+2;go(first+1-lensAt(first).view.right)});
  document.querySelector('.panel').addEventListener('keydown',function(e){
    var d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();go(at+d);keys[lensAt(at).slot].focus();
  });

  // drag the disc round, or tap a neighbouring lens
  var drag=null;
  function angle(e){var b=cv.getBoundingClientRect();return Math.atan2(e.clientY-b.top-axis.y,e.clientX-b.left-axis.x)}
  cv.addEventListener('pointerdown',function(e){
    if(drag)return;var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
    if(Math.hypot(x-axis.x,y-axis.y)>rim)return;
    cancelAnimationFrame(raf);drag={id:e.pointerId,a:angle(e),x:e.clientX,y:e.clientY,from:pos,moved:0,touch:e.pointerType==='touch'};
    cv.setPointerCapture(e.pointerId);cv.classList.add('held');
  });
  cv.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var side=home===Math.PI, d;
    if(side&&drag.touch)d=(e.clientX-drag.x)/(R*STEP);               // vertical swipes still scroll the page
    else{d=angle(e)-drag.a;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;d/=STEP;d=side?d:-d}
    drag.moved=Math.max(drag.moved,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));
    pos=drag.from+d;paint();
  });
  function drop(e){
    if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;cv.classList.remove('held');
    if(d.moved<6&&e.type==='pointerup'){
      var b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
      for(var j=-1;j<2;j++){var a=home+j*STEP*(home===Math.PI?-1:1);
        if(Math.hypot(x-axis.x-Math.cos(a)*R,y-axis.y-Math.sin(a)*R)<ro)return go(j?at+j:at+1-2*lensAt(at).slot)}
      return turnTo(at);
    }
    var lean=pos-d.from;                                             // a short pull is enough to reach the next detent
    go(Math.abs(lean)>.18&&Math.abs(lean)<.5?at+Math.sign(lean):Math.round(pos));
  }
  cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);

  addEventListener('resize',layout);
  settle(1);layout();
  if(document.fonts)document.fonts.ready.then(layout);
  // opening: the wheel starts one lens off and drops into focus
  if(!calm.matches){pos=0;paint();setTimeout(function(){if(at===1&&!drag)turnTo(1,true)},650)}
})();
