"use client";
import { useState, useRef, useEffect } from "react";
const lessons = [
  [
    "Find the pulse",
    "Play the outgoing record. Count the kick or another steady rhythmic landmark: 1, 2, 3, 4. Tap along until the pulse feels natural.",
  ],
  [
    "Cue the incoming record",
    "In headphones, locate the first beat of a phrase. With a slipmat, gently hold the record while the platter spins. Release it on beat one of the outgoing track.",
  ],
  [
    "Hear the drift",
    "Listen to both records. If the incoming beat repeatedly moves ahead, it is too fast; if it falls behind, it is too slow. A single offset alone does not tell you the tempo difference.",
  ],
  [
    "Adjust pitch, then phase",
    "Move the pitch fader toward minus if the incoming record is too fast, or plus if too slow. Briefly slow the platter edge or gently advance the record to correct phase. Avoid touching the stylus. Repeat until drift is minimal.",
  ],
  [
    "Mix on the phrase",
    "Once the beats stay together, introduce the incoming track at a musical phrase boundary, often 8 or 16 bars. Use EQ and channel faders to transition, and keep listening for drift.",
  ],
];
const track =
  "/tracks/" + encodeURIComponent("chaka khan - i feel for you.mp3");
const windowSec = 8;

function pitchFor(bpm: number) {
  return Number(((bpm / 120 - 1) * 100).toFixed(2));
}

function knobTurn(value: number, min = 0, max = 100) {
  return -135 + ((value - min) / (max - min)) * 270;
}

function eqDb(percent: number) {
  return -36 + (percent / 100) * 42;
}

function makeStrip(ctx: AudioContext, master: GainNode) {
  const low = ctx.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = 220;
  const mid = ctx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 1000;
  mid.Q.value = 0.7;
  const high = ctx.createBiquadFilter();
  high.type = "highshelf";
  high.frequency.value = 3500;
  const fader = ctx.createGain();
  const cross = ctx.createGain();
  low.connect(mid).connect(high).connect(fader).connect(cross).connect(master);
  return { low, mid, high, fader, cross };
}

function bandColor(low: number, mid: number, high: number, amp: number) {
  const sum = low + mid + high || 1;
  const l = low / sum;
  const m = mid / sum;
  const h = high / sum;
  const tilt = m * 0.5 + h;
  const hue =
    tilt < 0.5 ? 6 + (tilt / 0.5) * 68 : 74 + ((tilt - 0.5) / 0.5) * 124;
  const focus = Math.max(l, m, h);
  const sat = 58 + focus * 40;
  const loud = Math.min(1, Math.pow(Math.max(0, amp) / 0.35, 0.65));
  const light = 42 + loud * 28;
  return `hsl(${Math.round(hue)} ${Math.round(sat)}% ${Math.round(light)}%)`;
}

