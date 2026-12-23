import { ref, computed } from "vue";
import { supabase } from "./supabase";

// kasama ang mga na-delete, para sa history at report
export const allProducts = ref([]);
export const products = computed(() =>
  allProducts.value.filter((p) => !p.archived),
);
export const moves = ref([]);
export const loading = ref(true);
export const loadError = ref("");

export const peso = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0);
export const swatch = (category) =>
  ({
    Neutrals: "#d9cfbc",
    "Reds & Pinks": "#d4485f",
    Blues: "#2f6fb0",
    Greens: "#3f8f5f",
    Yellows: "#f2c12e",
    Oranges: "#ee7d2b",
    "Grays & Black": "#565d66",
    Browns: "#8a5a3b",
  })[category] || "#141414";

// Benta sa pagitan ng dalawang petsa (negative ang quantity ng nabenta)
export function salesBetween(start, end) {
  const list = moves.value.filter((m) => {
    const d = new Date(m.created_at);
    return m.kind === "sale" && d >= start && d < end;
  });
  return {
    list,
    units: sum(list, (m) => -m.quantity),
    revenue: sum(list, (m) => -m.quantity * m.price),
    profit: sum(list, (m) => -m.quantity * (m.price - m.capital)),
  };
}

// 1,000 rows lang kada kuha sa Supabase
async function fetchAll(table, order) {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order(order)
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    all.push(...data);
    if (data.length < 1000) return all;
  }
}

export async function loadAll() {
  try {
    const [p, m] = await Promise.all([
      fetchAll("products", "color_code"),
      fetchAll("stock_movements", "created_at"),
    ]);
    allProducts.value = p;
    moves.value = m;
    loadError.value = "";
  } catch (e) {
    loadError.value =
      "Hindi makuha ang data. Tingnan ang internet. (" + e.message + ")";
  }
  loading.value = false;
}
