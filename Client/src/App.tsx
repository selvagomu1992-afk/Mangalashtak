import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import MatchesPage from './pages/MatchesPage';
import ProfileDetailPage from './pages/ProfileDetailPage';
import MyProfilePage from './pages/MyProfilePage';
import ConnectionsPage from './pages/ConnectionsPage';
import MembershipPage from './pages/MembershipPage';
import AdminPage from './pages/AdminPage';
import { SignInPage, SignUpPage } from './pages/AuthPages';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1F1A17]">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/profiles/:id" element={<ProfileDetailPage />} />
            <Route path="/my-profile" element={<MyProfilePage />} />
            <Route path="/connections" element={<ConnectionsPage />} />
            <Route path="/membership" element={<MembershipPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/sign-in/*" element={<SignInPage />} />
            <Route path="/sign-up/*" element={<SignUpPage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
