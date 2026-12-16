import * as T from 'three';
import { detail } from './Art.js';
import { threshold } from './CottageLife.js';

const { sin, cos, PI } = Math;
const cream = 0xffecbf,
  oak = 0x884528,
  clay = 0xc75a33,
  brass = 0xf9ae3d,
  sage = 0x47884d,
  coal = 0x302234;
const sides = [-1, 1];

function carry(rig, skill, index) {
  const tool = ['smithing', 'fletching', 'agility', 'crafting', 'township', 'farming'].includes(skill);
  const groceries = ['cooking', 'shop', 'herblore', 'firemaking', 'fishing'].includes(skill);
  const offset = new T.Vector3();
  const parcel =
    !tool &&
    detail(rig.right, (add) => {
      if (groceries) {
        for (let i = 0; i < 4; i++)
          add(
            'drum',
            i % 2 ? 0xd69a49 : 0xb67739,
            0,
            -0.31 + i * 0.065,
            0,
            0.43 + 0.031 * i,
            0.07,
            0.43 + 0.02 * i,
          );
        for (const s of sides) {
          add('box', oak, 0, -0.06, s * 0.196, 0.052, 0.254, 0.048, -s * 0.3, 0, s * 0.35);
          add('stone', s < 0 ? 0xdf3922 : sage, 0.088, -0.043, s * 0.119, 0.176, 0.183, 0.163);
        }
        add('box', oak, 0, 0.038, 0, 0.058, 0.051, 0.346);
        add('stone', brass, -0.092, -0.045, 0, 0.183, 0.195, 0.341);
        for (let j = -1; j <= 1; j++)
          add('gem', j ? sage : 0x7ab24f, -0.081, 0.01, 0.158, 0.125, 0.294, 0.113, 0.47 * j, 0, 0.78);
      } else {
        const ribbon = [0xbe3542, 0x177862, 0x4960aa][index % 3];
        add('box', index % 2 ? 0xc79363 : 0xf4cb8b, 0, 0, 0, 0.409, 0.4, 0.478);
        add('box', ribbon, 0, 0, 0, 0.416, 0.413, 0.062);
        add('box', ribbon, 0, 0, 0, 0.065, 0.41, 0.489);
        for (const s of sides) add('gem', ribbon, s * 0.066, 0.23, 0, 0.189, 0.086, 0.131, 0.42 * s);
        add('box', cream, 0.114, 0.211, 0.125, 0.11, 0.013, 0.168, 0, 0.4);
      }
    });
  if (parcel) {
    parcel.name = groceries ? 'Market basket' : 'Delivery';
    parcel.userData.interact = rig.head.userData.interact;
    parcel.visible = false;
  }
  return (t, e) => {
    const { daily: d, right, left } = rig;
    const onRoad = rig.root.visible && d.place === 'commute' && d.walk > 0.01;
    if (tool) {
      if (onRoad) rig.workProp.visible = true;
    } else {
      parcel.visible = onRoad;
      if (onRoad) {
        const held = !groceries && !(e.rain > 0.12);
        right.rotation.set(held ? -1.17 : -0.03 + 0.12 * sin(t * 3), 0, held ? -0.32 : 0.279);
        if (held) left.rotation.set(-1.541, 0, 0.32);
        // Palm in arm-local space. Counter-rotate so the cargo stays upright.
        parcel.position.set(0.065, -0.4, 0.24);
        parcel.quaternion.copy(right.quaternion).invert();
        parcel.position.add(
          offset
            .set(held ? -0.19 : 0.043, groceries ? -0.039 : held ? 0.028 : -0.22, held ? 0.041 : 0)
            .applyQuaternion(parcel.quaternion),
        );
        parcel.rotation.z += 0.068 * sin(t * 5 + index);
      }
    }
    threshold(rig);
  };
}

