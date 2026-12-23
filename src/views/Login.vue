<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { supabase } from "../lib/supabase";

const router = useRouter();
const email = ref("");
const password = ref("");
const show = ref(false);
const loading = ref(false);
const error = ref("");

async function signIn() {
  error.value = "";
  loading.value = true;
  const { error: err } = await supabase.auth.signInWithPassword({
    email: email.value.trim(),
    password: password.value,
  });
  loading.value = false;
  if (err) {
    error.value =
      err.code === "invalid_credentials"
        ? "Mali ang email o password."
        : "Hindi makapag-log in. Tingnan ang internet at subukan ulit.";
    return;
  }
  router.replace("/");
}
</script>

<template>
  <main class="grid min-h-dvh place-items-center bg-red p-5">
    <div class="w-full max-w-sm overflow-hidden rounded-lg bg-white">
      <div class="h-3 bg-red" aria-hidden="true"></div>

      <form class="space-y-4 p-6" @submit.prevent="signIn">
        <h1 class="text-2xl font-extrabold text-navy">Paint shop inventory</h1>

        <label class="block text-sm font-semibold text-navy">
          Email
          <input
            v-model="email"
            type="email"
            required
            autocomplete="username"
            class="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 text-base font-normal"
          />
        </label>

        <label class="block text-sm font-semibold text-navy">
          Password
          <input
            v-model="password"
            :type="show ? 'text' : 'password'"
            required
            autocomplete="current-password"
            class="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 text-base font-normal"
          />
        </label>

        <label class="flex items-center gap-2 text-sm text-slate-600">
          <input v-model="show" type="checkbox" /> Ipakita ang password
        </label>

        <p v-if="error" role="alert" class="text-sm text-red">{{ error }}</p>

        <button
          :disabled="loading"
          class="w-full rounded-lg bg-red py-3 font-semibold text-white disabled:opacity-60"
        >
          {{ loading ? "Nagla-log in…" : "Log in" }}
        </button>
      </form>
    </div>
  </main>
</template>
