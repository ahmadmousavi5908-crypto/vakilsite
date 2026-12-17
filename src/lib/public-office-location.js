import { createPublicClient } from "./supabase/public";
import { getInMemoryCachedValue } from "./cache/in-memory-cache.mjs";

const PUBLIC_OFFICE_LOCATION_COLUMNS =
  "office_name,city,province,is_location_public";
const STRUCTURED_DATA_OFFICE_LOCATION_COLUMNS =
  "office_name,city,province,phone,is_location_public";
const OFFICE_LOCATION_QUERY_TIMEOUT_MS = 1_200;
const STRUCTURED_DATA_RESPONSE_BUDGET_MS = 350;

// Keep homepage streaming responsive while the shared in-memory lookup continues warming.
export function withResponseBudget(promise, budgetMs, fallback = null) {
  let timeoutId;
  const timeout = new Promise((resolve) => {
    timeoutId = setTimeout(() => resolve(fallback), Math.max(0, budgetMs));
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
}

async function loadOfficeLocation(columns) {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select(columns)
    .eq("setting_key", "office_location")
    .eq("is_location_public", true)
    .abortSignal(AbortSignal.timeout(OFFICE_LOCATION_QUERY_TIMEOUT_MS))
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

async function readCachedOfficeLocation(cacheKey, columns) {
  try {
    return await getInMemoryCachedValue(
      cacheKey,
      () => loadOfficeLocation(columns),
      { ttlMs: 60_000, staleIfErrorMs: 300_000 },
    );
  } catch {
    return null;
  }
}

export async function getPublicOfficeLocation() {
  return readCachedOfficeLocation(
    "public:office-location:v1",
    PUBLIC_OFFICE_LOCATION_COLUMNS,
  );
}

export async function getOfficeLocationForStructuredData() {
  return withResponseBudget(
    readCachedOfficeLocation(
      "server:office-location-structured-data:v1",
      STRUCTURED_DATA_OFFICE_LOCATION_COLUMNS,
    ),
    STRUCTURED_DATA_RESPONSE_BUDGET_MS,
  );
}
