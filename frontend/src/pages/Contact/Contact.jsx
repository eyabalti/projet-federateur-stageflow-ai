import { useState } from 'react'

export default function Contact() {
  const [saved, setSaved] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    setSaved(true)
  }

  return (
    <main className="contact-page">
      <section className="contact-card">
        <span className="section-eyebrow">PARLONS DE VOTRE AVENIR</span>
        <h1>Une question ? On vous écoute.</h1>
        <form onSubmit={submit}>
          <label htmlFor="contactName">Votre nom</label>
          <input id="contactName" name="name" required />

          <label htmlFor="contactEmail">Adresse e-mail</label>
          <input id="contactEmail" name="email" type="email" required />

          <label htmlFor="contactMessage">Votre message</label>
          <textarea id="contactMessage" name="message" rows={5} required />

          <p className="contact-status">
            {saved
              ? 'Votre message a été enregistré localement pour cette démonstration.'
              : 'Formulaire démo : aucun message n’est envoyé.'}
          </p>
          <button className="contact-submit" type="submit">
            Enregistrer mon message localement
          </button>
        </form>
      </section>
    </main>
  )
}
