import styles from "./styles/SiteNav.module.css";

export default function SiteNav() {
  return (
    <nav className={styles.nav}>
      <h2>
        <a href="#">
          WAX <span>/</span> SYNC
        </a>
      </h2>
      <a href="#lab">Practice lab ↗</a>
    </nav>
  );
}
