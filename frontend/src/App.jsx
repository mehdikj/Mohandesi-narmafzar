
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/mainlayout";
import ProtectedRoute from "./components/common/ProtectedRoute";

import Home from "./pages/home.jsx";
import Login from "./pages/login";
import Register from "./pages/register";
import Library from "./pages/library";
import ResourceDetails from "./pages/resourcedetails";
import Categories from "./pages/categories";
import Authors from "./pages/authors";
import Favorites from "./pages/favorites";
import Profile from "./pages/profile";
import ResourceCreate from "./pages/admin/resourcecreate";
import ResourceEdit from "./pages/admin/resourceedit";
import ResourceBulk from "./pages/admin/resourcebulk";
import ResourceManagement from "./pages/admin/resourcemanagement";
import UserManagement from "./pages/admin/usermanagement";
import AccessControl from "./pages/admin/accesscontrol";
import CollectionPage from "./pages/collections";
import PlanList from "./pages/subscriptions/planlist";
import MySubscriptions from "./pages/subscriptions/mysubscriptions";
import SubscriptionPlansAdmin from "./pages/admin/subscriptionplans";
import AdminSubscriptions from "./pages/admin/adminsubscriptions";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <MainLayout>
              <Home />
            </MainLayout>
          }
        />

        <Route
          path="/resources"
          element={
            <MainLayout>
              <Library />
            </MainLayout>
          }
        />

        <Route
          path="/collections"
          element={
            <MainLayout>
              <CollectionPage />
            </MainLayout>
          }
        />

        <Route
          path="/resources/:id"
          element={
            <MainLayout>
              <ResourceDetails />
            </MainLayout>
          }
        />

        <Route
          path="/categories"
          element={
            <MainLayout>
              <Categories />
            </MainLayout>
          }
        />

        <Route
          path="/authors"
          element={
            <MainLayout>
              <Authors />
            </MainLayout>
          }
        />

        <Route
          path="/favorites"
          element={
            <MainLayout>
              <Favorites />
            </MainLayout>
          }
        />

        <Route
          path="/subscription-plans"
          element={
            <MainLayout>
              <PlanList />
            </MainLayout>
          }
        />

        <Route
          path="/my-subscriptions"
          element={
            <ProtectedRoute>
              <MainLayout>
                <MySubscriptions />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/subscription-plans"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <MainLayout>
                <SubscriptionPlansAdmin />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/subscriptions"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <MainLayout>
                <AdminSubscriptions />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <MainLayout>
                <Profile />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <MainLayout>
                <UserManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/access-control"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <MainLayout>
                <AccessControl />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/resources"
          element={
            <ProtectedRoute>
              <MainLayout>
                <ResourceManagement />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/resources/create"
          element={
            <ProtectedRoute allowedRoles={["ADMIN", "LIBRARIAN"]}>
              <MainLayout>
                <ResourceCreate />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/resources/bulk"
          element={
            <ProtectedRoute allowedRoles={["ADMIN", "LIBRARIAN"]}>
              <MainLayout>
                <ResourceBulk />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/resources/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["ADMIN", "LIBRARIAN"]}>
              <MainLayout>
                <ResourceEdit />
              </MainLayout>
            </ProtectedRoute>
          }
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
