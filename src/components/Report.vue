<script setup>
import { ref, computed } from "vue";
import {
  products,
  allProducts,
  moves,
  salesBetween,
  sum,
  peso,
  swatch,
} from "../lib/store";
import { toast, showError } from "../lib/alerts";

defineEmits(["open"]);
const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const mode = ref("month");
const day = ref(
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
);
const month = ref(day.value.slice(0, 7));
const year = ref(now.getFullYear());
const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);
const view = ref("best");

const range = computed(() => {
  if (mode.value === "year")
    return [new Date(year.value, 0, 1), new Date(year.value + 1, 0, 1)];
  if (mode.value === "month") {
    const [y, m] = (month.value || day.value).split("-").map(Number);
    return [new Date(y, m - 1, 1), new Date(y, m, 1)];
  }
  const start = day.value ? new Date(day.value + "T00:00") : new Date();
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return [start, end];
});

const report = computed(() => {
  const [start, end] = range.value;
  const sales = salesBetween(start, end);
  const sold = {};
  for (const m of sales.list)
    sold[m.product_id] = (sold[m.product_id] || 0) - m.quantity;
  const rows = products.value.map((p) => ({ ...p, sold: sold[p.id] || 0 }));
  const best = rows.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold);
  const later = sum(
    moves.value.filter((m) => new Date(m.created_at) >= end),
    (m) => m.quantity,
  );
  return {
    ...sales,
    best,
    none: rows.filter((p) => p.sold <= 0),
    top: best[0]?.sold || 1,
    left: sum(allProducts.value, (p) => p.stock) - later,
    label: `${start.toLocaleDateString("en-PH", { dateStyle: "medium" })} hanggang ${new Date(end - 1).toLocaleDateString("en-PH", { dateStyle: "medium" })}`,
  };
});

// lipat sa naunang o sumunod na period
const ymd = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function shift(n) {
  const [start] = range.value;
  if (mode.value === "year") {
    const next = year.value + n;
    if (years.includes(next)) year.value = next;
  } else if (mode.value === "month") {
    month.value = ymd(
      new Date(start.getFullYear(), start.getMonth() + n, 1),
    ).slice(0, 7);
  } else {
    day.value = ymd(
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * n),
    );
  }
}

async function copyReport() {
  const r = report.value;
  const text = [
    `Report: ${r.label}`,
    `Total na benta: ${peso(r.revenue)}`,
    `Tubo: ${peso(r.profit)}`,
    `Nabenta: ${r.units}`,
    ...r.best
      .slice(0, 5)
      .map((p, i) => `${i + 1}. ${p.color_name} (${p.color_code}): ${p.sold}`),
  ].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    toast("Na-copy na ang report");
  } catch {
    showError("Hindi ma-copy sa browser na ito.");
  }
}

const margin = computed(() =>
  report.value.revenue
    ? Math.round((report.value.profit / report.value.revenue) * 100)
    : 0,
);
</script>

