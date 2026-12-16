import { detail } from './Art.js';

const brass = 0xffbf42,
  oak = 0x874725,
  iron = 0x34405a,
  cream = 0xffebbf,
  leaf = 0x5bb049;

export function villageProp(skill, arm) {
  const prop = detail(arm, (add) => {
    const rod = (color, z, r, length) => add('drum', color, 0, 0, z, r, length, r, 0, 0, Math.PI / 2);
    const ball = (color, z, w, h, d) => add('stone', color, 0, 0, z, w, h, d);
    switch (skill) {
      case 'firemaking':
        rod(oak, 0.12, 0.081, 0.53);
        rod(iron, 0.36, 0.16, 0.14);
        add('gem', 0xff6521, 0, 0, 0.53, 0.21, 0.22, 0.43);
        add('gem', brass, 0.057, 0, 0.52, 0.13, 0.13, 0.27);
        break;
      case 'fletching':
        for (let i = -1; i <= 1; i++) {
          add('drum', oak, i * 0.042, 0, 0.11, 0.039, 0.59, 0.039, 0, i * 0.16, Math.PI / 2);
          add('stone', i ? 0x379ad5 : cream, i * 0.093, 0, 0.36, 0.087, 0.064, 0.28, 0, i * 0.16);
        }
        break;
      case 'runecrafting':
        ball(cream, 0.18, 0.34, 0.36, 0.17);
        add('gem', 0x6640d4, 0, 0, 0.26, 0.22, 0.29, 0.09);
        break;
      case 'summoning':
        rod(iron, 0.12, 0.07, 0.54);
        rod(brass, 0.34, 0.16, 0.09);
        ball(0xf54d95, 0.5, 0.29, 0.28, 0.29);
        ball(cream, 0.626, 0.09, 0.08, 0.047);
        break;
      case 'combat':
        rod(oak, 0.12, 0.069, 0.56);
        add('cone', brass, 0, 0, 0.37, 0.38, 0.45, 0.38, 0, 0, -Math.PI / 2);
        rod(iron, 0.605, 0.31, 0.026);
        break;
      case 'shop':
        ball(0xee4532, 0.16, 0.29, 0.28, 0.28);
        add('stone', leaf, 0.08, 0.16, 0.17, 0.19, 0.1, 0.12, 0.45);
        break;
      case 'bank':
        for (let i = 0; i < 4; i++)
          add('drum', i % 2 ? brass : 0xdf8524, 0, i * 0.049, 0.16, 0.25, 0.05, 0.25);
        break;
      case 'thieving':
        ball(oak, 0.18, 0.29, 0.35, 0.26);
        add('drum', brass, 0, 0.14, 0.18, 0.17, 0.068, 0.16);
        add('cone', oak, 0, 0.2, 0.18, 0.23, 0.14, 0.21, Math.PI);
        ball(brass, 0.31, 0.1, 0.12, 0.04);
        break;
      case 'fishing':
        ball(0x39aeba, 0.2, 0.24, 0.21, 0.49);
        add('cone', iron, 0, 0, 0.02, 0.31, 0.29, 0.1, 0, 0, Math.PI / 2);
        for (const s of [-1, 1]) add('stone', iron, s * 0.081, 0.038, 0.335, 0.056, 0.054, 0.06);
        break;
      case 'cooking':
        rod(oak, 0.115, 0.061, 0.64);
        ball(oak, 0.45, 0.24, 0.08, 0.3);
        add('stone', 0xc58945, 0, 0.032, 0.45, 0.17, 0.04, 0.22);
        break;
      case 'smithing':
        rod(oak, 0.11, 0.084, 0.59);
        add('box', iron, 0, 0, 0.34, 0.26, 0.43, 0.21);
        for (const s of [-1, 1]) add('box', 0x90a9b7, 0, s * 0.2, 0.34, 0.28, 0.065, 0.23);
        break;
      case 'crafting':
        add('drum', brass, 0, 0, 0.18, 0.26, 0.09, 0.26);
        add('gem', 0x20eadf, 0, 0.16, 0.18, 0.31, 0.39, 0.32);
        break;
      case 'farming':
        for (let j = -1; j <= 1; j++) {
          add('drum', leaf, j * 0.043, 0, 0.1, 0.032, 0.49, 0.03, 0, j * 0.31, Math.PI / 2);
          add('stone', brass, j * 0.096, 0, 0.31, 0.088, 0.1, 0.28, 0, j * 0.31);
        }
        break;
      case 'herblore':
        ball(0xcd55fc, 0.18, 0.27, 0.3, 0.27);
        add('drum', cream, 0, 0.15, 0.18, 0.12, 0.14, 0.12);
        add('drum', oak, 0, 0.24, 0.18, 0.14, 0.075, 0.14);
        break;
      case 'astrology':
        rod(iron, 0.14, 0.146, 0.57);
        rod(brass, 0.27, 0.19, 0.21);
        rod(brass, 0.44, 0.245, 0.13);
        rod(0x4adfff, 0.512, 0.2, 0.025);
        break;
      case 'prayer':
        add('drum', cream, 0, 0.1, 0.15, 0.15, 0.36, 0.15);
        add('drum', brass, 0, -0.065, 0.15, 0.29, 0.05, 0.29);
        add('gem', 0xff9621, 0, 0.36, 0.15, 0.14, 0.23, 0.14);
        break;
      case 'township':
        add('drum', cream, 0, 0, 0.16, 0.16, 0.5, 0.16, Math.PI / 2);
        add('drum', 0x9b2025, 0, 0, 0.16, 0.18, 0.1, 0.18, Math.PI / 2);
        ball(brass, 0.25, 0.085, 0.09, 0.04);
        break;
      case 'agility':
        rod(oak, 0.13, 0.05, 0.72);
        add('box', 0xd83937, 0.13, 0, 0.35, 0.25, 0.04, 0.21);
        add('box', cream, 0.076, 0, 0.35, 0.041, 0.05, 0.22);
    }
  });
  if (prop) {
    prop.position.set(0.065, -0.4, 0.24);
    prop.userData.interact = arm.userData.interact;
    prop.name = skill + ' hand prop';
  }
  return prop;
}
