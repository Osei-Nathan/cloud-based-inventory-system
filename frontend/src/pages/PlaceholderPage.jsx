import AppShell from '../components/AppShell'

export default function PlaceholderPage({ title, description }) {
  return (
    <AppShell>
      <div className="management-header">
        <div>
          <p className="eyebrow">Coming next</p>
          <h1>{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </div>
    </AppShell>
  )
}
