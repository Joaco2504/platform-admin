import "server-only";
import type { SuperadminSession } from "@/lib/auth/require-superadmin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/supabase/env";
import { toDateInputValueAR } from "@/modules/core/formatters";
import type { QueryResult } from "@/modules/core/types";
import { normalizeKarritoPlanTier } from "@/modules/karrito/constants";
import type {
  KarritoAiProfileRecord,
  KarritoCategoryStat,
  KarritoConfigItem,
  KarritoDaysRange,
  KarritoListsDailyPoint,
  KarritoPageData,
  KarritoShoppingListRecord,
} from "@/modules/karrito/types";

const MISSING_ADMIN_ENV_ERROR =
  "Falta SUPABASE_SERVICE_ROLE_KEY en .env.local. Completá las variables del entorno y reiniciá el servidor.";

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseDateOnlyUtcMs(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

function buildDateWindow(todayDateAR: string, days: number): string[] {
  const todayMs = parseDateOnlyUtcMs(todayDateAR) ?? Date.now();
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dt = new Date(todayMs - offset * 24 * 60 * 60 * 1000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    result.push(`${y}-${m}-${d}`);
  }
  return result;
}

function normalizeDateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  return match ? match[1] : null;
}

export async function getKarritoPageData(
  session: SuperadminSession,
  params: { days: KarritoDaysRange }
): Promise<QueryResult<KarritoPageData>> {
  if (!hasSupabaseAdminEnv()) {
    return { ok: false, error: MISSING_ADMIN_ENV_ERROR, code: "CONFIG_ERROR" };
  }

  try {
    const admin = createSupabaseAdminClient(session, "karrito");
    const todayDateAR = toDateInputValueAR(new Date().toISOString());

    const [configsRes, profilesRes, listsRes, itemsRes, membersRes] =
      await Promise.all([
        admin
          .from("app_config")
          .select("key, value, description, updated_at")
          .order("key", { ascending: true }),
        admin
          .from("users_profile")
          .select(
            "id, email, display_name, plan_tier, city, daily_ai_count, last_ai_date, is_banned, created_at, updated_at"
          )
          .order("daily_ai_count", { ascending: false }),
        admin
          .from("shopping_lists")
          .select(
            "id, owner_id, title, is_shared, share_code, created_at, updated_at"
          )
          .order("updated_at", { ascending: false }),
        admin.from("list_items").select("list_id, store_category, is_checked"),
        admin.from("list_members").select("list_id, user_id"),
      ]);

    if (configsRes.error) {
      return {
        ok: false,
        error: `Error al leer karrito.app_config: ${configsRes.error.message}`,
        code: configsRes.error.code,
      };
    }
    if (profilesRes.error) {
      return {
        ok: false,
        error: `Error al leer karrito.users_profile: ${profilesRes.error.message}`,
        code: profilesRes.error.code,
      };
    }
    if (listsRes.error) {
      return {
        ok: false,
        error: `Error al leer karrito.shopping_lists: ${listsRes.error.message}`,
        code: listsRes.error.code,
      };
    }
    if (itemsRes.error) {
      return {
        ok: false,
        error: `Error al leer karrito.list_items: ${itemsRes.error.message}`,
        code: itemsRes.error.code,
      };
    }
    if (membersRes.error) {
      return {
        ok: false,
        error: `Error al leer karrito.list_members: ${membersRes.error.message}`,
        code: membersRes.error.code,
      };
    }

    // 1. Configuración
    const configs: KarritoConfigItem[] = (
      Array.isArray(configsRes.data)
        ? (configsRes.data as Record<string, unknown>[])
        : []
    ).map((row) => ({
      key: String(row.key ?? ""),
      value: String(row.value ?? ""),
      description:
        typeof row.description === "string" && row.description.trim()
          ? row.description.trim()
          : null,
      updated_at: String(row.updated_at ?? ""),
    }));

    // 2. Perfiles y consumo de IA (solo lectura, sin fcm_token)
    const rawProfiles = Array.isArray(profilesRes.data)
      ? (profilesRes.data as Record<string, unknown>[])
      : [];

    const profileMap = new Map<
      string,
      { display_name: string | null; email: string | null }
    >();

    let aiQueriesToday = 0;
    let aiActiveUsersToday = 0;

    const aiProfiles: KarritoAiProfileRecord[] = rawProfiles.map((row) => {
      const id = String(row.id ?? "");
      const displayName =
        typeof row.display_name === "string" && row.display_name.trim()
          ? row.display_name.trim()
          : null;
      const email =
        typeof row.email === "string" && row.email.trim()
          ? row.email.trim()
          : null;
      const dailyAiCount = toNumber(row.daily_ai_count, 0);
      const lastAiDate = normalizeDateOnly(row.last_ai_date);
      const usedAiToday = lastAiDate === todayDateAR && dailyAiCount > 0;

      if (usedAiToday) {
        aiQueriesToday += dailyAiCount;
        aiActiveUsersToday += 1;
      }

      if (id) {
        profileMap.set(id, { display_name: displayName, email });
      }

      return {
        id,
        display_name: displayName,
        email,
        plan_tier: normalizeKarritoPlanTier(row.plan_tier),
        city:
          typeof row.city === "string" && row.city.trim()
            ? row.city.trim()
            : "Sin ciudad",
        daily_ai_count: dailyAiCount,
        last_ai_date: lastAiDate,
        used_ai_today: usedAiToday,
        is_banned: Boolean(row.is_banned),
        created_at: String(row.created_at ?? ""),
        updated_at: String(row.updated_at ?? ""),
      };
    });

    // Orden inicial: quienes usaron IA hoy arriba, luego mayor daily_ai_count, luego fecha más reciente
    aiProfiles.sort((a, b) => {
      if (a.used_ai_today !== b.used_ai_today) {
        return a.used_ai_today ? -1 : 1;
      }
      if (b.daily_ai_count !== a.daily_ai_count) {
        return b.daily_ai_count - a.daily_ai_count;
      }
      return (b.last_ai_date ?? "").localeCompare(a.last_ai_date ?? "");
    });

    // 3. Ítems y categorías de comercio
    const rawItems = Array.isArray(itemsRes.data)
      ? (itemsRes.data as Record<string, unknown>[])
      : [];

    const itemsByList = new Map<string, { total: number; checked: number }>();
    const categoryCounts = new Map<string, number>();
    let totalItems = 0;
    let checkedItems = 0;

    for (const row of rawItems) {
      totalItems += 1;
      const isChecked = Boolean(row.is_checked);
      if (isChecked) checkedItems += 1;

      const listId = String(row.list_id ?? "");
      if (listId) {
        const current = itemsByList.get(listId) ?? { total: 0, checked: 0 };
        current.total += 1;
        if (isChecked) current.checked += 1;
        itemsByList.set(listId, current);
      }

      const category =
        typeof row.store_category === "string" && row.store_category.trim()
          ? row.store_category.trim()
          : null;
      if (category) {
        categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
      }
    }

    let categoriesSource: "list_items" | "learned_items" | "none" =
      categoryCounts.size > 0 ? "list_items" : "none";

    // Respaldo en learned_items únicamente si list_items no tiene categorías
    if (categoryCounts.size === 0) {
      const learnedRes = await admin
        .from("learned_items")
        .select("preferred_store, use_count");

      if (!learnedRes.error && Array.isArray(learnedRes.data)) {
        for (const row of learnedRes.data as Record<string, unknown>[]) {
          const store =
            typeof row.preferred_store === "string" &&
            row.preferred_store.trim()
              ? row.preferred_store.trim()
              : null;
          if (!store) continue;
          const weight = Math.max(1, toNumber(row.use_count, 1));
          categoryCounts.set(store, (categoryCounts.get(store) ?? 0) + weight);
        }
        if (categoryCounts.size > 0) {
          categoriesSource = "learned_items";
        }
      }
    }

    const totalCategorized = Array.from(categoryCounts.values()).reduce(
      (acc, n) => acc + n,
      0
    );

    const topCategories: KarritoCategoryStat[] = Array.from(
      categoryCounts.entries()
    )
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return a[0].localeCompare(b[0], "es-AR");
      })
      .slice(0, 8)
      .map(([category, count]) => ({
        category,
        count,
        pct: totalCategorized > 0 ? (count / totalCategorized) * 100 : 0,
      }));

    // 4. Miembros por lista
    const membersByList = new Map<string, number>();
    if (Array.isArray(membersRes.data)) {
      for (const row of membersRes.data as Record<string, unknown>[]) {
        const listId = String(row.list_id ?? "");
        if (!listId) continue;
        membersByList.set(listId, (membersByList.get(listId) ?? 0) + 1);
      }
    }

    // 5. Listas de compras y serie diaria
    const rawLists = Array.isArray(listsRes.data)
      ? (listsRes.data as Record<string, unknown>[])
      : [];

    const dateWindow = buildDateWindow(todayDateAR, params.days);
    const dailyMap = new Map<string, KarritoListsDailyPoint>(
      dateWindow.map((day) => [
        day,
        { activity_date: day, created_count: 0, updated_count: 0 },
      ])
    );

    let sharedListsCount = 0;

    const shoppingLists: KarritoShoppingListRecord[] = rawLists.map((row) => {
      const id = String(row.id ?? "");
      const ownerId = String(row.owner_id ?? "");
      const owner = profileMap.get(ownerId);
      const isShared = Boolean(row.is_shared);
      if (isShared) sharedListsCount += 1;

      const createdAt = String(row.created_at ?? "");
      const updatedAt = String(row.updated_at ?? "");

      if (createdAt) {
        const createdDay = toDateInputValueAR(createdAt);
        const createdBucket = dailyMap.get(createdDay);
        if (createdBucket) createdBucket.created_count += 1;
      }
      if (updatedAt) {
        const updatedDay = toDateInputValueAR(updatedAt);
        const updatedBucket = dailyMap.get(updatedDay);
        if (updatedBucket) updatedBucket.updated_count += 1;
      }

      const itemCounts = itemsByList.get(id) ?? { total: 0, checked: 0 };

      return {
        id,
        owner_id: ownerId,
        owner_name: owner?.display_name ?? null,
        owner_email: owner?.email ?? null,
        title: String(row.title ?? "Lista sin título"),
        is_shared: isShared,
        share_code:
          typeof row.share_code === "string" && row.share_code.trim()
            ? row.share_code.trim()
            : null,
        members_count: membersByList.get(id) ?? 0,
        total_items: itemCounts.total,
        checked_items: itemCounts.checked,
        created_at: createdAt,
        updated_at: updatedAt,
      };
    });

    const listsDailySeries = dateWindow.map((day) => dailyMap.get(day)!);
    const checkedItemsPct =
      totalItems > 0 ? (checkedItems / totalItems) * 100 : 0;

    return {
      ok: true,
      data: {
        summary: {
          aiQueriesToday,
          aiActiveUsersToday,
          totalProfiles: aiProfiles.length,
          totalLists: shoppingLists.length,
          sharedListsCount,
          totalItems,
          checkedItems,
          checkedItemsPct,
          configKeysCount: configs.length,
          todayDateAR,
        },
        configs,
        aiProfiles,
        shoppingLists,
        topCategories,
        categoriesSource,
        listsDailySeries,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "No se pudo cargar el módulo operativo de Karrito.",
    };
  }
}
