export default function StatCard({ icon: Icon, label, value, meta, tone = 'teal' }) {
  return (
    <article className={`dash-stat dash-stat--${tone}`}>
      <span className="dash-stat__icon" aria-hidden="true">
        <Icon size={21} />
      </span>
      <div className="dash-stat__copy">
        <p className="dash-stat__label">{label}</p>
        <p className="dash-stat__value">{value}</p>
        {meta ? <p className="dash-stat__meta">{meta}</p> : null}
      </div>
    </article>
  );
}
