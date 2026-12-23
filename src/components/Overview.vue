<script setup>
import { ref, computed } from "vue";
import { products, salesBetween, sum, peso } from "../lib/store";

defineEmits(["open"]);

const value = computed(() => ({
  units: sum(products.value, (p) => p.stock),
  capital: sum(products.value, (p) => p.stock * p.capital),
  retail: sum(products.value, (p) => p.stock * p.price),
}));
// Ikinukumpara sa parehong bilang ng araw ng nakaraang buwan, para patas
const insights = computed(() => {
  const now = new Date();
  const y = now.getFullYear(),
    m = now.getMonth(),
    d = now.getDate();
  const tomorrow = new Date(y, m, d + 1);
  const month = salesBetween(new Date(y, m, 1), tomorrow);
  const sameDay = Math.min(d, new Date(y, m, 0).getDate());
  const before = salesBetween(
    new Date(y, m - 1, 1),
    new Date(y, m - 1, sameDay + 1),
  );

  const days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(y, m, d - 6 + i);
    return {
      name: start.toLocaleDateString("en-PH", { weekday: "short" }),
      amount: salesBetween(start, new Date(y, m, d - 5 + i)).revenue,
    };
  });

  const sold = {};
  for (const x of month.list)
    sold[x.product_id] = (sold[x.product_id] || 0) - x.quantity;
  const top = products.value
    .map((p) => ({ ...p, sold: sold[p.id] || 0 }))
    .filter((p) => p.sold > 0)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 5);

  const recent = salesBetween(new Date(y, m, d - 29), tomorrow).list;
  const soldRecently = new Set(recent.map((x) => x.product_id));

  return {
    today: days[6].amount,
    month,
    difference: month.revenue - before.revenue,
    hasBefore: before.list.length > 0,
    days,
    max: Math.max(1, ...days.map((x) => x.amount)),
    top,
    soldRecently,
  };
});
const low = computed(() =>
  products.value.filter((p) => p.stock <= p.reorder_level),
);
const urgent = computed(() =>
  low.value.filter((p) => insights.value.soldRecently.has(p.id)),
);

const copied = ref("");
async function copyOrder() {
  const text =
    "Oorderin:\n" +
    low.value
      .map(
        (p) =>
          `${p.color_code} ${p.color_name} (${p.size}), natira: ${p.stock}`,
      )
      .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    copied.value = "Na-copy na. I-paste sa Messenger o text.";
  } catch {
    copied.value = "Hindi ma-copy sa browser na ito.";
  }
}
</script>

<template>
  <div class="space-y-4">
    <section
      class="rounded-3xl bg-gradient-to-br from-red to-wine p-6 text-white shadow-lg shadow-red/20 lg:flex lg:items-end lg:justify-between lg:p-8"
    >
      <div>
        <p class="text-white/80">Halaga ng laman ng tindahan</p>
        <p class="mt-1 text-4xl font-extrabold sm:text-5xl">
          {{ peso(value.retail) }}
        </p>
        <p class="mt-1 text-sm text-white/70">
          {{ value.units }} natirang piraso
        </p>
      </div>
      <div class="mt-5 grid grid-cols-2 gap-3 lg:mt-0">
        <p class="rounded-2xl bg-white/15 px-4 py-3 text-sm">
          Puhunan<strong class="block text-lg">{{
            peso(value.capital)
          }}</strong>
        </p>
        <p class="rounded-2xl bg-white/15 px-4 py-3 text-sm">
          Posibleng tubo<strong class="block text-lg">{{
            peso(value.retail - value.capital)
          }}</strong>
        </p>
      </div>
    </section>

    <div class="grid grid-cols-2 gap-3 md:grid-cols-3">
      <div
        v-for="[label, amount] in [
          ['Benta ngayong araw', insights.today],
          ['Benta ngayong buwan', insights.month.revenue],
          ['Tubo ngayong buwan', insights.month.profit],
        ]"
        :key="label"
        class="rounded-xl bg-white p-4 last:col-span-2 md:last:col-span-1"
      >
        <p class="text-sm text-slate-500">{{ label }}</p>
        <p class="mt-1 text-2xl font-extrabold">{{ peso(amount) }}</p>
      </div>
    </div>
    <p v-if="insights.hasBefore" class="text-sm">
      Benta:
      <strong :class="insights.difference < 0 ? 'text-red' : 'text-green-700'"
        >{{ insights.difference < 0 ? "▼ mas mababa" : "▲ mas mataas" }} ng
        {{ peso(Math.abs(insights.difference)) }}</strong
      >
      kumpara sa parehong mga araw noong nakaraang buwan.
    </p>

    <div class="grid items-start gap-4 lg:grid-cols-2">
      <section
        v-if="urgent.length"
        class="rounded-xl border-2 border-red bg-white p-4"
      >
        <h2 class="font-extrabold text-red">Unahing orderin</h2>
        <p class="text-sm text-slate-500">
          Paubos na at may bumili nitong huling 30 araw.
        </p>
        <button
          v-for="p in urgent"
          :key="p.id"
          class="flex w-full justify-between border-b border-slate-100 py-2 text-left"
          @click="$emit('open', p)"
        >
          <span
            >{{ p.color_name }}
            <small class="text-slate-500">{{ p.color_code }}</small></span
          ><span>{{ p.stock }} natira</span>
        </button>
      </section>

      <section class="rounded-xl bg-white p-4">
        <h2 class="font-extrabold">Benta sa huling 7 araw</h2>
        <div class="mt-3 flex h-40 items-end gap-2">
          <div
            v-for="(x, i) in insights.days"
            :key="i"
            class="flex h-full flex-1 flex-col justify-end text-center"
          >
            <span class="text-[10px]">{{
              x.amount ? Math.round(x.amount).toLocaleString("en-PH") : ""
            }}</span>
            <span
              class="mx-auto w-full max-w-10 rounded-t bg-red"
              :style="{ height: (x.amount / insights.max) * 75 + '%' }"
            ></span>
            <span class="border-t border-slate-300 text-xs text-slate-500">{{
              x.name
            }}</span>
          </div>
        </div>
      </section>

      <section class="rounded-xl bg-white p-4">
        <h2 class="font-extrabold">Pinakamabenta ngayong buwan</h2>
        <p v-if="!insights.top.length" class="mt-2 text-sm text-slate-500">
          Wala pang benta ngayong buwan.
        </p>
        <button
          v-for="(p, i) in insights.top"
          :key="p.id"
          class="flex w-full justify-between border-b border-slate-100 py-2 text-left"
          @click="$emit('open', p)"
        >
          <span
            >{{ i + 1 }}. {{ p.color_name }}
            <small class="text-slate-500">{{ p.color_code }}</small></span
          ><strong>{{ p.sold }}</strong>
        </button>
      </section>

      <details class="rounded-xl bg-white p-4">
        <summary class="font-extrabold text-red">
          Paubos o ubos na ({{ low.length }})
        </summary>
        <button
          v-if="low.length"
          class="my-3 w-full rounded-lg bg-red py-3 font-semibold text-white"
          @click="copyOrder"
        >
          Copy listahan ng oorderin
        </button>
        <p v-if="copied" role="status" class="text-sm">{{ copied }}</p>
        <button
          v-for="p in low"
          :key="p.id"
          class="flex w-full justify-between border-b border-slate-100 py-3 text-left"
          @click="$emit('open', p)"
        >
          <span
            >{{ p.color_name }}
            <small class="text-slate-500">{{ p.color_code }}</small></span
          >
          <span>{{ p.stock }}</span>
        </button>
      </details>
    </div>
  </div>
</template>
