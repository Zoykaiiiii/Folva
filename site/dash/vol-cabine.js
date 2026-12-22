// La vue intérieure du Vol de focus (maquette validée par Damien le 22 déc. 2026) : le hublot, la piste sous la pluie,
// le décollage, les nuages, la croisière au couchant, le jour qui se lève et l'atterrissage au soleil.
// Tout se calcule depuis l'heure d'arrivée : un rechargement retombe au même endroit du vol.
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const image = nom => new URL(`../assets/vol/${nom}.webp`, import.meta.url);
const ROLL = 3, LIFT = 13, STOP = 7, TOP = 2.66; // secondes au sol, vraies ; km d'altitude
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), S = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const HOLE = { w: .588, h: .745 }; // le hublot dans la photo, en hauteurs d'image
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
// L'extérieur : un seul monde. Le sol est à 0, la couche de nuages entre 1,5 et 2,35 km, la caméra regarde de côté.
const WORLD = `precision highp float;
varying vec2 v; uniform sampler2D noise; uniform float asp, x0, alt, tilt, bank, speed, t, seed, fair;
float hash(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 uv=i.xy+vec2(37.,239.)*i.z+f.xy; vec2 a=texture2D(noise,(uv+.5)/256.).yx; return mix(a.x,a.y,f.z); }
float n2(vec2 p){ return n3(vec3(p,.5)); }
vec3 SUN;
vec3 sky(vec3 rd,float hi){
  float y=max(rd.y,0.);
  vec3 low=mix(vec3(.40,.43,.52),vec3(.13,.19,.31),smoothstep(0.,.4,y)); low+=vec3(.34,.17,.05)*exp(-y*16.)*(.45+.55*smoothstep(.75,-.5,rd.x));
  vec3 top=mix(vec3(1.,.77,.42),vec3(.93,.68,.57),smoothstep(0.,.10,y)); top=mix(top,vec3(.62,.66,.73),smoothstep(.07,.24,y)); top=mix(top,vec3(.30,.44,.63),smoothstep(.2,.55,y));
  float s=max(dot(rd,SUN),0.); top=mix(top,vec3(1.,.80,.58),pow(s,18.)*.6); top+=vec3(.35,.16,.12)*pow(s,900.);
  vec3 day=mix(vec3(.80,.90,.97),vec3(.42,.66,.91),smoothstep(0.,.2,y)); day=mix(day,vec3(.17,.42,.78),smoothstep(.12,.6,y)); day+=vec3(.16,.13,.07)*pow(s,5.);
  return mix(mix(low,top,hi),day,fair);
}
float den(vec3 p,int o){
  float h=(p.y-1.5)/.85; vec3 q=p*vec3(1.55,2.1,1.55)+vec3(0.,0.,seed);
  float f=.5*n3(q); q=q*2.03+3.1; f+=.25*n3(q); q=q*2.05+1.7; f+=.135*n3(q);
  if(o>3){ q=q*2.1; f+=.075*n3(q); q=q*2.2; f+=.036*n3(q); } else f+=.055;
  float big=n2(p.xz*.23+seed)*.16;
  return clamp((f+big-mix(.34,.84,h)-fair*.165)*6.5,0.,1.)*smoothstep(0.,.1,h);
}
// Une rangée de lampes à la distance z : la tête, son halo, son reflet sur le sol mouillé, étirés par la vitesse.
vec3 lamps(vec3 ro,vec3 rd,float z,float gap,float h,float r,vec3 c,float off){
  float k=z/rd.z,x=ro.x+rd.x*k+off,y=ro.y+rd.y*k,b=speed*.012; float dx=max(abs(mod(x,gap)-gap*.5)-b,0.);
  float d=length(vec2(dx,y-h)),e=r*r/(r*r+b*r*.7); float g=e*(1.3*exp(-d*d/(r*r))+.16*exp(-d/(r*4.5)));
  if(y<0.) g+=e*.42*exp(-ro.y*55.)*exp(-dx*dx/(r*r*1.7))*exp(y/(h*5.+z*.05))*(.55+.9*n2(vec2(x*2200.,y*5200.)));
  return c*g;
}
vec3 ground(vec3 ro,vec3 rd,float k){
  vec2 p=ro.xz+rd.xz*k; float near=exp(-k*7.); vec3 c;
  // Au loin : parcelles, bois, routes et villes qui s'allument.
  vec2 q=mat2(.86,.5,-.5,.86)*p; vec2 cell=floor(q*vec2(2.6,3.7)+n2(q*1.3)*.9); float parcel=hash(cell);
  c=mix(vec3(.050,.066,.072),vec3(.115,.118,.100),parcel)*(.72+.5*n2(p*21.)); c=mix(c,vec3(.030,.044,.052),smoothstep(.55,.7,n2(p*1.9+9.)));
  float town=smoothstep(.50,.80,n2(p*.55+4.)*.65+n2(p*1.7)*.4)*smoothstep(.45,1.3,p.y);
  vec3 dc=mix(vec3(.29,.39,.20),vec3(.66,.60,.31),step(.52,parcel)); dc=mix(dc,vec3(.40,.53,.22),step(.8,parcel)); dc*=.80+.36*n2(p*21.); dc=mix(dc,vec3(.13,.27,.14)*(.75+.5*n2(p*60.)),smoothstep(.50,.62,n2(p*1.9+9.)));
  float px=k*.0026; vec2 a=q*13.,ia=floor(a),fa=a-ia-.5; float r1=hash(ia+7.); vec2 o=(vec2(hash(ia),hash(ia+3.))-.5)*.7;
  float sz=max(.055,px*13.*.8),spot=exp(-dot(fa-o,fa-o)/(sz*sz))*min(1.,.055*.055*6./(sz*sz));
  vec2 b=q*5.; float road=min(abs(fract(b.x)-.5),abs(fract(b.y+.3)-.5)); float bead=.5+.5*sin((b.x+b.y)*42.); 
  c+=vec3(1.,.66,.30)*town*(step(.35,r1)*spot*2.6+exp(-road*road/(.0006+px*px*22.))*.34*mix(bead,.5,clamp(px*30.,0.,1.))*min(1.,.02/(px*5.+.005)))+vec3(.20,.115,.05)*town*.8;
  float lots=hash(floor(q*26.)); dc=mix(dc,mix(vec3(.74,.70,.65),vec3(.70,.50,.40),step(.55,lots))*(.72+.4*hash(floor(q*26.)+5.)),clamp(town*1.5,0.,.85)*mix(step(.3,lots),.6,clamp(px*20.,0.,1.)));
  dc=mix(dc,vec3(.80,.79,.76),exp(-road*road/(.00025+px*px*22.))*.5*min(1.,.02/(px*5.+.005)));
  // La mer, au bout de la plaine, avec les éclats du soleil.
  float shore=2.1+n2(vec2(p.x*.55,1.))*1.5+n2(vec2(p.x*3.,2.))*.22,sea=smoothstep(shore,shore+.03,p.y); vec3 water=mix(vec3(.16,.55,.62),vec3(.07,.31,.52),smoothstep(0.,.7,p.y-shore)); water+=vec3(.75,.72,.6)*pow(n2(p*vec2(60.,110.)+t*.6),6.)*.5; dc=mix(dc,vec3(.88,.80,.62),smoothstep(shore-.05,shore,p.y)); dc=mix(dc,water,sea);
  c=mix(c,dc,fair);
  // Tout près : piste mouillée, ligne blanche, herbe, voie de circulation.
  float bl=1./(1.+speed*260.); float grain=n2(vec2(p.x*900.*bl,p.y*1500.))*.5+n2(vec2(p.x*160.*bl,p.y*420.))*.5;
  vec3 tar=vec3(.055,.068,.095)*(.7+.6*grain); vec3 wet=sky(vec3(rd.x,-rd.y,rd.z),0.); tar=mix(tar,wet*.62,(1.-fair)*(.18+.5*pow(1.-clamp(-rd.y,0.,1.),5.)*(.6+.5*grain))); tar=mix(tar,vec3(.38,.39,.41)*(.82+.3*grain),fair);
  vec3 grass=vec3(.034,.052,.045)*(.6+.8*n2(vec2(p.x*330.*bl,p.y*700.))); grass=mix(grass,vec3(.34,.42,.23)*(.72+.5*n2(vec2(p.x*330.*bl,p.y*700.))),fair);
  float strip=step(p.y,.034)+step(.15,p.y)*step(p.y,.178); vec3 field=mix(grass,tar,clamp(strip,0.,1.));
  float w=max(.0005,k*.002); field=mix(field,mix(vec3(.62,.66,.74),vec3(.95),fair),(1.-smoothstep(.0005,.0005+w,abs(p.y-.0262)))*.8*min(1.,.0011/w+.1));
  field=mix(field,vec3(.55,.46,.18),(1.-smoothstep(.0003,.0003+w,abs(p.y-.164)))*.6*min(1.,.0008/w));
  return mix(c,field,1.-smoothstep(.34,.52,p.y+n2(p*8.)*.12));
}
void main(){
  SUN=normalize(mix(vec3(-.245,.078,.966),vec3(-.30,.55,.78),fair));
  vec2 u=(v-.5)*vec2(asp,1.); float s=sin(tilt),c=cos(tilt); u=mat2(c,-s,s,c)*u;
  vec3 rd=normalize(vec3(u.x,u.y+.02,1.12)); s=sin(bank);c=cos(bank); rd.yz=mat2(c,s,-s,c)*rd.yz;
  vec3 ro=vec3(x0,alt,0.); float hi=smoothstep(1.75,2.45,alt); vec3 col=sky(rd,hi),hz=sky(normalize(vec3(rd.x,.012,rd.z)),hi);
  float lowf=1.-smoothstep(.12,.5,alt);
  if(rd.y<0.){ float k=alt/-rd.y; vec3 g=ground(ro,rd,k); col=mix(g,mix(mix(vec3(.25,.28,.36),hz,hi),vec3(.76,.87,.95),fair),1.-exp(-k*mix(mix(.10,.16,smoothstep(.3,2.,alt)),.055,fair))); }
  if(lowf>0.){
    float k=1.5/rd.z,x=ro.x+rd.x*k,y=ro.y+rd.y*k; float b=floor(x*7.),h=hash(vec2(b,3.)); float bh=.012+.022*h*h+step(.94,h)*.03; bh=mix(.006+.007*n2(vec2(x*46.,2.)),bh,step(.55,n2(vec2(floor(x*1.1),8.))));
    float in_=smoothstep(bh+.0016,bh,y)*step(-.001,y); vec3 bc=mix(vec3(.065,.08,.115),mix(vec3(.20,.33,.19),vec3(.80,.82,.85),step(.012,bh)),fair); vec2 wq=vec2(x*170.,y*260.); bc+=mix(vec3(1.,.68,.34)*step(.72,hash(floor(wq)))*.55,vec3(-.38,-.30,-.20)*step(.4,hash(floor(wq))),fair)*step(.012,bh); col=mix(col,mix(bc,hz,.3),in_*lowf);
    vec3 L=lamps(ro,rd,.031,.03,.0007,.00042,vec3(1.,.70,.30),0.)*1.5+lamps(ro,rd,.150,.045,.0007,.0006,vec3(.25,.50,1.),.01)*1.1+lamps(ro,rd,.179,.045,.0007,.0006,vec3(.25,.50,1.),.02)*.9+lamps(ro,rd,.62,.11,.011,.0018,vec3(1.,.80,.52),.03)*.9+lamps(ro,rd,1.45,.23,.021,.0034,vec3(1.,.86,.66),.05)*.9+lamps(ro,rd,1.48,.71,.047,.0028,vec3(1.,.14,.10),.05)*(.35+.65*step(.5,fract(t*.7)));
    col+=L*lowf*(1.-fair*.94);
  }
  float t0=0.,t1=40.,ay=abs(rd.y)<.0004?.0004*sign(rd.y+.00001):rd.y,a=(1.5-alt)/ay,b=(2.35-alt)/ay; t0=max(min(a,b),0.); t1=min(max(a,b),32.);
  if(t1>t0&&t0<30.){
    vec4 acc=vec4(0.); float k=t0,st=max(.036,t0*.0145); k+=st*hash(gl_FragCoord.xy+fract(t)*61.); 
    float in2=smoothstep(1.35,2.,alt); vec3 lit=mix(vec3(.50,.51,.58),vec3(1.06,.82,.66),in2),shade=mix(vec3(.21,.25,.35),vec3(.36,.35,.47),hi)+vec3(.22,.20,.19)*in2*(1.-hi); lit=mix(lit,vec3(1.04,1.03,1.),fair); shade=mix(shade,vec3(.62,.70,.82),fair);
    for(int i=0;i<STEPS;i++){
      if(k>t1||acc.a>.98) break; vec3 p=ro+rd*k; float d=den(p,k<4.5?5:3);
      if(d>.01){ float h=(p.y-1.5)/.85,dif=clamp((d-den(p+vec3(-.07,.05,.085),3))*1.5+.30,0.,1.); vec3 cc=mix(shade*(.66+.5*h),lit,clamp(dif*(.30+1.05*h)+.06,0.,1.)); cc+=vec3(.30,.14,.03)*hi*(1.-fair)*pow(max(dot(rd,SUN),0.),7.)*h;
        cc=mix(cc,hz*.97,1.-exp(-k*k*mix(.004,.0030,hi))); float al=(1.-exp(-d*st*13.))*(1.-acc.a); acc+=vec4(cc*al,al); }
      st*=1.047; k+=st;
    }
    col=mix(col,acc.rgb/max(acc.a,.001),acc.a*(1.-smoothstep(18.,30.,t0)));
  }
  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.94)),1.);
}`;
// La cabine : la photo reçoit la vraie lumière du dehors. pan et zoom servent à choisir son hublot puis à s'asseoir.
const CABIN = `precision highp float;
varying vec2 v; uniform sampler2D cab,wing,rain,world; uniform vec2 res,shake; uniform float unit,side,pan,solo,wet,flex,gain,ready; uniform vec3 light; uniform float shade[5];
const vec4 H=vec4(.5795,.474,.294,.3725); const float A=1.7768,P=.98;
float hash(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float store(float i){ for(int j=0;j<5;j++) if(abs(float(j)-i)<.5) return shade[j]; return 1.; }
void main(){
  vec2 p=(vec2((v.x-.5)*side+.5,1.-v.y)-.5)*res/unit+shake; float w=p.x+pan*P,i=clamp(floor(w/P+.5),0.,4.),x=mix(w-i*P,p.x,step(.5,solo)); if(solo>.5) i=floor(pan+.5);
  vec2 uv=vec2(H.x+x/A,H.y+p.y); vec4 c=texture2D(cab,uv); float d=box(vec2(x,p.y),H.zw,.235);
  if(ready<.5) c=vec4(vec3(.10+.75*exp(-max(d,0.)*34.)),smoothstep(-.003,.003,d));
  // Hors de la photo, la paroi continue dans le noir.
  float e=smoothstep(0.,.10,uv.y)*smoothstep(0.,.10,1.-uv.y)*smoothstep(0.,.07,uv.x)*smoothstep(0.,.07,1.-uv.x); float seam=smoothstep(P*.5,P*.5-.07,abs(x)); e*=mix(seam,1.,step(.5,solo)); if(uv.y<0.||uv.y>1.||uv.x<0.||uv.x>1.) e=0.; e=max(e,1.-smoothstep(.0,.05,d));
  float up=1.-store(i),L=dot(c.rgb,vec3(.3,.59,.11)); vec3 lamp=light*mix(.36,1.,up);
  vec3 wall=mix(vec3(L),c.rgb,.30)*lamp*(1.15+gain*2.3*smoothstep(.12,.6,L)); wall=mix(vec3(.030,.032,.038)+light*.012,wall+.004,e);
  float fall=max(d,0.); wall+=lamp*(.20*exp(-fall*15.)+.055*exp(-fall*3.6))*(.55+.45*smoothstep(-.4,.4,p.y));
  vec2 g=vec2(x/(H.z*2.),p.y/(H.w*2.))+.5; vec2 k=clamp((g-.5)*.97+.5,0.,1.); vec3 o=texture2D(world,vec2(k.x,1.-k.y)).rgb;
  if(i>1.5&&ready>.5){ vec2 q=(g-.5)*.985+.5; q.y+=flex*(1.-q.x)*(1.-q.x)*.11; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 a=texture2D(wing,q); float l=dot(a.rgb,vec3(.3,.59,.11)); o=mix(o,mix(vec3(l),a.rgb,.45)*(light*1.25+.05),a.a); } }
  if(ready>.5){ vec4 r=texture2D(rain,clamp(g,0.,1.)); vec4 r2=texture2D(rain,clamp(g-vec2(0.,.006),0.,1.)); o+=(r2.a-r.a*.6)*wet*(light*.8+.1); }
  o*=.90+.10*smoothstep(0.,-.12,d); o+=light*.035*smoothstep(.35,-.35,x+p.y);
  // Le store, levé seulement devant soi.
  float edge=mix(-H.w,H.w+.01,store(i)); vec3 blind=(vec3(.17,.18,.20)+.03*smoothstep(.0,-.3,d))*(light*.55+.35)*(1.-.25*smoothstep(edge-.03,edge,p.y)); if(p.y<edge) o=blind; else o*=mix(1.,smoothstep(-.005,.05,p.y-edge),step(.02,store(i)));
  vec3 col=mix(o,wall,c.a); col*=mix(1.-.45*smoothstep(.2,1.5,abs(p.x)),1.,.3); col+=(hash(gl_FragCoord.xy)-.5)*.012;
  gl_FragColor=vec4(col,1.);
}`;

