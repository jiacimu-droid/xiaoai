// World-oriented sky rendered around each active camera, including the
// photograph camera. No world-position limit as the map grows.
export function createStreetSky(THREE,tone){
 const geometry=new THREE.SphereGeometry(1,36,20);
 const material=new THREE.ShaderMaterial({
  depthWrite:false,depthTest:true,side:THREE.BackSide,fog:false,
  uniforms:{
   upper:{value:new THREE.Color(tone.upper)},horizon:{value:new THREE.Color(tone.horizon)},
   haze:{value:new THREE.Color(tone.fog)},stars:{value:tone.stars},cloud:{value:tone.cloud},
   time:{value:0},overcast:{value:0},
  },
  vertexShader:`varying vec3 vSky;
    void main(){vSky=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
    gl_Position.z=gl_Position.w;}`,
  fragmentShader:`varying vec3 vSky;uniform vec3 upper,horizon,haze;
  uniform float stars,cloud,time,overcast;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 dir=normalize(vSky);
    float high=smoothstep(-.06,.72,dir.y);
    vec3 color=mix(horizon,upper,high);
    float angle=atan(dir.z,dir.x);
    vec2 ground=dir.xz;
    float ridge=.012+noise(ground*4.)*.039+noise(ground*14.)*.012;
    float land=1.-smoothstep(ridge-.012,ridge+.008,dir.y);
    vec3 silhouette=mix(haze*.54,haze*.85,1.-smoothstep(-.7,.14,dir.y));
    color=mix(color,silhouette,land*.74);
    vec2 p=dir.xz/(.48+max(dir.y,0.));
    p=p*vec2(6.2,13.4)+vec2(time*.009,-time*.004);
    float wisps=noise(p)*.65+noise(p*2.27)*.24+noise(p*4.58)*.11;
    float cover=smoothstep(.52,.79,wisps)*cloud*smoothstep(.008,.12,dir.y);
    vec2 cell=vec2(angle/6.2831853+.5,asin(clamp(dir.y,-1.,1.))/3.14159265+.5)*vec2(452.,226.);
    vec2 id=floor(cell),d=fract(cell)-vec2(.5)+(vec2(hash(id+.11),hash(id+9.7))-.5)*.56;
    float seed=hash(id+21.0),pixel=min(.21,max(.028,length(fwidth(cell))*.63));
    float dotStar=(1.-smoothstep(.023,.050+pixel,length(d)))*step(.978,seed);
    float moonDist=distance(dir,normalize(vec3(-.62,.218,.66)));
    float moonHalo=exp(-moonDist*20.)*.18;
    float moon=1.-smoothstep(.010,.014,moonDist);
    color+=stars*(1.-cover)*smoothstep(.04,.21,dir.y)*
      (vec3(.62,.76,1.)*dotStar*(.60+.40*hash(id+18.))+
       vec3(.90,.91,1.)*(moon*1.65+moonHalo));
    vec3 cloudColor=mix(mix(horizon,vec3(.75,.79,.85),.36),upper*.56,stars);
    color=mix(color,cloudColor,cover);
    // Use the existing cloud noise and draw call; no separate weather sky mesh.
    if(overcast>.001){
      float luminance=dot(color,vec3(.2126,.7152,.0722));
      vec3 cloudDeck=mix(horizon,vec3(luminance)*vec3(.80,.93,1.11),.74);
      cloudDeck*=.74+.36*wisps;
      color=mix(color,cloudDeck,overcast*smoothstep(-.12,.13,dir.y));
    }
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
 });
 const mesh=new THREE.Mesh(geometry,material);mesh.renderOrder=1000;mesh.frustumCulled=false;
 return {mesh,uniforms:material.uniforms,dispose(){geometry.dispose();material.dispose();}};
}
