import { Link } from 'react-router-dom';

export default function AdminNotFoundPage() {
  return (
    <section className="admin-page">
      <p className="eyebrow">Store management</p>
      <h1>ADMIN PAGE NOT FOUND</h1>
      <p>The requested management page does not exist.</p>
      <Link className="text-link" to="/admin">Return to administration overview</Link>
    </section>
  );
}
