import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, Plus, Save, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PATHS } from '../../routes/paths'

const initialCategories = [
  { id: 'skills', name: 'Compétences techniques', points: 60, items: ['Java', 'SQL', 'Spring Boot', 'Git'] },
  { id: 'experience', name: 'Expériences', points: 25, items: ['Stage en entreprise', 'Expérience de développement', 'Technologies demandées', 'Durée et pertinence'] },
  { id: 'projects', name: 'Projets', points: 10, items: ['Projet informatique', 'Utilisation de Java', 'Utilisation de SQL', 'Utilisation de Spring Boot'] },
  { id: 'education', name: 'Formation', points: 5, items: ['Formation informatique', 'Niveau d’études adapté'] },
]

export default function CompanyRubric() {
  const [companyName, setCompanyName] = useState('ABC Technologie')
  const [offerTitle, setOfferTitle] = useState('Stagiaire en développement Java')
  const [categories, setCategories] = useState(initialCategories)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('stageflow-company-rubric')
    if (stored) {
      const rubric = JSON.parse(stored)
      setCompanyName(rubric.companyName)
      setOfferTitle(rubric.offerTitle)
      setCategories(rubric.categories)
    }
  }, [])

  const total = useMemo(
    () => categories.reduce((sum, category) => sum + Number(category.points || 0), 0),
    [categories],
  )

  const updateCategoryPoints = (categoryId, points) => {
    setCategories((current) =>
      current.map((category) =>
        category.id === categoryId ? { ...category, points: Number(points) } : category,
      ),
    )
  }

  const updateItem = (categoryId, itemIndex, value) => {
    setCategories((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category
        const items = [...category.items]
        items[itemIndex] = value
        return { ...category, items }
      }),
    )
  }

  const addItem = (categoryId) => {
    setCategories((current) =>
      current.map((category) =>
        category.id === categoryId
          ? { ...category, items: [...category.items, 'Nouveau critère'] }
          : category,
      ),
    )
  }

  const removeItem = (categoryId, itemIndex) => {
    setCategories((current) =>
      current.map((category) => {
        if (category.id !== categoryId) return category
        return { ...category, items: category.items.filter((_, index) => index !== itemIndex) }
      }),
    )
  }

  const saveRubric = () => {
    localStorage.setItem(
      'stageflow-company-rubric',
      JSON.stringify({ companyName, offerTitle, categories }),
    )
    setSaved(true)
  }

  return (
    <main className="rubric-page">
      <div className="rubric-header">
        <Link to={PATHS.COMPANY_DASHBOARD}><ArrowLeft size={18} /> Retour au tableau de bord</Link>
        <span>Espace entreprise</span>
      </div>

      <section className="rubric-card">
        <div className="rubric-title-row">
          <div>
            <span className="section-eyebrow">GRILLE PERSONNALISÉE</span>
            <h1>Créer la grille d’évaluation</h1>
          </div>
          <div className={total === 100 ? 'rubric-total valid' : 'rubric-total'}>
            Total : <strong>{total}/100</strong>
          </div>
        </div>

        <div className="rubric-identification">
          <div>
            <label htmlFor="rubricCompany">Entreprise</label>
            <input
              id="rubricCompany"
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="rubricOffer">Offre concernée</label>
            <input
              id="rubricOffer"
              value={offerTitle}
              onChange={(event) => setOfferTitle(event.target.value)}
            />
          </div>
        </div>

        <div className="rubric-categories">
          {categories.map((category) => (
            <article className="rubric-category" key={category.id}>
              <div className="rubric-category-header">
                <h2>{category.name}</h2>
                <label>
                  Points
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={category.points}
                    onChange={(event) => updateCategoryPoints(category.id, event.target.value)}
                  />
                </label>
              </div>

              <div className="rubric-items">
                {category.items.map((item, itemIndex) => (
                  <div className="rubric-item" key={`${category.id}-${itemIndex}`}>
                    <input
                      value={item}
                      onChange={(event) => updateItem(category.id, itemIndex, event.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={`Supprimer ${item}`}
                      onClick={() => removeItem(category.id, itemIndex)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button className="rubric-add" type="button" onClick={() => addItem(category.id)}>
                <Plus size={16} /> Ajouter un critère
              </button>
            </article>
          ))}
        </div>

        <div className="rubric-footer">
          <p>
            {total === 100
              ? 'La répartition atteint exactement 100 points.'
              : `La répartition doit atteindre 100 points. Il reste ${100 - total} points à répartir.`}
          </p>
          <button
            className="rubric-save"
            type="button"
            onClick={saveRubric}
            disabled={total !== 100}
          >
            {saved ? <Check size={18} /> : <Save size={18} />}
            {saved ? 'Grille enregistrée' : 'Enregistrer la grille'}
          </button>
        </div>
      </section>
    </main>
  )
}
