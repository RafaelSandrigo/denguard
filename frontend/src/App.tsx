import { useEffect, useState } from 'react'
import { fetchHealthStatus, type HealthStatus } from './api/healthApi'
import type { HttpClient } from './api/httpClient'

type AppProps = { http: HttpClient }

// Página inicial provisória: confirma que a SPA alcança a API e o PostGIS.
function App({ http }: AppProps) {
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchHealthStatus(http)
      .then(setHealth)
      .catch((reason: Error) => setError(reason.message))
  }, [http])

  return (
    <main>
      <h1>Denguard</h1>
      {error && <p>API indisponível: {error}</p>}
      {!error && !health && <p>Verificando a API…</p>}
      {health && <HealthSummary health={health} />}
    </main>
  )
}

function HealthSummary({ health }: { health: HealthStatus }) {
  return (
    <ul>
      <li>API: {health.status}</li>
      <li>Banco: {health.database}</li>
      <li>PostGIS: {health.postgis ?? 'não instalado'}</li>
    </ul>
  )
}

export default App
