// Effects use the original 1190 × 670 composition. Keep emitters near the
// artwork's existing energy/background, never over the agent's face or UI.
import { drawNewAgentEnergy } from './newAgentEnergy.js'
const W=1190,H=670,TAU=Math.PI*2
const sin=Math.sin,cos=Math.cos
const fract=n=>n-Math.floor(n)
function dot(c,x,y,r,color,a){
  if(a<=0||r<=0)return
  c.save();c.globalAlpha=a
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.28,color+'aa');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function orbit(c,x,y,rx,ry,angle,start,end,color,width,alpha){
  c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round'
  c.beginPath();c.ellipse(x,y,rx,ry,angle,start,end);c.stroke();c.restore()
}
function curve(c,points,color,width,alpha){
  c.save();c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.lineCap='round'
  c.beginPath();c.moveTo(...points[0]);c.bezierCurveTo(...points[1],...points[2],...points[3]);c.stroke();c.restore()
}
function star(c,x,y,r,color,alpha){
  c.save();c.translate(x,y);c.globalAlpha=alpha;c.fillStyle=color
  c.beginPath();for(let i=0;i<8;i++){
    const a=TAU*i/8,rad=i%2?r*.19:r
    i?c.lineTo(cos(a)*rad,sin(a)*rad):c.moveTo(cos(a)*rad,sin(a)*rad)
  }c.closePath();c.fill();c.restore()
}
function cosmic(c,s,t,q,p){
  // The astral star is in the upper-right of the two empowered paintings.
  const x=s>=7?947:994,y=s>=7?203:157
  const pulse=.5+.5*sin(t*1.6)
  dot(c,1040,98,86+9*s,p.primary,.10+.035*s)
  for(let i=0;i<s*(2+q);i++){
    const u=fract(t*(.035+.008*(i%3))+i*.618)
    const px=765+((i*137)%400)+17*sin(t*.4+i),py=28+((i*89)%500)
    star(c,px,py,2.4+i%4,p.secondary,sin(Math.PI*u)*(.20+.055*s))
  }
  if(s>=2)star(c,1092,95,6+2*pulse,p.secondary,.7)
  if(s>=3)orbit(c,990,130,148,34,-.38,t*.42,t*.42+1.5,p.primary,1.5,.65)
  if(s>=4){
    dot(c,x,y,36+6*s,p.primary,.36+.13*pulse)
    star(c,x,y,9+4*pulse,'#fff2dc',.75)
    for(let i=0;i<s-2;i++){
      const a=t*(.44+i*.025)+i*2.39
      orbit(c,x,y,46+i*18,16+i*7,-.48+i*.16,a,a+1.5,p.secondary,1.4,.48)
      const xx=x+cos(a)*(46+i*18),yy=y+sin(a)*(16+i*7)
      dot(c,xx,yy,7,p.secondary,.72)
    }
  }
  if(s>=6)orbit(c,x,y,155,60,-.28,-t*.31,-t*.31+1.6,p.primary,2.6,.6)
  if(s>=7)orbit(c,815,100,310,176,-.32,t*.18,t*.18+1.55,p.primary,4,.46)
  if(s===8){
    orbit(c,x,y,230,92,-.6,t*.24,t*.24+2.2,p.secondary,2.8,.68)
    dot(c,1118,266,126,p.primary,.20+.12*pulse)
  }
}
function orbital(c,s,t,q,p){
  // Embers lift from the edges. At higher stages the existing hologram
  // and orbital beam receive their own contained animated highlights.
  for(let i=0;i<s*(3+q);i++){
    const u=fract(i*.618+t*(.07+.012*(i%4))),x=755+((i*121)%420)+23*sin(t*.7+i),y=H-u*H
    const a=sin(Math.PI*u)*(.17+.07*s)
    dot(c,x,y,4+i%5,p.primary,a)
    c.save();c.globalAlpha=a;c.strokeStyle=i%4?p.primary:p.secondary;c.lineWidth=1.2
    c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+4+i%6);c.stroke();c.restore()
  }
  if(s>=2)dot(c,1130,550,100,p.primary,.15+.08*sin(t*1.7))
  if(s>=3)curve(c,[[880,550],[1010,541],[1090,440],[1183,430]],p.primary,1.8,.36)
  if(s>=4&&s<=6){
    const x=1018,y=442
    for(let i=0;i<s-2;i++){
      const u=fract(t*.30+i/(s-2))
      orbit(c,x,y,45+u*150,13+u*47,-.15,0,TAU,p.primary,2.2,(1-u)*.74)
    }
    const a=t*.66
    orbit(c,x,y,128,40,-.15,a,a+1.05,p.secondary,3,.75)
    if(s>=5)dot(c,x,y,62,p.primary,.24+.19*sin(t*2.4)**2)
    if(s===6)curve(c,[[862,540],[964,478],[1070,477],[1168,367]],p.secondary,2,.52)
  }
  if(s>=7){
    const pulse=.56+.16*sin(t*2.2)
    dot(c,1060,335,116,p.primary,pulse*.62)
    curve(c,[[1084,2],[1075,103],[1064,219],[1041,314]],p.primary,16,pulse*.27)
    curve(c,[[1084,2],[1075,103],[1064,219],[1041,314]],'#fff0d6',2.2,pulse*.76)
    orbit(c,1090,84,104,28,-.18,t*.28,t*.28+2.4,p.secondary,2,pulse)
    if(s===8)for(let i=0;i<3;i++){
      const u=fract(t*.25+i/3)
      orbit(c,1041,319,35+u*150,11+u*30,0,0,TAU,p.primary,2,(1-u)*.55)
    }
  }
}
function butterfly(c,x,y,size,wing,tone,alpha,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=alpha
  c.scale(size*wing,size);c.fillStyle=tone;c.strokeStyle='#ffdcff';c.lineWidth=.55
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,-8,-14,-13,-13,-4);c.bezierCurveTo(-13,2,-5,4,0,0)
  c.bezierCurveTo(-6,4,-9,11,-4,9);c.quadraticCurveTo(0,7,0,0)
  c.bezierCurveTo(3,-8,14,-13,13,-4);c.bezierCurveTo(13,2,5,4,0,0)
  c.bezierCurveTo(6,4,9,11,4,9);c.quadraticCurveTo(0,7,0,0)
  c.fill();c.stroke();c.restore()
}
function rebirth(c,s,t,q,p){
  const count=1+Math.floor(s*.8)+Math.floor(q/2)
  for(let i=0;i<count;i++){
    const u=fract(t*(.045+.006*(i%3))+i*.618)
    const lane=i%3, x=lane===0?810+95*sin(u*TAU+i):lane===1?1015+110*sin(u*TAU+i):250+120*sin(u*TAU+i)
    const y=610-520*u+30*sin(t*.9+i)
    const a=sin(Math.PI*u)*(.25+.07*s)
    dot(c,x,y,12+s*2,p.primary,a*.55)
    butterfly(c,x,y,.48+s*.06+i%3*.09,.36+.64*Math.abs(sin(t*(4+i*.21)+i)),i%2?p.secondary:p.primary,a, .17*sin(t+i))
    if(s>=5)for(let n=1;n<4;n++)dot(c,x-4*n,y+8*n,4,p.secondary,a*(4-n)*.11)
  }
  if(s>=3)curve(c,[[810,620],[1000,454+24*sin(t)],[1100,554],[1182,407]],p.primary,1.5,.27)
  if(s>=4)dot(c,931,228,78,p.primary,.14+.07*sin(t*1.8)**2)
  if(s>=6)curve(c,[[1060,670],[1140,550],[987,390+26*sin(t*.6)],[1189,220]],p.secondary,2,.38)
  if(s>=7){
    dot(c,330,116,112,p.primary,.26+.1*sin(t*1.7)**2)
    orbit(c,319,140,130,70,-.35,t*.35,t*.35+1.1,p.secondary,2,.45)
  }
  if(s===8)curve(c,[[225,650],[410,480],[850,645+30*sin(t)],[1168,420]],p.primary,3,.50)
}
function tide(c,s,t,q,p){
  for(let i=0;i<s*(3+q);i++){
    const u=fract(t*(.08+.012*(i%5))+i*.618)
    const x=820+((i*109)%365)+25*sin(u*TAU+i),y=650-u*600
    const a=sin(Math.PI*u)*(.13+.055*s)
    dot(c,x,y,3+i%5,p.primary,a)
    if(s>=3)dot(c,x-2,y+2,2,'#d7ffff',a*.7)
  }
  if(s>=2)dot(c,1125,530,102,p.primary,.13+.07*sin(t*1.3)**2)
  if(s>=3)curve(c,[[713,635],[880,613],[975,429+19*sin(t)],[1176,376]],p.primary,2,.38)
  if(s>=4){
    for(let i=0;i<s-2;i++){
      const u=fract(t*.13+i*.2),k=36*sin(u*TAU)
      curve(c,[[730,665],[940,615+k],[967,321+k],[1189,180+k]],p.primary,2.3+i*.3,.16+.18*sin(Math.PI*u))
    }
    dot(c,1127,198,120,p.primary,.16+.09*sin(t*1.6)**2)
  }
  if(s>=6)curve(c,[[60,651],[284,535],[524,683],[781,563+16*sin(t)]], '#b6ffff',2.2,.36)
  if(s>=7){
    orbit(c,694,317,482,263,-.36,t*.28,t*.28+1.28,p.primary,4,.37)
    orbit(c,694,317,490,270,-.36,-t*.22+2,-t*.22+3.1,'#d8ffff',1.8,.55)
  }
  if(s===8){
    orbit(c,690,318,533,302,-.4,t*.25+2,t*.25+3.05,p.secondary,2,.38)
    dot(c,1080,585,150,p.primary,.30+.12*sin(t*1.4)**2)
  }
}
function chamber(c,s,t,q,p){
  const pulse=.5+.5*sin(t*1.35);
  // Amber-gold cards and a violet dimensional armory orbit behind Chamber.
  for(let i=0;i<s*(2+q);i++){
    const u=fract(t*.035+i*.618),a=i*2.399+t*.12;
    const x=820+cos(a)*(105+u*175),y=330+sin(a*.8)*(90+u*145);
    dot(c,x,y,4+i%4,i%2?p.primary:p.secondary,sin(Math.PI*u)*(.16+.045*s));
  }
  if(s>=2)orbit(c,1010,300,82,28,-.35,t*.22,t*.22+1.6,p.secondary,1.8,.4);
  if(s>=3){
    dot(c,1030,260,70,p.primary,.13+.07*pulse);
    for(let i=0;i<3;i++)orbit(c,1015,285,95+i*27,34+i*9,-.35,-t*.16+i,-t*.16+i+1.55,i%2?p.secondary:p.primary,1.5,.38);
  }
  if(s>=4){
    // Floating rectangular weapon-card glints, kept clear of the character.
    for(let i=0;i<4;i++){
      const a=t*.16+i*TAU/4,x=1010+cos(a)*150,y=250+sin(a)*95;
      c.save();c.translate(x,y);c.rotate(-.28+sin(t+i)*.06);c.globalAlpha=.22+.12*pulse;
      c.strokeStyle=i%2?p.secondary:p.primary;c.lineWidth=1.5;c.strokeRect(-10,-16,20,32);c.restore();
    }
  }
  if(s>=5)orbit(c,990,300,190,75,-.3,t*.12,t*.12+2.3,p.primary,2,.42);
  if(s>=6){dot(c,1015,290,125,p.secondary,.14+.09*pulse);orbit(c,1005,292,225,96,-.3,-t*.09,-t*.09+1.8,p.secondary,2.2,.46);}
  if(s>=7){
    // The dimensional mask's radiant crown / aperture.
    dot(c,1030,115,145,p.primary,.19+.1*pulse);
    orbit(c,1030,115,150,44,-.15,t*.1,t*.1+2.2,p.secondary,3,.48);
    orbit(c,1030,115,112,32,-.15,-t*.13,-t*.13+2.6,'#fff0c8',2,.52);
  }
  if(s===8){
    orbit(c,1030,115,205,70,-.15,t*.08,t*.08+2.8,p.primary,3,.58);
    for(let i=0;i<8;i++){const a=t*.08+i*TAU/8;dot(c,1030+cos(a)*185,115+sin(a)*62,10,p.secondary,.4);}
  }
}
function sage(c,s,t,q,p){
  const pulse=.5+.5*sin(t*1.5);
  // Teal crystal motes gather around the resurrection focus, clear of the face.
  for(let i=0;i<s*(3+q);i++){
    const u=fract(t*(.035+.012*(i%4))+i*.618);
    const x=790+((i*97)%390)+18*sin(t*.55+i);
    const y=630-u*570;
    dot(c,x,y,3+i%5,i%3?p.primary:p.secondary,sin(Math.PI*u)*(.13+.055*s));
  }
  if(s>=2){
    dot(c,1050,250,42,p.primary,.12+.07*pulse);
    orbit(c,1050,250,62,24,-.35,t*.32,t*.32+2.2,p.primary,1.8,.42);
  }
  if(s>=3){
    for(let i=0;i<5;i++){
      const u=t*.18+i*TAU/5;
      star(c,1050+cos(u)*75,250+sin(u)*30,3.5,p.secondary,.52);
    }
  }
  if(s>=4){
    for(let i=0;i<s-2;i++){
      const u=fract(t*.14+i/(s-2));
      orbit(c,1040,270,42+u*100,16+u*38,-.3,t*.25+i,t*.25+i+1.6,i%2?p.primary:p.secondary,1.7,(1-u)*.58);
    }
    curve(c,[[800,610],[920,530],[1030,570],[1184,390]],p.primary,2,.26);
  }
  if(s>=5){
    dot(c,1050,250,76,p.primary,.16+.1*pulse);
    for(let i=0;i<8;i++){
      const a=t*.12+i*TAU/8;
      star(c,1050+cos(a)*92,250+sin(a)*40,4,p.secondary,.62);
    }
  }
  if(s>=6){
    orbit(c,720,330,430,210,-.32,t*.16,t*.16+1.1,p.primary,2.1,.28);
    orbit(c,720,330,440,220,-.32,-t*.13,-t*.13+1.2,p.secondary,1.4,.34);
  }
  if(s>=7){
    // Resurrection silhouette and radiant vertical ascent.
    dot(c,1040,190,118,p.primary,.20+.1*pulse);
    curve(c,[[1040,530],[1030,420],[1045,300],[1040,115]],p.primary,12,.24+.12*pulse);
    curve(c,[[1040,530],[1030,420],[1045,300],[1040,115]],'#eaffff',2.2,.72);
    orbit(c,1040,155,100,32,-.2,t*.22,t*.22+2.3,p.secondary,2.3,.54);
    for(let i=0;i<4;i++)orbit(c,1040,260,55+i*28,22+i*10,-.3,-t*.12+i,-t*.12+i+1.45,p.primary,1.7,.34);
  }
  if(s===8){
    orbit(c,1040,190,160,52,-.2,t*.15,t*.15+2.8,p.secondary,3,.58);
    for(let i=0;i<18;i++){
      const a=t*.08+i*TAU/18;
      star(c,1040+cos(a)*150,190+sin(a)*49,4,p.primary,.62);
    }
  }
}
function killjoy(c,s,t,q,p){
  const pulse=.5+.5*sin(t*1.7);
  // Amber engineering telemetry and a violet Lockdown field.
  for(let i=0;i<s*(3+q);i++){
    const u=fract(t*(.04+.01*(i%3))+i*.618);
    const x=790+((i*113)%390)+14*sin(t*.6+i),y=630-u*570;
    dot(c,x,y,3+i%4,i%2?p.primary:p.secondary,sin(Math.PI*u)*(.15+.045*s));
  }
  if(s>=2){
    dot(c,1080,505,55,p.primary,.13+.07*pulse);
    orbit(c,1080,505,72,25,-.2,t*.38,t*.38+2,p.primary,1.8,.45);
  }
  if(s>=3){
    for(let i=0;i<4;i++){const a=t*.3+i*TAU/4;dot(c,1080+cos(a)*58,505+sin(a)*21,5,p.secondary,.55);}
    curve(c,[[840,620],[930,540],[1050,590],[1180,455]],p.primary,2,.28);
  }
  if(s>=4){
    for(let i=0;i<s-2;i++){const u=fract(t*.16+i/(s-2));orbit(c,1050,440,48+u*130,18+u*48,-.25,t*.22+i,t*.22+i+1.6,p.secondary,1.7,(1-u)*.58);}
    dot(c,1050,440,58,p.primary,.15+.08*pulse);
  }
  if(s>=6){
    orbit(c,800,330,430,210,-.32,t*.12,t*.12+1.15,p.secondary,2,.30);
    orbit(c,800,330,440,220,-.32,-t*.10,-t*.10+1.1,p.primary,1.4,.28);
  }
  if(s>=7){
    dot(c,1050,330,125,p.secondary,.18+.12*pulse);
    orbit(c,1050,330,155,55,-.25,t*.18,t*.18+2.5,p.secondary,3,.54);
    for(let i=0;i<8;i++){const a=t*.1+i*TAU/8;star(c,1050+cos(a)*145,330+sin(a)*50,4,p.primary,.58);}
  }
  if(s===8){orbit(c,1050,330,205,72,-.25,-t*.14,-t*.14+3,p.primary,3,.62);}
}
function deadlock(c,s,t,q,p){
  const pulse=.5+.5*sin(t*1.4);
  // Cold-blue nanowire geometry, anchor nodes and the Annihilation tether.
  for(let i=0;i<s*(3+q);i++){
    const u=fract(t*(.035+.01*(i%4))+i*.618);
    const x=780+((i*107)%405)+18*sin(t*.45+i),y=640-u*590;
    dot(c,x,y,2.5+i%4,p.primary,sin(Math.PI*u)*(.14+.05*s));
  }
  if(s>=2){
    dot(c,1090,475,48,p.primary,.14+.08*pulse);
    orbit(c,1090,475,65,22,-.3,t*.28,t*.28+2,p.primary,1.6,.45);
  }
  if(s>=3){
    for(let i=0;i<4;i++){const a=t*.2+i*TAU/4;dot(c,1090+cos(a)*70,475+sin(a)*26,5,p.secondary,.55);}
    curve(c,[[790,610],[910,520],[1040,590],[1185,405]],p.primary,2,.32);
  }
  if(s>=4){
    for(let i=0;i<5;i++){
      const x=850+i*68, y=250+(i%2)*45;
      curve(c,[[x,y],[x+40,y-35],[x+55,y+45],[x+100,y+15]],p.secondary,1.4,.28+.08*pulse);
    }
    orbit(c,1050,340,150,52,-.25,t*.2,t*.2+1.8,p.primary,1.8,.4);
  }
  if(s>=6){
    orbit(c,760,350,450,235,-.3,-t*.13,-t*.13+1.3,p.primary,2,.34);
    orbit(c,760,350,460,242,-.3,t*.12,t*.12+1.1,p.secondary,1.4,.36);
  }
  if(s>=7){
    dot(c,1050,300,120,p.primary,.19+.1*pulse);
    for(let i=0;i<7;i++){
      const a=t*.16+i*TAU/7;
      const x=1050+cos(a)*140,y=300+sin(a)*48;
      orbit(c,x,y,28,10,a,0,TAU,p.secondary,1.8,.45);
      dot(c,x,y,7,p.primary,.55);
    }
    curve(c,[[920,470],[990,400],[1090,390],[1185,300]],p.secondary,3,.48);
  }
  if(s===8){
    orbit(c,1050,300,190,66,-.3,t*.12,t*.12+2.8,p.primary,3,.58);
    for(let i=0;i<12;i++){const a=t*.08+i*TAU/12;dot(c,1050+cos(a)*182,300+sin(a)*63,5,p.secondary,.64);}
  }
}
const effects={cosmic,orbital,rebirth,tide,chamber,sage,killjoy,deadlock}
export function drawControllerEnergy(c,p,s,t,quality=1){
  c.clearRect(0,0,W,H)
  if(!s)return
  if(!effects[p.style]) { drawNewAgentEnergy(c,p,s,t,quality); return }
  c.save();c.globalCompositeOperation='lighter'
  effects[p.style](c,s,t,quality,p)
  c.restore()
}
