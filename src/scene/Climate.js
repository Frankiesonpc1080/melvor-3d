import * as T from 'three';
import { daySky } from './DaySky.js';
import { weather } from './Weather.js';
import { nightLights } from './NightLights.js';

const smooth = T.MathUtils.smoothstep;
const daySeconds = 720;
// Cloud cover, rain, snow, mist, wind, thunder. The front length drifts relative to sunrise.
const fronts = [
  [0.08, 0, 0, 0, 0.14],
  [0.46, 0, 0, 0.04, 0.38],
  [0.89, 0.94, 0, 0.24, 0.86],
  [0.36, 0, 0, 0.8, 0.11],
  [0.04, 0, 0, 0, 0.18],
  [0.66, 0, 0.76, 0.12, 0.55],
  [0.21, 0, 0.19, 0, 0.27],
  [0.02, 0, 0, 0, 0.21],
  [0.74, 0, 0, 0.17, 0.73],
  [0.91, 0, 0.99, 0.38, 0.62],
  [0.4, 0, 0, 0.52, 0.22],
  [1, 1, 0, 0.23, 0.97, 1],
  [0.58, 0.54, 0, 0.13, 0.42],
];
const presets = { Clear: 0, 'Partly cloudy': 1, Rain: 2, Mist: 3, Snow: 9, Overcast: 8, Storm: 11 };

export function environment() {
  return { flash: 0, thunder: 0, sunDir: new T.Vector3(), horizon: new T.Color(), zenith: new T.Color() };
}

export function sampleClimate(e, seconds, forced) {
  e.day = Math.floor(seconds / daySeconds);
  const hour = (e.hour = (seconds % daySeconds) / 30);
  const phase = ((hour - 6) * Math.PI) / 12;
  const altitude = Math.sin(phase);
  e.sunDir.set(-0.74 * Math.cos(phase), altitude, 0.67 * Math.cos(phase) + 0.38 * altitude).normalize();
  const day = (e.daylight = smooth(altitude, -0.26, 0.42));
  const dusk = (e.dusk = 1 - smooth(Math.abs(altitude - 0.045), 0.025, 0.42));
  e.night = 1 - smooth(altitude, -0.22, 0.23);
  const front = seconds / 97;
  const index = forced ?? Math.floor(front) % fronts.length;
  const a = fronts[index],
    b = fronts[(index + 1) % fronts.length];
  const blend = forced == null ? smooth(front % 1, 0.52, 1) : 0;
  e.cloud = T.MathUtils.lerp(a[0], b[0], blend);
  e.rain = T.MathUtils.lerp(a[1], b[1], blend);
  e.snow = T.MathUtils.lerp(a[2], b[2], blend);
  e.mist = T.MathUtils.lerp(a[3], b[3], blend);
  e.wind = T.MathUtils.lerp(a[4], b[4], blend);
  e.storm = T.MathUtils.lerp(a[5] || 0, b[5] || 0, blend);
  e.condition =
    e.storm > 0.2
      ? 'Storm'
      : e.rain > 0.1
        ? 'Rain'
        : e.snow > 0.1
          ? 'Snow'
          : e.mist > 0.35
            ? 'Mist'
            : e.cloud > 0.55
              ? 'Overcast'
              : e.cloud > 0.28
                ? 'Partly cloudy'
                : 'Clear';
  return e;
}

