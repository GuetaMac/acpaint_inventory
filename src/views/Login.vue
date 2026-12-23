<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { supabase } from "../lib/supabase";
import { toast } from "../lib/alerts";

const router = useRouter();
const email = ref("");
const password = ref("");
const show = ref(false);
const loading = ref(false);
const done = ref(false);
const error = ref("");
const shake = ref(false);
const capsOn = ref(false);
const online = ref(navigator.onLine);

// pwedeng pumili ng kulay ang user
const paints = [
  { name: "Cathay Red", hex: "#b5121b" },
  { name: "Ocean Blue", hex: "#1f5f9e" },
  { name: "Green Tree", hex: "#2f6b30" },
  { name: "Purple Passion", hex: "#6d2f88" },
  { name: "Terraza Orange", hex: "#a84f26" },
];
const paint = ref(paints[0]);
try {
  const saved = localStorage.getItem("login-paint");
  paint.value = paints.find((p) => p.name === saved) || paints[0];
} catch {}

function pick(p) {
  paint.value = p;
  try {
    localStorage.setItem("login-paint", p.name);
  } catch {}
}

const emailOk = computed(() => /^\S+@\S+\.\S+$/.test(email.value.trim()));

// gumagalaw ang mga pintura kasunod ng mouse
const mouse = ref({ x: 0, y: 0 });
function move(e) {
  mouse.value = {
    x: e.clientX / window.innerWidth - 0.5,
    y: e.clientY / window.innerHeight - 0.5,
  };
}
const drift = (n) => ({
  transform: `translate(${mouse.value.x * n}px, ${mouse.value.y * n}px)`,
});

// talsik ng pintura kapag nag-click sa background
const splashes = ref([]);
let splashId = 0;
function splash(e) {
  const id = ++splashId;
  const color = paints[id % paints.length].hex;
  splashes.value.push({ id, x: e.clientX, y: e.clientY, color });
  setTimeout(() => {
    splashes.value = splashes.value.filter((s) => s.id !== id);
  }, 900);
}

function checkCaps(e) {
  capsOn.value = !!e.getModifierState?.("CapsLock");
}
const setOnline = () => (online.value = navigator.onLine);
onMounted(() => {
  window.addEventListener("online", setOnline);
  window.addEventListener("offline", setOnline);
});
onUnmounted(() => {
  window.removeEventListener("online", setOnline);
  window.removeEventListener("offline", setOnline);
});

function fail(message) {
  error.value = message;
  shake.value = true;
  setTimeout(() => (shake.value = false), 500);
}

async function signIn() {
  error.value = "";
  loading.value = true;
  const { error: err } = await supabase.auth.signInWithPassword({
    email: email.value.trim(),
    password: password.value,
  });
  loading.value = false;
  if (err) {
    fail(
      err.code === "invalid_credentials"
        ? "Mali ang email o password."
        : "Hindi makapag-log in. Tingnan ang internet at subukan ulit.",
    );
    return;
  }
  done.value = true;
  setTimeout(() => {
    router.replace("/");
    toast("Welcome!");
  }, 700);
}
</script>

<template>
  <main
    class="stage"
    :style="{ '--accent': paint.hex }"
    @pointermove="move"
    @click.self="splash"
  >
    <div class="layer" :style="drift(60)" aria-hidden="true">
      <span class="blob b1"></span>
    </div>
    <div class="layer" :style="drift(-45)" aria-hidden="true">
      <span class="blob b2"></span>
    </div>
    <div class="layer" :style="drift(30)" aria-hidden="true">
      <span class="blob b3"></span>
    </div>

    <span
      v-for="s in splashes"
      :key="s.id"
      class="splash"
      :style="{ left: s.x + 'px', top: s.y + 'px', background: s.color }"
      aria-hidden="true"
    ></span>

    <div class="card" :class="{ shake }">
      <header class="head">
        <div class="logo" aria-hidden="true"></div>
        <h1>Paint shop inventory</h1>
        <p>Mag-log in para makapagsimula</p>
        <svg
          class="drip"
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 0H400V10C385 10 385 30 370 30S355 10 330 10S310 22 295 22S280 8 250 8S228 38 212 38S197 10 170 10S145 24 128 24S112 9 85 9S68 33 52 33S38 10 0 14Z"
          />
        </svg>
      </header>

      <form @submit.prevent="signIn">
        <p v-if="!online" class="offline" role="status">
          Walang internet ang browser ngayon.
        </p>

        <div class="field">
          <input
            id="email"
            v-model="email"
            type="email"
            required
            placeholder=" "
            autocomplete="username"
          />
          <label for="email">Email</label>
          <span v-if="emailOk" class="check" aria-hidden="true">✓</span>
        </div>

        <div class="field">
          <input
            id="password"
            v-model="password"
            :type="show ? 'text' : 'password'"
            required
            placeholder=" "
            autocomplete="current-password"
            @keydown="checkCaps"
            @keyup="checkCaps"
          />
          <label for="password">Password</label>
          <button
            type="button"
            class="eye"
            :aria-label="show ? 'Itago ang password' : 'Ipakita ang password'"
            @click="show = !show"
          >
            {{ show ? "🙈" : "👁️" }}
          </button>
        </div>

        <p v-if="capsOn" class="caps">⚠️ Naka-on ang Caps Lock</p>
        <Transition name="fade">
          <p v-if="error" role="alert" class="error">{{ error }}</p>
        </Transition>

        <button class="submit" :class="{ done }" :disabled="loading || done">
          <span v-if="loading" class="spinner" aria-hidden="true"></span>
          {{ done ? "✓ Pasok na!" : loading ? "Nagla-log in…" : "Log in" }}
        </button>

        <div class="paints">
          <small
            >Kulay: <strong>{{ paint.name }}</strong></small
          >
          <div>
            <button
              v-for="p in paints"
              :key="p.name"
              type="button"
              class="chip"
              :class="{ active: p.name === paint.name }"
              :style="{ background: p.hex }"
              :aria-label="p.name"
              :aria-pressed="p.name === paint.name"
              @click="pick(p)"
            ></button>
          </div>
        </div>
      </form>
    </div>
  </main>