// Each pup follows the path its owner actually walked. This also works when
// the owner detours for a delivery, meal or shelter.
function pup(parent, owner, coat) {
  const root = new T.Group();
  root.name = 'Village dog';
  parent.add(root);
  const body = detail(root, (add) => {
    add('stone', coat, 0, 0.346, 0, 0.382, 0.38, 0.69);
    add('stone', cream, 0, 0.356, 0.143, 0.389, 0.38, 0.369);
    add('drum', 0xc33e3a, 0, 0.51, 0.221, 0.34, 0.091, 0.341);
    add('gem', brass, 0, 0.472, 0.399, 0.094, 0.142, 0.062);
  });
  const face = detail(body, (add) => {
    add('stone', coat, 0, 0.077, 0, 0.539, 0.439, 0.438);
    add('stone', cream, 0, 0.028, 0.212, 0.296, 0.171, 0.229);
    add('stone', coal, 0, 0.079, 0.314, 0.126, 0.076, 0.077);
    for (const s of sides) {
      add('stone', oak, 0.239 * s, 0.058, -0.086, 0.14, 0.367, 0.231, 0.279 * s);
      add('stone', coal, 0.126 * s, 0.126, 0.18, 0.077, 0.077, 0.087);
      add('stone', cream, 0.121 * s, 0.142, 0.217, 0.021, 0.021, 0.022);
    }
    add('stone', 0xff8782, 0, -0.046, 0.27, 0.105, 0.114, 0.071);
  });
  face.position.set(0, 0.543, 0.232);
  const tail = detail(body, (add) => {
    add('stone', coat, 0, 0.132, -0.095, 0.127, 0.356, 0.137, 0, 0, -0.653);
    add('stone', cream, 0, 0.282, -0.211, 0.13, 0.135, 0.132);
  });
  tail.position.set(0, 0.367, -0.234);
  const legs = [];
  for (const s of sides)
    for (const e of sides) {
      const leg = detail(body, (add) => {
        add('drum', coat, 0, -0.119, 0, 0.108, 0.23, 0.132);
        add('stone', cream, 0, -0.234, 0.016, 0.131, 0.123, 0.167);
      });
      leg.position.set(0.125 * s, 0.284, 0.182 * e);
      legs.push([leg, s * e]);
    }
  const dest = new T.Vector3(),
    trail = Array.from({ length: 16 }, () => new T.Vector3());
  let gait = 0,
    next = 0;
  root.visible = false;
  return (t, dt, env) => {
    if (!owner.root.visible || env.storm > 0.2 || owner.daily.place === 'home') {
      root.visible = false;
      return;
    }
    dest.copy(owner.root.position).add(owner.root.parent.position);
    if (!root.visible || root.position.distanceToSquared(dest) > 25) {
      root.position.copy(dest);
      const yaw = owner.root.rotation.y;
      root.position.x -= 0.73 * sin(yaw);
      root.position.z -= 0.73 * cos(yaw);
      for (const p of trail) p.copy(root.position);
    }
    root.visible = true;
    if (trail[next].distanceToSquared(dest) > 0.0049) {
      next = (next + 1) % trail.length;
      trail[next].copy(dest);
    }
    const target = trail[(next + 2) % trail.length];
    // If the owner turns back, pivot clear of their boots before joining
    // the new trail. Do not settle directly underneath a stationary owner.
    if (root.position.distanceToSquared(dest) < 0.236) {
      const yaw = owner.root.rotation.y + 1.35;
      target.copy(dest);
      target.x += 0.576 * sin(yaw);
      target.z += 0.576 * cos(yaw);
    }
    const distance = root.position.distanceTo(target);
    const step = Math.min(distance, dt * 4.77);
    if (distance > 0.003) root.position.lerp(target, step / distance);
    root.position.y = Math.max(0.059, root.position.y);
    const heading = distance > 0.094 ? target : dest;
    const diff = Math.atan2(heading.x - root.position.x, heading.z - root.position.z) - root.rotation.y;
    root.rotation.y += Math.atan2(sin(diff), cos(diff)) * Math.min(1, dt * 12);
    const run = Math.min(1, step / Math.max(0.001, dt));
    gait += step * 6;
    body.position.y = 0.033 * Math.abs(sin(gait)) * run;
    tail.rotation.y = 0.767 * sin(12 * t);
    face.rotation.set(-0.23 * (1 - run), 0.24 * sin(t), 0.139 * sin(t * 1.5));
    for (const [leg, d] of legs) leg.rotation.x = d * 0.541 * sin(gait) * run;
  };
}

const groups = [
  {
    hours: [17.1,18.2],
    fire: [-3.8,5],
    guests: [['herblore',-2.42,5.38],['smithing',-2.64,4.41]],
  },
  {
    hours: [10.6, 11.9],
    fire: [-7.2, 5.2],
    guests: [
      ['firemaking', -8.9, 5.62],
      ['farming', -8.538, 4.177],
      ['thieving', -7.286, 3.656],
    ],
  },
  {
    hours: [13.25, 14.54],
    fire: [-3.8, 5],
    guests: [
      ['cooking', -2.23, 4.897],
      ['shop', -2.618, 3.827],
      ['bank', -3.73, 3.481],
    ],
  },
];

