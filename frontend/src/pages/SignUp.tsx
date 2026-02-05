import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Label, Input, FormGroup } from "../components/ui/Form";
import { setStoredUser } from "../lib/auth";
import { useToast } from "../components/ui/Toast";

export default function SignUp() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setLoading(true);
    try {
      setStoredUser({ id: `user-${Date.now()}`, name: name.trim(), phone: phone.trim() });
      addToast("Account created. Complete your farm profile.", "success");
      navigate("/onboarding");
    } catch {
      addToast("Sign up failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Card variant="strong" className="w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="mono-icon inline-flex items-center justify-center h-12 w-12 rounded-full bg-accent/15 text-2xl mb-3" aria-hidden>
            🌿
          </div>
          <h1 className="text-heading font-semibold">Sign Up</h1>
          <p className="text-small text-surface-muted mt-1">Create your farmer profile</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormGroup>
            <Label htmlFor="signup-name">Name</Label>
            <Input id="signup-name" type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} aria-required />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="signup-phone">Phone number</Label>
            <Input id="signup-phone" type="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" aria-required />
          </FormGroup>
          <Button type="submit" fullWidth loading={loading}>
            Create account
          </Button>
        </form>
        <p className="mt-6 text-center text-small text-surface-muted">
          Already have an account? <Link to="/login" className="text-accent-dim hover:underline">Login</Link>
        </p>
      </Card>
    </div>
  );
}
