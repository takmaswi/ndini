// Original gentle instrumental for the synthetic demo, no external recording.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const rate = 22050;
const duration = 32;
const samples = new Float64Array(rate * duration);
const melody = [60,64,67,64,62,65,69,65,64,67,72,67,62,67,71,67];
const chords = [[48,52,55],[53,57,60],[48,52,55],[55,59,62]];
function note(midi:number,start:number,length:number,volume:number) {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  for (let i=0;i<length*rate && (start*rate+i)<samples.length;i++) {
    const time=i/rate;
    const attack=Math.min(time/.03,1);
    const release=Math.min((length-time)/.35,1);
    const envelope=attack * Math.max(0,release) * Math.exp(-time/1.8);
    const tone=Math.sin(2*Math.PI*frequency*time)+.22*Math.sin(4*Math.PI*frequency*time)+.06*Math.sin(6*Math.PI*frequency*time);
    samples[Math.floor(start*rate+i)] += tone * envelope * volume;
  }
}
for(let bar=0;bar<8;bar++) {
  chords[bar%4].forEach((pitch,index)=>note(pitch,bar*4+index*.12,3.8,.055));
  for(let beat=0;beat<4;beat++) note(melody[(bar*4+beat)%melody.length],bar*4+beat,2.5,.14);
}
const bytes=Buffer.alloc(44+samples.length*2);
bytes.write("RIFF",0);bytes.writeUInt32LE(bytes.length-8,4);bytes.write("WAVEfmt ",8);bytes.writeUInt32LE(16,16);
bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write("data",36);bytes.writeUInt32LE(samples.length*2,40);
samples.forEach((sample,i)=>{const fade=Math.min(1,i/rate,(samples.length-i)/(rate*2));bytes.writeInt16LE(Math.round(Math.max(-1,Math.min(1,sample*fade)) * 32767),44+i*2);});
const directory=join(process.cwd(),"public","samples");
mkdirSync(directory,{recursive:true});writeFileSync(join(directory,"demo-music.wav"),bytes);
console.log(`Original instrumental: ${duration}s, mono ${rate}Hz, ${bytes.length} bytes.`);
