// Mono PCM, in place. Measure both full clips (including their tails) before
// changing either one. Keep the original 0.8 peak and near-silence floor.
function applyLevels(channels, mode = 'matched') {
  const peaks = channels.map(samples =>
    samples.reduce((peak, x) => Math.max(peak, Math.abs(x)), .001))
  const largest = Math.max(...peaks)
  channels.forEach((samples, index) => {
    const gain = .8 / (mode === 'true' ? largest : peaks[index])
    for (let i = 0; i < samples.length; i++) samples[i] *= gain
  })
}

// EchoLab teaching estimates, not measurements or building standards.
// rt and margin are seconds. c50 is a minimum in dB.
const targets = {
  'Lecture hall': {rt: .6, margin: .1, c50: 2}, // distinct syllables
  'Bedroom': {rt: .4, margin: .1, c50: 3}, // close conversation
  'Rehearsal studio': {rt: .8, margin: .2, c50: 0}, // allow more lingering sound
  'Custom room': {rt: .6, margin: .15, c50: 2} // general speech
}

function verdicts({rt, c50}, target) {
  // Match display precision so a visible boundary value is inclusive.
  const difference = Math.round(rt*100) - Math.round(target.rt*100)
  const margin = Math.round(target.margin*100)
  return {
    decay: difference > margin ? 'Sound lingers too long' :
      difference < -margin ? 'Sound fades quickly' : 'Decay fits this room',
    speech: Number(c50.toFixed(1)) >= target.c50 ? 'Words should sound clear' : 'Words may blur together'
  }
}
if (typeof module !== 'undefined') module.exports = {applyLevels, targets, verdicts}
