import {Routes,Route,Navigate} from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home'; import Explore from './pages/Explore';
import Destinations from './pages/Destinations';
import MapPage from './pages/MapPage';
import Trips from './pages/Trips';
import Services from './pages/Services';
import Book from './pages/Book';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import ProviderDashboard from './pages/ProviderDashboard'; 
import Admin from './pages/Admin';
import Notifications from './pages/Notifications';
import DestinationDetail from './pages/DestinationDetail';
import HotelDetail from './pages/HotelDetail';

export default function App(){return <Routes>
<Route path="/" element={<Layout><Home/></Layout>}/><Route path="/explore" element={<Layout><Explore/></Layout>}/><Route
  path="/destinations"
  element={
    <Layout>
      <Destinations />
    </Layout>
  }
/><Route
  path="/destinations/:slug"
  element={
    <Layout>
      <DestinationDetail />
    </Layout>
  }
/><Route path="/map" element={<Layout><MapPage/></Layout>}/><Route path="/trips" element={<Layout><Trips/></Layout>}/><Route path="/services" element={<Layout><Services/></Layout>}/><Route
  path="/hotels/:id"
  element={
    <Layout>
      <HotelDetail />
    </Layout>
  }
/><Route path="/book/:id" element={<Layout><Book/></Layout>}/><Route path="/login" element={<Layout><Auth/></Layout>}/><Route path="/notifications" element={<Layout><Notifications/></Layout>}/>
<Route path="/dashboard" element={<Dashboard/>}/><Route path="/provider" element={<ProviderDashboard/>}/><Route path="/admin" element={<Admin/>}/><Route path="*" element={<Navigate to="/" replace/>}/>
</Routes>}
