import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { authApi } from "@/services/api";
import { useAuthStore } from "@/store";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { RoleSelector } from "@/components/auth/RoleSelector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormField } from "@/components/ui/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Role } from "@vox/shared-types";

const signUpSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["NURSE", "DOCTOR", "PATIENT"], {
    required_error: "Select a role",
  }),
});

type SignUpForm = z.infer<typeof signUpSchema>;

function getRoleHome(role: Role) {
  if (role === "NURSE") return "/nurse";
  if (role === "DOCTOR") return "/doctor";
  return "/patient";
}

export default function SignUpPage() {
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
  });

  const selectedRole = watch("role");

  const onSubmit = async (data: SignUpForm) => {
    setError("");
    try {
      const res = await authApi.signUp(data);
      setAuth(res.user, res.token);
      navigate(getRoleHome(data.role), { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Get started with VoxClinica"
      footerText="Already have an account?"
      footerLinkText="Sign in"
      footerLinkTo="/signin"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Full name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" placeholder="Dr. Jane Smith" {...register("name")} />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" placeholder="jane@hospital.com" {...register("email")} />
        </FormField>

        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <PasswordInput id="password" placeholder="At least 6 characters" {...register("password")} />
        </FormField>

        <RoleSelector
          selected={selectedRole}
          onSelect={(role) => setValue("role", role, { shouldValidate: true })}
          error={errors.role?.message}
        />

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}
