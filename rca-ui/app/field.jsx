"use client";
import {useEffect,useRef} from "react";
import * as THREE from "three";

// A sampled signal surface. Ridges intensify while an investigation is running.
export default function Field({active}) {
  const host = useRef(null);
  const running = useRef(active);
  useEffect(() => {running.current = active;}, [active]);
  useEffect(() => {
    const el = host.current;
    let renderer;
    try {renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});} catch {return;}
    el.appendChild(renderer.domElement);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(31,1,.1,100);
    camera.position.set(7,5.5,8); camera.lookAt(0,0,0);
    const coords=[], colors=[];
    function height(x,z) {
      const ridge=(cx,cz,s,h)=>h*Math.exp(-((x-cx)**2+(z-cz)**2)*s);
      return ridge(-1,-.7,.52,1.85)+ridge(1.3,.4,1,1.48)+ridge(.4,-1.7,1.7,.82)+.10*Math.sin(3*x+.7*z)*Math.cos(z);
    }
    function point(x,z) {
      const y=height(x,z);coords.push(x,y-.55,z);
      const tint=new THREE.Color("#4367ac").lerp(new THREE.Color("#a5ceff"),Math.min(1,y*.62+.12));
      colors.push(tint.r,tint.g,tint.b);
    }
    const n=63, m=38;
    for(let i=0;i<=n;i++) for(let j=0;j<=m;j++){
      const x=-4+8*i/n,z=-2.25+4.5*j/m;
      if(i<n){point(x,z);point(x+8/n,z);}
      if(j<m){point(x,z);point(x,z+4.5/m);}
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute("position",new THREE.Float32BufferAttribute(coords,3));
    geom.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    const mat=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.86});
    const surface=new THREE.LineSegments(geom,mat); scene.add(surface);
    const resize=new ResizeObserver(()=>{const {width,height}=el.getBoundingClientRect();
      renderer.setSize(width,height);camera.aspect=width/Math.max(height,1);camera.updateProjectionMatrix();});
    resize.observe(el);
    let frame;const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function draw(t){surface.rotation.y=reduce?0:.14*Math.sin(t*(running.current?.00038:.00014));
      renderer.render(scene,camera); frame=requestAnimationFrame(draw);}
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();geom.dispose();mat.dispose();renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div className="field" ref={host} aria-hidden="true"/>;
}
