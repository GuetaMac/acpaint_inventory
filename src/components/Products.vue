<script setup>
import { ref, computed } from "vue";
import { products, peso, swatch } from "../lib/store";

defineEmits(["open"]);
const search = ref("");
const filter = ref("all");
const filters = {
  all: ["Lahat", () => true],
  low: ["Paubos", (p) => p.stock > 0 && p.stock <= p.reorder_level],
  out: ["Ubos", (p) => p.stock === 0],
};

const list = computed(() => {
  const q = search.value.trim().toLowerCase();
  return products.value.filter(
    (p) =>
      filters[filter.value][1](p) &&
      [p.color_code, p.color_name, p.category, p.brand]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
});
</script>

<template>
  <div>
    <input
      v-model="search"
      type="search"
      placeholder="Hanapin ang kulay o code"
      class="w-full rounded-xl bg-white px-4 py-3"
    />
    <div class="mt-3 flex items-center gap-2">
      <button
        v-for="([label], key) in filters"
        :key="key"
        class="rounded-full px-4 py-1.5 text-sm font-semibold"
        :class="filter === key ? 'bg-red text-white' : 'bg-white'"
        @click="filter = key"
      >
        {{ label }}
      </button>
      <button
        class="ml-auto rounded-full bg-red px-4 py-2 text-sm font-semibold text-white"
        @click="$emit('open', {})"
      >
        Add product
      </button>
    </div>
    <p class="my-3 text-sm text-slate-500">
      Pindutin ang kulay para mag-record ng benta o stock.
    </p>
    <p v-if="!list.length" class="text-slate-600">Walang nakita.</p>
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="p in list"
        :key="p.id"
        class="flex w-full border border-slate-200 transition hover:border-red hover:shadow-md items-center gap-3 rounded-xl bg-white p-3 text-left"
        @click="$emit('open', p)"
      >
        <span
          class="h-12 w-12 shrink-0 rounded-lg"
          :style="{ background: swatch(p.category) }"
        ></span>
        <span class="min-w-0 flex-1">
          <span class="block font-semibold text-navy">{{ p.color_name }}</span>
          <span class="text-sm text-slate-500"
            >{{ p.color_code }}, {{ peso(p.price) }}</span
          >
        </span>
        <span
          class="text-center"
          :class="p.stock <= p.reorder_level ? 'text-red' : 'text-navy'"
        >
          <strong class="block text-xl">{{ p.stock }}</strong
          ><small>natira</small>
        </span>
      </button>
    </div>
  </div>
</template>
