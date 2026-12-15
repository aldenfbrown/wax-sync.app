import type { RefCallback } from "react";
import { bpmFromPitch } from "../usePracticeLab";
import styles from "./styles/Deck.module.css";

type DeckProps = {
  name: "A" | "B";
  pitch: number;
  blind: boolean;
  phase: number;
  live: boolean;
  arming: boolean;
  waveRef: RefCallback<HTMLCanvasElement>;
  onNudge: (delta: number) => void;
  onTogglePlayback: () => void;
  onReload: () => void;
  onPitchChange: (value: number) => void;
};

export default function Deck({
  name,
  pitch,
  blind,
  phase,
  live,
  arming,
  waveRef,
  onNudge,
  onTogglePlayback,
  onReload,
  onPitchChange,
}: DeckProps) {
  return (
    <div className={styles.deck}>
      <div className={styles.deckMain}>
        <div className={styles.deckTop}>DECK {name}</div>
        <canvas
          ref={waveRef}
          className={styles.wave}
          role="img"
          aria-label={`Deck ${name} waveform`}
        />
        <div className={styles.playControls}>
          <button
            type="button"
            className={`${styles.playButton} ${styles.nudge}`}
            disabled={!live}
            aria-label={`Nudge deck ${name} slower`}
            onClick={() => onNudge(0.025)}
          >
            −
          </button>
          <button
            type="button"
            className={`${styles.playButton} ${styles.nudge}`}
            disabled={!live}
            aria-label={`Nudge deck ${name} faster`}
            onClick={() => onNudge(-0.025)}
          >
            +
          </button>
        </div>
        <div className={styles.platter}>
          <div className={styles.label}>
            <div className={styles.labelPitch}>
              {pitch > 0 ? "+" : ""}
              {pitch.toFixed(2)}%
              <div className={styles.labelValue}>PITCH CONTROL</div>
            </div>
            <div className={styles.labelBpm}>
              {blind ? "--.-" : bpmFromPitch(pitch).toFixed(1)}
              <div className={styles.labelValue}>BPM</div>
            </div>
          </div>
          <div
            className={styles.vinyl}
            style={{ transform: `rotate(${phase * 360}deg)` }}
          ></div>
        </div>
        <div className={styles.playControls}>
          <button
            className={styles.playButton}
            disabled={arming && !live}
            aria-label={`${live ? "Stop" : "Start"} deck ${name}`}
            onClick={onTogglePlayback}
          >
            {arming && !live ? (
              <>
                <span className={styles.transportText}>Decoding</span>
                <span aria-hidden="true">…</span>
              </>
            ) : (
              <>
                <span aria-hidden="true">{live ? "■" : "▶"}</span>
                <span className={styles.transportText}>
                  {live ? " STOP" : " PLAY"}
                </span>
              </>
            )}
          </button>
          <button
            className={styles.playButton}
            aria-label={`Reload deck ${name} back to the start`}
            onClick={onReload}
          >
            <span aria-hidden="true">↺</span>
            <span className={styles.transportText}>{" RELOAD"}</span>
          </button>
        </div>
      </div>
      <div className={styles.pitch}>
        <label htmlFor={`pitch-${name}`}>PITCH</label>
        <span>−8%</span>
        <input
          id={`pitch-${name}`}
          type="range"
          min="-8"
          max="8"
          step=".01"
          aria-orientation="vertical"
          aria-label={`Deck ${name} pitch`}
          value={pitch}
          onChange={(e) => onPitchChange(Number(e.target.value))}
        />
        <span>+8%</span>
        <button
          type="button"
          aria-label={`Center deck ${name} pitch`}
          onClick={() => onPitchChange(0)}
        >
          0%
        </button>
      </div>
    </div>
  );
}
