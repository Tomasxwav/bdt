import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requireAdmin } from "@/lib/auth/admin";
import { SignOutButton } from "./sign-out-button";

export async function AdminBadge() {
  const admin = await requireAdmin();
  const initials = admin.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <Avatar className="size-9">
        {admin.image && <AvatarImage src={admin.image} alt="" />}
        <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
      </Avatar>
      <SignOutButton />
    </div>
  );
}

export function AdminBadgeSkeleton() {
  return <div className="size-9 animate-pulse rounded-full bg-muted" />;
}
