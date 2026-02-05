import { useState } from "react";
import { Card, CardTitle, CardContent } from "../components/ui/Card";
import { Label, Input, Select, FormGroup } from "../components/ui/Form";
import Button from "../components/ui/Button";
import { getStoredFarmProfile, setStoredFarmProfile, getStoredUser, logout } from "../lib/auth";
import { useNavigate } from "react-router-dom";
import { useToast } from "../components/ui/Toast";

export default function Settings() {
  const profile = getStoredFarmProfile();
  const user = getStoredUser();
  const [location, setLocation] = useState(profile?.location ?? "");
  const [area, setArea] = useState(profile?.area ?? "");
  const [crops, setCrops] = useState(profile?.crops?.join(", ") ?? "");
  const [lang, setLang] = useState("en");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      setStoredFarmProfile({
        location: location.trim() || undefined,
        area: area.trim() || undefined,
        crops: crops.trim() ? crops.split(/[,;]/).map((s) => s.trim()) : undefined,
      });
      addToast("Settings saved", "success");
    } catch {
      addToast("Failed to save", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    addToast("Logged out", "info");
    navigate("/");
  };

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Settings & Help</h1>
      <p className="text-body text-surface-muted mb-6">
        Language, accessibility, farm profile, and data export.
      </p>

      <div className="space-y-6">
        <Card variant="glass" className="p-6">
          <CardTitle className="mb-4">Farm profile</CardTitle>
          <CardContent className="text-small text-surface-muted mb-4">
            This helps personalize crop, disease, and price suggestions.
          </CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <FormGroup>
              <Label htmlFor="settings-location">Location</Label>
              <Input id="settings-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Village / district" />
            </FormGroup>
            <FormGroup>
              <Label htmlFor="settings-area">Area</Label>
              <Input id="settings-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. 2 acres" />
            </FormGroup>
            <FormGroup>
              <Label htmlFor="settings-crops">Crops (comma-separated)</Label>
              <Input id="settings-crops" value={crops} onChange={(e) => setCrops(e.target.value)} placeholder="e.g. Wheat, Cotton" />
            </FormGroup>
            <Button type="submit" loading={saving}>Save profile</Button>
          </form>
        </Card>

        <Card variant="glass" className="p-6">
          <CardTitle className="mb-4">Language & accessibility</CardTitle>
          <FormGroup>
            <Label htmlFor="settings-lang">Language</Label>
            <Select id="settings-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="mr">मराठी</option>
            </Select>
          </FormGroup>
          <CardContent className="mt-4 text-small">
            Large tappable controls (≥44px) and contrast are applied. Full multilingual UI coming soon.
          </CardContent>
        </Card>

        <Card variant="glass" className="p-6">
          <CardTitle className="mb-4">Account</CardTitle>
          <CardContent className="mb-4 text-small">
            {user ? `Logged in as ${user.name ?? user.phone ?? user.id}` : "Guest mode. Sign up to save your data."}
          </CardContent>
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </Card>

        <Card variant="glass" className="p-6">
          <CardTitle className="mb-2">Data export & help</CardTitle>
          <CardContent className="text-small text-surface-muted">
            Data export and privacy controls coming soon. For help, see Farm Logs for your advisory history.
          </CardContent>
        </Card>
      </div>
    </>
  );
}
