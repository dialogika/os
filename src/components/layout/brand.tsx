export function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="brand" aria-label="Dialogika OS"><span className="brand-mark" aria-hidden="true"><i /><i /></span>
    {!compact && <span>Dialogika <b>OS</b></span>}</span>;
}