// Le vol, seconde par seconde : roulage, accélération, cabrage, montée, croisière, descente, toucher, freinage.
// La montée et la descente durent de 24 à 75 s selon le vol ; la croisière prend tout le reste.
export function voler(t, total) {
  const s = clamp(t, 0, total), r = total - s, c = clamp(total * .1, 24, 75) / 24, up = s < total / 2;
  const q = Math.min(s - LIFT, r - STOP), f = clamp(q / (24 * c)), rise = f * f * f * (f * (f * 6 - 15) + 10), alt = .0042 + TOP * Math.pow(rise, 1.15);
  const gnd = up ? .002 * S(0, 2, s) + .078 * Math.pow(clamp((s - ROLL) / (LIFT - ROLL)), 1.4) : .072 * S(0, STOP, r), speed = q > 0 ? (up ? .08 : .072) + .15 * S(.1, 1, f) : gnd;
  const pitch = up ? 9 * S(LIFT - 1.4, LIFT + 1.6, s) - 6.5 * S(LIFT + 13 * c, LIFT + 24 * c, s) - 1.7 * S(LIFT + 24 * c, LIFT + 24 * c + 6, s) : .8 - 2.6 * S(STOP + 24 * c, STOP + 24 * c - 5, r) + 6 * S(STOP + 4, STOP + .6, r) - 4.2 * S(STOP, STOP - 2.5, r);
  const turn = up ? 9 * S(LIFT + 5 * c, LIFT + 8.5 * c, s) * (1 - S(LIFT + 12 * c, LIFT + 16 * c, s)) : 6 * S(STOP + 13 * c, STOP + 10 * c, r) * (1 - S(STOP + 7.5 * c, STOP + 5 * c, r));
  return {
    fair: S(.49, .67, s / total), alt, speed, pitch, bank: turn + Math.sin(s * .21) * .5 * f, air: q > 0, f, up,
    jolt: s > 0 && r > 0 ? Math.exp(-Math.abs(r - STOP) * 3.5) + .3 * Math.exp(-Math.abs(s - LIFT) * 3) : 0,
    wet: 1.1 * (1 - S(LIFT + 3 * c, LIFT + 14 * c, s)), flex: .25 * S(LIFT - 4, LIFT + 1, s) * S(STOP - 2, STOP + .3, r),
  };
}

