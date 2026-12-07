import { Outlet } from 'react-router-dom';
import useUser from '../../hooks/useUser';
import Footer from './Footer';
import Header from './Header';

export default function Layout() {
  const { selectionVersion } = useUser();

  return (
    <div className="app-shell">
      <Header />
      <main className="site-main">
        <Outlet key={selectionVersion} />
      </main>
      <Footer />
    </div>
  );
}