</template>

<style scoped>
.stage {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: 1.25rem;
  overflow: hidden;
  background: color-mix(in srgb, var(--accent) 22%, #0f172a);
  transition: background 0.6s;
}
.layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: transform 0.3s ease-out;
}
.blob {
  position: absolute;
  width: 22rem;
  height: 22rem;
  filter: blur(8px);
  opacity: 0.75;
  animation: morph 12s ease-in-out infinite alternate;
}
.b1 {
  top: -6rem;
  left: -5rem;
  background: var(--accent);
}
.b2 {
  bottom: -8rem;
  right: -5rem;
  background: #f2a81e;
  animation-delay: -4s;
}
.b3 {
  bottom: 12%;
  left: 8%;
  width: 10rem;
  height: 10rem;
  background: #2fa7a0;
  animation-delay: -8s;
}
.splash {
  position: fixed;
  width: 90px;
  height: 90px;
  margin: -45px;
  border-radius: 43% 57% 61% 39% / 52% 40% 60% 48%;
  pointer-events: none;
  animation: splash 0.9s ease-out forwards;
}
.card {
  position: relative;
  width: 100%;
  max-width: 24rem;
  overflow: hidden;
  border-radius: 1.5rem;
  background: #fff;
  box-shadow: 0 30px 60px rgb(0 0 0 / 0.4);
  animation: rise 0.6s ease-out;
}
.card.shake {
  animation: shake 0.5s;
}
.head {
  position: relative;
  padding: 2rem 1.5rem 1.25rem;
  text-align: center;
  color: #fff;
  background: var(--accent);
  transition: background 0.4s;
}
.head h1 {
  font-size: 1.5rem;
  font-weight: 800;
}
.head p {
  font-size: 0.875rem;
  opacity: 0.85;
}
.logo {
  font-size: 2.5rem;
  animation: float 3s ease-in-out infinite;
}
.drip {
  position: absolute;
  top: calc(100% - 1px);
  left: 0;
  width: 100%;
  height: 40px;
  fill: var(--accent);
  transition: fill 0.4s;
}
form {
  display: grid;
  gap: 1rem;
  padding: 3rem 1.5rem 1.5rem;
}
.field {
  position: relative;
}
.field input {
  width: 100%;
  padding: 1.4rem 3rem 0.5rem 0.9rem;
  border: 2px solid #e2e8f0;
  border-radius: 0.8rem;
  font-size: 1rem;
  outline: none;
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}
.field input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent);
}
.field label {
  position: absolute;
  top: 1rem;
  left: 1rem;
  color: #64748b;
  pointer-events: none;
  transition: 0.2s;
}
.field input:focus + label,
.field input:not(:placeholder-shown) + label,
.field input:autofill + label {
  top: 0.35rem;
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--accent);
}
.check,
.eye {
  position: absolute;
  top: 50%;
  right: 0.9rem;
  transform: translateY(-50%);
}
.check {
  color: #15803d;
  font-weight: 800;
}
.eye {
  font-size: 1.2rem;
}
.caps {
  font-size: 0.8rem;
  color: #92400e;
}
.error,
.offline {
  padding: 0.6rem 0.8rem;
  border-radius: 0.6rem;
  font-size: 0.875rem;
  color: #991b1b;
  background: #fee2e2;
}
.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.9rem;
  border-radius: 0.8rem;
  font-weight: 700;
  color: #fff;
  background: var(--accent);
  transition:
    transform 0.15s,
    box-shadow 0.15s,
    background 0.3s;
}
.submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 20px color-mix(in srgb, var(--accent) 45%, transparent);
}
.submit:active:not(:disabled) {
  transform: scale(0.97);
}
.submit:disabled {
  opacity: 0.75;
}
.submit.done {
  background: #15803d;
  opacity: 1;
}
.spinner {
  width: 1rem;
  height: 1rem;
  border: 2px solid rgb(255 255 255 / 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
.paints {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  color: #475569;
}
.paints div {
  display: flex;
  gap: 0.6rem;
}
.chip {
  width: 1.9rem;
  height: 1.9rem;
  border-radius: 50%;
  transition: transform 0.2s;
}
.chip:hover {
  transform: scale(1.2);
}
.chip.active {
  outline: 2px solid #0f172a;
  outline-offset: 3px;
}
.fade-enter-active,
.fade-leave-active {
  transition: 0.25s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes morph {
  from {
    border-radius: 40% 60% 70% 30% / 40% 50% 50% 60%;
    rotate: 0deg;
  }
  to {
    border-radius: 70% 30% 40% 60% / 60% 30% 70% 40%;
    rotate: 60deg;
  }
}
@keyframes splash {
  from {
    transform: scale(0.2);
    opacity: 0.95;
  }
  to {
    transform: scale(1.8);
    opacity: 0;
  }
}
@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
}
@keyframes float {
  50% {
    transform: translateY(-6px) rotate(-6deg);
  }
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes shake {
  20%,
  60% {
    transform: translateX(-10px);
  }
  40%,
  80% {
    transform: translateX(10px);
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
