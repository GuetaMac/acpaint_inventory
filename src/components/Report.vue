<script setup>
import { ref, computed } from "vue";
import { products, moves, salesBetween, sum, peso, swatch } from "../lib/store";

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
    left: sum(products.value, (p) => p.stock) - later,
    label: `${start.toLocaleDateString("en-PH", { dateStyle: "medium" })} hanggang ${new Date(end - 1).toLocaleDateString("en-PH", { dateStyle: "medium" })}`,
  };
});
</script>

<template>
  <div class="grid items-start gap-4 lg:grid-cols-[22rem_1fr]">
    <div class="min-w-0 space-y-4">
      <div class="flex gap-2">
        <button
          v-for="(label, key) in {
            week: 'Linggo',
            month: 'Buwan',
            year: 'Taon',
          }"
          :key="key"
          class="flex-1 rounded-full py-2 font-semibold"
          :class="mode === key ? 'bg-red text-white' : 'bg-white'"
          @click="mode = key"
        >
          {{ label }}
        </button>
      </div>
      <input
        v-if="mode === 'week'"
        v-model="day"
        type="date"
        aria-label="Pumili ng araw sa linggo"
        class="w-full rounded-xl bg-white p-3"
      />
      <input
        v-else-if="mode === 'month'"
        v-model="month"
        type="month"
        aria-label="Buwan"
        class="w-full rounded-xl bg-white p-3"
      />
      <select
        v-else
        v-model="year"
        aria-label="Taon"
        class="w-full rounded-xl bg-white p-3"
      >
        <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
      </select>

      <section
        class="rounded-2xl border-t-8 border-navy bg-red p-5 text-white shadow-lg"
      >
        <p class="text-sm text-white/70">{{ report.label }}</p>
        <p class="mt-2">Total na benta</p>
        <p class="text-4xl font-extrabold">{{ peso(report.revenue) }}</p>
        <p
          class="mt-3 flex justify-between border-t border-white/20 pt-3 text-sm"
        >
          <span
            >Nabenta: <strong>{{ report.units }}</strong></span
          ><span
            >Tubo:
            <strong class="text-white">{{ peso(report.profit) }}</strong></span
          >
        </p>
        <p class="mt-1 text-sm">
          Natirang piraso sa dulo ng period: <strong>{{ report.left }}</strong>
        </p>
      </section>
    </div>

    <div class="min-w-0 space-y-3">
      <div class="flex border-b border-slate-300">
        <button
          v-for="(label, key) in {
            best: `Mabenta (${report.best.length})`,
            none: `Hindi nabenta (${report.none.length})`,
          }"
          :key="key"
          class="flex-1 border-b-4 py-2 font-semibold"
          :class="
            view === key
              ? 'border-red text-navy'
              : 'border-transparent text-slate-400'
          "
          @click="view = key"
        >
          {{ label }}
        </button>
      </div>

      <p v-if="view === 'best' && !report.best.length" class="text-slate-600">
        Wala pang naitalang benta sa period na ito.
      </p>
      <button
        v-for="(p, i) in report[view]"
        :key="p.id"
        class="block w-full rounded-xl bg-white p-3 text-left"
        @click="$emit('open', p)"
      >
        <span class="flex justify-between gap-3">
          <span class="font-semibold text-navy"
            >{{ view === "best" ? `${i + 1}. ` : "" }}{{ p.color_name }}
            <small class="text-slate-500">{{ p.color_code }}</small></span
          >
          <span class="shrink-0 text-sm">{{
            view === "best" ? `${p.sold} nabenta` : `${p.stock} natira`
          }}</span>
        </span>
        <span
          v-if="view === 'best'"
          class="mt-2 block h-2 rounded-full"
          :style="{
            width: (p.sold / report.top) * 100 + '%',
            background: swatch(p.category),
          }"
        ></span>
      </button>
    </div>
  </div>
</template>
