export const ADMIN_USER_ID = "b0c60d4e-fce8-472d-9b6a-922cb2b0615d";

export function isAdminUser(user: { id?: string | null } | null | undefined): boolean {
  return Boolean(user?.id && user.id === ADMIN_USER_ID);
}
