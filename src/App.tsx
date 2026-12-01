import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/shell/AppShell";
import { AboutPage } from "./routes/AboutPage";
import { EvaluationPage } from "./routes/EvaluationPage";
import { IntakePage } from "./routes/IntakePage";
import { ReferralPage } from "./routes/ReferralPage";
import { ResultPage } from "./routes/ResultPage";
import { ScanPage } from "./routes/ScanPage";
import { VisitsPage } from "./routes/VisitsPage";

export function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<VisitsPage />} />
          <Route path="/visit/:id/intake" element={<IntakePage />} />
          <Route path="/visit/:id/scan" element={<ScanPage />} />
          <Route path="/visit/:id/result" element={<ResultPage />} />
          <Route path="/visit/:id/referral" element={<ReferralPage />} />
          <Route path="/evaluation" element={<EvaluationPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