function meal(world, group, [key, x, z], index) {
  const { fire, hours } = group;
  const rig = world.residents.get(key);
  const snack = detail(rig.right, (add) => {
    if (index === 1) {
      add('stone', 0xffc05a, 0, 0, 0, 0.278, 0.204, 0.426);
      for (let i = -1; i <= 1; i++) add('box', cream, 0, 0.088, i * 0.09, 0.173, 0.034, 0.042, 0, 0.21);
    } else if (index === 0) {
      add('drum', clay, 0, 0, 0, 0.216, 0.241, 0.216);
      add('drum', cream, 0, 0.108, 0, 0.23, 0.029, 0.229);
      add('drum', oak, 0, 0.123, 0, 0.192, 0.006, 0.193);
    } else {
      add('stone', 0xdb3934, 0, 0, 0, 0.234, 0.243, 0.221);
      add('gem', sage, 0, 0.128, 0, 0.181, 0.084, 0.051, 0.614);
    }
  });
  snack.name = ['Cider', 'Bun', 'Apple'][index];
  snack.visible = false;
  snack.userData.interact = rig.head.userData.interact;
  const dest = new T.Vector3(x, 0.05, z);
  const yaw = Math.atan2(fire[0] - x, fire[1] - z);
  return (t, e) => {
    snack.visible = false;
    if (!(e.hour >= hours[0] && e.hour < hours[1]) || e.snow > 0.14 || e.rain > 0.14 || e.storm > 0.1) return;
    const arrived = world.storm.detours.request(key, dest, yaw, 'supper');
    if (!arrived || rig.daily.place !== 'supper') return;
    snack.visible = true;
    const bite = T.MathUtils.smoothstep(sin(1.39 * t + index * 1.9), 0.04, 0.923);
    rig.right.rotation.set(-1.32 - 0.462 * bite, 0, -0.22 - 0.51 * bite);
    rig.left.rotation.set(-0.541 - 0.41 * sin(3 * t + index), 0, -0.3);
    rig.head.rotation.set(
      0.133 + 0.113 * bite,
      0.46 * sin(t * 1.3 + index) * (1 - bite),
      0.048 * cos(t + index),
    );
    snack.position.set(0.065, -0.4, 0.264);
    snack.quaternion.copy(rig.right.quaternion).invert();
    snack.rotation.x -= 0.38 * bite;
  };
}

export function villageLife(world) {
  const jobs = [];
  for (const [key, rig] of world.residents) jobs.push(carry(rig, key, jobs.length));
  const dogs = [
    pup(world.scene, world.residents.get('shop'), 0xc17f41),
    pup(world.scene, world.residents.get('herblore'), 0x54443f),
  ];
  const guests = groups.flatMap((group) => group.guests.map((spec, i) => meal(world, group, spec, i)));
  return (t, dt, e = {}) => {
    for (const run of jobs) run(t, e);
    for (const attend of guests) attend(t, e);
    for (const follow of dogs) follow(t, dt, e);
  };
}

const celebrations = ['Blossom tea','Sun fair','Harvest supper','Lantern feast'];
const bannerColors = [0xdf7493,0xf9b834,0xd36a26,0x207f69];

// Pull a produce cart along the town worker's actual commute.
function delivery(world) {
  const worker=world.residents.get('township');
  if (!worker) return ()=>{};
  const cart=detail(worker.root,p=>{
    p('box',oak,0,.31,-1.04,.83,.17,.94);
    for(const side of sides){
      p('box',clay,.39*side,.47,-1.04,.07,.24,.94);
      p('box',oak,.29*side,.44,-.32,.065,.07,.79,-.15);
      p('box',oak,0,.47,-1.04+.44*side,.8,.24,.07);
    }
    for(let i=0;i<9;i++) p('stone',i%2?0x88a744:0xb63d2c,(i%3-1)*.23,.53,-1.04+(Math.floor(i/3)-1)*.25,.23,.24,.22);
  });
  const wheels=sides.map(side=>{
    const wheel=detail(cart,p=>{
      p('drum',coal,0,0,0,.49,.09,.49,0,0,PI/2);
      for(let i=0;i<4;i++)p('box',brass,.05*side,0,0,.03,.04,.425,i*PI/4);
    });
    wheel.position.set(.46*side,.21,-1.04);
    return wheel;
  });
  return dt=>{
    cart.visible=worker.daily.place==='commute' && worker.daily.walk>.01;
    if(cart.visible)for(const wheel of wheels)wheel.rotation.x-=dt*5;
  };
}