export function climate(scene, world, renderer) {
  const e = environment(),
    sky = daySky(scene),
    precipitation = weather(scene),
    lamps = nightLights(scene, world.townBuildingGroup, world.residents);
  const hemi = new T.HemisphereLight(),
    key = new T.DirectionalLight(),
    rim = new T.DirectionalLight();
  scene.add(hemi, key, key.target, rim);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 4, far: 145 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.032;
  key.shadow.radius = 2;
  const clock = document.getElementById('island-clock');
  const tint = new T.Color();
  const paint = (target, night, day, sunset, gray) => {
    target
      .setHex(night)
      .lerp(tint.setHex(day), e.daylight)
      .lerp(tint.setHex(sunset), e.dusk * (1 - e.cloud * 0.63));
    if (gray) target.lerp(tint.setHex(gray).multiplyScalar(0.13 + 0.87 * e.daylight), e.cloud * 0.69);
  };
  let lastMinute = -1,
    lastCondition = '';
  let forced,
    previous = 0;
  function update(t, camera, seconds = Date.now() / 1000) {
    sampleClimate(e, seconds, forced);
    e.flash = Math.max(0, e.flash - 2.7 * Math.max(0, t - previous));
    previous = t;
    const { sunDir, daylight, night, dusk, cloud, mist } = e;
    paint(e.horizon, 0x354573, 0xffebce, 0xff6935, 0xb0bfd4);
    paint(e.zenith, 0x090f32, 0x54a7e5, 0x502269, 0x788797);
    if (e.storm) {
      e.horizon.lerp(tint.setHex(0x445479), 0.42 * e.storm);
      e.zenith.lerp(tint.setHex(0x202444), 0.52 * e.storm);
    }
    if (e.flash) {
      e.horizon.lerp(tint.setHex(0xdddfff), 0.44 * e.flash);
      e.zenith.lerp(tint.setHex(0xbfcfff), 0.39 * e.flash);
    }
    scene.fog.color.copy(e.horizon).lerp(e.zenith, 0.36);
    scene.fog.density = 0.003 + 0.0013 * night + 0.0047 * mist + 0.0016 * cloud;
    const focus = world.focus;
    if (focus) {
      // Preserve atmospheric depth at street level without losing the far districts on the map.
      scene.fog.density *= Math.min(1, 68 / Math.max(1, camera.position.distanceTo(focus)));
      key.target.position.set(focus.x, 0, focus.z);
    }
    scene.background.copy(scene.fog.color);
    paint(hemi.color, 0x91b7f8, 0xd8edff, 0xffc298, 0xc4d5ea);
    paint(hemi.groundColor, 0x8466a2, 0xe6bb9c, 0xc07667);
    hemi.intensity = 0.76 + 0.6 * daylight + 0.18 * cloud - 0.22 * e.storm + 0.48 * e.flash;
    // A single shadow map follows the sun, then the moon. Fade across the horizon.
    const moon = sunDir.y < 0;
    key.position.copy(sunDir).multiplyScalar(moon ? -1 : 1);
    key.position.y = Math.max(0.19, key.position.y);
    key.position.setLength(72).add(key.target.position);
    key.color.setHex(moon ? 0x91baff : 0xffe4b2);
    if (!moon) key.color.lerp(tint.setHex(0xff8844), dusk);
    key.intensity = (moon ? 0.87 : 2.33) * (1 - 0.79 * cloud) * smooth(Math.abs(sunDir.y), 0, 0.23);
    rim.position.set(-sunDir.x * 46, 32, -sunDir.z * 46);
    rim.color.setHex(0x909fff).lerp(tint.setHex(0xffcfae), daylight);
    rim.intensity = 0.21 + 0.33 * daylight + 0.42 * dusk + 1.25 * e.flash;
    renderer.toneMappingExposure = 1.08 + 0.1 * night + 0.09 * dusk;
    world.ocean.material.roughness = 0.23 + 0.4 * e.rain;
    world.cloudMaterial.color.copy(e.horizon).lerp(tint.setHex(0xffffff), 0.48);
    sky(t, camera, e);
    precipitation(t, e, focus);
    lamps(t, e);
    const minute = Math.floor(e.hour * 60);
    if (clock && (minute !== lastMinute || e.condition !== lastCondition)) {
      lastMinute = minute;
      lastCondition = e.condition;
      clock.textContent =
        String(Math.floor(minute / 60)).padStart(2, '0') +
        ':' +
        String(minute % 60).padStart(2, '0') +
        ' · ' +
        e.condition;
    }
    return e;
  }
  update.force = (kind) => {
    if (kind != null && !Object.hasOwn(presets, kind)) throw Error('Unknown weather ' + kind);
    forced = presets[kind];
  };
  return update;
}
