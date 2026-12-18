import { ArrowRight, BriefcaseBusiness, Check, Sparkles, ShieldCheck } from 'lucide-react'
import FeatureCard from './components/FeatureCard'

const features = [
  {
    type: 'student',
    index: '01',
    tag: 'Votre portail dédié',
    title: 'RÉVÉLEZ VOTRE POTENTIEL',
    subtitle: 'Espace étudiant',
    description: 'Votre avenir commence ici.',
    features: ['Offres selon votre parcours', 'Candidatures et suivi simplifiés'],
    action: 'Connexion étudiant',
    secondary: 'Créer un compte étudiant',
    actionTo: '/login/etudiant',
  },
  {
    type: 'company',
    index: '02',
    tag: 'Votre portail dédié',
    title: 'FAITES GRANDIR VOTRE ÉQUIPE',
    subtitle: 'Espace entreprise',
    description: 'Les talents de demain.',
    features: ['Vos offres, vos candidatures', 'Comparaison des profils explicable'],
    action: 'Connexion entreprise',
    secondary: 'Créer un compte entreprise',
    actionTo: '/login/entreprise',
  },
  {
    type: 'admin',
    index: '03',
    tag: 'Équipe StageFlow',
    title: 'UNE VISION D’ENSEMBLE',
    subtitle: 'Espace administrateur',
    description: 'Une plateforme qui avance.',
    features: ['Gestion des comptes et entreprises', 'Supervision globale des activités'],
    action: 'Connexion administrateur',
    actionTo: '/login/administrateur',
  },
]

export default function Home() {
  return (
    <div className="home-page">
      <section className="hero" id="accueil">
        <div className="demo-banner">

          <a href="#espaces">Explorer les trois espaces <ArrowRight size={17} /></a>
        </div>

        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><span /> L’AVENIR SE CONSTRUIT À DEUX</div>
            <h1>
              <span>Le bon stage.</span>
              <span>Le bon talent.</span>
              <span className="gradient-text">La belle rencontre.</span>
            </h1>
            <p className="hero-description">
              Votre potentiel mérite la bonne opportunité. Étudiants et entreprises,
              faites le premier pas avec une plateforme qui place l’humain au cœur du recrutement.
            </p>
            <div className="hero-actions">
              <a className="primary-button" href="#espaces">Je cherche un stage <ArrowRight size={19} /></a>
              <a className="secondary-button" href="#espaces"><BriefcaseBusiness size={19} /> Je recrute des talents</a>
            </div>
            <div className="hero-proof">
              <span><Check size={16} /> Simple et intuitif</span>
              <span><ShieldCheck size={16} /> Une IA explicable</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-frame">
              <img src="/images/meeting.jpg" alt="Deux professionnels travaillant ensemble" />
              <div className="image-shade" />
              <div className="floating-card top-card">
                <Sparkles size={22} />
                <div><strong>Votre potentiel, révélé.</strong><span>Des compétences avant tout.</span></div>
              </div>
              <div className="image-caption">
                <span>DE L’AMBITION À L’ACTION</span>
                <strong>Les grands parcours commencent<br />par une première rencontre.</strong>
              </div>
              <div className="floating-card bottom-card">
                <span className="check-circle"><Check size={17} /></span>
                <div><strong>L’IA vous accompagne.</strong><span>La décision reste humaine.</span></div>
                <ArrowRight size={17} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats" aria-label="Statistiques StageFlow">
        <div><strong>3</strong><span>Entreprises à découvrir</span></div>
        <div><strong>6</strong><span>Opportunités de stage</span></div>
        <div><strong>6</strong><span>Parcours illustratifs</span></div>
        <div><strong>100%</strong><span>Décision humaine</span></div>
      </section>

      <section className="spaces" id="espaces">
        <span className="section-eyebrow">À CHAQUE PROFIL, SON ESPACE</span>
        <h2>Trois espaces. Une même envie d’avancer.</h2>
        <p className="section-description">Des outils dédiés, des parcours distincts, une expérience à votre image.</p>
        <div className="feature-grid">
          {features.map((feature) => <FeatureCard key={feature.type} {...feature} />)}
        </div>
      </section>

      <section className="approach" id="approche">
        <div className="approach-image">
          <img src="/images/office.jpg" alt="Bureau moderne pour les échanges professionnels" />
          <span>Plus de sens. Moins de complexité.</span>
        </div>
        <div className="approach-copy">
          <span className="section-eyebrow">UNE TECHNOLOGIE AU SERVICE DE L’HUMAIN</span>
          <h2>Derrière chaque CV,<br />il y a un potentiel.</h2>
          <p>
            Des compétences, des projets, un parcours unique. Notre approche rend
            les critères de comparaison lisibles pour préparer de meilleures rencontres,
            sans décider à votre place.
          </p>
          <a href="/notre-approche">Comprendre notre approche <ArrowRight size={18} /></a>
        </div>
      </section>
    </div>
  )
}
