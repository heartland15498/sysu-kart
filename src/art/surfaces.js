import * as T from 'three';
import { canvasMap } from './primitives.js';
import { randomSource } from '../course.js';

// Tileable campus paving. The texture period is 8 x 8 metres, independent of lap length.
export function pavingMaterial() {
  const rnd = randomSource(1007);
  const map = canvasMap(
    1024,
    1024,
    (g) => {
      g.fillStyle = '#716e69';
      g.fillRect(0, 0, 1024, 1024);
      for (let j = 0; j < 16; j++) {
        for (let i = -1; i < 8; i++) {
          const x = 128 * i + (j % 2) * 64,
            y = j * 64;
          const gray = 146 + Math.floor(rnd() * 12);
          g.fillStyle = 'rgb(' + [gray, gray + 2, gray + 2] + ')';
          g.fillRect(x, y, 127, 63);
          g.fillStyle = '#f5f4e079';
          g.fillRect(x, y + 0.5, 127, 1.15);
          g.fillRect(x + 0.5, y, 1.15, 63);
        }
      }
      const img = g.getImageData(0, 0, 1024, 1024);
      for (let i = 0; i < img.data.length; i += 4) {
        const dw = (rnd() + rnd() - 1) * 27;
        img.data[i] += dw;
        img.data[i + 1] += dw;
        img.data[i + 2] += dw;
      }
      g.putImageData(img, 0, 0);
    },
    true
  );
  return new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide });
}

export function grassMaterial() {
  const rand = randomSource(50);
  const grass = canvasMap(
    512,
    512,
    (g) => {
      g.fillStyle = '#9ec65b';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 52000; i++) {
        g.fillStyle = ['#4071364c', '#efec6649', '#608d3740', '#70853566'][i % 4];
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
      vec3 c=mix(vec3(.018,.39,.42),vec3(.19,.66,.79),f);
      c+=.03*a+.02*b+.31*smoothstep(2.18,2.80,a+b);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
}
