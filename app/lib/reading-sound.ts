"use client";

const key="pixel-sfx-muted";
const changed="reading-sound-change";

export function isMuted(){
  return window.localStorage.getItem(key)==="1";
}
export function setMuted(value:boolean){
  window.localStorage.setItem(key,value?"1":"0");
  window.dispatchEvent(new Event(changed));
}
export function subscribeSound(update:()=>void){
  window.addEventListener(changed,update);
  window.addEventListener("storage",update);
  return ()=>{
    window.removeEventListener(changed,update);
    window.removeEventListener("storage",update);
  };
}

let audio:AudioContext|undefined;
export function playCheckIn(){
  if(isMuted() || !window.AudioContext)return;
  audio??=new AudioContext();
  void audio.resume();
  const note=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  note.type="sine";note.frequency.setValueAtTime(660,now);
  gain.gain.setValueAtTime(.065,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.24);
  note.connect(gain).connect(audio.destination);note.start(now);note.stop(now+.24);
}
