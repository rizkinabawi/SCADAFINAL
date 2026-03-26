import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LanguageProvider } from "@/contexts/LanguageContext";

// Pages
import Home from "@/pages/Home";
import Simulation from "@/pages/Simulation";
import Calculator from "@/pages/Calculator";
import Quiz from "@/pages/Quiz";
import ExamSimulation from "@/pages/ExamSimulation";
import Glossary from "@/pages/Glossary";
import MekkiTest from "@/pages/MekkiTest";
import Safety from "@/pages/Safety";
import ProductionLane from "@/pages/ProductionLane";
import QCCheck from "@/pages/QCCheck";
import ThicknessMeasurement from "@/pages/ThicknessMeasurement";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function Router() {
  return (
    <div className="flex flex-col min-h-screen w-full">
      <Navbar />
      <main className="flex-grow flex flex-col">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/materi" component={Home} />
          <Route path="/simulasi" component={Simulation} />
          <Route path="/kalkulator" component={Calculator} />
          <Route path="/kuis" component={Quiz} />
          <Route path="/ujian" component={ExamSimulation} />
          <Route path="/glosarium" component={Glossary} />
          <Route path="/mekki-test" component={MekkiTest} />
          <Route path="/safety" component={Safety} />
          <Route path="/produksi" component={ProductionLane} />
          <Route path="/qc" component={QCCheck} />
          <Route path="/pengukuran" component={ThicknessMeasurement} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <LanguageProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </LanguageProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