function measure(buffer: AudioBuffer) {
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
  const rate = buffer.sampleRate;
  const bucket = Math.max(1, Math.floor(rate * 0.01));
  const count = Math.ceil(buffer.length / bucket);
  const out = new Float32Array(count * 5);
  const lowA = Math.exp((-2 * Math.PI * 200) / rate);
  const highA = Math.exp((-2 * Math.PI * 2000) / rate);
  let bass1 = 0;
  let bass = 0;
  let body1 = 0;
  let body = 0;
  let sumL = 0;
  let sumM = 0;
  let sumH = 0;
  for (let i = 0; i < count; i++) {
    let min = 0;
    let max = 0;
    let lowE = 0;
    let midE = 0;
    let highE = 0;
    const start = i * bucket;
    const end = Math.min(buffer.length, start + bucket);
    for (let j = start; j < end; j++) {
      const l = left[j];
      const r = right ? right[j] : l;
      if (l < min) min = l;
      if (r < min) min = r;
      if (l > max) max = l;
      if (r > max) max = r;
      const x = (l + r) * 0.5;
      bass1 = (1 - lowA) * x + lowA * bass1;
      bass = (1 - lowA) * bass1 + lowA * bass;
      body1 = (1 - highA) * x + highA * body1;
      body = (1 - highA) * body1 + highA * body;
      const high = x - body;
      const mid = body - bass;
      lowE += bass * bass;
      midE += mid * mid;
      highE += high * high;
    }
    const at = i * 5;
    out[at] = min;
    out[at + 1] = max;
    out[at + 2] = lowE;
    out[at + 3] = midE;
    out[at + 4] = highE;
    sumL += lowE;
    sumM += midE;
    sumH += highE;
  }
  const scaleL = count / (sumL || 1);
  const scaleM = count / (sumM || 1);
  const scaleH = count / (sumH || 1);
  for (let i = 0; i < count; i++) {
    out[i * 5 + 2] *= scaleL;
    out[i * 5 + 3] *= scaleM;
    out[i * 5 + 4] *= scaleH;
  }
  return out;
}
export default function Home() {
  const [pitch, P] = useState([0, pitchFor(124)]),
    [live, setLive] = useState([false, false]),
    [arming, setArming] = useState([false, false]),
    [blind, H] = useState(false),
    [step, T] = useState(0),
    [done, D] = useState<number[]>([]),
    [phase, F] = useState([0, 0]),
    [fault, setFault] = useState(""),
    [eq, setEq] = useState([
      [50, 50, 50],
      [50, 50, 50],
    ]),
    [level, setLevel] = useState([50, 50]),
    [cross, setCross] = useState(50);

  const audio = useRef<AudioContext | null>(null),
    decoded = useRef<AudioBuffer | null>(null),
    loadingPromise = useRef<Promise<AudioBuffer> | null>(null),
    sources = useRef<(AudioBufferSourceNode | null)[]>([null, null]),
    anchor = useRef<({ time: number; offset: number; rate: number } | null)[]>([
      null,
      null,
    ]),
    settings = useRef({ pitch }),
    running = useRef([false, false]),
    wants = useRef([false, false]),
    held = useRef([0, 0]),
    peaks = useRef<Float32Array | null>(null),
    waves = useRef<(HTMLCanvasElement | null)[]>([null, null]),
    heads = useRef([0, 0]),
    bus = useRef<GainNode | null>(null),
    strips = useRef<
      ({
        low: BiquadFilterNode;
        mid: BiquadFilterNode;
        high: BiquadFilterNode;
        fader: GainNode;
        cross: GainNode;
      } | null)[]
    >([null, null]),
    mix = useRef({
      eq: [
        [50, 50, 50],
        [50, 50, 50],
      ],
      level: [0.5, 0.5],
      cross: 0.5,
    });
  const bindWave = useRef<((node: HTMLCanvasElement | null) => void)[]>([]);
  if (bindWave.current.length === 0)
    bindWave.current = [0, 1].map((i) => (node: HTMLCanvasElement | null) => {
      waves.current[i] = node;
    });
  settings.current = { pitch };

  function paint(progress: number[]) {
    heads.current = progress;
    const shape = peaks.current;
    const duration = decoded.current?.duration || 1;
    const count = shape ? shape.length / 5 : 0;
    waves.current.forEach((canvas, i) => {
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const w = Math.floor(width * dpr);
      const h = Math.floor(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const pen = canvas.getContext("2d");
      if (!pen) return;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, width, height);
      const mid = height / 2;
      pen.strokeStyle = "#41443b";
      pen.beginPath();
      pen.moveTo(0, mid);
      pen.lineTo(width, mid);
      pen.stroke();
      const head = width / 2;
      if (shape && count) {
        const reach = mid - 4;
        const origin = progress[i] * duration - windowSec / 2;
        for (let x = 0; x < width; x++) {
          const t0 = origin + (x / width) * windowSec;
          if (t0 < 0) continue;
          const steps = Math.max(1, Math.ceil(windowSec / width / 0.01));
          let min = 0;
          let max = 0;
          let low = 0;
          let band = 0;
          let high = 0;
          const first = Math.floor(
            ((((t0 % duration) + duration) % duration) / duration) * count
          );
          for (let s = 0; s < steps; s++) {
            const at = ((first + s) % count) * 5;
            const lo = shape[at];
            const hi = shape[at + 1];
            if (lo < min) min = lo;
            if (hi > max) max = hi;
            low += shape[at + 2];
            band += shape[at + 3];
            high += shape[at + 4];
          }
          pen.fillStyle = bandColor(low, band, high, (max - min) * 0.5);
          const y = mid - max * reach;
          pen.fillRect(x, y, 1, Math.max(1, (max - min) * reach));
        }
      }
      pen.fillStyle = "#eee9d9";
      pen.fillRect(head, 0, 2, height);
    });
  }

  function bpmFor(i: number) {
    const { pitch } = settings.current;
    return 120 * (1 + pitch[i] / 100);
  }

  function rateFor(i: number) {
    return bpmFor(i) / 120;
  }

  function place(i: number) {
    const ctx = audio.current;
    const mark = anchor.current[i];
    if (!ctx || !mark) return held.current[i];
    return mark.offset + (ctx.currentTime - mark.time) * mark.rate;
  }

  function wrap(offset: number) {
    const duration = decoded.current?.duration || 1;
    const m = offset % duration;
    return m < 0 ? m + duration : m;
  }

  function spin(i: number, offset: number) {
    const ctx = audio.current;
    const buffer = decoded.current;
    if (!ctx || !buffer) return;
    const prev = sources.current[i];
    if (prev) {
      try {
        prev.stop();
      } catch {
        /* already stopped */
      }
    }
    const rate = rateFor(i);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = rate;
    ensureMixer(ctx);
    const strip = strips.current[i];
    if (!strip) return;
    src.connect(strip.low);
    const at = wrap(offset);
    const when = ctx.currentTime;
    src.start(when, at);
    sources.current[i] = src;
    anchor.current[i] = { time: when, offset: at, rate };
  }

  function applyMix() {
    const ctx = audio.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const x = mix.current.cross;
    const gainA = Math.cos(x * Math.PI * 0.5);
    const gainB = Math.sin(x * Math.PI * 0.5);
    strips.current.forEach((strip, i) => {
      if (!strip) return;
      const [hi, midBand, low] = mix.current.eq[i];
      strip.high.gain.setTargetAtTime(eqDb(hi), now, 0.02);
      strip.mid.gain.setTargetAtTime(eqDb(midBand), now, 0.02);
      strip.low.gain.setTargetAtTime(eqDb(low), now, 0.02);
      strip.fader.gain.setTargetAtTime(mix.current.level[i] * 0.85, now, 0.015);
      strip.cross.gain.setTargetAtTime(i === 0 ? gainA : gainB, now, 0.015);
    });
  }

  function ensureMixer(ctx: AudioContext) {
    const existing = strips.current[0];
    if (existing && existing.low.context === ctx) {
      applyMix();
      return;
    }
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    bus.current = master;
    strips.current = [makeStrip(ctx, master), makeStrip(ctx, master)];
    applyMix();
  }

  function publish() {
    setLive([running.current[0], running.current[1]]);
    setArming([wants.current[0], wants.current[1]]);
  }

  function maybeClose() {
    if (running.current.some(Boolean) || wants.current.some(Boolean)) return;
    if (audio.current) {
      void audio.current.close();
      audio.current = null;
    }
  }

  function loadTrack() {
    if (decoded.current) return Promise.resolve(decoded.current);
    if (!loadingPromise.current) {
      loadingPromise.current = (async () => {
        const res = await fetch(track);
        if (!res.ok) throw new Error("Track failed to load");
        const bytes = await res.arrayBuffer();
        const copy = bytes.slice(0);
        try {
          return await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
            bytes
          );
        } catch {
          const ctx = new AudioContext();
          try {
            return await ctx.decodeAudioData(copy);
          } finally {
            void ctx.close();
          }
        }
      })().then(
        (buffer) => {
          decoded.current = buffer;
          if (!peaks.current) peaks.current = measure(buffer);
          return buffer;
        },
        (error) => {
          loadingPromise.current = null;
          throw error;
        }
      );
    }
    return loadingPromise.current;
  }

  async function ready() {
    if (!audio.current || audio.current.state === "closed")
      audio.current = new AudioContext();
    const ctx = audio.current;
    await ctx.resume();
    if (!audio.current || audio.current.state === "closed") return null;
    await loadTrack();
    if (!audio.current || audio.current.state === "suspended") return null;
    ensureMixer(audio.current);
    return audio.current;
  }

  function stopDeck(i: number) {
    const wasWanted = wants.current[i];
    wants.current[i] = false;
    if (running.current[i]) {
      held.current[i] = place(i);
      const src = sources.current[i];
      if (src) {
        try {
          src.stop();
        } catch {
          /* already stopped */
        }
      }
      sources.current[i] = null;
      anchor.current[i] = null;
      running.current[i] = false;
      const duration = decoded.current?.duration || 1;
      paint([0, 1].map((n) => wrap(place(n)) / duration));
    }
    if (wasWanted || !running.current[i]) publish();
    maybeClose();
  }

  async function startDeck(i: number) {
    if (running.current[i] || wants.current[i]) return;
    wants.current[i] = true;
    setFault("");
    publish();
    try {
      const ctx = await ready();
      if (!wants.current[i] || !ctx || audio.current !== ctx) return;
      spin(i, held.current[i]);
      running.current[i] = true;
    } catch (e) {
      if (wants.current[i])
        setFault(e instanceof Error ? e.message : "Could not decode the track");
      maybeClose();
    } finally {
      wants.current[i] = false;
      publish();
    }
  }
  useEffect(() => {
    const timer = setInterval(() => {
      const ctx = audio.current;
      if (!ctx || !decoded.current) return;
      if (!running.current[0] && !running.current[1]) return;
      for (let i = 0; i < 2; i++) {
        const mark = anchor.current[i];
        const src = sources.current[i];
        if (!mark || !src) continue;
        const rate = rateFor(i);
        if (rate !== mark.rate) {
          anchor.current[i] = {
            time: ctx.currentTime,
            offset: place(i),
            rate,
          };
          src.playbackRate.value = rate;
        }
      }
      const at = [0, 1].map((i) => wrap(place(i)));
      F(at.map((t) => (t % 0.5) / 0.5));
      paint(at.map((t) => t / (decoded.current?.duration || 1)));
    }, 25);
    paint([0, 0]);
    let stop = false;
    void loadTrack()
      .then(() => {
        if (stop) return;
        paint([0, 0]);
        requestAnimationFrame(() => {
          if (!stop) paint([0, 0]);
        });
      })
      .catch((e) => {
        if (!stop)
          setFault(
            e instanceof Error ? e.message : "Could not decode the track"
          );
      });
    const onResize = () => paint(heads.current);
    window.addEventListener("resize", onResize);
    return () => {
      stop = true;
      clearInterval(timer);
      window.removeEventListener("resize", onResize);
      if (audio.current) void audio.current.close();
    };
  }, []);

  function nudge(i: number, delta: number) {
    if (running.current[i] && audio.current)
      spin(i, place(i) - delta * rateFor(i));
  }

  function reloadDeck(i: number) {
    held.current[i] = 0;
    if (running.current[i] && audio.current && decoded.current) spin(i, 0);
    const duration = decoded.current?.duration || 1;
    const at = [0, 1].map((n) => wrap(place(n)));
    F(at.map((t) => (t % 0.5) / 0.5));
    if (peaks.current) paint(at.map((t) => t / duration));
  }
  return (
    <main>
      <nav>
        <h2>
          <a href="#">
            WAX <span>/</span> SYNC
          </a>
        </h2>
        <a href="#lab">Practice lab ↗</a>
      </nav>
      <header>
        <div>
          <p className="kicker">SIDE A / THE FUNDAMENTALS</p>
          <h1>
            One record.
            <br />
            One <em>rhythm.</em>
          </h1>
          <p>
            Learn to match records by ear. No sync button. No shortcuts. Just
            listening, timing and the art of the pitch fader.
          </p>
          <a className="button" href="#lessons">
            Drop the needle ↓
          </a>
        </div>
        <div className="sleeve" aria-hidden="true">
          <img
            src="/images/chaka-khan-i-feel-for-you.jpg"
            alt="Chaka Khan I Feel for You"
            width="100%"
            height="100%"
          />
          <div className="sleeveText">
            THE ART OF
            <br />
            BEATMATCHING <b>01</b>
          </div>
        </div>
      </header>
      <section id="lessons">
        <p className="kicker">SIDE A / FIVE ESSENTIAL STEPS</p>
        <h2>Learn the technique.</h2>
        <div className="lessons">
          {lessons.map(([title, body], i) => (
            <article key={title}>
              <button
                className="lesson"
                aria-expanded={step === i}
                onClick={() => T(step === i ? -1 : i)}
              >
                <span>0{i + 1}</span>
                <strong>{title}</strong>
                <span>{step === i ? "−" : "+"}</span>
              </button>
              {step === i && (
                <div className="detail">
                  <p>{body}</p>
                  <label>
                    <input
                      type="checkbox"
                      checked={done.includes(i)}
                      onChange={() =>
                        D((old) =>
                          old.includes(i)
                            ? old.filter((x) => x !== i)
                            : [...old, i]
                        )
                      }
                    />{" "}
                    Mark as practiced
                  </label>
                </div>
              )}
            </article>
          ))}
        </div>
        <p className="kicker">{done.length} / 5 STEPS PRACTICED</p>
      </section>
      <section id="lab">
        <p className="kicker">SIDE B / INTERACTIVE TRAINING</p>
        <h2>Train your ears.</h2>
        <p>
          Both decks play the same track. Start or stop each deck on its own.
          Each waveform shows eight seconds around that deck&apos;s playhead.
          Reds are lows, green is the midrange, and blues are highs, brighter
          where the sound is louder. Normal speed reads as 120 BPM. Deck B
          starts at its own tempo. Adjust either deck's pitch fader until the
          beats stop drifting. Nudge a playing deck slower or faster to line the
          beats up. Blend them with EQ, channel level, and the crossfader.
        </p>
        <div className="console">
          <div className="toolbar">
            <button onClick={() => H(!blind)}>
              {blind ? "Reveal BPM" : "Hide BPM"}
            </button>
            <button
              onClick={() => {
                const bpm = [116, 118, 122, 124, 126, 128][
                  Math.floor(Math.random() * 6)
                ];
                P([0, pitchFor(bpm)]);
              }}
            >
              New challenge
            </button>
          </div>
          {fault && <p role="alert">{fault}</p>}
          <div className="decks">
            {["A", "B"].map((d, i) => (
              <div className="deck" key={d}>
                <div className="deckmain">
                  <div className="decktop">DECK {d}</div>
                  <canvas
                    ref={bindWave.current[i]}
                    className="wave"
                    role="img"
                    aria-label={`Deck ${d} waveform`}
                  />

                  <div className="nudge">
                    <button
                      type="button"
                      disabled={!live[i]}
                      aria-label={`Nudge deck ${d} slower`}
                      onClick={() => nudge(i, 0.025)}
                    >
                      − Slower
                    </button>
                    <button
                      type="button"
                      disabled={!live[i]}
                      aria-label={`Nudge deck ${d} faster`}
                      onClick={() => nudge(i, -0.025)}
                    >
                      + Faster
                    </button>
                  </div>
                  <div className="platter">
                    <div className="label">
                      <div className="label-content-pitch">
                        {pitch[i] > 0 ? "+" : ""}
                        {pitch[i].toFixed(2)}%
                        <div className="label-content-value">PITCH CONTROL</div>
                      </div>
                      <div className="label-content-bpm">
                        {blind
                          ? "--.-"
                          : (120 * (1 + pitch[i] / 100)).toFixed(1)}
                        <div className="label-content-value">BPM</div>
                      </div>
                    </div>
                    <div
                      className="vinyl"
                      style={{
                        transform: `rotate(${phase[i] * 360}deg)`,
                      }}
                    ></div>
                  </div>
                  {/* commented out because we don't need to display the BPM here
                    <div className="display">
                    {blind
                      ? "--.-"
                      : (120 * (1 + pitch[i] / 100)).toFixed(1)}{" "}
                    BPM
                  </div> */}
                  <div className="deckplay-container">
                    <button
                      className="deckplay"
                      disabled={arming[i] && !live[i]}
                      aria-label={`${live[i] ? "Stop" : "Start"} deck ${d}`}
                      onClick={() =>
                        live[i] ? stopDeck(i) : void startDeck(i)
                      }
                    >
                      {arming[i] && !live[i]
                        ? "Decoding…"
                        : live[i]
                        ? "■ Stop"
                        : "▶ Start"}
                    </button>
                    <button
                      className="deckplay"
                      aria-label={`Reload deck ${d} back to the start`}
                      onClick={() => reloadDeck(i)}
                    >
                      {`↺ Reload`}
                    </button>
                  </div>
                </div>
                <div className="pitch">
                  <label htmlFor={`pitch-${d}`}>PITCH</label>
                  <span>−8%</span>
                  <input
                    id={`pitch-${d}`}
                    type="range"
                    min="-8"
                    max="8"
                    step=".01"
                    aria-orientation="vertical"
                    aria-label={`Deck ${d} pitch`}
                    value={pitch[i]}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      P((old) => old.map((p, n) => (n === i ? value : p)));
                    }}
                  />
                  <span>+8%</span>
                  <button
                    type="button"
                    aria-label={`Center deck ${d} pitch`}
                    onClick={() =>
                      P((old) => old.map((p, n) => (n === i ? 0 : p)))
                    }
                  >
                    0%
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mixer">
            <div className="faceplate">PMC-250</div>
            {([0, 1] as const).map((slot) => (
              <div className="strip" key={slot}>
                <div className="pgm">{slot === 0 ? "PGM 1" : "PGM 2"}</div>
                <div className="stripbody">
                  <div className="eqs">
                    {[2, 1, 0].map((band) => {
                      const name = ["HI", "MID", "LOW"][band];
                      return (
                        <label className={`eq ${band}`} key={name}>
                          {name}
                          <span className="knob">
                            <span
                              className="knobmark"
                              style={{
                                transform: `rotate(${knobTurn(
                                  eq[slot][band]
                                )}deg)`,
                              }}
                            />
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              aria-label={`Deck ${
                                slot === 0 ? "A" : "B"
                              } ${name} EQ`}
                              value={eq[slot][band]}
                              onChange={(e) => {
                                const value = Number(e.target.value);
                                setEq((old) =>
                                  old.map((row, n) =>
                                    n === slot
                                      ? row.map((v, b) =>
                                          b === band ? value : v
                                        )
                                      : row
                                  )
                                );
                                mix.current.eq[slot][band] = value;
                                applyMix();
                              }}
                            />
                          </span>
                          <span className="eq-value">{eq[slot][band]}%</span>
                        </label>
                      );
                    })}
                  </div>
                  <label className="chlevel">
                    GAIN
                    <span className="knob">
                      <span
                        className="knobmark"
                        style={{
                          transform: `rotate(${knobTurn(level[slot])}deg)`,
                        }}
                      />
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        aria-label={`Deck ${slot === 0 ? "A" : "B"} level`}
                        value={level[slot]}
                        onChange={(e) => {
                          const value = Number(e.target.value);
                          setLevel((old) =>
                            old.map((v, n) => (n === slot ? value : v))
                          );
                          mix.current.level[slot] = value / 100;
                          applyMix();
                        }}
                      />
                    </span>
                    <span>{level[slot]}%</span>
                  </label>
                </div>
              </div>
            ))}
            <div className="cross">
              <label htmlFor="cross">CROSS FADER</label>
              <div className="crossrow">
                <span>A</span>
                <input
                  id="cross"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={cross}
                  aria-label="Crossfader"
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    setCross(value);
                    mix.current.cross = value / 100;
                    applyMix();
                  }}
                />
                <span>B</span>
              </div>
            </div>
          </div>
          <div className="controls">
            {!blind && (
              <p aria-live="polite">
                Tempo difference:{" "}
                {Math.abs(
                  120 * (1 + pitch[1] / 100) - 120 * (1 + pitch[0] / 100)
                ).toFixed(2)}{" "}
                BPM.{" "}
                {Math.abs(
                  120 * (1 + pitch[1] / 100) - 120 * (1 + pitch[0] / 100)
                ) < 0.15
                  ? "Tempos are close. Listen for phase alignment."
                  : "Keep adjusting pitch."}
              </p>
            )}
          </div>
        </div>
        <p className="note">
          The simulator trains timing and tempo recognition; real vinyl adds
          physical cueing, record handling and music with variable tempo.
        </p>
      </section>
      <section>
        <p className="kicker">SIDE C / DAILY PRACTICE</p>
        <h2>20 minutes behind the decks.</h2>
        <div className="routine">
          {[
            ["05", "Count beats and phrases"],
            ["05", "Cue and release on beat one"],
            ["07", "Match tempos without looking"],
            ["03", "Practice a smooth transition"],
          ].map(([m, t]) => (
            <div key={t}>
              <b>
                {m}
                <small> MIN</small>
              </b>
              {t}
            </div>
          ))}
        </div>
        <p>
          Start with steady house or disco records with clear percussion.
          Progress to funk and old-school hip-hop, where live drums or samples
          may require more frequent corrections.
        </p>
      </section>
      <footer>
        WAX / SYNC <span>KEEP THE NEEDLE MOVING.</span>
      </footer>
    </main>
  );
}
