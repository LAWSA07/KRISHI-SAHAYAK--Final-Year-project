import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Label, Input, FormGroup } from "../components/ui/Form";
import { setStoredFarmProfile } from "../lib/auth";
import { useToast } from "../components/ui/Toast";

export default function Onboarding() {
  const [location, setLocation] = useState("");
  const [area, setArea] = useState("");
  const [crops, setCrops] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      setStoredFarmProfile({
        location: location.trim() || undefined,
        area: area.trim() || undefined,
        crops: crops.trim() ? crops.split(/[,;]/).map((s) => s.trim()) : undefined,
      });
      addToast("Farm profile saved", "success");
      navigate("/dashboard");
    } catch {
      addToast("Failed to save", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Create farm profile</h1>
      <p className="text-body text-surface-muted mb-6">
        Tell us about your farm so we can give you better advice. You can change this later in Settings.
      </p>
      <Card variant="glass" className="p-6 max-w-xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="mono-icon h-10 w-10 rounded-full bg-primary-400/20 text-xl flex items-center justify-center" aria-hidden>
            🧭
          </div>
          <div>
            <h2 className="text-small font-semibold text-surface-base">Farm details</h2>
            <p className="text-small text-surface-muted">Used for personalized recommendations</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormGroup>
            <Label htmlFor="onboarding-location">Location (village / district)</Label>
            <Input id="onboarding-location" type="text" placeholder="e.g. Wardha, Maharashtra" value={location} onChange={(e) => setLocation(e.target.value)} />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="onboarding-area">Area (acres / hectares)</Label>
            <Input id="onboarding-area" type="text" placeholder="e.g. 2 acres" value={area} onChange={(e) => setArea(e.target.value)} />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="onboarding-crops">Current or planned crops (comma-separated)</Label>
            <Input id="onboarding-crops" type="text" placeholder="e.g. Wheat, Cotton" value={crops} onChange={(e) => setCrops(e.target.value)} />
          </FormGroup>
          <Button type="submit" loading={loading}>
            Save & continue
          </Button>
        </form>
      </Card>
    </>
  );
}
