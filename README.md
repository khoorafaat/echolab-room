# EchoLab

[Open the simulator](https://khoorafaat.github.io/echolab-room/) · [Watch the 40-second demo with sound](https://khoorafaat.github.io/echolab-room/demo.html)

Would a classroom sound clearer after adding acoustic panels? EchoLab lets students, teachers and makers hear the effect of a proposed change in a virtual room. It runs locally in a browser without a server, account or API key.

![EchoLab room editor](preview.png)

## Try it in a minute

1. Put on headphones and choose **Compare A / B**. The first clap uses bare walls. The second uses the selected absorption setting.
2. Drag the listener or focus the marker and use the arrow keys. The orange line traces the direct path. Dashed lines show first-order wall reflections.
3. Choose **Fit 0.6 s** to solve for wall absorption instead of guessing. In the default hall, changing from 5% to 75% absorption reduces estimated RT60 from 1.70 to 0.34 seconds.
4. Load a voice recording and export the current simulation as a 24 kHz mono PCM WAV. Only the first eight seconds are used. Audio never leaves the device.

## Run and test

Download the repository and open index.html in a modern browser. No build or installation is required. Run the model tests with Node 20 or later using `node --test model.test.js`.

## How it works

- **model.js** mirrors the source across the six surfaces of a rectangular room up to order six. Delay follows distance divided by 343 m/s. Pressure scales by inverse distance with a 1 m floor and the square root of retained energy at each bounce.
- A seeded noise tail starts after six mean free paths. Its amplitude follows Eyring decay, with RT60 = 0.161 V / [−S ln(1 − α)], where α is the area-weighted absorption. The inverse solver rounds to the nearest slider percentage and clamps to 3–95%.
- C50 compares energy in the first 50 ms from direct arrival with the remaining impulse response, in decibels.
- **app.js** convolves the generated impulse response with the input in an offline Web Audio context. Independent peak normalization makes decay easy to compare, so absolute loudness is not preserved.

## Scope

This is an educational broadband approximation. It assumes a 3 m ceiling, source and listener at 1.5 m, uniform walls and fixed floor and ceiling absorption. It omits furniture, diffraction, frequency-dependent materials and binaural cues. The 0.6 s target is an example. Real installations need measurements.

Built for JODC Inner Circle Hack ’26. MIT licensed.
