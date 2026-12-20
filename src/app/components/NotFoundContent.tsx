import Link from 'next/link';

export default function NotFoundContent() {
  return (
    <section
      aria-labelledby="not-found-title"
      className="site-container flex min-h-[70dvh] flex-col items-center justify-center py-16 text-center sm:py-24"
    >
      <p className="text-xs font-semibold tracking-[0.16em] text-gold-dark uppercase">Error 404</p>
      <h1 id="not-found-title" className="mt-4 text-balance text-4xl leading-tight sm:text-5xl">
        No encontramos esta página.
      </h1>
      <p className="mt-5 max-w-xl leading-relaxed">
        Es posible que la dirección haya cambiado o que la página ya no esté disponible.
      </p>
      <p lang="en" className="mt-2 max-w-xl leading-relaxed">
        The page may have moved or is no longer available.
      </p>
      <nav aria-label="Opciones de navegación" className="mt-8 flex flex-wrap justify-center gap-4">
        <Link href="/es" className="button-primary">
          Ir al inicio
        </Link>
        <Link href="/en" className="text-link">
          English home
        </Link>
      </nav>
      <p className="mt-8 text-sm">
        ¿Necesita ayuda?{' '}
        <Link href="/es/contactenos" className="font-medium text-gold-dark underline underline-offset-4">
          Contacte al estudio
        </Link>
      </p>
    </section>
  );
}
