// Individual effects for Miks, Viper, Breach and Fade.
// Coordinates use the shared 1190 x 670 art composition.
export function drawNewAgentEnergy(c,p,s,t,q=1){
  const W=1190,H=670,TAU=Math.PI*2;
  const sin=Math.sin,cos=Math.cos,fract=x=>x-Math.floor(x);
  const a=p.primary,b=p.secondary;
  function glow(x,y,r,col,alpha){
    c.save();c.globalAlpha=Math.max(0,Math.min(1,alpha));
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col+'bb');g.addColorStop(.35,col+'45');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function line(points,col,width,alpha){
    c.save();c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(pt=>c.lineTo(...pt));c.stroke();c.restore();
  }
  function arc(x,y,rx,ry,angle,start,end,col,width,alpha){
    c.save();c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.ellipse(x,y,rx,ry,angle,start,end);c.stroke();c.restore();
  }
  function ribbon(points,col,width,alpha){
    c.save();c.globalAlpha=alpha;c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(...points[0]);c.bezierCurveTo(...points[1],...points[2],...points[3]);c.stroke();c.restore();
  }
  function eye(x,y,r,alpha){
    c.save();c.globalAlpha=alpha;c.strokeStyle=b;c.lineWidth=1.5;c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y-r*.8,x+r,y);c.quadraticCurveTo(x,y+r*.8,x-r,y);c.closePath();c.stroke();c.fillStyle=a;c.fillRect(x-1,y-r*.36,2,r*.72);c.restore();
  }
  if(!s)return;
  q=Math.min(3,Math.max(0,q|0));
  const strength=s/8;
  c.save();
  c.globalCompositeOperation='lighter';
  if(p.style==='resonance'){
    const emit=s<4?[1102,566]:s<7?[532,220]:[1085,498];
    for(let i=0;i<s*(q+2);i++){
      const u=fract(t*.12+i*.618),x=emit[0]+sin(i*2.39+t*.4)*(38+u*100),y=emit[1]-u*125;
      glow(x,y,3+i%4,i%2?a:b,sin(Math.PI*u)*(.16+.27*strength));
    }
    if(s>=2)for(let i=0;i<s+2;i++){
      const h=5+20*Math.abs(sin(t*3+i*.72)),x=1050+i*10;
      line([[x,610-h],[x,610+h]],i%2?a:b,2,.25+.3*strength);
    }
    if(s>=3)arc(...emit,55,18,-.2,t*.7,t*.7+2,a,1.8,.56);
    if(s>=4)for(let i=0;i<s-2;i++){
      const u=fract(t*.22+i/(s-2));
      arc(...emit,30+u*160,12+u*55,-.25,0,TAU,i%2?a:b,1.4+strength,(1-u)*.55);
    }
    if(s>=5)glow(...emit,62,a,.19+.12*sin(t*2.5)**2);
    if(s>=6)ribbon([[700,654],[845,556],[970,674],[1185,480]],b,2.1,.42);
    if(s>=7)for(let i=0;i<3;i++)arc(1000,118,100+i*55,30+i*19,-.4,t*.24+i,t*.24+i+1.6,i%2?a:b,2.1,.44);
    if(s===8)for(let i=0;i<22;i++){
      const x=760+i*19,y=650,h=8+35*Math.abs(sin(t*3+i*.64));
      line([[x,y],[x,y-h]],i%3?a:b,2.6,.48);
    }
  }else if(p.style==='venom'){
    for(let i=0;i<s*(q+3);i++){
      const u=fract(t*(.035+.008*(i%4))+i*.618),x=(i%2?70:1080)+sin(i*2.39+u*4)*(55+u*85),y=H-u*450;
      glow(x,y,6+i%5*2,a,sin(Math.PI*u)*(.13+.22*strength));
    }
    if(s>=2)glow(1110,630,90,a,.12+.07*sin(t*1.1)**2);
    if(s>=3)ribbon([[5,630],[80,560+20*sin(t)],[165,655],[285,520]],a,5,.20);
    if(s>=4){
      const xy=s<7?[335,269]:[442,190];
      glow(...xy,53,a,.18+.11*sin(t*2)**2);
      for(let i=0;i<s-2;i++){
        const u=fract(t*.12+i*.23);
        glow(xy[0]+80*sin(u*TAU),xy[1]-u*130,18+u*25,i%2?a:b,(1-u)*.20);
      }
    }
    if(s>=5)ribbon([[1190,650],[1060,620],[1130,410],[1170,310]],b,3,.24);
    if(s>=6)for(let i=0;i<4;i++)ribbon([[0,560+i*28],[185,510+25*sin(t+i)],[310,640],[480,605]],a,2.5,.20);
    if(s>=7)for(let i=0;i<5;i++){
      const u=fract(t*.05+i*.2);
      glow(1180-u*140,620-u*390,48+u*52,a,.16*sin(Math.PI*u));
    }
    if(s===8)ribbon([[0,510],[160,230+22*sin(t)],[330,400],[440,70]],b,3,.37);
  }else if(p.style==='seismic'){
    const emit=s>=7?[612,602]:s>=4?[240,280]:[1110,500];
    for(let i=0;i<s*(q+3);i++){
      const u=fract(t*.22+i*.618),x=emit[0]+cos(i*2.39)*(15+u*175),y=emit[1]-u*(70+i%5*13);
      glow(x,y,3+i%6,a,sin(Math.PI*u)*(.20+.36*strength));
      if(s>=2)line([[x,y],[x-3,y+8]],b,1,.32*sin(Math.PI*u));
    }
    if(s>=3)glow(...emit,85,a,.17+.16*sin(t*3)**2);
    if(s>=4)for(let i=0;i<s-2;i++){
      const u=fract(t*.28+i/(s-2)),x=emit[0],y=emit[1];
      arc(x,y,25+u*180,9+u*80,-.12,0,TAU,a,2.3,(1-u)*.62);
    }
    if(s>=5)line([[0,630],[80,610],[110,638],[184,577],[214,596],[295,548]],a,2.1,.4+.14*sin(t*4));
    if(s>=6)line([[1190,620],[1110,585],[1060,600],[990,555],[945,567]],b,2,.44);
    if(s>=7)for(let i=0;i<3;i++){
      const u=fract(t*.23+i/3);
      arc(620,620,80+u*450,13+u*90,-.06,0,TAU,a,3.2,(1-u)*.56);
    }
    if(s===8)glow(610,613,160,a,.27+.19*sin(t*2.4)**2);
  }else if(p.style==='nightmare'){
    for(let i=0;i<s*(q+2);i++){
      const u=fract(t*.055+i*.618),x=90+i%3*95+sin(t*.7+i)*40,y=H-u*H;
      glow(x,y,4+i%5,a,sin(Math.PI*u)*(.10+.26*strength));
    }
    if(s>=2)eye(101,201,13,.35+.12*sin(t*1.8));
    if(s>=3)ribbon([[0,510],[100,360+20*sin(t)],[280,525],[355,280]],a,2,.26);
    if(s>=4)for(let i=0;i<s-2;i++){
      const u=fract(t*.09+i*.28);
      ribbon([[0,655],[140,490-u*140],[190,590+u*70],[380,400-u*120]],i%2?a:b,2+i*.3,.16+.15*sin(Math.PI*u));
    }
    if(s>=5)eye(1130,125,18,.48+.16*sin(t*1.7));
    if(s>=6)glow(68,440,108,a,.20+.08*sin(t*1.8)**2);
    if(s>=7){
      glow(350,150,45,b,.19+.15*sin(t*1.3)**2);
      ribbon([[0,580],[110,530],[145,160+30*sin(t)],[300,125]],a,3.4,.34);
    }
    if(s===8){
      eye(1110,440,28,.55);
      ribbon([[0,650],[260,450+25*sin(t)],[415,665],[630,590]],b,3,.38);
    }
  }else if(p.style==='gekko'){
    const emit=[1080,505];
    if(s>=2)for(let i=0;i<s*(q+1);i++){
      const u=fract(t*.075+i*.618),x=emit[0]+sin(i*2.39+t*.5)*(24+u*110),y=emit[1]-u*230;
      glow(x,y,3+i%5,a,sin(Math.PI*u)*(.16+.18*strength));
    }
    if(s>=3)arc(emit[0],emit[1],48,20,-.3,t*.45,t*.45+2.2,a,1.8,.46);
    if(s>=4)for(let i=0;i<3;i++)arc(1030+i*28,410-i*38,36+i*12,13+i*5,.25,t*.35+i,t*.35+i+1.9,i%2?a:b,1.6,.38);
    if(s>=5)ribbon([[940,640],[1020,560],[1110,630],[1188,480]],a,2.4,.28);
    if(s>=6)glow(...emit,78,a,.16+.1*sin(t*2)**2);
    if(s>=7)for(let i=0;i<4;i++)arc(1080,500,78+i*17,30+i*8,-.4,-t*.22+i,-t*.22+i+1.6,i%2?a:b,2,.4);
    if(s===8)for(let i=0;i<18;i++)glow(760+i*22,610-30*Math.abs(sin(t*2+i)),3,a,.35);
  }else if(p.style==='skye'){
    for(let i=0;i<s*(q+2);i++){
      const u=fract(t*.045+i*.618),x=780+((i*97)%380)+22*sin(t*.7+i),y=640-u*570;
      glow(x,y,3+i%4,a,sin(Math.PI*u)*(.13+.18*strength));
    }
    if(s>=2)arc(1090,490,40,19,-.4,t*.35,t*.35+2.1,a,1.6,.42);
    if(s>=3)ribbon([[850,610],[950,470+18*sin(t)],[1080,585],[1188,390]],a,2,.28);
    if(s>=4)for(let i=0;i<4;i++)arc(1040+i*20,420-i*25,48+i*17,17+i*7,-.3,t*.18+i,t*.18+i+1.4,b,1.5,.34);
    if(s>=5)glow(1110,170,70,a,.14+.1*sin(t*1.6)**2);
    if(s>=6)ribbon([[740,650],[880,580],[1020,650],[1188,500]],b,2.2,.3);
    if(s>=7)for(let i=0;i<5;i++)glow(930+i*44,300+24*sin(t+i),7,a,.32);
    if(s===8)arc(1080,420,150,62,-.35,-t*.18,-t*.18+2.5,a,2.3,.46);
  }else if(p.style==='sova'){
    const x=1080,y=245;
    for(let i=0;i<s*(q+2);i++){
      const u=fract(t*.06+i*.618),px=790+((i*113)%390),py=620-u*560;
      glow(px,py,2+i%4,b,sin(Math.PI*u)*(.12+.15*strength));
    }
    if(s>=2)glow(x,y,36,a,.2+.12*sin(t*2)**2);
    if(s>=3)arc(x,y,48,18,-.3,t*.32,t*.32+2.4,a,1.8,.48);
    if(s>=4)for(let i=0;i<3;i++)arc(x,y,70+i*26,26+i*10,-.3,-t*.24+i,-t*.24+i+1.35,b,1.5,.36);
    if(s>=5)line([[760,250],[910,218],[1080,245],[1188,220]],a,1.8,.3);
    if(s>=6)glow(1110,245,88,a,.16+.12*sin(t*1.8)**2);
    if(s>=7)for(let i=0;i<5;i++)arc(x,y,110+i*22,42+i*9,-.3,t*.16+i,t*.16+i+1.15,a,1.8,.38);
    if(s===8)ribbon([[900,540],[1010,410],[1100,360],[1188,260]],b,2.5,.4);
  }else if(p.style==='tejo'){
    const x=1050,y=430;
    for(let i=0;i<s*(q+2);i++){
      const u=fract(t*.055+i*.618),px=790+((i*109)%390),py=640-u*560;
      glow(px,py,3+i%4,a,sin(Math.PI*u)*(.12+.18*strength));
    }
    if(s>=2)arc(x,y,42,18,-.2,t*.28,t*.28+2.0,a,1.7,.42);
    if(s>=3){
      c.save();c.globalAlpha=.34;c.strokeStyle=b;c.lineWidth=1;
      for(let i=0;i<5;i++){c.beginPath();c.moveTo(820+i*60,260);c.lineTo(820+i*60,520);c.stroke();}
      for(let i=0;i<4;i++){c.beginPath();c.moveTo(800,290+i*55);c.lineTo(1160,290+i*55);c.stroke();}
      c.restore();
    }
    if(s>=4)ribbon([[820,590],[920,510],[1010,555],[1188,330]],a,2.1,.38);
    if(s>=5)for(let i=0;i<3;i++)arc(x,y,62+i*24,23+i*8,-.25,t*.2+i,t*.2+i+1.6,b,1.6,.35);
    if(s>=6)glow(x,y,92,a,.17+.12*sin(t*2)**2);
    if(s>=7)ribbon([[900,650],[1000,570],[1090,610],[1188,430]],b,3,.42);
    if(s===8)for(let i=0;i<6;i++)glow(900+i*48,300+12*sin(t*2+i),8,a,.36);
  }
  c.restore();
}
