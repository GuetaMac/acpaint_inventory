<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { supabase } from "../lib/supabase";
import { products, loadAll, loading, loadError } from "../lib/store";
import { toast, showError, confirmAction } from "../lib/alerts";
import { startTour } from "../lib/tour";
import Overview from "../components/Overview.vue";
import Products from "../components/Products.vue";
import Report from "../components/Report.vue";
import History from "../components/History.vue";
import ProductModal from "../components/ProductModal.vue";

const router = useRouter();
const tabs = {
  home: ["Home", Overview],
  products: ["Product", Products],
  history: ["History", History],
  report: ["Report", Report],
};
const tab = ref("home");
const selected = ref(null); // {} = bagong product

let tour;
let alive = true;
function tutorial() {
  selected.value = null;
  tour = startTour(tab, selected, products.value);
}

async function signOut() {
  if (!(await confirmAction("Mag-log out?"))) return;
  const { error } = await supabase.auth.signOut();
  if (error) return showError(error.message);
  router.replace("/login");
  toast("Naka-log out ka na");
}

onMounted(async () => {
  await loadAll();
  // kusang lalabas ang tutorial sa unang beses lang
  if (!alive || loadError.value) return;
  try {
    if (localStorage.getItem("tour-done")) return;
    localStorage.setItem("tour-done", "1");
  } catch {
    return;
  }
  tutorial();
});
onUnmounted(() => {
  alive = false;
  tour?.destroy();
});
</script>

<template>
  <div class="min-h-dvh pb-24 md:pb-8 md:pl-60">
    <aside
      class="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-red/10 bg-white p-4 md:flex"
    >
      <img src="/logo.png" alt="AC Paint Center" class="mx-auto mb-6 w-44" />
      <button
        v-for="([label], key) in tabs"
        :key="key"
        :data-tour="'tab-' + key"
        class="mb-1 rounded-xl px-4 py-3 text-left font-semibold transition active:scale-95"
        :class="
          tab === key
            ? 'bg-red text-white shadow-md'
            : 'text-slate-600 hover:bg-primer'
        "
        @click="tab = key"
      >
        {{ label }}
      </button>
      <button
        data-tour="help"
        class="mt-auto rounded-xl px-4 py-2 text-left text-sm font-semibold text-red hover:bg-primer"
        @click="tutorial"
      >
        Tutorial
      </button>
      <button
        class="rounded-xl px-4 py-2 text-left text-sm text-slate-500 hover:bg-primer"
        @click="signOut"
      >
        Log out
      </button>
    </aside>

    <header
      class="mx-auto flex max-w-6xl items-center justify-between px-4 pt-5 md:px-8"
    >
      <div class="flex items-center gap-2">
        <img
          src="/apple-touch-icon.png"
          alt="AC Paint Center"
          class="h-10 w-10 rounded-lg md:hidden"
        />
        <h1 class="text-2xl font-extrabold">{{ tabs[tab][0] }}</h1>
      </div>
      <div class="flex gap-4 md:hidden">
        <button
          data-tour="help"
          class="text-sm font-semibold text-slate-600"
          @click="tutorial"
        >
          Tutorial
        </button>
        <button class="text-sm font-semibold text-red" @click="signOut">
          Log out
        </button>
      </div>
    </header>

    <main class="mx-auto max-w-6xl p-4 md:px-8">
      <p v-if="loadError" role="alert" class="mb-3 text-red">{{ loadError }}</p>
      <p v-if="loading">Naglo-load…</p>
      <component :is="tabs[tab][1]" v-else @open="selected = $event" />
    </main>

    <nav
      class="fixed inset-x-0 bottom-0 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <button
        v-for="([label], key) in tabs"
        :key="key"
        :data-tour="'tab-' + key"
        class="flex-1 border-t-4 py-4 font-semibold transition"
        :class="
          tab === key
            ? 'border-red text-red'
            : 'border-transparent text-slate-400'
        "
        @click="tab = key"
      >
        {{ label }}
      </button>
    </nav>

    <ProductModal
      v-if="selected"
      :product="selected"
      @close="selected = null"
    />
  </div>
</template>
