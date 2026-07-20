import Chat from "@/components/Chat";
import { pigLatin } from "@/lib/assignments";
import styles from "./page.module.css";

export default function Home() {
  const assignment = pigLatin;

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.dot} />
          Assignment Tutor
        </div>

        <div className={styles.specCard}>
          <div className={styles.specLabel}>{assignment.id}.py</div>
          <h1 className={styles.specTitle}>{assignment.title}</h1>
          <pre className={styles.specBody}>{assignment.spec}</pre>
        </div>

        <div className={styles.rules}>
          <div className={styles.rulesTitle}>How this works</div>
          <ul>
            <li>Paste your code, even if it's broken.</li>
            <li>I'll run it against the example cases and tell you what passes.</li>
            <li>I'll ask questions and give hints — never the fix.</li>
            <li>Stuck after a few hints? I'll point you to office hours.</li>
          </ul>
        </div>
      </aside>

      <section className={styles.chatPane}>
        <Chat assignmentId={assignment.id} />
      </section>
    </main>
  );
}
