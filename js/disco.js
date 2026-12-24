// La boule disco de l'accueil, dessinée en WebGL : ciel de crépuscule, facettes et éclats de lumière.
const Disco = (() => {
  const FRAG = `precision highp float;
uniform vec2 res; uniform vec2 pos; uniform float rad; uniform float t;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 sky(float y){
  vec3 a=vec3(.030,.045,.150), b=vec3(.120,.110,.390), c=vec3(.490,.220,.560), d=vec3(1.0,.48,.62);
  y=clamp(y,0.,1.);
  vec3 s=mix(d,c,smoothstep(0.,.20,y)); s=mix(s,b,smoothstep(.12,.52,y)); return mix(s,a,smoothstep(.45,1.,y));
}
vec3 env(vec3 d){
  vec3 c=sky(d.y*.5+.45)*.75;
  float p=pow(max(dot(d,normalize(vec3(-.55,.55,.62))),0.),26.);
  float q=pow(max(dot(d,normalize(vec3(.80,.10,.55))),0.),20.);
  float r=pow(max(dot(d,normalize(vec3(-.72,-.35,.55))),0.),16.);
  float u=pow(max(dot(d,normalize(vec3(.25,.85,.45))),0.),30.);
  return c+vec3(2.6)*p+vec3(1.9,.35,1.05)*q+vec3(.25,.55,2.1)*r+vec3(1.5,1.35,1.7)*u;
}
void main(){
  vec2 f=gl_FragCoord.xy; float y=f.y/res.y;
  vec3 col=sky(y);
  vec2 v=(f-pos)/rad; float d=length(v);
  // stars
  vec2 g=floor(f/res.x*70.); float s=h(g);
  vec2 l=fract(f/res.x*70.)-.5;
  col+=smoothstep(.10,.0,length(l))*step(.965,s)*smoothstep(.45,.9,y)*(.35+.45*sin(t*1.5+s*90.));
  // light flecks thrown by the ball
  float an=atan(v.y,v.x), lr=log(max(d,.01))*5.2;
  vec2 q=vec2((an/6.28318+t*.012)*34., lr-1.); q.x+=.5*mod(floor(q.y),2.);
  vec2 id=vec2(mod(floor(q.x),34.),floor(q.y)); vec2 c=fract(q)-.5; float k=h(id+3.);
  float fl=smoothstep(.34,.12,max(abs(c.x)*1.0,abs(c.y)*1.35))*step(.52,k)*smoothstep(1.15,1.6,d)*exp(-d*.30);
  vec3 fc=k>.86?vec3(1.,.36,.66):k>.70?vec3(.36,.56,1.):vec3(1.,.93,.98);
  col+=fc*fl*(.34+.30*sin(t*.9+k*40.));
  // halo and wire
  col+=vec3(.62,.34,.75)*.42*exp(-max(d-1.,0.)*2.6);
  if(v.y>1.&&abs(f.x-pos.x)<max(1.,rad*.008)) col=mix(col,vec3(.75,.74,.85),.7);
  if(abs(v.x)<.10&&v.y>.97&&v.y<1.09) col=mix(vec3(.25,.24,.34),vec3(.85,.84,.95),smoothstep(-.1,.02,v.x)*smoothstep(.1,.02,v.x));
  if(d<1.){
    vec3 n=vec3(v,sqrt(1.-d*d));
    float N=25.; float la=asin(n.y)/3.14159*N; float row=floor(la);
    float mid=(row+.5)/N*3.14159; float cnt=max(4.,floor(2.*N*cos(mid)));
    float lo=(atan(n.x,n.z)+t*.16)/6.28318*cnt; float cl=mod(floor(lo),cnt);
    vec2 e=abs(vec2(fract(lo),fract(la))-.5);
    float lo2=(floor(lo)+.5)/cnt*6.28318-t*.16;
    vec3 fnn=vec3(sin(lo2)*cos(mid),sin(mid),cos(lo2)*cos(mid));
    vec2 id2=vec2(cl,row); float j=h(id2);
    fnn=normalize(fnn+(vec3(h(id2+1.),h(id2+2.),h(id2+5.))-.5)*.20);
    fnn=normalize(mix(fnn,n,.18));
    vec3 r=reflect(vec3(0.,0.,-1.),fnn);
    vec3 m=env(r)*(.62+.55*j)+.05;
    float bev=smoothstep(.5,.43,max(e.x,e.y));
    m=mix(vec3(.02,.02,.06),m,bev);
    m*=.40+.72*pow(n.z,.55);
    m+=vec3(1.,.45,.75)*pow(1.-n.z,4.)*.5;
    col=mix(col,m,smoothstep(1.,1.-2.5/rad,d));
  }
  // star glints
  for(int i=0;i<4;i++){
    float a=float(i); float ph=t*.55+a*1.7; float cyc=floor(ph); vec2 o=vec2(h(vec2(a,cyc))-.5,h(vec2(cyc,a+9.))-.4)*1.25;
    float w=pow(sin(fract(ph)*3.14159),3.); vec2 z=abs(v-o);
    float st=max(0.,1.-z.x*4.5-z.y*60.)+max(0.,1.-z.y*4.5-z.x*60.)+exp(-dot(z,z)*420.);
    col+=vec3(1.,.95,1.)*st*w*1.1;
  }
  col+=(h(f+fract(t))-.5)*.035;   // film grain
  gl_FragColor=vec4(col,1.);
}`;
  let gl, canvas, u, raf = 0, last = 0, seen = true, io, ro, t0 = 0;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (w * h || 1)));
    canvas.width = w * k; canvas.height = h * k;
    const b = document.getElementById('ball-spot').getBoundingClientRect(), c = canvas.getBoundingClientRect();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.pos, (b.left + b.width / 2 - c.left) * k, (h - (b.top + b.height / 2 - c.top)) * k);
    gl.uniform1f(u.rad, b.width / 2 * k);
    draw(performance.now());
  }
  function draw(now) { gl.uniform1f(u.t, 12 + (now - t0) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!seen || document.hidden || now - last < 32) return;
    last = now;
    if (gl.isContextLost()) {           // phones may drop it in the background: start again on a fresh canvas
      const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = null;
      cancelAnimationFrame(raf); setTimeout(mount, 400); return;
    }
    draw(now);
  }
  function mount() {
    unmount();
    canvas = document.getElementById('disco');
    if (!canvas) return;
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) { canvas = null; return; }     // the still picture behind stays visible
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); gl.useProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { canvas.hidden = true; canvas = null; return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    u = {}; ['res', 'pos', 'rad', 't'].forEach(n => { u[n] = gl.getUniformLocation(p, n); });
    t0 = performance.now();
    size();
    ro = new ResizeObserver(size); ro.observe(canvas);
    io = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); io.observe(canvas);
    if (!still()) raf = requestAnimationFrame(loop);
  }
  function unmount() {
    cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect();
    if (canvas) gl?.getExtension('WEBGL_lose_context')?.loseContext();
    canvas = null;
  }
  return { mount, unmount };
})();
