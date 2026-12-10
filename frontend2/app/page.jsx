import Link from 'next/link';

import Footer from './components/footer';
import Header from './components/header';
import styles from './home.module.css';

const recursos = [
  {
    href: '/tarefas',
    imagem: '/feature-organize.png',
    descricaoImagem: 'Ilustração de organização',
    classe: styles.sage,
    titulo: 'Organização',
    descricao: 'Adicione suas atividades e acompanhe o que falta fazer.',
  },
  {
    href: '/tarefas',
    imagem: '/feature-pomodoro.png',
    descricaoImagem: 'Ilustração do método Pomodoro',
    classe: styles.peach,
    titulo: 'Método Pomodoro',
    descricao: 'Use o temporizador para organizar seu tempo de estudo ou trabalho.',
  },
  {
    href: '/tarefas',
    imagem: '/feature-prioritize.png',
    descricaoImagem: 'Ilustração de priorização',
    classe: styles.lilac,
    titulo: 'Priorização de tarefas',
    descricao: 'Defina a prioridade das suas atividades.',
  },
  {
    href: '/dashboard',
    imagem: '/feature-reports.png',
    descricaoImagem: 'Ilustração de relatório',
    classe: styles.blue,
    titulo: 'Relatório de tarefas',
    descricao: 'Acompanhe as informações das suas tarefas.',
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
          className={styles.boasVindas}
          aria-labelledby="titulo-boas-vindas"
        >
          <div>
            <h1 id="titulo-boas-vindas">
              Suas tarefas em um só lugar
            </h1>

            <p>
              Adicione atividades, acompanhe os prazos e veja o que
              já concluiu.
            </p>
          </div>

          <Link href="/tarefas" className={styles.botaoTarefas}>
            Ir para tarefas
            <span aria-hidden="true">→</span>
          </Link>
        </section>

        <section
          className={styles.recursos}
          aria-labelledby="titulo-recursos"
        >
          <h2 id="titulo-recursos" className={styles.tituloRecursos}>
            Conheça os recursos
          </h2>

          <div className={styles.featureGrid}>
            {recursos.map((recurso) => (
              <Link
                key={recurso.imagem}
                className={`${styles.featureCard} ${recurso.classe}`}
                href={recurso.href}
              >
                <img
                  src={recurso.imagem}
                  alt={recurso.descricaoImagem}
                />

                <div className={styles.textoCard}>
                  <strong>{recurso.titulo}</strong>
                  <p>{recurso.descricao}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}