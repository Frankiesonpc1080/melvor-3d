import * as THREE from 'three';

// Render only uncovered pixels after the opaque island and sea. The dome
// follows the eye; all patterns use world directions so orbiting feels fixed.
export function daySky(scene) {
  const uniforms = {
    horizon: { value: new THREE.Color(0xffe1be) },
    zenith: { value: new THREE.Color(0x5893d6) },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    daylight: { value: 1 },
    dusk: { value: 0 },
    night: { value: 0 },
    cloud: { value: 0.3 },
    clock: { value: 0 },
    dip: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 horizon, zenith, sunDir;
      uniform float daylight, dusk, night, cloud, clock, dip;

      float hash(vec2 p) {
        vec3 a = fract(vec3(p.xyx) * vec3(.1031, .11369, .13787));
        a += dot(a, a.yzx + 19.19);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float stars(vec2 p) {
        vec2 cell = floor(p);
        float key = hash(cell);
        vec2 spot = .2 + .6*vec2(hash(cell+2.),hash(cell+9.));
        float radius = length(fract(p)-spot);
        float aa = max(.045, length(fwidth(p))*.44);
        float glow = 1.-smoothstep(.0,.086+aa,radius);
        return step(.904,key)*glow*(.78+.22*sin(clock*1.6+key*301.));
      }
      void main() {
        vec3 ray = normalize(direction);
        // Lower the apparent horizon as the camera rises above the finite ocean.
        float h = ray.y+dip;
        float height = smoothstep(-.06,.84,h);
        float facing = dot(ray, sunDir);
        vec3 sky = mix(horizon,zenith,pow(height,.44));
        sky += vec3(.74,.14,.025)*dusk*exp(-7.*abs(h-.07))*(.37+max(facing,0.));
        vec2 plane = ray.xz / max(.46,1.+ray.y);
        float starscape = stars(plane*86.) + .32*stars(plane*145.+7.);
        sky += vec3(.79,.86,1.)*starscape*night*smoothstep(.02,.21,h);

        float sd = length(ray-sunDir);
        // Keep the moon low enough to see from a tilted island camera.
        vec3 moon = normalize(vec3(-sunDir.x, -sunDir.y*.18, -sunDir.z-.35));
        float md = length(ray-moon);
        vec3 sunlight = mix(vec3(1.,.24,.035),vec3(1.,.91,.68),daylight*(1.-dusk));
        sky += sunlight*(.41+1.15*dusk)*exp(-sd*7.);
        sky += sunlight*4.8*smoothstep(-.06,.0,sunDir.y)*(1.-smoothstep(.042,.046,sd));
        vec3 moonlight = vec3(.51,.69,1.);
        sky += night*moonlight*(.32*exp(-md*9.) +
            (2.25+.31*noise(plane*190.))*(1.-smoothstep(.034,.037,md)));

        vec2 uv = ray.xz / max(.21,h+.19) * vec2(1.6,3.1);
        uv += clock*vec2(.012,.002);
        float mist = .55*noise(uv)+.28*noise(uv*2.17+4.)+
                     .12*noise(uv*4.71)+.05*noise(uv*9.);
        float cover = smoothstep(.59-.25*cloud,.79-.25*cloud,mist);
        vec3 clouds = mix(zenith,horizon,.54)+vec3(.62,.6,.58)*daylight*(1.-dusk);
        clouds += dusk*vec3(.92,.19,.065)*(.24+max(facing,0.));
        clouds += moonlight*night*.064;
        clouds *= .7+.47*mist-.25*cloud;
        sky = mix(sky,clouds,cover*(.54+.42*cloud)*smoothstep(.0,.11,h));
        gl_FragColor = vec4(mix(horizon,sky,smoothstep(-.045,.035,h)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), material);
  dome.name = 'Island sky';
  dome.frustumCulled = false;
  dome.renderOrder = 10000;
  dome.raycast = () => {};
  scene.add(dome);
  return (t, camera, env) => {
    camera.getWorldPosition(dome.position);
    uniforms.clock.value = t;
    uniforms.dip.value = Math.min(0.46, Math.max(0, dome.position.y + 1.7) / 180);
    uniforms.sunDir.value.copy(env.sunDir);
    uniforms.horizon.value.copy(env.horizon);
    uniforms.zenith.value.copy(env.zenith);
    uniforms.daylight.value = env.daylight;
    uniforms.dusk.value = env.dusk;
    uniforms.night.value = env.night;
    uniforms.cloud.value = env.cloud;
  };
}
