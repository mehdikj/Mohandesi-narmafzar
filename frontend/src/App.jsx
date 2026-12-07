
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./components/layout/mainlayout";
import Home from "./pages/home.jsx";
import Login from "./pages/login";
import Register from "./pages/register";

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

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
