import { changeShot } from '../scene/SkillCamera.js';

export function photography(sc) {
  const bar = document.createElement('div');
  bar.id = 'lens-bar';
  bar.hidden = true;
  document.body.appendChild(bar);
  let previous, idle;
  function exit() {
    if (!previous) return;
    clearTimeout(idle);
    sc.lens = null;
    document.body.classList.remove('full-lens', 'grid-lens');
    sc.camera.fov = previous.fov;
    sc.controls.enablePan = previous.pan;
    sc.setFollow(previous.follow);
    if (previous.follow === false) {
      sc.camFlight = { pos: previous.eye, target: previous.target };
      sc.controls.minDistance = previous.min;
    }
    sc.alternate = previous.angle;
    sc.updateViewOffset();
    bar.hidden = true;
    previous = null;
  }
  function wake() {
    if (!sc.lens) return;
    bar.classList.remove('sleep');
    clearTimeout(idle);
    if (sc.lens === 'film')
      idle = setTimeout(() => {
        if (!bar.matches(':hover,:focus-within')) bar.classList.add('sleep');
      }, 2500);
  }
  function enter(mode) {
    if (
      sc.login ||
      document.querySelector('dialog[open],#modal-overlay:not(.hidden),#auth-overlay:not(.hidden)')
    )
      return;
    previous ??= {
      fov: sc.camera.fov,
      min: sc.controls.minDistance,
      follow: !!sc.following,
      pan: sc.controls.enablePan,
      target: sc.controls.target.clone(),
      eye: sc.camera.position.clone(),
      angle: sc.alternate,
    };
    const photo = mode === 'photo';
    sc.lens = mode;
    sc.keys.clear();
    sc.camFlight = null;
    sc.setFollow(!photo);
    sc.controls.enablePan = photo;
    if (photo) sc.controls.minDistance = 1.8;
    document.body.classList.add('full-lens');
    document.body.classList.remove('grid-lens');
    sc.camera.fov = previous.fov;
    sc.updateViewOffset();
    bar.innerHTML = photo
      ? '<button data-lens="film">Follow</button><button data-lens="grid">Grid</button><label>Lens <input aria-label="Field of view" type="range" min="23" max="68" value="' +
        previous.fov +
        '"></label><button data-lens="snap">Save photo</button>'
      : '<button data-lens="angle">Change angle</button><button data-lens="photo">Photo mode</button>';
    bar.innerHTML += '<button data-lens="exit">Exit</button>';
    bar.hidden = false;
    wake();
  }
  function capture() {
    // Read the drawing buffer before the browser presents it. No persistent GPU copy.
    sc.renderLandscape();
    sc.canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.download = 'Melvor-Isle-' + Date.now() + '.png';
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 15000);
    }, 'image/png');
  }
  function action(id) {
    if (id === 'exit') exit();
    if (id === 'grid') document.body.classList.toggle('grid-lens');
    if (id === 'angle') {
      changeShot(sc);
      wake();
    }
    if (id === 'snap') capture();
    if (id === 'photo' || id === 'film') enter(id);
  }
  bar.addEventListener('click', (e) => {
    action(e.target.dataset.lens);
    e.target.blur();
  });
  bar.addEventListener('input', (e) => {
    sc.camera.fov = Number(e.target.value);
    sc.camera.updateProjectionMatrix();
  });
  window.addEventListener('pointermove', wake);
  window.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && sc.lens) {
      exit();
      return;
    }
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.closest?.('input,textarea,[contenteditable],select') ||
      sc.login ||
      document.querySelector('dialog[open],#modal-overlay:not(.hidden)')
    )
      return;

    if (e.code === 'KeyV') changeShot(sc);
    if (e.code === 'KeyP') sc.lens === 'photo' ? exit() : enter('photo');
    if (e.code === 'KeyC') sc.lens === 'film' ? exit() : enter('film');
  });
  return { enter, exit, action };
}
