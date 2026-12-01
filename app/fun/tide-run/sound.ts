// A low motor hum and short buoy signals, synthesised after the sound switch is pressed.
export function createRiverSound() {
  const audio = new AudioContext();
  const motor = audio.createOscillator();
  const volume = audio.createGain();
  motor.type = "triangle";
  volume.gain.value = 0;
  motor.connect(volume).connect(audio.destination);
  motor.start();
  function chime(notes: number[], level = 0.08) {
    const now = audio.currentTime;
    notes.forEach((frequency, i) => {
      const voice = audio.createOscillator(), gain = audio.createGain();
      const start = now + i * 0.085;
      voice.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      voice.connect(gain).connect(audio.destination);
      voice.start(start);
      voice.stop(start + 0.17);
      voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    });
  }
  return {
    enable() { void audio.resume().catch(() => {}); },
    update(speed: number, boosting: boolean, playing: boolean) {
      const now = audio.currentTime;
      motor.frequency.setTargetAtTime(31 + speed * (boosting ? 1.55 : 1.15), now, 0.09);
      volume.gain.setTargetAtTime(playing ? 0.05 : 0, now, 0.04);
    },
    signal(good: boolean, finish = false) {
      chime(finish ? [392, 494, 587] : good ? [587, 784] : [174, 131]);
    },
    escapeCue(cue: "lantern" | "shield" | "block" | "hit" | "clear" | "caught" | "turn" | "wrongTurn" | null) {
      if (cue === "lantern") chime([784], 0.045);
      else if (cue === "shield") chime([523, 659, 880]);
      else if (cue === "clear") chime([440, 587], 0.055);
      else if (cue === "block") chime([659, 392]);
      else if (cue === "turn") chime([392, 523, 698], 0.065);
      else if (cue === "hit" || cue === "wrongTurn") chime([174, 123]);
      else if (cue === "caught") chime([294, 220, 147]);
    },
    dispose() { motor.stop(); motor.disconnect(); volume.disconnect(); void audio.close().catch(() => {}); },
  };
}
