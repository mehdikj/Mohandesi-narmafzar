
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

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* صفحات عمومی */}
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

        {/* علاقه‌مندی‌ها: نمایش پیام ورود برای کاربران خارج‌شده */}
        <Route
          path="/favorites"
          element={
            <MainLayout>
              <Favorites />
            </MainLayout>
          }
        />

        {/* پروفایل: فقط کاربران واردشده */}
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

        {/* صفحات احراز هویت */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
