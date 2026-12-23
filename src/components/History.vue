<script setup>
import { ref, computed } from "vue";
import { supabase } from "../lib/supabase";
import { products, moves, loadAll, peso } from "../lib/store";

const limit = ref(30);
const busy = ref(false);
const error = ref("");

const byId = computed(() =>
  Object.fromEntries(products.value.map((p) => [p.id, p])),
);
const undone = computed(
  () =>
    new Set(
      moves.value
        .filter((m) => m.note?.startsWith("undo:"))
        .map((m) => m.note.slice(5)),
    ),
);
const list = computed(() => [...moves.value].reverse());

function label(m) {
  if (m.note?.startsWith("undo:")) return "In-undo";
  if (m.kind === "sale") return m.quantity < 0 ? "Benta" : "Isinauli";
  return m.kind === "in" ? "Dumating" : "Itinama ang bilang";
}
const when = (d) =>
  new Date(d).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// Hindi binubura ang record: nagdadagdag ng kabaligtaran nito
async function undo(m) {
  busy.value = true;
  error.value = "";
  const { error: err } = await supabase
    .from("stock_movements")
    .insert({
      product_id: m.product_id,
      quantity: -m.quantity,
      kind: m.kind,
      note: "undo:" + m.id,
    });
  if (err)
    error.value =
      err.code === "23514"
        ? "Hindi ma-undo kasi magiging kulang ang stock."
        : "Hindi na-undo: " + err.message;
  else await loadAll();
  busy.value = false;
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-3">
    <p v-if="error" role="alert" class="text-red">{{ error }}</p>
    <p v-if="!list.length" class="text-slate-600">
      Wala pang record. Lalabas dito ang bawat benta at dating ng stock.
    </p>
    <article
      v-for="m in list.slice(0, limit)"
      :key="m.id"
      class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
    >
      <div class="min-w-0 flex-1">
        <p class="font-semibold">
          {{ byId[m.product_id]?.color_name }}
          <small class="text-slate-500">{{
            byId[m.product_id]?.color_code
          }}</small>
        </p>
        <p class="text-sm text-slate-500">
          {{ label(m) }}, {{ when(m.created_at) }}
        </p>
      </div>
      <div class="text-right">
        <p class="font-extrabold" :class="m.quantity < 0 ? 'text-red' : ''">
          {{ m.quantity > 0 ? "+" : "" }}{{ m.quantity }}
        </p>
        <p v-if="m.kind === 'sale'" class="text-sm text-slate-500">
          {{ peso(Math.abs(m.quantity) * m.price) }}
        </p>
      </div>
      <button
        v-if="!m.note && !undone.has(m.id)"
        :disabled="busy"
        class="rounded-lg border border-red px-3 py-2 text-sm font-semibold text-red disabled:opacity-50"
        @click="undo(m)"
      >
        Undo
      </button>
    </article>
    <button
      v-if="list.length > limit"
      class="w-full rounded-lg bg-white py-3 font-semibold"
      @click="limit += 30"
    >
      Ipakita pa
    </button>
  </div>
</template>
