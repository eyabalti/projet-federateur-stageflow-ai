import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Approach() {
  return (
    <main className="approach-page">
      <section className="approach-container">
        <Link className="approach-back" to="/">
          <ArrowLeft size={18} /> Retour à l’accueil
        </Link>

        <div className="approach-content">
          <span className="section-eyebrow">NOTRE CONVICTION</span>
          <h1>Un talent ne se résume pas à un CV.</h1>
          <p className="approach-intro">
            StageFlow AI centralise les offres de stage, les candidatures et les profils sur une seule
            plateforme. Grâce à un micro-service d’intelligence artificielle, l’application compare
            les informations du CV d’un étudiant aux compétences demandées dans une offre publiée
            par une entreprise. Le résultat obtenu sous forme de score indicatif aide le recruteur
            à repérer plus rapidement les correspondances, les points forts et les compétences
            manquantes. Il reste uniquement une aide à la première lecture : la décision finale
            appartient toujours à l’entreprise.
          </p>

          <div className="approach-grid">
            <article>
              <strong>Personnalisé</strong>
              <span>Compétences techniques</span>
              <small>Points définis par l’entreprise</small>
            </article>
            <article>
              <strong>Personnalisé</strong>
              <span>Expériences pertinentes</span>
              <small>Points définis par l’entreprise</small>
            </article>
            <article>
              <strong>Personnalisé</strong>
              <span>Projets réalisés</span>
              <small>Points définis par l’entreprise</small>
            </article>
            <article>
              <strong>Personnalisé</strong>
              <span>Formation</span>
              <small>Points définis par l’entreprise</small>
            </article>
          </div>

          <p className="approach-explanation">
            Chaque entreprise définit sa propre grille pour une offre donnée. Les compétences,
            expériences, projets et critères de formation peuvent recevoir des points différents
            selon ses besoins réels. Le score obtenu reste une aide à la lecture.
          </p>

          <div className="approach-rules">
            <span><Check size={16} /> Le score indique une correspondance indicative.</span>
            <span><Check size={16} /> La grille appartient à l’entreprise.</span>
            <span><Check size={16} /> La décision finale reste humaine.</span>
          </div>

          <Link className="approach-action" to="/login/entreprise">
            Découvrir mon espace entreprise <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  )
}
