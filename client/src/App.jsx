import { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "./components/Navbar";
import GuideBot from "./components/GuideBot";
import AuthModal from "./components/AuthModal";
import LandingPage from "./pages/LandingPage";
import SetGoalPage from "./pages/SetGoalPage";
import DietPlanPage from "./pages/DietPlanPage";
import FoodPricesPage from "./pages/FoodPricesPage";
import ShoppingListPage from "./pages/ShoppingListPage";
import AskAIChefPage from "./pages/AskAIChefPage";
import ProgressPage from "./pages/ProgressPage";

export default function App() {
  const [activePage, setActivePage] = useState("landing");
  const [planData, setPlanData] = useState(null);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);

  async function loadSavedPlan() {
    try {
      const { data } = await axios.get("/api/plans/saved");
      if (data.plan) setPlanData((cur) => cur || data.plan);
    } catch {
      // ignore if user has no saved plan yet
    }
  }

  // Restore saved session on refresh
  useEffect(() => {
    const token = localStorage.getItem("macrothali_token");
    if (!token) return;
    axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    axios
      .get("/api/auth/me")
      .then(({ data }) => {
        setUser(data.user);
        loadSavedPlan();
      })
      .catch(() => {
        localStorage.removeItem("macrothali_token");
        delete axios.defaults.headers.common.Authorization;
      });
  }, []);

  function handlePlanGenerated(data) {
    setPlanData(data);
    setActivePage("plan");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser);
    setShowAuth(false);
    loadSavedPlan();
  }

  function handleLogout() {
    localStorage.removeItem("macrothali_token");
    delete axios.defaults.headers.common.Authorization;
    setUser(null);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onOpenAuth={() => setShowAuth(true)}
        onLogout={handleLogout}
      />

      <main className="max-w-6xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-7 flex-1 pb-36 lg:pb-24">
        {activePage === "landing" && <LandingPage onNavigate={setActivePage} />}
        {activePage === "goal" && <SetGoalPage onPlanGenerated={handlePlanGenerated} />}
        {activePage === "plan" && (
          <DietPlanPage
            planData={planData}
            onPlanChange={setPlanData}
            onNavigate={setActivePage}
            user={user}
            onOpenAuth={() => setShowAuth(true)}
          />
        )}
        {activePage === "prices" && <FoodPricesPage />}
        {activePage === "shop" && <ShoppingListPage planData={planData} onNavigate={setActivePage} />}
        {activePage === "ai" && <AskAIChefPage planData={planData} />}
        {activePage === "progress" && (
          <ProgressPage user={user} onOpenAuth={() => setShowAuth(true)} />
        )}
      </main>

      <GuideBot />
      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} onSuccess={handleAuthSuccess} />
      )}
    </div>
  );
}