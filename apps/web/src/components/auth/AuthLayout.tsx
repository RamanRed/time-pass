
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footerText?: string;
  footerLinkText?: string;
  footerLinkTo?: string;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footerText,
  footerLinkText,
  footerLinkTo,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center">
            <img src="/logo.png" alt="SarvaVaidya Logo" className="h-full w-full object-contain" />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {/* Card */}
        <Card>
          <CardContent className="pt-6">
            {children}

            {footerText && footerLinkTo && (
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {footerText}{" "}
                <Link to={footerLinkTo} className="font-medium text-primary hover:underline">
                  {footerLinkText}
                </Link>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
