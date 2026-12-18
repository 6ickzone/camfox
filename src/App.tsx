/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AgeDisclaimerModal from "./components/AgeDisclaimerModal";
import VideoFeedPage from "./pages/VideoFeedPage";
import LiveComingSoonPage from "./pages/LiveComingSoonPage";
import BlogListPage from "./pages/BlogListPage";
import BlogDetailPage from "./pages/BlogDetailPage";
import RoleplayChatPage from "./pages/RoleplayChatPage";

export default function App() {
  const [forceAgeModal, setForceAgeModal] = useState(false);

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
        <Navbar />

        <div className="flex-1">
          <Routes>
            <Route path="/" element={<VideoFeedPage />} />
            <Route path="/video" element={<VideoFeedPage />} />
            <Route path="/live" element={<LiveComingSoonPage />} />
            <Route path="/chat" element={<RoleplayChatPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>

        <Footer onOpenAgeModal={() => setForceAgeModal(true)} />

        <AgeDisclaimerModal
          forceOpen={forceAgeModal}
          onCloseForce={() => setForceAgeModal(false)}
        />
      </div>
    </BrowserRouter>
  );
}
