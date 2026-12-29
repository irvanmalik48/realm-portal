import { redirect } from "next/navigation";
import { portalAbility } from "@/lib/admin-api";

export default async function AdminHome() {
  const ability = await portalAbility();
  if (ability.can("read", "portal:Role")) redirect("/admin/roles");
  if (ability.can("read", "portal:User")) redirect("/admin/users");
  if (ability.can("read", "portal:AuditLog")) redirect("/admin/audit");
  return null;
}
