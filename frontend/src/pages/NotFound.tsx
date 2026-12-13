import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin py-gutter-xl flex flex-col items-center gap-4 text-center">
      <h1 className="font-display text-display-md text-light-on-surface">Page not found</h1>
      <p className="font-body text-body-lg text-light-on-surface-variant">The page you are looking for does not exist.</p>
      <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 rounded-full no-underline bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-150">
        <span className="font-label text-label-lg">Back to Home</span>
      </Link>
    </main>
  )
}
