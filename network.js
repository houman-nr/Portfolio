// Orthographic view of a small routing network. No live traffic or geolocation.
(() => {
  'use strict';
  const canvas = document.getElementById('network');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const field = document.createElement('canvas');
  const ink = field.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2, rad = tau / 360, radius = 179;
  const {sin, cos, sqrt} = Math;
  const latitude = 21 * rad, longitude = 30 * rad, tilt = -.13;
  const project = (lon, lat) => {
    const u = lon * rad - longitude, v = lat * rad;
    const x = sin(u)*cos(v), y = cos(u)*cos(v)*sin(latitude)-sin(v)*cos(latitude);
    const z = cos(u)*cos(v)*cos(latitude)+sin(v)*sin(latitude);
    return [(x*cos(tilt)-y*sin(tilt))*radius,(x*sin(tilt)+y*cos(tilt))*radius,z];
  };

  // Compressed scanlines derived from Natural Earth 1:110m land (public domain).
  // https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/
  const rows = 208;
  const spans = atob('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');
  const circle = (c,x,y,r) => {
    c.beginPath();
    c.arc(x,y,r,0,tau);
  };
  function glow(c,x,y,r,color) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(.23,'rgba(160,255,93,.18)');
    g.addColorStop(1,'rgba(94,255,126,0)');
    c.fillStyle = g;
    c.fillRect(x-r,y-r,r*2,r*2);
  }
  function line(points, color, width=.7) {
    ink.strokeStyle = color;
    ink.lineWidth = width;
    ink.beginPath();
    let start = true;
    for (const [x,y,z=1] of points) {
      if (z<0) { start = true; continue; }
      if (start) ink.moveTo(x,y);
      else ink.lineTo(x,y);
      start = false;
    }
    ink.stroke();
  }

  function continents() {
    let offset=0;
    const byte=()=>spans.charCodeAt(offset++);
    const colors=['#2c967f','#39bc94','#48dc9d','#74ec91','#9df886','#c3ff88'];
    for(let row=0; row<rows; row++) {
      const lat=(row+.5)*180/rows-90;
      const cols=Math.round(2*rows*cos(lat*rad));
      const runs=byte();
      for(let n=0;n<runs;n++) {
        const lo=byte(), hi=byte(), flags=byte();
        for(let col=lo+(flags&1)*256;col<hi+(flags>>1)*256;col++) {
          const [x,y,z]=project((col+.5)*360/cols-180,lat);
          if (z<=0) continue;
          const grain=(col*301+row*139+row*col*49)%311/311;
          const light=.46*z-.28*x/radius-.21*y/radius+.30*grain;
          ink.fillStyle=colors[Math.min(5,Math.max(0,Math.floor(6*light)))];
          ink.globalAlpha=.46+.35*z+.19*grain;
          circle(ink,x,y,.24+.55*sqrt(z)+.22*grain);
          ink.fill();
        }
      }
    }
    ink.globalAlpha=1;
  }

  function sphere() {
    const rim=ink.createRadialGradient(0,0,radius-12,0,0,radius+42);
    rim.addColorStop(0,'#72ff9800');
    rim.addColorStop(.22,'#59ff9b2d');
    rim.addColorStop(.32,'#4bfa9318');
    rim.addColorStop(.64,'#4bfa9307');
    rim.addColorStop(1,'#55ff8c00');
    ink.fillStyle=rim;
    circle(ink,0,0,radius+42); ink.fill();
    const ocean=ink.createRadialGradient(-53,-56,0,0,0,radius);
    ocean.addColorStop(0,'#143528');
    ocean.addColorStop(.65,'#0a201c');
    ocean.addColorStop(.90,'#071814');
    ocean.addColorStop(1,'#123a2a');
    ink.fillStyle=ocean;
    circle(ink,0,0,radius); ink.fill();
    ink.strokeStyle='#7effadad'; ink.lineWidth=.85; ink.stroke();
    for(let lon=0;lon<360;lon+=15)
      line(Array.from({length:181},(_,i)=>project(lon,i-90)),'#71eab449',.63);
    for(let lat=-75;lat<=75;lat+=15)
      line(Array.from({length:361},(_,i)=>project(i,lat)),lat?'#73eeb343':'#80ffbe6f',.65);
    continents();
  }

  const thr=project(51.39,35.69), lon=project(-.13,51.5), sinHub=project(103.85,1.29);
  const cpt=project(18.42,-33.92), los=project(3.38,6.52), bjs=project(116.41,39.91);
  const mad=project(-3.7,40.42), nbo=project(36.82,-1.29), bom=project(72.88,19.08);
  const routes=[];
  function route(from,to,dx,dy,period,phase,bright=true) {
    const sample=t=>[
      from[0]*(1-t)+to[0]*t+4*t*(1-t)*dx,
      from[1]*(1-t)+to[1]*t+4*t*(1-t)*dy
    ];
    routes.push({sample,period,phase,bright});
  }
  route(lon,thr,-4,-46,4,.28);
  route(thr,sinHub,32,-47,4.8,.66);
  route(thr,los,-26,-26,6,.44);
  route(thr,cpt,38,14,6.2,.45);
  route(los,mad,-44,-18,6,.68,false);
  route(los,cpt,-47,22,6,.40,false);
  route(los,nbo,3,-9,4,.6,false);
  route(nbo,bom,31,9,5,.64,false);
  route(bjs,sinHub,59,2,5,.47);
  route(lon,bjs,10,-88,7.2,.46,false);
  route(bom,thr,-13,11,4,.5,false);
  route(mad,lon,-8,5,3,.7,false);

  const orbit=t=>{
    const x=sin(t)*254,y=cos(t)*70;
    return [x*cos(-.36)-y*sin(-.36),x*sin(-.36)+y*cos(-.36)];
  };
  function drawOrbit(front) {
    const path=Array.from({length:241},(_,i)=>orbit((front?0:Math.PI)-Math.PI/2+i*Math.PI/240));
    if (front) {
      line(path,'#021c15ba',2.8);
      line(path,'#baff64da',.92);
    } else {
      ink.setLineDash([2,4]); line(path,'#90ff99bc',.9); ink.setLineDash([]);
    }
  }
  function guides() {
    for(const sx of [-1,1]) for(const sy of [-1,1]){
      const x=sx*238,y=sy*168;
      line([[x-4,y],[x+4,y]],'#95ecbbb0');
      line([[x,y-4],[x,y+4]],'#95ecbbb0');
    }
    for(let i=0;i<180;i++){
      const u=i*tau/180;
      const p=r=>[cos(u)*r,sin(u)*r];
      line([p(190),p(190+(i%15===0?8:i%5===0?4:2))],i%5?'#74df9d52':'#96f8b28a',.8);
    }
  }
  function network() {
    for (const {sample,bright} of routes) {
      const path=Array.from({length:81},(_,i)=>sample(i/80));
      line(path,'#031b15b5',bright?3.1:2.3);
      line(path, bright?'#d5ff92':'#93ffc2ce',bright?1.08:.82);
    }
    drawOrbit(true);
    for (const hub of [cpt,mad,lon,bjs,bom,nbo,sinHub,los,thr]) {
      const [x,y]=hub;
      const isHome=hub===thr;
      glow(ink,x,y,isHome?27:13,'#aaff68a6');
      circle(ink,x,y,isHome?7.4:4);
      ink.strokeStyle=isHome?'#ceff86':'#afffb5';
      ink.fillStyle='#091b11'; ink.fill();
      ink.lineWidth=.95; ink.stroke();
      circle(ink,x,y,isHome?3.9:2.1);
      ink.fillStyle=isHome?'#c9ff61':'#e1ffbc'; ink.fill();
    }
    const [x,y]=thr;
    line([[x+8,y+1],[x+17,y+10],[x+31,y+10]],'#d4ff8d',1);
    ink.font='bold 13px monospace';
    ink.textBaseline='middle';
    ink.lineJoin='round'; ink.strokeStyle='#071911';ink.lineWidth=4;
    ink.strokeText('THR',x+34,y+10); ink.fillStyle='#d5ff95';ink.fillText('THR',x+34,y+10);
  }

  let frame=0, last=-100, scale=1, visible=true;
  function render(t) {
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(field,0,0);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    function packet(x,y,r){
      glow(ctx,x,y,r*4,'#ddff71aa');
      ctx.fillStyle='#f4ffc6';
      circle(ctx,x,y,r);ctx.fill();
    }
    for (const {sample,period,phase,bright} of routes) {
      if (!bright) continue;
      const u=(t/period+phase)%1;
      packet(...sample(u),2.1*Math.min(1,u*12,(1-u)*12));
    }
    for(let i=0;i<3;i++) {
      const u=(i/3+.28+t/32)%1;
      packet(...orbit((u-.5)*Math.PI),2.75*Math.min(1,u*30,(1-u)*30));
    }
  }
  function animate(t) {
    if(t-last>=40){last=t;render(t/1000);}
    frame=requestAnimationFrame(animate);
  }
  function update(){
    cancelAnimationFrame(frame);
    if (motion.matches) render(0);
    else if (visible && !document.hidden) frame=requestAnimationFrame(animate);
  }
  function resize(){
    const bounds=canvas.getBoundingClientRect();
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=field.width=Math.max(1,Math.round(bounds.width*dpr));
    canvas.height=field.height=Math.max(1,Math.round(bounds.height*dpr));
    scale=Math.min(canvas.width/536,canvas.height/443);
    ink.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    guides();drawOrbit(false);sphere();network();
    render(0);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; update(); }).observe(canvas);
  document.addEventListener('visibilitychange',update);
  motion.addEventListener('change',update);
  update();
})();
