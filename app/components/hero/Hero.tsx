import styles from "./styles/Hero.module.css";

export default function Hero() {
  return (
    <header className={styles.hero}>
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
        <a className={`button ${styles.action}`} href="#lessons">
          Drop the needle ↓
        </a>
      </div>
      <div className={styles.sleeve} aria-hidden="true">
        <img
          src="/images/chaka-khan-I-feel-for-you.jpg"
          alt="Chaka Khan I Feel for You"
          width="100%"
          height="100%"
        />
        <div className={styles.sleeveText}>
          THE ART OF
          <br />
          BEATMATCHING <b>01</b>
        </div>
      </div>
    </header>
  );
}
