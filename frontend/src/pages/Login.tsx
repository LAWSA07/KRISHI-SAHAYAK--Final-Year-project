import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Label, Input, FormGroup } from "../components/ui/Form";
import { verifyOtp, sendOtp } from "../lib/auth";
import { useToast } from "../components/ui/Toast";

export default function Login() {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    try {
      const res = await sendOtp(phone.trim());
      if (res.ok) {
        setStep("otp");
        addToast("OTP sent. Enter any 6-digit code to continue (demo mode).", "info");
      } else addToast(res.message ?? "Failed to send OTP", "error");
    } catch {
      addToast("Failed to send OTP", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) return;
    setLoading(true);
    try {
      const res = await verifyOtp(phone.trim(), otp.trim());
      if (res.ok) {
        addToast("Logged in", "success");
        navigate("/dashboard");
      } else addToast("Invalid OTP", "error");
    } catch {
      addToast("Verification failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Card variant="strong" className="w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="mono-icon inline-flex items-center justify-center h-12 w-12 rounded-full bg-accent/15 text-2xl mb-3" aria-hidden>
            🌾
          </div>
          <h1 className="text-heading font-semibold">Login</h1>
          <p className="text-small text-surface-muted mt-1">Access your farm dashboard</p>
        </div>
        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <FormGroup>
              <Label htmlFor="login-phone">Phone number</Label>
              <Input
                id="login-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                aria-required
              />
            </FormGroup>
            <Button type="submit" fullWidth loading={loading}>
              Send OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-small text-surface-muted">Code sent to {phone}</p>
            <FormGroup>
              <Label htmlFor="login-otp">OTP</Label>
              <Input
                id="login-otp"
                type="text"
                inputMode="numeric"
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                autoComplete="one-time-code"
                aria-required
              />
            </FormGroup>
            <Button type="submit" fullWidth loading={loading}>
              Verify & Login
            </Button>
            <button
              type="button"
              className="w-full text-small text-accent-dim hover:underline"
              onClick={() => setStep("phone")}
            >
              Change number
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-small text-surface-muted">
          <Link to="/dashboard" className="text-accent-dim hover:underline">Continue as guest</Link>
        </p>
      </Card>
    </div>
  );
}
