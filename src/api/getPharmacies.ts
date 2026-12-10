import { authFetch } from "@/lib/auth";
import { PharmacyType } from "@/types/pharmacy";

export async function fetchPharmacies(): Promise<PharmacyType[]> {
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/pharmacies?filters[estado][$eq]=activo&sort=nombre:asc&populate[posConfig]=true`;
  const res = await authFetch(url);
  if (!res.ok) {
    // El mensaje de Strapi dice la causa (p. ej. "Invalid key posConfig" si el backend no
    // tiene el campo); sin él solo quedaba el código y la apertura no explicaba nada.
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.error?.message || `Error ${res.status}`);
  }
  const json = await res.json();
  return json.data as PharmacyType[];
}
