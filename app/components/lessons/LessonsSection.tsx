"use client";

import { useState } from "react";
import styles from "./styles/LessonsSection.module.css";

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

export default function LessonsSection() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<number[]>([]);

  return (
    <section id="lessons">
      <p className="kicker">SIDE A / FIVE ESSENTIAL STEPS</p>
      <h2>Learn the technique.</h2>
      <div className={styles.lessons}>
        {lessons.map(([title, body], i) => (
          <article key={title}>
            <button
              className={styles.lesson}
              aria-expanded={step === i}
              onClick={() => setStep(step === i ? -1 : i)}
            >
              <span>0{i + 1}</span>
              <strong>{title}</strong>
              <span>{step === i ? "−" : "+"}</span>
            </button>
            {step === i && (
              <div className={styles.detail}>
                <p>{body}</p>
                <label>
                  <input
                    type="checkbox"
                    checked={done.includes(i)}
                    onChange={() =>
                      setDone((old) =>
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
  );
}
