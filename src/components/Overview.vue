<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { products, salesBetween, sum, peso, swatch } from "../lib/store";
import { toast, showError } from "../lib/alerts";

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
      date: start.toLocaleDateString("en-PH", {
        month: "long",
        day: "numeric",
      }),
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
    toast("Na-copy na ang listahan");
  } catch {
    showError("Hindi ma-copy sa browser na ito.");
  }
}

// umaakyat ang mga numero pagbukas
const progress = ref(0);
let frame;
onMounted(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    progress.value = 1;
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / 900));
    progress.value = 1 - (1 - t) ** 3;
    if (t < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
});
onUnmounted(() => cancelAnimationFrame(frame));
const count = (n) => peso(n * progress.value);

const picked = ref(6); // napiling araw sa chart
const tab = ref("top");
const cards = computed(() => [
  ["Benta ngayong araw", insights.value.today],
  ["Benta ngayong buwan", insights.value.month.revenue],
  ["Tubo ngayong buwan", insights.value.month.profit],
]);
const margin = computed(() =>
  value.value.retail
    ? Math.max(
        0,
        (value.value.retail - value.value.capital) / value.value.retail,
      ) * 100
    : 0,
);
const topMax = computed(() =>
  Math.max(1, ...insights.value.top.map((p) => p.sold)),
);
</script>

