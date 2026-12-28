import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function PageHero({
  eyebrow,
  title,
  description,
  breadcrumb = [],
  children,
}) {
  return (
    <section className="page-hero">
      <div className="container page-hero__inner">
        <nav className="page-hero__crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          {breadcrumb.map((item) => (
            <span key={item.label} className="page-hero__crumb">
              <ChevronRight size={14} aria-hidden="true" />
              {item.to ? <Link to={item.to}>{item.label}</Link> : item.label}
            </span>
          ))}
          <span className="page-hero__crumb page-hero__crumb--current">
            <ChevronRight size={14} aria-hidden="true" />
            {title}
          </span>
        </nav>

        {eyebrow ? <span className="page-hero__eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
        {children ? <div className="page-hero__extra">{children}</div> : null}
      </div>
    </section>
  );
}
