# EchoLab

[Open the simulator](https://khoorafaat.github.io/echolab-room/) · [Watch the 40-second demo with sound](https://khoorafaat.github.io/echolab-room/demo.html)

Would a classroom sound clearer after adding acoustic panels? EchoLab lets students, teachers and makers hear the effect of a proposed change in a virtual room. It runs locally in a browser without a server, account or API key.

![EchoLab room editor](preview.png)

## Try it in a minute

1. Put on headphones and choose **Compare A / B**. The first clap uses bare walls. The second uses the selected absorption setting.
2. Drag the listener or focus the marker and use the arrow keys. The orange line traces the direct path. Dashed lines show first-order wall reflections.
3. Choose **Suggest treatment** to solve for wall absorption instead of guessing. In the default hall, changing from 5% to 75% absorption reduces estimated RT60 from 1.70 to 0.34 seconds.
4. Select **Speech** for a synthetic classroom prompt or load a voice recording and export the current simulation as a 24 kHz mono PCM WAV. Only the first eight seconds are used. Audio never leaves the device.

## Run and test

Download the repository and open index.html in a modern browser. No build or installation is required. Run the model tests with Node 20 or later using `node --test model.test.js`.

## How it works

- **model.js** mirrors the source across the six surfaces of a rectangular room up to order six. Delay follows distance divided by 343 m/s. Pressure scales by inverse distance with a 1 m floor and the square root of retained energy at each bounce.
- A seeded noise tail starts after six mean free paths. Its amplitude follows Eyring decay, with RT60 = 0.161 V / [−S ln(1 − α)], where α is the area-weighted absorption. The inverse solver rounds to the nearest slider percentage and clamps to 3–95%.
- C50 compares energy in the first 50 ms from direct arrival with the remaining impulse response, in decibels.
- **app.js** convolves the generated impulse response with the input in an offline Web Audio context. **Level-matched** normalizes peaks independently (the original behavior, not perceptual loudness matching). **True level** uses 0.8 divided by the larger absolute peak across both clips, with a 0.001 denominator floor. This preserves their relative levels without clipping. Play and WAV export still use independent normalization. A always uses 5% wall absorption. B remembers the last non-5% setting, initially 75%.
- **speech.js** contains an original synthetic Sound recording as mono 24 kHz PCM for offline playback. The clap, speech and imported audio share the same convolution and gain path.

## How to read the verdicts

The single source of targets is **targets** in [listening.js](listening.js). Every decay target, tolerance and speech threshold is an EchoLab teaching estimate. The guide displays them from that object. The bedroom favors short decay, the lecture hall prioritizes speech, and the studio permits more lingering sound. Manual dimensions select the general speech estimate. Suggest treatment aims at the center of the RT60 band within the slider limits. Check the separate speech verdict at the listener’s seat.

## Scope

This is an educational broadband approximation. It assumes a 3 m ceiling, source and listener at 1.5 m, uniform walls and fixed floor and ceiling absorption. It omits furniture, diffraction, frequency-dependent materials and binaural cues. Real installations need measurements.

Built for JODC Inner Circle Hack ’26. MIT licensed.