export function villageEvents(sc,game,ui){
  const world=sc.world;
  const deliver=delivery(world);
  const shop=world.interactables.find(o=>o.userData.interact?.skill==='shop');
  const awning=shop?.children[1];
  const partners=['herblore','smithing'].map((key,i)=>({key,dest:new T.Vector3(i-.5,.05,11)}));
  const workPoint=new T.Vector3();
  const tasks=['smithing','farming'].map(key=>({key,rig:world.residents.get(key),beat:-1}));
  const show=[
    ['crafting',0,-3.57,0],
    ['fletching',-.94,-2.61,2.44],
    ['bank',.94,-2.61,-2.44]
  ].map(([key,x,z,yaw])=>({key,pos:new T.Vector3(x,.05,z),yaw}));
  const prize=document.createElement('button');
  prize.className='btn btn-primary';
  prize.hidden=true;
  prize.style.cssText='position:fixed;bottom:15%;left:50%;transform:translateX(-50%);z-index:23;display:none';
  document.body.append(prize);
  function available(){
    if (sc.login || !sc.environment || sc.environment.storm>.1) return false;
    const {x,z}=sc.hero.root.position;
    return Math.hypot(x,z+3.57)<4 && game.state.holidays.lastFair!==stamp() && sc.environment.hour>=15 && sc.environment.hour<17;
  }
  const stamp=()=>Math.floor(Date.now()/86400000);
  prize.onclick=()=>{
    if(!available())return;
    game.state.holidays.lastFair=stamp();
    game.state.gp+=25;
    game.save();
    game.emit('state_changed');
    ui.showToast('Village festival · 25 GP for joining in!','levelup');
  };
  return {update(dt){
    const env=sc.environment || {}, hour=env.hour;
    const season=game.state.township.seasonIdx;
    const t=sc.elapsedTime;
    deliver(dt);
    for(const job of tasks){
      const {key,rig}=job;
      if(!(rig?.jobWeight>.6) || rig.daily.place!=='work' || !sc.effects)continue;
      const forging=key==='smithing';
      const beat=Math.floor((rig.jobTime*4+(forging?PI:0))/(2*PI));
      if(job.beat===beat)continue;
      job.beat=beat;
      rig.workProp.localToWorld(workPoint.set(0,0,.34));
      if(!forging)workPoint.y=.14;
      sc.effects.spawnBurst(workPoint,forging?0xffac39:0x96cf4b,forging?7:4,forging?1.8:.85);
    }
    if(hour>=16.3 && hour<17.1 && !(env.storm>.1 || env.rain>.14)){
      const phase=T.MathUtils.smoothstep(hour,16.74,17.08);
      for(const [i,{key,dest}] of partners.entries()){
        dest.z=11-4.4*phase;
        world.storm.detours.request(key,dest,i?-1.57:1.57,'stroll');
      }
    }
    if(awning?.material?.color){
      const trading=hour>=8 && hour<18 && !(env.storm>.1);
      awning.scale.z=T.MathUtils.damp(awning.scale.z,trading?1:.22,3,dt);
      awning.material.color.setHex(trading?bannerColors[season]:0x5d3830);
    }
    if(!sc.login && hour>=15 && hour<17 && !(env.storm>.1)){
      for(const [i,{key,pos,yaw}] of show.entries()){
        const rig=world.residents.get(key);
        if(!rig || !world.storm.detours.request(key,pos,yaw,'concert')) continue;
        if(!i && sc.effects && Math.floor(t)!==rig.lastConfetti){
          rig.lastConfetti=Math.floor(t);
          workPoint.copy(pos).y=1.9;
          sc.effects.spawnBurst(workPoint,bannerColors[season],9,2.8);
        }
        rig.right.rotation.x=-1.4+.43*sin(6*t+i);
        rig.left.rotation.x=-1.4-.43*sin(6*t+i);
        rig.right.rotation.z=i?.53+.36*sin(6*t):1.72+.64*sin(4*t);
        rig.left.rotation.z=-rig.right.rotation.z;
        rig.head.rotation.z=.15*sin(t*4+i);
      }
    }
    const visible=available();
    if(visible===prize.hidden){
      prize.hidden=!visible;
      prize.style.display=visible?'block':'none';
    }
    if(visible){
      const text=celebrations[season]+' · Join for 25 GP';
      if(prize.textContent!==text)prize.textContent=text;
    }
  }};
}
