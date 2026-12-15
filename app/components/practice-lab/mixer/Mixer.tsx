import styles from "./styles/Mixer.module.css";

type MixerProps = {
  eq: number[][];
  level: number[];
  cross: number;
  onEqChange: (slot: number, band: number, value: number) => void;
  onLevelChange: (slot: number, value: number) => void;
  onCrossChange: (value: number) => void;
};

type MixerKnobProps = {
  label: string;
  accessibleLabel: string;
  className: string;
  valueClassName?: string;
  value: number;
  onChange: (value: number) => void;
};

function MixerKnob({
  label,
  accessibleLabel,
  className,
  valueClassName,
  value,
  onChange,
}: MixerKnobProps) {
  return (
    <label className={className}>
      {label}
      <span className={styles.knob}>
        <span
          className={styles.knobMark}
          style={{ transform: `rotate(${-135 + (value / 100) * 270}deg)` }}
        />
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          aria-label={accessibleLabel}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </span>
      <span className={valueClassName}>{value}%</span>
    </label>
  );
}

export default function Mixer({
  eq,
  level,
  cross,
  onEqChange,
  onLevelChange,
  onCrossChange,
}: MixerProps) {
  return (
    <div className={styles.mixer}>
      <div className={styles.channels}>
        {["A", "B"].map((deck, slot) => (
          <div className={styles.strip} key={deck}>
            <div className={styles.eqs}>
              {[2, 1, 0].map((band) => {
                const name = ["HI", "MID", "LOW"][band];
                return (
                  <MixerKnob
                    key={name}
                    className={styles.eq}
                    label={name}
                    accessibleLabel={`Deck ${deck} ${name} EQ`}
                    valueClassName={styles.eqValue}
                    value={eq[slot][band]}
                    onChange={(value) => onEqChange(slot, band, value)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.levels}>
        <MixerKnob
          className={styles.channelLevel}
          label="GAIN"
          accessibleLabel="Deck A level"
          value={level[0]}
          onChange={(value) => onLevelChange(0, value)}
        />
        <div className={styles.cross}>
          <label htmlFor="cross">CROSS FADER</label>
          <div className={styles.crossRow}>
            <span className={styles.crossLabel} data-deck="A">
              DECK A
            </span>
            <input
              id="cross"
              type="range"
              min="0"
              max="100"
              step="1"
              value={cross}
              aria-label="Crossfader"
              onChange={(e) => onCrossChange(Number(e.target.value))}
            />
            <span className={styles.crossLabel} data-deck="B">
              DECK B
            </span>
          </div>
        </div>
        <MixerKnob
          className={styles.channelLevel}
          label="GAIN"
          accessibleLabel="Deck B level"
          value={level[1]}
          onChange={(value) => onLevelChange(1, value)}
        />
      </div>
    </div>
  );
}
