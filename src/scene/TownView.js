import * as T from 'three';
import { townLots, streetSize, districtSize } from './TownPlan.js';

export class TownView {
  constructor(sc) {
    this.sc = sc;
    this.selected = -1;
    this.block = -1;
    this.map = false;
    const beacon = new T.Group();
    const gold = new T.MeshBasicMaterial({ color: 0xffce57, toneMapped: false });
    const gem = new T.Mesh(new T.OctahedronGeometry(0.25), gold);
    gem.scale.y = 1.55;
    const band = new T.Mesh(new T.TorusGeometry(0.32, 0.031, 6, 18), gold);
    band.rotation.x = Math.PI / 2;
    beacon.add(gem, band);
    beacon.visible = false;
    sc.scene.add(beacon);
    this.beacon = beacon;
  }

  clear() {
    this.map = false;
    this.selected = -1;
    this.block = -1;
    this.beacon.visible = false;
  }

  fly(x, z, dx, dy, dz, y = 1.1) {
    const sc = this.sc;
    if (sc.following) sc.setFollow(false);
    sc.atGate = false;
    sc.camFlight = { target: new T.Vector3(x, y, z), pos: new T.Vector3(x + dx, y + dy, z + dz) };
  }

  district(index) {
    this.clear();
    const d = this.sc.world.districts[index];
    this.block = d ? index : -1;
    if (!d) this.fly(-10.85, 22.7, -3.1, 13.6, 12.8);
    else this.fly(d.x, d.z, -3.8, 23.8, 19.4);
  }

  overview() {
    const { world } = this.sc;
    if (!world.districts.length) return this.district(-1);
    this.clear();
    this.map = true;
    this.fit();
  }

  fit() {
    const { world, chatBounds, canvas, camera } = this.sc;
    let left = -15,
      right = -5,
      south = 28;
    for (const d of world.districts) {
      left = Math.min(left, d.x - 13);
      right = Math.max(right, d.x + 13);
      south = Math.max(south, d.z + 13);
    }
    const h = canvas.clientHeight;
    const width = chatBounds.right - chatBounds.left;
    const height = (chatBounds.bottom || h) - 134;
    const nearEdge = south - 15;
    const span = Math.max((right - left) / width, nearEdge / Math.max(height, 90));
    const rise = ((span * h * camera.zoom) / (2 * Math.tan((camera.fov * Math.PI) / 360))) * 1.13;
    this.fly((left + right) / 2, (south + 15) / 2, 0, rise, rise * 0.31, 0);
  }

  locate(index, moveCamera = true) {
    const lot = townLots[index];
    if (!lot) return;
    this.clear();
    this.selected = index;
    this.block = index < streetSize ? -1 : Math.floor((index - streetSize) / districtSize);
    const [x, z, k] = lot;
    if (moveCamera) this.fly(x, z, -2.6, 6.6, 7.4, 1.55 * k);
    this.beacon.position.set(x, 4.2 * k, z);
    this.beacon.visible = true;
  }

  find(id) {
    const ids = this.sc.world.townBuildingGroup.userData.ids;
    const start = ids[this.selected] === id ? this.selected + 1 : 0;
    const i = ids.indexOf(id, start);
    this.locate(i < 0 ? ids.indexOf(id) : i);
  }

  update(t) {
    if (!this.beacon.visible) return;
    this.beacon.rotation.y = t * 1.6;
    this.beacon.position.y = (4.14 + 0.09 * Math.sin(t * 3)) * townLots[this.selected][2];
  }
}