export class Cabine {
  constructor(box, signal) {
    this.box = box; this.signal = signal; this.x = 0; this.sat = 0; this.z = { from: 0, to: 0, at: 0, ms: 1 }; this.res = 380; this.slow = 0;
    this.cv = Object.assign(document.createElement('canvas'), { className: 'flight-cabin', hidden: true }); this.cv.setAttribute('role', 'img');
    this.cv.addEventListener('webglcontextlost', () => { this.gl = null; this.cv.remove(); }); // la photo de la cabine reste derrière
    this.pret = this.setup().catch(e => { console.warn('Cabine : images absentes, hublot dessiné à la place.', e); });
    if (this.gl) box.prepend(this.cv); // sans WebGL, la photo de la cabine (vol.css) reste seule
    this.taille = new ResizeObserver(() => { this.hublot(); if (this.sat && (calme() || this.gele)) this.frame(performance.now(), 0); }); this.taille.observe(box);
    signal.addEventListener('abort', () => { this.figer(); this.taille.disconnect(); this.dehors?.stop(); this.dehors = null; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; this.cv.remove(); delete box.dataset.vue; }, { once: true });
  }
  // Machine trop lente : on allège le paysage plutôt que de saccader.
  pace(ms) { this.slow = ms > 58 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 24 && this.res > 180) { this.res = Math.round(this.res * .8); this.slow = 0; } }
  async setup() {
    const gl = this.gl = this.cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
    const prog = (frag, names) => {
      const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return { p, u: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)])) };
    };
    this.A = prog(WORLD.replace('STEPS', '46'), ['noise', 'asp', 'x0', 'alt', 'tilt', 'bank', 'speed', 't', 'seed', 'fair']);
    this.B = prog(CABIN, ['cab', 'wing', 'rain', 'world', 'res', 'shake', 'unit', 'pan', 'solo', 'wet', 'flex', 'gain', 'ready', 'light', 'shade', 'side']);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    // Bruit : le canal vert est le rouge décalé, une seule lecture donne deux tranches.
    const N = 256, r = new Uint8Array(N * N).map(() => Math.random() * 256), px = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; px[i] = r[y * N + x]; px[i + 1] = r[((y + N * 2 - 239) % N) * N + ((x + N - 37) % N)]; px[i + 3] = 255; }
    tex(0, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    this.worldTex = tex(1, gl.CLAMP_TO_EDGE); this.fb = gl.createFramebuffer(); this.seed = Math.random() * 40;
    const files = [['cab', 2], ['wing', 3], ['rain', 4]];
    for (const [, u] of files) { tex(u, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
    const pics = await Promise.all(['cabine', 'aile', 'pluie'].map(async n => { const rep = await fetch(image(n)); if (!rep.ok) throw Error(`${n} : ${rep.status}`); return createImageBitmap(await rep.blob(), { premultiplyAlpha: 'none' }); }));
    if (this.gl !== gl) return;
    pics.forEach((b, i) => { gl.activeTexture(gl.TEXTURE0 + files[i][1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); }); this.ready = 1;
    if (this.sat && calme()) this.frame(performance.now(), 0);
  }
  // arrivee : on vient de s'asseoir, la caméra s'approche du hublot. Sinon (reprise), on est déjà en place.
  decoller({ seat, route, endAt, total, nom, arrivee }) {
    Object.assign(this, { seat, route, endAt, total }); this.cv.ariaLabel = nom;
    this.sat = performance.now() + (arrivee ? 850 : -9e3); this.sh = this.store; this.hublot();
    let last = 0;
    const tick = now => {
      if (this.gele) return; this.raf = requestAnimationFrame(tick);
      if (this.paused || now - last < (calme() ? 1000 : 30)) return; const dt = Math.min(.1, (now - last) / 1000); if (last && !calme()) this.pace(now - last); last = now; this.frame(now, dt);
    };
    this.raf = requestAnimationFrame(tick);
  }
  image() { this.frame(performance.now(), 0); }
  figer() { this.gele = true; cancelAnimationFrame(this.raf); this.dehors?.figer(); }
  get store() { return clamp((Number(this.box.dataset.store) - 8) / 92); }
  size() { const W = this.box.clientWidth, H = this.box.clientHeight; return { W, H, one: Math.min(H * .98, W * .7 / HOLE.w), many: Math.min(H * .56, W * .5 / HOLE.w) }; }
  hole() { const { W, H, one } = this.size(), w = HOLE.w * one * .985, h = HOLE.h * one * .985; return { top: (H - h) / 2, side: (W - w) / 2, r: one * .235 }; }
  // Le store se tire sur la vitre : son curseur suit la taille du hublot.
  hublot() { const h = this.hole(); this.box.style.setProperty('--hole', `${h.top}px ${h.side}px`); }
  dive(to, ms) { this.z = { from: this.zNow(), to, at: performance.now(), ms }; }
  zNow() { const z = this.z; return z.from + (z.to - z.from) * soft(clamp((performance.now() - z.at) / z.ms)); }
  // Changer de vue : on traverse la vitre. La carte de nuit part du contour exact du hublot, et y revient.
  async changer() {
    if (this.moving || this.gele || !this.sat) return; this.moving = true;
    try {
      const back = !!this.dehors;
      if (back) this.paused = false;
      else {
        const { Nuit } = await import('./vol-nuit.js'); if (this.signal.aborted || this.gele) return;
        this.dehors = new Nuit(this.box, this); if (!this.dehors.ok) { this.dehors.stop(); this.dehors = null; return; }
      }
      this.box.dataset.vue = back ? 'dedans' : 'dehors';
      const ms = calme() ? 1 : 1250, h = this.hole(), shut = `inset(${h.top}px ${h.side}px round ${h.r}px)`, open = 'inset(0px 0px round 0px)', sky = this.dehors.box;
      this.dive(back ? 0 : 1, ms);
      const a = sky.animate((back ? [open, shut] : [shut, open]).map(clipPath => ({ clipPath })), { duration: ms, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      const b = sky.animate(back ? [{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .4 }, { opacity: 1 }], { duration: ms, fill: 'forwards' });
      await Promise.race([Promise.all([a.finished, b.finished]).catch(() => {}), new Promise(r => setTimeout(r, ms + 500))]);
      if (back) { this.dehors?.stop(); this.dehors = null; } else { a.cancel(); b.cancel(); this.paused = true; }
    } finally { this.moving = false; }
  }
  frame(now, dt) {
    const gl = this.gl, { W, H, one, many } = this.size(); if (!gl || !W) return;
    const s = clamp((Date.now() - this.endAt) / 1000 + this.total, 0, this.total), F = voler(calme() ? this.total / 2 : s, this.total);
    // Après trois heures, les coordonnées du sol manqueraient de précision : on repart de zéro dans les nuages de la descente.
    if (!F.up && F.alt < 1.95 && !this.sol) { this.sol = true; this.x = 0; }
    if (!calme()) this.x += F.speed * dt;
    this.sh += (this.store - this.sh) * (dt ? 1 - Math.exp(-dt * 14) : 1);
    const wing = this.seat[0] >= 3;
    const seat = soft(clamp((now - this.sat) / (calme() ? 1 : 2100))), z = this.zNow(), unit = Math.exp(Math.log(many) + (Math.log(one) - Math.log(many)) * seat) * Math.exp(z * 1.25);
    // Lumière du dehors : bleu de piste, blanc laiteux dans la couche, or au-dessus.
    const mid = S(1.2, 1.65, F.alt), hi = S(1.9, 2.5, F.alt), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), light = mix(mix(mix([.40, .49, .66], [.62, .62, .68], mid), [1.12, .88, .60], hi), [1.02, 1.0, .96], F.fair).map(v => v * (1 + Math.sin(s * .37) * .05 * hi));
    const r = Math.min(1.5, devicePixelRatio || 1), cw = Math.round(W * r), ch = Math.round(H * r); if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
    const hgt = this.res, wid = Math.round(hgt * HOLE.w / HOLE.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.worldTex);
    if (this.fbh !== hgt) { this.fbh = hgt; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wid, hgt, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.worldTex, 0); }
    const rough = calme() ? 0 : F.air ? .10 + .35 * Math.exp(-(((F.alt - 1.9) / .45) ** 2)) : F.speed / .08, sh = f => (Math.sin(now * .001 * f) + Math.sin(now * .00173 * f + 1.3)) * .5, bump = rough + F.jolt * 2.2, R = Math.PI / 180;
    gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, wid, hgt); gl.useProgram(this.A.p); const a = this.A.u;
    gl.uniform1i(a.noise, 0); gl.uniform1f(a.asp, wid / hgt); gl.uniform1f(a.x0, this.x); gl.uniform1f(a.alt, F.alt + (F.air ? 0 : sh(47) * .00004 * bump)); gl.uniform1f(a.tilt, -F.pitch * R + sh(31) * .0022 * bump); gl.uniform1f(a.bank, F.bank * R + sh(39) * .002 * bump); gl.uniform1f(a.speed, F.air && F.alt > .4 ? 0 : F.speed); gl.uniform1f(a.t, now / 1000 % 600); gl.uniform1f(a.seed, this.seed); gl.uniform1f(a.fair, F.fair);
    const keep = this.warm === hgt ? .72 * Math.max(S(1, 1.5, F.alt), F.fair * .7) : 0; this.warm = hgt; gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 - keep); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); // l'image se fond dans la précédente : pas de grain dans les nuages
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); gl.useProgram(this.B.p); const b = this.B.u;
    gl.uniform1i(b.world, 1); gl.uniform1i(b.cab, 2); gl.uniform1i(b.wing, 3); gl.uniform1i(b.rain, 4); gl.uniform2f(b.res, W, H); gl.uniform2f(b.shake, sh(43) * .0011 * bump, sh(53) * .0016 * bump); gl.uniform1f(b.unit, unit); gl.uniform1f(b.pan, wing ? 2 : 0); gl.uniform1f(b.solo, 1); gl.uniform1f(b.side, 'DF'.includes(this.seat[1]) ? -1 : 1);
    gl.uniform1f(b.wet, F.wet); gl.uniform1f(b.flex, F.flex + sh(9) * .05 * rough); gl.uniform1f(b.gain, .25 + .3 * Math.max(mid, F.fair) + .36 * hi * (1 - F.fair)); gl.uniform1f(b.ready, this.ready ? 1 : 0); gl.uniform3fv(b.light, light); gl.uniform1fv(b.shade, [this.sh, this.sh, this.sh, this.sh, this.sh]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.cv.hidden = false;
  }
}
