import * as T from 'three';
import { canvasMap } from './primitives.js';
import { randomSource } from '../course.js';

// One texture spans the entire paved cross-section. A central 4.2 m stone walk and
// flush edge bands read as a campus path, without putting a raised kerb under a kart.
export function pavingMaterial(kind = 'stone') {
  const rnd = randomSource(1107);
  const map = canvasMap(
    1024,
    1024,
    (g, w, h) => {
      const stone = kind === 'stone',
        concrete = kind === 'concrete';
      g.fillStyle = stone ? '#8b8885' : concrete ? '#9a9389' : '#74777b';
      g.fillRect(0, 0, w, h);
      const slab = (x, y, s, t, light, grain) => {
        const c = Math.round(light + rnd() * grain);
        g.fillStyle = 'rgb(' + [c, c - 1, c - 4] + ')';
        g.fillRect(x + 0.65, y + 0.65, s - 1.25, t - 1.25);
        g.fillStyle = '#fffdf175';
        g.fillRect(x + 1, y + 1, s - 2, 1.6);
        g.fillRect(x + 1, y + 1, 1.2, t - 2);
      };
      if (stone) {
        for (let i = 0; i < 7; i++)
          for (let j = -1; j < 12; j++)
            slab(232 + i * 80, ((j + 0.5 * (i % 2)) * 1024) / 12, 80, 1024 / 12, 171, 20);
        for (let j = 0; j < 16; j++)
          for (const x of [0, 792]) {
            slab(x, j * 64, 116, 64, 157, 15);
            slab(x + 116, j * 64, 116, 64, 165, 13);
          }
      } else if (concrete) {
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) slab(i * 512, j * 512, 512, 512, 160, 10);
        g.fillStyle = '#58565452';
        for (let j = 0; j < 1024; j += 4) g.fillRect(0, j, 1024, 0.8);
      }
      for (const x of [0, 984]) for (let j = 0; j < 13; j++) slab(x, j * 80, 40, 80, 168, 19);
      for (const x of stone ? [38, 215, 798, 981] : [37, 982]) {
        g.fillStyle = '#595d5a99';
        g.fillRect(x, 0, stone ? 11 : 5, h);
        g.fillStyle = '#efecdf88';
        g.fillRect(x + 2, 0, 1.8, h);
      }
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = i % 2 ? '#cabc960a' : '#4e554e08';
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h, rnd() * 36, rnd() * 19, rnd() * 5, 0, Math.PI * 2);
        g.fill();
      }
      const img = g.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = (rnd() + rnd() - 1) * (stone ? 32 : concrete ? 23 : 44);
        img.data[i] += v;
        img.data[i + 1] += v;
        img.data[i + 2] += v;
      }
      g.putImageData(img, 0, 0);
      // The drainage strip belongs at the outside of the walk.
      for (const x of [12, 953]) {
        g.fillStyle = '#625d58';
        g.fillRect(x, 460, 59, 98);
        g.fillStyle = '#303638';
        for (let k = 0; k < 12; k++) g.fillRect(x + 4, 464 + k * 7.7, 51, 4);
      }
    },
    true
  );
  map.anisotropy = 8;
  return new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });
}

export function grassMaterial() {
  const rand = randomSource(50);
  const grass = canvasMap(
    512,
    512,
    (g) => {
      g.fillStyle = '#85a645';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 52000; i++) {
        g.fillStyle = ['#4071364c', '#dfce8149', '#608d3740', '#70853566'][i % 4];
        g.fillRect(rand() * 512, rand() * 512, 0.5 + rand() * 2, 1 + rand() * 4);
      }
      for (let i = 0; i < 20; i++) {
        const x = 70 + rand() * 380,
          y = 70 + rand() * 380;
        const glow = g.createRadialGradient(x, y, 0, x, y, 65);
        glow.addColorStop(0, i % 2 ? '#37994836' : '#e0df7e35');
        glow.addColorStop(1, '#9aa43f00');
        g.fillStyle = glow;
        g.fillRect(x - 66, y - 66, 132, 132);
      }
    },
    true
  );
  grass.repeat.set(140, 140);
  return new T.MeshLambertMaterial({ map: grass });
}

export function facadeMap(kind) {
  return canvasMap(
    256,
    256,
    (g) => {
      const body = ['#c67050', '#f4d29e', '#f0dcbf', '#ce7953'][kind];
      g.fillStyle = body;
      g.fillRect(0, 0, 256, 256);
      if (kind === 0 || kind === 3) {
        g.fillStyle = '#fff3c729';
        for (let i = 0; i < 24; i++) {
          g.fillRect(0, i * 11, 256, 1.5);
          for (let j = 0; j < 10; j++) g.fillRect(j * 32 + (i % 2) * 16, i * 11, 1, 11);
        }
      }
      g.fillStyle = '#6a352559';
      g.fillRect(0, 0, 256, 24);
      g.fillStyle = '#f5e8c1';
      g.fillRect(0, 0, 256, 10);
      g.fillStyle = '#5e392a';
      g.fillRect(56, 45, 144, 161);
      g.fillStyle = '#efcca0';
      g.fillRect(54, 41, 148, 157);
      const window = g.createLinearGradient(0, 0, 47, 216);
      window.addColorStop(0, '#203447');
      window.addColorStop(0.5, '#386070');
      window.addColorStop(1, '#a3c3c9');
      g.fillStyle = window;
      g.fillRect(64, 51, 128, 137);
      g.fillStyle = '#c5ebf21e';
      g.beginPath();
      g.moveTo(116, 51);
      g.lineTo(64, 145);
      g.lineTo(64, 90);
      g.lineTo(87, 51);
      g.fill();
      g.fillStyle = kind === 0 ? '#3a4445' : '#eeddbb';
      for (const x of [94, 127, 160]) g.fillRect(x, 51, 4, 139);
      g.fillRect(62, 96, 131, 5);
      g.fillRect(62, 157, 131, 4);
      g.fillStyle = '#734b3587';
      g.fillRect(46, 203, 164, 10);
      g.fillStyle = '#fff0cd';
      g.fillRect(45, 193, 166, 11);
    },
    true
  );
}

export function softSpot(strength = 0.65) {
  return canvasMap(128, 128, (g) => {
    const a = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    a.addColorStop(0, 'rgba(29,20,42,' + strength + ')');
    a.addColorStop(0.53, 'rgba(25,22,45,' + 0.82 * strength + ')');
    a.addColorStop(1, 'rgba(27,36,59,0)');
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  });
}

export function waterMaterial(time) {
  return new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `varying vec3 pos;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      pos=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 pos;
    uniform float time;
    void main() {
      float a=sin(pos.x*2.1+time+sin(pos.z*3.52+time*.9));
      float b=sin(pos.z*9.8+pos.x*.8+time*1.3)+sin(pos.x*3.+.7*time);
      float f=pow(1.-abs(normalize(cameraPosition-pos).y),2.);
      vec3 c=mix(vec3(.044,.187,.139),vec3(.24,.486,.484),f);
      c+=.03*a+.02*b+.31*smoothstep(2.18,2.80,a+b);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
}
