import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import PostRequest from './pages/PostRequest.jsx';
import MyRequests from './pages/MyRequests.jsx';
import VolunteerDashboard from './pages/VolunteerDashboard.jsx';
import Campaigns from './pages/Campaigns.jsx';
import CampaignDetail from './pages/CampaignDetail.jsx';
import Shelters from './pages/Shelters.jsx';
import MissingPersons from './pages/MissingPersons.jsx';
import Organizations from './pages/Organizations.jsx';
import ResourceBoard from './pages/ResourceBoard.jsx';
import ImpactDashboard from './pages/ImpactDashboard.jsx';
import Notifications from './pages/Notifications.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/campaigns/:id" element={<CampaignDetail />} />
        <Route path="/shelters" element={<Shelters />} />
        <Route path="/missing" element={<MissingPersons />} />
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/resources" element={<ResourceBoard />} />
        <Route path="/impact" element={<ImpactDashboard />} />

        <Route path="/post" element={<ProtectedRoute><PostRequest /></ProtectedRoute>} />
        <Route path="/my-requests" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route
          path="/volunteer"
          element={
            <ProtectedRoute roles={['volunteer', 'admin']}>
              <VolunteerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
