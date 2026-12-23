<script setup>
import { ref, computed, watch } from "vue";
import { supabase } from "../lib/supabase";
import { allProducts, moves, loadAll, peso, swatch } from "../lib/store";
import { toast, showError, confirmAction } from "../lib/alerts";

const limit = ref(30);
const busy = ref(null); // id ng ina-undo
const search = ref("");
const filter = ref("all");
const filters = {
  all: ["Lahat", () => true],
  sale: ["Benta", (m) => m.kind === "sale"],
  in: ["Dumating", (m) => m.kind === "in"],
  count: ["Itinama", (m) => m.kind === "count"],
};
watch([search, filter], () => (limit.value = 30));

const byId = computed(() =>
  Object.fromEntries(allProducts.value.map((p) => [p.id, p])),
);
const undone = computed(
  () =>
    new Set(
      moves.value
        .filter((m) => m.note?.startsWith("undo:"))
        .map((m) => m.note.slice(5)),
    ),
);
const list = computed(() => {
  const q = search.value.trim().toLowerCase();
  return [...moves.value].reverse().filter((m) => {
    const p = byId.value[m.product_id];
    return (
      filters[filter.value][1](m) &&
      [p?.color_code, p?.color_name].join(" ").toLowerCase().includes(q)
    );
  });
});

const dayKey = (d) => new Date(d).toDateString();
// kabuuang benta kada araw (bawas na ang sauli at undo)
const totals = computed(() => {
  const result = {};
  for (const m of moves.value)
    if (m.kind === "sale")
      result[dayKey(m.created_at)] =
        (result[dayKey(m.created_at)] || 0) - m.quantity * m.price;
  return result;
});

function dayName(d) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dayKey(d) === dayKey(new Date())) return "Ngayong araw";
  if (dayKey(d) === dayKey(yesterday)) return "Kahapon";
  return new Date(d).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const groups = computed(() => {
  const result = [];
  for (const m of list.value.slice(0, limit.value)) {
    const key = dayKey(m.created_at);
    if (result.at(-1)?.key !== key)
      result.push({
        key,
        name: dayName(m.created_at),
        total: totals.value[key] || 0,
        items: [],
      });
    result.at(-1).items.push(m);
  }
  return result;
});

function label(m) {
  if (m.note?.startsWith("undo:")) return "In-undo";
  if (m.kind === "sale") return m.quantity < 0 ? "Benta" : "Isinauli";
  return m.kind === "in" ? "Dumating" : "Itinama ang bilang";
}
const badge = (m) =>
  ({
    Benta: "bg-red/10 text-red",
    Isinauli: "bg-amber-100 text-amber-800",
    Dumating: "bg-green-100 text-green-800",
  })[label(m)] || "bg-slate-100 text-slate-600";
const time = (d) =>
  new Date(d).toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });

// Hindi binubura ang record: nagdadagdag ng kabaligtaran nito
async function undo(m) {
  const p = byId.value[m.product_id];
  const ok = await confirmAction(
    "I-undo ito?",
    `${label(m)}: ${p?.color_name ?? ""} (${m.quantity > 0 ? "+" : ""}${m.quantity})`,
  );
  if (!ok) return;

  busy.value = m.id;
  const { error: err } = await supabase.from("stock_movements").insert({
    product_id: m.product_id,
    quantity: -m.quantity,
    kind: m.kind,
    note: "undo:" + m.id,
  });
  if (err) {
    showError(
      err.code === "23514"
        ? "Hindi ma-undo kasi magiging kulang ang stock."
        : "Hindi na-undo: " + err.message,
    );
  } else {
    await loadAll();
    toast("Na-undo na");
  }
  busy.value = null;
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-3">
    <input
      v-model="search"
      type="search"
      aria-label="Hanapin sa history"
      placeholder="Hanapin ang kulay o code"
      class="w-full rounded-2xl border-2 border-transparent bg-white px-4 py-3 shadow-sm outline-none transition focus:border-red"
    />
    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        v-for="([name], key) in filters"
        :key="key"
        class="shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition active:scale-95"
        :class="filter === key ? 'bg-red text-white shadow-md' : 'bg-white'"
        :aria-pressed="filter === key"
        @click="filter = key"
      >
        {{ name }}
      </button>
    </div>

    <div
      v-if="!list.length"
      class="rounded-2xl bg-white p-8 text-center text-slate-600"
    >
      {{
        moves.length
          ? "Walang nakita."
          : "Wala pang record. Lalabas dito ang bawat benta at dating ng stock."
      }}
    </div>

    <section v-for="g in groups" :key="g.key" class="space-y-2">
      <header class="flex items-center justify-between gap-3 pt-2 text-sm">
        <h2 class="font-extrabold text-navy">{{ g.name }}</h2>
        <p class="text-slate-500">
          Benta: <strong class="text-navy">{{ peso(g.total) }}</strong>
        </p>
      </header>

      <TransitionGroup name="row" tag="div" class="space-y-2">
        <article
          v-for="m in g.items"
          :key="m.id"
          class="row flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
          :class="{ 'opacity-60': undone.has(m.id) }"
        >
          <span
            class="h-11 w-2 shrink-0 rounded-full"
            :style="{ background: swatch(byId[m.product_id]?.category) }"
            aria-hidden="true"
          ></span>
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold text-navy">
              {{ byId[m.product_id]?.color_name }}
              <small class="text-slate-500">{{
                byId[m.product_id]?.color_code
              }}</small>
            </p>
            <p
              class="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"
            >
              <span
                class="rounded-full px-2 py-0.5 font-bold"
                :class="badge(m)"
                >{{ label(m) }}</span
              >
              {{ time(m.created_at) }}
              <span v-if="undone.has(m.id)">(na-undo na)</span>
            </p>
          </div>
          <div class="text-right">
            <p
              class="text-lg font-extrabold tabular-nums"
              :class="m.quantity < 0 ? 'text-red' : 'text-green-700'"
            >
              {{ m.quantity > 0 ? "+" : "" }}{{ m.quantity }}
            </p>
            <p v-if="m.kind === 'sale'" class="text-sm text-slate-500">
              {{ peso(Math.abs(m.quantity) * m.price) }}
            </p>
          </div>
          <button
            v-if="!m.note && !undone.has(m.id)"
            :disabled="busy !== null"
            class="rounded-xl border border-red px-3 py-2 text-sm font-semibold text-red transition hover:bg-red hover:text-white active:scale-95 disabled:opacity-50"
            @click="undo(m)"
          >
            {{ busy === m.id ? "Sandali…" : "Undo" }}
          </button>
        </article>
      </TransitionGroup>
    </section>

    <button
      v-if="list.length > limit"
      class="w-full rounded-xl bg-white py-3 font-semibold shadow-sm transition hover:bg-slate-50 active:scale-95"
      @click="limit += 30"
    >
      Ipakita pa ({{ list.length - limit }})
    </button>
  </div>
</template>

<style scoped>
.row {
  transition:
    transform 0.2s,
    box-shadow 0.2s,
    opacity 0.3s;
}
.row:hover {
  box-shadow: 0 6px 16px rgb(0 0 0 / 0.08);
}
.row-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}
</style>
