import * as T from 'three';
import { FARMING_CROPS } from '../data/gameData.js';
import { detail } from './Art.js';
import { gardenBed } from './IslandFinish.js';

const ease = T.MathUtils.smoothstep;
const crops = new Map(FARMING_CROPS.map((c) => [c.id, c]));

export function farmSlot(plot, cropGroup, plotIdx, tag) {
  const focus = plot.getWorldPosition(new T.Vector3());
  const stand = focus.clone();
  stand.x -= plot.position.x;
  focus.y += 0.26;
  const contact = stand.clone().lerp(focus, 0.57);
  contact.y = focus.y + 0.07;
  const tree = plotIdx >= 4;
  // Break the straight ridges with shallow clods and the occasional straw tip.
  detail(plot, (add) => {
    for (let i = 0; i < 30; i++) {
      const angle = i * 2.4 + plotIdx;
      const x = ((i % 5) - 2) * 0.419 + 0.035 * Math.cos(angle);
      const z = (Math.floor(i / 5) - 2.5) * 0.323;
      add('stone', i % 3 ? 0x69402a : 0x825035, x, 0.249, z, 0.417, 0.096, 0.438, 0, angle);
      add('gem', i % 4 ? 0x44281d : 0xc28c52, x + 0.104, 0.288, z, 0.048, 0.047, 0.124, 0, angle);
    }
  });
  const sprouts = detail(plot, (add) => {
    for (let i = 0; i < (tree ? 1 : 6); i++) {
      const x = tree ? 0 : ((i % 3) - 1) * 0.63,
        z = tree ? 0 : i < 3 ? 0.44 : -0.44;
      add('drum', 0x54823b, x, 0.09, z, 0.037, 0.18, 0.037);
      for (const s of [-1, 1]) {
        add('gem', s < 0 ? 0x91b936 : 0x68a552, x + 0.084 * s, 0.203, z, 0.135, 0.25, 0.12, -s, i * 0.045);
      }
    }
  });
  sprouts.position.y = 0.26;
  sprouts.visible = false;
  const meta = {
    kind: 'zone',
    skill: 'farming',
    plotIdx,
    label: 'Plot #' + (plotIdx + 1),
    sub: 'Open Farming',
  };
  return { plot, cropGroup, focus, stand, contact, sprouts, meta, tag, phase: 0 };
}

// Inventory and growth clocks are authoritative even if the player exits midway
// through a gesture. Only the visible bed waits for the first queued action on it.
export function showPlot(slot) {
  const { data, pending, phase, cropGroup, sprouts, meta } = slot;
  const planting = pending?.plant,
    harvesting = pending && !planting;
  const impact = pending?.impact ?? 0.5;
  const reveal = planting ? ease(phase, impact, impact + 0.26) : 1;
  const lift = harvesting ? ease(phase, impact, impact + 0.17) : 0;
  const id = !reveal || lift === 1 ? null : (pending?.cropId ?? data?.cropId);
  const ready = !!id && (harvesting || (!pending && data?.ready));
  if (slot.cropId !== id || slot.ready !== ready) {
    meta.sub = id
      ? (crops.get(id)?.name ?? id) + (ready ? ' · Ready to harvest' : ' · Growing')
      : 'Empty soil';
    slot.ready = ready;
    if (slot.cropId !== id) {
      for (const m of cropGroup.children) {
        m.geometry.dispose();
        m.material.dispose();
      }
      cropGroup.clear();
      slot.cropId = id;
      if (id) {
        gardenBed(cropGroup, id);
        slot.tag(cropGroup, meta);
      }
    }
    if (id) cropGroup.children[0].material.color.setHex(ready ? 0xffffff : 0xc7ddaf);
  }
  sprouts.visible = false;
  if (!id) return;
  const age = ready ? 1 : data?.cropId === id ? data.elapsed / data.duration : 0;
  const growth = ease(age, 0.09, 1),
    mature = ease(age, 0.09, 0.25);
  sprouts.visible = mature < 1;
  sprouts.scale.y = (1 - mature) * reveal;
  cropGroup.visible = mature > 0;
  const width = (0.76 + 0.24 * growth) * (1 - lift);
  cropGroup.scale.set(width, mature * (0.32 + 0.68 * growth) * (1 - lift) * reveal, width);
  cropGroup.position.set(-Math.sign(slot.plot.position.x) * 0.49 * lift, 0.26 + lift * 0.32, 0);
}
