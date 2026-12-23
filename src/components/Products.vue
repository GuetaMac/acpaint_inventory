<script setup>
import { ref, computed } from "vue";
import { products, peso, swatch } from "../lib/store";

defineEmits(["open"]);
const search = ref("");
const filter = ref("all");
const category = ref("");
const sort = ref("code");
const filters = {
  all: ["Lahat", () => true],
  low: ["Paubos", (p) => p.stock > 0 && p.stock <= p.reorder_level],
  out: ["Ubos", (p) => p.stock === 0],
};
const sorts = {
  code: [
    "Code",
    (a, b) =>
      String(a.color_code).localeCompare(String(b.color_code), undefined, {
        numeric: true,
      }),
  ],
  name: [
    "Pangalan",
    (a, b) => String(a.color_name).localeCompare(String(b.color_name)),
  ],
  stock: ["Pinakakaunti", (a, b) => a.stock - b.stock],
};

const categories = computed(() =>
  [...new Set(products.value.map((p) => p.category).filter(Boolean))].sort(),
);
const counts = computed(() =>
  Object.fromEntries(
    Object.entries(filters).map(([key, [, test]]) => [
      key,
      products.value.filter(test).length,
    ]),
  ),
);

const list = computed(() => {
  const q = search.value.trim().toLowerCase();
  return products.value
    .filter(
      (p) =>
        filters[filter.value][1](p) &&
        (!category.value || p.category === category.value) &&
        [p.color_code, p.color_name, p.category, p.brand]
          .join(" ")
          .toLowerCase()
          .includes(q),
    )
    .sort(sorts[sort.value][1]);
});

// haba ng stock bar: puno kapag 3x na ng reorder level
const level = (p) =>
  Math.min(100, (p.stock / Math.max(1, p.reorder_level * 3)) * 100);
const isLow = (p) => p.stock > 0 && p.stock <= p.reorder_level;

function reset() {
  search.value = "";
  filter.value = "all";
  category.value = "";
}
</script>

<template>
  <div class="space-y-3">
    <div class="relative" data-tour="search">
      <input
        v-model="search"
        type="text"
        aria-label="Hanapin ang kulay o code"
        placeholder="Hanapin ang kulay o code"
        class="w-full rounded-2xl border-2 border-transparent bg-white py-3 pl-4 pr-20 shadow-sm outline-none transition focus:border-red"
        @keydown.esc="search = ''"
      />
      <button
        v-if="search"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-red"
        @click="search = ''"
      >
        Burahin
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        v-for="([label], key) in filters"
        :key="key"
        class="rounded-full px-4 py-1.5 text-sm font-semibold transition active:scale-95"
        :class="
          filter === key
            ? 'bg-red text-white shadow-md'
            : 'bg-white hover:bg-slate-100'
        "
        :aria-pressed="filter === key"
        @click="filter = key"
      >
        {{ label }} <span class="opacity-70">{{ counts[key] }}</span>
      </button>
      <button
        class="ml-auto rounded-full bg-red px-5 py-2 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
        data-tour="add"
        @click="$emit('open', {})"
      >
        Add product
      </button>
    </div>

    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        v-for="c in ['', ...categories]"
        :key="c"
        class="flex shrink-0 items-center gap-2 rounded-full border-2 bg-white px-3 py-1 text-sm transition active:scale-95"
        :class="
          category === c ? 'border-red font-semibold' : 'border-transparent'
        "
        :aria-pressed="category === c"
        @click="category = c"
      >
        <span
          v-if="c"
          class="h-3 w-3 rounded-full"
          :style="{ background: swatch(c) }"
        ></span>
        {{ c || "Lahat ng kulay" }}
      </button>
    </div>

    <div class="flex items-center justify-between gap-3 text-sm text-slate-500">
      <p aria-live="polite">{{ list.length }} na product</p>
      <label class="flex items-center gap-2">
        Ayusin ayon sa
        <select
          v-model="sort"
          class="rounded-lg bg-white px-2 py-1 font-semibold text-navy"
        >
          <option v-for="([label], key) in sorts" :key="key" :value="key">
            {{ label }}
          </option>
        </select>
      </label>
    </div>
    <p class="text-sm text-slate-500">
      Pindutin ang kulay para mag-record ng benta o stock.
    </p>

    <div v-if="!list.length" class="rounded-2xl bg-white p-8 text-center">
      <p class="font-semibold text-navy">Walang nakita.</p>
      <button class="mt-2 text-sm text-red underline" @click="reset">
        I-reset ang filter
      </button>
    </div>

    <TransitionGroup
      name="card"
      tag="div"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <button
        v-for="p in list"
        :key="p.id"
        class="card group w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-left"
        @click="$emit('open', p)"
      >
        <span class="flex items-center gap-3 p-3">
          <span
            class="h-14 w-14 shrink-0 rounded-xl shadow-inner transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
            :style="{ background: swatch(p.category) }"
          ></span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-semibold text-navy">{{
              p.color_name
            }}</span>
            <span class="block text-sm text-slate-500">{{ p.color_code }}</span>
            <span class="block font-bold text-navy">{{ peso(p.price) }}</span>
          </span>
          <span
            class="text-center"
            :class="p.stock <= p.reorder_level ? 'text-red' : 'text-navy'"
          >
            <strong class="block text-2xl tabular-nums">{{ p.stock }}</strong>
            <small>{{
              p.stock === 0 ? "ubos" : isLow(p) ? "paubos" : "natira"
            }}</small>
          </span>
        </span>
        <span class="block h-1.5 bg-slate-100">
          <span
            class="block h-full transition-all duration-500"
            :class="p.stock <= p.reorder_level ? 'bg-red' : 'bg-green-600'"
            :style="{ width: level(p) + '%' }"
          ></span>
        </span>
      </button>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.card {
  transition:
    transform 0.25s,
    box-shadow 0.25s,
    opacity 0.25s;
}
.card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 22px rgb(0 0 0 / 0.12);
}
.card:active {
  transform: scale(0.98);
}
.card-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}
</style>