<template>
  <div class="grid items-start gap-4 lg:grid-cols-[22rem_1fr]">
    <div class="min-w-0 space-y-4 lg:sticky lg:top-4">
      <div class="flex gap-1 rounded-full bg-white p-1 shadow-sm">
        <button
          v-for="(label, key) in {
            week: 'Linggo',
            month: 'Buwan',
            year: 'Taon',
          }"
          :key="key"
          class="flex-1 rounded-full py-2 font-semibold transition active:scale-95"
          :class="mode === key ? 'bg-red text-white shadow' : 'text-slate-600'"
          :aria-pressed="mode === key"
          @click="mode = key"
        >
          {{ label }}
        </button>
      </div>

      <div class="flex gap-2">
        <button
          class="rounded-xl bg-white px-4 text-xl font-bold shadow-sm transition active:scale-90"
          aria-label="Naunang period"
          @click="shift(-1)"
        >
          ‹
        </button>
        <input
          v-if="mode === 'week'"
          v-model="day"
          type="date"
          aria-label="Pumili ng araw sa linggo"
          class="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm"
        />
        <input
          v-else-if="mode === 'month'"
          v-model="month"
          type="month"
          aria-label="Buwan"
          class="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm"
        />
        <select
          v-else
          v-model="year"
          aria-label="Taon"
          class="min-w-0 flex-1 rounded-xl bg-white p-3 shadow-sm"
        >
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
        <button
          class="rounded-xl bg-white px-4 text-xl font-bold shadow-sm transition active:scale-90"
          aria-label="Sumunod na period"
          @click="shift(1)"
        >
          ›
        </button>
      </div>

      <section
        :key="report.label"
        class="summary relative overflow-hidden rounded-3xl bg-gradient-to-br from-red to-wine p-5 text-white shadow-lg"
      >
        <span class="blob" aria-hidden="true"></span>
        <div class="relative">
          <p class="text-sm text-white/70">{{ report.label }}</p>
          <p class="mt-2">Total na benta</p>
          <p class="text-4xl font-extrabold tabular-nums">
            {{ peso(report.revenue) }}
          </p>
          <div class="mt-4 grid grid-cols-2 gap-2 text-sm">
            <p class="rounded-2xl bg-white/15 p-3">
              Nabenta<strong class="block text-lg">{{ report.units }}</strong>
            </p>
            <p class="rounded-2xl bg-white/15 p-3">
              Tubo ({{ margin }}%)<strong class="block text-lg">{{
                peso(report.profit)
              }}</strong>
            </p>
          </div>
          <p class="mt-3 text-sm">
            Natirang piraso sa dulo ng period:
            <strong>{{ report.left }}</strong>
          </p>
          <button
            class="mt-4 w-full rounded-xl bg-white py-2.5 font-semibold text-red transition active:scale-95"
            @click="copyReport"
          >
            Copy report
          </button>
        </div>
      </section>
    </div>

    <div class="min-w-0 space-y-3">
      <div class="flex gap-2">
        <button
          v-for="(label, key) in {
            best: `Mabenta (${report.best.length})`,
            none: `Hindi nabenta (${report.none.length})`,
          }"
          :key="key"
          class="flex-1 rounded-full border-2 py-2 font-semibold transition active:scale-95"
          :class="
            view === key
              ? 'border-red bg-white text-navy'
              : 'border-transparent text-slate-400'
          "
          :aria-pressed="view === key"
          @click="view = key"
        >
          {{ label }}
        </button>
      </div>

      <p
        v-if="!report[view].length"
        class="rounded-2xl bg-white p-8 text-center text-slate-600"
      >
        {{
          view === "best"
            ? "Wala pang naitalang benta sa period na ito."
            : "Nabenta lahat ng product."
        }}
      </p>

      <TransitionGroup name="row" tag="div" class="space-y-2">
        <button
          v-for="(p, i) in report[view]"
          :key="p.id"
          class="row flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left"
          @click="$emit('open', p)"
        >
          <span
            v-if="view === 'best'"
            class="grid h-9 w-9 shrink-0 place-items-center rounded-full font-extrabold"
            :class="i < 3 ? 'bg-red text-white' : 'bg-slate-100 text-slate-600'"
            >{{ i + 1 }}</span
          >
          <span
            v-else
            class="h-9 w-9 shrink-0 rounded-lg"
            :style="{ background: swatch(p.category) }"
          ></span>
          <span class="min-w-0 flex-1">
            <span class="flex justify-between gap-3">
              <span class="truncate font-semibold text-navy"
                >{{ p.color_name }}
                <small class="text-slate-500">{{ p.color_code }}</small></span
              >
              <span class="shrink-0 text-sm font-semibold">{{
                view === "best" ? `${p.sold} nabenta` : `${p.stock} natira`
              }}</span>
            </span>
            <span
              v-if="view === 'best'"
              class="mt-2 block h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <span
                class="bar block h-full rounded-full"
                :style="{
                  width: (p.sold / report.top) * 100 + '%',
                  background: swatch(p.category),
                }"
              ></span>
            </span>
          </span>
        </button>
      </TransitionGroup>
    </div>
  </div>
</template>

<style scoped>
.summary {
  animation: rise 0.35s ease-out;
}
.blob {
  position: absolute;
  top: -4rem;
  right: -3rem;
  width: 11rem;
  height: 11rem;
  border-radius: 45% 55% 60% 40% / 50% 40% 60% 50%;
  background: rgb(255 255 255 / 0.1);
}
.row {
  transition:
    transform 0.2s,
    box-shadow 0.2s,
    opacity 0.3s;
}
.row:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgb(0 0 0 / 0.1);
}
.row-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.bar {
  animation: grow 0.7s ease-out;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
@keyframes grow {
  from {
    width: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
