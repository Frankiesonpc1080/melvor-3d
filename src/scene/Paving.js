// Shared stone courses, bevels and inlays for the island and Township.
export function paving(c) {
  const tau = Math.PI * 2;
  const sandstones = ['#d4a26e', '#deb781', '#e5bd8e', '#d9ae7b', '#edce9e'];
  function rect(colour, x, z, w, h) {
    c.fillStyle = colour;
    c.fillRect(x - w / 2, z - h / 2, w, h);
  }
  function circle(colour, x, z, r) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, z, r, 0, tau);
    c.fill();
  }
  function block(colour, x, z, w, h) {
    c.beginPath();
    c.roundRect(x - w / 2, z - h / 2, w, h, 0.073);
    c.fillStyle = colour;
    c.fill();
  }

  function sett(x, z, random) {
    block(sandstones[Math.floor(random() * sandstones.length)], x, z, 0.402, 0.472);
    rect('#fff2c75c', x, z - 0.2, 0.27, 0.03);
  }
  function junction(x, z, inner, plaza = false, scale = 1) {
    c.save();
    c.translate(x, z);
    c.scale(scale, scale);
    rect('#976e52', 0, 0, 1.5, 1.5);
    rect('#ecc692', 0, 0, 1.37, 1.37);
    c.save();
    c.rotate(Math.PI / 4);
    rect(inner ? '#bb7548' : '#d59e6e', 0, 0, 0.89, 0.89);
    rect(inner ? '#427973' : '#f2d49c', 0, 0, 0.68, 0.68);
    rect('#ecc17e', 0, 0, 0.27, 0.27);
    c.restore();
    if (plaza) {
      circle('#f7dfaa', 0, 0, 1.37);
      circle('#31685e', 0, 0, 1.27);
      for (let i = 0; i < 16; i++) {
        c.rotate(tau / 16);
        c.fillStyle = i % 2 ? '#e7ad54' : '#fff1c6';
        c.beginPath();
        c.moveTo(-0.18, 0.19);
        c.lineTo(0, i % 2 ? 0.78 : 1.16);
        c.lineTo(0.18, 0.19);
        c.fill();
      }
      circle('#d68446', 0, 0, 0.27);
      circle('#ffe198', 0, 0, 0.16);
    }
    c.restore();
  }
  return { rect, circle, block, sett, junction };
}
