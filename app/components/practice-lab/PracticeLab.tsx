"use client";

import { useState } from "react";
import Deck from "./deck/Deck";
import Mixer from "./mixer/Mixer";
import { bpmFromPitch, usePracticeLab } from "./usePracticeLab";
import styles from "./styles/PracticeLab.module.css";

const decks = ["A", "B"] as const;

export default function PracticeLab() {
  const [blind, setBlind] = useState(false);
  const {
    pitch,
    live,
    arming,
    phase,
    fault,
    eq,
    level,
    cross,
    waveRefs,
    nudge,
    togglePlayback,
    reloadDeck,
    changePitch,
    newChallenge,
    changeEq,
    changeLevel,
    changeCross,
  } = usePracticeLab();
  const tempoDifference = Math.abs(
    bpmFromPitch(pitch[1]) - bpmFromPitch(pitch[0])
  );

  return (
    <section id="lab">
      <p className="kicker">SIDE B / INTERACTIVE TRAINING</p>
      <h2>Train your ears.</h2>
      <p>
        Both decks play the same track. Start or stop each deck on its own.
        Each waveform shows eight seconds around that deck&apos;s playhead.
        Reds are lows, green is the midrange, and blues are highs, brighter
        where the sound is louder. Normal speed reads as 120 BPM. Deck B
        starts at its own tempo. Adjust either deck&apos;s pitch fader until the
        beats stop drifting. Nudge a playing deck slower or faster to line the
        beats up. Blend them with EQ, channel level, and the crossfader.
      </p>
      <div className={styles.console}>
        <div className={styles.toolbar}>
          <button onClick={() => setBlind(!blind)}>
            {blind ? "Reveal BPM" : "Hide BPM"}
          </button>
          <button onClick={newChallenge}>New challenge</button>
        </div>
        {fault && <p role="alert">{fault}</p>}
        <div className={styles.decks}>
          {decks.map((name, i) => (
            <Deck
              key={name}
              name={name}
              pitch={pitch[i]}
              blind={blind}
              phase={phase[i]}
              live={live[i]}
              arming={arming[i]}
              waveRef={waveRefs[i]}
              onNudge={(delta) => nudge(i, delta)}
              onTogglePlayback={() => togglePlayback(i)}
              onReload={() => reloadDeck(i)}
              onPitchChange={(value) => changePitch(i, value)}
            />
          ))}
        </div>
        <Mixer
          eq={eq}
          level={level}
          cross={cross}
          onEqChange={changeEq}
          onLevelChange={changeLevel}
          onCrossChange={changeCross}
        />
        <div className={styles.controls}>
          {!blind && (
            <p aria-live="polite">
              Tempo difference: {tempoDifference.toFixed(2)} BPM.{" "}
              {tempoDifference < 0.15
                ? "Tempos are close. Listen for phase alignment."
                : "Keep adjusting pitch."}
            </p>
          )}
        </div>
      </div>
      <p className={styles.note}>
        The simulator trains timing and tempo recognition; real vinyl adds
        physical cueing, record handling and music with variable tempo.
      </p>
    </section>
  );
}
