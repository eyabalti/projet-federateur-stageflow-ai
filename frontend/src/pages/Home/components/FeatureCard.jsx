import { ArrowRight, Check, BriefcaseBusiness, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

const icons = { student: Users, company: BriefcaseBusiness, admin: ShieldCheck }

export default function FeatureCard({
  type,
  index,
  tag,
  title,
  subtitle,
  description,
  features,
  action,
  secondary,
  actionTo,
}) {
  const Icon = icons[type]
  const image =
    type === 'student'
      ? '/images/student.jpg'
      : type === 'company'
        ? '/images/company.jpg'
        : '/images/admin.jpg'

  return (
    <article className={`feature-card ${type === 'admin' ? 'admin-card' : ''}`}>
      <div className="feature-image">
        <img src={image} alt="" />
        <span className="feature-tag"><Icon size={16} /> {tag}</span>
        <div className="feature-overlay" />
        {type === 'admin' && <div className="shield-large"><ShieldCheck size={44} /></div>}
        <span className="feature-index">{index}</span>
        <p>{title}</p>
      </div>
      <div className="feature-body">
        <span className="feature-icon"><Icon size={22} /></span>
        <h3>{subtitle}</h3>
        <p className="feature-kicker">{description}</p>
        <ul>
          {features.map((feature) => (
            <li key={feature}><Check size={16} /> {feature}</li>
          ))}
        </ul>
        {action ? (
          <>
            <Link className="card-primary" to={actionTo}>
              {action} <ArrowRight size={18} />
            </Link>
            {secondary && (
              <Link
                className="card-secondary"
                to={
                  type === 'student'
                    ? '/inscription/etudiant'
                    : type === 'company'
                      ? '/inscription/entreprise'
                      : '#'
                }
              >
                {secondary}
              </Link>
            )}
          </>
        ) : (
          <div className="card-note"><ShieldCheck size={15} /> Aucune inscription publique</div>
        )}
      </div>
    </article>
  )
}
