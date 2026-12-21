import * as T from 'three';

// The backdrop is a plain studio: deep navy, a soft lift where the ground
// meets the sky and a faint warm light behind the stack. Height shows only as
// the sky going from navy to black with stars, so nothing in it competes with
// the models.
export function backdrop(scene) {
  const uniforms = {
    aspect: { value: 1 },
    time: { value: 0 },
    hz: { value: 0.3 },
    space: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `
   varying vec2 v;
   uniform float aspect,time,hz,space;
   float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float stars(vec2 p){
     vec2 id=floor(p);float k=hash(id);
     vec2 pt=fract(p)-.23-.54*vec2(hash(id+1.36),hash(id-3.));
     return smoothstep(.965,1.,k)*exp(-dot(pt,pt)*110.)*(.85+.15*sin(time*1.6+k*1970.));
   }
   void main(){
     float x=(v.x-.5)*aspect;
     float up=v.y-hz;
     // Studio: lighter just above the horizon, deepening overhead.
     vec3 col=mix(vec3(.034,.050,.104),vec3(.008,.013,.033),smoothstep(-.02,.62,up));
     col+=vec3(.040,.058,.105)*exp(-abs(up)*10.);
     col+=vec3(.050,.038,.024)*exp(-abs(up)*24.)*exp(-x*x*1.1);
     // Below the horizon the floor's far edge melts into the same navy.
     col=mix(col,vec3(.020,.028,.060),smoothstep(.0,-.18,up));
     // Up high the navy gives way to black and the stars come out.
     vec3 high=vec3(.003,.005,.012)+vec3(.016,.030,.074)*exp(-abs(up)*8.);
     col=mix(col,high,space);
     vec2 st=vec2(x,v.y)+vec2(time*.0011,0.);
     float s=stars(st*64.)+.45*stars(st*131.);
     col+=vec3(.74,.84,1.)*s*space*smoothstep(-.03,.12,up);
     col+=.008*(hash(gl_FragCoord.xy)-.5);
     gl_FragColor=vec4(col,1.);
   }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -99;
  scene.add(sky);
  return { mesh: sky, uniforms };
}