<template>
  <div class="space-y-4">
    <section
      class="rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-red to-wine p-6 text-white shadow-lg shadow-red/20 lg:p-8"
    >
      <span class="blob -right-10 -top-16 h-52 w-52" aria-hidden="true"></span>
      <span
        class="blob -bottom-20 left-1/3 h-40 w-40"
        aria-hidden="true"
      ></span>
      <div class="relative lg:flex lg:items-end lg:justify-between lg:gap-6">
        <div>
          <p class="text-white/80">Halaga ng laman ng tindahan</p>
          <p class="mt-1 text-4xl font-extrabold tabular-nums sm:text-5xl">
            {{ count(value.retail) }}
          </p>
          <p class="mt-1 text-sm text-white/70">
            {{ value.units }} natirang piraso
          </p>
        </div>
        <div class="mt-5 grid grid-cols-2 gap-3 lg:mt-0">
          <p class="rounded-2xl bg-white/15 px-4 py-3 text-sm">
            Puhunan<strong class="block text-lg tabular-nums">{{
              count(value.capital)
            }}</strong>
          </p>
          <p class="rounded-2xl bg-white/15 px-4 py-3 text-sm">
            Posibleng tubo<strong class="block text-lg tabular-nums">{{
              count(value.retail - value.capital)
            }}</strong>
          </p>
        </div>
      </div>
      <div class="relative mt-5">
        <div class="h-2 overflow-hidden rounded-full bg-white/20">
          <div
            class="h-full rounded-full bg-white"
            :style="{ width: margin * progress + '%' }"
          ></div>
        </div>
        <p class="mt-1 text-xs text-white/70">
          {{ Math.round(margin) }}% ng halaga ay posibleng tubo
        </p>
      </div>
    </section>

    <div class="grid grid-cols-2 gap-3 md:grid-cols-3">
      <div
        v-for="([label, amount], i) in cards"
        :key="label"
        class="rise lift rounded-2xl bg-white p-4 shadow-sm last:col-span-2 md:last:col-span-1"
        :style="{ animationDelay: 0.1 * (i + 1) + 's' }"
      >
        <p class="text-sm text-slate-500">{{ label }}</p>
        <p class="mt-1 text-2xl font-extrabold tabular-nums text-navy">
          {{ count(amount) }}
        </p>
      </div>
    </div>

    <p
      v-if="insights.hasBefore"
      class="rounded-full px-4 py-2 text-sm"
      :class="insights.difference < 0 ? 'bg-red/10' : 'bg-green-100'"
    >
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
        class="rise rounded-2xl border-2 border-red bg-white p-4 lg:col-span-2"
      >
        <h2 class="flex items-center gap-2 font-extrabold text-red">
          <span
            class="pulse h-2.5 w-2.5 rounded-full bg-red"
            aria-hidden="true"
          ></span>
          Unahing orderin
        </h2>
        <p class="text-sm text-slate-500">
          Paubos na at may bumili nitong huling 30 araw.
        </p>
        <div class="mt-3 flex gap-3 overflow-x-auto pb-2">
          <button
            v-for="p in urgent"
            :key="p.id"
            class="lift w-36 shrink-0 rounded-xl border border-slate-200 p-3 text-left"
            @click="$emit('open', p)"
          >
            <span
              class="block h-10 rounded-lg"
              :style="{ background: swatch(p.category) }"
            ></span>
            <span class="mt-2 block truncate font-semibold text-navy">{{
              p.color_name
            }}</span>
            <small class="text-slate-500">{{ p.color_code }}</small>
            <span class="block font-bold text-red">{{ p.stock }} natira</span>
          </button>
        </div>
      </section>

      <section class="rounded-2xl bg-white p-4 shadow-sm">
        <h2 class="font-extrabold text-navy">Benta sa huling 7 araw</h2>
        <p class="text-sm text-slate-500" aria-live="polite">
          {{ insights.days[picked].date }}:
          <strong class="text-navy">{{
            peso(insights.days[picked].amount)
          }}</strong>
        </p>
        <div class="mt-3 flex h-44 items-stretch gap-2">
          <button
            v-for="(x, i) in insights.days"
            :key="i"
            class="group flex flex-1 flex-col text-center"
            :aria-label="x.date + ', ' + peso(x.amount)"
            :aria-pressed="picked === i"
            @click="picked = i"
            @mouseenter="picked = i"
          >
            <span class="flex flex-1 items-end justify-center">
              <span
                class="w-full max-w-10 rounded-t-lg transition-colors"
                :class="
                  picked === i ? 'bg-red' : 'bg-red/30 group-hover:bg-red/60'
                "
                :style="{
                  height:
                    Math.max(2, (x.amount / insights.max) * 100 * progress) +
                    '%',
                }"
              ></span>
            </span>
            <span
              class="border-t border-slate-300 pt-1 text-xs"
              :class="picked === i ? 'font-bold text-navy' : 'text-slate-500'"
              >{{ x.name }}</span
            >
          </button>
        </div>
      </section>

      <section class="rounded-2xl bg-white p-4 shadow-sm">
        <div class="flex gap-2">
          <button
            v-for="(label, key) in {
              top: 'Pinakamabenta',
              low: `Paubos (${low.length})`,
            }"
            :key="key"
            class="flex-1 rounded-full py-2 text-sm font-semibold transition"
            :class="tab === key ? 'bg-red text-white' : 'bg-slate-100'"
            :aria-pressed="tab === key"
            @click="tab = key"
          >
            {{ label }}
          </button>
        </div>

        <div v-if="tab === 'top'" class="mt-3">
          <p v-if="!insights.top.length" class="text-sm text-slate-500">
            Wala pang benta ngayong buwan.
          </p>
          <button
            v-for="(p, i) in insights.top"
            :key="p.id"
            class="block w-full rounded-lg p-2 text-left hover:bg-slate-50"
            @click="$emit('open', p)"
          >
            <span class="flex justify-between gap-2">
              <span
                >{{ i + 1 + "." }} {{ p.color_name }}
                <small class="text-slate-500">{{ p.color_code }}</small></span
              ><strong>{{ p.sold }}</strong>
            </span>
            <span
              class="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <span
                class="block h-full rounded-full"
                :style="{
                  width: (p.sold / topMax) * 100 * progress + '%',
                  background: swatch(p.category),
                }"
              ></span>
            </span>
          </button>
        </div>

        <div v-else class="mt-3">
          <p v-if="!low.length" class="text-sm text-slate-500">
            Walang paubos. Ayos!
          </p>
          <button
            v-else
            class="lift mb-2 w-full rounded-lg bg-red py-3 font-semibold text-white"
            @click="copyOrder"
          >
            Copy listahan ng oorderin
          </button>
          <div class="max-h-72 overflow-y-auto">
            <button
              v-for="p in low"
              :key="p.id"
              class="flex w-full items-center gap-3 border-b border-slate-100 py-2 text-left hover:bg-slate-50"
              @click="$emit('open', p)"
            >
              <span
                class="h-8 w-8 shrink-0 rounded-lg"
                :style="{ background: swatch(p.category) }"
              ></span>
              <span class="min-w-0 flex-1"
                >{{ p.color_name }}
                <small class="text-slate-500">{{ p.color_code }}</small></span
              >
              <span
                class="rounded-full px-3 py-0.5 text-sm font-bold"
                :class="
                  p.stock === 0
                    ? 'bg-red text-white'
                    : 'bg-amber-100 text-amber-800'
                "
                >{{ p.stock === 0 ? "Ubos" : p.stock }}</span
              >
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.rise {
  animation: rise 0.5s ease-out backwards;
}
.lift {
  transition:
    transform 0.2s,
    box-shadow 0.2s;
}
.lift:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 20px rgb(0 0 0 / 0.1);
}
.blob {
  position: absolute;
  border-radius: 45% 55% 60% 40% / 50% 40% 60% 50%;
  background: rgb(255 255 255 / 0.1);
  animation: spin 18s linear infinite;
}
.pulse {
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes pulse {
  50% {
    opacity: 0.3;
    transform: scale(1.5);
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
