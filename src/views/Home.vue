<script setup>
import { ref, onMounted } from "vue";
import { supabase } from "../lib/supabase";
import { loadAll, loading, loadError } from "../lib/store";
import Overview from "../components/Overview.vue";
import Products from "../components/Products.vue";
import Report from "../components/Report.vue";
import History from "../components/History.vue";
import ProductModal from "../components/ProductModal.vue";

const tabs = {
  home: ["Home", Overview],
  products: ["Produkto", Products],
  history: ["Kasaysayan", History],
  report: ["Report", Report],
};
const tab = ref("home");
const selected = ref(null); // {} = bagong product
const signOut = () => supabase.auth.signOut();
onMounted(loadAll);
</script>

<template>
  <div class="min-h-dvh pb-24 md:pb-8 md:pl-60">
    <aside
      class="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-red/10 bg-white p-4 md:flex"
    >
      <p class="mb-6 flex items-center gap-3 font-extrabold">
        <span class="h-10 w-10 rounded-xl bg-red"></span>Paint shop
      </p>
      <button
        v-for="([label], key) in tabs"
        :key="key"
        class="mb-1 rounded-xl px-4 py-3 text-left font-semibold"
        :class="
          tab === key ? 'bg-red text-white' : 'text-slate-600 hover:bg-primer'
        "
        @click="tab = key"
      >
        {{ label }}
      </button>
      <button
        class="mt-auto px-4 py-2 text-left text-sm text-slate-500"
        @click="signOut"
      >
        Log out
      </button>
    </aside>

    <header
      class="mx-auto flex max-w-6xl items-center justify-between px-4 pt-5 md:px-8"
    >
      <h1 class="text-2xl font-extrabold">{{ tabs[tab][0] }}</h1>
      <button class="text-sm font-semibold text-red md:hidden" @click="signOut">
        Log out
      </button>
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
        class="flex-1 border-t-4 py-4 font-semibold"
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
