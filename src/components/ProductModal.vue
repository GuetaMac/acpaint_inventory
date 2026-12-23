<script setup>
import { ref } from "vue";
import { supabase } from "../lib/supabase";
import { loadAll, peso } from "../lib/store";
import { toast, showError, confirmAction } from "../lib/alerts";

const props = defineProps({ product: { type: Object, required: true } });
const emit = defineEmits(["close"]);

const isNew = !props.product.id;
const form = ref({
  brand: "",
  color_code: "",
  color_name: "",
  category: "",
  size: "Gallon",
  capital: null,
  price: null,
  reorder_level: 0,
  ...props.product,
});
const view = ref(isNew ? "details" : "stock");
const type = ref("sale");
const qty = ref(1);
const more = ref(false);
const saving = ref(false);
const error = ref("");
const main = { sale: "May bumili", in: "May dumating" };
const other = { return: "May nagsauli", count: "Itama ang bilang" };
const questions = {
  sale: "Ilan ang binili?",
  in: "Ilan ang dumating?",
  return: "Ilan ang isinauli?",
  count: "Ilan talaga ang nasa tindahan?",
};
const saveLabels = {
  sale: "I-save ang benta",
  in: "I-save ang dumating",
  return: "I-save ang isinauli",
  count: "I-save ang bilang",
};

function choose(key) {
  type.value = key;
  qty.value = key === "count" ? props.product.stock : 1;
  error.value = "";
}
const step = (n) => {
  qty.value = Math.max(0, (Number(qty.value) || 0) + n);
};
const fields = [
  ["brand", "Brand"],
  ["color_code", "Color code"],
  ["color_name", "Color name"],
  ["category", "Category"],
  ["size", "Size"],
  ["capital", "Puhunan", "number"],
  ["price", "Presyo ng benta", "number"],
  ["reorder_level", "Paubos kapag umabot sa", "number"],
];

async function run(query, message) {
  saving.value = true;
  error.value = "";
  const { error: err } = await query;
  if (err) {
    saving.value = false;
    error.value =
      err.code === "23514"
        ? "Kulang ang stock o mali ang numero."
        : err.code === "23505"
          ? "May ganito nang product."
          : "Hindi na-save: " + err.message;
    showError(error.value);
    return;
  }
  await loadAll();
  emit("close");
  toast(message);
}

async function saveStock() {
  const n = qty.value;
  if (!Number.isInteger(n) || n < 0 || (n === 0 && type.value !== "count")) {
    error.value = "Maglagay ng tamang bilang.";
    return;
  }
  const quantity =
    type.value === "sale"
      ? -n
      : type.value === "count"
        ? n - props.product.stock
        : n;
  if (!quantity) {
    emit("close");
    toast("Walang nagbago sa bilang", "info");
    return;
  }

  // magtanong muna kapag itatama ang bilang
  if (type.value === "count") {
    const ok = await confirmAction(
      "Itama ang bilang?",
      `Mula ${props.product.stock} magiging ${n}.`,
    );
    if (!ok) return;
  }

  const messages = {
    sale: "Na-save ang benta",
    in: "Na-save ang dumating",
    return: "Na-save ang isinauli",
    count: "Naitama ang bilang",
  };

  run(
    supabase.from("stock_movements").insert({
      product_id: props.product.id,
      quantity,
      kind: type.value === "return" ? "sale" : type.value,
    }),
    messages[type.value],
  );
}

function saveDetails() {
  const row = Object.fromEntries(fields.map(([key]) => [key, form.value[key]]));
  const table = supabase.from("products");
  run(
    isNew ? table.insert(row) : table.update(row).eq("id", props.product.id),
    isNew ? "Nadagdag ang product" : "Na-update ang product",
  );
}
</script>

<template>
  <div
    class="fixed inset-0 z-10 flex items-end justify-center bg-black/50 sm:items-center"
    @click.self="emit('close')"
  >
    <div
      class="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl"
    >
      <div class="flex justify-between gap-3">
        <h2 class="text-xl font-extrabold text-navy">
          {{ isNew ? "Add product" : product.color_name }}
        </h2>
        <button class="underline" @click="emit('close')">Isara</button>
      </div>
      <div v-if="!isNew" class="my-3 flex gap-2">
        <button
          v-for="(label, key) in { stock: 'Stock', details: 'Detalye' }"
          :key="key"
          class="flex-1 rounded-full py-1.5 font-semibold"
          :class="view === key ? 'bg-red text-white' : 'bg-primer'"
          @click="
            view = key;
            error = '';
          "
        >
          {{ label }}
        </button>
      </div>

      <form
        v-if="view === 'stock'"
        class="space-y-3"
        @submit.prevent="saveStock"
      >
        <p>
          Natira ngayon: <strong>{{ product.stock }}</strong>
        </p>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="(label, key) in main"
            :key="key"
            type="button"
            class="rounded-lg py-4 text-lg font-semibold"
            :class="type === key ? 'bg-red text-white' : 'bg-primer'"
            @click="choose(key)"
          >
            {{ label }}
          </button>
        </div>
        <label class="block font-semibold"
          >{{ questions[type] }}
          <span class="mt-1 flex gap-2">
            <button
              type="button"
              class="w-14 rounded-lg bg-primer text-2xl"
              aria-label="Bawasan"
              @click="step(-1)"
            >
              −
            </button>
            <input
              v-model.number="qty"
              type="number"
              min="0"
              step="1"
              required
              class="min-w-0 flex-1 rounded-lg border border-slate-300 p-3 text-center text-2xl"
            />
            <button
              type="button"
              class="w-14 rounded-lg bg-primer text-2xl"
              aria-label="Dagdagan"
              @click="step(1)"
            >
              +
            </button>
          </span>
        </label>
        <p v-if="type === 'sale'" class="text-center text-lg">
          Babayaran: <strong>{{ peso((qty || 0) * product.price) }}</strong>
        </p>
        <p v-if="error" role="alert" class="text-red">{{ error }}</p>
        <button
          :disabled="saving"
          class="w-full rounded-lg bg-red py-3 font-semibold text-white disabled:opacity-60"
        >
          {{ saving ? "Sine-save…" : saveLabels[type] }}
        </button>
        <button
          type="button"
          class="w-full text-sm text-slate-500 underline"
          @click="more = !more"
        >
          Nagkamali o may nagsauli?
        </button>
        <div v-if="more" class="grid grid-cols-2 gap-2">
          <button
            v-for="(label, key) in other"
            :key="key"
            type="button"
            class="rounded-lg py-2 text-sm font-semibold"
            :class="type === key ? 'bg-red text-white' : 'bg-primer'"
            @click="choose(key)"
          >
            {{ label }}
          </button>
        </div>
      </form>

      <form v-else class="mt-3 space-y-3" @submit.prevent="saveDetails">
        <label
          v-for="[key, label, kind] in fields"
          :key="key"
          class="block text-sm font-semibold"
        >
          {{ label }}
          <input
            v-model="form[key]"
            :type="kind || 'text'"
            required
            min="0"
            :step="key === 'reorder_level' ? 1 : 0.01"
            class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-normal"
          />
        </label>
        <p v-if="error" role="alert" class="text-red">{{ error }}</p>
        <button
          :disabled="saving"
          class="w-full rounded-lg bg-red py-3 font-semibold text-white disabled:opacity-60"
        >
          Save product
        </button>
      </form>
    </div>
  </div>
</template>
