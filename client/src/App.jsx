import { Link, NavLink, Route, Routes, useParams } from 'react-router-dom';
import BugList from './pages/BugList.jsx';
import ReportBug from './pages/ReportBug.jsx';
import BugDetail from './pages/BugDetail.jsx';

// The key gives each bug a fresh page, so nothing carries over between bugs
function BugDetailRoute() {
  const { id } = useParams();
  return <BugDetail key={id} id={id} />;
}

export default function App() {
  return (
    <>
      <header className="header">
        <Link to="/" className="brand">FixTrail</Link>
        <nav>
          <NavLink to="/" end>Bugs</NavLink>
          <NavLink to="/report">Report bug</NavLink>
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route path="/" element={<BugList />} />
          <Route path="/report" element={<ReportBug />} />
          <Route path="/bugs/:id" element={<BugDetailRoute />} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Back to bugs</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
