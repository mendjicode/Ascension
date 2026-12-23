#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 outColor;
uniform int tier;
uniform float time;   // radians, one seamless cycle
uniform float focus;
uniform float aspect;
uniform float detail;
uniform vec2 cursor;
uniform float rise;   // -1 outside a promotion, otherwise 0..1
const float PI = 3.14159265359;
const float TAU = 6.28318530718;
float t;
vec2 loop;
mat2 rot(float a){float c=cos(a), s=sin(a);return mat2(c,s,-s,c);}
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
vec2 rand2(vec2 p){return vec2(hash(p),hash(p+37.38));}
float noise(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
float fbm(vec2 p){
    mat2 w=mat2(1.71,1.18,-1.18,1.71);
    float v=.55*noise(p);
    p=w*p+9.1; v+=.26*noise(p);
    p=w*p+4.4; v+=.13*noise(p);
    if(detail>0.35){p=w*p+4.2;v+=.06*noise(p);}
    return v;
}
float line(float dist,float w){return w/(abs(dist)+w);}
float heat(float d,float w){return 1./(1.+sq(d/w));}
float star(vec2 p,float width){
    vec2 a=abs(p)/width;
    float r=dot(a,a);
    return .7/(.023+3.8*r)+.65/(.08+17.*a.x+sq(a.y))+.35/(.1+23.*a.y+2.*sq(a.x));
}
float dust(vec2 p,float scale,float seed,float size){
    vec2 g=p*scale+seed;
    vec2 id=floor(g);
    vec2 rs=rand2(id);
    vec2 d=(fract(g)-.5-(rs-.5)*.81);
    float s=dot(d,d)/(size*size);
    float a=rs.x*rs.y;
    return (1.-smoothstep(.275,.497,max(abs(fract(g).x-.5),abs(fract(g).y-.5))))*(3./(1.+s*2.)+.22/(.65+s*.16)) * a*a * (.63+.37*sin(t*3.+rs.y*24.));
}
vec3 spectrum(float a){
    return .55+.44*cos(a+vec3(.25,4.27,2.1));
}
// A continuous helix, with braided strands at different depths.
vec3 helix(vec2 p){
    p=rot(-.26)*p;
    float x=p.x, y=p.y;
    vec3 c=vec3(.004,.045,.055);
    c+=vec3(.002,.18,.088)*heat(y,.3);
    for(int k=0;k<2;k++){
        float a=7.65*x-2.*t+float(k)*PI;
        float z=cos(a);
        float h=.26+.08*sin(x*3.+t);
        float mid=h*sin(a);
        float d=(y-mid)/sqrt(1.+sq(z*h*7.65));
        float str=0.;
        for(int i=0;i<5;i++){
            float f=float(i)-2.;
            float q=(y-h*sin(a+.055*f)-.008*f*cos(13.*x+t))/sqrt(1.+sq(z*2.1));
            str+=heat(q,.0037+.001*cos(f))* (.6+.24*sin(13.*x+t*4.+f));
        }
        float depth=.27+.73*smoothstep(-1.,1.,z);
        vec3 green=mix(vec3(.015,.66,.55),vec3(.26,1.,.34),.5+.5*sin(x*3.+t));
        c+=depth*(green*(.75*str+.52*heat(d,.035)+.32*heat(d,.11))+
               vec3(.56,1.,.79)*heat(d,.0042)*(.66+.38*cos(x*9.-t*3.)));
        vec2 dotP=vec2(fract((x-t/PI)/.999999)-.5, y-mid);
        c+=green*.75*depth*star(dotP,.037);
    }
    c+=vec3(.25,.95,.52)*dust(p+.064*loop,14.,8.,.065);
    return c;
}
// A branching electrical discharge over a field of travelling ion trails.
float bolt(float x,float seed,float drift){
    vec2 s=vec2(x,seed)+drift*vec2(cos(t*3.+seed),sin(t*3.+seed));
    float b=.34*(noise(s*3.1)-.5)+.19*(noise(s*7.+loop)-.5);
    b+=.09*(noise(s*19.-loop)-.5)+.046*(noise(s*50.)-.5);
    if(detail>.32)b+=.022*(noise(s*123.+loop)-.5);
    return b;
}
vec3 storm(vec2 p){
    p=rot(-.16)*p;
    vec3 ice=vec3(.028,.48,1.);
    float x=p.x,y=p.y+.058*sin(x*4.+t);
    vec3 c=vec3(.008,.028,.088);
    float flash=pow(.5+.5*sin(5.*t+.9*sin(t*2.)),6.);
    float current=y-bolt(x,11.3,.14);
    float lead=.43+.57*sq(sin(4.3*x-3.*t));
    c+=ice*heat(current,.16)*(.31+flash*.18)+ice*1.1*heat(current,.027);
    c+=vec3(.91,.97,1.)*heat(current,.006)*2.1;
    for(int i=1;i<=3;i++){
        float k=float(i);
        float path=current+(.25+.35*abs(sin(4.*x+k)))*bolt(x+k,13.*k,.29)+(.25+.11*sin(t*3.+k))*sin(k*4.+t+x*(2.+k*.74))+.06*(k-2.);
        c+=ice*(heat(path,.017)*.59+heat(path,.0048)*.84)*lead;
        c+=vec3(.4,.92,1.)*heat(path,.0029)*lead;
    }
    for(int j=0;j<5;j++){
        float i=float(j);
        float d=y+.20*sin(3.*x+t+i*.8)+.06*(i-2.);
        c+=vec3(.018,.28,.63)*heat(d,.0033)*sq(.5+.5*cos(6.*x+i-3.*t));
    }
    vec2 str=p*vec2(3.2,39.);
    c+=vec3(.15,.55,1.)*dust(str+vec2(1.4*loop.x,.01),1.,37.,.14);
    c+=vec3(.08,.64,1.)*star(vec2(fract(x*.7-t/TAU)-.5,current),.034)*(.7+flash);
    return c;
}
// Perspective disk and lensing around a violet event horizon.
vec3 singularity(vec2 p){
    p=rot(-.22-.06*sin(t))*p;
    float r=length(p);
    float a=atan(p.y,p.x+.00001);
    vec2 warp=rot(.36/(r+.15)+t)*p;
    float clouds=fbm(warp*3.3+loop*1.2);
    clouds+=.34*fbm(6.*warp+clouds*3.);
    vec3 c=vec3(.026,.012,.082)+vec3(.34,.044,.65)*pow(sat(clouds),3.)*1.3;
    c+=vec3(.43,.26,1.)*dust(warp,14.,6.,.058);
    c+=vec3(1.,.7,1.)*dust(p+.01*loop,28.,36.,.045);
    float core=.174+.008*sin(t);
    float lens=r-core;
    float k=1.+.21/(r+.18);
    float rd=length(vec2(p.x,p.y*4.5/k));
    float angle=atan(p.y*3.,p.x+.0001);
    vec2 z=rot(angle-t*2.+4.4*log(.1+rd))*vec2(1.2,0.);
    float f=fbm(z+vec2(rd*9.,0.));
    float band=heat(rd-.43,.146)+.36*heat(rd-.65,.32);
    float ring=.5+.5*sin(rd*103.+f*12.);
    c+=mix(vec3(.38,.08,1.),vec3(.98,.47,.95),f)*band*(.43+ring*.45+f*.79);
    c+=vec3(.85,.51,1.0)*heat(rd-.36+f*.029,.017);
    c*=smoothstep(-.012,.013,lens);
    c+=vec3(.61,.14,1.)*(line(lens,.023)+.28*heat(lens,.12));
    c+=vec3(1.,.69,.99)*heat(lens,.006)*1.6;
    float front=p.y+.056+.025*cos(6.*p.x-t);
    c+=vec3(.83,.45,1.2)*heat(front,.012)*heat(p.x,.43);
    c+=vec3(.86,.64,1.)*star(p-vec2(cos(t),sin(t))*core,.043);
    return c;
}
// Triangular cut glass with parallax, lit edges and moving reflections.
vec3 crystal(vec2 p){
    vec3 c=vec3(.075,.008,.072);
    vec2 s=rot(.38+.1*sin(t))*p;
    for(int j=0;j<2;j++){
        float layer=float(j);
        vec2 g=s*vec2(2.9+layer*2.8,1.85+1.6*layer)+vec2(3.4,6.1)+loop*(.21+layer*.13);
        g.x+=g.y*.39;
        vec2 id=floor(g);
        vec2 h=fract(g);
        float flip=step(.5,hash(id));
        if(flip>.5)h.x=1.-h.x;
        float f=step(h.y,h.x);
        vec2 tri=f>.5?vec2(h.y,1.-h.x):vec2(h.x,1.-h.y);
        float edge=min(min(tri.x,tri.y),abs(h.x-h.y)*.71);
        vec2 q=rand2(id+f*19.);
        float phase=TAU*q.x;
        vec3 tint=mix(vec3(.72,.018,.27),vec3(.62,.10,.95),q.y);
        float gleam=.5+.5*sin(phase+t*2.+h.x*1.3+h.y*.91);
        float bar=fract(1.11*tri.y+.4*tri.x+q.y*2.+.22*sin(phase+t));
        vec3 b=tint*(.08+1.5*pow(gleam,4.)+bar*.22);
        b+=vec3(1.,.52,.83)*pow(bar,14.)*gleam;
        b+=vec3(1.,.36,.63)*heat(edge,.009)*(.15+.87*gleam);
        b+=vec3(1.,.86,.94)*heat(edge,.002)*gleam*gleam;
        b*=.48+.85*sq(q.y);
        c+=b*(j==0?.77:.32);
    }
    c+=vec3(.96,.13,.48)*heat(p.y+.147*sin(4.*p.x+t),.29)*.28;
    for(int i=0;i<4;i++){
        float a=float(i);
        vec2 at=vec2((a-1.6)*.52,.27*sin(a*7.+t))+.085*vec2(cos(t+a),sin(t*2.+a));
        c+=vec3(1.,.7,.91)*star(rot(.38*sin(t))* (p-at),.061)*(.45+.44*sin(9.*a+2.*t));
    }
    c+=vec3(1.,.67,.9)*dust(p+.092*loop,15.,31.,.095);
    return c;
}
float liquid(vec2 q){
    float f=fbm(q*.8+loop*.53);
    return sin(q.y*3.+f*6.5+.9*sin(q.x*1.6+t))*.43+f*.68+.21*cos(q.x*2.2+q.y+f*7.+t);
}
vec3 molten(vec2 p){
    vec2 q=rot(-.48)*p*1.69;
    q+=.34*loop+.072*vec2(sin(4.*q.y+t),cos(3.*q.x-t));
    float k=.013;
    float h=liquid(q);
    float x=liquid(q+vec2(k,0.))-h, y=liquid(q+vec2(0.,k))-h;
    vec3 n=normalize(vec3(x,y,k*2.3));
    vec3 ref=reflect(vec3(0.,0.,-1.),n);
    float v=ref.y*.64+ref.x*.36+.17*sin(4.*h+t);
    float band=smoothstep(.18,.58,v);
    vec3 c=vec3(.095,.038,.007)+vec3(1.,.48,.018)*(.21*band+.31*heat(v-.15,.13));
    c+=vec3(1.,.65,.095)*(.67*heat(h-.41,.15)+.5*heat(h+.019,.061));
    c+=vec3(1.4,.91,.32)*(heat(v-.6,.055)+.68*heat(h-.41,.035)+.27*heat(v+.35,.04));
    c+=vec3(1.,.91,.54)*pow(sat(dot(ref,normalize(vec3(.56,.38,.96)))),22.)*2.;
    float u=.65*cos(t);
    vec2 g=p-vec2(u,.19*sin(t*2.));
    c+=vec3(1.,.62,.12)*star(g,.098);
    c+=vec3(.99,.52,.06)*heat(g.y,.009)*heat(g.x,.54)*.58;
    c+=vec3(1.,.68,.22)*dust(p+.084*loop,14.,21.,.12);
    return c;
}
// Nearest two moving Voronoi sites define the fault lines.
vec2 fractures(vec2 p){
    vec2 g=floor(p),f=fract(p);
    vec2 nearest=vec2(20.);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 o=vec2(float(x),float(y)),h=rand2(g+o);
        vec2 d=o+.5+.42*sin(TAU*h+t)-f;
        float z=dot(d,d);
        nearest=vec2(min(z,nearest.x),min(nearest.y,max(z,nearest.x)));
    }
    return vec2(nearest.y-nearest.x,nearest.x);
}
vec3 rupture(vec2 p){
    float r=length(p);
    vec2 q=rot(.36)*p;
    q+=.14*loop + .07*sin(q.yx*6.+t);
    vec2 u=fractures(q*vec2(3.4,1.9));
    float crack=u.x;
    float flame=fbm(p*3.+vec2(0.,2.)*loop+u.x*.35);
    float plasma=fbm(p*6.+vec2(1.,.4)*loop+flame*4.);
    float lava=sat((flame*.61+plasma*.65-.36)*2.1);
    vec3 red=vec3(1.,.017,.04);
    vec3 c=vec3(.047,.004,.014)+red*(pow(lava,3.)*.8+.17*heat(crack,.15));
    c+=vec3(1.,.20,.049)*pow(lava,10.)*.7;
    float streak=p.y-.22*p.x+.17*sin(3.*p.x+t)+.055*cos(7.*p.x-3.*t);
    float b=streak+bolt(p.x,42.,.18)*.77-.22*cos(4.5*p.x+t);
    float arc=streak*1.1-.73*bolt(p.x,16.,.2)+.24*cos(t*4.+p.x*2.7);
    c*=.23+.77*smoothstep(.04,.44,plasma-.55*u.x);
    c+=red*(heat(b,.045)*1.5+heat(arc,.021)+heat(crack,.043)*1.24);
    c+=vec3(1.,.37,.19)*heat(crack,.009)*(.87+.57*sin(t*4.+p.x*6.));
    c+=vec3(1.,.74,.56)*(heat(b,.007)*1.75+heat(arc,.004));
    c+=vec3(1.,.21,.04)*dust(p*vec2(.4,1.3)+loop*.2,24.,1.4,.09);
    c+=vec3(1.,.4,.18)*star(vec2(fract(.5+p.x*.72-t/TAU)-.5,b),.082);
    return c;
}
// Eight-sided, double-ended prism. Each facet samples its own reflected spectrum.
vec3 prism(vec2 p,float a,out float coverage){
    float z=abs(p.y),h=.314,w=.159;
    float span=max(.00001,1.-z/h);
    float u=clamp(p.x/(span*w),-.999,.999);
    float theta=asin(u);
    float face=(theta+a)*8./TAU;
    float cell=floor(face);
    float normal=(cell+.5)*TAU/8.-a;
    float aperture=pow(cos((fract(face)-.5)*.8),-1.);
    float edge=z/h+abs(p.x)/w*aperture;
    coverage=1.-smoothstep(.97,1.,edge);
    float caustic=cos(normal*3.+2.*t+p.y*6.);
    float f=fract(face);
    vec3 c=mix(vec3(.1,.096,.3),vec3(.86,.95,1.),.18+.75*sq(sin(normal*2.+t+sign(p.y)*.71)));
    vec3 prismTone=spectrum(normal*2.+a+p.y*7.);
    c*=.38+prismTone*.88;
    float facet=step(.51+sign(p.y)*.18*(f-.5),span);
    c*=.53+.47*step(.5,fract(cell*.5+facet*.5+float(p.y<0.)*.5));
    float inner=abs(span-.51-sign(p.y)*.18*(f-.5));
    c+=vec3(.69,.85,.98)*line(inner,.012);
    c+=spectrum((a+.5)*3.+f+span*.5)*heat(span-.51+.4*sin(2.*normal),.13)*.49;
    c+=mix(prismTone,vec3(1.),.56)*(.06+heat(f-.51-.42*caustic,.11))*span;
    c+=vec3(.81,.9,1.)*(line(min(f,1.-f),.036)+.7*line(edge-1.,.038)+.54*line(z,.008));
    return c;
}
vec3 splinters(vec2 p, float seed) {
    // Suspended glass splinters with a different normal on every facet.
    float h=seed*15.37;
    float arm=.46+.48*fract(seed*.723);
    vec2 center=rot(.36)*vec2((mod(seed,2.)<.5?-1.:1.)*arm,
                    .33*sin(h+t)-.17*sin(arm*11.));
    vec2 theta=rot(h+sin(h)+t)*(p-center);
    theta/=vec2(.02+.019*fract(seed*.93), .043+.056*fract(seed*.61));
    float edge=abs(theta.y)+abs(theta.x);
    float cover=1.-smoothstep(.88,1.,edge);
    float shade=dot(sign(theta),vec2(.28,.2));
    vec3 c=mix(spectrum(seed*3.+t),vec3(.69,.93,1.),.56);
    float glow=pow(.5+.5*cos(t*2.+seed*21.),5.);
    return c*((.58+shade+glow*.52)*cover+line(edge-1.,.04)*.55*cover+.16*heat(edge,1.3)*glow);
}
vec3 ascension(vec2 p){
    float r=length(p),a=atan(p.y,p.x+.00001);
    vec2 lens=p*(1.+.037/(r*r+.053));
    lens+= .017*sin(vec2(5.,6.)*lens.yx+t);
    float n=fbm(rot(.16*sin(t))*lens*2.9+loop*.71);
    float n2=fbm(lens*6.+n*3.+loop*.7);
    vec3 c=vec3(.014,.019,.063);
    float haze=pow(sat(n*.94+n2*.55-.19),4.);
    vec3 tint=mix(vec3(.16,.27,.87),vec3(.69,.24,.68),.5+.5*sin(p.x*3.+n+t));
    c+=tint*haze*.67;
    c+=vec3(.68,.77,1.)*dust(lens,19.,1.,.066)+vec3(1.,.8,.93)*dust(p+.05*loop,9.,11.,.074);
    // Two counter-propagating ribbons with spectral shear.
    for(int i=0;i<2;i++){
        float side=i==0?-1.:1.;
        float x=lens.x, k=3.1*x+side*t+.7*side;
        float y=lens.y-.16*sin(2.6*x+side*t)*side-.16*sin(x*1.6)+.08*cos(4.6*x+side*t);
        y+=.11*side*(n-.5);
        float spacing=.058+.043*cos(k);
        float fold=y/max(spacing,.009);
        vec3 hue=mix(spectrum(fold*1.16+k*.7+t),vec3(.58,.68,1.),.29);
        float stroke=heat(y,.026)+.38*heat(y,.11);
        float thread=pow(sat(.5+.5*sin(fold*9.+n2*4.)),6.);
        c+=mix(hue,vec3(.91,.97,.99),.22)*stroke*(.46+.33*n);
        c+=mix(hue,vec3(1.),.43)*heat(fold,.89)*(.48*thread+.88*heat(fold,.068));
        float vein=(y+.035*side)*9.1+sin(x*2.4-t*side);
        c+=mix(hue,vec3(1.),.24)*(.38*line(vein,.014)+.13*heat(vein,.32));
        c+=hue*pow(sat(.5+.5*cos(fold*14.+n*9.)),9.)*heat(fold,2.)*.37;
    }
    for(int i=1;i<=8;i++)c+=splinters(p,float(i));
    float halo=.319+.015*sin(t*2.);
    float arc=.5+.5*cos(a*3.+t*2.);
    vec3 opal=mix(vec3(.87,.86,1.),spectrum(a*3.-t*2.+r*5.),.43);
    c+=opal*(.26*heat(r-halo,.052)+.51*heat(r-halo,.004)*arc+line(r-halo-.022,.0016)*.52);
    c+=opal*.29*heat(r,.36);
    vec2 orbit=rot(.38+.13*sin(t))*p;
    float ellipse=length(orbit*vec2(1.,3.55));
    float ell=.49+.038*cos(2.*t);
    float oflare=pow(.5+.5*sin(atan(orbit.y*3.55,orbit.x+.0001)*2.-t*2.),3.);
    c+=opal*line(ellipse-ell,.007)*(.31+oflare*.62);
    float cov;
    vec3 stone=prism(p,2.*t,cov);
    c=mix(c,stone*vec3(.82,.85,1.),cov);
    vec2 starAt=vec2(cos(t),sin(t))*halo;
    c+=vec3(.71,.91,1.)*star(p-starAt,.062);
    c+=vec3(.98,.65,.95)*star(p+starAt,.046);
    c+=vec3(.83,.94,1.)*star(p-vec2(0.,.29),.074);
    c+=vec3(.96,.75,.98)*star(p+vec2(0.,.29),.049);
    // Bright central light and fine streaks on the front orbit.
    c+=opal*(heat(ellipse-ell,.019)*(1.-smoothstep(-.15,.04,orbit.y))*.81+heat(p.y,.004)*heat(p.x,.29)*.57);
    c+=vec3(.98,.92,1.)*dust(lens+.08*loop,8.,29.,.105);
    float phi=a+.12*sin(2.*t+r*5.);
    float rays=pow(.5+.5*cos(29.*phi),6.)*pow(.5+.5*sin(phi*7.+t),2.);
    c+=opal*rays*.38*heat(r-.34,.09);
    c+=mix(vec3(.58,.78,1.),vec3(1.,.74,.94),smoothstep(-.78,.78,p.x))*line(p.y,.003)*.6;
    c+=vec3(.77,.85,1.)*(line(p.x,.0015)*.8+line(p.y-.29,.0017)*heat(p.x,.31));
    c*=1.-.38*smoothstep(.15,.43,abs(p.y))*smoothstep(.22,.74,abs(p.x));
    return c;
}
void main(){
    t=time;
    loop=vec2(cos(t),sin(t));
    vec2 p=(uv-.5)*vec2(aspect,1.);
    p-=cursor*.05*focus;
    float surge=rise<0.?0.:sin(PI*rise);
    float wave=rise<0.?0.:heat(length(p)-rise*1.43,.045)*surge;
    p*=1.-.065*focus+.21*wave;
    vec3 c;
    if(tier==2)c=helix(p);
    else if(tier==3)c=storm(p);
    else if(tier==4)c=singularity(p);
    else if(tier==5)c=crystal(p);
    else if(tier==6)c=molten(p);
    else if(tier==7)c=rupture(p);
    else c=ascension(p);
    c*=1.+.42*focus+.49*surge+wave*1.4;
    c+=wave*vec3(.48,.49,.59);
    float f=dot(uv-.5,uv-.5);
    c*=1.08-.66*f;
    // Filmic shoulder and a small amount of dithering in dark regions.
    c=vec3(1.)-exp(-max(c,vec3(0.))*1.36);
    c=pow(c,vec3(.85));
    if(detail>.7)c+=(hash(gl_FragCoord.xy)-.5)*.022;
    outColor=vec4(c,1.);
}
