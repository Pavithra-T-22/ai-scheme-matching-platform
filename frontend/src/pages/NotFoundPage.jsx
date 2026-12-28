import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle.js';

export default function NotFoundPage() {
  usePageTitle('Page not found | StartupGrowth');

  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <div className="container">
        <span className="not-found__code" aria-hidden="true">
          404
        </span>
        <h1 id="not-found-title">This page does not exist.</h1>
        <p>
          The page may have moved, or the address may be incorrect. Return to
          the StartupGrowth home page to continue.
        </p>
        <Link to="/" className="btn btn--primary">
          <ArrowLeft size={18} aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </section>
  );
}
