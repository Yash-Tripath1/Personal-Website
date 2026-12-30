export const researchFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vNormalW;
uniform sampler2D uWeather;
uniform float uTime, uType, uHover, uPulse;
uniform vec3 uRim;

// Twist a local patch of the atmosphere without introducing a longitude seam.
vec2 vortex(vec2 uv, vec2 centre, vec2 radii, float turn) {
  vec2 d = vec2(fract(uv.x-centre.x+.5)-.5,uv.y-centre.y)/radii;
  float a = turn * exp(-dot(d,d)*2.);
  return uv + (mat2(cos(a),sin(a),-sin(a),cos(a))*d-d)*radii;
}

vec3 iceGiant(vec2 uv) {
  uv = vortex(uv,vec2(.69,.59),vec2(.072,.067),-4.7);
  uv = vortex(uv,vec2(.83,.37),vec2(.045,.052),3.6);
  vec3 flow = texture2D(uWeather,uv).rgb;
  uv.y += (flow.b-.5)*.023;
  vec3 eddies = texture2D(uWeather,uv*vec2(2.,.85)+vec2(uTime*.002,.08)).rgb;
  float density = flow.r*.65 + eddies.r*.25 + flow.b*.16;
  vec3 c = mix(vec3(.014,.028,.16),vec3(.045,.21,.58),smoothstep(.18,.50,density));
  c = mix(c,vec3(.16,.58,.84),smoothstep(.43,.72,density));
  c = mix(c,vec3(.81,.93,1.),smoothstep(.63,.91,density));
  c *= .78+.42*eddies.b;
  return c;
}

vec3 terran(vec2 uv, vec3 n, vec3 sun, out float glint) {
  vec3 relief = texture2D(uWeather,uv+vec2(.37,0.)).rgb;
  vec3 fine = texture2D(uWeather,vec2(uv.x*4.,uv.y)+vec2(.2,0.)).rgb;
  float h = relief.g*.76 + relief.b*.16 + fine.b*.08;
  float pole = abs(uv.y-.5)*2.;
  float ocean = 1.-smoothstep(.51,.517,h);
  vec3 sea = mix(vec3(.005,.038,.114),vec3(.025,.31,.33),smoothstep(.34,.518,h));
  vec3 forest = mix(vec3(.018,.096,.044),vec3(.23,.38,.087),smoothstep(.27,.73,fine.g));
  vec3 rock = mix(vec3(.24,.13,.062),vec3(.63,.5,.29),fine.b);
  vec3 land = mix(vec3(.75,.59,.29),forest,smoothstep(.51,.56,h));
  land = mix(land,rock,smoothstep(.66,.85,h+.08*fine.b));
  land *= clamp(.85-6.*(dFdx(h)+dFdy(h)),.44,1.36);
  vec3 ground = mix(land,sea,ocean);
  ground = mix(ground,vec3(.85,.93,.98),smoothstep(.85,.94,pole+.21*(relief.b-.4)+.45*max(0.,h-.58)));

  vec2 wind = uv+vec2(uTime*.003,0.);
  wind = vortex(wind,vec2(.83,.57),vec2(.084,.14),4.8);
  wind = vortex(wind,vec2(.64,.35),vec2(.078,.105),-3.8);
  vec3 front = texture2D(uWeather,wind).rgb;
  vec3 mist = texture2D(uWeather,wind*vec2(3.,1.)+.034*front.bg).rgb;
  float cloud = smoothstep(.47,.76,.56*front.b+.25*mist.b+.19*front.r);
  float shadow = texture2D(uWeather,wind-vec2(.003,.006)).b;
  glint = pow(max(0.,dot(n,normalize(sun+vec3(0.,0.,1.)))),64.)*ocean*(1.-cloud);
  return mix(ground*(1.-.4*smoothstep(.52,.8,shadow)),vec3(.82,.88,.96)*(.74+.45*mist.b),cloud*.93);
}

void main() {
  vec3 n = normalize(vNormalW);
  vec3 sun = normalize(vec3(-.78,.54,.34));
  float incidence = dot(n,sun);
  float day = smoothstep(-.17,.82,incidence);
  float edge = 1.-clamp(n.z,0.,1.);
  float spec = 0.;
  vec3 albedo;
  if (uType < 8.5) albedo = iceGiant(vUv);
  else albedo = terran(vUv,n,sun,spec);
  vec3 c = albedo*(vec3(.007,.012,.038)+day*.27+1.06*pow(max(0.,incidence),.72));
  c += vec3(1.,.79,.52)*spec*.68;
  c += vec3(.05,.23,.49)*pow(1.-abs(incidence),6.)*.14;
  c += uRim*pow(edge,3.6)*(.07+day*.83+.26*uHover);
  c += vec3(.35,.65,1.)*pow(edge,12.)*(.3+day);
  c += uRim*uPulse*pow(edge,1.6)*.32;
  gl_FragColor = vec4(c,1.);
  #include <colorspace_fragment>
}
`;

export const moonFragment = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
uniform sampler2D uWeather;
void main() {
  vec3 n=normalize(vNormalW);
  vec3 stone=texture2D(uWeather,vUv).rgb;
  float l=max(0.,dot(n,normalize(vec3(-.78,.54,.34))));
  vec3 c=mix(vec3(.08,.062,.062),vec3(.87,.76,.61),stone.g)*(.38+stone.b);
  gl_FragColor=vec4(c*l+vec3(.007,.012,.032),1.);
  #include <colorspace_fragment>
}
`;
