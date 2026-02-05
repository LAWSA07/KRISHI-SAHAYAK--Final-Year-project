import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";

export default function Terms() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="card-glass-strong border-b border-glass-border py-4 px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-accent-dim hover:text-accent transition-colors"
        >
          ← Back to home
        </Link>
        <h1 className="text-display font-bold text-surface-base mt-2">Terms of Service</h1>
        <p className="text-body text-surface-muted mt-1">Last updated: {new Date().toLocaleDateString()}</p>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full p-6 space-y-6">
        <Card variant="glass" className="p-6">
          <h2 className="text-heading font-semibold text-surface-base mb-3">1. Acceptance</h2>
          <p className="text-body text-surface-muted mb-4">
            By using Krishi Sahayak ("the Service"), you agree to these Terms of Service.
            If you do not agree, please do not use the Service.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">2. Description of Service</h2>
          <p className="text-body text-surface-muted mb-4">
            Krishi Sahayak provides AI-driven crop recommendations, disease detection, live mandi prices, and Q&amp;A support for farmers in India.
            The Service is for informational purposes only and does not replace professional agricultural advice.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">3. Disclaimer</h2>
          <p className="text-body text-surface-muted mb-4">
            <strong>No warranty:</strong> The Service is provided "as is". We do not guarantee accuracy of recommendations, disease diagnoses, or mandi prices.
            Always verify critical decisions with local experts, extension officers, or agricultural universities.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">4. User Responsibilities</h2>
          <p className="text-body text-surface-muted mb-4">
            You agree to: (a) provide accurate input data; (b) not misuse the Service or attempt to reverse-engineer our systems;
            (c) not use the Service for illegal purposes; (d) keep your account credentials secure.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">5. Limitation of Liability</h2>
          <p className="text-body text-surface-muted mb-4">
            To the maximum extent permitted by law, we are not liable for any loss, damage, or harm arising from your use of the Service,
            including but not limited to crop failure, incorrect disease diagnosis, or price discrepancies.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">6. Changes</h2>
          <p className="text-body text-surface-muted mb-4">
            We may update these Terms from time to time. Continued use of the Service after changes constitutes acceptance.
          </p>

          <h2 className="text-heading font-semibold text-surface-base mb-3 mt-6">7. Contact</h2>
          <p className="text-body text-surface-muted mb-4">
            For terms inquiries: <a href="mailto:legal@krishisahayak.in" className="text-accent-dim hover:text-accent underline">legal@krishisahayak.in</a>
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
