import Link from 'next/link';

import Footer from './components/footer';
import Header from './components/header';
import styles from './home.module.css';

const recursos = [
  {
    href: '/tarefas',
    imagem: '/feature-organize.png',
    descricao: 'Ilustração de organização',
    classe: styles.sage,
    titulo: <>Organização</>,
  },
  {
    href: '/tarefas',
    imagem: '/feature-pomodoro.png',
    descricao: 'Ilustração do método Pomodoro',
    classe: styles.peach,
    titulo: (
      <>
        Método
        <br />
        Pomodoro
      </>
    ),
  },
  {
    href: '/tarefas',
    imagem: '/feature-prioritize.png',
    descricao: 'Ilustração de priorização',
    classe: styles.lilac,
    titulo: (
      <>
        Priorização
        <br />
        de tarefas
      </>
    ),
  },
  {
    href: '/dashboard',
    imagem: '/feature-reports.png',
    descricao: 'Ilustração de relatório',
    classe: styles.blue,
    titulo: (
      <>
        Relatório de
        <br />
        tarefas
      </>
    ),
  },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <Header />

      <main className={styles.main}>
        <section
          className={styles.hero}
          aria-label="SeuChecklist"
        >
          <img
            className={styles.heroImage}
            src="/hero.png"
            alt="Pessoa organizando suas atividades"
          />
        </section>

        <section
          className={styles.featureGrid}
          aria-label="Recursos do SeuChecklist"
        >
          {recursos.map((recurso) => (
            <Link
              key={recurso.imagem}
              className={`${styles.featureCard} ${recurso.classe}`}
              href={recurso.href}
            >
              <img
                src={recurso.imagem}
                alt={recurso.descricao}
              />

              <strong>{recurso.titulo}</strong>
            </Link>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}