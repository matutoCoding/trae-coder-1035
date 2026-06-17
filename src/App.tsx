import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Donors from "@/pages/Donors";
import Collection from "@/pages/Collection";
import Testing from "@/pages/Testing";
import Separation from "@/pages/Separation";
import Inventory from "@/pages/Inventory";
import Transfusion from "@/pages/Transfusion";
import Discard from "@/pages/Discard";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="donors" element={<Donors />} />
          <Route path="collection" element={<Collection />} />
          <Route path="testing" element={<Testing />} />
          <Route path="separation" element={<Separation />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="transfusion" element={<Transfusion />} />
          <Route path="discard" element={<Discard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
