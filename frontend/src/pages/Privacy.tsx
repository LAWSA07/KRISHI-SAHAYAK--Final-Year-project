import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";

export default function Privacy() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="card-glass-strong border-b border-glass-border py-4 px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-accent-dim hover:text-accent transition-colors"
        >
          ← Back to home
        </Link>
        <h1 className="text-display font-bold text-surface-base mt-2">Privacy Policy</h1>
        <p className="text-body text-surface-muted mt-1">Last updated: {new Date().toLocaleDateString()}</p>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full p-6 space-y-6">
        <Card variant="glass" className="p-6">
          <h2 className="text-heading font-semibold text-surface-base mb-3">1. Introduction</h2>
          <p className="text-body text-surface-muted mb-4">
            Krishi Sahayak ("we", "our", or "the app") is an AI-powered agriculture decision-support platform for Indian farmers.
            This Privacy Policy explains how we collect, use, and protect your information when you use our services.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">2. Information We Collect</h2>
          <p className="text-body text-surface-muted mb-2">
            We may collect:
          </p>
          <ul className="list-disc list-inside text-body text-surface-muted space-y-1 mb-4">
            <li><strong>Account data:</strong> Email, name, and profile details when you sign up</li>
            <li><strong>Usage data:</strong> Crop recommendations, disease detections, and questions you ask (used to improve our AI)</li>
            <li><strong>Technical data:</strong> Device type, browser, and general location for analytics</li>
            <li><strong>Farm data:</strong> Soil, weather, and crop inputs you provide for recommendations</li>
          </ul>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">3. How We Use Your Information</h2>
          <p className="text-body text-surface-muted mb-4">
            We use your data to deliver crop recommendations, disease detection, live mandi prices, and AI-powered answers.
            Aggregated, anonymized data may be used to improve our models and research.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">4. Data Sharing</h2>
          <p className="text-body text-surface-muted mb-4">
            We do not sell your personal data. We may share data with trusted service providers (e.g., cloud hosting, AI APIs) under strict agreements.
            We may disclose data if required by law.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">5. Security</h2>
          <p className="text-body text-surface-muted mb-4">
            We use industry-standard encryption and security practices to protect your data.
            Passwords are hashed; we never store plaintext passwords.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">6. Your Rights</h2>
          <p className="text-body text-surface-muted mb-4">
            You may request access, correction, or deletion of your data. Contact us at the address below.
            If you are in India, you have rights under applicable data protection laws.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">7. Contact</h2>
          <p className="text-body text-surface-muted mb-4">
            For privacy inquiries: <a href="mailto:privacy@krishisahayak.in" className="text-accent-dim hover:text-accent underline">privacy@krishisahayak.in</a>
          </p>
        </Card>

        <div className="text-center py-6">
          <Link to="/" className="text-accent-dim hover:text-accent text-body font-medium">
            ← Return to home
          </Link>
        </div>
      </main>
    </div>
  );
}
