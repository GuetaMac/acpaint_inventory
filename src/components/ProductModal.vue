<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { supabase } from "../lib/supabase";
import { loadAll, peso, swatch } from "../lib/store";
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

// itinatago lang, para manatili ang history at report
async function removeProduct() {
  const left = Number(props.product.stock) || 0;
  const ok = await confirmAction(
    "I-delete ang product?",
    `${props.product.color_name} (${props.product.color_code}).` +
      (left > 0 ? ` May ${left} pa itong natira.` : ""),
  );
  if (!ok) return;
  run(
    supabase
      .from("products")
      .update({ archived: true })
      .eq("id", props.product.id),
    "Na-delete ang product",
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

const categories = [
  "White",
  "Neutrals",
  "Reds & Pinks",
  "Blues",
  "Greens",
  "Yellows",
  "Oranges",
  "Grays & Black",
  "Browns",
];

// ipakita agad kung magiging ilan ang stock
const after = computed(() => {
  const n = Number(qty.value) || 0;
  const stock = Number(props.product.stock) || 0;
  if (type.value === "count") return n;
  return type.value === "sale" ? stock - n : stock + n;
});
const short = computed(() => after.value < 0);
const profit = computed(
  () => (Number(form.value.price) || 0) - (Number(form.value.capital) || 0),
);

const onKey = (e) => {
  if (
    e.key === "Escape" &&
    !document.querySelector(".swal2-container, .driver-active")
  )
    emit("close");
};
onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div
    class="backdrop fixed inset-0 z-10 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
    @click.self="emit('close')"
  >
    <div
      class="sheet max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl"
      role="dialog"
      aria-modal="true"
    >
      <div
        class="h-3 transition-colors"
        :style="{ background: swatch(form.category) }"
        aria-hidden="true"
      ></div>
      <div class="p-5">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <span
              class="h-12 w-12 shrink-0 rounded-xl shadow-inner"
              :style="{ background: swatch(form.category) }"
              aria-hidden="true"
            ></span>
            <div class="min-w-0">
              <h2 class="truncate text-xl font-extrabold text-navy">
                {{ isNew ? "Add product" : product.color_name }}
              </h2>
              <p v-if="!isNew" class="text-sm text-slate-500">
                {{ product.color_code }}, {{ peso(product.price) }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-semibold hover:bg-slate-200"
            @click="emit('close')"
          >
            Isara
          </button>
        </div>

        <div
          v-if="!isNew"
          class="my-4 flex gap-1 rounded-full bg-slate-100 p-1"
        >
          <button
            v-for="(label, key) in { stock: 'Stock', details: 'Detalye' }"
            :key="key"
            :data-tour="'view-' + key"
            type="button"
            class="flex-1 rounded-full py-1.5 font-semibold transition"
            :class="
              view === key ? 'bg-red text-white shadow' : 'text-slate-600'
            "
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
          class="space-y-4"
          @submit.prevent="saveStock"
        >
          <div data-tour="preview" class="grid grid-cols-2 gap-2 text-center">
            <p class="rounded-xl bg-slate-100 p-3 text-sm text-slate-500">
              Natira ngayon
              <strong class="block text-3xl tabular-nums text-navy">{{
                product.stock
              }}</strong>
            </p>
            <p
              class="rounded-xl p-3 text-sm transition-colors"
              :class="
                short ? 'bg-red/10 text-red' : 'bg-green-100 text-green-800'
              "
            >
              Magiging
              <strong class="block text-3xl tabular-nums">{{ after }}</strong>
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="(label, key) in main"
              :key="key"
              :data-tour="'choose-' + key"
              type="button"
              class="rounded-xl border-2 py-4 text-lg font-semibold transition active:scale-95"
              :class="
                type === key
                  ? 'border-red bg-red text-white shadow-md'
                  : 'border-slate-200 bg-white'
              "
              :aria-pressed="type === key"
              @click="choose(key)"
            >
              {{ label }}
            </button>
          </div>

          <div data-tour="qty">
            <label for="qty" class="block font-semibold">{{
              questions[type]
            }}</label>
            <div class="mt-1 flex gap-2">
              <button
                type="button"
                class="w-14 rounded-xl bg-primer text-2xl transition active:scale-90"
                aria-label="Bawasan"
                @click="step(-1)"
              >
                −
              </button>
              <input
                id="qty"
                v-model.number="qty"
                type="number"
                min="0"
                step="1"
                required
                class="min-w-0 flex-1 rounded-xl border-2 border-slate-200 p-3 text-center text-3xl font-extrabold outline-none focus:border-red"
              />
              <button
                type="button"
                class="w-14 rounded-xl bg-primer text-2xl transition active:scale-90"
                aria-label="Dagdagan"
                @click="step(1)"
              >
                +
              </button>
            </div>
            <div v-if="type !== 'count'" class="mt-2 flex gap-2">
              <button
                v-for="n in [1, 2, 5, 10]"
                :key="n"
                type="button"
                class="flex-1 rounded-full border py-1 text-sm font-semibold transition active:scale-95"
                :class="qty === n ? 'border-red text-red' : 'border-slate-200'"
                @click="qty = n"
              >
                {{ n }}
              </button>
            </div>
          </div>

          <p
            v-if="type === 'sale'"
            class="rounded-xl bg-navy p-3 text-center text-white"
          >
            Babayaran
            <strong class="block text-2xl">{{
              peso((qty || 0) * product.price)
            }}</strong>
          </p>
          <p v-if="short" role="alert" class="text-red">Kulang ang stock.</p>
          <p v-if="error" role="alert" class="text-red">{{ error }}</p>
          <button
            data-tour="save"
            :disabled="saving || short"
            class="w-full rounded-xl bg-red py-3 font-semibold text-white transition active:scale-95 disabled:opacity-50"
          >
            {{ saving ? "Sine-save…" : saveLabels[type] }}
          </button>
          <button
            type="button"
            class="w-full text-sm text-slate-500 underline"
            data-tour="more"
            :aria-expanded="more"
            @click="more = !more"
          >
            Nagkamali o may nagsauli?
          </button>
          <div v-if="more" class="grid grid-cols-2 gap-2">
            <button
              v-for="(label, key) in other"
              :key="key"
              type="button"
              class="rounded-xl py-2 text-sm font-semibold transition active:scale-95"
              :class="type === key ? 'bg-red text-white' : 'bg-primer'"
              @click="choose(key)"
            >
              {{ label }}
            </button>
          </div>
        </form>

        <form v-else class="mt-4 space-y-4" @submit.prevent="saveDetails">
          <div class="grid grid-cols-2 gap-3">
            <label
              v-for="[key, label, kind] in fields"
              :key="key"
              class="block text-sm font-semibold text-navy"
              :class="{
                'col-span-2': key === 'color_name' || key === 'reorder_level',
              }"
            >
              {{ label }}
              <input
                v-model="form[key]"
                :type="kind || 'text'"
                :list="key === 'category' ? 'category-list' : undefined"
                required
                min="0"
                :step="key === 'reorder_level' ? 1 : 0.01"
                class="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-base font-normal outline-none transition focus:border-red"
              />
            </label>
          </div>
          <datalist id="category-list">
            <option v-for="c in categories" :key="c" :value="c"></option>
          </datalist>
          <p
            class="rounded-xl p-3 text-sm"
            :class="
              profit < 0 ? 'bg-red/10 text-red' : 'bg-green-100 text-green-800'
            "
          >
            {{ profit < 0 ? "Lugi" : "Tubo" }} bawat piraso:
            <strong>{{ peso(Math.abs(profit)) }}</strong>
          </p>
          <p v-if="error" role="alert" class="text-red">{{ error }}</p>
          <button
            :disabled="saving"
            class="w-full rounded-xl bg-red py-3 font-semibold text-white transition active:scale-95 disabled:opacity-60"
          >
            {{ saving ? "Sine-save…" : "Save product" }}
          </button>
          <button
            v-if="!isNew"
            data-tour="delete"
            type="button"
            :disabled="saving"
            class="w-full rounded-xl border-2 border-red py-3 font-semibold text-red transition active:scale-95 disabled:opacity-60"
            @click="removeProduct"
          >
            Delete product
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  animation: fade 0.2s ease-out;
}
.sheet {
  animation: up 0.3s ease-out;
}
@keyframes fade {
  from {
    opacity: 0;
  }
}
@keyframes up {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
