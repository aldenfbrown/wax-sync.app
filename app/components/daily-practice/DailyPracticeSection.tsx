import styles from "./styles/DailyPracticeSection.module.css";

const routine = [
  ["05", "Count beats and phrases"],
  ["05", "Cue and release on beat one"],
  ["07", "Match tempos without looking"],
  ["03", "Practice a smooth transition"],
];

export default function DailyPracticeSection() {
  return (
    <section>
      <p className="kicker">SIDE C / DAILY PRACTICE</p>
      <h2>20 minutes behind the decks.</h2>
      <div className={styles.routine}>
        {routine.map(([minutes, task]) => (
          <div key={task}>
            <b>
              {minutes}
              <small> MIN</small>
            </b>
            {task}
          </div>
        ))}
      </div>
      <p>
        Start with steady house or disco records with clear percussion.
        Progress to funk and old-school hip-hop, where live drums or samples
        may require more frequent corrections.
      </p>
    </section>
  );
}
