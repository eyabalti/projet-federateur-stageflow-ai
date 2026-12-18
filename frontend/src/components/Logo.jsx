export default function Logo() {
  return (
    <a className="brand" href="#accueil" aria-label="StageFlow AI - accueil">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32">
          <path d="M16 3v7M16 22v7M3 16h7M22 16h7" />
          <path d="m16 8 3.2 4.8L24 16l-4.8 3.2L16 24l-3.2-4.8L8 16l4.8-3.2L16 8Z" />
        </svg>
      </span>
      <span>StageFlow <b>AI</b></span>
    </a>
  )
}
