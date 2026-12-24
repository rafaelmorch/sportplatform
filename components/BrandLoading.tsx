import styles from "./BrandLoading.module.css";

export default function BrandLoading({ dark = false, routeOverlay = false }: { dark?: boolean; routeOverlay?: boolean }) {
  return (
    <div
      className={`${styles.screen} ${dark ? styles.dark : ""} ${routeOverlay ? styles.routeOverlay : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className={styles.content}>
        <div className={styles.wordmark}>LET’S GO</div>
        <div className={styles.slogan}>CORRA. CONQUISTE. INSPIRE.</div>
        <div className={styles.track} aria-hidden="true"><span /></div>
        <span className={styles.status}>Carregando...</span>
      </div>
    </div>
  );
}
