// Dedicated research surfaces. The original eight project shaders are unchanged.
export const researchFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vObjPos;
varying vec3 vNormalW;
varying vec3 vWorldPos;
uniform float uTime;
uniform float uType;
uniform float uHover;
uniform float uPulse;
uniform vec3 uRim;
const float TAU = 6.2831853;
float line(float d, float w) { return 1.0-smoothstep(w, w+0.004, abs(d)); }
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 ab=b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.0,1.0));
}
void main() {
  vec3 p=normalize(vObjPos);
  vec3 n=normalize(vNormalW);
  vec3 viewDir=normalize(cameraPosition-vWorldPos);
  vec3 col;
  vec3 glow=vec3(0.0);
  if (uType < 8.5) {
    // A midnight glass globe, tiled with two populations and routed pairings.
    vec2 uv=vec2(vUv.x*8.0, vUv.y*5.0);
    vec2 cell=fract(uv);
    float row=floor(uv.y);
    float route=mod(floor(uv.x)+row,3.0);
    float y1=0.25+route*0.25;
    float y2=1.0-y1;
    vec2 a=vec2(0.18,y1), b=vec2(0.82,y2);
    vec2 bendA=vec2(0.40,y1), bendB=vec2(0.60,y2);
    float d=min(segment(cell,a,bendA),min(segment(cell,bendA,bendB),segment(cell,bendB,b)));
    float circuit=1.0-smoothstep(0.008,0.017,d);
    float left=1.0-smoothstep(0.031,0.044,length(cell-a));
    float right=1.0-smoothstep(0.031,0.044,length(cell-b));
    float signal=pow(max(0.0,cos((cell.x-uTime*0.18-row*0.11)*TAU)),24.0);
    float grid=line(fract(vUv.y*40.0)-0.5,0.009)*0.13;
    col=mix(vec3(0.025,0.055,0.14),vec3(0.09,0.16,0.27),0.5+0.5*p.y);
    col+=vec3(0.16,0.28,0.4)*grid;
    col+=circuit*vec3(0.12,0.37,0.48)*0.55;
    glow=circuit*signal*vec3(0.30,0.85,0.80)*(0.5+uPulse*2.0);
    glow+=left*vec3(0.30,0.68,1.0)*0.75+right*vec3(1.0,0.46,0.65)*0.75;
  } else {
    // Botanical bands plus families of saturating response curves: different
    // parameters approaching similar outcomes, not a reused aura texture.
    float latitude=asin(clamp(p.y,-1.0,1.0));
    float longitude=atan(p.z,p.x);
    float tissue=0.5+0.5*sin(longitude*29.0+sin(latitude*8.0)*0.9);
    col=mix(vec3(0.035,0.10,0.105),vec3(0.12,0.28,0.22),tissue*0.4+0.3);
    float bands=line(sin(latitude*25.0),0.026);
    col+=bands*vec3(0.09,0.19,0.13);
    vec2 chart=vec2(fract(vUv.x*6.0),fract(vUv.y*3.0));
    float curves=0.0;
    for(int i=0;i<4;i++) {
      float f=float(i);
      float response=0.16+0.63*(1.0-exp(-chart.x*(2.8+f*1.1)));
      curves+=line(chart.y-response,0.004)*(0.45+f*0.1);
    }
    float scan=pow(max(0.0,cos(longitude-uTime*0.24)),18.0);
    glow=curves*vec3(0.46,0.82,0.57)*(0.3+scan*0.4+uPulse);
    col+=vec3(0.22,0.29,0.10)*pow(tissue,18.0)*0.2;
  }
  float light=0.45+0.55*smoothstep(-0.4,0.9,dot(n,normalize(vec3(-0.5,0.6,0.9))));
  float fres=pow(1.0-max(dot(n,viewDir),0.0),3.0);
  col=col*light+glow+uRim*fres*(0.25+uHover*0.35);
  col+=uPulse*0.08;
  gl_FragColor=vec4(col,1.0);
  #include <colorspace_fragment>
}
`;
