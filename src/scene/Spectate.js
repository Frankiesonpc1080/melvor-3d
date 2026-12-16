import { Spherical, Vector3 } from 'three';

// Keep watching through local job changes. Only the camera and the watch
// ribbon use the remote state, never the local account or training clock.
export function spectate(sc) {
  const bar = document.createElement('aside');
  bar.id = 'watch-player';
  bar.hidden = true;
  bar.innerHTML =
    '<div aria-live="polite"><strong></strong><span></span></div><button type="button">Unfollow</button>';
  const style = document.createElement('style');
  style.textContent = `
    #watch-player:not([hidden]){
      box-sizing:border-box;position:fixed;transform:translateX(-50%);z-index:28;
      display:flex;align-items:center;gap:14px;border:1px solid #efbf73;
      background:linear-gradient(#165450fa,#0b3436fa);color:#fff1d1;padding:9px 11px 9px 15px;
      border-radius:15px;box-shadow:0 3px 0 #573521,0 5px 16px #0e24395c;
    }
    #watch-player div{flex:1;min-width:0}
    #watch-player strong,#watch-player span{display:block;overflow-wrap:anywhere}
    #watch-player strong{font:700 15px Georgia,serif;color:#ffdc8f}
    #watch-player span{font:13px/1.24 'Trebuchet MS',sans-serif;margin-top:3px}
    #watch-player button{background:#a13543;color:#fff7d3;border:1px solid #efbd78;
      font:700 14px Georgia,serif;cursor:pointer;border-radius:10px;padding:9px}
    #watch-player button:hover{background:#bd4850}
    @media(max-width:640px){
      #watch-player:not([hidden]){padding:5px 8px;gap:6px}
      #watch-player strong,#watch-player span{font-size:12px}
    }`;
  document.head.appendChild(style);
  document.body.appendChild(bar);
  const label = bar.querySelector('strong'),
    detail = bar.querySelector('span');
  const aim = new Vector3(),
    orbit = new Spherical();
  let peerId = null,
    manual = false;
  sc.controls.addEventListener('start', () => {
    if (peerId) manual = true;
  });
  bar.querySelector('button').addEventListener('click', stop);

  function stop() {
    if (!peerId) return;
    peerId = null;
    bar.hidden = true;
    if (!sc.login) sc.setFollow(true);
  }
  function start(id) {
    if (sc.login || !sc.remotePlayers.has(id)) return;
    sc.photography?.exit();
    sc.setFollow(false);
    sc.town.clear();
    sc.camFlight = null;
    peerId = id;
    manual = false;
    update(0);
  }
  function update(dt) {
    if (!peerId) return;
    const peer = sc.remotePlayers.get(peerId);
    if (!peer || sc.login) return stop();
    sc.camFlight = null;
    const { char, data } = peer;
    const p = char.root.position;
    if (![p.x, p.y, p.z].every(Number.isFinite)) return stop();
    const combat = data.mode === 'combat' && !data.moving;
    const yaw = char.root.rotation.y;
    const reach = combat ? 2.35 : 0;
    aim.set(p.x + reach * Math.sin(yaw), p.y + 1.25, p.z + reach * Math.cos(yaw));
    sc.controls.minDistance = 4.5;
    if (manual) {
      // Preserve drag and zoom relative to the moving character.
      aim.sub(sc.controls.target).multiplyScalar(1 - Math.exp(-12 * dt));
      sc.controls.target.add(aim);
      sc.camera.position.add(aim);
    } else {
      const angle = combat ? -0.25 : -0.57;
      const cover = sc.travelCover(p, angle);
      orbit.set(combat ? 11.2 : 8.6, 1.06 - 0.54 * cover, angle);
      sc.glide(aim, orbit, dt, false);
    }
    sc.controls.update();
    const title = 'Following ' + String(peer.name || 'Friend').slice(0, 32);
    const text = String(data.detail || data.activity || data.mode || 'Idle').slice(0, 110);
    if (label.textContent !== title) label.textContent = title;
    if (detail.textContent !== text) detail.textContent = text;
    const { left, right } = sc.chatBounds;
    const width = Math.min(395, right - left - 14);
    const x = (left + right) / 2;
    const y = innerWidth < 640 ? 64 : 82;
    if (
      bar.hidden ||
      bar.style.left !== x + 'px' ||
      bar.style.top !== y + 'px' ||
      bar.style.width !== width + 'px'
    ) {
      bar.hidden = false;
      Object.assign(bar.style, { left: x + 'px', top: y + 'px', width: width + 'px' });
    }
  }
  return {
    start,
    stop,
    update,
    get peerId() {
      return peerId;
    },
    get character() {
      return sc.remotePlayers.get(peerId)?.char;
    },
  };
}
